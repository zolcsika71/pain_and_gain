// Actual runtime/configuration coverage; no proposal-policy substitution.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {validActionDecision,summarizeDiagnosticCoverage} from '../../tools/replay-logs.js';
import {world, ids, cell, range, parts, transforms, groupMoves} from '../fixtures/group-staged-world.js';
import {checkRaidMovement} from '../fixtures/group-objective-generated-world.js';
import {planStagedApproach} from '../fixtures/group-staged-approach-candidate.js';
import {groupDetourLimits} from '../../src/strategy/group-travel-detour.js';
import {planBeforeStaging} from '../fixtures/group-before-staging.js';
function safe(w) {
    const moves = checkRaidMovement(w);
    const decisions = w.logs.filter(d => d.type === 'action-decision');
    assert(decisions.every(validActionDecision));
    const coverage=summarizeDiagnosticCoverage(w.logs.filter(r=>r.type==='game-state').map(JSON.stringify),
        w.logs.filter(r=>r.recordId).map(entry=>({entry,key:entry.recordId})));
    assert.deepEqual(coverage.completeTicks,[w.tick]); assert.deepEqual(coverage.gaps,[]);
    assert.deepEqual(coverage.correlationIssues,[]);
    const armed = w.enemies.filter(c => parts(c, 'attack') || parts(c, 'ranged_attack'));
    if (w.raidPlan.state.contest?.mode === 'stage') for (const p of groupMoves(w))
        for (const e of armed) assert(range(p, e) - (parts(e, 'ranged_attack') ? 3 : 1) -
            (parts(e, 'move') ? 1 : 0) >= 8, 'unchanged independent threat margin');
    assert(w.game.flagRaid.work.fieldCells + (w.game.flagRaid.contest?.detour?.work.nodes ?? 0) <= 13200);
    assert(w.game.flagRaid.work.fieldEdges + (w.game.flagRaid.contest?.detour?.work.edges ?? 0) <= 105600);
    return moves;
}
for (const [i, transform] of transforms.entries()) test(`bounded staged approach supplies useful progress symmetry=${i}`, async t => {
    const w = await world(t, transform, {guarded: true});

    const goal = w.flags.find(f => f.id === 'north'), initial = range(w.actor('medic'), goal);
    let moved = 0, best = initial;
    const trace = [], frames = [];
    for (let tick = 2; tick <= 50; tick++) {
        w.step(tick); safe(w);
        if (i === 0 && process.env.STAGING_FRAME_OUTPUT) frames.push({snapshot:w.game,records:w.logs});
        if (tick === 2) assert.equal(w.game.flagRaid.contest.detour.reason, 'bounded-staging-field');
        const moves = groupMoves(w); moved += moves.length;
        best = Math.min(best, range(w.actor('medic'), goal));
        trace.push([tick, w.game.flagRaid.contest?.phase, w.game.flagRaid.contest?.reason,
            range(w.actor('medic'), goal), moves.length, ids.map(id=>cell(w.actor(id))), w.game.flagRaid.contest?.detour?.waypoint]);
        w.observe(w.calls.filter(c => c.method === 'move'));
    }
    if(i===0 && process.env.STAGING_FRAME_OUTPUT) fs.writeFileSync(process.env.STAGING_FRAME_OUTPUT,JSON.stringify(frames)+'\n');
    t.diagnostic(JSON.stringify({initial, best, moved, trace}));
    assert(w.policyCalls > 1);
    assert(best <= initial - 24, 'must produce useful observed approach, not merely proposal churn');
    assert(moved > 0);
    assert.equal(w.game.flagRaid.contest.reason, 'deadline');
    assert.equal(w.raidPlan.state.contest.until, 55);
    assert.equal(w.raidPlan.state.contest.phase, 'cooldown');
});
for (let mask = 0; mask < 16; mask++) test(`independent observed staging arrivals mask=${mask}`, async t => {
    const w = await world(t, transforms[0], {guarded: true});
    for (let tick = 2; tick <= 8; tick++) {
        w.step(tick); const moves = safe(w);
        w.observe(tick === 7 ? moves.filter(c => !ids.includes(c.id) || mask & (1 << ids.indexOf(c.id))) : moves);
    }
    assert(w.policyCalls > 1);
    assert.equal(w.raidPlan.state.contest.started, 2);
    assert.equal(w.game.flagRaid.contest.deadline, 50);
});
test('staging proposals without arrivals retain three-stall release and cooldown', async t => {
    const w = await world(t, transforms[0], {guarded: true});
    for (let tick = 2; tick <= 4; tick++) {w.step(tick); safe(w); assert(groupMoves(w).length > 0);}
    w.step(5); safe(w);
    assert.equal(w.game.flagRaid.contest.reason, 'stalled');
    assert.equal(w.raidPlan.state.contest.until, 10);
    for (let tick = 6; tick < 10; tick++) {w.step(tick); safe(w);}
    assert.equal(w.game.flagRaid.contest.detour, undefined, 'no field work during release/cooldown');
});
test('fresh blocked terrain closes staged route without weakening fallback', async t => {
    const w = await world(t, transforms[0], {guarded: true});
    w.step(2); w.observe(safe(w));
    const occupied = new Set(w.spacing.creeps.map(cell));
    w.spacing.terrainAt = p => occupied.has(cell(p)) ? 0 : 1;
    for (let tick = 3; tick <= 6; tick++) {w.step(tick); safe(w); assert.equal(groupMoves(w).length, 0);}
    assert.equal(w.game.flagRaid.contest.reason, 'stalled');
    assert.equal(w.raidPlan.state.contest.until, 11);
});
test('new observed pressure releases before staging field preparation', async t => {
    const w = await world(t, transforms[0], {guarded: true});
    w.step(2); w.observe(safe(w));
    Object.assign(w.enemies.find(c => c.id === 'foe1'), {x: 30, y: 75}); w.distinct();
    w.step(3); safe(w);
    assert.equal(w.game.flagRaid.contest.reason, 'travel-pressure');
    assert.equal(w.game.flagRaid.contest.detour, undefined);
});
test('disabled detour retains original stationary staging', async t => {
    const w = await world(t, transforms[0], {guarded: true, detour: false});
    for (let tick = 2; tick <= 5; tick++) {w.step(tick); safe(w); assert.equal(groupMoves(w).length, 0);}
    assert.equal(w.game.flagRaid.contest.reason, 'stalled'); assert.equal(w.game.flagRaid.contest.detour, undefined);
});
for (const [i, transform] of transforms.entries()) test(`quiet travel and assembly remain identical symmetry=${i}`, async t => {
    const w = await world(t, transform, {guarded: true});
    const o = {myCreeps: w.myCreeps, enemies: w.enemies, flags: w.flags};
    for (const phase of ['travel', 'assemble', 'guard', 'capture-pending']) {
        const admission = {state: {phase: 'active', mode: 'travel', ids, flagId: 'south'},
            moves: new Map(ids.map(id => [id, null])), diagnostic: {phase, budget: 'travel'}};
        assert.deepEqual(planStagedApproach(o, admission, {read: () => 0}),
            planBeforeStaging(o, admission, {read: () => 0}));
    }
});
test('fatigue, reservations and unassembled stages grant no unsafe step', async t => {
    const w = await world(t, transforms[0], {guarded: true}); w.step(2);
    const o = {myCreeps: w.myCreeps, enemies: w.enemies, flags: w.flags};
    const a = {state: w.raidPlan.state.contest, diagnostic: w.game.flagRaid.contest,
        moves: new Map(ids.map(id => [id, null]))};
    const first = planStagedApproach(o, a, {read: () => 0});
    const reserved = new Set([...first.moves.values()].filter(Boolean).map(cell));
    const blocked = planStagedApproach(o, a, {read: () => 0, reserved});
    assert([...blocked.moves.values()].every(p => !p || !reserved.has(cell(p))));
    for (const [k, v] of Object.entries(blocked.work)) assert(v <= groupDetourLimits[k]);
    for (const id of ids) w.actor(id).fatigue = 1;
    const fatigued = planStagedApproach(o, a, {read: () => 0});
    assert([...fatigued.moves.values()].every(p => p === null));
    Object.assign(w.actor('bow1'), {x: 30, y: 90});
    const unassembled = planStagedApproach(o, a, {read: () => 0});
    assert.equal(unassembled.reason, 'not-assembled'); assert.equal(unassembled.work.cells, 0);
    const assembly = planStagedApproach(o, {...a, diagnostic: {...a.diagnostic, phase: 'assemble'}}, {read: () => 0});
    assert.equal(assembly.reason, 'not-quiet-travel'); assert.equal(assembly.work.cells, 0);
});
