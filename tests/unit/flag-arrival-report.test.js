// Generated reduced observations only; no capture imports or replay payloads.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {flagArrivalReport as report} from '../../tools/flag-arrival-report.js';
const buildId = 'a'.repeat(64);
function frame(tick, options = {}) {
    const creeps = ['h', 'r1', 'r2', 'r3'].map((id, i) => ({id, my: true, x: i ? 31 : 30,
        y: i ? 38 + i : 40, hits: 1200, hitsMax: 1200, activeBodyParts: {move: 6, [i ? 'ranged_attack' : 'heal']: 6}}));
    const snapshot = {type: 'game-state', phase: 'before-actions', buildId, tick, creeps,
        flags: [{id: 'f', x: 34, y: 40, scorePerTick: 5, owner: 'me'}],
        flagRaid: {contest: {phase: 'guard', budget: 'travel', deadline: 49, flag: 0, members: [0, 1, 2, 3]}}};
    return {snapshot, movementAttempts: [], cpuMs: 1, ...options};
}
function input(frames) {return {evidenceKind: 'generated', buildId, matchId: 'GENERATED', mapHash: 'b'.repeat(64), side: 'player1',
    opponent: {username: 'GENERATED', version: 1}, terminal: null, frames};}
const inactive = f => {f.snapshot.flagRaid.contest = {phase: 'raid', reason: 'no-supported-advantage'}; return f;};
const arrived = f => {f.snapshot.creeps[0].x = 31; Object.assign(f.snapshot.flagRaid.contest, {phase: 'guard', budget: 'defense', deadline: f.snapshot.tick + 48}); return f;};
test('retention remains a distinct budget without inventing an earlier defense observation', () => {
    const a=arrived(frame(100)),b=arrived(frame(101));
    for(const f of [a,b])Object.assign(f.snapshot.flagRaid.contest,{budget:'retention',deadline:f.snapshot.tick+1,localMelee:true});
    const e=report(input([a,b])).episodes[0];
    assert.equal(e.firstDefenseObservedTick,null);assert.equal(e.observedDefenseHandoffTick,null);
    assert.deepEqual(e.phaseBudgetRuns.map(r=>[r.budget,r.deadline]),[['retention',101],['retention',102]]);
});
test('range4 queue records attempts and separately observed stationary transitions', () => {
    const frames = Array.from({length: 26}, (_, i) => frame(100 + i));
    const r = report(input(frames)), e = r.episodes[0];
    assert.equal(e.admissionObserved, false); assert.equal(e.firstLocalArrivalObservedTick, null);
    assert.deepEqual(e.range4NoGroupMoveAttemptRuns, [{firstTick: 100, lastTick: 125, observations: 26, observedStationaryTransitions: 25}]);
    assert.equal(e.quietOwnedTravelObservations, 26); assert.equal(e.end.rightCensored, true);
});
test('observed admission, arrival, defense handoff and release stay distinct', () => {
    const a = frame(2), b = arrived(frame(3)), end = inactive(frame(4)); end.snapshot.flagRaid.contest.reason = 'territory-lost';
    const r = report(input([inactive(frame(1)), a, b, end])), e = r.episodes[0];
    assert.equal(e.admissionObserved, true); assert.equal(e.firstTick, 2); assert.equal(e.firstOwnedObservedTick, 2);
    assert.equal(e.firstLocalArrivalObservedTick, 3); assert.equal(e.firstDefenseObservedTick, 3); assert.equal(e.observedDefenseHandoffTick, 3);
    assert.deepEqual(e.end, {lastTick: 3, boundaryTick: 4, reason: 'territory-lost', rightCensored: false});
    assert.equal(e.phaseBudgetRuns[0].deadline, 49); assert.equal(e.phaseBudgetRuns[1].deadline, 51);
});
test('observation gap censors episodes, ownership and stationary runs', () => {
    const r = report(input([frame(100), frame(101), frame(170)]));
    assert.deepEqual(r.selected.ranges, [[100, 101], [170, 170]]); assert.deepEqual(r.selected.gaps, [[102, 169]]);
    assert.equal(r.episodes.length, 2); assert.equal(r.episodes[0].end.reason, 'observation-gap');
    assert.equal(r.episodes[1].admissionObserved, false); assert.equal(r.episodes[1].range4NoGroupMoveAttemptRuns[0].observedStationaryTransitions, 0);
    assert.equal(r.ownershipRuns.length, 2); assert(r.ownershipRuns.every(r => r.leftCensored && r.rightCensored));
});
test('missing attempt coverage is unknown and breaks a no-attempt run', () => {
    const r = report(input([frame(1), frame(2, {movementAttempts: null}), frame(3)]));
    const e = r.episodes[0]; assert.equal(e.range4MovementUnknownObservations, 1);
    assert.equal(e.range4NoGroupMoveAttemptRuns.length, 2); assert(e.range4NoGroupMoveAttemptRuns.every(r => r.observations === 1));
});
test('issued group movement is not counted as a hold or successful displacement', () => {
    const r = report(input([frame(1, {movementAttempts: ['r1']}), frame(2, {movementAttempts: ['h']})]));
    assert.deepEqual(r.episodes[0].range4NoGroupMoveAttemptRuns, []); assert.equal(r.episodes[0].healerDisplacementTransitions, 0);
    assert.equal(r.episodes[0].firstLocalArrivalObservedTick, null);
});
test('observed movement without an attributed command is measured separately', () => {
    const b = frame(2); b.snapshot.creeps[0].y = 41;
    const r = report(input([frame(1), b])); assert.equal(r.episodes[0].healerDisplacementTransitions, 1);
    assert.equal(r.episodes[0].range4NoGroupMoveAttemptRuns[0].observedStationaryTransitions, 0);
});
test('nonmember attempts do not hide a blocked group', () => {
    const f = frame(1, {movementAttempts: ['outsider']}); f.snapshot.creeps.push({...structuredClone(f.snapshot.creeps[1]), id: 'outsider', x: 10});
    assert.equal(report(input([f])).episodes[0].range4NoGroupMoveAttemptRuns[0].observations, 1);
});
test('guarded or threatened observations are not classified as a quiet queue', () => {
    for (const x of [34, 40]) {
        const f = frame(1); f.snapshot.creeps.push({id: 'foe', my: false, x, y: 40, hits: 100, hitsMax: 100, activeBodyParts: {ranged_attack: 1, move: 1}});
        const e = report(input([f])).episodes[0]; assert.equal(e.quietOwnedTravelObservations, 0); assert.deepEqual(e.range4NoGroupMoveAttemptRuns, []);
    }
});
test('local arrival still requires all four actors and healer support', () => {
    const f = arrived(frame(1)); f.snapshot.creeps[3].x = 38;
    const e = report(input([f])).episodes[0]; assert.equal(e.firstLocalArrivalObservedTick, null);
    assert.equal(e.firstDefenseObservedTick, 1); assert.equal(e.observedDefenseHandoffTick, null);
});
test('overlap deduplicates identical samples and enriches unknown coverage in either order', () => {
    const complete = frame(2), unknown = frame(2, {movementAttempts: null, cpuMs: null});
    const expected = report(input([complete]));
    assert.deepEqual(report(input([unknown, complete])), expected); assert.deepEqual(report(input([complete, unknown])), expected);
});
for (const [field, mutate, pattern] of [
    ['snapshot', f => f.snapshot.creeps[0].x++, /conflicting-snapshot/],
    ['attempt', f => f.movementAttempts.push('h'), /conflicting-movementAttempts/],
    ['CPU', f => f.cpuMs = 2, /conflicting-cpuMs/],
]) test(`conflicting overlapping ${field} rejects`, () => {
    const f = frame(2); mutate(f); assert.throws(() => report(input([frame(2), f])), pattern);
});
test('observed ownership loss ends a run; later reacquisition is separate', () => {
    const a = frame(1), b = inactive(frame(2)), c = inactive(frame(3)); a.snapshot.flags[0].owner = 'neutral'; c.snapshot.flags[0].owner = 'enemy';
    const r = report(input([a, b, c, inactive(frame(4))]));
    assert.deepEqual(r.ownershipRuns[0], {flagId: 'f', firstTick: 2, lastTick: 2, observations: 1, leftCensored: false,
        rightCensored: false, endReason: 'observed-ownership-loss', lossObservedTick: 3});
    assert.equal(r.ownershipRuns[1].firstTick, 4); assert.equal(r.ownershipRuns[1].leftCensored, false);
});
test('member/flag identity is resolved from each snapshot rather than permanent slots', () => {
    const a = frame(1), b = frame(2); b.snapshot.creeps.reverse(); b.snapshot.flagRaid.contest.members = [3, 2, 1, 0];
    const r = report(input([a, b])); assert.equal(r.episodes.length, 1); assert.deepEqual(r.episodes[0].memberIds, ['h', 'r1', 'r2', 'r3']);
});
test('a changed group creates a new episode with no invented admission', () => {
    const a = frame(1), b = frame(2); b.snapshot.creeps[3].id = 'different';
    const r = report(input([a, b])); assert.equal(r.episodes.length, 2); assert.equal(r.episodes[0].end.reason, 'changed-group-or-flag');
    assert.equal(r.episodes[1].admissionObserved, false);
});
test('first-tick CPU stays separate; missing CPU is not zero', () => {
    const r = report(input([frame(1, {cpuMs: 100}), frame(2, {cpuMs: 4}), frame(3, {cpuMs: null})]));
    assert.deepEqual(r.cpu, {firstTickMs: 100, ordinaryMaxMs: 4, missingObservations: 1});
    assert.equal(report(input([frame(8, {cpuMs: null})])).cpu.ordinaryMaxMs, null);
});
test('income is an instantaneous observation; identities and supplied terminal outcome are retained', () => {
    const f = frame(5); f.snapshot.flags.push({id: 'enemy', x: 90, y: 90, scorePerTick: 4, owner: 'enemy'});
    const i = input([f]); i.terminal = {result: 'Defeat', tick: 6}; const r = report(i);
    assert.deepEqual(r.selected.first.income, [5, 4]); assert.equal(r.terminal.result, 'Defeat'); assert.equal(r.buildId, buildId);
    assert.equal(r.mapHash, i.mapHash); assert.deepEqual(r.opponent, i.opponent); assert.equal(r.side, 'player1');
});
test('report is deterministic and does not mutate caller observations', () => {
    const i = input([frame(3), frame(1), frame(2)]), before = JSON.stringify(i);
    assert.deepEqual(report(i), report(input([...i.frames].reverse()))); assert.equal(JSON.stringify(i), before);
});
test('supplied evidence kind is explicit and retained without inferring native qualification', () => {
    for (const evidenceKind of ['generated', 'reviewed-native', 'unverified']) {
        const i = input([frame(1)]); i.evidenceKind = evidenceKind;
        assert.equal(report(i).evidenceKind, evidenceKind);
    }
});
for (const [name, change, pattern] of [
    ['missing evidence kind', i => delete i.evidenceKind, /input-kind/],
    ['wrong build', i => i.frames[0].snapshot.buildId = 'c'.repeat(64), /frame-identity/],
    ['wrong snapshot timing', i => i.frames[0].snapshot.phase = 'after-actions', /frame-identity/],
    ['invalid slot', i => i.frames[0].snapshot.flagRaid.contest.members[0] = -1, /contest-shape/],
    ['duplicate slots', i => i.frames[0].snapshot.flagRaid.contest.members[1] = 0, /contest-shape/],
    ['duplicate creep', i => i.frames[0].snapshot.creeps[1].id = 'h', /duplicate-identity/],
    ['missing attempts', i => delete i.frames[0].movementAttempts, /movement-attempt-shape/],
    ['unknown attempt actor', i => i.frames[0].movementAttempts = ['missing'], /movement-attempt-shape/],
    ['missing body', i => delete i.frames[0].snapshot.creeps[0].activeBodyParts, /body-shape/],
    ['unknown contest phase', i => i.frames[0].snapshot.flagRaid.contest.phase = 'unknown-future-phase', /unsupported-contest-phase/],
    ['changed flag geometry', i => {i.frames.push(frame(2)); i.frames[1].snapshot.flags[0].scorePerTick++;}, /changed-flag-geometry/],
    ['terminal sample', i => i.terminal = {result: 'Victory', tick: 1}, /preterminal-only/],
    ['oversized frame set', i => i.frames = Array(6001).fill(i.frames[0]), /input-frame-bound/],
]) test(`rejects ${name}`, () => {const i = input([frame(1)]); change(i); assert.throws(() => report(i), pattern);});
test('maximum match tick remains bounded', () => {
    const frames = Array.from({length: 2000}, (_, i) => inactive(frame(i + 1)));
    assert.equal(report(input(frames)).selected.uniqueFrames, 2000);
});
test('CLI reads only explicit normalized input and binds its exact bytes', t => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pg-arrival-report-')); t.after(() => fs.rmSync(dir, {recursive: true}));
    const file = path.join(dir, 'generated.json'), bytes = JSON.stringify(input([frame(1)])); fs.writeFileSync(file, bytes);
    const script = new URL('../../tools/flag-arrival-report.js', import.meta.url);
    const result = spawnSync(process.execPath, [script.pathname, file], {encoding: 'utf8'});
    assert.equal(result.status, 0, result.stderr); assert.equal(JSON.parse(result.stdout).normalizedInputSha256, createHash('sha256').update(bytes).digest('hex'));
    const link = path.join(dir, 'link.json'); fs.symlinkSync(file, link);
    assert.notEqual(spawnSync(process.execPath, [script.pathname, link], {encoding: 'utf8'}).status, 0);
    assert.notEqual(spawnSync(process.execPath, [script.pathname], {encoding: 'utf8'}).status, 0);
});
