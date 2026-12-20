// Generated public records only; no stored replay readers or Arena API imports.
import test from 'node:test';
import assert from 'node:assert/strict';
import {auditAssaultRecords} from '../../tools/assault-record-audit.js';
const buildId = 'b'.repeat(64);
function frame(tick, assault = true) {
    const creeps = [[20,20], [21,20], [21,21], [20,21], [19,21]].map(([x,y], i) => ({
        id: `u${i}`, my: true, x, y, hits: 1000, hitsMax: 1000, fatigue: 0,
        activeBodyParts: i ? {move: 5, attack: 5} : {move: 5, heal: 5},
    }));
    const state = {type: 'game-state', phase: 'before-actions', tick, buildId, creeps,
        flagRaid: {phase: 'active', ownedMask: 31}};
    if (assault) state.flagRaid.assault = {phase: 'active', reason: 'approach', members: [0,1,2,3,4],
        deadline: 50, fallback: null, work: {neighbours: 0, supportPairs: 0, cells: 0, nodes: 0, edges: 0}};
    const records = creeps.map(c => ({type: 'action-decision', channel: 'movement', tick, buildId,
        actorId: c.id, decisionId: `${tick}:${c.id}`, outcome: 'hold', reason: 'flag-raid-route-hold', actions: []}));
    return {state, records};
}
const run = frames => auditAssaultRecords({buildId, frames});
const start = () => [frame(1, false), frame(2), frame(3)];
const diagnostic = f => f.state.flagRaid.assault;
function move(f, index, x, y, returnCode = 0) {
    const d = f.records[index]; d.outcome = 'selected'; d.reason = 'flag-raid-route-step';
    const action = {actionId: `${d.decisionId}#0`, method: 'move', target: {x, y}}; d.actions = [action];
    f.records.push({type: 'action-attempt', tick: f.state.tick, buildId, channel: 'movement', actorId: d.actorId,
        decisionId: d.decisionId, ...action, returnCode});
}
test('consecutive five-member ownership passes only the stated partial checks', () => {
    const r = run(start()); assert.equal(r.checksPassed, true); assert.equal(r.nativeAcceptance, false);
    assert.equal(r.observed.length, 2); assert.match(r.limitations, /No exact source/);
});
test('no marker is no exercise, and missing windows remain unknown', () => {
    const r = run([frame(1, false), frame(150, false), frame(151)]);
    assert.equal(r.checksPassed, false); // A witnessed new admission cannot inherit deadline50.
    assert.deepEqual(r.gaps, [[2,149]]);
    const empty = run([frame(1, false)]); assert.equal(empty.observed.length, 0); assert.equal(empty.nativeAcceptance, false);
    const tail = frame(190); diagnostic(tail).deadline = 198;
    assert.equal(run([frame(1, false), tail]).checksPassed, true);
});
for (const [name, mutate, code] of [
    ['wrong build', f => f.state.buildId = 'a'.repeat(64), 'record-identity'],
    ['wrong record tick', f => f.records[0].tick++, 'record-identity'],
    ['duplicate slot', f => diagnostic(f).members[4] = 3, 'assault-members'],
    ['enemy member', f => f.state.creeps[4].my = false, 'current-roles'],
    ['lost heal', f => f.state.creeps[0].activeBodyParts.heal = 0, 'current-roles'],
    ['lost attack', f => f.state.creeps[4].activeBodyParts.attack = 0, 'active-support-capability'],
    ['missing decision', f => f.records.pop(), 'assault-movement-ownership'],
    ['duplicate decision', f => f.records.push({...f.records[0]}), 'assault-movement-ownership'],
    ['bad hold', f => f.records[0].reason = 'unowned', 'assault-owned-hold'],
    ['wrong mask', f => f.state.flagRaid.ownedMask = 15, 'raid-owned-mask'],
    ['excess work', f => diagnostic(f).work.cells = 50, 'assault-work'],
    ['renewed clock', f => diagnostic(f).deadline++, 'assault-clock-reset'],
    ['lost marker', f => delete f.state.flagRaid.assault, 'assault-marker-lost'],
    ['teleport', f => f.state.creeps[4].y = 22, 'observed-move-binding'],
]) test(`rejects ${name}`, () => {
    const rows = start(); mutate(rows[2]); const r = run(rows);
    assert.equal(r.checksPassed, false); assert(r.issues.some(e => e.code === code), JSON.stringify(r.issues));
});
test('checks independent arrivals, including a failed healer move', () => {
    const a = frame(2); a.state.creeps[1].x = 23;
    move(a, 0, 19, 20, -11);
    assert(run([frame(1, false), a]).issues.some(e => e.code === 'independent-support'));
});
test('scheduled or failed move can still be unobserved next tick', () => {
    for (const result of [0, -11]) {
        const rows = start(); move(rows[1], 0, 19, 20, result);
        assert.equal(run(rows).checksPassed, true);
    }
});
test('occupied and uncorrelated steps fail', () => {
    let rows = start(); move(rows[1], 0, 21, 20);
    assert(run(rows).issues.some(e => e.code === 'assault-occupied-step'));
    rows = start(); move(rows[1], 0, 19, 20); rows[1].records.at(-1).actionId = 'wrong';
    assert(run(rows).issues.some(e => e.code === 'assault-move-attempt'));
});
test('withdrawal preserves clock and prevents rearm after explicit finish', () => {
    const rows = start(), w = frame(4); diagnostic(w).phase = 'withdraw'; diagnostic(w).reason = 'healing-capacity'; diagnostic(w).deadline = 9;
    rows.push(w); const terminal = frame(9); Object.assign(diagnostic(terminal), {phase: 'finished', reason: 'withdrawal-deadline', members: [], deadline: null, fallback: 'raid-evasion'});
    rows.push(terminal, frame(10, false)); assert.equal(run(rows).checksPassed, true);
    const rearm = frame(11); diagnostic(rearm).deadline = 59; rows.push(rearm);
    assert(run(rows).issues.some(e => e.code === 'assault-rearmed'));
});
test('outside injured scout holds withdrawal healer; healthy scout does not veto active group', () => {
    const rows = start(), f = rows[2]; f.state.creeps.push({id: 'scout', my: true, x: 19, y: 19, hits: 99, hitsMax: 100, fatigue: 0, activeBodyParts: {move: 1}});
    f.state.flagRaid.ownedMask = 63;
    assert(run(rows).issues.some(e => e.code === 'active-support-capability'));
    f.state.creeps.at(-1).hits = 100; assert.equal(run(rows).checksPassed, true);
    f.state.creeps.at(-1).hits = 99; Object.assign(diagnostic(f), {phase: 'withdraw', reason: 'capability-or-support', deadline: 8});
    move(f, 0, 19, 20); assert(run(rows).issues.some(e => e.code === 'dependent-healer-moved'));
});
test('rejects unsorted or duplicate frames before inferring a lifecycle', () => {
    assert.throws(() => run([frame(2), frame(2)]), /assault-tick-order/);
});
