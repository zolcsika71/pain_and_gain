// Generated observations and supplied scout arrivals only. No engine HP,
// opponent AI or historical payloads. Candidate source substitution is explicit.
import test from 'node:test';
import assert from 'node:assert/strict';
import {planEarlyFlagPriority, selectEarlyFlag} from '../fixtures/early-flag-priority-candidate.js';
import {planFlagRaid, flagRaidLimits} from '../../src/strategy/flag-raid.js';
import {flagContestLimits} from '../../src/strategy/flag-raid-contest.js';
import {openingWorld} from '../fixtures/opening-secondary-generated-world.js';
import {TestCostMatrix} from '../fixtures/arena-cost-matrix.js';

const range = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
const cell = p => `${p.x},${p.y}`;
function world(mirror = false) {
    const w = openingWorld(); w.creeps = w.spacing.creeps;
    w.myCreeps.forEach((c, i) => Object.assign(c, {x: 80 + i % 4, y: 15 + Math.floor(i / 4), fatigue: 0}));
    Object.assign(w.actor('scout1'), {x: 10, y: 10}); Object.assign(w.actor('scout2'), {x: 65, y: 10});
    for (const [i, id] of ['medic', 'guardH1', 'guardH2'].entries()) {
        const c = w.actor(id); Object.assign(c, {x: 30 + 15 * i, y: 35, hits: c.hitsMax - 60}); c.body[0].hits = 40;
    }
    const positions = {near: [13, 10], north: [10, 15], east: [68, 10], west: [80, 70],
        centre: [70, 60], far: [70, 80], south: [80, 80]};
    for (const f of w.flags) Object.assign(f, {x: positions[f.id][0], y: positions[f.id][1], my: undefined});
    w.enemies.forEach((c, i) => Object.assign(c, {x: 80 + i % 4, y: 80 + Math.floor(i / 4)}));
    w.shooters = w.enemies.filter(c => c.body.some(p => p.type === 'ranged_attack')).slice(0, 3);
    w.shooters.forEach((c, i) => Object.assign(c, {x: 35 + 15 * i, y: 35}));
    if (mirror) for (const c of [...w.creeps, ...w.flags]) Object.assign(c, {x: 99 - c.x, y: 99 - c.y});
    w.mirror = mirror; w.distinct(); w.queries = 0; w.incomplete = false;
    w.context = {compatible: true, CostMatrix: TestCostMatrix, terrainAt: () => 0,
        search(from, goal, options) {
            w.queries++; assert.equal(options.maxOps, 1000);
            if (w.incomplete) return {path: [], incomplete: true, ops: 0};
            const path = []; let p = {x: from.x, y: from.y};
            while (range(p, goal.pos) > goal.range) {
                p = {x: p.x + Math.sign(goal.pos.x - p.x), y: p.y + Math.sign(goal.pos.y - p.y)};
                if (options.costMatrix.get(p.x, p.y) === 255) return {path: [], incomplete: true, ops: path.length};
                path.push(p); assert(path.length <= 20);
            }
            return {path, incomplete: false, ops: path.length};
        }};
    return w;
}
function pressure(w, active) {
    for (const [i, e] of w.shooters.entries()) {
        const x = 30 + i * 15 + (active ? 4 : 5), next = w.mirror ? 99 - x : x;
        assert(Math.abs(e.x - next) <= 1); e.x = next;
    }
    w.distinct();
}
function step(w, previous = null, policy = planEarlyFlagPriority) {
    w.queries = 0; const before = JSON.stringify([w.creeps, w.flags, previous]);
    const p = policy(w, previous, w.context);
    assert.equal(JSON.stringify([w.creeps, w.flags, previous]), before); assert.equal(p.state.phase, 'active');
    assert(w.queries <= 2); assert.equal(w.queries, p.diagnostic.work.queries);
    for (const [k, n] of Object.entries(p.diagnostic.work)) if (k in flagRaidLimits) assert(n <= flagRaidLimits[k]);
    for (const [k, n] of Object.entries(p.diagnostic.contest?.work ?? {})) assert(n <= flagContestLimits[k]);
    const destinations = [...p.moves.values()].filter(Boolean);
    assert.equal(new Set(destinations.map(cell)).size, destinations.length);
    for (const [id, q] of p.moves) if (q) { assert.equal(range(w.actor(id), q), 1); assert(!w.creeps.some(c => cell(c) === cell(q))); }
    assert.equal(new Set(p.state.assignments.map(a => a.targetId)).size, p.state.assignments.length);
    return p;
}
const assigned = (p, id = 'scout1') => p.state.assignments.find(a => a.actorId === id);
function arrive(w, p, ids = ['scout1', 'scout2']) {
    for (const id of ids) { const q = p.moves.get(id); if (q) Object.assign(w.actor(id), q); }
    for (const f of w.flags) if (w.myCreeps.some(c => cell(c) === cell(f))) f.my = true;
    w.distinct();
}
for (const mirror of [false, true]) for (const at of [2, 5])
    test(`cached flag reroutes on fresh pressure before capture mirror=${mirror} tick=${at}`, () => {
        const w = world(mirror); let p;
        for (let tick = 1; tick <= at; tick++) {
            w.tick = tick; pressure(w, tick >= at); p = step(w, p?.state);
            assert.equal(assigned(p).targetId, tick < at ? 'north' : 'near');
            if (tick === at) { assert.equal(assigned(p).madeAt, at); assert(w.queries >= 1); }
            arrive(w, p);
        }
        assert(w.flags.find(f => f.id === 'north').my !== true);
        // Removing pressure must not promote the cached safe route back to north.
        pressure(w, false);
        for (let tick = at + 1; tick <= at + 5; tick++) {
            w.tick = tick; p = step(w, p.state);
            assert.equal(assigned(p).targetId, 'near'); assert.equal(assigned(p).madeAt, at);
            arrive(w, p);
            if (w.flags.find(f => f.id === 'near').my === true) break;
        }
        assert.equal(w.flags.find(f => f.id === 'near').my, true);
    });

test('quiet cached route keeps its original cache age and captures without refresh', () => {
    const reference = world(); assert.equal(assigned(step(reference, null, planFlagRaid)).targetId, 'near');
    const w = world(); let p, queries = 0;
    for (let tick = 1; tick <= 5; tick++) {
        w.tick = tick; p = step(w, p?.state); queries += w.queries;
        assert.equal(assigned(p).targetId, 'north'); assert.equal(assigned(p).madeAt, 1); arrive(w, p);
    }
    assert.equal(w.flags.find(f => f.id === 'north').my, true); assert.equal(queries, 3);
});
test('rerouted non-arrival still releases at three stalls and keeps the original block duration', () => {
    const w = world(); let p = step(w); arrive(w, p); pressure(w, true);
    for (let tick = 2; tick <= 5; tick++) {
        w.tick = tick; p = step(w, p.state);
        if (tick < 5) { assert.equal(assigned(p).targetId, 'near'); assert.equal(assigned(p).stalls, tick - 2); }
    }
    assert(!assigned(p)); assert(p.state.blocked.some(b => b.actorId === 'scout1' && b.targetId === 'near' && b.until === 8));
});
test('incomplete replacement route holds with no retry and retains the existing block', () => {
    const w = world(); let p = step(w); arrive(w, p); pressure(w, true); w.incomplete = true; w.tick = 2;
    p = step(w, p.state); assert(!assigned(p)); assert.equal(p.moves.get('scout1'), null);
    assert(p.state.blocked.some(b => b.actorId === 'scout1' && b.targetId === 'near' && b.until === 5));
});

test('partial arrivals preserve the four-tick cache age and refresh normally on tick six', () => {
    const w = world(); let p;
    for (let tick = 1; tick <= 6; tick++) {
        w.tick = tick; p = step(w, p?.state);
        assert.equal(assigned(p).targetId, 'north');
        assert.equal(assigned(p).madeAt, tick <= 5 ? 1 : 6);
        if (tick === 2 || tick === 4) arrive(w, p);
        if (tick === 6) assert(w.queries >= 1);
    }
});
test('pressure returning after redirection cannot bounce the scout back to the harmful flag', () => {
    const w = world(); let p;
    for (let tick = 1; tick <= 4; tick++) {
        w.tick = tick; pressure(w, tick === 2 || tick === 4); p = step(w, p?.state);
        assert.equal(assigned(p).targetId, tick === 1 ? 'north' : 'near');
        if (tick > 1) assert.equal(assigned(p).madeAt, 2);
        arrive(w, p);
    }
    assert.equal(w.flags.find(f => f.id === 'near').my, true);
});
test('retained-target validation and work stay bounded, including sole and stale references', () => {
    const w = world(), actor = w.actor('scout1'), north = w.flags.find(f => f.id === 'north');
    pressure(w, true);
    const choose = (flags, retained) => selectEarlyFlag(actor, flags, w.flags, w.myCreeps, w.enemies, 2, {retainedTarget: retained});
    const sole = choose([north], north); assert.equal(sole.target, north); assert.equal(sole.work.pressurePairs, 0);
    const order = [...w.flags.filter(f => f !== north), north], r = choose(order, north);
    assert.equal(r.target.id, 'near'); assert.equal(r.pressureRejectedFlag, 'north');
    assert.equal(r.work.retainedChecks, 14); assert.equal(r.work.pressurePairs, 196); assert.equal(r.work.healingPairs, 196);
    assert.equal(r.work.pressureComparisons, 14); assert(r.work.baselineComparisons <= 6);
    assert.equal(choose([], north).target, undefined);
    pressure(w, false);
    const near = w.flags.find(f => f.id === 'near');
    assert.equal(choose(w.flags, {...near}).target.id, 'north'); // Not an eligible identity.
    assert.equal(choose(w.flags, near).target.id, 'near'); // Valid cache is not value-repriced.
});
test('incomparable pressure alternatives cannot cause cached-target oscillation', () => {
    const w = world(); pressure(w, true);
    w.flags.find(f => f.id === 'south').my = true;
    const centre = w.flags.find(f => f.id === 'centre'), near = w.flags.find(f => f.id === 'near');
    [centre.x, near.x] = [near.x, centre.x]; [centre.y, near.y] = [near.y, centre.y];
    const enemy = w.enemies.filter(c => c.body.some(p => p.type === 'ranged_attack'))[3];
    Object.assign(enemy, {x: 69, y: 10}); w.distinct(); // Threatens scout2, beyond any healer.
    const north = w.flags.find(f => f.id === 'north'), candidates = [north, centre];
    // North worsens healer shortfalls; centre worsens the unhealable scout's
    // damage. Neither dominates, so fresh safety observations must not cycle.
    for (const retainedTarget of candidates) {
        const r = selectEarlyFlag(w.actor('scout1'), candidates, w.flags, w.myCreeps, w.enemies, 2, {retainedTarget});
        assert.equal(r.target, retainedTarget); assert.equal(r.pressureRejectedFlag, null);
    }
});
test('replacement still respects eligible/blocked flags and keeps the other scout distinct', () => {
    const w = world(); let p = step(w); arrive(w, p); pressure(w, true); w.tick = 2;
    const previous = {...p.state, blocked: [{actorId: 'scout1', targetId: 'near', until: p.state.lastTick + 3}]};
    p = step(w, previous);
    assert.notEqual(assigned(p)?.targetId, 'near');
    assert(!p.diagnostic.targets.some(([actor, flag]) => w.creeps[actor].id === 'scout1' && w.flags[flag].id === 'near'));
});
