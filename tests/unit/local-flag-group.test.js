// Generated controller checks only. No retained payload, Arena engine or client.
import test from 'node:test';
import assert from 'node:assert/strict';
import {localWorld, localPlan, runLocal, localIds, cell, range} from '../fixtures/local-flag-group-world.js';
import {validFlagContestState, supportFlagWithdrawal} from '../../src/strategy/flag-raid-contest.js';

const actor = (w, id) => w.o.myCreeps.find(c => c.id === id);
const frame = w => w.o.creeps.map(c => ({id: c.id, x: c.x, y: c.y}));
for (let symmetry = 0; symmetry < 8; symmetry++) {
    test(`compact mixed quartet travels with support, symmetry=${symmetry}`, () => {
        const w = localWorld({symmetry}), before = JSON.stringify(w.o), off = localPlan(w, null, null, false);
        assert.equal(off.state, null);
        const p = localPlan(w);
        assert.equal(JSON.stringify(w.o), before); assert.deepEqual(p.state.ids, localIds);
        assert.equal(p.state.localMixed, true); assert.equal(p.state.mode, 'travel');
        assert.equal(p.diagnostic.localMixed, true); assert.equal(p.diagnostic.work.assessments, 1);
        // Enemy vulnerability scales our two ranged weapons; the melee member
        // contributes zero to the unchanged stand-off strength formula.
        assert.equal(p.diagnostic.strength[0], 2 * 6 * 10 * 1.1);
        const r = runLocal(w);
        assert(r.defense !== null && r.defense <= 50);
        assert(r.rows.every(row => row.mode === 'travel' && row.started === 2 && row.ids.length === 4));
    });
}

for (let mask = 0; mask < 16; mask++) test(`independent first-step outcomes retain support and clock, mask=${mask}`, () => {
    const r = runLocal(localWorld(), {firstMask: mask});
    assert(r.defense !== null && r.defense <= 50);
    assert.equal(r.rows[0].deadline, 50);
});

test('existing three-ranged choices keep priority and exact output', () => {
    const w = localWorld(); Object.assign(actor(w, 'guardR2'), w.project({x: 31, y: 41}));
    const p = localPlan(w, null, null, false);
    assert.equal(p.state.phase, 'active'); assert.equal(p.state.localMixed, undefined);
    assert.deepEqual(localPlan(w), p);
    w.o.tick++;
    assert.deepEqual(localPlan(w, p.state, frame(w)), localPlan(w, p.state, frame(w), false));
});

test('opening, equal/ahead income, owned and guarded goals retain baseline behavior', () => {
    for (const kind of ['opening', 'income', 'owned', 'guarded']) {
        const w = localWorld();
        if (kind === 'opening') w.o.tick = 1;
        if (kind === 'income') for (const f of w.o.flags) if (f !== w.goal) f.my = true;
        if (kind === 'owned') w.goal.my = true;
        if (kind === 'guarded') Object.assign(w.o.enemies.find(c => c.id === 'foe1'), {x: w.goal.x, y: w.goal.y});
        assert.deepEqual(localPlan(w), localPlan(w, null, null, false));
    }
});

test('an existing but pressured ranged trio is not replaced', () => {
    const w = localWorld(); Object.assign(actor(w, 'guardR2'), {x: 54, y: 40});
    Object.assign(w.o.enemies.find(c => c.id === 'foe1'), {x: 62, y: 40});
    assert.equal(localPlan(w, null, null, false).state, null);
    assert.deepEqual(localPlan(w), localPlan(w, null, null, false));
});

test('outside weapons are never omitted by a new mixed group', () => {
    for (const id of ['guardR0', 'guardM0']) {
        const w = localWorld(); Object.assign(actor(w, id), {x: 30, y: 42});
        // A healthy third ranged unit restores the original group, which keeps
        // first refusal. An injured but functioning outsider still needs support.
        if (id === 'guardR0') {
            assert.deepEqual(localPlan(w), localPlan(w, null, null, false));
            actor(w, id).hits = actor(w, id).hitsMax * 0.79;
        }
        assert.equal(localPlan(w).state, null);
    }
    const w = localWorld(); actor(w, 'blade').hits = actor(w, 'blade').hitsMax * 0.79;
    assert.equal(localPlan(w).state, null, 'injured melee follower is not silently abandoned');
});

test('new outside support cancels mixed-owned movement without replacing IDs', () => {
    const w = localWorld(); Object.assign(actor(w, 'guardM0'), {x: 30, y: 44});
    const first = localPlan(w); w.o.tick++;
    Object.assign(actor(w, 'guardM0'), {x: 30, y: 43});
    const p = localPlan(w, first.state, frame(w));
    assert.equal(p.state.phase, 'cooldown'); assert.equal(p.state.until, 8);
    assert.equal(p.diagnostic.reason, 'outside-support'); assert.deepEqual(p.state.ids, localIds);
    assert.equal(p.moves.size, 4); assert([...p.moves.values()].every(q => q === null));
    const stalled = localPlan(w, {...first.state, stalls: 2}, frame(w));
    assert.equal(stalled.diagnostic.reason, 'outside-support');
    assert.equal(stalled.moves.size, 4);
    assert([...stalled.moves.values()].every(q => q === null), 'stall boundary cannot bypass the safe closure holds');
});

test('marked states require explicit authority and quiet mode', () => {
    const w = localWorld(), p = localPlan(w), roster = w.o.myCreeps.map(c => c.id);
    assert.equal(validFlagContestState(p.state, 2, roster, w.o.flags), false);
    assert.equal(validFlagContestState(p.state, 2, roster, w.o.flags, 'yes'), false);
    assert.equal(validFlagContestState(p.state, 2, roster, w.o.flags, true), true);
    for (const mode of ['stage', 'contest'])
        assert.equal(validFlagContestState({...p.state, mode}, 2, roster, w.o.flags, true), false);
    assert.equal(validFlagContestState({...p.state, localMixed: false}, 2, roster, w.o.flags, true), false);
    assert.equal(validFlagContestState({...p.state, ids: p.state.ids.slice(0, 3)}, 2, roster, w.o.flags, true), false);
    const cool = {phase: 'cooldown', until: 7, ids: p.state.ids.slice(), localMixed: true};
    assert.equal(validFlagContestState(cool, 2, roster, w.o.flags), false);
    assert.equal(validFlagContestState(cool, 2, roster, w.o.flags, true), true);
    delete cool.ids;
    assert.equal(validFlagContestState(cool, 2, roster, w.o.flags, true), true);
});

test('mixed episodes cannot inherit ranged contact permission', () => {
    const w = localWorld(), p = localPlan(w); w.o.tick++;
    // A single functioning ranged part is nominally weaker than our two guns,
    // but its local threat buffer still prevents the quiet group entering contact.
    const e = w.o.enemies.find(c => c.id === 'foe1');
    Object.assign(e, {x: 22, y: 44, body: [{type: 'ranged_attack', hits: 100}]});
    const next = localPlan(w, p.state, frame(w));
    assert.equal(next.state.phase, 'cooldown'); assert.equal(next.diagnostic.reason, 'travel-pressure');
});

test('mixed capability and health are rechecked before continuation', () => {
    for (const kind of ['injured', 'weapon', 'move', 'role']) {
        const w = localWorld(), p = localPlan(w); w.o.tick++;
        const c = actor(w, 'blade');
        if (kind === 'injured') c.hits = c.hitsMax * 0.79;
        if (kind === 'weapon' || kind === 'move') for (const part of c.body)
            if (part.type === (kind === 'weapon' ? 'attack' : 'move')) part.hits = 0;
        if (kind === 'role') c.body.push({type: 'ranged_attack', hits: 0});
        const next = localPlan(w, p.state, frame(w));
        assert.equal(next.diagnostic.reason, 'capability-or-health');
    }
});

test('withheld and blocked arrivals retain three-stall release', () => {
    const r = runLocal(localWorld(), {arrivals: 'none'});
    assert.equal(r.rows.at(-1).reason, 'stalled'); assert.equal(r.rows.at(-1).tick, 5);
    const w = localWorld(); const occupied = new Set(w.o.creeps.map(cell));
    w.read = p => occupied.has(cell(p)) ? 0 : 1;
    assert.equal(runLocal(w).rows.at(-1).reason, 'stalled');
});

test('mixed withdrawal keeps all sixteen independent masks within original caps', () => {
    const w = localWorld(), first = localPlan(w);
    const contest = {state: {phase: 'cooldown', until: 8, ids: first.state.ids.slice(), localMixed: true},
        moves: new Map(), diagnostic: {work: {assessments: 0, neighbours: 0, supportPairs: 0, withdrawalSubsets: 0}}};
    const escapes = new Map(first.state.ids.map(id => { const c = actor(w, id); return [id, {x: c.x + 1, y: c.y}]; }));
    supportFlagWithdrawal(w.o, contest, escapes, p => p.x - 25);
    assert.equal(contest.diagnostic.work.withdrawalSubsets, 16);
    assert.equal(contest.diagnostic.work.supportPairs, 192);
    assert.equal(contest.diagnostic.withdrawal, 'supported');
    const group = first.state.ids.map(id => actor(w, id));
    for (let mask = 0; mask < 16; mask++) {
        const next = group.map((c, i) => mask & (1 << i) ? contest.moves.get(c.id) ?? c : c);
        assert(next.slice(1).every(c => range(c, next[0]) <= 3));
    }
});

function assessmentWorld(thirdRanged = false) {
    const w = localWorld(), weapons = ['bow1', 'bow2', 'blade', ...(thirdRanged ? ['guardR2'] : [])];
    const healers = w.o.myCreeps.filter(c => !weapons.includes(c.id) && !c.id.startsWith('scout'));
    healers.forEach((c, i) => {
        c.body = [...Array.from({length: 6}, () => ({type: 'move', hits: 100})),
            ...Array.from({length: 6}, () => ({type: 'heal', hits: 100}))];
        c.hits = c.hitsMax = 1200;
        Object.assign(c, thirdRanged ? {x: 30 + i, y: 40} : {x: 30 + i % 3, y: 40 + Math.floor(i / 3)});
    });
    for (const [id, x] of [['bow1', 30], ['bow2', 31], ['blade', 32]]) Object.assign(actor(w, id), {x, y: 43});
    if (thirdRanged) {
        Object.assign(actor(w, 'guardR2'), {x: 57, y: 40});
        Object.assign(w.o.enemies.find(c => c.id === 'foe1'), {x: 60, y: 40});
    }
    for (const [id, y] of [['centre', 48], ['north', 49], ['south', 50]])
        Object.assign(w.o.flags.find(f => f.id === id), {x: 20, y, my: false});
    assert.equal(new Set(w.o.creeps.map(cell)).size, w.o.creeps.length);
    return w;
}

test('nine local healers and three objectives retain the27-assessment ceiling', () => {
    const p = localPlan(assessmentWorld());
    assert.equal(p.state.localMixed, true); assert.equal(p.diagnostic.work.assessments, 27);
});

test('original and local assessments are combined without evaluating a pair twice', () => {
    const w = assessmentWorld(true), off = localPlan(w, null, null, false), on = localPlan(w);
    assert.equal(off.state, null); assert.equal(off.diagnostic.work.assessments, 15);
    assert.equal(on.state.localMixed, true); assert.equal(on.diagnostic.work.assessments, 24);
});
