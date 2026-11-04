// Exhaustive generated geometry, not a runtime planner or a live-map replay.
import test from 'node:test';
import assert from 'node:assert/strict';
import {blockedWorld, enumerateSteps, assignmentReason, geometricProgress,
    suppliedWorld, cell, range} from '../fixtures/group-step-oracle.js';
import {planBeforePreparationContest as planFlagContest} from '../fixtures/group-before-preparation.js';
import {supportedGroupStep} from '../../src/strategy/group-travel-detour.js';
import {planWindowFitContest, planStalledWindowFitContest} from '../fixtures/group-window-fit-candidate.js';
import {safety} from '../fixtures/group-arrival-world.js';

const hold = w => w.group.map(({x,y}) => ({x,y}));
const witness = w => {
    const next = hold(w); next[3] = w.transform({x:50,y:32}); return next;
};
const plan = (w, policy = planFlagContest) => policy(w.o, w.state, w.frame,
    {read:w.read, occupied:new Set(w.o.creeps.map(cell)), groupTravelDetour:true});
const score = (points, goal) => points.reduce((n, p) => n + range(p, goal), 0);
const moves = (w, next) => new Map(w.group.map((c,i) => [c.id, cell(c) === cell(next[i]) ? null : next[i]]));

for (let symmetry = 0; symmetry < 8; symmetry++) {
    test(`all 6561 assignments separate physical safety from forward progress, symmetry=${symmetry}`, () => {
        const w = blockedWorld(symmetry), r = enumerateSteps(w);
        assert.equal(r.assignments, 6561); assert.equal(r.accepted.length, 45);
        assert.equal(Object.values(r.rejected).reduce((a,b) => a+b, 0), 6516);
        const moving = r.accepted.filter(n => n.some((p,i) => cell(p) !== cell(w.group[i])));
        assert.equal(moving.length, 44);
        for (const next of moving) {
            assert(!next.some((p,i) => geometricProgress(w.group[i], p, w.goal, i === 0)));
            // Separate cross-check: the runtime pair predicate agrees with the
            // oracle's direct enumeration of all sixteen independent outcomes.
            const selected = moves(w, next);
            for (const c of w.group) assert(supportedGroupStep(c, selected.get(c.id) ?? c, w.group, selected, {supportPairs:0}));
            safety(w.o, w.group, selected, w.read);
        }
        for (const policy of [planFlagContest, planWindowFitContest, planStalledWindowFitContest]) {
            const p = plan(w, policy);
            assert.equal(p.diagnostic.phase, 'travel');
            assert([...p.moves.values()].every(p => p === null));
            assert.equal(p.diagnostic.deadline, 83);
        }
    });
    test(`a certified preparatory step unlocks progress but does not complete travel, symmetry=${symmetry}`, () => {
        const w = blockedWorld(symmetry), first = witness(w), initial = score(w.group, w.goal);
        assert.equal(assignmentReason(w, first), null);
        assert(!geometricProgress(w.group[3], first[3], w.goal));
        const admitted = plan(w);
        let current = suppliedWorld(w, first);
        current.o.tick = 42; current.state = admitted.state;
        current.frame = w.group.map(({id,x,y}) => ({id,x,y}));
        const second = plan(current), after = current.group.map(c => second.moves.get(c.id) ?? c);
        assert.equal(assignmentReason(current, after), null);
        assert.equal(initial, 158); assert.equal(score(after, w.goal), 156);
        assert.equal(second.state.started, 35); assert.equal(second.diagnostic.deadline, 83);
        let release = null;
        for (; current.o.tick <= 83; current.o.tick++) {
            const p = plan(current);
            safety(current.o, current.group, p.moves, current.read, p.diagnostic);
            if (p.diagnostic.phase === 'withdraw') {
                release = {tick:current.o.tick, reason:p.diagnostic.reason};
                assert.equal(p.moves.size, 0); assert.equal(p.state.until, current.o.tick + 5); break;
            }
            assert.equal(p.state.started, 35); assert.equal(p.diagnostic.deadline, 83);
            assert.equal(p.diagnostic.budget, 'travel');
            current.frame = current.group.map(({id,x,y}) => ({id,x,y})); current.state = p.state;
            for (const c of current.group) if (p.moves.get(c.id)) Object.assign(c, p.moves.get(c.id));
        }
        assert.deepEqual(release, {tick:52, reason:'stalled'});
        assert.equal(Math.max(...current.group.map(c => range(c, current.goal))), 39);
        assert.notEqual(current.goal.my, true);
    });
}

test('plain control contains safe forward assignments and production selects one', () => {
    const w = blockedWorld(0, false), r = enumerateSteps(w);
    assert(r.accepted.some(next => next.every((p,i) => geometricProgress(w.group[i], p, w.goal, i === 0))));
    const p = plan(w), next = w.group.map(c => p.moves.get(c.id) ?? c);
    assert.equal(assignmentReason(w, next), null);
    assert(next.some((p,i) => geometricProgress(w.group[i], p, w.goal, i === 0)));
});
test('unobserved preparatory displacement retains the original stall release', () => {
    const w = blockedWorld(); let p = plan(w);
    for (let tick = 42; tick <= 44; tick++) {
        w.o.tick = tick; w.state = p.state; w.frame = w.group.map(({id,x,y}) => ({id,x,y}));
        p = plan(w);
    }
    assert.equal(p.diagnostic.reason, 'stalled'); assert.equal(p.state.until, 49); assert.equal(p.moves.size, 0);
});
test('current occupancy cannot be replaced by a planned vacancy', () => {
    const w = blockedWorld(), next = witness(w);
    next[0] = {x:50,y:31}; assert.equal(assignmentReason(w, next), 'occupied');
});
test('two arrivals may not share an otherwise safe destination', () => {
    const w = blockedWorld(), next = witness(w);
    next[2] = {x:50,y:32}; assert.equal(assignmentReason(w, next), 'collision');
});
test('simultaneous final support does not prove independent outcomes', () => {
    const w = blockedWorld(0, false);
    const next = [{x:50,y:30},{x:53,y:33},{x:52,y:32},{x:51,y:31}];
    assert(next.slice(1).every(p => range(p, next[0]) <= 3));
    assert.equal(assignmentReason(w, next), 'support');
});
test('preparatory witness respects fatigue and functioning MOVE capability', () => {
    const w = blockedWorld(), next = witness(w);
    w.group[3].fatigue = 1; assert.equal(assignmentReason(w, next), 'capability');
    w.group[3].fatigue = 0;
    w.group[3].body.filter(p => p.type === 'move').forEach(p => {p.hits = 0;});
    assert.equal(assignmentReason(w, next), 'capability');
});
test('foreign reservation, fresh terrain and foreign occupancy reject the witness', () => {
    const w = blockedWorld(), next = witness(w), key = cell(next[3]);
    assert.equal(assignmentReason(w, next, new Set([key])), 'reserved');
    const original = w.read; w.read = p => cell(p) === key ? 1 : original(p);
    assert.equal(assignmentReason(w, next), 'terrain'); w.read = original;
    Object.assign(w.o.myCreeps.find(c => c.id === 'scout1'), next[3]);
    assert.equal(assignmentReason(w, next), 'occupied');
});
test('quiet pressure margin is eight and counts enemy movement reach', () => {
    const w = blockedWorld(), next = witness(w);
    const enemy = w.o.enemies.find(c => c.body.some(p => p.type === 'ranged_attack'));
    Object.assign(enemy, {x:62,y:32}); assert.equal(assignmentReason(w, next), null);
    enemy.x = 61; assert.equal(assignmentReason(w, next), 'pressure');
    enemy.body.filter(p => p.type === 'move').forEach(p => {p.hits = 0;});
    assert.equal(assignmentReason(w, next), null);
});
test('nonadjacent and out-of-arena destinations are not enumeration witnesses', () => {
    const w = blockedWorld(), next = hold(w);
    next[3] = {x:50,y:33}; assert.equal(assignmentReason(w, next), 'step');
    next[3] = {x:-1,y:31}; assert.equal(assignmentReason(w, next), 'step');
});
