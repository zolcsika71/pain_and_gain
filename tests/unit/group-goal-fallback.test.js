// Focused generated geometry, not a reconstruction of an old match or journey.
// These steps must discriminate policies even if upstream arrival timing changes.
import test from 'node:test';
import assert from 'node:assert/strict';
import {presetFixture} from '../fixtures/secondary-generated-world.js';
import {planFlagContest, validFlagContestState} from '../../src/strategy/flag-raid-contest.js';
import {planBeforeGoalProgressDetour, planPlateauProgressDetour,
    planGroupTravelDetour as planManhattanFallback,
    planStrictGoalDetour} from '../fixtures/group-goal-progress-candidate.js';
import {assignmentReason, cell, range} from '../fixtures/group-step-oracle.js';
import {groupDetourLimits} from '../../src/strategy/group-travel-detour.js';

const ids = ['medic', 'bow1', 'bow2', 'guardR2'];
function world(symmetry, blocked) {
    const o = presetFixture(); o.tick = 52;
    o.myCreeps.forEach((c, i) => Object.assign(c, {x: 5 + i % 4, y: 80 + Math.floor(i / 4)}));
    o.enemies.forEach((c, i) => Object.assign(c, {x: 90 + i % 4, y: 90 + Math.floor(i / 4)}));
    const group = ids.map(id => o.myCreeps.find(c => c.id === id));
    [[80,41], [80,38], [82,41], [79,42]].forEach(([x, y], i) => Object.assign(group[i], {x, y}));
    if (blocked) Object.assign(o.myCreeps.find(c => c.id === 'guardR0'), {x: 79, y: 41});
    o.flags.forEach(f => { f.my = true; });
    const goal = o.flags.find(f => f.id === 'north'); Object.assign(goal, {x: 90, y: 8, my: undefined});
    const project = p => {
        let {x, y} = p;
        if (symmetry & 1) [x, y] = [y, x];
        if (symmetry & 2) x = 99 - x;
        if (symmetry & 4) y = 99 - y;
        return {x, y};
    };
    o.creeps = [...o.myCreeps, ...o.enemies];
    for (const c of [...o.creeps, ...o.flags]) Object.assign(c, project(c));
    assert.equal(new Set(o.creeps.map(cell)).size, o.creeps.length);
    const state = {phase: 'active', mode: 'travel', flagId: goal.id, ids: ids.slice(), started: 35,
        defenseStarted: null, arrivalWait: null, stalls: 0, enemyHits: 0, owner: 'neutral'};
    assert(validFlagContestState(state, o.tick - 1, o.myCreeps.map(c => c.id), o.flags));
    const read = () => 0;
    const admission = planFlagContest(o, state, group.map(c => ({id: c.id, x: c.x, y: c.y + 1})),
        {read, occupied: new Set(o.creeps.map(cell))});
    assert.equal(admission.diagnostic.phase, 'travel');
    assert.equal(admission.diagnostic.deadline, 83);
    return {o, group, goal, read, admission, project};
}

function plan(w, policy, reserved = new Set()) {
    const before = JSON.stringify(w.admission, (_, v) => v instanceof Map ? [...v] : v);
    const p = policy(w.o, w.admission, {read: w.read, reserved});
    assert.equal(JSON.stringify(w.admission, (_, v) => v instanceof Map ? [...v] : v), before);
    assert.equal(p.status, 'planned');
    assert.equal(assignmentReason(w, w.group.map(c => p.moves.get(c.id) ?? c), reserved), null);
    for (const [k, n] of Object.entries(p.work)) assert(n <= groupDetourLimits[k], k);
    return p;
}

// Independent breadth layers over the declared plain window. Group cells are
// heuristic passable cells; nonmembers remain blocked. Actual steps still use
// assignmentReason's current occupancy and all16 independent support outcomes.
function goalField(w, window) {
    const {x0, x1, y0, y1} = window, members = new Set(ids);
    const occupied = new Set(w.o.creeps.filter(c => !members.has(c.id)).map(cell));
    const parts = (c, type) => c.body.filter(p => p.type === type && p.hits > 0).length;
    const threats = w.o.enemies.filter(c => parts(c, 'attack') || parts(c, 'ranged_attack'));
    const distances = new Map([[cell(w.goal), 0]]), queue = [w.goal];
    for (let i = 0; i < queue.length; i++) for (const dx of [-1, 0, 1]) for (const dy of [-1, 0, 1]) {
        if (!dx && !dy) continue;
        const p = {x: queue[i].x + dx, y: queue[i].y + dy}, key = cell(p);
        if (p.x < x0 || p.x > x1 || p.y < y0 || p.y > y1 || occupied.has(key) || distances.has(key) ||
            threats.some(c => range(p, c) - (parts(c, 'ranged_attack') ? 3 : 1) - (parts(c, 'move') ? 1 : 0) < 8)) continue;
        distances.set(key, distances.get(cell(queue[i])) + 1); queue.push(p);
    }
    return distances;
}

for (let symmetry = 0; symmetry < 8; symmetry++) {
    test(`goal-distance plateau clears an otherwise held rear gun, symmetry=${symmetry}`, () => {
        const w = world(symmetry, false), old = plan(w, planBeforeGoalProgressDetour);
        assert.equal(old.moves.get('guardR2'), null);
        for (const policy of [planPlateauProgressDetour, planManhattanFallback, planStrictGoalDetour]) {
            const p = plan(w, policy), next = p.moves.get('guardR2');
            assert.deepEqual(next, w.project({x: 79, y: 41}));
            const d = p.distances.find(d => d.id === 'guardR2'), field = goalField(w, p.window);
            assert.equal(d.current, 3); assert.equal(d.next, 3);
            assert.equal(field.get(cell(w.group[3])), 34); assert.equal(field.get(cell(next)), 33);
        }
    });

    test(`occupied direct step requires strict fallback without Manhattan progress, symmetry=${symmetry}`, () => {
        const w = world(symmetry, true);
        for (const policy of [planBeforeGoalProgressDetour, planPlateauProgressDetour, planManhattanFallback])
            assert.equal(plan(w, policy).moves.get('guardR2'), null);
        const p = plan(w, planStrictGoalDetour), next = p.moves.get('guardR2');
        assert.deepEqual(next, w.project({x: 78, y: 41}));
        const manhattan = p => Math.abs(p.x - w.goal.x) + Math.abs(p.y - w.goal.y);
        assert.equal(manhattan(next), manhattan(w.group[3]));
        const d = p.distances.find(d => d.id === 'guardR2'), field = goalField(w, p.window);
        assert.equal(d.current, 3); assert.equal(d.next, 4);
        assert.equal(field.get(cell(w.group[3])), 34); assert.equal(field.get(cell(next)), 33);
        assert.equal(range(next, w.group[3]), 1);
    });

    test(`reserved fallback cell cannot be treated as a vacancy, symmetry=${symmetry}`, () => {
        const w = world(symmetry, true), reserved = new Set([cell(w.project({x: 78, y: 41}))]);
        assert.equal(plan(w, planStrictGoalDetour, reserved).moves.get('guardR2'), null);
    });
}
