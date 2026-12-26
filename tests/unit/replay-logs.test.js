import * as evidence from '../fixtures/qualification-evidence.js';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { gzipSync } from 'node:zlib';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { importCacheFile, migrateReviewStatuses, parseCacheEntry, reconcileCleanup,
    registerLocalFile, scanCache, updateReview, upgradeMapChecksums } from '../../tools/replay-logs.js';

const replayId = '6ab84434e0351372bc91e8fe';
const entry = tick => JSON.stringify({
    type: 'game-state', tick, phase: 'before-actions', selectedFlagId: 'flag',
    creeps: [{ id: 'owned', my: true, x: tick, y: 2, hits: 90, hitsMax: 100, fatigue: 0, activeBodyParts: { heal: 1 } }],
    flags: [{ id: 'flag', x: 5, y: 5, owner: 'neutral', effectType: 'test', scorePerTick: 1 }],
});
const mapEntry = (terrain = 0) => JSON.stringify({
    type: 'map-state', formatVersion: 1, tick: 1, phase: 'before-actions',
    map: {
        arena: { name: 'Pain and Gain', season: '4', level: 1, ticksLimit: 2000 },
        terrain: { width: 100, height: 100, rows: Array.from({ length: 100 }, () => Array(100).fill(terrain)) },
        objects: [{ type: 'ScoreFlag', id: 'flag', x: 5, y: 5, effectType: 'test', scorePerTick: 1 }],
    },
});
const mappedFirst = () => `${mapEntry()}\n${entry(1)}`;
const tagged = (raw, buildId) => JSON.stringify({ ...JSON.parse(raw), buildId });
const evidenceBuildId = '9'.repeat(64);
const evidenceBaseline = (tick = 1, sequence = 0) => ({
    type: 'membership-baseline', formatVersion: 1, buildId: evidenceBuildId,
    tick, phase: 'before-actions', sequence, recordId: `${tick}:${sequence}`, epoch: 1,
    initialized: false, initializationReason: 'expected-14-owned-living', lastTick: tick,
    squads: [], members: [],
});
const evidenceChange = (tick, sequence = 0) => ({
    type: 'membership-change', formatVersion: 1, buildId: evidenceBuildId,
    tick, phase: 'before-actions', sequence, recordId: `${tick}:${sequence}`, epoch: 1,
    changes: [{ kind: 'initialization', initialized: false,
        initializationReason: 'expected-14-owned-living' }],
});
const evidenceCoverage = (tick, recordCount, counts = {}) => ({
    type: 'evidence-coverage', formatVersion: 1, buildId: evidenceBuildId,
    tick, phase: 'after-actions', sequence: recordCount, recordId: `${tick}:${recordCount}`,
    firstSequence: recordCount ? 0 : null, lastSequence: recordCount ? recordCount - 1 : null,
    recordCount, coveredTypes: ['membership-baseline', 'membership-change'],
    counts: { 'membership-baseline': 0, 'membership-change': 0,
        'action-decision': 0, 'action-attempt': 0, 'movement-decisions': 0,
        'healing-decisions': 0, 'combat-decisions': 0, ...counts }, closed: true,
});
const actionTarget = (id = 'enemy', x = 2, y = 3) => ({ kind: 'creep', id, x, y });
const actionDecision = (tick, sequence, channel, outcome, actions = [], reason = 'target-in-range') => ({
    type: 'action-decision', formatVersion: 1, buildId: evidenceBuildId,
    tick, phase: channel === 'movement' ? 'movement' : 'tactics', sequence,
    recordId: `${tick}:${sequence}`, decisionId: `${tick}:${sequence}`, channel,
    actorId: 'actor', outcome, reason,
    actions: actions.map((action, index) => ({ ...action, actionId: `${tick}:${sequence}#${index}` })),
});
const actionAttempt = (tick, sequence, decision, actionIndex, returnCode = 0) => ({
    type: 'action-attempt', formatVersion: 1, buildId: evidenceBuildId,
    tick, phase: decision.phase, sequence, recordId: `${tick}:${sequence}`,
    decisionId: decision.decisionId, actionId: `${decision.decisionId}#${actionIndex}`,
    channel: decision.channel, actorId: decision.actorId,
    method: decision.actions[actionIndex].method, target: decision.actions[actionIndex].target, returnCode,
});
const actionCoverage = (tick, recordCount, counts) => ({
    ...evidenceCoverage(tick, recordCount, counts),
    coveredTypes: ['membership-baseline', 'membership-change', 'action-decision', 'action-attempt'],
});
const cpuSample = (tick, sequence = 0, overrides = {}) => ({
    type: 'runtime-cpu', formatVersion: 1, buildId: evidenceBuildId,
    tick, phase: 'after-actions', sequence, recordId: `${tick}:${sequence}`,
    elapsedNs: 8_000_000, limitNs: tick === 1 ? 100_000_000 : 20_000_000,
    limitKind: tick === 1 ? 'first-tick' : 'ordinary-tick', unit: 'nanoseconds',
    ...overrides,
});
const cpuCoverage = (tick, recordCount, counts = {}) => ({
    ...actionCoverage(tick, recordCount, counts), formatVersion: 2,
    coveredTypes: ['membership-baseline', 'membership-change', 'action-decision',
        'action-attempt', 'runtime-cpu'],
    counts: { ...actionCoverage(tick, recordCount, counts).counts,
        'runtime-cpu': counts['runtime-cpu'] ?? 0 },
});
const payloadDigest = ({ checksum, ...payload }) => createHash('sha256').update(`${JSON.stringify(payload,
    (_, value) => value && typeof value === 'object' && !Array.isArray(value)
        ? Object.fromEntries(Object.entries(value).sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0)) : value)}\n`).digest('hex');

function cacheFrame(values, { id = replayId, tick = 72, encoding = 'gzip', malformed = false } = {}) {
    const key = Buffer.from(`1/0/https://arena.screeps.com/api/game/${id}/log/${tick}`);
    const header = Buffer.alloc(24);
    Buffer.from('305c72a71b6dfbfc', 'hex').copy(header);
    header.writeUInt32LE(5, 8);
    header.writeUInt32LE(key.length, 12);
    const body = Buffer.from(malformed ? '{invalid' : JSON.stringify(values));
    const payload = encoding === 'gzip' ? gzipSync(body) : body;
    const metadata = Buffer.from(`\0content-type:application/octet-stream\0content-length:${payload.length}\0content-encoding:${encoding}\0`);
    return Buffer.concat([header, key, payload, metadata]);
}

function workspace(t) {
    const root = evidence.evidenceTemp(path.join(fs.realpathSync(os.tmpdir()), 'pain-gain-replay-'));
    const cache = path.join(root, 'cache');
    fs.mkdirSync(cache);
    t.after(() => evidence.disposeFixture(root, { recursive: true, force: true }));
    return { root, cache };
}

function isolatedCliWorkspace(t) {
    const fixture = workspace(t);
    const toolsDir = path.join(fixture.root, 'tools');
    // Include static and deferred authority dependencies, as other CLI fixtures do.
    fs.cpSync(new URL('../../tools/', import.meta.url), toolsDir, { recursive: true });
    fs.writeFileSync(path.join(fixture.root, 'package.json'), '{"type":"module"}\n');
    return { ...fixture, toolsDir };
}

test('extracts original complete game-state strings and reports other console entries', () => {
    const first = entry(1);
    const second = entry(3);
    const result = parseCacheEntry(cacheFrame({ 1: first, 2: 'Runtime warning', 3: second }));
    assert.equal(result.kind, 'log');
    assert.equal(result.replayId, replayId);
    assert.deepEqual(result.gameState, [first, second]);
    assert.deepEqual(result.otherEntries, [{ key: '2', raw: 'Runtime warning' }]);
    assert.deepEqual(result.coverage, { count: 2, firstTick: 1, lastTick: 3, duplicates: [], gaps: [2] });
});

test('splits Arena console calls joined under the same tick without changing either JSON record', () => {
    const joined = `${mapEntry()}\n${entry(1)}`;
    const result = parseCacheEntry(cacheFrame({ 1: joined, 2: entry(2) }));
    assert.equal(result.kind, 'log');
    assert.deepEqual(result.map, JSON.parse(mapEntry()).map);
    assert.deepEqual(result.gameState, [entry(1), entry(2)]);
    assert.deepEqual(result.otherEntries, []);
    assert.deepEqual(result.coverage, { count: 2, firstTick: 1, lastTick: 2, duplicates: [], gaps: [] });
    const bad = parseCacheEntry(cacheFrame({ 1: `${mapEntry()}\n{"type":"game-state",broken` }));
    assert.equal(bad.kind, 'malformed');
});

test('imports build-tagged allocation diagnostics separately from JSONL and retains legacy captures', async t => {
    const { root, cache } = workspace(t);
    const buildId = 'd'.repeat(64);
    const diagnostic = JSON.stringify({ type: 'flag-allocation', buildId,
        phase: 'before-actions', tick: 1, event: 'reject', reason: 'no-eligible-target',
        firstFlagId: 'flag', state: null, objectiveId: 'flag', evaluations: [] });
    const source = path.join(cache, 'diagnostic');
    fs.writeFileSync(source, cacheFrame({ 1: [tagged(mapEntry(), buildId),
        tagged(entry(1), buildId), diagnostic].join('\n') }, { tick: 1 }));
    const imported = await importCacheFile(root, source);
    assert.equal(imported.record.buildId, buildId);
    assert.deepEqual(imported.record.otherEntries, [{ key: '1:3', raw: diagnostic, type: 'flag-allocation' }]);
    assert.equal(fs.readFileSync(path.join(root, 'replay_logs', imported.record.outputPath), 'utf8'),
        `${tagged(entry(1), buildId)}\n`);
    const manifest = JSON.parse(fs.readFileSync(path.join(root, 'replay_logs', 'manifest.json')));
    assert.deepEqual(manifest.records[0].otherEntries, imported.record.otherEntries);
    assert.equal(parseCacheEntry(cacheFrame({ 1: mappedFirst() })).kind, 'log');
    assert.equal(parseCacheEntry(cacheFrame({ 1: tagged(entry(1), buildId),
        2: tagged(diagnostic, 'e'.repeat(64)) })).kind, 'malformed');
    assert.equal(parseCacheEntry(cacheFrame({ 1: tagged(entry(1), buildId),
        2: '{"type":"flag-allocation",broken' })).kind, 'malformed');
});

test('imports escort diagnostics as typed non-error entries without changing game-state JSONL', async t => {
    const { root, cache } = workspace(t);
    const buildId = 'a'.repeat(64);
    const assign = JSON.stringify({ type: 'healer-escort', buildId, tick: 1,
        phase: 'before-actions', event: 'assign', reason: 'local-engagement',
        healerId: 'healer', allyId: 'melee', range: 4, targetId: null, returnCode: null });
    const attempt = JSON.stringify({ type: 'healer-escort', buildId, tick: 1,
        phase: 'movement', event: 'move-attempt', reason: null,
        healerId: 'healer', allyId: 'melee', range: 4, targetId: 'melee', returnCode: -11 });
    const source = path.join(cache, 'escort');
    fs.writeFileSync(source, cacheFrame({ 1: [tagged(mapEntry(), buildId), tagged(entry(1), buildId),
        assign, attempt].join('\n') }, { tick: 1 }));
    const imported = await importCacheFile(root, source);
    assert.equal(imported.record.buildId, buildId);
    assert.deepEqual(imported.record.otherEntries, [
        { key: '1:3', raw: assign, type: 'healer-escort' },
        { key: '1:4', raw: attempt, type: 'healer-escort' },
    ]);
    assert.equal(fs.readFileSync(path.join(root, 'replay_logs', imported.record.outputPath), 'utf8'),
        `${tagged(entry(1), buildId)}\n`);
    assert.equal(parseCacheEntry(cacheFrame({ 1: tagged(entry(1), buildId),
        2: tagged(attempt, 'b'.repeat(64)) })).kind, 'malformed');
    assert.equal(parseCacheEntry(cacheFrame({ 1: tagged(entry(1), buildId),
        2: '{"type":"healer-escort",broken' })).kind, 'malformed');
    assert.equal(parseCacheEntry(cacheFrame({ 1: tagged(entry(1), buildId),
        2: JSON.stringify({ ...JSON.parse(attempt), targetId: 'wrong' }) })).kind, 'malformed');
    assert.equal(parseCacheEntry(cacheFrame({ 1: mappedFirst() })).kind, 'log');
});

test('imports membership evidence separately, preserves provenance, and closes covered ticks', async t => {
    const { root, cache } = workspace(t);
    const baseline = JSON.stringify(evidenceBaseline());
    const closure = JSON.stringify(evidenceCoverage(1, 1, { 'membership-baseline': 1 }));
    const source = path.join(cache, 'membership');
    fs.writeFileSync(source, cacheFrame({ 1: [tagged(mapEntry(), evidenceBuildId),
        tagged(entry(1), evidenceBuildId), baseline, closure].join('\n') }, { tick: 1 }));
    const imported = await importCacheFile(root, source);
    assert.equal(imported.record.buildId, evidenceBuildId);
    assert.deepEqual(imported.record.otherEntries, [
        { key: '1:3', raw: baseline, type: 'membership-baseline', formatVersion: 1 },
        { key: '1:4', raw: closure, type: 'evidence-coverage', formatVersion: 1 },
    ]);
    assert.deepEqual(imported.record.diagnosticCoverage, {
        formatVersion: 1, firstTick: 1, lastTick: 1, versions: [1],
        coveredTypes: ['membership-baseline', 'membership-change'],
        completeTicks: [1], missingClosures: [], gaps: [], duplicateRecordIds: [], conflicts: [],
        correlationIssues: [],
        typeCounts: { 'membership-baseline': 1, 'membership-change': 0,
            'action-decision': 0, 'action-attempt': 0, 'evidence-coverage': 1 },
        channelCounts: { movement: 0, healing: 0, combat: 0 },
    });
    assert.equal(fs.readFileSync(path.join(root, 'replay_logs', imported.record.outputPath), 'utf8'),
        `${tagged(entry(1), evidenceBuildId)}\n`);
    const manifest = JSON.parse(fs.readFileSync(path.join(root, 'replay_logs', 'manifest.json')));
    assert.deepEqual(manifest.records[0].diagnosticCoverage, imported.record.diagnosticCoverage);
});

test('imports correlated action evidence without changing game-state JSONL', async t => {
    const { root, cache } = workspace(t);
    const movement = actionDecision(4, 0, 'movement', 'selected',
        [{ method: 'moveTo', target: actionTarget() }], 'combat-approach');
    const attempt = actionAttempt(4, 1, movement, 0, -11);
    const healing = actionDecision(4, 2, 'healing', 'no-action', [], 'no-functioning-heal');
    const combat = actionDecision(4, 3, 'combat', 'no-action', [], 'no-target-in-range');
    const closure = actionCoverage(4, 4, { 'action-decision': 3, 'action-attempt': 1,
        'movement-decisions': 1, 'healing-decisions': 1, 'combat-decisions': 1 });
    const raw = [tagged(mapEntry(), evidenceBuildId), tagged(entry(4), evidenceBuildId),
        movement, attempt, healing, combat, closure]
        .map(item => typeof item === 'string' ? item : JSON.stringify(item)).join('\n');
    const source = path.join(cache, 'actions');
    fs.writeFileSync(source, cacheFrame({ 4: raw }, { tick: 4 }));

    const imported = await importCacheFile(root, source);
    assert.equal(imported.record.otherEntries.length, 5);
    assert.deepEqual(imported.record.otherEntries.map(item => item.type),
        ['action-decision', 'action-attempt', 'action-decision', 'action-decision', 'evidence-coverage']);
    assert.deepEqual(imported.record.diagnosticCoverage.completeTicks, [4]);
    assert.deepEqual(imported.record.diagnosticCoverage.coveredTypes,
        ['membership-baseline', 'membership-change', 'action-decision', 'action-attempt']);
    assert.deepEqual(imported.record.diagnosticCoverage.channelCounts,
        { movement: 1, healing: 1, combat: 1 });
    assert.deepEqual(imported.record.diagnosticCoverage.correlationIssues, []);
    assert.equal(fs.readFileSync(path.join(root, 'replay_logs', imported.record.outputPath), 'utf8'),
        `${tagged(entry(4), evidenceBuildId)}\n`);
});

test('persists and reviews diagnostic-only evidence without inventing a JSONL', async t => {
    const { root, cache } = workspace(t);
    const mapSource = path.join(cache, 'map');
    fs.writeFileSync(mapSource, cacheFrame({ 1: mapEntry() }, { tick: 1 }));
    assert.equal((await importCacheFile(root, mapSource)).kind, 'mapped');

    const hold = actionDecision(4, 0, 'movement', 'hold', [], 'combat-in-range');
    const closure = actionCoverage(4, 1, { 'action-decision': 1, 'movement-decisions': 1 });
    const source = path.join(cache, 'diagnostics');
    fs.writeFileSync(source, cacheFrame({ 4: `${JSON.stringify(hold)}\n${JSON.stringify(closure)}` },
        { tick: 4 }));

    const imported = await importCacheFile(root, source);
    assert.equal(imported.kind, 'imported');
    assert.equal(imported.record.outputPath, null);
    assert.equal(imported.record.outputFingerprint, null);
    assert.equal(imported.record.status, 'claim');
    assert.equal(imported.record.sourceEntry, source);
    assert.equal(imported.record.requestedTick, 4);
    assert.match(imported.record.sourceKey,
        new RegExp(`https://arena\\.screeps\\.com/api/game/${replayId}/log/4$`));
    assert.match(imported.record.fingerprint, /^[a-f0-9]{64}$/);
    assert.equal(imported.record.buildId, evidenceBuildId);
    assert.equal(imported.record.mapId, imported.record.mapChecksum);
    assert.match(imported.record.mapFile, /^pain_and_gain_map_/);
    assert.deepEqual(imported.record.coverage,
        { count: 0, firstTick: null, lastTick: null, duplicates: [], gaps: [] });
    assert.deepEqual(imported.record.diagnosticCoverage.completeTicks, [4]);
    assert.deepEqual(imported.record.otherEntries.map(item => item.type),
        ['action-decision', 'evidence-coverage']);
    assert.deepEqual(fs.readdirSync(path.join(root, 'replay_logs'))
        .filter(name => name.endsWith('.jsonl')), []);

    const reloaded = await reconcileCleanup(root);
    assert.equal(reloaded.records.length, 1);
    assert.equal(reloaded.records[0].fingerprint, imported.record.fingerprint);
    assert.equal(reloaded.records[0].outputPath, null);
    assert.deepEqual(reloaded.records[0].otherEntries, imported.record.otherEntries);
    assert.deepEqual(reloaded.records[0].diagnosticCoverage, imported.record.diagnosticCoverage);
    assert.equal((await importCacheFile(root, source)).kind, 'deduplicated');
    assert.equal(JSON.parse(fs.readFileSync(path.join(root, 'replay_logs', 'manifest.json')))
        .records.length, 1);

    await updateReview(root, 'claim', replayId, imported.record.fingerprint, 'codex/evidence-only');
    let persisted = JSON.parse(fs.readFileSync(path.join(root, 'replay_logs', 'manifest.json')))
        .records[0];
    assert.equal(persisted.reviews['codex/evidence-only'].examinedAt, null);
    assert.equal(persisted.reviews['codex/evidence-only'].completedAt, null);
    await updateReview(root, 'examined', replayId, imported.record.fingerprint, 'codex/evidence-only');
    persisted = JSON.parse(fs.readFileSync(path.join(root, 'replay_logs', 'manifest.json')))
        .records[0];
    assert.notEqual(persisted.reviews['codex/evidence-only'].examinedAt, null);
    assert.equal(persisted.reviews['codex/evidence-only'].completedAt, null);
    const done = await updateReview(root, 'done', replayId, imported.record.fingerprint,
        'codex/evidence-only');
    assert.equal(done.status, 'done');
    const cleaned = JSON.parse(fs.readFileSync(path.join(root, 'replay_logs', 'manifest.json')));
    assert.equal(cleaned.records.length, 0);
    assert.equal(cleaned.maps.length, 1);
    assert.equal(cleaned.replays[0].status, 'active');
    assert.ok(cleaned.replays[0].retiredFingerprints.includes(imported.record.fingerprint));
    assert.equal((await importCacheFile(root, source)).kind, 'deduplicated');
});

test('imports and persists diagnostic-only CPU evidence with versioned coverage', async t => {
    const { root, cache } = workspace(t);
    const mapSource = path.join(cache, 'map');
    fs.writeFileSync(mapSource, cacheFrame({ 1: mapEntry() }, { tick: 1 }));
    assert.equal((await importCacheFile(root, mapSource)).kind, 'mapped');

    const sample = cpuSample(4);
    const closure = cpuCoverage(4, 1, { 'runtime-cpu': 1 });
    const source = path.join(cache, 'cpu');
    fs.writeFileSync(source, cacheFrame({ 4: `${JSON.stringify(sample)}\n${JSON.stringify(closure)}` },
        { tick: 4 }));
    const imported = await importCacheFile(root, source);
    assert.equal(imported.kind, 'imported');
    assert.equal(imported.record.outputPath, null);
    assert.equal(imported.record.outputFingerprint, null);
    assert.deepEqual(imported.record.otherEntries.map(item => [item.type, item.formatVersion]),
        [['runtime-cpu', 1], ['evidence-coverage', 2]]);
    assert.deepEqual(imported.record.diagnosticCoverage.completeTicks, [4]);
    assert.deepEqual(imported.record.diagnosticCoverage.coveredTypes,
        ['membership-baseline', 'membership-change', 'action-decision', 'action-attempt', 'runtime-cpu']);
    assert.equal(imported.record.diagnosticCoverage.typeCounts['runtime-cpu'], 1);
    const reloaded = await reconcileCleanup(root);
    assert.deepEqual(reloaded.records[0].otherEntries, imported.record.otherEntries);
    assert.deepEqual(reloaded.records[0].diagnosticCoverage, imported.record.diagnosticCoverage);
    assert.equal((await importCacheFile(root, source)).kind, 'deduplicated');

    const fileSample = cpuSample(5);
    const fileClosure = cpuCoverage(5, 1, { 'runtime-cpu': 1 });
    const fileSource = path.join(cache, 'cpu-with-state');
    fs.writeFileSync(fileSource, cacheFrame({ 5: [tagged(entry(5), evidenceBuildId),
        JSON.stringify(fileSample), JSON.stringify(fileClosure)].join('\n') }, { tick: 5 }));
    const fileBacked = await importCacheFile(root, fileSource);
    assert.match(fileBacked.record.outputPath, /\.jsonl$/);
    assert.deepEqual(fileBacked.record.otherEntries.map(item => item.type),
        ['runtime-cpu', 'evidence-coverage']);
    assert.equal(fs.readFileSync(path.join(root, 'replay_logs', fileBacked.record.outputPath), 'utf8'),
        `${tagged(entry(5), evidenceBuildId)}\n`);

    const invalid = parseCacheEntry(cacheFrame({ 4: JSON.stringify(cpuSample(4, 0,
        { elapsedNs: -1 })) }, { tick: 4 }));
    assert.equal(invalid.kind, 'malformed');
    const unsupported = parseCacheEntry(cacheFrame({ 4: JSON.stringify(cpuSample(4, 0,
        { formatVersion: 2 })) }, { tick: 4 }));
    assert.equal(unsupported.kind, 'unsupported');
});

test('retries deferred diagnostic-only evidence after its map arrives without duplication', async t => {
    const { root, cache } = workspace(t);
    const hold = actionDecision(5, 0, 'movement', 'hold', [], 'combat-in-range');
    const closure = actionCoverage(5, 1, { 'action-decision': 1, 'movement-decisions': 1 });
    const diagnosticSource = path.join(cache, 'a_diagnostics');
    fs.writeFileSync(diagnosticSource,
        cacheFrame({ 5: `${JSON.stringify(hold)}\n${JSON.stringify(closure)}` }, { tick: 5 }));
    const mapSource = path.join(cache, 'z_map');
    fs.writeFileSync(mapSource, cacheFrame({ 1: mapEntry() }, { tick: 1 }));

    const seen = new Map();
    const events = await scanCache(root, cache, seen);
    assert.deepEqual(events.map(event => event.kind), ['mapped', 'imported']);
    const record = events[1].record;
    assert.equal(record.outputPath, null);
    assert.deepEqual(record.diagnosticCoverage.completeTicks, [5]);
    assert.deepEqual(await scanCache(root, cache, seen), []);
    assert.equal((await importCacheFile(root, diagnosticSource)).kind, 'deduplicated');
    const manifest = JSON.parse(fs.readFileSync(path.join(root, 'replay_logs', 'manifest.json')));
    assert.equal(manifest.records.length, 1);
    assert.equal(manifest.records[0].fingerprint, record.fingerprint);
});

test('persists diagnostic-only missing closures and sequence gaps as incomplete evidence', async t => {
    const { root, cache } = workspace(t);
    const mapSource = path.join(cache, 'map');
    fs.writeFileSync(mapSource, cacheFrame({ 1: mapEntry() }, { tick: 1 }));
    await importCacheFile(root, mapSource);

    const unclosed = actionDecision(5, 0, 'movement', 'hold', [], 'combat-in-range');
    const afterGap = actionDecision(6, 1, 'movement', 'hold', [], 'combat-in-range');
    const closure = actionCoverage(6, 2, { 'action-decision': 1, 'movement-decisions': 1 });
    const source = path.join(cache, 'incomplete-diagnostics');
    fs.writeFileSync(source, cacheFrame({
        5: JSON.stringify(unclosed),
        6: `${JSON.stringify(afterGap)}\n${JSON.stringify(closure)}`,
    }, { tick: 6 }));

    const imported = await importCacheFile(root, source);
    assert.equal(imported.kind, 'imported');
    assert.equal(imported.record.outputPath, null);
    assert.deepEqual(imported.record.diagnosticCoverage.completeTicks, []);
    assert.deepEqual(imported.record.diagnosticCoverage.missingClosures, [5]);
    assert.deepEqual(imported.record.diagnosticCoverage.gaps, [{
        tick: 6, expectedSequences: [0, 1], actualSequences: [1], countMismatch: false,
    }]);
    assert.equal(imported.record.otherEntries.length, 3);
    const persisted = JSON.parse(fs.readFileSync(path.join(root, 'replay_logs', 'manifest.json')))
        .records[0];
    assert.deepEqual(persisted.diagnosticCoverage, imported.record.diagnosticCoverage);
    assert.deepEqual(persisted.otherEntries, imported.record.otherEntries);
});

test('retains diagnostic-only M2 coverage while map-only responses remain record-free', async t => {
    const { root, cache } = workspace(t);
    const mapSource = path.join(cache, 'map');
    fs.writeFileSync(mapSource, cacheFrame({ 1: mapEntry() }, { tick: 1 }));
    assert.equal((await importCacheFile(root, mapSource)).kind, 'mapped');
    let manifest = JSON.parse(fs.readFileSync(path.join(root, 'replay_logs', 'manifest.json')));
    assert.equal(manifest.records.length, 0);

    const baseline = evidenceBaseline(2, 0);
    const closure = evidenceCoverage(2, 1, { 'membership-baseline': 1 });
    const source = path.join(cache, 'm2-diagnostics');
    fs.writeFileSync(source,
        cacheFrame({ 2: `${JSON.stringify(baseline)}\n${JSON.stringify(closure)}` }, { tick: 2 }));
    const imported = await importCacheFile(root, source);
    assert.equal(imported.kind, 'imported');
    assert.equal(imported.record.outputPath, null);
    assert.deepEqual(imported.record.diagnosticCoverage.coveredTypes,
        ['membership-baseline', 'membership-change']);
    assert.deepEqual(imported.record.diagnosticCoverage.completeTicks, [2]);
    manifest = JSON.parse(fs.readFileSync(path.join(root, 'replay_logs', 'manifest.json')));
    assert.equal(manifest.records.length, 1);
});

test('reports missing, orphaned, and mismatched action attempts as incomplete evidence', () => {
    const movement = actionDecision(5, 0, 'movement', 'selected',
        [{ method: 'moveTo', target: actionTarget() }], 'combat-approach');
    const missing = parseCacheEntry(cacheFrame({ 5: [tagged(entry(5), evidenceBuildId),
        JSON.stringify(movement), JSON.stringify(actionCoverage(5, 1,
            { 'action-decision': 1, 'movement-decisions': 1 }))].join('\n') }));
    assert.deepEqual(missing.diagnosticCoverage.completeTicks, []);
    assert.deepEqual(missing.diagnosticCoverage.correlationIssues,
        [{ tick: 5, kind: 'missing-attempt', actionId: '5:0#0' }]);

    const orphan = { ...actionAttempt(6, 0, { ...movement, tick: 6, phase: 'movement',
        decisionId: '6:9', actions: [{ ...movement.actions[0], actionId: '6:9#0' }] }, 0),
    };
    const orphaned = parseCacheEntry(cacheFrame({ 6: [tagged(entry(6), evidenceBuildId),
        JSON.stringify(orphan), JSON.stringify(actionCoverage(6, 1,
            { 'action-attempt': 1 }))].join('\n') }));
    assert.equal(orphaned.diagnosticCoverage.correlationIssues[0].kind, 'orphan-attempt');

    const wrong = { ...actionAttempt(7, 1, { ...movement, tick: 7, phase: 'movement',
        decisionId: '7:0', actions: [{ ...movement.actions[0], actionId: '7:0#0' }] }, 0),
        actorId: 'other' };
    const decision = { ...movement, tick: 7, recordId: '7:0', decisionId: '7:0',
        actions: [{ ...movement.actions[0], actionId: '7:0#0' }] };
    const mismatched = parseCacheEntry(cacheFrame({ 7: [tagged(entry(7), evidenceBuildId),
        JSON.stringify(decision), JSON.stringify(wrong), JSON.stringify(actionCoverage(7, 2,
            { 'action-decision': 1, 'action-attempt': 1, 'movement-decisions': 1 }))].join('\n') }));
    assert.equal(mismatched.diagnosticCoverage.correlationIssues[0].kind, 'mismatched-attempt');
    assert.deepEqual(mismatched.diagnosticCoverage.completeTicks, []);

    const lateDecision = actionDecision(9, 1, 'movement', 'selected',
        [{ method: 'moveTo', target: actionTarget() }], 'combat-approach');
    const earlyAttempt = actionAttempt(9, 0, lateDecision, 0);
    const misordered = parseCacheEntry(cacheFrame({ 9: [tagged(entry(9), evidenceBuildId),
        JSON.stringify(earlyAttempt), JSON.stringify(lateDecision), JSON.stringify(actionCoverage(9, 2,
            { 'action-decision': 1, 'action-attempt': 1, 'movement-decisions': 1 }))].join('\n') }));
    assert.ok(misordered.diagnosticCoverage.correlationIssues.some(issue =>
        issue.kind === 'misordered-attempt'));
    assert.deepEqual(misordered.diagnosticCoverage.completeTicks, []);

    const tactics = actionDecision(10, 0, 'healing', 'no-action', [], 'no-functioning-heal');
    const movementAfter = actionDecision(10, 1, 'movement', 'hold', [], 'combat-in-range');
    const reversedPhases = parseCacheEntry(cacheFrame({ 10: [tagged(entry(10), evidenceBuildId),
        JSON.stringify(tactics), JSON.stringify(movementAfter), JSON.stringify(actionCoverage(10, 2,
            { 'action-decision': 2, 'movement-decisions': 1, 'healing-decisions': 1 }))].join('\n') }));
    assert.ok(reversedPhases.diagnosticCoverage.correlationIssues.some(issue =>
        issue.kind === 'phase-order'));
    assert.deepEqual(reversedPhases.diagnosticCoverage.completeTicks, []);
});

test('canonically deduplicates action records and reports action conflicts and missing closure', () => {
    const hold = actionDecision(8, 0, 'movement', 'hold', [], 'combat-in-range');
    const reordered = { actions: hold.actions, reason: hold.reason, outcome: hold.outcome,
        actorId: hold.actorId, channel: hold.channel, decisionId: hold.decisionId,
        recordId: hold.recordId, sequence: hold.sequence, phase: hold.phase, tick: hold.tick,
        buildId: hold.buildId, formatVersion: hold.formatVersion, type: hold.type };
    const duplicate = parseCacheEntry(cacheFrame({ 8: [tagged(entry(8), evidenceBuildId),
        JSON.stringify(hold), JSON.stringify(reordered), JSON.stringify(actionCoverage(8, 1,
            { 'action-decision': 1, 'movement-decisions': 1 }))].join('\n') }));
    assert.deepEqual(duplicate.diagnosticCoverage.completeTicks, [8]);
    assert.equal(duplicate.diagnosticCoverage.duplicateRecordIds[0].recordId, '8:0');

    const conflicting = { ...hold, reason: 'flag-fallback' };
    const conflict = parseCacheEntry(cacheFrame({ 8: [tagged(entry(8), evidenceBuildId),
        JSON.stringify(hold), JSON.stringify(conflicting), JSON.stringify(actionCoverage(8, 1,
            { 'action-decision': 1, 'movement-decisions': 1 }))].join('\n') }));
    assert.deepEqual(conflict.diagnosticCoverage.completeTicks, []);
    assert.equal(conflict.diagnosticCoverage.conflicts[0].recordId, '8:0');

    const truncated = parseCacheEntry(cacheFrame({ 8: [tagged(entry(8), evidenceBuildId),
        JSON.stringify(hold)].join('\n') }));
    assert.deepEqual(truncated.diagnosticCoverage.missingClosures, [8]);
    assert.deepEqual(truncated.diagnosticCoverage.completeTicks, []);
});

test('reports exact diagnostic duplicates, conflicts, gaps, and legacy unknown coverage', () => {
    const baseline = evidenceBaseline();
    const reordered = { recordId: baseline.recordId, sequence: baseline.sequence,
        members: baseline.members, squads: baseline.squads, lastTick: baseline.lastTick,
        initializationReason: baseline.initializationReason, initialized: baseline.initialized,
        epoch: baseline.epoch, phase: baseline.phase, tick: baseline.tick,
        buildId: baseline.buildId, formatVersion: baseline.formatVersion, type: baseline.type };
    const complete = parseCacheEntry(cacheFrame({ 1: [tagged(entry(1), evidenceBuildId),
        JSON.stringify(baseline), JSON.stringify(reordered),
        JSON.stringify(evidenceCoverage(1, 1, { 'membership-baseline': 1 }))].join('\n') }));
    assert.deepEqual(complete.diagnosticCoverage.completeTicks, [1]);
    assert.deepEqual(complete.diagnosticCoverage.duplicateRecordIds,
        [{ tick: 1, recordId: '1:0', count: 2, sources: ['1:2', '1:3'] }]);

    const conflicting = { ...baseline, initializationReason: 'initial-tick-missed' };
    const conflict = parseCacheEntry(cacheFrame({ 1: [tagged(entry(1), evidenceBuildId),
        JSON.stringify(baseline), JSON.stringify(conflicting),
        JSON.stringify(evidenceCoverage(1, 1, { 'membership-baseline': 1 }))].join('\n') }));
    assert.deepEqual(conflict.diagnosticCoverage.completeTicks, []);
    assert.equal(conflict.diagnosticCoverage.conflicts[0].recordId, '1:0');

    const gap = parseCacheEntry(cacheFrame({ 1: [tagged(entry(1), evidenceBuildId),
        JSON.stringify({ ...evidenceChange(1, 1), recordId: '1:1' }),
        JSON.stringify(evidenceCoverage(1, 2, { 'membership-change': 1 }))].join('\n') }));
    assert.deepEqual(gap.diagnosticCoverage.gaps[0].expectedSequences, [0, 1]);
    assert.deepEqual(gap.diagnosticCoverage.gaps[0].actualSequences, [1]);

    const zero = parseCacheEntry(cacheFrame({ 1: [tagged(entry(2), evidenceBuildId),
        JSON.stringify(evidenceCoverage(2, 0))].join('\n') }));
    assert.deepEqual(zero.diagnosticCoverage.completeTicks, [2]);
    assert.deepEqual(zero.diagnosticCoverage.missingClosures, []);

    const legacy = parseCacheEntry(cacheFrame({ 1: entry(1), 2: entry(2) }));
    assert.deepEqual(legacy.diagnosticCoverage.completeTicks, []);
    assert.deepEqual(legacy.diagnosticCoverage.missingClosures, [1, 2]);
    assert.deepEqual(legacy.diagnosticCoverage.coveredTypes, []);
    assert.deepEqual(legacy.diagnosticCoverage.versions, []);
});

test('only closure records can use the sequence at the documented count limit', () => {
    for (const make of [evidenceBaseline, evidenceChange, cpuSample,
        (tick, seq) => actionDecision(tick, seq, 'combat', 'no-action')]) {
        const parse = seq => parseCacheEntry(cacheFrame({ 1: JSON.stringify(make(1, seq)) }));
        assert.equal(parse(99_999).kind, 'log');
        assert.equal(parse(100_000).kind, 'malformed');
    }
});

test('cache parsing checks replay identity before extracting any retained record', () => {
    const decision = actionDecision(1, 0, 'combat', 'selected', [{ method: 'attack', target: actionTarget() }]);
    for (const record of [JSON.parse(entry(1)), JSON.parse(mapEntry()), evidenceBaseline(), evidenceChange(1),
        decision, actionAttempt(1, 1, decision, 0), cpuSample(1), evidenceCoverage(1, 0),
        { type: 'flag-allocation', tick: 1, phase: 'before-actions', event: 'assign', reason: 'test', state: null },
        { type: 'healer-escort', tick: 1, phase: 'before-actions', event: 'assign', healerId: 'a', allyId: 'b',
            reason: null, range: null, targetId: null, returnCode: null }]) {
        const parse = id => parseCacheEntry(cacheFrame({ 1: JSON.stringify({ ...record, replayId: id }) }));
        assert.equal(parse(replayId).kind, 'log', record.type);
        assert.match(parse('f'.repeat(24)).message, /Conflicting declared replay identity/, record.type);
    }
});

test('rejects malformed diagnostics and unsupported evidence versions', () => {
    const badEnvelope = { ...evidenceBaseline(), recordId: 'wrong' };
    assert.equal(parseCacheEntry(cacheFrame({ 1: JSON.stringify(badEnvelope) })).kind, 'malformed');
    assert.equal(parseCacheEntry(cacheFrame({ 1: JSON.stringify({ ...evidenceBaseline(), formatVersion: 2 }) })).kind,
        'unsupported');
    assert.equal(parseCacheEntry(cacheFrame({ 1: JSON.stringify({
        type: 'action-decision', formatVersion: 1, buildId: evidenceBuildId,
        tick: 1, phase: 'movement', sequence: 0, recordId: '1:0',
    }) })).kind, 'malformed');
    assert.equal(parseCacheEntry(cacheFrame({ 1: JSON.stringify({
        ...actionDecision(1, 0, 'movement', 'hold', [], 'combat-in-range'), formatVersion: 2,
    }) })).kind, 'unsupported');
    assert.equal(parseCacheEntry(cacheFrame({ 1: JSON.stringify({
        ...evidenceCoverage(1, 0), coveredTypes: ['membership-baseline', 'membership-change', 'action-decision'],
    }) })).kind, 'malformed');
    assert.equal(parseCacheEntry(cacheFrame({ 1: JSON.stringify({
        ...evidenceCoverage(1, 0),
        coveredTypes: ['membership-baseline', 'membership-change', 'action-decision', 'action-attempt'],
    }) })).kind, 'log');
});

test('preserves replay build identity across chunks and rejects conflicting or mixed IDs', async t => {
    const { root, cache } = workspace(t);
    const firstId = 'a'.repeat(64);
    const otherId = 'b'.repeat(64);
    const first = path.join(cache, 'first');
    fs.writeFileSync(first, cacheFrame({ 1: tagged(mapEntry(), firstId) + '\n' + tagged(entry(1), firstId) }, { tick: 1 }));
    const firstRecord = (await importCacheFile(root, first)).record;
    assert.equal(firstRecord.buildId, firstId);
    assert.equal(fs.readFileSync(path.join(root, 'replay_logs', firstRecord.outputPath), 'utf8'),
        tagged(entry(1), firstId) + '\n');
    const later = path.join(cache, 'later');
    fs.writeFileSync(later, cacheFrame({ 2: tagged(entry(2), firstId) }, { tick: 2 }));
    assert.equal((await importCacheFile(root, later)).record.buildId, firstId);
    const conflict = path.join(cache, 'conflict');
    fs.writeFileSync(conflict, cacheFrame({ 3: tagged(entry(3), otherId) }, { tick: 3 }));
    await assert.rejects(importCacheFile(root, conflict), /Conflicting build IDs/);
    const manifest = JSON.parse(fs.readFileSync(path.join(root, 'replay_logs', 'manifest.json')));
    assert.equal(manifest.replays[0].buildId, firstId);
    assert.equal(manifest.records.length, 2);
    assert.equal(parseCacheEntry(cacheFrame({ 1: tagged(mapEntry(), firstId) + '\n' + entry(1) })).kind, 'malformed');
    assert.equal(parseCacheEntry(cacheFrame({ 1: tagged(entry(1), 'invalid') })).kind, 'malformed');
    assert.equal(parseCacheEntry(cacheFrame({ 1: tagged(entry(1), firstId), 2: tagged(entry(2), otherId) })).kind, 'malformed');
});

test('legacy chunks retain unknown provenance when a later tagged chunk identifies the replay', async t => {
    const { root, cache } = workspace(t);
    const first = path.join(cache, 'first');
    fs.writeFileSync(first, cacheFrame({ 1: mappedFirst() }, { tick: 1 }));
    const oldRecord = (await importCacheFile(root, first)).record;
    assert.equal(oldRecord.buildId, null);
    const later = path.join(cache, 'later');
    const buildId = 'c'.repeat(64);
    fs.writeFileSync(later, cacheFrame({ 2: tagged(entry(2), buildId) }, { tick: 2 }));
    assert.equal((await importCacheFile(root, later)).record.buildId, buildId);
    const manifest = JSON.parse(fs.readFileSync(path.join(root, 'replay_logs', 'manifest.json')));
    assert.equal(manifest.replays[0].buildId, buildId);
    assert.equal(manifest.records.find(record => record.fingerprint === oldRecord.fingerprint).buildId, null);
});

test('a tagged map-only response establishes the build ID for later chunks', async t => {
    const { root, cache } = workspace(t);
    const buildId = 'f'.repeat(64);
    const mapSource = path.join(cache, 'map');
    fs.writeFileSync(mapSource, cacheFrame({ 1: tagged(mapEntry(), buildId) }, { tick: 1 }));
    assert.equal((await importCacheFile(root, mapSource)).kind, 'mapped');
    const gameSource = path.join(cache, 'game');
    fs.writeFileSync(gameSource, cacheFrame({ 2: tagged(entry(2), buildId) }, { tick: 2 }));
    assert.equal((await importCacheFile(root, gameSource)).record.buildId, buildId);
    const manifest = JSON.parse(fs.readFileSync(path.join(root, 'replay_logs', 'manifest.json')));
    assert.equal(manifest.replays[0].buildId, buildId);
    assert.equal(manifest.records.length, 1);
});

test('validates and registers unique maps, then links only explicitly associated replay logs', async t => {
    const { root, cache } = workspace(t);
    const late = path.join(cache, 'late_0');
    const first = path.join(cache, 'first_0');
    fs.writeFileSync(late, cacheFrame({ 101: entry(101) }, { tick: 101 }));
    fs.writeFileSync(first, cacheFrame({ 1: mappedFirst() }, { tick: 1 }));
    assert.equal((await importCacheFile(root, late)).kind, 'deferred');
    assert.equal(fs.existsSync(path.join(root, 'replay_logs', `${replayId}.jsonl`)), false);
    const firstRecord = (await importCacheFile(root, first)).record;
    assert.equal(firstRecord.status, 'claim');
    assert.match(firstRecord.mapFile, /^pain_and_gain_map_\d{4}-\d{2}-\d{2}T\d{2}-\d{2}-\d{2}-\d{3}Z(?:-[a-f0-9]+)?\.json$/);
    const mapPath = path.join(root, 'replay_logs', firstRecord.mapFile);
    const { checksum, ...savedPayload } = JSON.parse(fs.readFileSync(mapPath, 'utf8'));
    assert.equal(checksum, firstRecord.mapChecksum);
    // Identity from the original checksum-free fixture, before this schema change.
    assert.equal(checksum, '1fdd5cce52cb8c24a5fcc12ea5fc9dc3824800e2354f895ee4885578d5428bd9');
    assert.equal(checksum, payloadDigest(savedPayload));
    assert.deepEqual(savedPayload, JSON.parse(mapEntry()).map);
    const lateRecord = (await importCacheFile(root, late)).record;
    assert.equal(fs.readFileSync(path.join(root, 'replay_logs', firstRecord.outputPath), 'utf8'), `${entry(1)}\n`);
    const manifest = JSON.parse(fs.readFileSync(path.join(root, 'replay_logs', 'manifest.json'), 'utf8'));
    assert.equal(manifest.version, 2);
    assert.equal(manifest.maps.length, 1);
    assert.equal(manifest.maps[0].id, firstRecord.mapId);
    assert.equal(manifest.maps[0].checksum, firstRecord.mapChecksum);
    assert.equal(manifest.maps[0].status, 'validated');
    assert.equal(manifest.replays[0].replayId, replayId);
    assert.equal(manifest.replays[0].mapId, firstRecord.mapId);
    assert.equal(manifest.replays[0].status, 'active');
    assert.equal(lateRecord.mapId, firstRecord.mapId);
    assert.equal(lateRecord.mapFile, firstRecord.mapFile);
    assert.equal((await importCacheFile(root, first)).kind, 'deduplicated');
    assert.equal(fs.readdirSync(path.join(root, 'replay_logs')).filter(name => name.startsWith('pain_and_gain_map_')).length, 1);

    const otherReplay = path.join(cache, 'other_0');
    fs.writeFileSync(otherReplay, cacheFrame({ 1: entry(1) }, { id: 'aaaaaaaaaaaaaaaaaaaaaaaa', tick: 1 }));
    assert.equal((await importCacheFile(root, otherReplay)).kind, 'deferred');
    fs.writeFileSync(otherReplay, cacheFrame({ 1: mapEntry(), 2: entry(1) }, { id: 'aaaaaaaaaaaaaaaaaaaaaaaa', tick: 1 }));
    assert.equal((await importCacheFile(root, otherReplay)).record.mapFile, firstRecord.mapFile);
    assert.equal(JSON.parse(fs.readFileSync(path.join(root, 'replay_logs', 'manifest.json'), 'utf8')).maps.length, 1);
    const changed = path.join(cache, 'changed_0');
    fs.writeFileSync(changed, cacheFrame({ 1: mapEntry(1), 2: entry(1) }, { id: 'bbbbbbbbbbbbbbbbbbbbbbbb', tick: 1 }));
    const changedRecord = (await importCacheFile(root, changed)).record;
    assert.notEqual(changedRecord.mapFile, firstRecord.mapFile);
    assert.equal(JSON.parse(fs.readFileSync(mapPath, 'utf8')).terrain.rows[0][0], 0);
    assert.equal(JSON.parse(fs.readFileSync(path.join(root, 'replay_logs', changedRecord.mapFile), 'utf8')).terrain.rows[0][0], 1);
});

test('upgrades verified legacy maps without changing identity, manifest state, or deduplication', async t => {
    const { root, cache } = workspace(t);
    const source = path.join(cache, 'first_0');
    fs.writeFileSync(source, cacheFrame({ 1: mappedFirst() }));
    const record = (await importCacheFile(root, source)).record;
    await updateReview(root, 'claim', replayId, record.fingerprint, 'codex/unfinished');
    await updateReview(root, 'examined', replayId, record.fingerprint, 'codex/unfinished');
    const dir = path.join(root, 'replay_logs');
    const manifestPath = path.join(dir, 'manifest.json');
    const manifest = JSON.parse(fs.readFileSync(manifestPath));
    manifest.replays[0].retiredFingerprints.push('f'.repeat(64));
    fs.writeFileSync(manifestPath, JSON.stringify(manifest));
    const manifestBefore = fs.readFileSync(manifestPath);
    const outputBefore = fs.readFileSync(path.join(dir, record.outputPath));
    const file = path.join(dir, record.mapFile);
    const { checksum, ...payload } = JSON.parse(fs.readFileSync(file));
    // Legacy formatting/key order is deliberately noncanonical.
    fs.writeFileSync(file, JSON.stringify({ terrain: payload.terrain, objects: payload.objects, arena: payload.arena }, null, 2));
    await assert.rejects(importCacheFile(root, source), /checksum mismatch/);
    assert.deepEqual(await upgradeMapChecksums(root), [{ file: record.mapFile, checksum, status: 'updated' }]);
    const upgraded = fs.readFileSync(file);
    assert.deepEqual(JSON.parse(upgraded), { ...payload, checksum });
    assert.equal(payloadDigest(JSON.parse(upgraded)), checksum);
    assert.deepEqual(await upgradeMapChecksums(root), [{ file: record.mapFile, checksum, status: 'verified' }]);
    assert.deepEqual(fs.readFileSync(file), upgraded);
    assert.deepEqual(fs.readFileSync(manifestPath), manifestBefore);
    assert.deepEqual(fs.readFileSync(path.join(dir, record.outputPath)), outputBefore);
    assert.equal((await importCacheFile(root, source)).kind, 'deduplicated');
    assert.equal(fs.readdirSync(dir).filter(name => name.startsWith('pain_and_gain_map_')).length, 1);
});

test('rejects tampered payloads and missing or mismatched saved checksums without blessing them', async t => {
    const { root, cache } = workspace(t);
    const source = path.join(cache, 'map_0');
    fs.writeFileSync(source, cacheFrame({ 1: mapEntry() }));
    await importCacheFile(root, source);
    const dir = path.join(root, 'replay_logs');
    const manifestPath = path.join(dir, 'manifest.json');
    const originalManifest = fs.readFileSync(manifestPath);
    const registration = JSON.parse(originalManifest).maps[0];
    const file = path.join(dir, registration.file);
    const original = JSON.parse(fs.readFileSync(file));
    const later = path.join(cache, 'later_0');
    fs.writeFileSync(later, cacheFrame({ 2: entry(2) }));
    for (const mutate of [
        map => { map.terrain.rows[0][0] = 1; },
        map => { map.checksum = 'f'.repeat(64); },
        map => { map.checksum = null; },
        map => { map.terrain.rows[0][0] = 1; map.checksum = payloadDigest(map); },
        map => { delete map.checksum; map.terrain.rows[0][0] = 1; },
        map => { map.objects.push({ type: 'Creep' }); },
    ]) {
        const map = structuredClone(original);
        mutate(map);
        const bytes = JSON.stringify(map);
        fs.writeFileSync(file, bytes);
        await assert.rejects(importCacheFile(root, later), /checksum mismatch/);
        const [result] = await upgradeMapChecksums(root);
        assert.equal(result.status, 'error');
        assert.match(result.message, /checksum mismatch/);
        assert.equal(fs.readFileSync(file, 'utf8'), bytes);
        assert.deepEqual(fs.readFileSync(manifestPath), originalManifest);
        assert.equal(fs.readdirSync(dir).filter(name => name.endsWith('.jsonl')).length, 0);
    }
});

test('map upgrades report individual failures and refuse symlink and traversal targets', async t => {
    const { root, cache } = workspace(t);
    const source = path.join(cache, 'map_0');
    fs.writeFileSync(source, cacheFrame({ 1: mapEntry() }));
    await importCacheFile(root, source);
    fs.writeFileSync(source, cacheFrame({ 1: mapEntry(1) }, { id: 'aaaaaaaaaaaaaaaaaaaaaaaa' }));
    await importCacheFile(root, source);
    const dir = path.join(root, 'replay_logs');
    const manifestPath = path.join(dir, 'manifest.json');
    const manifest = JSON.parse(fs.readFileSync(manifestPath));
    const first = path.join(dir, manifest.maps[0].file);
    const second = path.join(dir, manifest.maps[1].file);
    const { checksum, ...payload } = JSON.parse(fs.readFileSync(second));
    fs.writeFileSync(second, JSON.stringify(payload));
    const outside = path.join(root, 'outside.json');
    fs.copyFileSync(first, outside);
    const originalOutside = fs.readFileSync(outside);
    fs.unlinkSync(first);
    fs.symlinkSync(outside, first);
    const results = await upgradeMapChecksums(root);
    assert.equal(results[0].status, 'error');
    assert.match(results[0].message, /Unsafe existing map file/);
    assert.equal(results[1].status, 'updated');
    assert.equal(JSON.parse(fs.readFileSync(second)).checksum, checksum);
    assert.deepEqual(fs.readFileSync(outside), originalOutside);
    manifest.maps[0].file = '../outside.json';
    fs.writeFileSync(manifestPath, JSON.stringify(manifest));
    assert.match((await upgradeMapChecksums(root))[0].message, /Unsafe map filename/);
    assert.deepEqual(fs.readFileSync(outside), originalOutside);
});

test('reuses an orphaned legacy map and includes nested checksum fields in its identity', async t => {
    const { root, cache } = workspace(t);
    const dir = path.join(root, 'replay_logs');
    fs.mkdirSync(dir);
    const snapshot = JSON.parse(mapEntry());
    snapshot.map.objects[0].checksum = 'nested-payload';
    const expectedChecksum = payloadDigest(snapshot.map);
    const filename = 'pain_and_gain_map_2026-01-01T00-00-00-000Z.json';
    fs.writeFileSync(path.join(dir, filename), JSON.stringify(snapshot.map));
    const source = path.join(cache, 'map_0');
    fs.writeFileSync(source, cacheFrame({ 1: JSON.stringify(snapshot) }));
    const result = await importCacheFile(root, source);
    assert.equal(result.mapFile, filename);
    assert.equal(result.mapId, expectedChecksum);
    assert.equal(JSON.parse(fs.readFileSync(path.join(dir, filename))).checksum, expectedChecksum);
    assert.equal(fs.readdirSync(dir).filter(name => name.startsWith('pain_and_gain_map_')).length, 1);
    // A nested checksum is real map content, not excluded metadata.
    snapshot.map.objects[0].checksum = 'changed-nested-payload';
    fs.writeFileSync(source, cacheFrame({ 1: JSON.stringify(snapshot) }, { id: 'aaaaaaaaaaaaaaaaaaaaaaaa' }));
    assert.notEqual((await importCacheFile(root, source)).mapId, expectedChecksum);
});

test('a scan defers a response before its map and imports it after the map arrives', async t => {
    const { root, cache } = workspace(t);
    fs.writeFileSync(path.join(cache, 'a_late_0'), cacheFrame({ 101: entry(101) }, { tick: 101 }));
    fs.writeFileSync(path.join(cache, 'z_first_0'), cacheFrame({ 1: mappedFirst() }, { tick: 1 }));
    const events = await scanCache(root, cache, new Map());
    assert.equal(events.filter(event => event.kind === 'imported').length, 2);
    const manifest = JSON.parse(fs.readFileSync(path.join(root, 'replay_logs', 'manifest.json'), 'utf8'));
    assert.equal(manifest.records.length, 2);
    assert.ok(manifest.records.every(record => record.status === 'claim' && record.mapId === manifest.replays[0].mapId));
    assert.ok(manifest.records.every(record => fs.existsSync(path.join(root, 'replay_logs', record.outputPath))));
});

test('map-only response activates its replay; schema, checksum, and association gate later logs', async t => {
    const { root, cache } = workspace(t);
    const mapOnly = path.join(cache, 'map_0');
    const later = path.join(cache, 'later_0');
    fs.writeFileSync(mapOnly, cacheFrame({ 1: mapEntry() }, { tick: 1 }));
    fs.writeFileSync(later, cacheFrame({ 2: entry(2) }, { tick: 2 }));
    assert.equal((await importCacheFile(root, mapOnly)).kind, 'mapped');
    const dir = path.join(root, 'replay_logs');
    const manifestPath = path.join(dir, 'manifest.json');
    let manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
    assert.equal(manifest.records.length, 0);
    const registration = manifest.maps[0];
    const file = path.join(dir, registration.file);
    const original = fs.readFileSync(file);
    assert.equal(payloadDigest(JSON.parse(original)), registration.checksum);
    assert.equal(JSON.parse(original).checksum, registration.checksum);
    assert.equal((await importCacheFile(root, later)).record.status, 'claim');

    fs.writeFileSync(file, '{}\n');
    const more = path.join(cache, 'more_0');
    fs.writeFileSync(more, cacheFrame({ 3: entry(3) }, { tick: 3 }));
    await assert.rejects(importCacheFile(root, more), /Map schema or checksum mismatch/);
    assert.equal(fs.readdirSync(dir).filter(name => name.endsWith('.jsonl')).length, 1);
    fs.unlinkSync(file);
    await assert.rejects(importCacheFile(root, more), /ENOENT/);
    assert.equal(fs.readdirSync(dir).filter(name => name.endsWith('.jsonl')).length, 1);
    fs.writeFileSync(file, original);
    manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
    manifest.replays[0].status = 'inactive';
    fs.writeFileSync(manifestPath, JSON.stringify(manifest));
    assert.equal((await importCacheFile(root, more)).kind, 'deferred');
    assert.equal(JSON.parse(fs.readFileSync(manifestPath, 'utf8')).records.length, 1);
    await assert.rejects(importCacheFile(root, mapOnly), /not active/);
});

test('rejects malformed or conflicting map entries without linking them', async t => {
    const { root, cache } = workspace(t);
    assert.equal(parseCacheEntry(cacheFrame({ 1: '{"type":"map-state",broken' })).kind, 'malformed');
    const withCreep = JSON.parse(mapEntry());
    withCreep.map.objects.push({ type: 'Creep', id: 'owned' });
    assert.equal(parseCacheEntry(cacheFrame({ 1: JSON.stringify(withCreep) })).kind, 'malformed');
    withCreep.map.objects.pop();
    withCreep.map.creeps = [{ id: 'owned' }];
    assert.equal(parseCacheEntry(cacheFrame({ 1: JSON.stringify(withCreep) })).kind, 'malformed');
    assert.equal(parseCacheEntry(cacheFrame({ 1: mapEntry(), 2: mapEntry(1) })).kind, 'malformed');
    const first = path.join(cache, 'first_0');
    fs.writeFileSync(first, cacheFrame({ 1: mapEntry(), 2: entry(1) }, { tick: 1 }));
    await importCacheFile(root, first);
    const conflicting = path.join(cache, 'conflicting_0');
    fs.writeFileSync(conflicting, cacheFrame({ 101: JSON.stringify({ ...JSON.parse(mapEntry(1)), tick: 101 }), 102: entry(101) }, { tick: 101 }));
    await assert.rejects(importCacheFile(root, conflicting), /Conflicting maps/);
    assert.equal(fs.readdirSync(path.join(root, 'replay_logs')).filter(name => name.startsWith('pain_and_gain_map_')).length, 1);
});

test('distinguishes unrelated, incomplete, unsupported, and malformed cache responses', () => {
    assert.equal(parseCacheEntry(Buffer.from('unrelated')).kind, 'unrelated');
    assert.equal(parseCacheEntry(cacheFrame({ 1: entry(1) }).subarray(0, 70)).kind, 'incomplete');
    assert.equal(parseCacheEntry(cacheFrame({ 1: entry(1) }, { encoding: 'br' })).kind, 'unsupported');
    assert.equal(parseCacheEntry(cacheFrame({}, { malformed: true })).kind, 'malformed');
    assert.equal(parseCacheEntry(cacheFrame({ 1: '{"type":"game-state",broken' })).kind, 'malformed');
    assert.equal(parseCacheEntry(cacheFrame({ 1: JSON.stringify({ type: 'game-state', tick: 1 }) })).kind, 'malformed');
    assert.equal(parseCacheEntry(cacheFrame({ 1: entry(1) }, { id: 'not-a-replay-id' })).kind, 'unrelated');
});

test('scans existing, new, and rewritten cache files without overwriting different content', async t => {
    const { root, cache } = workspace(t);
    const seen = new Map();
    const source = path.join(cache, '0ba51337f83c1645_0');
    fs.writeFileSync(source, cacheFrame({ 1: mappedFirst() }));
    let events = await scanCache(root, cache, seen);
    assert.equal(events.length, 1);
    const first = events[0].record;
    assert.equal(first.outputPath, `${replayId}.jsonl`);
    assert.equal(fs.readFileSync(path.join(root, 'replay_logs', first.outputPath), 'utf8'), `${entry(1)}\n`);
    assert.deepEqual(await scanCache(root, cache, seen), []);

    fs.writeFileSync(source, cacheFrame({ 1: mappedFirst(), 2: entry(2) }));
    fs.utimesSync(source, new Date(1_000_000), new Date(1_000_000));
    events = await scanCache(root, cache, seen);
    assert.equal(events.length, 1);
    const second = events[0].record;
    assert.notEqual(second.fingerprint, first.fingerprint);
    assert.match(second.outputPath, new RegExp(`^${replayId}-[a-f0-9]+\\.jsonl$`));
    assert.equal(fs.readFileSync(path.join(root, 'replay_logs', first.outputPath), 'utf8'), `${entry(1)}\n`);
    assert.equal(fs.readFileSync(path.join(root, 'replay_logs', second.outputPath), 'utf8'), `${entry(1)}\n${entry(2)}\n`);

    const newSource = path.join(cache, 'another_0');
    fs.writeFileSync(newSource, cacheFrame({ 1: mappedFirst() }, { id: 'aaaaaaaaaaaaaaaaaaaaaaaa' }));
    events = await scanCache(root, cache, seen);
    assert.equal(events.length, 1);
    assert.equal(events[0].record.replayId, 'aaaaaaaaaaaaaaaaaaaaaaaa');
});

test('watch announces startup before a failed initial scan in an isolated checkout', t => {
    const { root, toolsDir } = isolatedCliWorkspace(t);
    const realRoot = fs.realpathSync(root);
    const missingCache = path.join(realRoot, 'missing-cache');
    const child = evidence.captureSpawnSync(process.execPath,
        [path.join(toolsDir, 'replay-logs.js'), 'watch', missingCache],
        { encoding: 'utf8', timeout: 5000 });
    assert.equal(child.status, 1);
    assert.match(child.stdout, /Starting replay-log watch/);
    assert.match(child.stderr, /ENOENT/);
    assert.match(child.stderr, /missing-cache/);
});

test('isolated CLI closure loads copied modules and retains authority and canonical-path guards', t => {
    const { root, toolsDir } = isolatedCliWorkspace(t);
    const modules = ['replay-logs.js', 'replay-authority-guard.js',
        'replay-production-scope.js', 'retrieval-files.js', 'replay-store-payloads.js'];
    for (const name of modules) assert.deepEqual(fs.readFileSync(path.join(toolsDir, name)),
        fs.readFileSync(new URL(`../../tools/${name}`, import.meta.url)));
    const code = `
        import assert from 'node:assert/strict';
        import fs from 'node:fs';
        import {registerHooks} from 'node:module';
        import {pathToFileURL} from 'node:url';
        const root = process.argv[1], base = pathToFileURL(root + '/tools/').href;
        const loaded = new Set();
        registerHooks({load(url, context, next) {
            if (url.startsWith('file:')) {
                assert.ok(url.startsWith(base), 'Local module escaped copied tools: ' + url);
                loaded.add(url.slice(base.length));
            }
            return next(url, context);
        }});
        const {reconcileCleanup} = await import(base + 'replay-logs.js');
        const {canonicalDirectory} = await import(base + 'replay-production-scope.js');
        for (const name of ${JSON.stringify(modules)}) assert.ok(loaded.has(name), name);
        fs.writeFileSync(root + '/.synthetic-authority-member.json', '{}');
        await assert.rejects(reconcileCleanup(root), {code: 'AUTHORITY_REQUIRED'});
        assert.equal(fs.existsSync(root + '/replay_logs'), false);
        fs.mkdirSync(root + '/target');
        fs.symlinkSync(root + '/target', root + '/alias');
        assert.throws(() => canonicalDirectory(root + '/alias'), {code: 'unsafe-path'});
    `;
    const probe = evidence.captureSpawnSync(process.execPath,
        ['--input-type=module', '-e', code, root], { encoding: 'utf8', timeout: 5000 });
    assert.equal(probe.status, 0, probe.stderr);
    const cli = evidence.captureSpawnSync(process.execPath,
        [path.join(toolsDir, 'replay-logs.js'), 'list'], { encoding: 'utf8', timeout: 5000 });
    assert.equal(cli.status, 1);
    assert.match(cli.stderr, /Use the bound synthetic authority/);
    assert.equal(fs.existsSync(path.join(root, 'replay_logs')), false);
});

test('scan reports imports as they occur while preserving its result list', async t => {
    const { root, cache } = workspace(t);
    fs.writeFileSync(path.join(cache, 'a_0'), cacheFrame({ 1: mappedFirst() }));
    fs.writeFileSync(path.join(cache, 'b_0'), cacheFrame({ 1: mappedFirst() },
        { id: 'aaaaaaaaaaaaaaaaaaaaaaaa' }));
    const observed = [];
    const seen = new Map();
    const results = await scanCache(root, cache, seen, event => {
        observed.push(event.kind);
        const manifest = JSON.parse(fs.readFileSync(path.join(root, 'replay_logs', 'manifest.json')));
        assert.equal(manifest.records.length, observed.length);
    });
    assert.deepEqual(observed, ['imported', 'imported']);
    assert.deepEqual(results.map(event => event.kind), observed);
    assert.deepEqual(await scanCache(root, cache, seen, () => assert.fail('unchanged poll should be silent')), []);
    assert.deepEqual(await scanCache(root, cache, new Map(), () => assert.fail('duplicates should be silent')), []);
});

test('scan reuses an unchanged manifest for duplicates and deferrals, including retired responses', async t => {
    const { root, cache } = workspace(t);
    const source = path.join(root, 'seed_0');
    const response = cacheFrame({ 1: mappedFirst() });
    fs.writeFileSync(source, response);
    const record = (await importCacheFile(root, source)).record;
    fs.writeFileSync(path.join(cache, 'a_0'), response);
    fs.writeFileSync(path.join(cache, 'b_0'), response);
    fs.writeFileSync(path.join(cache, 'c_0'), cacheFrame({ 1: entry(1) },
        { id: 'aaaaaaaaaaaaaaaaaaaaaaaa', tick: 1 }));
    const manifestPath = path.join(root, 'replay_logs', 'manifest.json');
    const originalRead = fs.readFileSync;
    let manifestReads = 0;
    fs.readFileSync = function(file, ...args) {
        if (file === manifestPath) manifestReads++;
        return originalRead.call(this, file, ...args);
    };
    try {
        assert.deepEqual((await scanCache(root, cache, new Map())).map(result => result.kind), ['deferred']);
        assert.equal(manifestReads, 1);
        await updateReview(root, 'claim', replayId, record.fingerprint, 'codex/cache-test');
        await updateReview(root, 'examined', replayId, record.fingerprint, 'codex/cache-test');
        await updateReview(root, 'done', replayId, record.fingerprint, 'codex/cache-test');
        manifestReads = 0;
        assert.deepEqual((await scanCache(root, cache, new Map())).map(result => result.kind), ['deferred']);
        assert.equal(manifestReads, 1);
    } finally {
        fs.readFileSync = originalRead;
    }
    const manifest = JSON.parse(fs.readFileSync(manifestPath));
    assert.equal(manifest.records.length, 0);
    assert.ok(manifest.replays[0].retiredFingerprints.includes(record.fingerprint));
});

test('scan reloads manifest after another locked writer changes review state', async t => {
    const { root, cache, toolsDir } = isolatedCliWorkspace(t);
    const seed = path.join(root, 'seed_0');
    fs.writeFileSync(seed, cacheFrame({ 1: mappedFirst() }));
    const first = (await importCacheFile(root, seed)).record;
    fs.writeFileSync(path.join(cache, 'a_0'), cacheFrame({ 1: mapEntry() }, { tick: 1 }));
    fs.writeFileSync(path.join(cache, 'b_0'), cacheFrame({ 2: entry(2) }, { tick: 2 }));
    const events = await scanCache(root, cache, new Map(), result => {
        if (result.kind !== 'mapped') return;
        const child = evidence.captureSpawnSync(process.execPath,
            [path.join(toolsDir, 'replay-logs.js'), 'claim', replayId,
                first.fingerprint, 'codex/concurrent-cache-test'],
            { encoding: 'utf8', timeout: 5000 });
        assert.equal(child.status, 0, child.stderr);
    });
    assert.deepEqual(events.map(result => result.kind), ['mapped', 'imported']);
    const manifest = JSON.parse(fs.readFileSync(path.join(root, 'replay_logs', 'manifest.json')));
    assert.equal(manifest.records.length, 2);
    assert.ok(manifest.records[0].reviews['codex/concurrent-cache-test']?.claimedAt);
    assert.equal(fs.readFileSync(path.join(root, 'replay_logs', events[1].record.outputPath), 'utf8'),
        `${entry(2)}\n`);
});

test('cached manifest does not bypass saved-map validation for a later response', async t => {
    const { root, cache } = workspace(t);
    const seed = path.join(root, 'seed_0');
    fs.writeFileSync(seed, cacheFrame({ 1: mappedFirst() }));
    const first = (await importCacheFile(root, seed)).record;
    fs.writeFileSync(path.join(cache, 'a_0'), cacheFrame({ 1: mapEntry() }, { tick: 1 }));
    fs.writeFileSync(path.join(cache, 'b_0'), cacheFrame({ 2: entry(2) }, { tick: 2 }));
    const mapFile = path.join(root, 'replay_logs', first.mapFile);
    const results = await scanCache(root, cache, new Map(), result => {
        if (result.kind === 'mapped') fs.writeFileSync(mapFile, '{}\n');
    });
    assert.deepEqual(results.map(result => result.kind), ['mapped', 'error']);
    assert.match(results[1].message, /Map schema or checksum mismatch/);
    assert.equal(JSON.parse(fs.readFileSync(path.join(root, 'replay_logs', 'manifest.json'))).records.length, 1);
});

test('migrates legacy waiting status without changing ownership, map links, or fingerprints', async t => {
    const { root, cache } = workspace(t);
    const source = path.join(cache, 'response_0');
    fs.writeFileSync(source, cacheFrame({ 1: mappedFirst() }));
    const record = (await importCacheFile(root, source)).record;
    await updateReview(root, 'claim', replayId, record.fingerprint, 'codex/original');
    await updateReview(root, 'examined', replayId, record.fingerprint, 'codex/original');
    const manifestPath = path.join(root, 'replay_logs', 'manifest.json');
    const before = JSON.parse(fs.readFileSync(manifestPath));
    before.records[0].status = 'waiting';
    fs.writeFileSync(manifestPath, JSON.stringify(before));

    assert.equal(await migrateReviewStatuses(root), 1);
    const migrated = JSON.parse(fs.readFileSync(manifestPath));
    assert.deepEqual(migrated, { ...before, records: [{ ...before.records[0], status: 'claim' }] });
    assert.equal(await migrateReviewStatuses(root), 0);
    assert.deepEqual(JSON.parse(fs.readFileSync(manifestPath)), migrated);
    assert.equal(fs.existsSync(path.join(root, 'replay_logs', record.outputPath)), true);
});

test('registers a supplied JSONL only against its validated active replay map, then cleans up after review', async t => {
    const { root, cache } = workspace(t);
    const source = path.join(cache, 'map_0');
    fs.writeFileSync(source, cacheFrame({ 1: mapEntry() }));
    assert.equal((await importCacheFile(root, source)).kind, 'mapped');
    const directory = path.join(root, 'replay_logs');
    const name = `${replayId}-aaaaaaaaaaaa.jsonl`;
    const file = path.join(directory, name);
    const content = `${entry(1)}\n${entry(2)}\n`;
    fs.writeFileSync(file, content);
    const result = await registerLocalFile(root, replayId, name);
    assert.equal(result.kind, 'registered');
    assert.equal(result.record.status, 'claim');
    assert.deepEqual(result.record.coverage, {
        count: 2, firstTick: 1, lastTick: 2, duplicates: [], gaps: [],
    });
    const manifestPath = path.join(directory, 'manifest.json');
    const registered = JSON.parse(fs.readFileSync(manifestPath));
    assert.equal(registered.records[0].mapId, registered.replays[0].mapId);
    assert.equal(registered.records[0].mapFile, registered.maps[0].file);
    assert.equal(registered.records[0].sourceKey, 'manual-jsonl');
    assert.equal((await registerLocalFile(root, replayId, name)).kind, 'deduplicated');
    await updateReview(root, 'claim', replayId, result.record.fingerprint, 'codex/manual-review');
    await assert.rejects(updateReview(root, 'done', replayId, result.record.fingerprint, 'codex/manual-review'), /Record examination/);
    await updateReview(root, 'examined', replayId, result.record.fingerprint, 'codex/manual-review');
    const done = await updateReview(root, 'done', replayId, result.record.fingerprint, 'codex/manual-review');
    assert.equal(done.status, 'done');
    assert.equal(fs.existsSync(file), false);
    const cleaned = JSON.parse(fs.readFileSync(manifestPath));
    assert.equal(cleaned.records.length, 0);
    assert.equal(cleaned.maps.length, 1);
    assert.equal(cleaned.replays[0].retiredFingerprints.includes(result.record.fingerprint), true);
    fs.writeFileSync(file, content);
    assert.equal((await registerLocalFile(root, replayId, name)).kind, 'deduplicated');
    assert.equal(JSON.parse(fs.readFileSync(manifestPath)).records.length, 0);
});

test('local registration records a tagged build and refuses mixed or conflicting identities', async t => {
    const { root, cache } = workspace(t);
    const source = path.join(cache, 'map_0');
    fs.writeFileSync(source, cacheFrame({ 1: mapEntry() }));
    await importCacheFile(root, source);
    const dir = path.join(root, 'replay_logs');
    const file = path.join(dir, replayId + '.jsonl');
    const firstId = 'd'.repeat(64);
    fs.writeFileSync(file, tagged(entry(1), firstId) + '\n' + entry(2) + '\n');
    await assert.rejects(registerLocalFile(root, replayId, replayId + '.jsonl'), /Conflicting or missing build IDs/);
    fs.writeFileSync(file, tagged(entry(1), firstId) + '\n');
    assert.equal((await registerLocalFile(root, replayId, replayId + '.jsonl')).record.buildId, firstId);
    const manifest = JSON.parse(fs.readFileSync(path.join(dir, 'manifest.json')));
    assert.equal(manifest.replays[0].buildId, firstId);
    const second = replayId + '-aaaaaaaaaaaa.jsonl';
    fs.writeFileSync(path.join(dir, second), tagged(entry(2), 'e'.repeat(64)) + '\n');
    await assert.rejects(registerLocalFile(root, replayId, second), /Conflicting build IDs/);
    assert.equal(JSON.parse(fs.readFileSync(path.join(dir, 'manifest.json'))).records.length, 1);
});

test('local registration blocks unsupported identity, map, content, and path evidence', async t => {
    const { root, cache } = workspace(t);
    const directory = path.join(root, 'replay_logs');
    fs.mkdirSync(directory);
    const name = `${replayId}.jsonl`;
    const file = path.join(directory, name);
    fs.writeFileSync(file, `${entry(1)}\n`);
    await assert.rejects(registerLocalFile(root, replayId, name), /No validated active map/);
    const source = path.join(cache, 'map_0');
    fs.writeFileSync(source, cacheFrame({ 1: mapEntry() }));
    await importCacheFile(root, source);
    await assert.rejects(registerLocalFile(root, 'aaaaaaaaaaaaaaaaaaaaaaaa', name), /filename does not match/);
    fs.writeFileSync(file, `${JSON.stringify({ ...JSON.parse(entry(1)), flags: [] })}\n`);
    await assert.rejects(registerLocalFile(root, replayId, name), /flags do not match/);
    fs.writeFileSync(file, '{broken\n');
    await assert.rejects(registerLocalFile(root, replayId, name), /Invalid JSONL line/);
    fs.writeFileSync(file, entry(1));
    await assert.rejects(registerLocalFile(root, replayId, name), /end with a newline/);
    const outside = path.join(root, 'outside.jsonl');
    fs.writeFileSync(outside, `${entry(1)}\n`);
    fs.unlinkSync(file);
    fs.symlinkSync(outside, file);
    await assert.rejects(registerLocalFile(root, replayId, name), /Unsafe local log file/);
    await assert.rejects(registerLocalFile(root, replayId, '../outside.jsonl'), /Unsafe managed output filename/);
    assert.equal(JSON.parse(fs.readFileSync(path.join(directory, 'manifest.json'))).records.length, 0);
    assert.equal(fs.readFileSync(outside, 'utf8'), `${entry(1)}\n`);
});

test('pending reviews survive restarts; all claimants must examine and complete before done cleanup', async t => {
    const { root, cache } = workspace(t);
    const source = path.join(cache, 'response_0');
    fs.writeFileSync(source, cacheFrame({ 1: mappedFirst() }));
    const initial = await importCacheFile(root, source);
    const { fingerprint, outputPath } = initial.record;
    const output = path.join(root, 'replay_logs', outputPath);
    await updateReview(root, 'claim', replayId, fingerprint, 'codex/task-a');
    await updateReview(root, 'claim', replayId, fingerprint, 'codex/task-b');
    await updateReview(root, 'examined', replayId, fingerprint, 'codex/task-a');
    await assert.rejects(updateReview(root, 'complete', replayId, fingerprint, 'codex/task-b'), /Record examination/);
    await updateReview(root, 'complete', replayId, fingerprint, 'codex/task-a');
    assert.equal(fs.existsSync(output), true);
    const persisted = JSON.parse(fs.readFileSync(path.join(root, 'replay_logs', 'manifest.json'), 'utf8'));
    assert.equal(persisted.records[0].status, 'claim');
    assert.equal(persisted.records[0].reviews['codex/task-a'].completedAt !== null, true);
    assert.equal(persisted.records[0].reviews['codex/task-b'].completedAt, null);
    await updateReview(root, 'examined', replayId, fingerprint, 'codex/task-b');
    const done = await updateReview(root, 'done', replayId, fingerprint, 'codex/task-b');
    assert.equal(done.status, 'done');
    assert.equal(fs.existsSync(output), false);
    const cleaned = JSON.parse(fs.readFileSync(path.join(root, 'replay_logs', 'manifest.json'), 'utf8'));
    assert.equal(cleaned.records.length, 0);
    assert.equal(cleaned.maps.length, 1);
    assert.equal(cleaned.replays[0].retiredFingerprints.includes(fingerprint), true);
    assert.equal((await updateReview(root, 'complete', replayId, fingerprint, 'codex/task-b')).status, 'done');
    assert.equal((await importCacheFile(root, source)).kind, 'deduplicated');
    assert.equal(fs.existsSync(output), false);
});

test('interrupted done cleanup removes only the log and preserves its map and fingerprint', async t => {
    const { root, cache } = workspace(t);
    const source = path.join(cache, 'response_0');
    fs.writeFileSync(source, cacheFrame({ 1: mappedFirst() }));
    const record = (await importCacheFile(root, source)).record;
    const directory = path.join(root, 'replay_logs');
    const manifestPath = path.join(directory, 'manifest.json');
    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
    manifest.records[0].status = 'done';
    manifest.records[0].reviews['codex/recovered'] = {
        claimedAt: new Date().toISOString(), examinedAt: new Date().toISOString(), completedAt: new Date().toISOString(),
    };
    fs.writeFileSync(manifestPath, JSON.stringify(manifest));
    await reconcileCleanup(root);
    const cleaned = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
    assert.equal(cleaned.records.length, 0);
    assert.equal(cleaned.maps.length, 1);
    assert.equal(cleaned.replays[0].retiredFingerprints.includes(record.fingerprint), true);
    assert.equal(fs.existsSync(path.join(directory, record.outputPath)), false);
    assert.equal(fs.existsSync(path.join(directory, record.mapFile)), true);
    assert.equal((await importCacheFile(root, source)).kind, 'deduplicated');
});

test('cleanup refuses a done status without explicit completed analysis', async t => {
    const { root, cache } = workspace(t);
    const source = path.join(cache, 'response_0');
    fs.writeFileSync(source, cacheFrame({ 1: mappedFirst() }));
    const record = (await importCacheFile(root, source)).record;
    const directory = path.join(root, 'replay_logs');
    const manifestPath = path.join(directory, 'manifest.json');
    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
    manifest.records[0].status = 'done';
    fs.writeFileSync(manifestPath, JSON.stringify(manifest));
    await assert.rejects(reconcileCleanup(root), /lacks completed analysis/);
    assert.equal(fs.existsSync(path.join(directory, record.outputPath)), true);
    assert.equal(fs.existsSync(path.join(directory, record.mapFile)), true);
});

test('never adopts or deletes a pre-existing file or a symlink escape', async t => {
    const { root, cache } = workspace(t);
    const outputDir = path.join(root, 'replay_logs');
    fs.mkdirSync(outputDir);
    const canonical = path.join(outputDir, `${replayId}.jsonl`);
    fs.writeFileSync(canonical, 'user-owned\n');
    const source = path.join(cache, 'response_0');
    fs.writeFileSync(source, cacheFrame({ 1: mappedFirst() }));
    const record = (await importCacheFile(root, source)).record;
    assert.notEqual(record.outputPath, path.basename(canonical));
    const managed = path.join(outputDir, record.outputPath);
    const outside = path.join(root, 'outside.jsonl');
    fs.writeFileSync(outside, 'keep me\n');
    fs.unlinkSync(managed);
    fs.symlinkSync(outside, managed);
    await updateReview(root, 'claim', replayId, record.fingerprint, 'codex/task');
    await updateReview(root, 'examined', replayId, record.fingerprint, 'codex/task');
    await assert.rejects(updateReview(root, 'complete', replayId, record.fingerprint, 'codex/task'), /Refusing to delete/);
    assert.equal(fs.readFileSync(outside, 'utf8'), 'keep me\n');
    assert.equal(fs.readFileSync(canonical, 'utf8'), 'user-owned\n');
});

test('bounded retries defer incomplete cache entries until they change', async t => {
    const { root, cache } = workspace(t);
    const source = path.join(cache, 'partial_0');
    const complete = cacheFrame({ 1: mappedFirst() });
    fs.writeFileSync(source, complete.subarray(0, 70));
    const seen = new Map();
    let reported = 0;
    for (let n = 0; n < 8; n++) reported += (await scanCache(root, cache, seen)).length;
    assert.equal(reported, 5);
    fs.writeFileSync(source, complete);
    assert.equal((await scanCache(root, cache, seen))[0].kind, 'imported');
});

test('compact manifest fits a scaled string budget and preserves pretty-input metadata', async t => {
    const { root, cache } = workspace(t);
    const seed = path.join(cache, 'seed_0');
    fs.writeFileSync(seed, cacheFrame({ 1: mappedFirst() }));
    const first = (await importCacheFile(root, seed)).record;
    await updateReview(root, 'claim', replayId, first.fingerprint, 'codex/compact-test');
    await updateReview(root, 'examined', replayId, first.fingerprint, 'codex/compact-test');
    const manifestPath = path.join(root, 'replay_logs', 'manifest.json');
    const before = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
    before.unknownMetadata = Array.from({ length: 100 }, (_, i) => ({
        index: i, value: null, enabled: false, label: '未知 🐾', nested: { missing: null },
    }));
    before.records[0].unknownMetadata = { missing: null, zero: 0 };
    before.maps[0].unknownMetadata = { retained: true };
    before.replays[0].unknownMetadata = ['preserve', null];
    before.scoreRecords = [{ replayId, fingerprint: 'a'.repeat(64),
        reviews: { reviewer: { completedAt: null } }, unknownMetadata: { score: null } }];
    before.retiredScoreSources = [{ replayId, fingerprint: 'b'.repeat(64), retained: true }];
    fs.writeFileSync(manifestPath, `${JSON.stringify(before, null, 2)}\n`);
    const budget = JSON.stringify(before).length + 3000;
    assert.ok(JSON.stringify(before, null, 2).length > budget);
    const source = path.join(cache, 'next_0');
    fs.writeFileSync(source, cacheFrame({ 2: entry(2) }, { tick: 2 }));
    const originalStringify = JSON.stringify;
    let manifestWrites = 0;
    JSON.stringify = function(value, ...args) {
        const serialized = originalStringify(value, ...args);
        if (value?.version === 2 && Array.isArray(value.records)) {
            manifestWrites++;
            if (serialized.length > budget) throw new RangeError('Invalid string length (scaled fixture budget)');
        }
        return serialized;
    };
    let result;
    try {
        result = await importCacheFile(root, source);
    } finally {
        JSON.stringify = originalStringify;
    }
    assert.equal(result.kind, 'imported');
    assert.equal(manifestWrites, 2); // Pending publication, then claim publication.
    const bytes = fs.readFileSync(manifestPath, 'utf8');
    const after = JSON.parse(bytes);
    assert.equal(bytes, `${JSON.stringify(after)}\n`);
    assert.deepEqual({ ...after, records: after.records.slice(0, 1) }, before);
    assert.equal((await importCacheFile(root, source)).kind, 'deduplicated');
    assert.equal(fs.readFileSync(manifestPath, 'utf8'), bytes);
});

test('failed atomic manifest replacement preserves disk state and permits targeted retry', async t => {
    for (const failedSave of [1, 2]) {
        const { root, cache } = workspace(t);
        const seed = path.join(cache, 'seed_0');
        fs.writeFileSync(seed, cacheFrame({ 1: mappedFirst() }));
        await importCacheFile(root, seed);
        const manifestPath = path.join(root, 'replay_logs', 'manifest.json');
        const originalBytes = fs.readFileSync(manifestPath);
        const source = path.join(cache, 'next_0');
        fs.writeFileSync(source, cacheFrame({ 2: entry(2) }, { tick: 2 }));
        const originalRename = fs.renameSync;
        let saves = 0;
        fs.renameSync = function(from, to) {
            if (to === manifestPath && ++saves === failedSave) {
                throw Object.assign(new Error('injected manifest replacement failure'), { code: 'EIO' });
            }
            return originalRename.call(this, from, to);
        };
        // Failed actions must also discard their in-memory manifest mutation.
        const manifestCache = {};
        try {
            await assert.rejects(importCacheFile(root, source, manifestCache), /injected manifest replacement failure/);
        } finally {
            fs.renameSync = originalRename;
        }
        assert.equal(manifestCache.manifest, null);
        assert.equal(manifestCache.stamp, null);
        const interrupted = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
        if (failedSave === 1) {
            assert.deepEqual(fs.readFileSync(manifestPath), originalBytes);
            assert.equal(interrupted.records.length, 1);
        } else {
            assert.equal(interrupted.records.length, 2);
            assert.equal(interrupted.records[1].status, 'pending');
        }
        assert.deepEqual(fs.readdirSync(path.join(root, 'replay_logs'))
            .filter(name => name.endsWith('.tmp') || name === '.manifest.lock'), []);
        const retry = await importCacheFile(root, source, manifestCache);
        assert.equal(retry.kind, failedSave === 1 ? 'imported' : 'deduplicated');
        assert.equal(retry.record.status, 'claim');
        assert.equal(fs.readFileSync(path.join(root, 'replay_logs', retry.record.outputPath), 'utf8'), `${entry(2)}\n`);
        assert.equal(JSON.parse(fs.readFileSync(manifestPath, 'utf8')).records.length, 2);
        assert.equal((await importCacheFile(root, source)).kind, 'deduplicated');
    }
});

test('an interrupted pending import resumes from the cached response', async t => {
    const { root, cache } = workspace(t);
    const source = path.join(cache, 'response_0');
    fs.writeFileSync(source, cacheFrame({ 1: mappedFirst() }));
    const record = (await importCacheFile(root, source)).record;
    const output = path.join(root, 'replay_logs', record.outputPath);
    const manifestPath = path.join(root, 'replay_logs', 'manifest.json');
    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
    manifest.records[0].status = 'pending';
    fs.writeFileSync(manifestPath, JSON.stringify(manifest));
    fs.unlinkSync(output);
    assert.equal((await importCacheFile(root, source)).kind, 'deduplicated');
    assert.equal(fs.readFileSync(output, 'utf8'), `${entry(1)}\n`);
    assert.equal(JSON.parse(fs.readFileSync(manifestPath, 'utf8')).records[0].status, 'claim');
});

test('path traversal and changed managed content block deletion', async t => {
    const { root, cache } = workspace(t);
    const source = path.join(cache, 'response_0');
    fs.writeFileSync(source, cacheFrame({ 1: mappedFirst() }));
    const record = (await importCacheFile(root, source)).record;
    const outputDir = path.join(root, 'replay_logs');
    const output = path.join(outputDir, record.outputPath);
    const outside = path.join(root, 'outside.jsonl');
    fs.writeFileSync(outside, 'keep me\n');
    await updateReview(root, 'claim', replayId, record.fingerprint, 'codex/task');
    await updateReview(root, 'examined', replayId, record.fingerprint, 'codex/task');

    fs.writeFileSync(output, 'changed by another actor\n');
    await assert.rejects(updateReview(root, 'complete', replayId, record.fingerprint, 'codex/task'), /Refusing to delete/);
    assert.equal(fs.readFileSync(output, 'utf8'), 'changed by another actor\n');

    const manifestPath = path.join(outputDir, 'manifest.json');
    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
    manifest.records[0].outputPath = '../outside.jsonl';
    fs.writeFileSync(manifestPath, JSON.stringify(manifest));
    await assert.rejects(updateReview(root, 'complete', replayId, record.fingerprint, 'codex/task'), /Unsafe managed output filename/);
    assert.equal(fs.readFileSync(outside, 'utf8'), 'keep me\n');
});

test('every accepted task ID holds an independent review claim', async t => {
    const { root, cache } = workspace(t);
    const source = path.join(cache, 'response_0');
    fs.writeFileSync(source, cacheFrame({ 1: mappedFirst() }));
    const record = (await importCacheFile(root, source)).record;
    await updateReview(root, 'claim', replayId, record.fingerprint, 'normal-task');
    await updateReview(root, 'claim', replayId, record.fingerprint, 'constructor');
    await updateReview(root, 'examined', replayId, record.fingerprint, 'normal-task');
    await updateReview(root, 'complete', replayId, record.fingerprint, 'normal-task');
    assert.equal(fs.existsSync(path.join(root, 'replay_logs', record.outputPath)), true);
    await updateReview(root, 'examined', replayId, record.fingerprint, 'constructor');
    assert.equal((await updateReview(root, 'complete', replayId, record.fingerprint, 'constructor')).status, 'done');
});

test('reports unsupported replay frames and malformed records regardless of field order', () => {
    const unsupported = cacheFrame({ 1: entry(1) });
    unsupported.writeUInt32LE(6, 8);
    assert.equal(parseCacheEntry(unsupported).kind, 'unsupported');
    assert.equal(parseCacheEntry(cacheFrame({ 1: '{"tick":1,"type":"game-state",broken' })).kind, 'malformed');
    const index = Buffer.alloc(24);
    Buffer.from('305c72a71b6dfbfc', 'hex').copy(index);
    index.writeUInt32LE(9, 8);
    assert.equal(parseCacheEntry(index).kind, 'unrelated');
});

test('recovers an abandoned empty lock from an interrupted older importer', async t => {
    const { root, cache } = workspace(t);
    fs.mkdirSync(path.join(root, 'replay_logs'));
    const lock = path.join(root, 'replay_logs', '.manifest.lock');
    fs.writeFileSync(lock, '');
    fs.utimesSync(lock, new Date(0), new Date(0));
    const source = path.join(cache, 'response_0');
    fs.writeFileSync(source, cacheFrame({ 1: mappedFirst() }));
    assert.equal((await importCacheFile(root, source)).kind, 'imported');
    assert.equal(fs.existsSync(lock), false);
});
