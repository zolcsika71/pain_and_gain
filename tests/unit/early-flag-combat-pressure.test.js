// Generated tactical pressure cross-sections, not an Arena combat simulator.
// The early-priority candidate is invoked explicitly; runtime is unchanged.
import test from 'node:test';
import assert from 'node:assert/strict';
import {executeTactics} from '../../src/arena/execute.js';
import {createHealingCoordination} from '../../src/tactics/healing-coordination.js';
import {world} from '../fixtures/healing-generated-world.js';
import {presetFixture} from '../fixtures/secondary-generated-world.js';
import {selectEarlyFlag, planEarlyFlagPriority} from '../fixtures/early-flag-priority-candidate.js';
import {planFlagRaid, flagRaidLimits} from '../../src/strategy/flag-raid.js';
import {TestCostMatrix} from '../fixtures/arena-cost-matrix.js';

const healerIds = ['medic', 'guardH1', 'guardH2'];
const liveParts = (c, type) => c.body.filter(p => p.type === type && p.hits > 0).length;
const distance = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));

function pressureWorld({mirror = false, enemyParts = 6, extraEnemy = false, returns = {}, choice = null, deficit = 60} = {}) {
    const preset = presetFixture();
    const friends = preset.myCreeps.map((c, i) => ({id: c.id, x: 80 + i % 4, y: 15 + Math.floor(i / 4), body: c.body}));
    for (const [i, id] of healerIds.entries()) Object.assign(friends.find(c => c.id === id), {x: 30 + 15 * i, y: 35, deficit});
    Object.assign(friends.find(c => c.id === 'scout1'), {x: 13, y: 10});
    Object.assign(friends.find(c => c.id === 'scout2'), {x: 65, y: 10});
    const enemies = preset.enemies.map((c, i) => ({id: c.id, x: 80 + i % 4, y: 80 + Math.floor(i / 4), body: c.body.map(p => ({...p}))}));
    const shooters = enemies.filter(c => liveParts(c, 'ranged_attack'));
    if (enemyParts) for (let i = 0; i < 3; i++) {
        Object.assign(shooters[i], {x: 33 + 15 * i, y: 35});
        // The light-pressure control has two destroyed ranged parts per shooter;
        // body HP and hits remain consistent through the generated world helper.
        let destroyed = 6 - enemyParts;
        for (const p of shooters[i].body) if (p.type === 'ranged_attack' && destroyed-- > 0) p.hits = 0;
    }
    if (extraEnemy) Object.assign(shooters[3], {x: 33, y: 36});
    const locations = {near: [13, 10], north: [10, 15], west: [16, 10], east: [68, 10],
        centre: [70, 60], far: [70, 80], south: [80, 80]};
    const flags = preset.flags.map(f => ({...f, exists: true, x: locations[f.id][0], y: locations[f.id][1],
        my: ['near', 'east', choice].includes(f.id) ? true : undefined}));
    if (mirror) for (const c of [...friends, ...enemies, ...flags]) Object.assign(c, {x: 99 - c.x, y: 99 - c.y});
    return world(friends, {enemies, flags, returns});
}

function assess(options) {
    const initial = pressureWorld(options), scout = initial.friends.find(c => c.id === 'scout1');
    const eligible = initial.flags.filter(f => ['north', 'west'].includes(f.id));
    const baselineChoice = [...eligible].sort((a, b) => distance(scout, a) - distance(scout, b) || b.scorePerTick - a.scorePerTick)[0];
    const selected = selectEarlyFlag(scout, eligible, initial.flags, initial.friends, initial.enemies, 7,
        {state: {phase: 'cooldown'}, moves: new Map()});
    assert.equal(baselineChoice.id, 'west');
    assert.equal(selected.target.id, (options?.enemyParts ?? 6) >= 6 || options?.extraEnemy ? 'west' : 'north');
    const run = choice => {
        const w = pressureWorld({...options, choice}), before = JSON.stringify(w);
        const injured = w.friends.filter(c => c.hits < c.hitsMax), attempts = [];
        // Confirm this declared observation is admitted by the real coordinator,
        // so the executor does not silently fall back on invalid fixture inputs.
        assert(createHealingCoordination(w, w.friends, w.enemies, injured));
        const reporter = {decision: d => d, attempt: (d, i, a, rc) => attempts.push({id: d.actorId, ...a, rc})};
        executeTactics(w.friends, w.enemies, injured, reporter, w, true, true);
        assert.equal(JSON.stringify({...w, calls: []}), before);
        assert.equal(w.friends.length, 14); assert.equal(w.enemies.length, 14);
        assert(!w.calls.some(c => ['move', 'moveTo'].includes(c.method)));
        assert(!w.calls.some(c => ['attack', 'rangedAttack'].includes(c.method)));
        assert.deepEqual(w.calls.map(c => [c.actor, c.method, c.target]), healerIds.map(id => [id, 'heal', id]));
        const factor = 1 - 0.25 * w.flags.filter(f => f.my === true && f.effectType === 'eff_heal_modifier').length;
        const rows = healerIds.map(id => {
            const target = w.friends.find(c => c.id === id);
            const calls = attempts.filter(a => ['heal', 'rangedHeal'].includes(a.method) && a.target.id === id && a.rc === 0);
            const scheduled = calls.reduce((n, a) => {
                const actor = w.friends.find(c => c.id === a.id), range = distance(actor, target);
                assert(range <= (a.method === 'heal' ? 1 : 3));
                return n + liveParts(actor, 'heal') * (a.method === 'heal' ? 12 : 4) * factor;
            }, 0);
            // Declared simultaneous single-target volleys, one per in-range
            // shooter. No future movement, blockers, HP or death is predicted.
            const incoming = w.enemies.filter(e => distance(e, target) <= 3).reduce((n, e) => n + liveParts(e, 'ranged_attack') * 10, 0);
            return {id, scheduled, useful: Math.min(target.hitsMax - target.hits, scheduled), incoming,
                uncovered: Math.max(0, incoming - scheduled)};
        });
        return {choice, income: w.flags.filter(f => f.my === true).reduce((n, f) => n + f.scorePerTick, 0), rows,
            scheduled: rows.reduce((n, r) => n + r.scheduled, 0), useful: rows.reduce((n, r) => n + r.useful, 0),
            uncovered: rows.reduce((n, r) => n + r.uncovered, 0)};
    };
    return {baseline: run(baselineChoice.id), candidate: run(selected.target.id)};
}

for (const mirror of [false, true]) for (const enemyParts of [0, 4, 6])
    test(`early flag healing tradeoff mirror=${mirror} functioning enemy ranged parts=${enemyParts}`, t => {
        const r = assess({mirror, enemyParts});
        assert.equal(r.baseline.income, 9); assert.equal(r.candidate.income, enemyParts === 6 ? 9 : 10);
        assert.equal(r.baseline.scheduled, 216); assert.equal(r.candidate.scheduled, enemyParts === 6 ? 216 : 162);
        assert.equal(r.baseline.useful, 180); assert.equal(r.candidate.useful, enemyParts === 6 ? 180 : 162);
        assert.equal(r.baseline.uncovered, 0); assert.equal(r.candidate.uncovered, 0);
        t.diagnostic(JSON.stringify({mirror, enemyParts, ...r}));
    });
for (const mirror of [false, true]) test(`concentrated extra shooter cannot borrow another healer's spare capacity mirror=${mirror}`, t => {
    const r = assess({mirror, extraEnemy: true});
    assert.equal(r.baseline.uncovered, 48); assert.equal(r.candidate.uncovered, 48);
    assert.equal(r.baseline.rows[0].incoming, 120);
    t.diagnostic(JSON.stringify({mirror, concentrated: true, ...r}));
});
for (const rc of [-9, undefined]) test(`failed/unknown healing return receives no pressure credit rc=${String(rc)}`, () => {
    const r = assess({returns: {medic: rc}});
    assert.equal(r.baseline.rows[0].scheduled, 0); assert.equal(r.candidate.rows[0].scheduled, 0);
    assert.equal(r.baseline.uncovered, 60); assert.equal(r.candidate.uncovered, 60);
});
test('pressure guard preserves baseline across positive functioning-part injury observations', () => {
    // Reuse the adverse injury observations independently. These are not
    // six predicted HP updates; the guarded choice must preserve the baseline.
    for (const deficit of [60, 66, 72, 78, 84, 90, 96]) {
        const r = assess({deficit});
        assert.equal(r.baseline.uncovered, 0); assert.equal(r.candidate.uncovered, 0);
        assert(r.candidate.rows.every(r => r.scheduled === 72));
    }
});

const pick = (w, candidates = w.flags.filter(f => ['north', 'west'].includes(f.id)), team = null) =>
    selectEarlyFlag(w.friends.find(c => c.id === 'scout1'), candidates, w.flags, w.friends, w.enemies, 7, team);
const copyWorld = options => JSON.parse(JSON.stringify(pressureWorld(options)));
const health = c => { c.hits = c.body.reduce((n, p) => n + p.hits, 0); };

test('pressure guard bounds extra work and is independent of roster/flag iteration order', () => {
    const w = copyWorld(), before = JSON.stringify(w), a = pick(w);
    assert.equal(JSON.stringify(w), before);
    assert.equal(a.pressureRejectedFlag, 'north'); assert.equal(a.target.id, 'west');
    assert.equal(a.work.actors, 28); assert(a.work.parts <= 1400);
    assert.deepEqual([a.work.pressureFlags, a.work.pressurePairs, a.work.healingPairs,
        a.work.pressureComparisons, a.work.sharingChecks], [14, 196, 196, 14, 14]);
    w.friends.reverse(); w.enemies.reverse(); w.flags.reverse();
    const b = pick(w); assert.equal(b.target.id, a.target.id); assert.deepEqual(b.work, a.work);
    const maximum = pick(w, w.flags);
    assert.equal(maximum.work.baselineComparisons, 6);
    assert(maximum.work.recaptureChecks <= 98);
    // Two new scout selections per tick; neither path search nor route refresh
    // is introduced by these bounded pair scans.
    assert.equal(2 * a.work.pressurePairs, 392); assert.equal(2 * a.work.healingPairs, 392);
});
test('shared healing cannot cover multiple threatened actors independently to justify a detour', () => {
    const w = copyWorld({enemyParts: 4});
    Object.assign(w.friends.find(c => c.id === 'bow1'), {x: 31, y: 35});
    // Both medic and bow1 have an optimistic72/54 capacity from the same medic;
    // each faces40 damage. They cannot both receive that healer's action.
    const r = pick(w); assert.equal(r.target.id, 'west'); assert.equal(r.pressureRejectedFlag, 'north');
});
test('only functioning living healers and weapons affect the pressure comparison', () => {
    for (const remove of ['heal', 'ranged_attack', 'enemy']) {
        const w = copyWorld();
        if (remove === 'enemy') for (const e of w.enemies) e.hits = 0;
        else for (const c of remove === 'heal' ? w.friends : w.enemies) {
            for (const p of c.body) if (p.type === remove) p.hits = 0;
            health(c);
        }
        assert.equal(pick(w).target.id, 'north'); // No additional local loss.
    }
});
test('enemy one-step reach is conservative, but unavailable MOVE cannot extend it', () => {
    for (const mobile of [true, false]) for (const gap of [4, 5]) {
        const w = copyWorld();
        const shooters = w.enemies.filter(e => liveParts(e, 'ranged_attack')).slice(0, 3);
        shooters.forEach((e, i) => {
            e.x = 30 + 15 * i + gap;
            if (!mobile) { for (const p of e.body) if (p.type === 'move') p.hits = 0; health(e); }
        });
        assert.equal(pick(w).target.id, mobile && gap === 4 ? 'west' : 'north');
    }
});
test('pressure guard compares hypothetical ownership including existing healing flags and enemy relief', () => {
    const w = copyWorld({enemyParts: 4});
    w.flags.find(f => f.id === 'south').my = true;
    assert.equal(pick(w).target.id, 'west'); // Candidate36 cannot cover40; baseline54 can.
    const e = copyWorld({enemyParts: 6});
    // Capturing an enemy ranged flag restores its shooting power: .8 to1.
    // Make the detour a ranged flag and keep the full seven-flag inventory.
    const north = e.flags.find(f => f.id === 'north'), far = e.flags.find(f => f.id === 'far');
    [north.effectType, far.effectType] = [far.effectType, north.effectType];
    [north.scorePerTick, far.scorePerTick] = [far.scorePerTick, north.scorePerTick];
    north.my = false;
    e.flags.find(f => f.id === 'south').my = true; // Healing54; enemy48 before versus60 after.
    assert.equal(pick(e).pressureRejectedFlag, 'north'); assert.equal(pick(e).target.id, 'west');
});
test('pressure guard preserves nearest/sole choices and skips work after group fallback', () => {
    const w = copyWorld(), north = w.flags.find(f => f.id === 'north');
    const only = pick(w, [north]); assert.equal(only.target.id, 'north'); assert.equal(only.work.pressurePairs, 0);
    const actor = w.friends.find(c => c.id === 'scout1'); actor.x = 10; actor.y = 14;
    const nearest = pick(w); assert.equal(nearest.target.id, 'north'); assert.equal(nearest.pressureRejectedFlag, null);
    const reset = copyWorld(), ids = healerIds.concat('bow1');
    const grouped = pick(reset, undefined, {state: {phase: 'active', flagId: 'north', stalls: 0, ids},
        moves: new Map(ids.map(id => [id, {x: 1, y: 1}]))});
    assert.equal(grouped.target.id, 'west'); assert.equal(grouped.deferredGroupFlag, 'north');
    assert.equal(grouped.work.pressurePairs, 0); assert.equal(grouped.work.baselineComparisons, 1);
    const empty = pick(reset, []); assert.equal(empty.target, undefined); assert.equal(empty.work.pressurePairs, 0);
});

for (const mirror of [false, true]) test(`production ranking seam applies pressure fallback without adding route queries mirror=${mirror}`, () => {
    const run = policy => {
        const w = pressureWorld({mirror}), before = JSON.stringify(w); let queries = 0;
        const p = policy(w, null, {compatible: true, CostMatrix: TestCostMatrix, terrainAt: () => 0,
            search() { queries++; return {path: [], incomplete: true, ops: 0}; }});
        assert.equal(p.state.phase, 'active'); assert.equal(JSON.stringify(w), before);
        for (const [k, n] of Object.entries(p.diagnostic.work)) if (k in flagRaidLimits) assert(n <= flagRaidLimits[k]);
        const targets = p.diagnostic.targets.map(([actor, flag]) => [w.creeps[actor].id, w.flags[flag].id]);
        assert.equal(targets.find(([id]) => id === 'scout1')[1], 'west');
        assert(p.state.blocked.some(b => b.actorId === 'scout1' && b.targetId === 'west'));
        assert(queries <= 2); return {queries, targets};
    };
    assert.deepEqual(run(planEarlyFlagPriority), run(planFlagRaid));
});
test('ranged healing contributes one-third capacity and vulnerability capture increases pressure', () => {
    for (const parts of [1, 2]) {
        const w = copyWorld({enemyParts: 0});
        for (const h of w.friends.filter(c => liveParts(c, 'heal'))) { h.body.forEach(p => p.hits = 100); health(h); }
        const bow = w.friends.find(c => c.id === 'bow1'); Object.assign(bow, {x: 30, y: 38});
        bow.body[0].hits = 40; health(bow);
        const e = w.enemies.find(c => liveParts(c, 'ranged_attack')); Object.assign(e, {x: 30, y: 41});
        let retain = parts; for (const p of e.body) if (p.type === 'ranged_attack') p.hits = retain-- > 0 ? 100 : 0;
        health(e);
        assert.equal(pick(w).target.id, parts === 2 ? 'west' : 'north'); //24/18 versus20 or10.
    }
    const w = copyWorld(); w.flags.find(f => f.id === 'south').my = true;
    Object.assign(w.flags.find(f => f.id === 'centre'), {x: 10, y: 15});
    Object.assign(w.flags.find(f => f.id === 'north'), {x: 70, y: 60});
    const r = pick(w, w.flags.filter(f => ['west', 'centre'].includes(f.id)));
    assert.equal(r.pressureRejectedFlag, 'centre'); assert.equal(r.target.id, 'west');
});
