// Generated real-loop transport: only Arena APIs/configuration are supplied for
// this policy. Neither flag-raid nor early-flag-priority is intercepted/replaced.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as config from '../../src/config.js';
import {buildId} from '../../src/debug/build-id.js';
import {planFlagRaid, flagRaidLimits} from '../../src/strategy/flag-raid.js';
import {flagContestLimits} from '../../src/strategy/flag-raid-contest.js';
import {adoptionFlow} from '../fixtures/opening-adoption-flow-world.js';
import {validActionDecision, summarizeDiagnosticCoverage} from '../../tools/replay-logs.js';

const cell = p => `${p.x},${p.y}`;
const range = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
function arrange(w, mirror) {
    w.myCreeps.forEach((c, i) => Object.assign(c, {x: 80 + i % 4, y: 15 + Math.floor(i / 4), fatigue: 0}));
    Object.assign(w.actor('scout1'), {x: 10, y: 10}); Object.assign(w.actor('scout2'), {x: 65, y: 10});
    for (const [i, id] of ['medic', 'guardH1', 'guardH2'].entries()) {
        const c = w.actor(id); Object.assign(c, {x: 30 + 15 * i, y: 35, hits: c.hitsMax - 60}); c.body[0].hits = 40;
    }
    const positions = {near: [13, 10], north: [10, 15], east: [68, 10], west: [80, 70], centre: [70, 60], far: [70, 80], south: [80, 80]};
    for (const f of w.flags) Object.assign(f, {x: positions[f.id][0], y: positions[f.id][1], my: undefined});
    w.enemies.forEach((c, i) => Object.assign(c, {x: 80 + i % 4, y: 80 + Math.floor(i / 4)}));
    w.shooters = w.enemies.filter(c => c.body.some(p => p.type === 'ranged_attack')).slice(0, 3);
    w.shooters.forEach((c, i) => Object.assign(c, {x: 35 + 15 * i, y: 35}));
    if (mirror) for (const c of [...w.spacing.creeps, ...w.flags]) Object.assign(c, {x: 99 - c.x, y: 99 - c.y});
    w.mirror = mirror; w.distinct(); w.spacing.terrainAt = () => 0;
}
async function flow(t, overrides = {}, mirror = false) {
    const w = await adoptionFlow(t, {opening: false, probe: false, adoption: false,
        configurationOverrides: {flagRaidExperiment: true, raidEarlyFlagPriorityExperiment: true, ...overrides},
        configure: w => arrange(w, mirror)});
    w.routeCalls = []; w.incomplete = false;
    w.searchPath = (from, goal, options) => {
        w.routeCalls.push({tick: w.tick, id: from.id, goal: {...goal.pos}}); assert.equal(options.maxOps, 1000);
        if (w.incomplete) return {path: [], incomplete: true, ops: 0};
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
function selected(w, id = 'scout1') {
    return w.game.flagRaid.targets.map(([actor, flag]) => [w.spacing.creeps[actor].id, w.flags[flag].id]).find(([actor]) => actor === id)?.[1];
}
function check(w) {
    const d = w.game.flagRaid; assert.equal(d.phase, 'active'); assert.equal(d.ownedMask, 16383);
    assert.equal(w.game.buildId, buildId);
    for (const [key, n] of Object.entries(d.work)) if (key in flagRaidLimits) assert(n <= flagRaidLimits[key]);
    for (const [key, n] of Object.entries(d.contest?.work ?? {})) assert(n <= flagContestLimits[key]);
    assert.equal(d.work.queries, w.routeCalls.filter(r => r.tick === w.tick).length);
    const moves = w.calls.filter(c => c.method === 'move');
    assert(!w.calls.some(c => c.method === 'moveTo'));
    assert.equal(new Set(moves.map(c => c.id)).size, moves.length); assert.equal(new Set(moves.map(cell)).size, moves.length);
    for (const c of moves) { assert.equal(range(c, w.actor(c.id)), 1); assert(!w.spacing.creeps.some(a => cell(a) === cell(c))); }
    const decisions = w.logs.filter(r => r.type === 'action-decision'); assert.equal(decisions.length, 42); assert(decisions.every(validActionDecision));
    const coverage = summarizeDiagnosticCoverage(w.logs.filter(r => r.type === 'game-state').map(JSON.stringify),
        w.logs.filter(r => r.recordId).map(entry => ({entry, key: entry.recordId})));
    assert.deepEqual(coverage.completeTicks, [w.tick]); assert.deepEqual(coverage.gaps, []); assert.deepEqual(coverage.correlationIssues, []);
}
function pressure(w, active) {
    w.shooters.forEach((e, i) => { const x = 30 + 15 * i + (active ? 4 : 5), next = w.mirror ? 99 - x : x;
        assert(Math.abs(next - e.x) <= 1); e.x = next; }); w.distinct();
}
function arrive(w) {
    w.observe(w.calls.filter(c => c.method === 'move' && c.id.startsWith('scout')));
    for (const f of w.flags) if (w.myCreeps.some(c => cell(c) === cell(f))) f.my = true;
}
const tactical = w => w.calls.filter(c => !['move', 'moveTo'].includes(c.method));

test('production switches remain off with only existing escort enabled', () => {
    for (const [key, value] of Object.entries(config).filter(([k]) => k.endsWith('Experiment'))) assert.equal(value, key === 'oneHealerEscortExperiment');
});
for (const extras of [false, true]) test(`real configuration changes ranking and preserves tactical execution coexistence=${extras}`, async t => {
    const options = {raidRangedFocusExperiment: extras, raidHealingRedistributionExperiment: extras};
    const baseline = await flow(t, {...options, raidEarlyFlagPriorityExperiment: false}); baseline.step(1); check(baseline);
    const active = await flow(t, options); active.step(1); check(active);
    assert.equal(selected(baseline), 'near'); assert.equal(selected(active), 'north');
    assert.equal(selected(active, 'scout2'), 'east'); assert.equal(active.routeCalls.length, baseline.routeCalls.length);
    assert.deepEqual(tactical(active), tactical(baseline));
});
for (const mirror of [false, true]) for (const at of [2, 5]) test(`real loop revalidates cached route and retains safe redirect mirror=${mirror} tick=${at}`, async t => {
    const w = await flow(t, {}, mirror);
    for (let tick = 1; tick <= at; tick++) {
        pressure(w, tick === at); w.step(tick); check(w); assert.equal(selected(w), tick < at ? 'north' : 'near'); arrive(w);
    }
    assert(w.flags.find(f => f.id === 'north').my !== true);
    pressure(w, false);
    for (let tick = at + 1; tick <= at + 5; tick++) {
        w.step(tick); check(w); assert.equal(selected(w), 'near'); arrive(w);
        if (w.flags.find(f => f.id === 'near').my === true) break;
    }
    assert.equal(w.flags.find(f => f.id === 'near').my, true);
    assert.equal(w.routeCalls.filter(r => r.id === 'scout1').length, 2);
});
test('quiet partial arrivals refresh at six without adding a query pass', async t => {
    const w = await flow(t);
    for (let tick = 1; tick <= 6; tick++) {
        w.step(tick); check(w); assert.equal(selected(w), 'north');
        if (tick === 2 || tick === 4) arrive(w);
    }
    assert.deepEqual(w.routeCalls.filter(r => r.id === 'scout1').map(r => r.tick), [1, 6]);
});
test('redirected non-arrival releases after three stalls; incomplete replacement holds', async t => {
    for (const incomplete of [false, true]) {
        const w = await flow(t); w.step(1); check(w); arrive(w); pressure(w, true); w.incomplete = incomplete;
        for (let tick = 2; tick <= (incomplete ? 2 : 5); tick++) { w.step(tick); check(w); }
        assert(!w.calls.some(c => c.id === 'scout1' && c.method === 'move'));
        assert.deepEqual(w.routeCalls.filter(r => r.id === 'scout1').map(r => r.tick), [1, 2]);
    }
});
test('default-off raid leaves ordinary loop available; duplicate tick and rewind retain lifecycle', async t => {
    const off = await flow(t, {flagRaidExperiment: false, raidEarlyFlagPriorityExperiment: false}); off.step(1);
    assert(!off.game.flagRaid); assert.equal(off.routeCalls.length, 0);
    const w = await flow(t); w.step(1); const calls = w.routeCalls.length; w.step(1);
    assert.equal(w.routeCalls.length, calls); assert(!w.calls.some(c => ['move', 'moveTo'].includes(c.method)));
    w.step(2); w.step(1); assert.equal(selected(w), 'north'); assert(w.routeCalls.length > calls);
});
const competitors = Object.keys(config).filter(k => k.endsWith('Experiment') &&
    !['flagRaidExperiment', 'raidEarlyFlagPriorityExperiment', 'raidRangedFocusExperiment', 'raidHealingRedistributionExperiment', 'raidGroupTravelDetourExperiment', 'oneHealerEscortExperiment'].includes(k));
const invalid = [
    ...[undefined, null, 1, 'true'].map(value => ({raidEarlyFlagPriorityExperiment: value})),
    {flagRaidExperiment: false}, {flagRaidExperiment: undefined}, {raidRangedFocusExperiment: null}, {raidHealingRedistributionExperiment: undefined},
    ...competitors.map(name => ({[name]: true})),
];
for (const options of invalid) test(`invalid configuration rejects before native route work ${String(Object.keys(options)[0])}=${String(Object.values(options)[0])}`, async t => {
    const w = await flow(t, options); w.step(1);
    assert.equal(w.game.flagRaid.reason, 'incompatible-configuration'); assert.equal(w.routeCalls.length, 0);
    assert(!w.calls.some(c => ['move', 'moveTo'].includes(c.method)));
});
test('direct planner omission preserves baseline and explicit unknown context rejects before routes', async t => {
    const w = await flow(t), observation = {tick: 1, myCreeps: w.myCreeps, enemies: w.enemies, creeps: w.spacing.creeps, flags: w.flags};
    let queries = 0; const context = {compatible: true, CostMatrix: w.Matrix, terrainAt: () => 0,
        search() { queries++; return {path: [], incomplete: true, ops: 0}; }};
    assert.deepEqual(planFlagRaid(observation, null, context), planFlagRaid(observation, null, {...context, earlyFlagPriority: false}));
    for (const earlyFlagPriority of [undefined, null, 1, 'true']) {
        queries = 0; assert.equal(planFlagRaid(observation, null, {...context, earlyFlagPriority}).state.reason, 'incompatible-configuration');
        assert.equal(queries, 0);
    }
});
