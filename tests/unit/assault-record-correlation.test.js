// Deterministic supplied public records only; no replay readers or Arena API.
// Frozen horizon: observations 1, 2, 3. One selected healer move on observation 2.
import test from 'node:test';
import assert from 'node:assert/strict';
import {auditAssaultRecords} from '../../tools/assault-record-audit.js';
const buildId = 'b'.repeat(64);
function frame(tick) {
    const creeps = [[20,20],[21,20],[21,21],[20,21],[19,21]].map(([x,y],i) => ({
        id: `u${i}`, my: true, x, y, hits: 1000, hitsMax: 1000, fatigue: 0,
        activeBodyParts: i ? {move: 5, attack: 5} : {move: 5, heal: 5},
    }));
    const state = {type: 'game-state', phase: 'before-actions', tick, buildId, creeps,
        flagRaid: {phase: 'active', ownedMask: 31}};
    if (tick > 1) state.flagRaid.assault = {
        phase: 'active', reason: 'approach', members: [0,1,2,3,4],
        deadline: 50, fallback: null,
        work: {neighbours: 0, supportPairs: 0, cells: 0, nodes: 0, edges: 0},
    };
    const records = creeps.map(c => ({
        type: 'action-decision', channel: 'movement', tick, buildId,
        actorId: c.id, decisionId: `${tick}:${c.id}`,
        outcome: 'hold', reason: 'flag-raid-route-hold', actions: [],
    }));
    return {state, records};
}
function rows(returnCode = 0, arrival = false, movement = true) {
    const result = [frame(1), frame(2), frame(3)];
    if (!movement) return result;
    const selected = result[1].records[0];
    selected.outcome = 'selected';
    selected.reason = 'flag-raid-route-step';
    const action = {
        actionId: `${selected.decisionId}#0`, method: 'move', target: {x: 19, y: 20},
    };
    selected.actions = [action];
    result[1].records.push({
        type: 'action-attempt', tick: 2, buildId, channel: 'movement',
        actorId: selected.actorId, decisionId: selected.decisionId, ...action, returnCode,
    });
    if (arrival) result[2].state.creeps[0].x = 19;
    return result;
}
function linked(input, field) {
    const f = input[1], decision = f.records[0], attempt = f.records.at(-1);
    return [field === 'decisionId' ? decision : decision.actions[0], attempt];
}
function check(input, expected, label) {
    const original = structuredClone(input);
    const result = auditAssaultRecords({buildId, frames: input});
    assert.deepEqual(input, original, 'auditor must not mutate caller input');
    assert.equal(result.nativeAcceptance, false, 'partial checks cannot grant native acceptance');
    // Emitted before expectation assertions so parent failures retain actual measurements.
    console.log('ASSAULT_CORRELATION_CASE ' + JSON.stringify({
        label, checksPassed: result.checksPassed, nativeAcceptance: result.nativeAcceptance,
        issueCodes: result.issues.map(i => i.code), immutable: true,
    }));
    assert.equal(result.checksPassed, expected, label);
    if (!expected) assert(result.issues.some(i => i.code === 'assault-move-attempt'),
        JSON.stringify(result.issues));
}
const malformed = [
    ['missing', () => undefined], ['null', () => null], ['empty', () => ''],
    ['number', () => 0], ['boolean', () => false],
    ['shared-array', () => []], ['shared-object', () => ({})],
];
for (const field of ['decisionId', 'actionId']) for (const [kind, make] of malformed) {
    const label = `malformed:${field}:${kind}`;
    test(label, () => {
        const input = rows(), pair = linked(input, field), value = make();
        for (const record of pair) {
            if (kind === 'missing') delete record[field];
            else record[field] = value;
        }
        check(input, false, label);
    });
}
for (const field of ['decisionId', 'actionId']) {
    const label = `mismatch:${field}`;
    test(label, () => {
        const input = rows();
        linked(input, field)[1][field] = 'different-valid-opaque-reference';
        check(input, false, label);
    });
}
for (const returnCode of [0, -11]) for (const arrival of [false, true]) {
    const label = `opaque:return=${returnCode}:next=${arrival ? 'arrive' : 'stay'}`;
    test(label, () => {
        const input = rows(returnCode, arrival);
        for (const record of linked(input, 'decisionId')) record.decisionId = 'opaque decision reference';
        for (const record of linked(input, 'actionId')) record.actionId = 'independent opaque action reference';
        check(input, true, label);
    });
}
test('canonical:selected-stay', () => check(rows(), true, 'canonical:selected-stay'));
test('holds:no-selected-move', () => check(rows(0, false, false), true, 'holds:no-selected-move'));
