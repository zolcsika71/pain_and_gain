// Generated state/observation boundary checks; no historical payload or client.
import test from 'node:test';
import assert from 'node:assert/strict';
import {validFlagContestState} from '../../src/strategy/flag-raid-contest.js';
import {planFlagRaid} from '../../src/strategy/flag-raid.js';
import {presetFixture} from '../fixtures/secondary-generated-world.js';
import {TestCostMatrix} from '../fixtures/arena-cost-matrix.js';

const ids = ['medic', 'bow1', 'bow2', 'guardR2'];
function state(kind) {
    return {phase: 'active', mode: 'travel', flagId: 'north', ids: ids.slice(),
        started: 1, defenseStarted: kind === 'defense' ? 2 : null,
        arrivalWait: kind === 'capture' ? 49 : null, stalls: 0, enemyHits: 0,
        owner: kind === 'defense' ? 'own' : 'enemy'};
}
const previousTick = kind => kind === 'capture' ? 49 : kind === 'defense' ? 3 : 2;
const invalid = [
    ['BigInt', () => 1n], ['Symbol', () => Symbol('invalid-start')],
    ['throwing coercion', () => ({[Symbol.toPrimitive]() { throw Error('unexpected timer coercion'); }})],
    ['null', () => null], ['missing', () => undefined], ['string', () => '1'],
    ['array', () => [1]], ['NaN', () => NaN], ['infinity', () => Infinity],
    ['fraction', () => 1.5], ['negative', () => -1], ['zero', () => 0],
    ['future', () => 2001], ['unsafe integer', () => Number.MAX_SAFE_INTEGER + 1],
];
for (const kind of ['travel', 'capture', 'defense']) {
    for (const [label, make] of invalid) test(`${kind} rejects ${label} start without throwing`, () => {
        const o = presetFixture(), s = state(kind); s.started = make();
        assert.equal(validFlagContestState(s, previousTick(kind), o.myCreeps.map(c => c.id), o.flags), false);
    });
    test(`${kind} does not coerce a numeric-looking start object`, () => {
        const o = presetFixture(), s = state(kind); let conversions = 0;
        s.started = {[Symbol.toPrimitive]() { conversions++; return 1; }};
        assert.equal(validFlagContestState(s, previousTick(kind), o.myCreeps.map(c => c.id), o.flags), false);
        assert.equal(conversions, 0);
    });
}

for (const [label, make] of invalid) test(`public planner holds and reports invalid state for ${label} start`, () => {
    const o = presetFixture(); o.tick = 1; o.creeps = [...o.myCreeps, ...o.enemies];
    let queries = 0, terrain = 0;
    const context = {compatible: true, CostMatrix: TestCostMatrix,
        search: () => { queries++; return {path: [], incomplete: true, ops: 0}; },
        terrainAt: () => { terrain++; return 0; }};
    const initial = planFlagRaid(o, null, context); assert.equal(initial.state.phase, 'active');
    const previous = {...initial.state, contest: state('travel')}; previous.contest.started = make();
    o.tick = 2; queries = terrain = 0;
    const next = planFlagRaid(o, previous, context);
    assert.equal(next.state.phase, 'finished'); assert.equal(next.state.reason, 'state-unavailable');
    assert.equal(next.diagnostic.reason, 'state-unavailable'); assert.equal(next.diagnostic.contest, undefined);
    assert.equal(next.moves.size, 14); assert([...next.moves.values()].every(p => p === null));
    assert.equal(queries, 0); assert.equal(terrain, 0);
});

test('valid travel, capture confirmation and defense clocks retain exact boundaries', () => {
    const o = presetFixture(), roster = o.myCreeps.map(c => c.id);
    const valid = (s, tick) => validFlagContestState(s, tick, roster, o.flags);
    const travel = state('travel');
    assert(valid(travel, 1)); assert(valid(travel, 48)); assert.equal(valid(travel, 49), false);
    const capture = state('capture');
    assert(valid(capture, 49)); assert.equal(valid(capture, 48), false); assert.equal(valid(capture, 50), false);
    const defense = state('defense');
    assert(valid(defense, 2)); assert(valid(defense, 49)); assert.equal(valid(defense, 50), false);
    assert.equal(valid({...defense, defenseStarted: 51}, 51), false);
    assert(valid({...travel, mode: 'stage', started: 2}, 2));
    assert(valid({...travel, localMixed: true}, 2) === false); // Feature permission remains required.
    assert(validFlagContestState({...travel, localMixed: true}, 2, roster, o.flags, true));
});
