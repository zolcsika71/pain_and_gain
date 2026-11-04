// Generated observations and indexed body reads, not native CPU or match results.
import test from 'node:test';
import assert from 'node:assert/strict';
import {presetFixture} from '../fixtures/secondary-generated-world.js';
import {planFlagContest} from '../../src/strategy/flag-raid-contest.js';
const moduleUrl = process.env.PAG_DETOUR_THREAT_MODULE ?? new URL('../../src/strategy/group-travel-detour.js', import.meta.url).href;
const {planGroupTravelDetour, groupDetourLimits} = await import(moduleUrl);
const ids = ['medic', 'bow1', 'bow2', 'guardR2'];
const cell = p => `${p.x},${p.y}`;
const range = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
function world(mask, offset, x = 82) {
    const o = presetFixture(); o.tick = 5;
    o.myCreeps.forEach((c, i) => Object.assign(c, {x: 10 + i % 4, y: 80 + Math.floor(i / 4)}));
    const group = ids.map(id => o.myCreeps.find(c => c.id === id));
    [[40,40], [41,39], [41,40], [41,41]].forEach(([x, y], i) => Object.assign(group[i], {x, y}));
    o.enemies.forEach(c => { c.hits = 0; c.body.forEach(p => { p.hits = 0; }); });
    const enemy = o.enemies[0]; Object.assign(enemy, {x, y: 40});
    enemy.body = Array.from({length: 50}, () => ({type: 'tough', hits: 100}));
    ['attack', 'ranged_attack', 'move'].forEach((type, i) => {
        enemy.body[(offset + 17 * i) % 50] = {type, hits: mask & (1 << i) ? offset % 2 ? 1 : 100 : 0};
    });
    enemy.hits = enemy.body.reduce((n, p) => n + p.hits, 0); enemy.hitsMax = 5000;
    o.creeps = [...o.myCreeps, ...o.enemies];
    o.flags.forEach(f => { f.my = true; }); const goal = o.flags.find(f => f.id === 'centre');
    Object.assign(goal, {x: 70, y: 40, my: undefined});
    const admission = planFlagContest(o, null, null, {read: () => 0, occupied: new Set(o.creeps.filter(c => c.hits > 0).map(cell))});
    assert.equal(admission.state?.flagId, goal.id); assert.deepEqual(admission.state.ids, ids);
    return {o, enemy, group, goal, admission};
}
function measured(w) {
    const counts = new Map(), restore = [];
    for (const c of w.o.enemies) {
        const body = c.body; counts.set(c.id, 0); restore.push(() => { c.body = body; });
        c.body = new Proxy(body, {get(target, key, receiver) {
            if (typeof key === 'string' && /^[0-9]+$/.test(key)) counts.set(c.id, counts.get(c.id) + 1);
            return Reflect.get(target, key, receiver);
        }});
    }
    try { return {result: planGroupTravelDetour(w.o, w.admission, {read: () => 0}), counts}; }
    finally { restore.forEach(f => f()); }
}
for (let mask = 0; mask < 8; mask++) for (const offset of [0, 7, 33, 49]) {
    test(`single threat scan preserves weapon/MOVE flags: mask=${mask}, offset=${offset}`, () => {
        for (const x of [82, 83]) {
            const w = world(mask, offset, x), input = JSON.stringify([w.o, w.admission], (_, v) => v instanceof Map ? [...v] : v);
            const {result: p, counts} = measured(w), ranged = Boolean(mask & 2), mobile = Boolean(mask & 4);
            const expectedReads = ranged && mobile ? Math.max((offset + 17) % 50, (offset + 34) % 50) + 1 : 50;
            assert.equal(counts.get(w.enemy.id), expectedReads);
            for (const c of w.o.enemies.filter(c => c !== w.enemy)) assert.equal(counts.get(c.id), 0);
            assert(p.work.cells > 0); assert.equal(p.work.threatChecks, mask & 3 ? p.work.cells : 0);
            for (const [key, value] of Object.entries(p.work)) assert(value <= groupDetourLimits[key], key);
            if (p.status === 'planned') for (const [id, next] of p.moves) if (next) {
                assert.equal(range(w.group.find(c => c.id === id), next), 1);
                if (mask & 3) assert(range(next, w.enemy) - (ranged ? 3 : 1) - (mobile ? 1 : 0) >= 8);
            }
            assert.equal(JSON.stringify([w.o, w.admission], (_, v) => v instanceof Map ? [...v] : v), input);
        }
    });
}
for (const unavailable of ['dead', 'missing']) test(`${unavailable} threats do not read body parts`, () => {
    const w = world(7, 0); if (unavailable === 'dead') w.enemy.hits = 0; else w.enemy.exists = false;
    const {counts} = measured(w); assert([...counts.values()].every(n => n === 0));
});
test('non-travel admissions return before preparing threats', () => {
    const w = world(7, 0); w.admission.state.mode = 'contest';
    const {result, counts} = measured(w); assert.equal(result.reason, 'not-quiet-travel');
    assert([...counts.values()].every(n => n === 0));
});
