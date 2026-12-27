import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { canonical, sha256, validBuildId, validActionDecision, validActionAttempt, validCoverage,
    isClosureDiagnosticType, isRetainedDiagnosticType, compatibleCreepIdentity, compatibleFlagIdentity,
    hasCreepFields, matchesDiagnosticReplay, matchesIdAliases, matchesReplayId,
    replayChunkContains as inChunk, summarizeScoreSegments, normalizeStoredScoreCoverage,
    mapChecksum, parseDecodedConsoleJson, parseUniqueJson } from './replay-logs.js';
import { readReviewFile, reviewLimits } from './replay-review.js';
import { checkConsoleEnvelope, loadCombatRetrieval } from './replay-combat-retrieval.js';
import { attemptsCompatible, requiredPart, maximumRange, gameStateProblem, verifiedCombatLogs } from './replay-analysis.js';
import { alignCombatSegments, validateSource, establishMetadataIdentity, consistentMetadataIdentity }
    from './replay-score-analysis.js';

const mass = 'rangedMassAttack';
const methods = ['attack', 'rangedAttack', mass, 'heal', 'rangedHeal'];
const object = value => value && typeof value === 'object' && !Array.isArray(value);
const cell = p => object(p) && [p.x, p.y].every(n => Number.isInteger(n) && n >= 0 && n < 100);
const distance = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
const occupants = (state, p) => state.creeps.filter(c => !distance(c, p));
const byId = (state, id) => state.creeps.find(c => c.id === id);
const need = (condition, reason) => { if (!condition) throw new Error(reason); };
const limited = (array, max) => Array.isArray(array) && array.length <= max;
const side = c => c.my ? 'friendly' : 'enemy';

function indexLogs(states, actions, buildId, replayId, ours) {
    need(limited(states, 300) && limited(actions, 300 * 128), 'log-limit-or-shape');
    const snapshots = new Map(), records = new Map(), byTick = new Map();
    for (const entry of states) {
        need(limited(entry?.creeps, 28) && limited(entry.flags, 7) && !gameStateProblem(entry) && entry.tick <= 2000 &&
            matchesReplayId(entry, replayId) && entry.buildId === buildId &&
            entry.flags.every(f => matchesReplayId(f, replayId)) &&
            entry.creeps.every(c => matchesReplayId(c, replayId) && cell(c) && (c.user === undefined ||
                (['player1', 'player2'].includes(c.user) && (c.user === ours) === c.my))), 'incompatible-state');
        const prior = snapshots.get(entry.tick);
        need(!prior || canonical(prior.entry) === canonical(entry), 'conflicting-state');
        snapshots.set(entry.tick, { entry, buildId, source: { tick: entry.tick } });
    }
    for (const a of actions) {
        need((validActionAttempt(a) || (limited(a?.actions, 2) && validActionDecision(a))) &&
            matchesDiagnosticReplay(a, replayId) && a.buildId === buildId && snapshots.has(a.tick), 'incompatible-action');
        const prior = records.get(a.recordId);
        if (prior) {
            need(canonical(prior) === canonical(a), 'conflicting-action');
            continue;
        }
        records.set(a.recordId, a);
        if (!byTick.has(a.tick)) byTick.set(a.tick, []);
        const tick = byTick.get(a.tick);
        need(tick.length < 128, 'action-limit');
        tick.push(a);
    }
    // Membership can precede actions and CPU can follow them. Neither can
    // occupy a gap inside the distinct movement/tactics records.
    for (const tick of byTick.values()) {
        const sequences = tick.map(a => a.sequence);
        need(Math.max(...sequences) - Math.min(...sequences) + 1 === tick.length, 'action-sequence-gap');
    }
    return { snapshots, byTick };
}

// Require a full observation on *both* ends, beyond the score offset search.
function bind(frame, state, ours, projection) {
    const units = new Map();
    const cells = new Set();
    const ids = new Set();
    const flagIds = new Set();
    for (const flag of frame.flags ?? []) {
        const id = flag?._id ?? flag?.id;
        need(id && compatibleFlagIdentity(flag) && !flagIds.has(id) && !byId(state, id), 'frame-flag-mismatch');
        flagIds.add(id);
    }
    for (const flag of state.flags) flagIds.add(flag.id);
    for (const c of frame.objects) {
        const id = c._id ?? c.id;
        if (id !== undefined) {
            need(!ids.has(id) && matchesIdAliases(c, id), 'frame-roster-mismatch');
            ids.add(id);
        }
        const observed = byId(state, id);
        const listedCreep = projection && c.prototypeName !== 'ScoreFlag';
        const untyped = c.prototypeName === undefined && c.type === undefined;
        const playerUnit = ['player1', 'player2'].includes(c.user) &&
            (Object.hasOwn(c, 'hits') || Object.hasOwn(c, 'hitsMax') || (untyped && !flagIds.has(id)));
        if (!observed && !listedCreep && c.prototypeName !== 'Creep' && c.type !== 'creep' &&
            !playerUnit && !hasCreepFields(c)) {
            if (flagIds.has(id) || c.prototypeName === 'ScoreFlag' || c.type === 'flag') {
                need(id && compatibleFlagIdentity(c), 'frame-flag-mismatch');
            }
            continue;
        }
        need(compatibleCreepIdentity(c) && observed && !flagIds.has(id) && cell(c) && !distance(c, observed) &&
            c.hits === observed.hits && (c.hitsMax === undefined || c.hitsMax === observed.hitsMax) &&
            (c.fatigue === undefined || c.fatigue === observed.fatigue) &&
            (c.my === undefined || c.my === observed.my) &&
            ['player1', 'player2'].includes(c.user) && (c.user === ours) === observed.my, 'frame-roster-mismatch');
        need(c.hits > 0, 'nonliving-creep');
        const key = c.x * 100 + c.y;
        need(!cells.has(key), 'ambiguous-cell');
        cells.add(key);
        units.set(id, c);
    }
    need(units.size === state.creeps.length && units.size, 'incomplete-roster');
    return units;
}

function markersFor(before, after, units, issues) {
    const markers = [], recipients = [];
    for (const [id, { actionLog }] of units) {
        const actor = byId(before, id);
        if (!actor || !object(actionLog)) {
            issues.push({ id, reason: actor ? 'missing-action-log' : 'no-pre-actor' });
            continue;
        }
        need(actor.my === byId(after, id).my, 'changed-side');
        const outgoing = [];
        for (const method of [...methods, 'attacked', 'healed']) {
            if (!Object.hasOwn(actionLog, method)) continue;
            const p = actionLog[method];
            const area = method === mass;
            if (!(area ? object(p) && !Object.keys(p).length : cell(p) && Object.keys(p).length === 2)) {
                issues.push({ id, method, reason: 'malformed-marker' });
                continue;
            }
            const hits = area ? [] : occupants(before, p);
            const other = hits.length === 1 ? hits[0] : null;
            if (!area && !other) issues.push({ id, method, reason: hits.length ? 'ambiguous-cell' : 'empty-cell' });
            if (method === 'attacked' || method === 'healed') {
                recipients.push({ recipientId: id, side: side(actor), method, position: p,
                    possibleSourceId: other?.id ?? null });
                continue;
            }
            const marker = { actorId: id, side: side(actor), method, targetId: other?.id ?? null };
            if (area) {
                marker.potentialRecipientIds = before.creeps.filter(c => c.my !== actor.my &&
                    distance(actor, c) <= 3).map(c => c.id).sort();
            } else {
                marker.position = p;
                marker.postOccupants = occupants(after, p).map(c => c.id);
            }
            const heal = method === 'heal' || method === 'rangedHeal';
            marker.consistent = actor.activeBodyParts[requiredPart[method]] > 0 &&
                (area || !!other && (actor.my === other.my) === heal && distance(actor, other) <= maximumRange[method]);
            if (!marker.consistent) issues.push({ id, method, reason: 'inconsistent-marker' });
            outgoing.push(marker);
        }
        if (!attemptsCompatible(outgoing.map(entry => ({ entry })))) {
            issues.push({ id, reason: 'marker-slot-conflict' });
            for (const m of outgoing) m.consistent = false;
        }
        markers.push(...outgoing);
    }
    // The source may occur later in frame order. Only a compatible outgoing
    // marker can support a recipient, never the HP delta or proximity alone.
    for (const r of recipients) {
        const source = r.possibleSourceId;
        if (!source) continue;
        const supported = markers.some(m => m.actorId === source && m.consistent &&
            (r.method === 'healed') === ['heal', 'rangedHeal'].includes(m.method) &&
            (m.method === mass ? m.potentialRecipientIds.includes(r.recipientId) : m.targetId === r.recipientId));
        if (!supported) {
            r.possibleSourceId = null;
            issues.push({ id: r.recipientId, method: r.method,
                reason: units.has(source) ? 'inconsistent-recipient' : 'unobserved-source' });
        }
    }
    return { markers, recipients };
}

function correlateActions(records, before, markers, issues) {
    const decisions = records.filter(r => r.type === 'action-decision').sort((a, b) => a.sequence - b.sequence);
    const firstTactics = decisions.find(d => d.phase === 'tactics');
    need(!firstTactics || !decisions.some(d => d.phase === 'movement' && d.sequence > firstTactics.sequence),
        'out-of-order-phase');
    const attempts = records.filter(r => r.type === 'action-attempt');
    const calls = [];
    for (const actor of before.creeps.filter(c => c.my)) {
        const own = decisions.filter(d => d.actorId === actor.id);
        for (const channel of ['combat', 'healing', 'movement']) {
            const count = own.filter(d => d.channel === channel).length;
            need(count <= 1, 'duplicate-decision');
            if (!count) issues.push({ id: actor.id, channel, reason: 'missing-decision' });
        }
        need(attemptsCompatible(own.flatMap(d => d.actions.map(entry => ({ entry })))), 'action-slot-conflict');
    }
    for (const d of decisions) {
        const actor = byId(before, d.actorId);
        need(actor?.my, 'unowned-actor');
        for (const [i, a] of d.actions.entries()) {
            const { method, target, actionId } = a;
            const linked = attempts.filter(r => r.actionId === actionId);
            const r = linked[0];
            need(!r || linked.length === 1 && r.actorId === actor.id && r.channel === d.channel &&
                r.method === method && canonical(r.target) === canonical(target) &&
                r.sequence === d.sequence + i + 1, 'attempt-link-conflict');
            if (!r) issues.push({ actionId, reason: 'missing-attempt' });
            const call = { actorId: actor.id, decisionId: d.decisionId, actionId, method,
                attemptId: r?.recordId ?? null, returnCode: r?.returnCode ?? null,
                scheduling: r?.returnCode == null ? 'unknown' : r.returnCode === 0 ? 'accepted' : 'rejected' };
            calls.push(call);
            if (d.channel === 'movement') continue;
            const targetUnit = byId(before, target.id);
            need(actor.activeBodyParts[requiredPart[method]] > 0, 'missing-functional-part');
            if (method === mass) need(!distance(actor, target), 'mass-origin-mismatch');
            else need(target.kind === 'creep' && targetUnit && !distance(targetUnit, target) &&
                (targetUnit.my === (d.channel === 'healing')) &&
                distance(actor, target) <= maximumRange[method], 'invalid-action-target');
            call.targetId = target.id;
            const m = markers.find(item => item.actorId === actor.id && item.method === method);
            call.execution = !m ? 'unobserved' : m.consistent && m.targetId === target.id && r &&
                call.scheduling !== 'rejected' ? 'matched' : 'contradictory';
            if (m) m.actionId = actionId;
            if (call.execution === 'contradictory' || (!m && call.scheduling !== 'rejected')) {
                issues.push({ actionId, reason: call.execution });
            }
        }
    }
    need(attempts.length === calls.filter(c => c.attemptId).length, 'unlinked-attempt');
    for (const m of markers) if (m.side === 'friendly' && !m.actionId) {
        issues.push({ id: m.actorId, method: m.method, reason: 'unlinked-marker' });
    }
    return { decisions, calls };
}

function transition(tick, pair, before, after, actions, ours, projection) {
    need(pair, 'no-aligned-frame-pair');
    need(before && after, 'missing-snapshot');
    const [pre, post] = pair.map(item => item.frame.frame);
    bind(pre, before, ours, projection);
    const units = bind(post, after, ours, projection);
    const issues = [];
    const changes = before.creeps.map(c => {
        const next = byId(after, c.id);
        return { id: c.id, side: side(c), status: next ? 'observed' : 'disappeared-unresolved',
            hits: c.hits, subsequentHits: next?.hits ?? null,
            hpDelta: next ? next.hits - c.hits : null, parts: c.activeBodyParts,
            subsequentParts: next?.activeBodyParts ?? null,
            displacement: next ? { dx: next.x - c.x, dy: next.y - c.y } : null };
    });
    const { markers, recipients } = markersFor(before, after, units, issues);
    const links = correlateActions(actions, before, markers, issues);
    return { tick, status: issues.length ? 'unresolved' : 'correlated', issues,
        frames: pair.map(item => item.copies.map(c => c.source)), markers, recipients, changes, ...links };
}

function summarize(ticks) {
    const counts = { correlatedTicks: 0, friendlyAttempts: 0, friendlyMatched: 0,
        singleTargets: 0, coordinateMappings: 0, changedOccupants: 0, disappeared: 0,
        enemy: Object.fromEntries(methods.map(m => [m, 0])) };
    for (const t of ticks) {
        if (t.status !== 'correlated') continue;
        counts.correlatedTicks++;
        counts.disappeared += t.changes.filter(c => c.subsequentHits === null).length;
        for (const call of t.calls) if (call.execution && call.attemptId) {
            counts.friendlyAttempts++;
            if (call.execution === 'matched') counts.friendlyMatched++;
        }
        for (const m of t.markers) {
            if (m.side === 'enemy') counts.enemy[m.method]++;
            if (m.method === mass) continue;
            counts.singleTargets++;
            if (m.targetId) counts.coordinateMappings++;
            if (!m.postOccupants.includes(m.targetId)) counts.changedOccupants++;
        }
    }
    return counts;
}

function recordAssignment(assignments, from, to) {
    const prior = assignments.get(from);
    assignments.set(from, prior === undefined || prior === to ? to : null);
}

function correlate({ replayId, buildId, ours, firstTick, lastTick, states, actions, completeActionTicks },
    sources, provenance) {
    need(typeof replayId === 'string' && /^[a-f0-9]{24}$/.test(replayId) && validBuildId(buildId) &&
        ['player1', 'player2'].includes(ours), 'invalid-identity');
    need(Number.isSafeInteger(firstTick) && Number.isSafeInteger(lastTick) && firstTick >= 1 &&
        lastTick <= 2000 && lastTick >= firstTick && lastTick - firstTick < 32, 'invalid-window');
    const { snapshots, byTick } = indexLogs(states, actions, buildId, replayId, ours);
    let total = 0;
    for (const source of sources) {
        need(limited(source.value, 300) && (total += source.value.length) <= 300, 'frame-limit');
        for (const f of source.value) {
            need(Number.isSafeInteger(f?.gameTime) && f.gameTime >= 0 && f.gameTime <= 2000 &&
                limited(f.objects, 64) && f.objects.every(c => object(c) && matchesReplayId(c, replayId)) &&
                (!Object.hasOwn(f, 'flags') || (limited(f.flags, 7) &&
                    f.flags.every(flag => matchesReplayId(flag, replayId)))), 'invalid-frame');
        }
    }
    const pairs = new Map(), frameToTick = new Map(), tickToFrame = new Map();
    const segments = alignCombatSegments(sources, snapshots).map(({ groupId, run, offset, blockedBy, candidates }) => {
        const start = run[0].gameTime;
        // Include both boundary observations for every candidate. Adjacent
        // commands may agree on an assignment for their shared endpoint.
        for (const candidate of candidates) {
            for (let time = candidate.firstGameTime; time <= candidate.lastGameTime; time++) {
                const index = time - start;
                const tick = time + candidate.offset;
                recordAssignment(frameToTick, time, tick);
                recordAssignment(tickToFrame, tick, time);
                if (time === candidate.lastGameTime) continue;
                pairs.set(tick, offset === null || pairs.has(tick) ? null : [run[index], run[index + 1]]);
            }
        }
        return { groupId, start, end: run.at(-1).gameTime, offset, blockedBy };
    });
    const ticks = [];
    for (let tick = firstTick; tick <= lastTick; tick++) {
        try {
            const pair = pairs.get(tick);
            need(pair !== null, 'multiple-frame-pairs');
            if (pair) need(pair.every(({ gameTime }, i) =>
                frameToTick.get(gameTime) === tick + i && tickToFrame.get(tick + i) === gameTime),
                'multiple-frame-pairs');
            need(provenance.kind !== 'unverified-diagnostics', 'missing-log-response');
            need(!completeActionTicks || completeActionTicks.has(tick), 'missing-action-closure');
            ticks.push(transition(tick, pair, snapshots.get(tick)?.entry, snapshots.get(tick + 1)?.entry,
                byTick.get(tick) ?? [], ours, provenance.kind === 'retained-projection'));
        } catch (error) {
            ticks.push({ tick, status: 'unresolved', issues: [{ reason: error.message }] });
        }
    }
    const summary = summarize(ticks);
    return { replayId, buildId, ours, provenance, segments, ticks, summary,
        status: summary.correlatedTicks === ticks.length ? 'correlated' : 'unresolved' };
}

const chunkStart = end => end === 0 ? 0 : Math.floor((end - 1) / 100) * 100 + 1;

function checkFrameIdentity(frame, replayId) {
    need(object(frame) && matchesReplayId(frame, replayId), 'frame-identity');
    need(!Object.hasOwn(frame, 'tick') || frame.tick === frame.gameTime, 'frame-time');
}

function checkClosure(entry) {
    const counts = entry.counts;
    need(validCoverage(entry) && entry.recordCount <= 300 * 128 &&
        entry.coveredTypes.reduce((sum, type) => sum + counts[type], 0) === entry.recordCount &&
        counts['action-decision'] + counts['action-attempt'] <= 128 &&
        counts['movement-decisions'] + counts['healing-decisions'] + counts['combat-decisions'] ===
            counts['action-decision'], 'invalid-coverage-count');
}

// Bound the extracted records before either console or manifest coverage runs.
function boundLog(record, loaded, closures, recordsByTick) {
    const end = record.requestedTick;
    const manual = record.sourceKey === 'manual-jsonl';
    need(manual || (Number.isSafeInteger(end) && end >= 1 && end <= 2000 &&
        record.sourceKey === `1/0/https://arena.screeps.com/api/game/${record.replayId}/log/${end}`), 'log-request');
    need(limited(record.otherEntries, 300 * 128), 'diagnostic-limit');
    let size = 0;
    for (const wrapper of record.otherEntries) {
        need(typeof wrapper?.raw === 'string' &&
            (size += Buffer.byteLength(wrapper.raw)) <= reviewLimits.artifactBytes, 'diagnostic-byte-limit');
        let entry;
        try { entry = JSON.parse(wrapper.raw); } catch { continue; } // ordinary console text
        if (!isRetainedDiagnosticType(entry?.type)) continue;
        need(matchesDiagnosticReplay(entry, record.replayId), 'diagnostic-identity');
        if (entry.tick !== undefined) {
            need(Number.isSafeInteger(entry.tick) && entry.tick >= 1 && entry.tick <= 2000, 'diagnostic-tick-limit');
            need(manual || inChunk(entry.tick, end), 'log-request');
        }
        if (!isClosureDiagnosticType(entry.type)) continue;
        if (entry?.type === 'evidence-coverage') {
            checkClosure(entry);
            closures.push(entry);
        } else if (entry?.recordId) {
            if (!recordsByTick.has(entry.tick)) recordsByTick.set(entry.tick, new Set());
            recordsByTick.get(entry.tick).add(entry.recordId);
        }
        if (entry?.type === 'action-decision') need(limited(entry.actions, 2), 'action-limit');
    }
    if (record.outputPath !== null) {
        need(Buffer.isBuffer(loaded?.bytes) && loaded.bytes.length <= reviewLimits.rawBytes, 'log-byte-limit');
        const text = new TextDecoder('utf-8', { fatal: true }).decode(loaded.bytes);
        let count = 0;
        for (const ch of text) if (ch === '\n') need(++count <= 300, 'log-tick-limit');
        for (const line of text.trimEnd().split('\n')) {
            const entry = parseUniqueJson(line);
            need(matchesReplayId(entry, record.replayId) &&
                Number.isSafeInteger(entry?.tick) && entry.tick >= 1 && entry.tick <= 2000 &&
                limited(entry.creeps, 28) && limited(entry.flags, 7), 'log-shape-limit');
            need(manual || inChunk(entry.tick, end), 'log-request');
        }
    }
}

// A JSONL digest covers snapshots only. The selected response fingerprint
// must independently bind the console strings used for every decision.
function verifyLogResponse(record, loaded) {
    const bytes = loaded?.responseBytes;
    if (bytes === undefined) return false;
    need(record.sourceKey !== 'manual-jsonl' && Buffer.isBuffer(bytes) && bytes.length <= reviewLimits.rawBytes &&
        sha256(bytes) === record.fingerprint, 'log-response-hash');
    const body = parseUniqueJson(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
    checkConsoleEnvelope(body, record.requestedTick);
    const parsed = parseDecodedConsoleJson(bytes, { key: record.sourceKey, maxTickSpan: 99, uniqueKeys: true });
    if (parsed.kind !== 'log' && parsed.message === 'duplicate-json-key') throw new Error(parsed.message);
    need(parsed.kind === 'log' && parsed.buildId === record.buildId &&
        (!parsed.map || mapChecksum(parsed.map) === record.mapChecksum) &&
        canonical(parsed.otherEntries) === canonical(record.otherEntries) &&
        (parsed.gameState.length ? loaded.bytes?.equals(Buffer.from(parsed.gameState.join('\n') + '\n')) :
            record.outputPath === null), 'log-response-mismatch');
    return true;
}

function checkLogs(options, logs) {
    const { logEvidence } = options;
    const { mapId, buildId } = logs[0];
    const closures = [], recordsByTick = new Map();
    for (const r of logs) {
        need(r.mapId === mapId && r.buildId === buildId &&
            Buffer.isBuffer(options.mapEvidence[r.mapFile]?.bytes) &&
            options.mapEvidence[r.mapFile].bytes.length <= reviewLimits.rawBytes, 'incompatible-log');
        boundLog(r, logEvidence.get(r), closures, recordsByTick);
    }
    // Chunks may overlap or supply different parts of a tick. Count each
    // diagnostic identity once before the shared summary checks its content.
    for (const closure of closures) {
        need(closure.recordCount === (recordsByTick.get(closure.tick)?.size ?? 0), 'invalid-coverage-count');
    }
    const verified = logs.map(r => verifyLogResponse(r, logEvidence.get(r))).every(Boolean);
    return { verified, mapId, buildId };
}

// Same explicitly selected in-memory evidence as analyzeLoadedCombinedReplay.
// No discovery, review lifecycle, storage access or implicit fallback.
export function correlateLoadedCombat(options) {
    const { replayId, logicalManifest, sourceEvidence, fingerprints, scoreFingerprints } = options;
    const select = (records, pins, max) => {
        need(limited(pins, max) && pins.length && pins.every(validBuildId) &&
            new Set(pins).size === pins.length, 'invalid-selection');
        return pins.map(pin => {
            const rows = records.filter(r => r.replayId === replayId && r.fingerprint === pin);
            need(rows.length === 1, 'nonunique-source');
            return rows[0];
        });
    };
    const { verified, mapId, buildId } = checkLogs(options, select(logicalManifest.records, fingerprints, 3));
    let frameCount = 0;
    const sources = select(logicalManifest.scoreRecords, scoreFingerprints, 4).map(r => {
        const bytes = sourceEvidence.get(r)?.bytes;
        need((r.mapId === null || r.mapId === mapId) && Buffer.isBuffer(bytes) &&
            bytes.length <= reviewLimits.rawBytes, 'incompatible-score-source');
        const source = validateSource(r, sourceEvidence, () => {}, value => {
            need(value, 'invalid-score-source');
            if (r.kind !== 'replay-frames') return;
            const end = r.requestedGameTime;
            need(limited(value, 300) && value.length && (frameCount += value.length) <= 300, 'frame-limit');
            for (const frame of value) {
                checkFrameIdentity(frame, replayId);
                need(end <= 2000 && inChunk(frame.gameTime, end), 'frame-request');
            }
        });
        need(source?.recomputed.validation.json === 'valid', 'invalid-score-source');
        return source;
    });
    return correlateResponses(options, sources, buildId,
        { kind: verified ? 'verified-responses' : 'unverified-diagnostics', fingerprints, scoreFingerprints });
}

export function correlateRetrievedCombat(selection) {
    const options = loadCombatRetrieval(selection);
    const { verified, buildId } = checkLogs(options, options.logicalManifest.records);
    need(verified, 'missing-log-response');
    return correlateResponses(options, options.sources, buildId, options.provenance, options.ownSlot);
}

function correlateResponses(options, sources, buildId, provenance, expectedSlot) {
    need(sources.filter(s => s.record.kind === 'game-metadata').length === 1, 'metadata-selection');
    const identity = establishMetadataIdentity(sources, () => {});
    need(identity.status === 'established', 'unknown-player-identity');
    need(!expectedSlot || identity.oursSlot === expectedSlot, 'player-mismatch');
    const frames = sources.filter(s => s.record.kind === 'replay-frames');
    need(frames.length, 'missing-frame-source');
    return correlate({ ...options, ...verifiedCombatLogs(options), buildId, ours: identity.oursSlot },
        frames, provenance);
}

function checkProjectionIdentity(metadata, replayId) {
    const { ours, opponent, currentUser, users, slotCodes, gameScalars } = metadata;
    need(consistentMetadataIdentity([metadata, gameScalars], replayId, currentUser), 'unknown-player-identity');
    if (currentUser === undefined && users === undefined && slotCodes === undefined) return;
    const id = s => typeof s === 'string' && s.length > 0;
    need(id(currentUser) && Array.isArray(slotCodes) && slotCodes.length === 2 &&
        slotCodes.every(c => id(c?.user) && id(c.codeId) && matchesIdAliases(c, c.codeId) &&
            matchesReplayId(c, replayId)) &&
        slotCodes[0].codeId !== slotCodes[1].codeId &&
        slotCodes.some(c => c.slot === ours && c.user === currentUser) &&
        slotCodes.some(c => c.slot === opponent && c.user !== currentUser), 'unknown-player-identity');
    if (users !== undefined) {
        need(Array.isArray(users) && users.length === 2 && users.every(u => matchesReplayId(u, replayId)) &&
            slotCodes.every(c => users.some(u => u?.id === c.user && matchesIdAliases(u, c.user))),
        'unknown-player-identity');
    }
}

function checkProjectionCoverage(coverage, states, frames, actions) {
    const distinctTicks = new Set(states.map(s => s.tick)).size;
    need(object(coverage) && Array.isArray(coverage.issues) && coverage.issues.length === 0 &&
        coverage.completeDiagnosticTicks === distinctTicks, 'projection-coverage');
    if (Object.hasOwn(coverage, 'types')) {
        need(object(coverage.types) && Object.values(coverage.types).every(n => Number.isSafeInteger(n) && n >= 0),
            'projection-coverage');
        if (Object.hasOwn(coverage.types, 'evidence-coverage')) {
            need(coverage.types['evidence-coverage'] === distinctTicks, 'projection-coverage');
        }
        for (const type of ['action-decision', 'action-attempt']) {
            const reported = Object.hasOwn(coverage.types, type) ? coverage.types[type] : 0;
            need(reported === new Set(actions.filter(a => a?.type === type).map(a => a.recordId)).size,
                'projection-coverage');
        }
    }
    for (const [summary, times] of [[coverage.states, states.map(s => s.tick)],
        [coverage.frames, frames.map(f => f.gameTime)]]) {
        if (summary === undefined) continue;
        const ordered = [...new Set(times)].sort((a, b) => a - b);
        const first = ordered[0] ?? null, last = ordered.at(-1) ?? null;
        const gaps = [];
        for (let i = 1; i < ordered.length; i++) {
            for (let time = ordered[i - 1] + 1; time < ordered[i]; time++) gaps.push(time);
        }
        need(canonical(summary) === canonical({ count: ordered.length, first, last, gaps }), 'projection-coverage');
    }
}

function checkProjectionInventory(chunks) {
    for (const { value: selected, inventory: { suffix, coverage, bodyFingerprint, fingerprint } } of chunks) {
        if (suffix.startsWith('/log/') && bodyFingerprint !== undefined) {
            need(bodyFingerprint === fingerprint, 'source-identity');
        }
        if (coverage === undefined || coverage === null) continue; // Older projections omit summaries.
        if (suffix.startsWith('/log/')) {
            const ticks = selected.map(s => s.tick), ordered = [...new Set(ticks)].sort((a, b) => a - b);
            const gaps = [];
            for (let i = 1; i < ordered.length; i++) {
                for (let tick = ordered[i - 1] + 1; tick < ordered[i]; tick++) gaps.push(tick);
            }
            need(canonical(coverage) === canonical({ count: ticks.length, firstTick: ordered[0] ?? null,
                lastTick: ordered.at(-1) ?? null,
                duplicates: [...new Set(ticks.filter((t, i) => ticks.indexOf(t) !== i))], gaps }),
            'projection-coverage');
        } else {
            need(suffix.startsWith('/replay/') && object(coverage), 'projection-coverage');
            const actualSegments = summarizeScoreSegments(selected.map((f, frameIndex) =>
                ({ frameIndex, gameTime: f.gameTime, valid: true })));
            need(coverage.status === (selected.length ? 'complete' : 'partial') &&
                coverage.totalFrames === selected.length && coverage.validFrames === selected.length &&
                coverage.invalidFrames === 0 &&
                canonical(normalizeStoredScoreCoverage(coverage).localSegments) === canonical(actualSegments),
            'projection-coverage');
        }
    }
}

// Legacy cache reviews contain a projection, not the original response bytes.
// Authenticate the entire artifact externally and never follow its file paths.
export function correlateReview(file, pin, replayId, firstTick, lastTick) {
    const bytes = readReviewFile(file, reviewLimits.rawBytes);
    need(sha256(bytes) === pin, 'review-hash-mismatch');
    const v = parseUniqueJson(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
    const { ours, opponent, gameScalars } = v.metadata;
    need(v.replayId === replayId && gameScalars._id === replayId && opponent !== ours &&
        ['player1', 'player2'].includes(opponent), 'incompatible-review');
    checkProjectionIdentity(v.metadata, replayId);
    need(limited(v.inventory, 7) && limited(v.selectedFrames, 300) && limited(v.selectedStates, 300) &&
        limited(v.selectedActions, 300 * 128),
        'incomplete-review');
    const pins = new Map(), chunks = [], logs = [];
    for (const inventory of v.inventory) {
        const { key, suffix, fingerprint } = inventory;
        need(matchesReplayId(inventory, replayId) && typeof suffix === 'string' &&
            key === '1/0/https://arena.screeps.com/api/game/' + replayId + suffix &&
            validBuildId(fingerprint) && !pins.has(suffix) && ![...pins.values()].includes(fingerprint), 'source-identity');
        pins.set(suffix, fingerprint);
        if (!suffix) {
            need(inventory.coverage == null, 'projection-coverage');
            continue;
        }
        const match = suffix.match(/^\/(log|replay)\/(0|[1-9]\d*)$/);
        need(match && Number(match[2]) <= 2000 && suffix !== '/log/0', 'invalid-suffix');
        const end = Number(match[2]);
        const start = chunkStart(end);
        (match[1] === 'log' ? logs : chunks).push({ start, end, fingerprint, inventory, value: [] });
    }
    need(pins.has('') && logs.length && logs.length <= 3 && chunks.length && chunks.length <= 3, 'missing-source');
    const locate = (list, time) => {
        const matches = list.filter(c => Number.isSafeInteger(time) && time >= c.start && time <= c.end);
        need(matches.length === 1, 'ambiguous-or-unbound-chunk');
        return matches[0];
    };
    for (const s of v.selectedStates) locate(logs, s.tick).value.push(s);
    for (const frame of v.selectedFrames) {
        checkFrameIdentity(frame, replayId);
        const { gameTime, flags, creeps, scores } = frame;
        need(limited(flags, 7) && limited(creeps, 28) &&
            creeps.every(c => cell(c) && c.id && compatibleCreepIdentity(c)) &&
            flags.every(f => f?.prototypeName === 'ScoreFlag' && compatibleFlagIdentity(f)), 'invalid-projection');
        locate(chunks, gameTime).value.push({ gameTime, objects: [...creeps, ...flags], scores });
    }
    checkProjectionCoverage(v.coverage, v.selectedStates, v.selectedFrames, v.selectedActions);
    checkProjectionInventory([...logs, ...chunks]);
    const sources = chunks.map(({ fingerprint, value }) =>
        ({ record: { fingerprint, kind: 'replay-frames' }, projection: true, value }));
    return correlate({ replayId, firstTick, lastTick, ours, buildId: v.buildId, states: v.selectedStates,
        actions: v.selectedActions }, sources, { kind: 'retained-projection', closure: 'summary-only',
        sha256: pin, inventory: Object.fromEntries(pins) });
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
    try {
        const args = process.argv.slice(2);
        const retrieval = args[0] === '--retrieval';
        if (retrieval) args.shift();
        const [file, pin, replayId, first, last, accountId, opponentId, buildId, ends,
            mode, codeId, stateFile, stateSha256, transportFile] = args;
        const test = retrieval && mode === '--versionless-test';
        need(args.length === (test ? 14 : retrieval ? 9 : 5) && path.isAbsolute(file),
            retrieval ? 'invalid-retrieval-arguments' : 'expected absolute-review-path sha256 replayId first last');
        if (retrieval) need(/^\d{1,4}(,\d{1,4}){0,2}$/.test(ends), 'invalid-frame-ends');
        const report = retrieval ? correlateRetrievedCombat({ file, ledgerSha256: pin, replayId,
            firstTick: Number(first), lastTick: Number(last), accountId, opponentId, buildId,
            frameEnds: ends.split(',').map(Number),
            versionlessTest: test ? { codeId, stateFile, stateSha256, transportFile } : undefined,
        }) : correlateReview(file, pin, replayId, Number(first), Number(last));
        console.log(JSON.stringify(report));
        if (report.status !== 'correlated') process.exitCode = 2;
    } catch (error) {
        console.log(JSON.stringify({ status: 'unresolved', error: error.message }));
        process.exitCode = 1;
    }
}
