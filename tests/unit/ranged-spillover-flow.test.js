import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { registerHooks } from 'node:module';
import { createSpilloverContext, selectSpilloverDecision, selectCombatDecision } from '../../src/tactics/combat.js';
import { executeTactics } from '../../src/arena/execute.js';

// Same Arena-boundary substitution as tick-flow.test.js; project code stays real.
const modules = new Map([
    ['game/utils', 'export const getObjectsByPrototype = p => globalThis.__spillObjects.get(p); export const getObjects = () => [...globalThis.__spillObjects.values()].flat(); export const getTerrainAt = () => 0; export const getTicks = () => globalThis.__spillTick; export const getCpuTime = () => 1234;'],
    ['game', 'export const arenaInfo = { name: "Pain and Gain", season: "4", level: 1, ticksLimit: 2000, cpuTimeLimit: 20000000, cpuTimeLimitFirstTick: 100000000 };'],
    ['game/path-finder', 'export const searchPath = () => ({ path: [], incomplete: false });'],
    ['game/constants', 'export const EFF_ATTACK_MODIFIER = "eff_attack_modifier";'],
    ['game/prototypes', 'export class Creep {}'],
    ['arena/season_4/pain_and_gain/basic', 'export class ScoreFlag {}'],
]);
registerHooks({ resolve(specifier, context, next) {
    const source = modules.get(specifier);
    return source ? { url: `data:text/javascript,${encodeURIComponent(source)}`, shortCircuit: true } : next(specifier, context);
} });
const { runTick } = await import('../../src/loop.js');
const { loop } = await import('../../src/main.mjs');
const { Creep } = await import('game/prototypes');
const { ScoreFlag } = await import('arena/season_4/pain_and_gain/basic');

function flags() {
    return [['eff_damage_taken_modifier', 5], ['eff_heal_modifier', 4], ['eff_heal_modifier', 4],
        ['eff_attack_modifier', 3], ['eff_attack_modifier', 3],
        ['eff_ranged_attack_modifier', 3], ['eff_ranged_attack_modifier', 3]].map(([effectType, scorePerTick], i) =>
        Object.assign(new ScoreFlag(), { id: 'flag-' + i, x: i, y: 20, exists: true, my: undefined, effectType, scorePerTick }));
}
function unit(id, x, y, parts, calls, extra = {}) {
    const c = Object.assign(new Creep(), { id, x, y, my: true, exists: true, hits: 100, hitsMax: 100, fatigue: 0,
        ...extra, body: Object.entries(parts).flatMap(([type, n]) => Array(n).fill(null).map(() => ({ type, hits: 1 }))),
        getRangeTo(t) { return Math.max(Math.abs(this.x - t.x), Math.abs(this.y - t.y)); }, returnCode: 0 });
    for (const method of ['moveTo', 'heal', 'rangedHeal', 'attack', 'rangedAttack']) c[method] = target => {
        calls.push([c.id, method, target.id]);
        return c.returnCode;
    };
    return c;
}
function setup(parts = 2, hp = 60) {
    const calls = [];
    const m = unit('m', 2, 0, { attack: parts }, calls), r = unit('r', 0, 0, { ranged_attack: 6 }, calls);
    const a = unit('a', 3, 0, {}, calls, { my: false, hits: hp });
    const b = unit('b', 3, 3, { attack: 1 }, calls, { my: false });
    return { calls, m, r, a, b, flags: flags(), creeps: [m, r, a, b] };
}
function observe(s, tick = 43) {
    return { tick, creeps: s.creeps, flags: s.flags,
        myCreeps: s.creeps.filter(c => c.my), enemies: s.creeps.filter(c => !c.my && c.hits > 0),
        damagedFriends: s.creeps.filter(c => c.my && c.hits > 0 && c.hits < c.hitsMax) };
}
function tick(t, s, at = 43, entry = runTick) {
    const records = [];
    const logger = t.mock.method(console, 'log', text => records.push(JSON.parse(text)));
    globalThis.__spillObjects = new Map([[Creep, s.creeps], [ScoreFlag, s.flags]]);
    globalThis.__spillTick = at;
    try { entry(); } finally {
        logger.mock.restore();
        delete globalThis.__spillObjects;
        delete globalThis.__spillTick;
    }
    return records;
}
const attacks = calls => calls.filter(c => ['attack', 'rangedAttack'].includes(c[1]));
const lastRanged = calls => calls.filter(c => c[1] === 'rangedAttack').at(-1)?.[2];
const actionKey = d => d.actions.map(a => [a.method, a.target.id]);

test('real runTick: pinned43 baseline, live assumptions, accepted call order and four bounded melee-backed redirects', t => {
    const fixture = JSON.parse(fs.readFileSync(new URL('../fixtures/ranged-spillover-tick43.json', import.meta.url)));
    const calls = [];
    const creeps = fixture.snapshot.creeps.map(c => unit(c.id, c.x, c.y, c.activeBodyParts, calls, c));
    const selectedFlags = fixture.snapshot.flags.map(f => Object.assign(new ScoreFlag(), { ...f, exists: true,
        my: f.owner === 'me' ? true : f.owner === 'enemy' ? false : undefined }));
    const s = { creeps, flags: selectedFlags };
    // Same observations/movement objectives; only a non-first flag's unsupported
    // ownership disables trial proof for the baseline command comparison.
    selectedFlags.at(-1).my = null;
    tick(t, s);
    const baselineCalls = calls.splice(0);
    const recorded = fixture.events.filter(e => e.type === 'action-attempt').map(e => [e.actorId, e.method, e.target.id]);
    assert.deepEqual(baselineCalls.filter(c => c[1] !== 'moveTo'), recorded);
    selectedFlags.at(-1).my = undefined;
    const state = observe(s);
    assert.equal(createSpilloverContext(state, state.myCreeps, state.enemies).enemyRosterComplete, true);
    const records = tick(t, s);
    assert.deepEqual(calls.filter(c => !['attack', 'rangedAttack'].includes(c[1])),
        baselineCalls.filter(c => !['attack', 'rangedAttack'].includes(c[1])), 'Movement/healing unchanged');
    const expected = attacks(baselineCalls).map(c => c[0].match(/ranged_[1345]$/)
        ? [c[0], c[1], 'pg_player1_melee_3'] : c);
    assert.deepEqual(attacks(calls), expected);
    const redirected = records.filter(e => e.type === 'action-decision' && e.reason === 'ranged-spillover');
    assert.deepEqual(redirected.map(e => e.actorId), [1, 3, 4, 5].map(n => 'pg_player2_ranged_' + n));
    const attempts = records.filter(e => e.type === 'action-attempt' && e.channel === 'combat');
    assert.equal(attempts.length, 8);
    assert.ok(attempts.every(e => e.returnCode === 0));
    assert.ok(Math.max(...attempts.filter(e => e.method === 'attack').map(e => e.sequence)) <
        Math.min(...attempts.filter(e => e.method === 'rangedAttack').map(e => e.sequence)));
    assert.equal(records.filter(e => e.type === 'action-decision' && e.channel === 'combat').length, 14);
    assert.equal(records.at(-1).type, 'evidence-coverage');
    // No extra records/framework: ordinary decision reasons and attempts only.
    assert.ok(records.every(e => !e.type.includes('spillover')));
});

test('exported loop: accepted melee attack redirects one ranged shot', t => {
    const s = setup();
    const records = tick(t, s, 43, loop);
    assert.deepEqual(attacks(s.calls), [['m', 'attack', 'a'], ['r', 'rangedAttack', 'b']]);
    const decisions = records.filter(e => e.type === 'action-decision' && e.actorId === 'r' && e.channel === 'combat');
    assert.deepEqual(decisions.map(e => e.reason), ['ranged-spillover']);
});

for (const code of [-9, undefined, '0']) test(`real runTick: only numeric accepted0 supplies capacity (${String(code)})`, t => {
    const s = setup(); s.m.returnCode = code;
    const records = tick(t, s);
    assert.equal(lastRanged(s.calls), 'a');
    const decision = records.find(e => e.type === 'action-decision' && e.actorId === 'r' && e.channel === 'combat');
    assert.equal(decision.reason, 'ranged-spillover-fallback');
});

test('real runTick: interleaved order is preserved, current/future melee never moved earlier', t => {
    const s = setup(1);
    const m2 = unit('m2', 2, 1, { attack: 1 }, s.calls), r2 = unit('r2', 0, 1, { ranged_attack: 6 }, s.calls);
    s.creeps = [s.m, s.r, m2, r2, s.a, s.b];
    tick(t, s);
    assert.deepEqual(attacks(s.calls), [['m', 'attack', 'a'], ['r', 'rangedAttack', 'a'],
        ['m2', 'attack', 'a'], ['r2', 'rangedAttack', 'b']]);
    const mixed = setup(2);
    mixed.creeps = [mixed.r, mixed.m, mixed.a, mixed.b];
    tick(t, mixed);
    assert.deepEqual(attacks(mixed.calls), [['r', 'rangedAttack', 'a'], ['m', 'attack', 'a']]);
});

test('real runTick: each new tick and match reset start with an empty budget', t => {
    const s = setup();
    tick(t, s, 50); assert.equal(lastRanged(s.calls), 'b');
    s.calls.length = 0; s.m.returnCode = -9;
    tick(t, s, 51); assert.equal(lastRanged(s.calls), 'a');
    s.calls.length = 0;
    tick(t, s, 1); assert.equal(lastRanged(s.calls), 'a');
    s.calls.length = 0; s.m.returnCode = 0;
    tick(t, s, 2); assert.equal(lastRanged(s.calls), 'b');
});

test('real executor without reporter still accounts actual returns and resets per invocation', () => {
    const s = setup(), state = observe(s);
    executeTactics(state.myCreeps, state.enemies, [], null, state);
    assert.equal(lastRanged(s.calls), 'b');
    s.calls.length = 0; s.m.returnCode = -9;
    executeTactics(state.myCreeps, state.enemies, [], null, state);
    assert.equal(lastRanged(s.calls), 'a');
});

test('real runTick: insufficient/exact/excess budgets and absent equal-range alternative', t => {
    for (const [parts, target] of [[1, 'a'], [2, 'b'], [3, 'b']]) {
        const s = setup(parts); tick(t, s); assert.equal(lastRanged(s.calls), target);
    }
    const s = setup(); s.b.x = 4;
    tick(t, s); assert.equal(lastRanged(s.calls), 'a');
});

test('real runTick: modifiers and incomplete/unknown flags retain baseline; own incoming vulnerability does not', t => {
    for (const [index, owner] of [[0, false], [1, false], [3, true], [5, true], [6, null]]) {
        const s = setup(); s.flags[index].my = owner;
        tick(t, s); assert.equal(lastRanged(s.calls), 'a');
    }
    const missing = setup(); missing.flags.pop();
    tick(t, missing); assert.equal(lastRanged(missing.calls), 'a');
    const unknown = setup(); unknown.flags[6].effectType = 'unknown';
    tick(t, unknown); assert.equal(lastRanged(unknown.calls), 'a');
    const ownVulnerability = setup(); ownVulnerability.flags[0].my = true;
    tick(t, ownVulnerability); assert.equal(lastRanged(ownVulnerability.calls), 'b');
});

test('real runTick: healing access to either target disables; unavailable friendly healing stays excluded', t => {
    for (const [x, y, expected] of [[5, 0, 'a'], [3, 6, 'a'], [7, 7, 'b']]) {
        const s = setup(); s.creeps.push(unit('enemy-healer', x, y, { heal: 1 }, s.calls, { my: false }));
        tick(t, s); assert.equal(lastRanged(s.calls), expected);
    }
    const s = setup();
    s.m.body.push({ type: 'heal', hits: 1 }); s.m.hits = 90;
    tick(t, s);
    assert.equal(lastRanged(s.calls), 'a');
    assert.ok(s.calls.some(c => c[0] === 'm' && c[1] === 'heal'));
    assert.ok(!s.calls.some(c => c[0] === 'm' && c[1] === 'attack'));
});

test('real executor: incomplete roster, stale instances and duplicate actors cannot authorize spillover', () => {
    for (const change of ['incomplete', 'stale', 'duplicate', 'body', 'size']) {
        const s = setup();
        if (change === 'duplicate') s.creeps = [s.m, ...s.creeps];
        if (change === 'stale') s.a.exists = false;
        if (change === 'body') s.m.body = Array(51).fill({ type: 'attack', hits: 1 });
        if (change === 'size') for (let i = 0; i < 13; i++) s.creeps.push(unit('extra' + i, 20 + i, 20, {}, s.calls));
        const state = observe(s);
        if (change === 'incomplete') state.creeps = state.creeps.filter(c => c !== s.m);
        executeTactics(state.myCreeps, state.enemies, state.damagedFriends, null, state);
        assert.equal(lastRanged(s.calls), 'a', change);
    }
});

test('promoted runtime policy: duplicate observations count once, ambiguous accepted replacements and overflow fall back', () => {
    const s = setup(2, 90), state = observe(s);
    const context = { ...createSpilloverContext(state, state.myCreeps, state.enemies), sequence: 3 };
    const e = { tick: 43, sequence: 1, actionId: '43:1', actorId: 'm', method: 'attack', targetId: 'a', returnCode: 0 };
    for (const prefix of [[e, e], [e, { ...e, sequence: 2, actionId: '43:2' }],
        [e, { ...e, returnCode: -9 }], [e, { ...e, sequence: 2, actionId: '43:2', targetId: 'b' }], Array(65).fill(e)]) {
        const candidate = selectSpilloverDecision(s.r, state.enemies, null, { ...context, earlierIntents: prefix });
        assert.deepEqual(actionKey(candidate), actionKey(selectCombatDecision(s.r, state.enemies, null)));
    }
});

for (const kind of ['null-part', 'sparse-body']) test(`live context rejects unknown enemy body shape (${kind})`, () => {
    const s = setup();
    s.a.body = kind === 'null-part' ? [null] : Array(1);
    const state = observe(s);
    executeTactics(state.myCreeps, state.enemies, [], null, state);
    assert.equal(lastRanged(s.calls), 'a', 'Unknown parts cannot establish absence of enemy HEAL');
});

function rangedVolley({ hitPoints = 80, alternativeHits = 1090 } = {}) {
    const calls = [];
    const shooter = (n, x, y) => unit('r' + n, x, y, { ranged_attack: 6 }, calls);
    const r1 = shooter(1, 49, 49), r2 = shooter(2, 50, 49);
    const r3 = shooter(3, 51, 49), r4 = shooter(4, 52, 49);
    const a = unit('a', 49, 52, { move: 1 }, calls, { my: false, hits: hitPoints });
    const b = unit('b', 51, 52, {}, calls, { my: false, hits: alternativeHits, hitsMax: 1200 });
    return { calls, r1, r2, r3, r4, a, b, flags: flags(), creeps: [r1, r2, r3, r4, a, b] };
}

test('real runTick: command-72 geometry shifts one covered ranged shot and adds 60 projected useful HP', t => {
    const s = rangedVolley();
    const records = tick(t, s, 72);
    assert.deepEqual(attacks(s.calls), [
        ['r1', 'rangedAttack', 'a'], ['r2', 'rangedAttack', 'a'],
        ['r3', 'rangedAttack', 'b'], ['r4', 'rangedAttack', 'a'],
    ]);
    const issued = records.filter(e => e.type === 'action-attempt' && e.method === 'rangedAttack');
    assert.ok(issued.every(e => e.returnCode === 0)); // Fixture responses, no observed HP change.
    const capped = [s.a, s.b].reduce((n, target) =>
        n + Math.min(target.hits, issued.filter(e => e.target.id === target.id).length * 60), 0);
    assert.equal(capped - s.a.hits, 60);
    assert.equal(s.a.hits, 80);
    assert.equal(s.b.hits, 1090);
});

for (const code of [-9, undefined, '0']) test(`real runTick: ranged prefix ignores ${String(code)} and can qualify later`, t => {
    const s = rangedVolley();
    s.r2.returnCode = code;
    tick(t, s, 72);
    assert.deepEqual(attacks(s.calls).map(c => c[2]), ['a', 'a', 'a', 'b']);
});

test('real runTick: a redirected rejection spends the slot and the next tick starts fresh', t => {
    const s = rangedVolley();
    s.r3.returnCode = -9;
    tick(t, s, 72);
    assert.deepEqual(attacks(s.calls).map(c => c[2]), ['a', 'a', 'b', 'a']);
    s.calls.length = 0;
    s.r1.returnCode = -9;
    s.r2.returnCode = -9;
    tick(t, s, 73);
    assert.deepEqual(attacks(s.calls).map(c => c[2]), ['a', 'a', 'a', 'a']);
});

test('real runTick: only functioning parts supply damage and the ranged prefix keeps covered HP', t => {
    const s = rangedVolley();
    s.r2.body.forEach((part, i) => { if (i !== 0) part.hits = 0; });
    tick(t, s, 72);
    assert.deepEqual(attacks(s.calls).map(c => c[2]), ['a', 'a', 'a', 'b']);
    s.calls.length = 0;
    s.r3.body.forEach(part => { part.hits = 0; });
    tick(t, s, 73);
    assert.deepEqual(attacks(s.calls).map(c => c[2]), ['a', 'a', 'a']);
});

test('real runTick: living healers on either target and active flag modifiers prevent the ranged redirect', t => {
    for (const [x, y] of [[48, 55], [54, 53], [51, 56]]) {
        const s = rangedVolley();
        s.creeps.push(unit('enemy-healer', x, y, { heal: 1 }, s.calls, { my: false }));
        tick(t, s, 72);
        assert.deepEqual(attacks(s.calls).map(c => c[2]), ['a', 'a', 'a', 'a']);
    }
    const deadPart = rangedVolley();
    const h = unit('enemy-healer', 51, 56, { heal: 1 }, deadPart.calls, { my: false });
    h.body[0].hits = 0;
    deadPart.creeps.push(h);
    tick(t, deadPart, 72);
    assert.deepEqual(attacks(deadPart.calls).map(c => c[2]), ['a', 'a', 'b', 'a']);
    for (const [index, owner] of [[5, true], [0, false], [1, false], [6, null]]) {
        const s = rangedVolley();
        s.flags[index].my = owner;
        tick(t, s, 72);
        assert.deepEqual(attacks(s.calls).map(c => c[2]), ['a', 'a', 'a', 'a']);
    }
});

test('real runTick: deterministic alternate uses only legal range and leaves capacity for later weapons', t => {
    for (const enemyOrder of ['forward', 'reverse']) {
        const s = rangedVolley({ alternativeHits: 119 });
        const c = unit('c', 53, 52, {}, s.calls, { my: false, hits: 150, hitsMax: 150 });
        const d = unit('d', 54, 52, {}, s.calls, { my: false, hits: 150, hitsMax: 150 });
        const tooFar = unit('range-four', 51, 53, {}, s.calls, { my: false });
        s.creeps.push(c, d, tooFar);
        if (enemyOrder === 'reverse') s.creeps = [...s.creeps.slice(0, 4), ...s.creeps.slice(4).reverse()];
        tick(t, s, 72);
        assert.deepEqual(attacks(s.calls).map(r => r[2]), ['a', 'a', 'c', 'a']);
    }
    const onlyFar = rangedVolley();
    onlyFar.b.y = 53;
    tick(t, onlyFar, 72);
    assert.deepEqual(attacks(onlyFar.calls).map(c => c[2]), ['a', 'a', 'a', 'a']);
});

test('real runTick: a same-actor compatible melee/ranged pair contributes both weapon slots exactly once', t => {
    const s = setup(1, 80);
    s.m.body.push(...Array.from({ length: 6 }, () => ({ type: 'ranged_attack', hits: 1 })));
    tick(t, s);
    assert.deepEqual(attacks(s.calls), [['m', 'rangedAttack', 'a'], ['m', 'attack', 'a'], ['r', 'rangedAttack', 'b']]);
});

test('accepted ranged spillover rejects ambiguous replacements, stale prefix and mass collateral', () => {
    const s = rangedVolley();
    const state = observe(s, 72);
    const context = { ...createSpilloverContext(state, state.myCreeps, state.enemies), sequence: 4 };
    const accepted = (actorId, sequence) => ({ tick: 72, sequence, actionId: '72:' + sequence,
        actorId, method: 'rangedAttack', targetId: 'a', returnCode: 0 });
    const first = accepted('r1', 0), second = accepted('r2', 1);
    const target = earlierIntents => selectSpilloverDecision(s.r3, state.enemies, null,
        { ...context, earlierIntents }).actions[0].target.id;
    assert.equal(target([first, second]), 'b');
    assert.equal(target([first, first, second]), 'b', 'One duplicate row cannot add capacity');
    assert.equal(target([first, first]), 'a');
    for (const prefix of [[first, second, accepted('r2', 2)], [first, second, { ...accepted('r2', 2), returnCode: undefined }],
        [first, { ...second, tick: 71 }], [first, { ...second, method: 'rangedMassAttack' }]]) {
        assert.equal(target(prefix), 'a');
    }
});

test('real runTick: a redirected shot needs its full capacity and an independent coverage footprint', t => {
    const tooLittle = rangedVolley({ alternativeHits: 59 });
    tooLittle.creeps = tooLittle.creeps.filter(c => c !== tooLittle.r4);
    tick(t, tooLittle, 72);
    assert.deepEqual(attacks(tooLittle.calls).map(a => a[2]), ['a', 'a', 'a']);

    const s = rangedVolley();
    s.creeps = s.creeps.filter(c => c !== s.r4);
    Object.assign(s.a, { x: 10, y: 10 });
    Object.assign(s.b, { x: 13, y: 7 });
    Object.assign(s.r1, { x: 7, y: 10 });
    Object.assign(s.r2, { x: 8, y: 10 });
    Object.assign(s.r3, { x: 10, y: 7 });
    // At (11,10), r1 would be out of range. The original r3 shot
    // preserves a projection that r2 alone cannot cover.
    tick(t, s, 72);
    assert.deepEqual(attacks(s.calls).map(a => a[2]), ['a', 'a', 'a']);
});

for (const legacyFirst of [true, false]) test(`real runTick: one ranged-backed and one melee-backed spillover coexist (legacy first: ${legacyFirst})`, t => {
    const calls = [];
    const shooter = (id, x, y) => unit(id, x, y, { ranged_attack: 6 }, calls);
    const melee = unit('m', 9, 9, { attack: 2 }, calls);
    const mr = shooter('mr', 10, 8);
    const r1 = shooter('r1', 13, 7), r2 = shooter('r2', 15, 7);
    const r3 = shooter('r3', 14, 7), r4 = shooter('r4', 14, 8);
    const enemy = (id, x, hits) => unit(id, x, 10, {}, calls, { my: false, hits, hitsMax: 1200 });
    const foes = [enemy('a', 9, 60), enemy('b', 14, 80), enemy('x', 11, 1100)];
    for (const order of [foes, foes.toReversed()]) {
        calls.length = 0;
        const friends = legacyFirst ? [melee, mr, r1, r2, r3, r4] : [melee, r1, r2, r3, r4, mr];
        const rows = tick(t, { calls, flags: flags(), creeps: [...friends, ...order] }, 72);
        assert.deepEqual(Object.fromEntries(attacks(calls).map(([id, , target]) => [id, target])),
            { m: 'a', mr: 'x', r1: 'b', r2: 'b', r3: 'x', r4: 'b' });
        assert.deepEqual(rows.filter(e => e.type === 'action-decision' && e.reason === 'ranged-spillover')
            .map(e => e.actorId), legacyFirst ? ['mr', 'r3'] : ['r3', 'mr']);
    }
});

test('real runTick: melee-backed spillover reevaluates accepted, rejected and unknown alternate capacity', t => {
    for (const [returnCode, targets] of [[0, ['b', 'c', 'b']], [-9, ['b', 'b', 'b']], [undefined, ['b', 'c', 'c']]]) {
        const s = setup();
        s.b.hits = 150;
        s.b.hitsMax = 150;
        const prior = unit('p', 3, 5, { ranged_attack: 6 }, s.calls);
        const next = unit('s', 0, 1, { ranged_attack: 6 }, s.calls);
        const c = unit('c', 3, 2, {}, s.calls, { my: false, hits: 150, hitsMax: 150 });
        prior.returnCode = returnCode;
        s.creeps = [s.m, prior, s.r, next, s.a, s.b, c];
        tick(t, s);
        assert.deepEqual(attacks(s.calls), [['m', 'attack', 'a'],
            ['p', 'rangedAttack', targets[0]], ['r', 'rangedAttack', targets[1]], ['s', 'rangedAttack', targets[2]]]);
    }
});

test('real runTick: multiple melee-backed redirects cannot overfill an exhausted alternative', t => {
    const s = setup();
    s.b.hits = 60;
    const prior = unit('p', 3, 5, { ranged_attack: 6 }, s.calls);
    const next = unit('s', 0, 1, { ranged_attack: 6 }, s.calls);
    const c = unit('c', 3, 2, {}, s.calls, { my: false, hits: 120, hitsMax: 120 });
    s.creeps = [s.m, prior, s.r, next, s.a, s.b, c];
    tick(t, s);
    assert.deepEqual(attacks(s.calls).map(a => a[2]), ['a', 'b', 'c', 'c']);
    s.calls.length = 0;
    c.hits = 59;
    tick(t, s, 44);
    assert.deepEqual(attacks(s.calls).map(a => a[2]), ['a', 'b', 'a', 'a']);
});
