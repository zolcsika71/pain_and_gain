// Invented observations and supplied arrivals; not a replay or capture engine.
// Configuration/API transport only: the production raid policy is not replaced.
import test from 'node:test';
import assert from 'node:assert/strict';
import {adoptionFlow} from '../fixtures/opening-adoption-flow-world.js';
import {flagRaidLimits} from '../../src/strategy/flag-raid.js';
import {flagContestLimits} from '../../src/strategy/flag-raid-contest.js';

const range = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
const cell = p => `${p.x},${p.y}`;
const flag = (w, id) => w.flags.find(f => f.id === id);
const foe = (w, id = 'foe12') => w.enemies.find(c => c.id === id);
function arrange(w, mirror) {
    w.myCreeps.forEach((c, i) => Object.assign(c, {x: 75 + i % 4, y: 15 + Math.floor(i / 4)}));
    Object.assign(w.actor('scout1'), {x: 10, y: 10}); Object.assign(w.actor('scout2'), {x: 60, y: 10});
    w.enemies.forEach((c, i) => Object.assign(c, {x: 80 + i % 4, y: 80 + Math.floor(i / 4)}));
    Object.assign(foe(w), {x: 11, y: 10});
    const positions = {near: [10, 10], east: [10, 14], far: [60, 14], west: [10, 50],
        north: [80, 70], centre: [85, 70], south: [90, 70]};
    for (const f of w.flags) Object.assign(f, {x: positions[f.id][0], y: positions[f.id][1], my: ['near', 'west'].includes(f.id)});
    if (mirror) for (const p of [...w.spacing.creeps, ...w.flags]) Object.assign(p, {x: 99 - p.x, y: 99 - p.y});
    w.mirror = mirror; w.spacing.terrainAt = () => 0; w.distinct();
}
async function flow(t, {mirror = false, early = false, change = () => {}} = {}) {
    const w = await adoptionFlow(t, {opening: false, probe: false, adoption: false,
        configurationOverrides: {flagRaidExperiment: true, raidEarlyFlagPriorityExperiment: early},
        configure: w => {arrange(w, mirror); change(w); w.distinct();}});
    w.routeCalls = [];
    w.searchPath = (from, goal, options) => {
        w.routeCalls.push({tick: w.tick, id: from.id}); assert.equal(options.maxOps, 1000);
        const path = []; let p = {x: from.x, y: from.y};
        while (range(p, goal.pos) > goal.range) {
            p = {x: p.x + Math.sign(goal.pos.x - p.x), y: p.y + Math.sign(goal.pos.y - p.y)};
            if (options.costMatrix.get(p.x, p.y) === 255) return {path: [], incomplete: true, ops: path.length};
            path.push(p); assert(path.length <= 20);
        }
        return {path, incomplete: false, ops: path.length};
    };
    return w;
}
const steps = w => w.calls.filter(c => c.method === 'move');
const scoutStep = w => steps(w).find(c => c.id === 'scout1');
function check(w) {
    const d = w.game.flagRaid; assert.equal(d.phase, 'active'); assert.equal(d.ownedMask, 16383);
    for (const [k, n] of Object.entries(d.work)) if (k in flagRaidLimits) assert(n <= flagRaidLimits[k], k);
    for (const [k, n] of Object.entries(d.contest.work)) assert(n <= flagContestLimits[k], k);
    assert.equal(d.work.queries, w.routeCalls.filter(c => c.tick === w.tick).length);
    assert(!w.calls.some(c => c.method === 'moveTo'));
    assert.equal(new Set(steps(w).map(c => c.id)).size, steps(w).length);
    assert.equal(new Set(steps(w).map(cell)).size, steps(w).length);
    for (const c of steps(w)) {assert.equal(range(c, w.actor(c.id)), 1); assert(!w.spacing.creeps.some(a => cell(a) === cell(c)));}
}
function held(w) {
    check(w); assert.equal(scoutStep(w), undefined, 'occupied owned flag must not be abandoned to an adjacent mobile unarmed enemy');
    assert(!w.game.flagRaid.targets.some(([i]) => w.spacing.creeps[i].id === 'scout1'));
    const decision = w.logs.find(r => r.type === 'action-decision' && r.actorId === 'scout1' && r.reason === 'flag-raid-route-hold');
    assert(decision); assert.deepEqual(decision.actions, []);
}

for (const mirror of [false, true]) for (const early of [false, true])
test(`retain occupied territory and resume after challenger leaves mirror=${mirror} early=${early}`, async t => {
    const w = await flow(t, {mirror, early});
    for (let tick = 1; tick <= 6; tick++) {w.step(tick); held(w);}
    assert.equal(flag(w, 'near').my, true); assert.equal(w.routeCalls.filter(c => c.id === 'scout1').length, 0);
    // The enemy cannot be supplied onto our still-occupied cell. This is an
    // occupancy assertion, not an engine claim about enemy intent or scoring.
    assert.equal(cell(w.actor('scout1')), cell(flag(w, 'near')));
    foe(w).x += mirror ? -1 : 1; w.step(7); check(w); assert(scoutStep(w));
    assert.equal(w.routeCalls.filter(c => c.id === 'scout1').length, 1);
    w.observe([scoutStep(w)]); w.step(8); check(w); assert(scoutStep(w));
    assert.equal(w.routeCalls.filter(c => c.id === 'scout1').length, 1, 'released capture route is reused');
});

for (const kind of ['distant', 'fatigued', 'no-move', 'dead']) test(`no retention for ${kind} challenger`, async t => {
    const w = await flow(t, {change: w => {
        const e = foe(w);
        if (kind === 'distant') e.x++;
        if (kind === 'fatigued') e.fatigue = 1;
        if (kind === 'no-move') e.body.forEach(p => p.hits = 0);
        if (kind === 'dead') {e.hits = 0; w.enemies = w.enemies.filter(c => c !== e);}
    }});
    w.step(1); check(w); assert(scoutStep(w));
});
for (const margin of [2, 7, 8]) test(`armed pressure margin ${margin} preserves escape and wider retention buffer`, async t => {
    const w = await flow(t, {change: w => Object.assign(foe(w, 'foe1'), {x: 14 + margin, y: 10})});
    w.step(1); check(w);
    if (margin === 8) held(w);
    else {assert(scoutStep(w)); assert.equal(!!(w.game.flagRaid.evadingMask & (1 << w.spacing.creeps.indexOf(w.actor('scout1')))), margin === 2);}
});
test('new armed pressure releases an existing hold immediately', async t => {
    const w = await flow(t); w.step(1); held(w);
    Object.assign(foe(w, 'foe1'), {x: 16, y: 10}); w.step(2); check(w); assert(scoutStep(w));
});
for (const my of [false, undefined]) test(`unowned current flag still uses capture observation my=${my}`, async t => {
    const w = await flow(t, {change: w => {flag(w, 'near').my = my;}});
    w.step(1); check(w);
    assert(w.game.flagRaid.targets.some(([i, f]) => w.spacing.creeps[i].id === 'scout1' && w.flags[f].id === 'near'));
    flag(w, 'near').my = true; w.step(2); held(w);
});
test('both scouts can retain different flags without queries or destination reservations', async t => {
    const w = await flow(t, {change: w => {
        Object.assign(flag(w, 'far'), {x: 60, y: 10, my: true}); Object.assign(foe(w, 'foe13'), {x: 61, y: 10});
    }});
    w.step(1); held(w); assert(!steps(w).some(c => c.id === 'scout2')); assert.equal(w.game.flagRaid.work.queries, 0);
});
test('an adjacent mobile healer also poses a capture threat without weapons', async t => {
    const w = await flow(t, {change: w => {Object.assign(foe(w), {x: 90, y: 90}); Object.assign(foe(w, 'foe0'), {x: 11, y: 10});}});
    w.step(1); held(w);
});
