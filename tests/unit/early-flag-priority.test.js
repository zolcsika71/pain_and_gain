import test from 'node:test';
import assert from 'node:assert/strict';
import {planFlagRaid, flagRaidLimits} from '../../src/strategy/flag-raid.js';
import {flagContestLimits} from '../../src/strategy/flag-raid-contest.js';
import {selectEarlyFlag, planEarlyFlagPriority} from '../fixtures/early-flag-priority-candidate.js';
import {openingWorld} from '../fixtures/opening-secondary-generated-world.js';
import {TestCostMatrix} from '../fixtures/arena-cost-matrix.js';

const cell = p => `${p.x},${p.y}`;
const range = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
function world({mirror = false, far = false, blocked = false} = {}) {
    const w = openingWorld(); w.creeps = w.spacing.creeps;
    w.myCreeps.forEach((c, i) => Object.assign(c, {x: 5 + i % 4, y: 70 + Math.floor(i / 4), fatigue: 1}));
    Object.assign(w.actor('scout1'), {x: 10, y: 10, fatigue: 0});
    const positions = {near: [13, 10], north: [10, far ? 16 : 15], centre: [70, 60], east: [70, 70],
        west: [80, 70], far: [70, 80], south: [80, 80]};
    for (const f of w.flags) Object.assign(f, {x: positions[f.id][0], y: positions[f.id][1], my: undefined});
    w.enemies.forEach((c, i) => Object.assign(c, {x: 90 + i % 4, y: 90 + Math.floor(i / 4)}));
    if (mirror) for (const c of [...w.creeps, ...w.flags]) Object.assign(c, {x: 99 - c.x, y: 99 - c.y});
    w.spacing.terrainAt = () => 0; w.distinct(); w.queries = 0;
    w.context = {compatible: true, CostMatrix: TestCostMatrix, terrainAt: w.spacing.terrainAt,
        search(from, goal, options) {
            w.queries++; assert.equal(options.maxOps, 1000);
            const path = []; let p = {x: from.x, y: from.y};
            while (range(p, goal.pos) > goal.range) {
                p = {x: p.x + Math.sign(goal.pos.x - p.x), y: p.y + Math.sign(goal.pos.y - p.y)};
                if (blocked || options.costMatrix.get(p.x, p.y) === 255) return {path: [], incomplete: true, ops: path.length + 1};
                path.push(p); assert(path.length <= 20);
            }
            return {path, incomplete: false, ops: path.length};
        }};
    return w;
}
function plan(w, policy, previous = null) {
    const before = JSON.stringify([w.creeps, w.flags, previous]);
    const p = policy(w, previous, w.context);
    assert.equal(JSON.stringify([w.creeps, w.flags, previous]), before);
    assert.equal(p.state.phase, 'active');
    for (const [k, n] of Object.entries(p.diagnostic.work)) if (k in flagRaidLimits) assert(n <= flagRaidLimits[k]);
    if (p.diagnostic.contest) for (const [k, n] of Object.entries(p.diagnostic.contest.work)) assert(n <= flagContestLimits[k]);
    const steps = [...p.moves.values()].filter(Boolean); assert.equal(new Set(steps.map(cell)).size, steps.length);
    for (const [id, q] of p.moves) if (q) {
        assert.equal(range(w.actor(id), q), 1); assert(!w.creeps.some(c => cell(c) === cell(q)));
    }
    return p;
}
const first = p => p.state.assignments.find(a => a.actorId === 'scout1')?.targetId;
function scoreRun(policy, {mirror = false, recapture = false} = {}) {
    const w = world({mirror}); let previous = null, score = 0; const captures = [];
    const north = w.flags.find(f => f.id === 'north'), near = w.flags.find(f => f.id === 'near');
    const guard = w.enemies.find(c => c.body.some(p => p.type === 'ranged_attack'));
    const enemyScout = w.enemies.find(c => c.body.every(p => p.type === 'move'));
    const direction = mirror ? -1 : 1;
    Object.assign(guard, {x: north.x, y: north.y + direction * 12});
    if (recapture) Object.assign(enemyScout, {x: north.x, y: north.y + direction * 7});
    for (let tick = 1; tick <= 24; tick++) {
        w.tick = tick;
        // Declared policies, not inferred opponent AI: the armed guard approaches
        // one cell/tick then stops two cells away. In the adverse case a scout
        // continues to the cell. Never teleport, overlap or assume a vacancy.
        if (tick > 1) for (const e of recapture ? [guard, enemyScout] : [guard]) {
            const stop = e === guard ? 2 : 0;
            if (range(e, north) <= stop) continue;
            const next = {x: e.x, y: e.y - direction};
            if (!w.creeps.some(c => c !== e && cell(c) === cell(next))) Object.assign(e, next);
        }
        if (recapture && cell(enemyScout) === cell(north)) north.my = false;
        w.distinct();
        const p = plan(w, policy, previous); previous = p.state;
        score += w.flags.filter(f => f.my === true).reduce((n, f) => n + f.scorePerTick, 0);
        for (const [id, q] of p.moves) if (q) Object.assign(w.actor(id), q);
        for (const f of w.flags) if (f.my !== true && w.myCreeps.some(c => cell(c) === cell(f))) {
            f.my = true; captures.push({observation: tick + 1, flag: f.id});
        }
        w.distinct();
    }
    return {score, captures, income: w.flags.filter(f => f.my === true).reduce((n, f) => n + f.scorePerTick, 0),
        lowOwned: near.my === true, highOwned: north.my === true, queries: w.queries};
}

for (const mirror of [false, true]) test(`early priority takes bounded extra travel for a safe valuable flag mirror=${mirror}`, () => {
    const a = world({mirror}), b = world({mirror});
    const original = plan(a, planFlagRaid), candidate = plan(b, planEarlyFlagPriority);
    assert.equal(first(original), 'near'); assert.equal(first(candidate), 'north');
    assert.equal(a.queries, 1); assert.equal(b.queries, 1);
    assert.deepEqual(candidate.diagnostic.contest, original.diagnostic.contest);
    for (const c of a.myCreeps.filter(c => c.id !== 'scout1')) assert.deepEqual(candidate.moves.get(c.id), original.moves.get(c.id));
});
test('early priority refuses an extra third travel cell and leaves no detour unbounded', () => {
    const w = world({far: true}); assert.equal(first(plan(w, planEarlyFlagPriority)), 'near');
});
test('early priority preserves a still-valid cached target instead of switching policies mid-route', () => {
    const w = world(); const a = plan(w, planFlagRaid); w.tick++;
    const b = plan(w, planEarlyFlagPriority, a.state); assert.equal(first(b), 'near');
});
test('early priority cannot bypass current defenders or the arrival race', () => {
    for (const guarded of [true, false]) {
        const w = world(), f = w.flags.find(f => f.id === 'north');
        const e = w.enemies.find(c => c.body.some(p => p.type === 'ranged_attack'));
        Object.assign(e, {x: f.x, y: f.y + (guarded ? 0 : 8)}); w.distinct();
        assert.notEqual(first(plan(w, planEarlyFlagPriority)), 'north');
    }
});
test('early priority incomplete route holds without a second query or fabricated capture', () => {
    const w = world({blocked: true}), p = plan(w, planEarlyFlagPriority);
    assert.equal(w.queries, 1); assert.equal(p.moves.get('scout1'), null);
    assert(w.flags.every(f => f.my === undefined));
});
test('early priority two active scouts retain distinct targets and the two-query ceiling', () => {
    const w = world(); Object.assign(w.actor('scout2'), {x: 11, y: 9, fatigue: 0}); w.distinct();
    const p = plan(w, planEarlyFlagPriority);
    assert.equal(p.state.assignments.length, 2);
    assert.deepEqual(new Set(p.state.assignments.map(a => a.targetId)), new Set(['near', 'north']));
    assert.equal(w.queries, 2);
});
test('early priority fresh armed pressure invalidates the retained valuable target', () => {
    const w = world(), a = plan(w, planEarlyFlagPriority); assert.equal(first(a), 'north');
    // Supply no displacement, then a fresh threat observation, not cached safety.
    w.tick++;
    const enemy = w.enemies.find(c => c.body.some(p => p.type === 'ranged_attack'));
    Object.assign(enemy, {x: 10, y: 16}); w.distinct();
    const b = plan(w, planEarlyFlagPriority, a.state);
    assert.notEqual(first(b), 'north');
    const next = b.moves.get('scout1');
    if (next) assert(range(next, enemy) >= range(w.actor('scout1'), enemy));
});
test('early priority explicitly prices healing loss, enemy relief and vulnerability', () => {
    const w = world(), actor = w.actor('scout1'), flags = w.flags.filter(f => ['near', 'north'].includes(f.id));
    const healer = {hits: 100, body: [{type: 'heal', hits: 100}]};
    const r = selectEarlyFlag(actor, flags, w.flags, [healer], [], 1);
    assert.equal(r.target.id, 'near'); // A healing-only army loses25%; value alone would choose north.
    const high = r.rows.find(r => r.flag.id === 'north'); assert.equal(high.ownFactor, 0.75);
    const north = flags.find(f => f.id === 'north'); north.my = false;
    const relief = selectEarlyFlag(actor, [north], w.flags, w.myCreeps, [healer], 1).rows[0];
    assert.equal(relief.enemyRelief, 3); assert.equal(relief.reliefFactor, 0.75);
    const centre = w.flags.find(f => f.id === 'centre');
    const vulnerability = selectEarlyFlag(actor, [centre], w.flags, w.myCreeps, w.enemies, 1).rows[0];
    assert.equal(vulnerability.ownFactor, 1 / 1.1);
});
test('early priority work and tie ordering are bounded and input-order independent', () => {
    const w = world(), actor = w.actor('scout1');
    const a = selectEarlyFlag(actor, w.flags, w.flags, w.myCreeps, w.enemies, 1);
    const b = selectEarlyFlag(actor, [...w.flags].reverse(), w.flags, [...w.myCreeps].reverse(), [...w.enemies].reverse(), 1);
    assert.equal(a.target.id, b.target.id); assert.equal(a.work.actors, 28); assert.equal(a.work.flags, 7);
    assert(a.work.parts <= 1400); assert(a.work.recaptureChecks <= 98); assert(a.rows.every(r => r.distance <= 5));
    const end = selectEarlyFlag(actor, w.flags, w.flags, w.myCreeps, w.enemies, 1999);
    assert(end.rows.every(r => r.nominalIncomeSwing === 0)); assert.equal(end.target.id, 'near');
});
for (const mirror of [false, true]) test(`early priority supplied guard arrival compares retained income mirror=${mirror}`, t => {
    const baseline = scoreRun(planFlagRaid, {mirror}), candidate = scoreRun(planEarlyFlagPriority, {mirror});
    assert(baseline.lowOwned && !baseline.highOwned); assert(candidate.highOwned);
    assert(candidate.score > baseline.score); assert(candidate.income >= 4); assert.equal(baseline.income, 3);
    t.diagnostic(JSON.stringify({mirror, baseline, candidate, suppliedArrivalsAndCaptures: true, engineResolved: false}));
});
for (const mirror of [false, true]) test(`early priority declines the detour when a mobile scout can recapture soon mirror=${mirror}`, t => {
    const baseline = scoreRun(planFlagRaid, {mirror, recapture: true}), candidate = scoreRun(planEarlyFlagPriority, {mirror, recapture: true});
    assert.equal(candidate.score, baseline.score); assert.deepEqual(candidate.captures, baseline.captures);
    assert(!candidate.highOwned);
    t.diagnostic(JSON.stringify({mirror, baseline, candidate, recaptureSupplied: true, guaranteedBenefit: false}));
});
test('early priority recapture discount includes noncombat healers but not immobile bodies', () => {
    for (const mobile of [true, false]) {
        const w = world(), e = w.enemies.find(c => c.body.some(p => p.type === 'heal'));
        Object.assign(e, {x: 10, y: 22});
        if (!mobile) for (const part of e.body.filter(p => p.type === 'move')) part.hits = 0;
        const r = selectEarlyFlag(w.actor('scout1'), w.flags, w.flags, w.myCreeps, w.enemies, 1);
        assert.equal(r.target.id, mobile ? 'near' : 'north');
        assert.equal(r.rows.find(r => r.flag.id === 'north').recaptureHorizon, mobile ? 7 : 48);
    }
});

test('team-aware priority defers only the promotion of a moving unstalled group target', () => {
    const w = world(), actor = w.actor('scout1');
    const ids = ['medic', 'bow1', 'bow2', 'guardR2'];
    const team = {state: {phase: 'active', flagId: 'north', stalls: 0, ids},
        moves: new Map(ids.map(id => [id, id === 'bow1' ? {x: 20, y: 20} : null]))};
    const r = selectEarlyFlag(actor, w.flags, w.flags, w.myCreeps, w.enemies, 1, team);
    assert.equal(r.target.id, 'near'); assert.equal(r.deferredGroupFlag, 'north');
    assert(r.work.groupMoveChecks <= 4); assert(r.work.baselineComparisons <= 6);
    assert.equal(team.state.stalls, 0); // No ownership, progress or timer mutation.
});
test('team-aware priority keeps group targets eligible when stalled, released, held or alone', () => {
    const w = world(), actor = w.actor('scout1'), ids = ['medic', 'bow1', 'bow2', 'guardR2'];
    const state = {phase: 'active', flagId: 'north', stalls: 0, ids};
    const moving = new Map(ids.map(id => [id, {x: 20, y: 20}]));
    const held = new Map(ids.map(id => [id, null]));
    for (const team of [null, {state: {...state, stalls: 1}, moves: moving},
        {state: {...state, phase: 'cooldown'}, moves: moving}, {state, moves: held},
        {state: {...state, flagId: 'south'}, moves: moving}]) {
        assert.equal(selectEarlyFlag(actor, w.flags, w.flags, w.myCreeps, w.enemies, 1, team).target.id, 'north');
    }
    const only = w.flags.filter(f => f.id === 'north');
    assert.equal(selectEarlyFlag(actor, only, w.flags, w.myCreeps, w.enemies, 1, {state, moves: moving}).target.id, 'north');
    const lastOnly = new Map(ids.map((id, i) => [id, i === 3 ? {x: 20, y: 20} : null]));
    const maximum = selectEarlyFlag(actor, w.flags, w.flags, w.myCreeps, w.enemies, 1, {state, moves: lastOnly});
    assert.equal(maximum.work.groupMoveChecks, 4); assert.equal(maximum.work.baselineComparisons, 6);
    Object.assign(actor, {x: 10, y: 13});
    const nearest = selectEarlyFlag(actor, w.flags, w.flags, w.myCreeps, w.enemies, 1, {state, moves: moving});
    assert.equal(nearest.target.id, 'north'); assert.equal(nearest.deferredGroupFlag, null);
});
