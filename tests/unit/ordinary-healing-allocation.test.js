import test from 'node:test';
import assert from 'node:assert/strict';
import { executeTactics, moveCreeps } from '../../src/arena/execute.js';
import { healer, heals, world } from '../fixtures/healing-generated-world.js';
import { fixture } from '../fixtures/secondary-generated-world.js';

const wounded = (id, x, y, deficit) => ({ id, x, y, deficit, parts: { move: 6, ranged_attack: 6 } });
const rangedEnemy = (id, x, y, count) => ({ id, x, y, parts: { move: 6, ranged_attack: count } });
const attacks = w => w.calls.filter(c => !['heal', 'rangedHeal'].includes(c.method));
const original = [['h1', 'heal', 'covered'], ['h2', 'heal', 'covered'], ['h3', 'heal', 'covered']];
const reassigned = [['h1', 'heal', 'covered'], ['h2', 'heal', 'second'], ['h3', 'heal', 'covered']];

// Positions and deficits for the two ranged recipients reproduce the relevant
// command-84 geometry. A ranged foe one step outside reach contributes 50.
function competing({order = [0, 1, 2], power = [6, 6, 6], returns, additionalEnemy, secondX = 80, tie = false, modifiers = 0} = {}) {
    const healers = [healer('h1', 83, 52, power[0]), healer('h2', 81, 51, power[1]), healer('h3', 83, 51, power[2])];
    const flags = fixture().flags.map(f => ({ ...f, exists: true,
        my: f.effectType === 'eff_heal_modifier' && modifiers-- > 0 ? true : undefined }));
    return world([...order.map(i => healers[i]), wounded('covered', 82, 52, 90), wounded('second', secondX, 52, 67),
        ...(tie ? [wounded('second-a', 80, 51, 67)] : [])], {flags, returns,
        enemies: [rangedEnemy('ranged', 78, 55, 5), {id: 'melee', x: 81, y: 55, parts: {attack: 6, move: 8}},
            ...(additionalEnemy ? [additionalEnemy] : [])] });
}

function tactics(w, movers = new Set(), ordinary = true) {
    executeTactics(w.friends, w.enemies, w.friends.filter(c => c.hits < c.hitsMax),
        null, w, false, false, ordinary, movers);
    return heals(w).sort();
}

test('ordinary healers redirect one covered heal and preserve the original combat sequence', () => {
    const baseline = competing(), candidate = competing();
    assert.deepEqual(tactics(baseline, new Set(), false), original);
    assert.deepEqual(tactics(candidate), reassigned);
    assert.deepEqual(attacks(candidate), attacks(baseline));
    assert.deepEqual(heals(candidate).map(r => r[0]), ['h1', 'h3', 'h2']);
});

test('the same healer and target win across all roster permutations and target ties', () => {
    for (const order of [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]]) {
        assert.deepEqual(tactics(competing({order, tie: true})), reassigned);
    }
});

test('insufficient functioning HEAL capacity or a heal modifier keeps all original heals', () => {
    assert.deepEqual(tactics(competing({power: [5, 6, 5]})), original);
    assert.deepEqual(tactics(competing({modifiers: 1})), original);
});

test('a second source of incoming pressure keeps the concentrated allocation', () => {
    const w = competing({additionalEnemy: rangedEnemy('second-ranged', 78, 53, 2)});
    assert.deepEqual(tactics(w), original);
});

test('an original recipient with a movement attempt keeps its heal coverage', () => {
    assert.deepEqual(tactics(competing(), new Set(['covered'])), original);
});

test('a moving contributor cannot supply the stationary coverage needed for reassignment', () => {
    assert.deepEqual(tactics(competing(), new Set(['h1'])), original);
});

test('a destroyed HEAL part retains the actor’s original self-heal and supplies no reassignment credit', () => {
    const damaged = healer('h1', 83, 52, 6, {body: Array.from({length: 6}, (_, i) => ({type: 'heal', hits: i ? 100 : 0}))});
    const allies = [damaged, healer('h2', 81, 51, 6), healer('h3', 83, 51, 6),
        wounded('covered', 82, 52, 90), wounded('second', 80, 52, 67)];
    assert.deepEqual(tactics(world(allies)), [['h1', 'heal', 'h1'], ...original.slice(1)]);
});

test('an unreachable alternate and missing movement evidence preserve ordinary healing', () => {
    assert.deepEqual(tactics(competing({secondX: 72})), original);
    assert.deepEqual(tactics(competing(), null), original);
});

test('rejected and unknown cover calls never count as accepted capacity', () => {
    for (const code of [-9, undefined, null, '0', false]) {
        const w = competing({returns: {h1: code}});
        assert.deepEqual(tactics(w), original);
        assert.deepEqual(heals(w).map(r => r[0]), ['h1', 'h3', 'h2']);
    }
});

test('a failed redirect is attempted once without retrying already covered healing', () => {
    const w = competing({returns: {h2: ({target}) => target.id === 'second' ? -9 : 0}});
    assert.deepEqual(tactics(w), reassigned);
    assert.equal(heals(w).filter(r => r[0] === 'h2').length, 1);
});

test('movement collection preserves orders and enables the same pure-healer allocation', () => {
    const baseline = competing(), candidate = competing(), movers = new Set();
    for (const [w, healingMoves] of [[baseline, null], [candidate, movers]]) {
        moveCreeps(w.friends, w.enemies, w.centre, new Map(), new Map(), null, null, null, false, null,
            {creeps: w.creeps, flags: w.flags, terrainAt: () => 0, healingMoves});
    }
    assert.deepEqual(candidate.calls, baseline.calls);
    assert(!movers.has('covered'));
    assert.deepEqual(tactics(candidate, movers), reassigned);
});
