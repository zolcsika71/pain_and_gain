// Generated saved-state consistency faults; not a replay or native game.
import test from 'node:test';
import assert from 'node:assert/strict';
import {presetFixture} from '../fixtures/secondary-generated-world.js';
import {TestCostMatrix} from '../fixtures/arena-cost-matrix.js';
const moduleUrl = process.env.PAG_STEP_MEMORY_MODULE ?? new URL('../../src/strategy/flag-raid.js', import.meta.url).href;
const {planFlagRaid} = await import(moduleUrl);
const context = {compatible: true, CostMatrix: TestCostMatrix, terrainAt: () => 0,
    search: () => ({path: [], incomplete: true, ops: 0})};
function world() {
    const o = presetFixture(); o.tick = 1; o.creeps = [...o.myCreeps, ...o.enemies];
    const actor = o.myCreeps.find(c => c.id === 'scout1'); Object.assign(actor, {x: 10, y: 10});
    const first = planFlagRaid(o, null, context); assert.equal(first.state.phase, 'active');
    return {o, actor, previous: structuredClone(first.state)};
}
const proposal = w => w.previous.proposed.find(p => p.id === w.actor.id);
const faults = [
    ['two cells horizontally', w => { proposal(w).next = {x: 12, y: 10}; }],
    ['two cells vertically', w => { proposal(w).next = {x: 10, y: 12}; }],
    ['two cells diagonally', w => { proposal(w).next = {x: 12, y: 12}; }],
    ['distant corner', w => { proposal(w).next = {x: 99, y: 99}; }],
    ['point hold instead of null', w => { proposal(w).next = {x: 10, y: 10}; }],
    ['duplicate frame identity', w => { w.previous.frame[w.previous.frame.length - 1] = {...w.previous.frame[0]}; }],
    ['duplicate proposal identity', w => { w.previous.proposed[w.previous.proposed.length - 1].id = w.previous.proposed[0].id; }],
    ['frame missing a proposal actor', w => { w.previous.frame.pop(); }],
    ['proposal missing a frame actor', w => { w.previous.proposed.pop(); }],
    ['equal-size different identity sets', w => { w.previous.frame.shift(); w.previous.proposed.splice(1, 1); }],
];
for (const [name, change] of faults) for (const duplicate of [false, true]) test(`reject ${name} before replay/displacement, duplicate=${duplicate}`, () => {
    const w = world(); change(w);
    if (!duplicate) {
        const next = proposal(w)?.next;
        if (next) Object.assign(w.actor, next);
        w.o.tick = 2;
    }
    let calls = 0;
    const trapped = {compatible: true, search: () => { calls++; throw Error('unexpected search'); },
        terrainAt: () => { calls++; throw Error('unexpected terrain'); },
        CostMatrix: class { constructor() { calls++; throw Error('unexpected matrix'); } }};
    const input = JSON.stringify([w.o, w.previous]), p = planFlagRaid(w.o, w.previous, trapped);
    assert.equal(p.diagnostic.reason, 'state-unavailable'); assert.equal(p.state.phase, 'finished');
    assert.equal(p.moves.size, 14); assert([...p.moves.values()].every(v => v === null));
    assert.equal(p.diagnostic.ownedMask, 16383); assert(Object.values(p.diagnostic.work).every(n => n === 0));
    assert.equal(calls, 0); assert.equal(JSON.stringify([w.o, w.previous]), input);
});
for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (dx || dy) {
    for (const moved of [false, true]) test(`one-cell claim supports move or stay: ${dx}/${dy}, moved=${moved}`, () => {
        const w = world(); proposal(w).next = {x: 10 + dx, y: 10 + dy};
        if (moved) Object.assign(w.actor, proposal(w).next); w.o.tick = 2;
        const p = planFlagRaid(w.o, w.previous, context); assert.equal(p.state.phase, 'active');
    });
}
test('null hold and permuted matching histories remain valid', () => {
    const w = world(); proposal(w).next = null; w.previous.frame.reverse(); w.previous.proposed.reverse(); w.o.tick = 2;
    assert.equal(planFlagRaid(w.o, w.previous, context).state.phase, 'active');
});
test('valid duplicated observation still owns holds without search', () => {
    const w = world(); proposal(w).next = {x: 11, y: 11}; let calls = 0;
    const p = planFlagRaid(w.o, w.previous, {...context, terrainAt: () => { calls++; return 0; }, search: () => { calls++; throw Error('duplicate search'); }});
    assert.strictEqual(p.state, w.previous); assert([...p.moves.values()].every(v => v === null)); assert.equal(calls, 0);
});
for (const loss of ['dead', 'missing']) test(`produced history remains valid after ${loss} actor`, () => {
    const w = world();
    if (loss === 'dead') { w.actor.hits = 0; w.actor.body.forEach(p => { p.hits = 0; }); }
    else { w.o.myCreeps = w.o.myCreeps.filter(c => c !== w.actor); w.o.creeps = w.o.creeps.filter(c => c !== w.actor); }
    w.o.tick = 2; const p = planFlagRaid(w.o, w.previous, context); assert.equal(p.state.phase, 'active');
    assert.equal(p.state.frame.length, 13); assert.equal(p.state.proposed.length, 13);
    w.o.tick = 3; assert.equal(planFlagRaid(w.o, p.state, context).state.phase, 'active');
});
