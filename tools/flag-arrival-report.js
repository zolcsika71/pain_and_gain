#!/usr/bin/env node
// Derived measurements from explicitly supplied, previously reviewed frames.
// This is not an auditor, capture reader, acceptance gate or runtime dependency.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';

const active = new Set(['assemble', 'engage', 'capture', 'guard', 'travel', 'capture-pending']);
const gap = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
const point = p => Number.isInteger(p?.x) && p.x >= 0 && p.x < 100 && Number.isInteger(p.y) && p.y >= 0 && p.y < 100;
const part = (c, type) => c.activeBodyParts[type] ?? 0;
const armed = c => part(c, 'attack') || part(c, 'ranged_attack');
const need = (value, message) => { if (!value) throw new Error(message); };
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
function snapshot(z, buildId) {
    need(z?.type === 'game-state' && z.phase === 'before-actions' && z.buildId === buildId && Number.isInteger(z.tick) && z.tick >= 1 && z.tick <= 2000, 'frame-identity');
    need(Array.isArray(z.creeps) && z.creeps.length <= 28 && Array.isArray(z.flags) && z.flags.length > 0 && z.flags.length <= 7, 'frame-bounds');
    need(new Set(z.creeps.map(c => c.id)).size === z.creeps.length && new Set(z.flags.map(f => f.id)).size === z.flags.length, 'duplicate-identity');
    for (const c of z.creeps) {
        need(typeof c.id === 'string' && c.id.length > 0 && c.id.length <= 128 && typeof c.my === 'boolean' && point(c) &&
            Number.isFinite(c.hits) && c.hits >= 0 && Number.isFinite(c.hitsMax) && c.hitsMax > 0 && c.hits <= c.hitsMax, 'creep-shape');
        need(c.activeBodyParts && !Array.isArray(c.activeBodyParts) && Object.keys(c.activeBodyParts).length <= 8 &&
            Object.values(c.activeBodyParts).every(n => Number.isInteger(n) && n >= 0 && n <= 50), 'body-shape');
    }
    for (const f of z.flags) need(typeof f.id === 'string' && f.id.length > 0 && f.id.length <= 128 && point(f) &&
        ['me', 'enemy', 'neutral'].includes(f.owner) && Number.isInteger(f.scorePerTick) && f.scorePerTick >= 0 && f.scorePerTick <= 25, 'flag-shape');
}
function groupAt(z) {
    const c = z.flagRaid?.contest;
    if (c === undefined || c === null) return null;
    need(c && !Array.isArray(c) && (active.has(c.phase) || ['raid', 'withdraw', 'cooldown'].includes(c.phase)), 'unsupported-contest-phase');
    if (!active.has(c.phase)) return null;
    need(['travel', 'defense', 'capture-confirmation', 'retention'].includes(c.budget) && Number.isInteger(c.deadline) &&
        Number.isInteger(c.flag) && c.flag >= 0 && c.flag < z.flags.length && Array.isArray(c.members) && c.members.length === 4 &&
        new Set(c.members).size === 4 && c.members.every(i => Number.isInteger(i) && i >= 0 && i < z.creeps.length), 'contest-shape');
    const members = c.members.map(i => z.creeps[i]), flag = z.flags[c.flag], healer = members[0];
    need(members.every(c => c.my && c.hits > 0) && part(healer, 'heal') > 0, 'contest-members');
    const ids = members.map(c => c.id), supported = members.slice(1).every(c => gap(c, healer) <= 3);
    const foes = z.creeps.filter(c => !c.my && c.hits > 0 && armed(c));
    const quiet = !foes.some(e => gap(e, flag) <= 6) && members.every(c => foes.every(e =>
        gap(c, e) - (part(e, 'ranged_attack') ? 3 : 1) - (part(e, 'move') ? 1 : 0) >= 8));
    return {c, members, ids, flag, healer, quiet,
        arrived: flag.owner === 'me' && supported && members.every(c => gap(c, flag) <= 3),
        range4: flag.owner === 'me' && c.budget === 'travel' && quiet && supported && gap(healer, flag) === 4,
        key: JSON.stringify([flag.id, ids, c.localMixed === true])};
}
function appendRun(runs, tick, key, fields) {
    let r = runs.at(-1);
    if (!r || r.lastTick !== tick - 1 || r.key !== key) {
        r = {key, firstTick: tick, lastTick: tick, observations: 0, ...fields}; runs.push(r);
    }
    r.lastTick = tick; r.observations++; return r;
}

export function flagArrivalReport(input) {
    need(['generated', 'reviewed-native', 'unverified'].includes(input?.evidenceKind), 'input-kind');
    need(/^[a-f0-9]{64}$/.test(input?.buildId) && /^[a-f0-9]{64}$/.test(input.mapHash) &&
        typeof input.matchId === 'string' && /^[\w.-]{1,80}$/.test(input.matchId), 'input-identity');
    need(['player1', 'player2'].includes(input.side) && typeof input.opponent?.username === 'string' && input.opponent.username.length > 0 && input.opponent.username.length <= 128 &&
        Number.isInteger(input.opponent.version) && input.opponent.version >= 1, 'opponent-identity');
    need(input.terminal === null || input.terminal && ['Victory', 'Defeat', 'Draw'].includes(input.terminal.result) &&
        Number.isInteger(input.terminal.tick) && input.terminal.tick >= 1 && input.terminal.tick <= 2000, 'terminal-shape');
    need(Array.isArray(input.frames) && input.frames.length > 0 && input.frames.length <= 6000, 'input-frame-bound');
    const byTick = new Map(); let geometry;
    for (const frame of input.frames) {
        const z = frame?.snapshot; snapshot(z, input.buildId);
        need(!input.terminal || z.tick < input.terminal.tick, 'preterminal-only');
        const shape = JSON.stringify(z.flags.map(({id, x, y, scorePerTick}) => [id, x, y, scorePerTick]).sort((a, b) => a[0].localeCompare(b[0])));
        need(geometry === undefined || geometry === shape, 'changed-flag-geometry'); geometry = shape;
        need(frame.movementAttempts === null || Array.isArray(frame.movementAttempts) && frame.movementAttempts.length <= 28 &&
            frame.movementAttempts.every(id => z.creeps.some(c => c.id === id && c.my)), 'movement-attempt-shape');
        need(frame.cpuMs === null || Number.isFinite(frame.cpuMs) && frame.cpuMs >= 0, 'cpu-shape');
        const normalized = {snapshot: z, movementAttempts: frame.movementAttempts === null ? null : [...new Set(frame.movementAttempts)].sort(), cpuMs: frame.cpuMs};
        const old = byTick.get(z.tick);
        if (old) {
            need(JSON.stringify(old.snapshot) === JSON.stringify(z), 'conflicting-snapshot');
            for (const k of ['movementAttempts', 'cpuMs']) {
                need(old[k] === null || normalized[k] === null || JSON.stringify(old[k]) === JSON.stringify(normalized[k]), 'conflicting-' + k);
                if (old[k] === null) old[k] = normalized[k];
            }
        } else byTick.set(z.tick, normalized);
    }
    need(byTick.size <= 2000, 'unique-frame-bound');
    const frames = [...byTick.values()].sort((a, b) => a.snapshot.tick - b.snapshot.tick);
    const ranges = [], missing = [], episodes = [], ownership = [], owned = new Map();
    let previous = null, episode = null, firstTickCpuMs = null, ordinaryCpuMaxMs = null, missingCpu = 0;
    function finish(reason, boundaryTick, censored) {
        if (episode) episode.end = {lastTick: episode.lastTick, boundaryTick, reason, rightCensored: censored};
        episode = null;
    }
    for (const frame of frames) {
        const z = frame.snapshot, tick = z.tick, consecutive = previous !== null && previous.snapshot.tick === tick - 1;
        if (!consecutive) {
            if (previous) missing.push([previous.snapshot.tick + 1, tick - 1]);
            finish('observation-gap', null, true);
            for (const run of owned.values()) {run.rightCensored = true; run.endReason = 'observation-gap';}
            owned.clear(); ranges.push([tick, tick]);
        } else ranges.at(-1)[1] = tick;
        for (const flag of z.flags) {
            let run = owned.get(flag.id);
            if (flag.owner === 'me') {
                if (!run) {
                    run = {flagId: flag.id, firstTick: tick, lastTick: tick, observations: 0, leftCensored: !consecutive, rightCensored: true, endReason: 'selection-end'};
                    owned.set(flag.id, run); ownership.push(run);
                }
                run.lastTick = tick; run.observations++;
            } else if (run) {
                run.rightCensored = false; run.endReason = 'observed-ownership-loss'; run.lossObservedTick = tick; owned.delete(flag.id);
            }
        }
        const group = groupAt(z), priorGroup = consecutive ? groupAt(previous.snapshot) : null;
        if (!group) finish(z.flagRaid?.contest?.reason ?? 'not-active', tick, false);
        else {
            if (episode && episode.key !== group.key) finish('changed-group-or-flag', tick, false);
            if (!episode) {
                episode = {key: group.key, flagId: group.flag.id, memberIds: group.ids, localMixed: group.c.localMixed === true,
                    firstTick: tick, lastTick: tick, admissionObserved: tick === 1 || consecutive && priorGroup === null,
                    firstOwnedObservedTick: null, firstLocalArrivalObservedTick: null, firstDefenseObservedTick: null,
                    observedDefenseHandoffTick: null, quietOwnedTravelObservations: 0, range4MovementUnknownObservations: 0,
                    healerDisplacementTransitions: 0, phaseBudgetRuns: [], range4NoGroupMoveAttemptRuns: [], end: null};
                episodes.push(episode);
            }
            episode.lastTick = tick;
            if (group.flag.owner === 'me') episode.firstOwnedObservedTick ??= tick;
            if (group.arrived) episode.firstLocalArrivalObservedTick ??= tick;
            if (group.c.budget === 'defense') {
                episode.firstDefenseObservedTick ??= tick;
                if (priorGroup?.key === group.key && priorGroup.c.budget !== 'defense') episode.observedDefenseHandoffTick ??= tick;
            }
            const {phase, budget, deadline} = group.c;
            appendRun(episode.phaseBudgetRuns, tick, JSON.stringify([phase, budget, deadline]), {phase, budget, deadline});
            if (group.flag.owner === 'me' && group.c.budget === 'travel' && group.quiet) episode.quietOwnedTravelObservations++;
            if (priorGroup?.key === group.key && gap(group.healer, priorGroup.healer) > 0) episode.healerDisplacementTransitions++;
            if (group.range4 && frame.movementAttempts === null) episode.range4MovementUnknownObservations++;
            if (group.range4 && frame.movementAttempts !== null && !group.ids.some(id => frame.movementAttempts.includes(id))) {
                const run = appendRun(episode.range4NoGroupMoveAttemptRuns, tick, '', {observedStationaryTransitions: 0});
                if (run.observations > 1 && gap(group.healer, priorGroup.healer) === 0) run.observedStationaryTransitions++;
            }
        }
        if (frame.cpuMs === null) missingCpu++;
        else if (tick === 1) firstTickCpuMs = frame.cpuMs;
        else ordinaryCpuMaxMs = Math.max(ordinaryCpuMaxMs ?? 0, frame.cpuMs);
        previous = frame;
    }
    finish('selection-end', null, true);
    for (const e of episodes) {
        delete e.key;
        for (const run of [...e.phaseBudgetRuns, ...e.range4NoGroupMoveAttemptRuns]) delete run.key;
    }
    const boundary = z => ({tick: z.tick, income: ['me', 'enemy'].map(owner => z.flags.reduce((n, f) => n + (f.owner === owner ? f.scorePerTick : 0), 0)),
        friendlySurvivors: z.creeps.filter(c => c.my && c.hits > 0).length, enemySurvivors: z.creeps.filter(c => !c.my && c.hits > 0).length});
    return {reportVersion: 1, evidenceKind: input.evidenceKind, matchId: input.matchId, buildId: input.buildId, mapHash: input.mapHash,
        side: input.side, opponent: {username: input.opponent.username, version: input.opponent.version},
        terminal: input.terminal && {result: input.terminal.result, tick: input.terminal.tick},
        selected: {uniqueFrames: frames.length, ranges, gaps: missing, first: boundary(frames[0].snapshot), last: boundary(frames.at(-1).snapshot)},
        cpu: {firstTickMs: firstTickCpuMs, ordinaryMaxMs: ordinaryCpuMaxMs, missingObservations: missingCpu}, episodes, ownershipRuns: ownership,
        limitations: ['Derived from supplied reviewed inputs; upstream audit/source claims are not revalidated here.',
            'Attempt lists require complete upstream movement coverage; null is unknown, never a hold.',
            'Observed displacement and ownership changes are not attributed to commands or capturers.',
            'Gaps censor episodes and ownership runs; intervals outside selected frames remain unknown.',
            'Income is observed points per tick, not accumulated score. CPU samples are not whole-tick cost.',
            'No acceptance, retention, authorization or win-rate decision is made.']};
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
    try {
        need(process.argv.length === 3, 'Usage: node tools/flag-arrival-report.js <explicit-normalized-input.json>');
        const file = process.argv[2], stat = fs.lstatSync(file);
        need(stat.isFile() && !stat.isSymbolicLink() && stat.size <= 32 * 1024 * 1024, 'input-file-bound');
        const bytes = fs.readFileSync(file); need(bytes.length <= 32 * 1024 * 1024, 'input-file-bound');
        const report = flagArrivalReport(JSON.parse(bytes));
        process.stdout.write(JSON.stringify({...report, normalizedInputSha256: hash(bytes)}, null, 2) + '\n');
    } catch (error) { console.error(error.message); process.exitCode = 1; }
}
