// Generated movement/support observations only. No replay payload or engine.
import test from 'node:test';
import assert from 'node:assert/strict';
import {planFlagContest, flagContestLimits, validFlagContestState} from '../../src/strategy/flag-raid-contest.js';
import {groupDetourLimits} from '../../src/strategy/group-travel-detour.js';
import {ownedArrivalWorld, ownedArrivalIds as ids, cell, range} from '../fixtures/owned-arrival-world.js';
import {adoptionFlow} from '../fixtures/opening-adoption-flow-world.js';
const frame = w => w.o.creeps.map(({id, x, y}) => ({id, x, y}));
function plan(w, previous = null, prior = null, detour = true) {
    const before = JSON.stringify([w.o, previous, prior]);
    const p = planFlagContest(w.o, previous, prior,
        {read: w.read, occupied: new Set(w.o.creeps.filter(c => c.hits > 0).map(cell)), groupTravelDetour: detour});
    assert.equal(JSON.stringify([w.o, previous, prior]), before);
    for (const [k, v] of Object.entries(p.diagnostic?.work ?? {})) assert(v <= flagContestLimits[k], k);
    for (const [k, v] of Object.entries(p.diagnostic?.detour?.work ?? {})) assert(v <= groupDetourLimits[k], k);
    if (p.state?.phase === 'active') assert(validFlagContestState(p.state, w.o.tick, w.o.myCreeps.map(c => c.id), w.o.flags));
    return p;
}
function safe(w, p) {
    assert.deepEqual([...p.moves.keys()], ids);
    const destinations = [];
    for (const [id, next] of p.moves) if (next) {
        const actor = w.group.find(c => c.id === id);
        assert.equal(range(actor, next), 1); assert.equal(actor.fatigue, 0); assert.equal(w.read(next), 0);
        assert(!w.o.creeps.some(c => c.hits > 0 && cell(c) === cell(next)), 'only current vacancies');
        destinations.push(cell(next));
        for (const e of w.o.enemies) {
            const has = type => e.body.some(p => p.type === type && p.hits > 0);
            if (e.hits > 0 && (has('attack') || has('ranged_attack')))
                assert(range(next, e) - (has('ranged_attack') ? 3 : 1) - (has('move') ? 1 : 0) >= 8);
        }
    }
    assert.equal(new Set(destinations).size, destinations.length);
    for (let mask = 0; mask < 16; mask++) {
        const next = w.group.map((c, i) => mask & (1 << i) ? p.moves.get(c.id) ?? c : c);
        assert(next.slice(1).every(c => range(c, next[0]) <= 3), `support outcome ${mask}`);
    }
}
function journey(w, {firstMask = 15, arrivals = true, detour = true} = {}) {
    let p = plan(w, null, null, detour), prior = frame(w), state = p.state;
    assert.equal(state.started, 1);
    // Ownership is an explicitly supplied observation, not an inferred capture.
    // Withhold first scheduled movement so the same queue remains at tick2.
    w.goal.my = true;
    const rows = [];
    for (w.o.tick = 2; w.o.tick <= 49; w.o.tick++) {
        p = plan(w, state, prior, detour);
        rows.push({tick: w.o.tick, phase: p.diagnostic?.phase, budget: p.diagnostic?.budget,
            reason: p.diagnostic?.reason, defense: p.state?.defenseStarted,
            deadline: p.diagnostic?.deadline, moves: [...p.moves].filter(([, next]) => next).length});
        if (p.state?.phase !== 'active') return {p, rows};
        safe(w, p); assert.equal(p.state.started, 1); assert.deepEqual(p.state.ids, ids);
        if (p.state.defenseStarted !== null) return {p, rows};
        assert.equal(p.diagnostic.deadline, 49, 'ownership cannot renew travel');
        prior = frame(w); state = p.state;
        if (arrivals) for (const [id, next] of p.moves) if (next && (w.o.tick !== 2 || firstMask & (1 << ids.indexOf(id))))
            Object.assign(w.group.find(c => c.id === id), next);
    }
    assert.fail('original travel deadline not enforced');
}
for (let symmetry = 0; symmetry < 8; symmetry++) test(`owned quiet queue reaches local defense, symmetry=${symmetry}`, t => {
    const w = ownedArrivalWorld(symmetry), r = journey(w);
    assert.equal(r.rows[0].phase, 'travel'); assert(r.rows[0].moves > 0);
    assert.equal(r.p.state.phase, 'active'); assert(r.p.state.defenseStarted <= 6);
    assert(w.group.every(c => range(c, w.goal) <= 3));
    assert.equal(r.p.diagnostic.budget, 'defense'); assert.equal(r.p.diagnostic.phase, 'guard');
    assert.equal(r.p.diagnostic.deadline, r.p.state.defenseStarted + 48);
    t.diagnostic(JSON.stringify({generated: true, symmetry, defense: r.p.state.defenseStarted, rows: r.rows}));
});
for (let mask = 0; mask < 16; mask++) test(`partial first displacement still reaches defense without renewing travel, mask=${mask}`, () => {
    const w = ownedArrivalWorld(), r = journey(w, {firstMask: mask});
    assert.equal(r.p.state.phase, 'active'); assert(r.p.state.defenseStarted <= 7);
});
test('withheld observations expire at the original deadline without false defense', () => {
    const r = journey(ownedArrivalWorld(), {arrivals: false});
    assert.equal(r.p.diagnostic.reason, 'deadline'); assert.equal(r.rows.at(-1).tick, 49);
    assert(r.rows.slice(0, -1).every(r => r.defense === null && r.deadline === 49));
});
test('blocked terrain keeps the original deadline and cannot invent arrival', () => {
    const w = ownedArrivalWorld(), occupied = new Set(w.o.creeps.map(cell));
    w.read = p => occupied.has(cell(p)) ? 0 : 1;
    const r = journey(w); assert.equal(r.p.diagnostic.reason, 'deadline'); assert.equal(r.rows.at(-1).tick, 49);
});
test('detour-disabled baseline keeps its original output and queue', () => {
    const r = journey(ownedArrivalWorld(), {detour: false});
    assert.equal(r.rows[0].phase, 'guard'); assert.equal(r.rows[0].moves, 0);
    assert.equal(r.p.diagnostic.reason, 'deadline'); assert.equal(r.rows.at(-1).tick, 49);
});
for (const distant of [false, true]) test(`owned guarded target retains its existing contact gate, distant=${distant}`, () => {
    const w = ownedArrivalWorld(), first = plan(w);
    w.o.tick = 2; w.goal.my = true;
    if (distant) w.goal.x = 61;
    Object.assign(w.o.enemies.find(c => c.id === 'foe1'), {x: w.goal.x + 6, y: w.goal.y});
    const p = plan(w, first.state, frame(w));
    assert.equal(p.state.phase, 'active'); assert.equal(p.state.defenseStarted, null);
    assert.equal(p.state.mode, distant ? 'travel' : 'contest');
    assert.equal(p.diagnostic.phase, 'engage'); assert.equal(p.diagnostic.deadline, 49);
    assert.equal(p.diagnostic.detour.reason, 'not-quiet-travel');
});
test('defense, territory loss and the fixed defense deadline remain unchanged', () => {
    const w = ownedArrivalWorld(), r = journey(w), start = r.p.state.defenseStarted;
    let state = r.p.state;
    for (w.o.tick = start + 1; w.o.tick <= start + 48; w.o.tick++) {
        const next = plan(w, state, frame(w)); state = next.state;
        if (w.o.tick < start + 48) {
            assert.equal(next.diagnostic.budget, 'defense'); assert.equal(next.diagnostic.deadline, start + 48);
            assert.equal(next.diagnostic.detour.reason, 'not-quiet-travel');
        } else assert.equal(next.diagnostic.reason, 'defense-deadline');
    }
    const other = ownedArrivalWorld(), defended = journey(other); other.o.tick++;
    other.goal.my = false;
    assert.equal(plan(other, defended.p.state, frame(other)).diagnostic.reason, 'territory-lost');
});
test('current pressure and lost capability release before travel preparation', () => {
    for (const kind of ['pressure', 'health']) {
        const w = ownedArrivalWorld(), first = plan(w); w.o.tick = 2; w.goal.my = true;
        if (kind === 'health') w.group[0].hits = w.group[0].hitsMax * 0.79;
        else Object.assign(w.o.enemies.find(c => c.id === 'foe1'), w.project({x: 42, y: 40}));
        const p = plan(w, first.state, frame(w));
        assert.equal(p.state.phase, 'cooldown'); assert.equal(p.diagnostic.detour, undefined);
        assert.equal(p.diagnostic.reason, kind === 'health' ? 'capability-or-health' : 'travel-pressure');
    }
});
for (const mirror of [0, 6]) test(`configured loop clears the queue and starts observed defense, symmetry=${mirror}`, async t => {
    const scene = ownedArrivalWorld(mirror);
    const w = await adoptionFlow(t, {opening: false, probe: false, adoption: false,
        configurationOverrides: {flagRaidExperiment: true, raidGroupTravelDetourExperiment: true},
        configure(w) {
            for (const c of w.spacing.creeps) Object.assign(c, structuredClone(scene.o.creeps.find(u => u.id === c.id)));
            for (const f of w.flags) Object.assign(f, scene.o.flags.find(u => u.id === f.id));
            w.spacing.terrainAt = scene.read; w.distinct();
        }});
    w.searchPath = () => ({path: [], incomplete: true, ops: 0});
    w.step(1); const goal = w.flags.find(f => f.id === scene.goal.id); goal.my = true;
    let defense;
    for (let tick = 2; tick <= 8; tick++) {
        w.step(tick); const c = w.game.flagRaid.contest;
        assert.equal(c.flag, 0); assert.deepEqual(c.members.map(i => w.game.creeps[i].id), ids);
        if (c.budget === 'defense') { defense = tick; break; }
        assert.equal(c.phase, 'travel'); assert.equal(c.deadline, 49);
        const moves = w.calls.filter(c => c.method === 'move');
        assert(moves.some(c => ids.includes(c.id))); w.observe(moves);
    }
    assert(defense !== undefined && defense <= 6);
    assert.equal(w.game.flagRaid.contest.deadline, defense + 48);
});
