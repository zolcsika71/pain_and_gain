// Actual tick-loop calls with generated observations and API transports. Profile
// flags are overridden in memory; this is not an activated/sealed Arena build.
import test from 'node:test';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {adoptionFlow} from '../fixtures/opening-adoption-flow-world.js';
import {localWorld, localIds, cell, range} from '../fixtures/local-flag-group-world.js';
import {validFlagContestState} from '../../src/strategy/flag-raid-contest.js';
import {planFlagRaid} from '../../src/strategy/flag-raid.js';
import {TestCostMatrix} from '../fixtures/arena-cost-matrix.js';
import * as configuration from '../../src/config.js';

const raidURL = new URL('../../src/strategy/flag-raid.js', import.meta.url).href;
registerHooks({resolve(s, c, next) {
    if (s === './strategy/flag-raid.js' && c.parentURL?.includes('/src/loop.js'))
        return {url: 'data:text/javascript,' + encodeURIComponent(`import {planFlagRaid as plan} from ${JSON.stringify(raidURL)};
export function planFlagRaid(...a){return globalThis.__adoption.raidPlan=plan(...a);}`), shortCircuit: true};
    return next(s, c);
}});

async function flow(t, {enabled = true, detour = true, occupiedGoal = false, overrides = {}} = {}) {
    const scene = localWorld();
    const w = await adoptionFlow(t, {opening: false, probe: false, adoption: false,
        configurationOverrides: {flagRaidExperiment: true, raidGroupTravelDetourExperiment: detour,
            raidLocalGroupExperiment: enabled, ...overrides},
        configure(w) {
            for (const c of w.spacing.creeps) {
                const p = scene.o.creeps.find(p => p.id === c.id); Object.assign(c, {x: p.x, y: p.y});
            }
            for (const f of w.flags) {
                const p = scene.o.flags.find(p => p.id === f.id); Object.assign(f, {x: p.x, y: p.y, my: p.my});
            }
            if (occupiedGoal) {
                const goal = w.flags.find(f => f.id === 'north'); goal.my = false;
                Object.assign(w.enemies.find(c => c.id === 'foe12'), {x: goal.x, y: goal.y});
            }
            w.spacing.terrainAt = scene.read; w.distinct();
        }});
    w.searchPath = () => ({path: [], incomplete: true, ops: 0});
    return w;
}

function check(w) {
    const moves = w.calls.filter(c => c.method === 'move');
    assert.equal(new Set(moves.map(c => c.id)).size, moves.length);
    assert.equal(new Set(moves.map(cell)).size, moves.length);
    assert(!w.calls.some(c => c.method === 'moveTo'));
    for (const p of moves) {
        assert.equal(range(p, w.actor(p.id)), 1); assert.equal(w.spacing.terrainAt(p), 0);
        assert(!w.spacing.creeps.some(c => cell(c) === cell(p)));
    }
    const s = w.raidPlan?.state.contest;
    if (s?.phase === 'active' && s.localMixed) {
        assert.deepEqual(s.ids, localIds);
        assert(validFlagContestState(s, w.tick, w.myCreeps.map(c => c.id), w.flags, true));
        const group = s.ids.map(id => w.actor(id));
        for (let mask = 0; mask < 16; mask++) {
            const next = group.map((c, i) => mask & (1 << i) ? moves.find(p => p.id === c.id) ?? c : c);
            assert(next.slice(1).every(c => range(c, next[0]) <= 3));
        }
        const decisions = w.logs.filter(r => r.type === 'action-decision' && r.channel === 'movement');
        for (const id of localIds) assert.equal(decisions.filter(r => r.actorId === id).length, 1);
    }
    return moves;
}

test('new option is off in the actual project configuration', () => {
    assert.equal(configuration.raidLocalGroupExperiment, false);
    assert.equal(configuration.flagRaidExperiment, false);
});

test('actual enabled loop acquires all four supported actors and observes arrival', async t => {
    const w = await flow(t); let defense = null, started = null;
    for (let tick = 1; tick <= 30; tick++) {
        w.step(tick); const moves = check(w), d = w.game.flagRaid.contest;
        if (tick === 1) assert.equal(d.localMixed, undefined);
        if (tick === 2) { assert.equal(d.localMixed, true); started = w.raidPlan.state.contest.started; }
        if (w.raidPlan.state.contest?.phase === 'active' && w.raidPlan.state.contest.localMixed) {
            assert.equal(w.raidPlan.state.contest.started, started);
            const ranged = 1 - 0.2 * w.flags.filter(f => f.my === true && f.effectType === 'eff_ranged_attack_modifier').length;
            const damage = 1 + 0.1 * w.flags.filter(f => f.my === false && f.effectType === 'eff_damage_taken_modifier').length;
            assert(Math.abs(d.strength[0] - 120 * ranged * damage) < 1e-9,
                'current flag modifiers apply to two ranged weapons, with zero melee stand-off credit');
        }
        if (w.raidPlan.state.contest?.defenseStarted != null) { defense = tick; break; }
        // Deliberately withhold the first ordinary frame, then supply only issued
        // steps; never move actors by a guessed route or treat OK as arrival.
        if (tick > 1) w.observe(moves);
        for (const f of w.flags) if (w.myCreeps.some(c => cell(c) === cell(f))) f.my = true;
    }
    assert(defense !== null && defense <= 30);
    t.diagnostic(JSON.stringify({generated: true, started, defense, newFeatureTicks: defense - started + 1}));
});

test('disabled loop leaves local fallback unavailable', async t => {
    const w = await flow(t, {enabled: false});
    for (const tick of [1, 2, 3]) {
        w.step(tick); check(w);
        assert.equal(w.game.flagRaid.contest.localMixed, undefined);
        assert.equal(w.game.flagRaid.contest.reason, 'no-supported-advantage');
    }
});

test('actual occupied-goal loop produces legal attacks without inventing capture', async t => {
    const w = await flow(t, {occupiedGoal: true, overrides: {raidRangedFocusExperiment: true}});
    const attackers = new Set(); let firstAttack = null;
    for (let tick = 1; tick <= 30; tick++) {
        w.step(tick); const moves = check(w);
        for (const call of w.calls.filter(c => ['attack', 'rangedAttack'].includes(c.method) && c.target === 'foe12')) {
            const actor = w.actor(call.id), target = w.enemies.find(c => c.id === call.target);
            assert(localIds.includes(call.id));
            assert(range(actor, target) <= (call.method === 'attack' ? 1 : 3));
            attackers.add(call.id); firstAttack ??= tick;
        }
        const goal = w.flags.find(f => f.id === 'north');
        assert.equal(goal.my, false);
        assert(!moves.some(c => cell(c) === cell(goal)));
        if (attackers.size === 3) break;
        if (tick > 1) w.observe(moves);
        for (const f of w.flags) if (w.myCreeps.some(c => cell(c) === cell(f))) f.my = true;
    }
    assert.deepEqual([...attackers].sort(), ['blade', 'bow1', 'bow2']);
    t.diagnostic(JSON.stringify({generated: true, firstAttack, attackers: [...attackers], resolvedDamage: 'not simulated'}));
});

for (const options of [{detour: false}, {overrides: {flagRaidExperiment: false}},
    {overrides: {raidLocalGroupExperiment: 'yes'}}, {overrides: {raidLocalGroupExperiment: undefined}}])
    test(`incompatible actual-loop profile fails before queries ${JSON.stringify(options)}`, async t => {
        const w = await flow(t, options); w.step(1);
        assert.equal(w.game.flagRaid.reason, 'incompatible-configuration');
        assert.equal(w.calls.filter(c => c.method === 'move').length, 0);
        assert.equal(w.game.flagRaid.work.queries, 0);
    });

test('actual raid rejects a marked episode when authority is removed', () => {
    const w = localWorld(), ctx = {compatible: true, groupTravelDetour: true, localGroup: true,
        terrainAt: w.read, CostMatrix: TestCostMatrix, search: () => ({path: [], incomplete: true, ops: 0})};
    w.o.tick = 1; let p = planFlagRaid(w.o, null, ctx);
    w.o.tick = 2; p = planFlagRaid(w.o, p.state, ctx);
    assert.equal(p.state.contest.localMixed, true);
    w.o.tick = 3;
    const stopped = planFlagRaid(w.o, p.state, {...ctx, localGroup: false});
    assert.equal(stopped.state.phase, 'finished'); assert.equal(stopped.diagnostic.reason, 'state-unavailable');
    assert.equal(stopped.moves.size, 14); assert([...stopped.moves.values()].every(q => q === null));
    assert.equal(stopped.diagnostic.work.queries, 0);
});

test('actual raid keeps closure-loss holds through the escape/contest merge', () => {
    const w = localWorld(); Object.assign(w.o.myCreeps.find(c => c.id === 'guardM0'), {x: 30, y: 36});
    const ctx = {compatible: true, groupTravelDetour: true, localGroup: true,
        terrainAt: w.read, CostMatrix: TestCostMatrix, search: () => ({path: [], incomplete: true, ops: 0})};
    w.o.tick = 1; let p = planFlagRaid(w.o, null, ctx);
    w.o.tick = 2; p = planFlagRaid(w.o, p.state, ctx);
    const outsider = w.o.myCreeps.find(c => c.id === 'guardM0');
    const proposal = p.state.proposed.find(c => c.id === outsider.id).next;
    assert(proposal); assert.equal(range(proposal, outsider), 1);
    assert(range(proposal, w.o.myCreeps.find(c => c.id === 'medic')) <= 3);
    // Supply only this actually issued one-cell step; other moves are withheld.
    Object.assign(outsider, proposal); w.o.tick = 3;
    const released = planFlagRaid(w.o, p.state, ctx);
    assert.equal(released.diagnostic.contest.reason, 'outside-support');
    for (const id of localIds) assert.equal(released.moves.get(id), null);
});
