// Generated controls for the public 32-neighbour/zero-pair stall signature.
// No replay geometry, map, private state, enemy AI or outcome engine is imported.
import test from 'node:test';
import assert from 'node:assert/strict';
import {adoptionFlow} from '../fixtures/opening-adoption-flow-world.js';
import {openingWorld} from '../fixtures/opening-secondary-generated-world.js';
import {flagRaidLimits} from '../../src/strategy/flag-raid.js';
import {flagContestLimits} from '../../src/strategy/flag-raid-contest.js';

const ids = ['medic', 'bow1', 'bow2', 'guardR2'];
const cell = p => `${p.x},${p.y}`;
const range = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
const parts = (c, k) => c.body.filter(p => p.type === k && p.hits > 0).length;
function setup(w, kind, mirror) {
    w.myCreeps.forEach((c, i) => Object.assign(c, {x: 10 + i % 4, y: 80 + Math.floor(i / 4)}));
    const positions = kind === 'pressure' ? [[41, 40], [41, 39], [41, 41], [41, 42]] :
        kind.startsWith('support') ? [[40, 40], [43, 39], [43, 40], [43, 41]] : [[40, 40], [41, 39], [41, 40], [41, 41]];
    ids.forEach((id, i) => Object.assign(w.actor(id), {x: positions[i][0], y: positions[i][1]}));
    w.enemies.forEach((c, i) => Object.assign(c, {x: 90 + i % 4, y: 90 + Math.floor(i / 4)}));
    for (const f of w.flags) f.my = true;
    w.objective = w.flags.find(f => f.id === 'centre'); Object.assign(w.objective, {x: 70, y: 40, my: undefined});
    if (kind === 'pressure') Object.assign(w.enemies.find(c => parts(c, 'ranged_attack')), {x: 53, y: 40});
    if (kind.startsWith('occupancy')) {
        ['blade', 'guardM0', 'guardM1', 'guardM2', 'scout1'].forEach((id, i) => {
            if (kind === 'occupancy-open' && i === 2) return;
            Object.assign(w.actor(id), {x: 42, y: 38 + i});
        });
    }
    const originalCells = new Set(ids.map(id => cell(w.actor(id))));
    const tile = p => kind === 'boxed' ? originalCells.has(cell(p)) ? 0 : 1 :
        kind === 'wall' && p.x === 42 && p.y >= 38 && p.y <= 42 ? 1 :
        kind.startsWith('support') && range(p, {x: 40, y: 40}) === 1 &&
            !(kind === 'support-open' && p.x === 41 && p.y === 40) ? 1 : 0;
    w.transform = p => mirror ? {x: 99 - p.x, y: 99 - p.y} : {...p};
    if (mirror) for (const p of [...w.spacing.creeps, ...w.flags]) Object.assign(p, w.transform(p));
    w.spacing.terrainAt = p => tile(w.transform(p)); w.distinct();
}
async function flow(t, kind, mirror) {
    const w = await adoptionFlow(t, {opening: false, probe: false, adoption: false,
        configurationOverrides: {flagRaidExperiment: true}, configure: w => setup(w, kind, mirror)});
    w.nativeQueries = [];
    w.searchPath = () => {w.nativeQueries.push(w.tick); return {path: [], incomplete: true, ops: 0};};
    return w;
}
const steps = w => w.calls.filter(c => c.method === 'move');
const groupSteps = w => steps(w).filter(c => ids.includes(c.id));
function supported(w, proposed) {
    const group = ids.map(id => w.actor(id));
    for (let mask = 0; mask < 16; mask++) {
        const positions = group.map((c, i) => mask & (1 << i) ? proposed.get(c.id) ?? c : c);
        if (positions.slice(1).some(c => range(c, positions[0]) > 3)) return false;
    }
    return true;
}
function check(w) {
    const d = w.game.flagRaid; assert.equal(d.phase, 'active'); assert.equal(d.ownedMask, 16383);
    assert.equal(d.work.queries, w.nativeQueries.filter(tick => tick === w.tick).length);
    for (const [k, n] of Object.entries(d.work)) if (k in flagRaidLimits) assert(n <= flagRaidLimits[k], k);
    for (const [k, n] of Object.entries(d.contest.work)) assert(n <= flagContestLimits[k], k);
    assert(!w.calls.some(c => c.method === 'moveTo'));
    assert.equal(new Set(steps(w).map(c => c.id)).size, steps(w).length);
    assert.equal(new Set(steps(w).map(cell)).size, steps(w).length);
    for (const c of steps(w)) {assert.equal(range(c, w.actor(c.id)), 1); assert(!w.spacing.creeps.some(a => cell(a) === cell(c)));}
    if (d.contest.members?.length) {
        assert.deepEqual(new Set(d.contest.members.map(i => w.spacing.creeps[i].id)), new Set(ids));
        assert(supported(w, new Map(groupSteps(w).map(c => [c.id, c]))));
    }
}
// Independent one-step feasibility oracle: it does NOT impose goal progress.
// It proves a currently empty, plain, buffered and independently supported step,
// not a complete route or the behavior of an Arena collision resolver.
function legalSteps(w) {
    const result = [], foes = w.enemies.filter(c => parts(c, 'attack') || parts(c, 'ranged_attack'));
    for (const id of ids) {
        const c = w.actor(id);
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (dx || dy) {
            const q = {x: c.x + dx, y: c.y + dy};
            if (q.x < 0 || q.x > 99 || q.y < 0 || q.y > 99 || w.spacing.terrainAt(q) !== 0 || w.spacing.creeps.some(a => cell(a) === cell(q))) continue;
            if (foes.some(e => range(q, e) - (parts(e, 'ranged_attack') ? 3 : 1) - (parts(e, 'move') ? 1 : 0) < 8)) continue;
            if (supported(w, new Map([[id, q]]))) result.push({id, ...q});
        }
    }
    return result;
}
function heldBeforeSupport(w) {
    check(w); assert.equal(w.game.flagRaid.contest.phase, 'travel');
    assert.equal(w.game.flagRaid.contest.work.neighbours, 32);
    assert.equal(w.game.flagRaid.contest.work.supportPairs, 0);
    assert.equal(groupSteps(w).length, 0);
    const holds = w.logs.filter(d => d.type === 'action-decision' && d.channel === 'movement' && ids.includes(d.actorId));
    assert.equal(holds.length, 4); assert(holds.every(d => d.reason === 'flag-raid-route-hold' && d.actions.length === 0));
}

for (const mirror of [false, true]) {
    test(`plain control progresses with independent support mirror=${mirror}`, async t => {
        const w = await flow(t, 'plain', mirror);
        for (let tick = 1; tick <= 6; tick++) {
            w.step(tick); check(w); assert(groupSteps(w).length); assert.equal(w.game.flagRaid.contest.deadline, 49);
            w.observe(groupSteps(w));
        }
    });
    test(`terrain obstruction reproduces zero-pair holds, release and cooldown mirror=${mirror}`, async t => {
        const w = await flow(t, 'wall', mirror);
        for (let tick = 1; tick <= 3; tick++) {w.step(tick); heldBeforeSupport(w); assert.equal(w.game.flagRaid.contest.deadline, 49);}
        assert(legalSteps(w).some(c => c.id === 'bow1'), 'sideways supported escape exists despite no selected step');
        w.step(4); check(w); assert.equal(w.game.flagRaid.contest.reason, 'stalled');
        for (let tick = 5; tick <= 8; tick++) {w.step(tick); check(w); assert.equal(w.game.flagRaid.contest.phase, 'cooldown');}
        w.step(9); heldBeforeSupport(w); assert.equal(w.game.flagRaid.contest.deadline, 57);
    });
    test(`current occupancy can produce the same signature without walls mirror=${mirror}`, async t => {
        const closed = await flow(t, 'occupancy', mirror); closed.step(1); heldBeforeSupport(closed);
        const open = await flow(t, 'occupancy-open', mirror); open.step(1); check(open); assert(groupSteps(open).length);
        assert(open.game.flagRaid.contest.work.supportPairs > 0);
    });
    test(`pressure boundary can produce the same signature on plain terrain mirror=${mirror}`, async t => {
        const w = await flow(t, 'pressure', mirror); w.step(1); heldBeforeSupport(w);
        const gun = w.actor('bow2'), foe = w.enemies.find(c => parts(c, 'ranged_attack'));
        assert.equal(range(gun, foe) - 4, 8);
        const next = w.transform({x: 42, y: 41}); assert.equal(w.spacing.terrainAt(next), 0);
        assert.equal(range(next, foe) - 4, 7, 'goalward step would violate the unchanged travel buffer');
    });
    test(`support rejection has positive pair work and an open healer exit restores progress mirror=${mirror}`, async t => {
        const closed = await flow(t, 'support', mirror); closed.step(1); check(closed);
        assert.equal(groupSteps(closed).length, 0); assert(closed.game.flagRaid.contest.work.supportPairs > 0);
        const open = await flow(t, 'support-open', mirror); open.step(1); check(open);
        assert.deepEqual(groupSteps(open).map(c => c.id), ['medic']); open.observe(groupSteps(open));
        open.step(2); check(open); assert(groupSteps(open).some(c => c.id !== 'medic'));
    });
    test(`withheld arrivals also stall but follow actual proposals mirror=${mirror}`, async t => {
        const w = await flow(t, 'plain', mirror);
        for (let tick = 1; tick <= 3; tick++) {w.step(tick); check(w); assert(groupSteps(w).length);}
        w.step(4); check(w); assert.equal(w.game.flagRaid.contest.reason, 'stalled');
    });
    test(`fully boxed group has no legal first step mirror=${mirror}`, async t => {
        const w = await flow(t, 'boxed', mirror); w.step(1); heldBeforeSupport(w); assert.equal(legalSteps(w).length, 0);
    });
    test(`independent detour witness preserves occupancy and all move-stay outcomes mirror=${mirror}`, () => {
        const w = openingWorld(); setup(w, 'wall', mirror);
        const initialDistance = range(w.actor('medic'), w.objective); let supplied = 0;
        const step = (id, dx, dy) => {
            const c = w.actor(id), q = {id, x: c.x + (mirror ? -dx : dx), y: c.y + (mirror ? -dy : dy)};
            assert(legalSteps(w).some(p => p.id === id && cell(p) === cell(q)), 'every supplied step is independently feasible');
            Object.assign(c, {x: q.x, y: q.y}); w.distinct(); supplied++;
        };
        // Go around the north end of the finite wall, one real vacancy at a time.
        // This is an existence witness, never substituted for runtime proposals.
        for (let n = 0; n < 4; n++) for (const id of ['bow1', 'bow2', 'guardR2', 'medic']) step(id, 0, -1);
        for (let n = 0; n < 3; n++) for (const id of ['bow1', 'bow2', 'guardR2', 'medic']) step(id, 1, 0);
        assert.equal(supplied, 28); assert(range(w.actor('medic'), w.objective) < initialDistance);
        for (const id of ids) assert(w.transform(w.actor(id)).x > 42);
    });
}
