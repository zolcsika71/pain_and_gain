// Declared observations, route reports and ownership. No replay or HP resolver.
import test from 'node:test';
import assert from 'node:assert/strict';
import {planFlagRaid, flagRaidLimits} from '../../src/strategy/flag-raid.js';
import {captureReturnWitness, withEscapeAdmission} from '../fixtures/scout-escape-admission.js';
import {presetFixture} from '../fixtures/secondary-generated-world.js';
import {TestCostMatrix} from '../fixtures/arena-cost-matrix.js';

const key = p => `${p.x},${p.y}`;
const range = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
function transform(p, orientation) {
    if (orientation & 1) p.x = 99 - p.x;
    if (orientation & 2) p.y = 99 - p.y;
    if (orientation & 4) [p.x, p.y] = [p.y, p.x];
}
function world(orientation = 0, enemy = true) {
    const w = presetFixture(); w.tick = 1;
    w.myCreeps.forEach(c => {c.fatigue = 1;});
    const scout = w.myCreeps.find(c => c.id === 'scout1'); Object.assign(scout, {x: 8, y: 10, fatigue: 0});
    w.flags.forEach(f => {f.my = true;});
    const flag = w.flags.find(f => f.id === 'near'); Object.assign(flag, {x: 2, y: 10, my: undefined});
    const e = w.enemies.find(c => c.body.some(p => p.type === 'ranged_attack'));
    Object.assign(e, {x: 22, y: 10}); w.enemies = enemy ? [e] : [];
    w.creeps = [...w.myCreeps, ...w.enemies];
    for (const p of [...w.creeps, ...w.flags]) transform(p, orientation);
    return {w, scout, flag};
}
function route(origin, goal, {costMatrix}) {
    const path = []; let p = origin;
    while (range(p, goal.pos) > goal.range) {
        p = {x: p.x + Math.sign(goal.pos.x - p.x), y: p.y + Math.sign(goal.pos.y - p.y)};
        if (costMatrix.get(p.x, p.y) === 255) return {path: [], incomplete: true, ops: path.length};
        path.push(p); assert(path.length <= 20);
    }
    return {path, incomplete: false, ops: path.length};
}
function episode(policy, heading, orientation) {
    const {w, scout, flag} = world(orientation, heading !== 'absent');
    let previous = null, firstCapture = null, firstExposure = null, income = 0, witnessCalls = 0;
    const decisions = [];
    for (let tick = 1; tick <= 30; tick++) {
        if (w.enemies.some(e => range(scout, e) <= 3)) {firstExposure = tick; break;}
        if (flag.my === true) {income += flag.scorePerTick; firstCapture ??= tick;}
        const cache = new Map(), before = JSON.stringify([w, previous]);
        const p = policy(w, previous, {compatible: true, terrainAt: () => 0, CostMatrix: TestCostMatrix, search: route,
            escapeAdmission: (c, f) => {
                const id = `${c.id}:${f.id}`;
                if (!cache.has(id)) {
                    const witness = captureReturnWitness(c, f, w, () => 0); witnessCalls++;
                    assert(witness.work.cells <= 400 && witness.work.edges <= 3200 && witness.work.threatChecks <= 294);
                    cache.set(id, witness.status === 'witness');
                }
                return cache.get(id);
            }});
        assert.equal(JSON.stringify([w, previous]), before); assert.equal(p.state.phase, 'active');
        assert(p.diagnostic.work.queries <= 2);
        for (const [name, cap] of Object.entries(flagRaidLimits)) if (name in p.diagnostic.work) assert(p.diagnostic.work[name] <= cap);
        const moves = [...p.moves.values()].filter(Boolean); assert.equal(new Set(moves.map(key)).size, moves.length);
        for (const [id, next] of p.moves) if (next) {
            assert(!w.creeps.some(c => key(c) === key(next)));
            assert.equal(range(w.myCreeps.find(c => c.id === id), next), 1);
        }
        decisions.push({tick, x: scout.x, y: scout.y, next: p.moves.get(scout.id), target: p.diagnostic.targets});
        const oldScout = {x: scout.x, y: scout.y};
        for (const [id, next] of p.moves) if (next) Object.assign(w.myCreeps.find(c => c.id === id), next);
        for (const e of w.enemies) if (heading !== 'stationary') {
            const sign = heading === 'approaching' ? 1 : -1;
            e.x = Math.max(0, Math.min(99, e.x + sign * Math.sign(oldScout.x - e.x)));
            e.y = Math.max(0, Math.min(99, e.y + sign * Math.sign(oldScout.y - e.y)));
        }
        if (key(scout) === key(flag)) flag.my = true; // supplied ownership, not engine capture
        previous = p.state; w.tick++;
    }
    return {firstCapture, firstExposure, suppliedIncomeBeforeExposure: income, witnessCalls, decisions};
}

for (let orientation = 0; orientation < 8; orientation++)
    for (const heading of ['approaching', 'stationary', 'receding', 'absent'])
test(`capture/return admission comparison orientation=${orientation}, enemy=${heading}`, t => {
    const baseline = episode(planFlagRaid, heading, orientation), candidate = episode(withEscapeAdmission, heading, orientation);
    assert.equal(baseline.firstCapture, 7);
    assert.equal(candidate.firstExposure, baseline.firstExposure, 'declining this flag did not delay exposure');
    assert.equal(baseline.firstExposure, heading === 'approaching' ? 20 : null);
    assert.equal(baseline.suppliedIncomeBeforeExposure, heading === 'approaching' ? 39 : 72);
    assert.equal(candidate.suppliedIncomeBeforeExposure, {approaching: 0, stationary: 0, receding: 60, absent: 72}[heading]);
    assert.equal(candidate.firstCapture, {approaching: null, stationary: null, receding: 11, absent: 7}[heading]);
    if (heading === 'absent') assert.deepEqual(candidate.decisions, baseline.decisions);
    t.diagnostic(JSON.stringify({orientation, heading, baseline: {...baseline, decisions: undefined}, candidate: {...candidate, decisions: undefined}}));
});

test('a quiet cul-de-sac still has a valid return witness; exit count is not a certificate', () => {
    const {w, scout, flag} = world(0, false);
    const terrain = p => p.y === 10 && p.x >= 2 && p.x <= 8 ? 0 : 1;
    const result = captureReturnWitness(scout, flag, w, terrain);
    assert.equal(result.status, 'witness'); assert.equal(result.path.length, 13);
    assert.deepEqual(result.path.at(-1), {x: 8, y: 10});
});
test('unknown terrain, walls, swamps, occupancy and bounded window do not fabricate a witness', () => {
    const {w, scout, flag} = world(0, false);
    for (const tile of [1, 2]) assert.equal(captureReturnWitness(scout, flag, w,
        p => key(p) === key(scout) ? 0 : tile).status, 'unreachable');
    assert.equal(captureReturnWitness(scout, flag, w,
        p => key(p) === key(scout) ? 0 : undefined).status, 'terrain-unavailable');
    Object.assign(w.myCreeps.find(c => c.id === 'scout2'), {x: flag.x, y: flag.y});
    assert.equal(captureReturnWitness(scout, flag, w, () => 0).status, 'unreachable');
    assert.equal(captureReturnWitness(scout, {x: 90, y: 90}, w, () => 0).status, 'outside-window');
    assert.equal(captureReturnWitness(scout, scout, w, () => undefined).status, 'terrain-unavailable');
});
test('maximum future threat comparisons remain bounded independently of runtime work', () => {
    const {w, scout} = world(0, false);
    w.enemies = presetFixture().enemies;
    for (const e of w.enemies) e.body = [{type: 'move', hits: 100}, {type: 'ranged_attack', hits: 100}];
    w.creeps = [...w.myCreeps, ...w.enemies];
    const witness = captureReturnWitness(scout, {x: 18, y: 10}, w, () => 0);
    assert.equal(witness.status, 'witness'); assert.equal(witness.path.length, 21);
    assert.equal(witness.work.threatChecks, 294);
    assert(witness.work.cells <= 400 && witness.work.edges <= 3200);
});
