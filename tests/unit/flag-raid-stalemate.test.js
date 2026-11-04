// Generated observations, not replay geometry, private state or an engine model.
import test from 'node:test';
import assert from 'node:assert/strict';
import {planFlagRaid, flagRaidLimits} from '../../src/strategy/flag-raid.js';
import {flagContestLimits} from '../../src/strategy/flag-raid-contest.js';
import {openingWorld} from '../fixtures/opening-secondary-generated-world.js';
import {adoptionFlow} from '../fixtures/opening-adoption-flow-world.js';
import {TestCostMatrix} from '../fixtures/arena-cost-matrix.js';

const range = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
const cell = p => `${p.x},${p.y}`;
const parts = (c, type) => c.body.filter(p => p.type === type && p.hits > 0).length;
const income = w => [true, false].map(my => w.flags.filter(f => f.my === my).reduce((n, f) => n + f.scorePerTick, 0));
function configure(w, mirror = false) {
    const positions = {north: [50, 20], centre: [50, 50], south: [50, 80],
        east: [5, 5], west: [5, 10], near: [10, 5], far: [10, 10]};
    for (const f of w.flags) Object.assign(f, {x: positions[f.id][0], y: positions[f.id][1], my: f.scorePerTick === 3});
    w.myCreeps.forEach((c, i) => Object.assign(c, {x: 20 + i % 4, y: 20 + Math.floor(i / 4), fatigue: 0}));
    // Preserve preset bodies: four melee, five ranged, three healers, one scout.
    // Only one enemy scout is absent; no fictitious extra weapons or crippled allies.
    w.enemies = w.enemies.filter(c => c.id !== 'foe13');
    const byRole = type => w.enemies.filter(c => parts(c, type));
    const melee = byRole('attack'), guns = byRole('ranged_attack'), healers = byRole('heal');
    w.enemies.forEach((c, i) => Object.assign(c, {x: 85 + i % 4, y: 85 + Math.floor(i / 4)}));
    w.garrisons = ['north', 'centre', 'south'].map((id, i) => {
        const f = w.flags.find(f => f.id === id), group = [melee[i], guns[i], healers[i]];
        group.forEach((c, j) => Object.assign(c, {x: f.x + j, y: f.y}));
        return group;
    });
    w.spacing.creeps = w.creeps = [...w.myCreeps, ...w.enemies];
    w.spacing.terrainAt = () => 0;
    if (mirror) for (const c of [...w.creeps, ...w.flags]) Object.assign(c, {x: 99 - c.x, y: 99 - c.y});
    w.distinct();
    return w;
}
function plan(w, previous = null) {
    const before = JSON.stringify([w.creeps, w.flags, previous]);
    const p = planFlagRaid(w, previous, {compatible: true, CostMatrix: TestCostMatrix,
        terrainAt: w.spacing.terrainAt, search: () => { throw Error('No scout target should request a route'); }});
    assert.equal(JSON.stringify([w.creeps, w.flags, previous]), before);
    assert.equal(p.state.phase, 'active');
    for (const [k, v] of Object.entries(p.diagnostic.work)) if (k in flagRaidLimits) assert(v <= flagRaidLimits[k]);
    for (const [k, v] of Object.entries(p.diagnostic.contest.work)) assert(v <= flagContestLimits[k]);
    const destinations = [...p.moves.values()].filter(Boolean);
    assert.equal(new Set(destinations.map(cell)).size, destinations.length);
    for (const [id, q] of p.moves) if (q) {
        assert.equal(range(w.actor(id), q), 1);
        assert(!w.creeps.some(c => cell(c) === cell(q)));
    }
    return p;
}
function begin(w) { const p = plan(w); w.tick++; return plan(w, p.state); }
function weakenNorth(w) {
    const [melee, gun] = w.garrisons[0];
    for (const p of melee.body.filter(p => p.type === 'attack')) { p.hits = 0; melee.hits -= 100; }
    const disabled = gun.body.find(p => p.type === 'ranged_attack'); disabled.hits = 0; gun.hits -= 100;
    return () => { disabled.hits = 100; gun.hits += 100; };
}
function assertSupport(w, p) {
    const [h, ...guns] = p.state.contest.ids.map(id => w.actor(id));
    for (const g of guns) for (const gp of [g, p.moves.get(g.id) ?? g])
        for (const hp of [h, p.moves.get(h.id) ?? h]) assert(range(gp, hp) <= 3);
}

for (const mirror of [false, true]) test(`stalemate full-roster production loop holds for fifty observations mirror=${mirror}`, async t => {
    const w = await adoptionFlow(t, {opening: false, probe: false, adoption: false,
        configurationOverrides: {flagRaidExperiment: true, raidRangedFocusExperiment: true, raidHealingRedistributionExperiment: true},
        configure: w => configure(w, mirror)});
    w.searchPath = () => { throw Error('Unexpected native route query'); };
    const initial = w.spacing.creeps.map(c => [c.id, c.x, c.y, c.hits, c.fatigue]);
    // Start at1 for real admission, then consecutive observations; no fabricated
    // tick1678 private state or replay claim. Ticks2–51 are the measured window.
    for (let tick = 1; tick <= 51; tick++) {
        w.step(tick);
        assert.equal(w.game.flagRaid.phase, 'active');
        assert.deepEqual(income(w), [12, 13]);
        assert.equal(w.calls.length, 0);
        assert.equal(w.game.flagRaid.ownedMask, 16383);
        assert.equal(w.game.flagRaid.work.queries, 0);
        if (tick > 1) {
            assert.equal(w.game.flagRaid.contest.reason, 'no-supported-advantage');
            assert.equal(w.game.flagRaid.contest.work.assessments, 9);
            const decisions = w.logs.filter(r => r.type === 'action-decision');
            assert.equal(decisions.length, 42);
            assert.equal(decisions.filter(r => r.channel === 'movement').length, 14);
        }
    }
    assert.deepEqual(w.spacing.creeps.map(c => [c.id, c.x, c.y, c.hits, c.fatigue]), initial);
    assert.equal(w.myCreeps.length, 14); assert.equal(w.enemies.length, 13);
    assert(w.myCreeps.every(c => c.hits === c.hitsMax && c.fatigue === 0));
});

test('stalemate independent enumeration rules out a missed legal three-gun recruitment', t => {
    const w = configure(openingWorld()), guns = w.myCreeps.filter(c => parts(c, 'ranged_attack'));
    const healers = w.myCreeps.filter(c => parts(c, 'heal'));
    let combinations = 0, maximum = 0, minimumRequired = Infinity;
    // Test-only enumeration: all3 healers ×10 triples ×3 targets. No runtime
    // selection is substituted and no new live enumeration is proposed.
    for (const h of healers) for (let a = 0; a < guns.length; a++) for (let b = a + 1; b < guns.length; b++)
        for (let c = b + 1; c < guns.length; c++) for (const f of w.flags.filter(f => f.scorePerTick >= 4)) {
            const group = [h, guns[a], guns[b], guns[c]];
            assert(group.every(c => c.hits === c.hitsMax && range(c, h) <= 3));
            const opposition = w.enemies.filter(e => range(e, f) <= 12 || group.some(c => range(c, e) <= 6));
            const outgoing = group.slice(1).reduce((n, c) => n + parts(c, 'ranged_attack') * 10 * 0.6 * 1.1, 0);
            const required = 1.25 * opposition.reduce((n, c) => n + parts(c, 'attack') * 30 + parts(c, 'ranged_attack') * 10 + parts(c, 'heal') * 12 * 0.5, 0);
            assert(outgoing < required); maximum = Math.max(maximum, outgoing); minimumRequired = Math.min(minimumRequired, required); combinations++;
        }
    assert.equal(combinations, 90); assert(Math.abs(maximum - 118.8) < 1e-9); assert.equal(minimumRequired, 420);
    const p = begin(w); assert.equal(p.state.contest, null);
    assert.equal(p.diagnostic.contest.work.assessments, 9); assert.equal(p.diagnostic.contest.work.neighbours, 0);
    t.diagnostic(JSON.stringify({combinations, maximumOutgoing: maximum, strictThreshold: minimumRequired,
        recruitmentOrRankingAloneCannotFixThisFixture: true, actualMatchCauseProven: false}));
});

for (const mirror of [false, true]) test(`stalemate fresh weakened target admits supported progress then restored strength releases mirror=${mirror}`, () => {
    const w = configure(openingWorld(), mirror); let p = begin(w);
    assert.equal(p.state.contest, null);
    const restore = weakenNorth(w); w.tick++; p = plan(w, p.state);
    assert.equal(p.state.contest.flagId, 'north'); assert([...p.moves.values()].some(Boolean)); assertSupport(w, p);
    assert(Math.abs(p.diagnostic.contest.strength[0] - 118.8) < 1e-9);
    assert.deepEqual(p.diagnostic.contest.strength.slice(1), [50, 36]);
    // Restoration is an adversarial supplied observation, not body regeneration.
    restore(); w.tick++; p = plan(w, p.state);
    assert.equal(p.diagnostic.contest.reason, 'unfavourable-strength');
    assert.equal(p.state.contest.until, w.tick + 5);
    for (let n = 1; n <= 4; n++) { w.tick++; p = plan(w, p.state); assert.equal(p.diagnostic.contest.phase, 'cooldown'); }
    w.tick++; p = plan(w, p.state); assert.equal(p.state.contest, null);
    assert.equal(p.diagnostic.contest.reason, 'no-supported-advantage');
});

for (const displacement of ['none', 'one', 'all']) test(`stalemate admitted progress preserves support and clocks under ${displacement} supplied arrivals`, () => {
    const w = configure(openingWorld()); let p = begin(w); weakenNorth(w); w.tick++; p = plan(w, p.state);
    const started = p.state.contest.started, hp = w.creeps.map(c => [c.id, c.hits]); assertSupport(w, p);
    const moves = [...p.moves].filter(([, q]) => q);
    for (const [id, q] of displacement === 'none' ? [] : displacement === 'one' ? moves.slice(0, 1) : moves) Object.assign(w.actor(id), q);
    w.tick++; p = plan(w, p.state); assertSupport(w, p);
    assert.equal(p.state.contest.started, started); assert.deepEqual(income(w), [12, 13]);
    assert.deepEqual(w.creeps.map(c => [c.id, c.hits]), hp);
    // Hold all subsequent proposals: the original three-stall release must win.
    for (let n = 0; n < 3 && p.state.contest.phase === 'active'; n++) { w.tick++; p = plan(w, p.state); }
    assert.equal(p.diagnostic.contest.reason, 'stalled'); assert.equal(p.state.contest.until, w.tick + 5);
});
