// Invented plain/blocked terrain and supplied movement, not a replay or HP engine.
import test from 'node:test';
import assert from 'node:assert/strict';
import {baseline, cornerTie, earlierEdge} from '../fixtures/scout-edge-candidates.js';
import {presetFixture} from '../fixtures/secondary-generated-world.js';
import {TestCostMatrix} from '../fixtures/arena-cost-matrix.js';
import {adoptionFlow} from '../fixtures/opening-adoption-flow-world.js';
import {flagRaidLimits} from '../../src/strategy/flag-raid.js';

const policies = {baseline, cornerTie, earlierEdge};
const range = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
const key = p => `${p.x},${p.y}`;
const point = p => ({x: p.x, y: p.y});
function transform(p, orientation) {
    if (orientation & 1) p.x = 99 - p.x;
    if (orientation & 2) p.y = 99 - p.y;
    if (orientation & 4) [p.x, p.y] = [p.y, p.x];
}
function arrange(w, buffered = false, orientation = 0) {
    w.tick = 1;
    w.flags.forEach(f => {f.my = true;});
    w.myCreeps.forEach(c => {c.fatigue = 1;});
    const scout = w.myCreeps.find(c => c.id === 'scout1');
    Object.assign(scout, buffered ? {x: 5, y: 10, fatigue: 0} : {x: 2, y: 2, fatigue: 0});
    const enemy = w.enemies.find(c => c.body.some(p => p.type === 'ranged_attack'));
    Object.assign(enemy, buffered ? {x: 16, y: 10} : {x: 8, y: 5});
    w.enemies = [enemy];
    w.creeps = [...w.myCreeps, ...w.enemies];
    for (const p of [...w.creeps, ...w.flags]) transform(p, orientation);
    return w;
}
function check(policy, w, previous = null, terrain = () => 0) {
    const input = JSON.stringify([w, previous]);
    const result = policy(w, previous, {compatible: true, CostMatrix: TestCostMatrix,
        terrainAt: terrain, search: () => {assert.fail('owned-flag control must not search');}});
    assert.equal(JSON.stringify([w, previous]), input);
    assert.equal(result.state.phase, 'active');
    assert.equal(result.diagnostic.work.queries, 0);
    for (const [name, limit] of Object.entries(flagRaidLimits))
        if (name in result.diagnostic.work) assert(result.diagnostic.work[name] <= limit, name);
    const targets = [...result.moves.values()].filter(Boolean);
    assert.equal(new Set(targets.map(key)).size, targets.length);
    for (const [id, next] of result.moves) if (next) {
        const actor = w.myCreeps.find(c => c.id === id);
        assert.equal(range(actor, next), 1);
        assert(next.x >= 0 && next.y >= 0 && next.x < 100 && next.y < 100);
        assert.equal(terrain(next), 0);
        assert(!w.creeps.some(c => key(c) === key(next)));
        assert(range(next, w.enemies[0]) >= range(actor, w.enemies[0]), 'non-worsening reach');
        assert.equal(actor.fatigue, 0);
    }
    return result;
}
function pursue(policy, buffered, orientation, displace = true) {
    const w = arrange(presetFixture(), buffered, orientation), rows = [];
    const scout = w.myCreeps.find(c => c.id === 'scout1'), enemy = w.enemies[0];
    let previous = null;
    // A declared pursuer moves one king step toward the PREVIOUS scout cell.
    // Stop at first range3 exposure; do not invent shots, HP or survival.
    for (let tick = 1; tick <= 20; tick++) {
        const distance = range(scout, enemy);
        if (distance <= 3) return {firstExposure: tick, rows};
        const result = check(policy, w, previous), target = point(scout);
        rows.push({tick, position: point(scout), range: distance, next: result.moves.get(scout.id)});
        if (displace) for (const [id, next] of result.moves) if (next)
            Object.assign(w.myCreeps.find(c => c.id === id), next);
        enemy.x += Math.sign(target.x - enemy.x);
        enemy.y += Math.sign(target.y - enemy.y);
        previous = result.state; w.tick++;
    }
    return {firstExposure: null, rows};
}

for (let orientation = 0; orientation < 8; orientation++) for (const buffered of [false, true])
test(`pursuit comparison preserves admission and bounds, orientation=${orientation}, buffered=${buffered}`, t => {
    const outcomes = Object.fromEntries(Object.entries(policies).map(([name, policy]) =>
        [name, pursue(policy, buffered, orientation)]));
    assert(outcomes.baseline.rows.length);
    for (const result of Object.values(outcomes)) assert(result.rows.length);
    t.diagnostic(JSON.stringify(Object.fromEntries(Object.entries(outcomes).map(([k, v]) => [k, v.firstExposure]))));
});

test('removing the visible corner reversal alone does not delay exposure', () => {
    const old = pursue(baseline, false, 0), alternative = pursue(cornerTie, false, 0);
    assert.equal(old.firstExposure, 6); assert.equal(alternative.firstExposure, 6);
    assert.deepEqual(old.rows[2].position, old.rows[4].position);
    assert.equal(new Set(alternative.rows.map(r => key(r.position))).size, alternative.rows.length);
});
test('earlier turning also fails to delay exposure in the declared closing pursuit', () => {
    const old = pursue(baseline, true, 0), alternative = pursue(earlierEdge, true, 0);
    assert.equal(old.firstExposure, 14); assert.equal(alternative.firstExposure, 14);
    assert.equal(old.rows[0].next, null); assert(alternative.rows[0].next);
});
for (const [name, policy] of Object.entries(policies)) {
    test(`${name}: non-displacement remains valid and does not establish escape`, () => {
        assert.equal(pursue(policy, false, 0, false).firstExposure, 4);
    });
    test(`${name}: walls, swamps and occupancy cannot become escape destinations`, () => {
        for (const tile of [1, 2]) {
            const w = arrange(presetFixture());
            assert.equal(check(policy, w, null, () => tile).moves.get('scout1'), null);
        }
        const w = arrange(presetFixture());
        Object.assign(w.myCreeps.find(c => c.id === 'scout2'), check(policy, w).moves.get('scout1'));
        check(policy, w);
    });
    test(`${name}: fatigue and destroyed MOVE retain owned holds`, () => {
        for (const kind of ['fatigue', 'no-move']) {
            const w = arrange(presetFixture()), scout = w.myCreeps.find(c => c.id === 'scout1');
            if (kind === 'fatigue') scout.fatigue = 1;
            else scout.body.forEach(p => {p.hits = 0;});
            assert.equal(check(policy, w).moves.get(scout.id), null);
        }
    });
}
test('real loop reproduces the current border choice without substituting the policy', async t => {
    const w = await adoptionFlow(t, {opening: false, probe: false, adoption: false,
        configurationOverrides: {flagRaidExperiment: true}, configure: w => arrange(w)});
    w.searchPath = () => {assert.fail('unexpected native query');};
    w.step(1);
    const moves = w.calls.filter(c => c.method === 'move');
    assert.equal(moves.length, 1);
    assert.deepEqual({id: moves[0].id, ...point(moves[0])}, {id: 'scout1', x: 1, y: 1});
    assert.equal(w.game.flagRaid.phase, 'active');
    assert(w.game.flagRaid.evadingMask);
    assert(w.logs.some(d => d.type === 'action-decision' && d.actorId === 'scout1' && d.reason === 'flag-raid-route-step'));
});
