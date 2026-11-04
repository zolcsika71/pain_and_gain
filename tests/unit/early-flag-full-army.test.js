// Generated full-army comparison. Candidate substitution is explicit; this is
// not qualification of a runtime configuration switch or an Arena engine.
import test from 'node:test';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {adoptionFlow} from '../fixtures/opening-adoption-flow-world.js';
import {flagRaidLimits} from '../../src/strategy/flag-raid.js';
import {flagContestLimits} from '../../src/strategy/flag-raid-contest.js';

const production = new URL('../../src/strategy/flag-raid.js', import.meta.url).href;
const candidate = new URL('../fixtures/early-flag-priority-candidate.js', import.meta.url).href;
registerHooks({resolve(s, c, next) {
    if (s === './strategy/flag-raid.js' && c.parentURL?.includes('/src/loop.js')) {
        const code = `import {planFlagRaid as baseline} from ${JSON.stringify(production)};
import {planEarlyFlagPriority as candidate} from ${JSON.stringify(candidate)};
export function planFlagRaid(...args) {const w=globalThis.__adoption;
w.policyCalls++; return w.raidPlan=(w.useCandidate?candidate:baseline)(...args);}`;
        return {url: `data:text/javascript,${encodeURIComponent(code)}`, shortCircuit: true};
    }
    return next(s, c);
}});

const cell = p => `${p.x},${p.y}`;
const range = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
const parts = (c, type) => c.body.filter(p => p.type === type && p.hits > 0).length;
function configure(w, {nearArmy = false, mirror = false, pressure = false} = {}) {
    w.myCreeps.filter(c => !c.id.startsWith('scout')).forEach((c, i) => Object.assign(c,
        {x: (nearArmy ? 12 : 20) + i % 4, y: (nearArmy ? 16 : 35) + Math.floor(i / 4), fatigue: 0}));
    Object.assign(w.actor('scout1'), {x: 10, y: 10, fatigue: 0});
    Object.assign(w.actor('scout2'), {x: 25, y: 10, fatigue: 0});
    const points = {near: [13, 10], north: [10, 15], east: [28, 10], centre: [70, 60],
        west: [80, 70], far: [70, 80], south: [80, 80]};
    for (const f of w.flags) Object.assign(f, {x: points[f.id][0], y: points[f.id][1], my: undefined});
    w.enemies.forEach((c, i) => Object.assign(c, {x: 90 + i % 4, y: 90 + Math.floor(i / 4)}));
    w.pressureActor = w.enemies.find(c => parts(c, 'attack'));
    if (pressure) Object.assign(w.pressureActor, {x: 35, y: 16});
    w.spacing.terrainAt = () => 0;
    if (mirror) for (const c of [...w.spacing.creeps, ...w.flags]) Object.assign(c, {x: 99 - c.x, y: 99 - c.y});
    w.distinct();
}
// Bounded generated BFS reports only. Arena pathfinding, HP and opponent AI are
// not simulated. Runtime still validates every report against its own matrix.
function reports(w, origin, goal, options) {
    w.queryCount++; assert.equal(options.maxOps, 1000);
    const queue = [{x: origin.x, y: origin.y}], seen = new Set([cell(origin)]), previous = new Map();
    let end;
    for (let i = 0; i < queue.length && i < 400; i++) {
        const p = queue[i];
        if (range(p, goal.pos) <= goal.range) { end = p; break; }
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (dx || dy) {
            const q = {x: p.x + dx, y: p.y + dy};
            if (q.x < 0 || q.x >= 100 || q.y < 0 || q.y >= 100 || seen.has(cell(q)) || options.costMatrix.get(q.x, q.y) === 255) continue;
            seen.add(cell(q)); previous.set(cell(q), p); queue.push(q);
        }
    }
    if (!end) return {path: [], incomplete: true, ops: Math.min(400, queue.length)};
    const path = [];
    for (let p = end; cell(p) !== cell(origin); p = previous.get(cell(p))) path.unshift(p);
    return {path, incomplete: false, ops: Math.min(400, queue.length)};
}
function capacity(w) {
    const factor = (effect, loss) => 1 - loss * w.flags.filter(f => f.my === true && f.effectType === effect).length;
    const sum = type => w.myCreeps.reduce((n, c) => n + parts(c, type), 0);
    return {ranged: sum('ranged_attack') * 10 * factor('eff_ranged_attack_modifier', 0.2),
        melee: sum('attack') * 30 * factor('eff_attack_modifier', 0.2),
        heal: sum('heal') * 12 * factor('eff_heal_modifier', 0.25)};
}
function checkTick(w) {
    const d = w.game.flagRaid, plan = w.raidPlan;
    assert.equal(d.phase, 'active'); assert.equal(d.ownedMask, 16383);
    assert.equal(w.myCreeps.length, 14); assert(w.myCreeps.every(c => c.hits === c.hitsMax && c.fatigue === 0));
    assert.equal(w.queryCount, d.work.queries);
    for (const [k, n] of Object.entries(d.work)) if (k in flagRaidLimits) assert(n <= flagRaidLimits[k]);
    if (d.contest) for (const [k, n] of Object.entries(d.contest.work)) assert(n <= flagContestLimits[k]);
    const moves = w.calls.filter(c => c.method === 'move');
    assert(!w.calls.some(c => c.method === 'moveTo'));
    assert.equal(new Set(moves.map(c => c.id)).size, moves.length);
    assert.equal(new Set(moves.map(cell)).size, moves.length);
    for (const c of moves) { assert.equal(range(c, w.actor(c.id)), 1); assert(!w.spacing.creeps.some(a => cell(a) === cell(c))); }
    const decisions = w.logs.filter(r => r.type === 'action-decision');
    assert.equal(decisions.length, 42); assert.equal(decisions.filter(r => r.channel === 'movement').length, 14);
    const s = plan.state.contest;
    if (s?.phase === 'active' || pSupportsWithdrawal(plan)) {
        const [h, ...guns] = s.ids.map(id => w.actor(id));
        if (guns.every(g => range(g, h) <= 3)) for (const g of guns)
            for (const gp of [g, moves.find(c => c.id === g.id) ?? g])
                for (const hp of [h, moves.find(c => c.id === h.id) ?? h]) assert(range(gp, hp) <= 3);
    }
    assert.equal(new Set(plan.state.assignments.map(a => a.targetId)).size, plan.state.assignments.length);
    return moves;
}
const pSupportsWithdrawal = p => p.diagnostic.contest?.withdrawal === 'supported' && Array.isArray(p.state.contest?.ids);
async function run(t, useCandidate, options = {}) {
    const w = await adoptionFlow(t, {opening: false, probe: false, adoption: false,
        configurationOverrides: {flagRaidExperiment: true, raidRangedFocusExperiment: true, raidHealingRedistributionExperiment: true},
        configure: w => configure(w, options)});
    w.useCandidate = useCandidate; w.policyCalls = 0; w.queryCount = 0;
    w.searchPath = (...args) => reports(w, ...args);
    const rows = [], captures = []; let score = 0, previousCooldown = null;
    for (let tick = 1; tick <= (options.ticks ?? 30); tick++) {
        if (options.pressure && tick > 1) {
            const e = w.pressureActor, q = {x: e.x + (options.mirror ? 1 : -1), y: e.y};
            if (range(e, w.flags.find(f => f.id === 'north')) > 2 && !w.spacing.creeps.some(c => cell(c) === cell(q))) Object.assign(e, q);
        }
        w.queryCount = 0; w.step(tick); const moves = checkTick(w), p = w.raidPlan;
        if (previousCooldown && tick < previousCooldown) assert.equal(p.state.contest.phase, 'cooldown');
        previousCooldown = p.state.contest?.phase === 'cooldown' ? p.state.contest.until : null;
        const income = w.flags.filter(f => f.my === true).reduce((n, f) => n + f.scorePerTick, 0); score += income;
        rows.push({tick, income, capacity: capacity(w), queries: w.queryCount,
            scoutTargets: p.state.assignments.map(a => [a.actorId, a.targetId]),
            armyTargets: p.diagnostic.armyTargets.map(([c, f]) => [w.spacing.creeps[c].id, w.flags[f].id]),
            contest: p.state.contest?.phase === 'active' ? {flag: p.state.contest.flagId, ids: p.state.contest.ids, started: p.state.contest.started} : null,
            phase: p.diagnostic.contest?.phase, reason: p.diagnostic.contest?.reason,
            movedIds: moves.map(c => c.id)});
        const supplied = options.displacement === 'none' ? [] : options.displacement === 'partial' ? moves.filter((_, i) => i % 2 === 0) : moves;
        w.observe(supplied);
        for (const f of w.flags) if (f.my !== true && w.myCreeps.some(c => cell(c) === cell(f))) {
            f.my = true; captures.push({tick: tick + 1, flag: f.id});
        }
    }
    assert.equal(w.policyCalls, rows.length);
    return {score, captures, rows};
}
const compact = r => ({score: r.score, captures: r.captures, first: r.rows[0], final: r.rows.at(-1),
    firstHealingPenalty: r.rows.find(r => r.capacity.heal < 216)?.tick ?? null,
    minimumCapacities: {ranged: Math.min(...r.rows.map(r => r.capacity.ranged)), heal: Math.min(...r.rows.map(r => r.capacity.heal))}});

for (const nearArmy of [false, true]) for (const mirror of [false, true])
    test(`early priority full-army paired comparison nearArmy=${nearArmy} mirror=${mirror}`, async t => {
        const baseline = await run(t, false, {nearArmy, mirror}), candidate = await run(t, true, {nearArmy, mirror});
        assert.equal(baseline.rows[0].scoutTargets.find(([id]) => id === 'scout1')[1], 'near');
        assert.equal(candidate.rows[0].scoutTargets.find(([id]) => id === 'scout1')[1], 'near');
        assert(baseline.rows[0].movedIds.length > 2 && candidate.rows[0].movedIds.length > 2);
        assert.deepEqual(candidate.rows[0].contest, baseline.rows[0].contest);
        assert.equal(candidate.rows[0].contest.flag, 'north');
        assert.deepEqual(candidate.rows[0].armyTargets, baseline.rows[0].armyTargets);
        assert(baseline.rows[0].armyTargets.some(([, flag]) => flag === 'north'));
        assert.equal(candidate.score, baseline.score);
        assert.deepEqual(candidate.captures, baseline.captures);
        assert.deepEqual(candidate.rows.map(r => r.capacity), baseline.rows.map(r => r.capacity));
        t.diagnostic(JSON.stringify({nearArmy, mirror, baseline: compact(baseline), candidate: compact(candidate), suppliedOutcomes: true}));
    });
for (const displacement of ['none', 'partial']) test(`early priority full-army preserves support and stall release with ${displacement} arrivals`, async t => {
    const baseline = await run(t, false, {nearArmy: true, displacement, ticks: 12});
    const r = await run(t, true, {nearArmy: true, displacement, ticks: 12});
    if (displacement === 'none') assert(r.rows.some(r => r.reason === 'stalled'));
    if (displacement === 'none') assert.deepEqual(r.rows.map(r => [r.phase, r.reason]), baseline.rows.map(r => [r.phase, r.reason]));
    assert(r.rows.some(r => r.contest));
    t.diagnostic(JSON.stringify({displacement, score: r.score, phases: r.rows.map(r => [r.tick, r.phase, r.reason])}));
});
for (const mirror of [false, true]) test(`early priority full-army approaching force preserves withdrawal mirror=${mirror}`, async t => {
    const baseline = await run(t, false, {nearArmy: true, mirror, pressure: true, ticks: 35});
    const candidate = await run(t, true, {nearArmy: true, mirror, pressure: true, ticks: 35});
    for (const r of [baseline, candidate]) assert(r.rows.some(r => r.phase === 'withdraw'));
    t.diagnostic(JSON.stringify({mirror, baseline: compact(baseline), candidate: compact(candidate)}));
});

for (const partial of [false, true]) test(`team-aware loop restores an unassigned scout opportunity after group progress stops partial=${partial}`, async t => {
    const w = await adoptionFlow(t, {opening: false, probe: false, adoption: false,
        configurationOverrides: {flagRaidExperiment: true, raidRangedFocusExperiment: true, raidHealingRedistributionExperiment: true},
        configure: w => configure(w, {nearArmy: true})});
    w.useCandidate = true; w.policyCalls = 0; w.queryCount = 0;
    w.searchPath = (...args) => reports(w, ...args);
    w.actor('scout1').fatigue = 1; w.step(1);
    assert(!w.raidPlan.state.assignments.some(a => a.actorId === 'scout1'));
    const ids = w.raidPlan.state.contest.ids, started = w.raidPlan.state.contest.started;
    assert.equal(w.raidPlan.state.contest.flagId, 'north');
    let tick = 2;
    if (partial) {
        const one = w.calls.find(c => c.method === 'move' && ids.includes(c.id)); assert(one);
        w.observe([one]); w.queryCount = 0; w.step(tick++);
        assert.equal(w.raidPlan.state.contest.stalls, 0);
        assert.equal(w.raidPlan.state.contest.started, started);
    }
    // The following observation supplies no group arrival. Only now make the
    // previously unavailable scout mobile; do not discard a cached assignment.
    w.actor('scout1').fatigue = 0; w.queryCount = 0; w.step(tick++); checkTick(w);
    assert.equal(w.raidPlan.state.contest.stalls, 1);
    assert.equal(w.raidPlan.state.assignments.find(a => a.actorId === 'scout1').targetId, 'north');
    for (let n = 0; n < 2; n++) { w.queryCount = 0; w.step(tick++); checkTick(w); }
    assert.equal(w.raidPlan.diagnostic.contest.reason, 'stalled');
    assert.equal(w.raidPlan.state.contest.until, w.tick + 5);
    assert.equal(w.raidPlan.state.assignments.find(a => a.actorId === 'scout1').targetId, 'north');
});

// A predeclared capture window after the initial group's actual non-arrival.
// Every actor remains healthy/mobile. Only the first group's initial requested
// displacements are withheld; the other eight army actors and both scouts move.
async function recoveryValue(t, useCandidate, {mirror = false, partial = false, recapture = false} = {}) {
    let guard, thief;
    const w = await adoptionFlow(t, {opening: false, probe: false, adoption: false,
        configurationOverrides: {flagRaidExperiment: true, raidRangedFocusExperiment: true, raidHealingRedistributionExperiment: true},
        configure(w) {
            configure(w);
            w.myCreeps.filter(c => !c.id.startsWith('scout')).forEach((c, i) => Object.assign(c, {x: 30 + i % 4, y: 35 + Math.floor(i / 4)}));
            Object.assign(w.actor('scout2'), {x: 65, y: 10});
            Object.assign(w.flags.find(f => f.id === 'east'), {x: 68, y: 10});
            Object.assign(w.flags.find(f => f.id === 'west'), {x: 16, y: 10});
            guard = w.enemies.find(c => parts(c, 'ranged_attack'));
            Object.assign(guard, {x: 10, y: 30});
            thief = w.enemies.find(c => c.body.every(p => p.type === 'move'));
            if (recapture) Object.assign(thief, {x: 10, y: 27});
            if (mirror) for (const c of [...w.spacing.creeps, ...w.flags]) Object.assign(c, {x: 99 - c.x, y: 99 - c.y});
            w.distinct();
        }});
    w.useCandidate = useCandidate; w.policyCalls = 0; w.queryCount = 0;
    w.searchPath = (...args) => reports(w, ...args);
    let firstGroup, score = 0, enemyScore = 0, until = null;
    const captures = [], enemyCaptures = [], rows = [], movedOutsideGroup = new Set();
    const north = w.flags.find(f => f.id === 'north'), direction = mirror ? 1 : -1;
    for (let tick = 1; tick <= 32; tick++) {
        if (tick > 1) for (const e of recapture ? [guard, thief] : [guard]) {
            if (range(e, north) <= (e === guard ? 2 : 0)) continue;
            const q = {x: e.x, y: e.y + direction};
            if (!w.spacing.creeps.some(c => c !== e && cell(c) === cell(q))) Object.assign(e, q);
        }
        if (recapture && cell(thief) === cell(north) && north.my !== false) {
            north.my = false; enemyCaptures.push({tick, flag: north.id});
        }
        w.distinct(); w.queryCount = 0; w.step(tick); const moves = checkTick(w), p = w.raidPlan;
        if (tick === 1) { assert.equal(p.state.contest?.flagId, 'north'); firstGroup = p.state.contest.ids; }
        if (until && tick < until) assert.equal(p.state.contest.phase, 'cooldown');
        until = p.state.contest?.phase === 'cooldown' ? p.state.contest.until : null;
        const rates = [true, false].map(my => w.flags.filter(f => f.my === my).reduce((n, f) => n + f.scorePerTick, 0));
        score += rates[0]; enemyScore += rates[1];
        rows.push({tick, phase: p.diagnostic.contest?.phase, reason: p.diagnostic.contest?.reason,
            targets: p.state.assignments.map(a => [a.actorId, a.targetId]), income: rates, capacity: capacity(w), queries: w.queryCount});
        let supplied = moves;
        if (tick <= (partial ? 4 : 3)) {
            const allowed = partial && tick === 1 ? moves.find(c => firstGroup.includes(c.id)) : null;
            supplied = moves.filter(c => !firstGroup.includes(c.id) || c === allowed);
        }
        for (const c of supplied) if (!firstGroup.includes(c.id)) movedOutsideGroup.add(c.id);
        w.observe(supplied);
        for (const f of w.flags) if (f.my !== true && w.myCreeps.some(c => cell(c) === cell(f))) {
            f.my = true; captures.push({tick: tick + 1, flag: f.id});
        }
    }
    assert.equal(w.policyCalls, 32);
    assert(movedOutsideGroup.has('scout1') && movedOutsideGroup.has('scout2'));
    assert([...movedOutsideGroup].filter(id => !id.startsWith('scout')).length >= 6);
    assert(rows.some(r => r.reason === 'stalled'));
    return {score, enemyScore, net: score - enemyScore, captures, enemyCaptures,
        releases: rows.filter(r => r.phase === 'withdraw').map(r => [r.tick, r.reason]),
        scout1Targets: rows.filter((r, i) => !i || JSON.stringify(r.targets) !== JSON.stringify(rows[i - 1].targets)).map(r => [r.tick, r.targets]),
        minimumHealingCapacity: Math.min(...rows.map(r => r.capacity.heal)),
        totalQueries: rows.reduce((n, r) => n + r.queries, 0)};
}
for (const mirror of [false, true]) for (const partial of [false, true]) for (const recapture of [false, true])
    test(`team recovery value mirror=${mirror} partial=${partial} recapture=${recapture}`, async t => {
        const baseline = await recoveryValue(t, false, {mirror, partial, recapture});
        const candidate = await recoveryValue(t, true, {mirror, partial, recapture});
        assert.equal(baseline.score, 252);
        assert.equal(candidate.score, recapture ? 252 : 270);
        assert.equal(candidate.net - baseline.net, recapture ? 0 : 18);
        assert.deepEqual(candidate.releases, [[partial ? 5 : 4, 'stalled']]);
        assert.deepEqual(candidate.releases, baseline.releases);
        assert.deepEqual(candidate.enemyCaptures, baseline.enemyCaptures);
        assert.equal(candidate.enemyScore, recapture ? 80 : 0);
        assert(candidate.totalQueries <= baseline.totalQueries);
        if (recapture) {
            assert.deepEqual(candidate.captures, baseline.captures);
            assert.deepEqual(candidate.enemyCaptures, [{tick: 13, flag: 'north'}]);
            assert.equal(candidate.minimumHealingCapacity, baseline.minimumHealingCapacity);
        } else {
            assert.deepEqual(candidate.captures, [{tick: 4, flag: 'east'}, {tick: 4, flag: 'near'}, {tick: 9, flag: 'north'}]);
            assert.deepEqual(baseline.captures, [{tick: 4, flag: 'east'}, {tick: 4, flag: 'near'}, {tick: 7, flag: 'west'}]);
            // Pin the tradeoff as well as income: this is not proof of a safe
            // overall improvement without resolved damage/healing outcomes.
            assert.equal(candidate.minimumHealingCapacity, 162);
            assert.equal(baseline.minimumHealingCapacity, 216);
        }
        t.diagnostic(JSON.stringify({mirror, partial, recapture, baseline, candidate, suppliedOutcomes: true}));
    });
