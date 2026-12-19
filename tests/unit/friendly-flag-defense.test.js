import test from 'node:test';
import assert from 'node:assert/strict';
import { moveCreeps, executeTactics } from '../../src/arena/execute.js';
import { range, unit } from '../fixtures/ranged-generated-world.js';

function fixture() {
    const flag = { id: 'centre', x: 10, y: 10, my: true };
    const incumbent = unit('incumbent', 10, 10, ['ranged_attack', 'move']);
    const defender = unit('defender', 11, 10, ['ranged_attack', 'move']);
    const healer = unit('healer', 10, 9, ['heal', 'move']);
    const friends = [healer, incumbent, defender], enemies = [];
    const flags = [flag];
    function tick({enabled = true, escort = null, pair = null, objectives = null, fallback = new Map()} = {}) {
        const plans = new Map();
        for (const c of friends) c.calls.length = 0;
        const spacing = { creeps: [...friends, ...enemies], flags, terrainAt: () => 0, flagDefense: enabled };
        moveCreeps(friends, enemies, flag, new Map(), fallback, escort, null,
            { decision(d) { plans.set(d.actorId, d); return null; } },
            false, pair, spacing, null, objectives);
        executeTactics(friends, enemies, friends.filter(c => c.hits < c.hitsMax));
        return plans;
    }
    return {flag, incumbent, defender, healer, friends, enemies, flags, tick};
}

const movement = c => c.calls.filter(a => a.method === 'move' || a.method === 'moveTo');
const holdReason = 'occupied-friendly-flag-support-hold';

test('a healer holds beside an occupied friendly flag while two weapons retain supported coverage', () => {
    const {flag, healer, incumbent, defender, tick, friends} = fixture();
    assert.equal(tick({enabled: false}).get(healer.id).reason, 'flag-fallback');
    assert.equal(movement(healer)[0].id, flag.id);
    for (let i = 0; i < 3; i++) {
        if (i === 1) friends.reverse();
        assert.equal(tick().get(healer.id).reason, holdReason);
        assert.deepEqual(movement(healer), []);
        assert.equal(movement(incumbent)[0].id, flag.id);
        assert.equal(movement(defender)[0].id, flag.id);
    }
});

for (const change of ['vacant', 'incapacitated', 'enemy', 'ownership', 'support-envelope']) {
    test(`flag support holding releases when the observation changes: ${change}`, () => {
        const {flag, healer, incumbent, defender, enemies, tick} = fixture();
        assert.equal(tick().get(healer.id).reason, holdReason);
        if (change === 'vacant') incumbent.x = 9;
        if (change === 'incapacitated') incumbent.body.find(p => p.type === 'move').hits = 0;
        if (change === 'enemy') enemies.push(unit('enemy', 14, 10, ['move'], {my: false}));
        if (change === 'ownership') flag.my = false;
        if (change === 'support-envelope') defender.x = 13;
        assert.equal(tick().get(healer.id).reason, 'flag-fallback');
        assert.equal(movement(healer)[0].id, flag.id);
    });
}

test('an observed retreat releases the old supporter and the new occupant is evaluated independently', () => {
    const {flag, healer, incumbent, defender, enemies, tick} = fixture();
    assert.equal(tick().get(healer.id).reason, holdReason);
    enemies.push(unit('melee-threat', 10, 11, ['attack', 'move'], {my: false}));
    assert.equal(tick().get(incumbent.id).reason, 'ranged-melee-retreat');
    assert.notEqual(tick().get(healer.id).reason, holdReason);
    enemies.length = 0;
    incumbent.x = 9;
    assert.equal(tick().get(healer.id).reason, 'flag-fallback');
    Object.assign(defender, {x: flag.x, y: flag.y});
    assert.equal(tick().get(healer.id).reason, holdReason);
});

test('simultaneous distant flags are reassessed separately when approaching enemies threaten only one', () => {
    const w = fixture();
    const second = {id: 'east', x: 30, y: 30, my: true};
    const spare = unit('east-healer', 30, 29, ['heal', 'move']);
    const guards = [unit('east-a', 30, 30, ['ranged_attack', 'move']), unit('east-b', 31, 30, ['ranged_attack', 'move'])];
    w.flags.push(second);
    w.friends.push(spare, ...guards);
    const fallback = new Map([spare, ...guards].map(c => [c.id, second]));
    assert.equal(w.tick({fallback}).get(spare.id).reason, holdReason);
    w.enemies.push(unit('approaching', 14, 10, ['move'], {my: false}));
    const plans = w.tick({fallback});
    assert.equal(plans.get(w.healer.id).reason, 'flag-fallback');
    assert.equal(plans.get(spare.id).reason, holdReason);
    w.enemies.push(unit('approaching-east', 34, 30, ['move'], {my: false}));
    assert.equal(w.tick({fallback}).get(spare.id).reason, 'flag-fallback');
});

test('an injured ally keeps healing priority and an explicit reserved step remains owned', () => {
    const {healer, defender, tick} = fixture();
    defender.hits = 40;
    assert.equal(tick().get(healer.id).reason, 'injured-ally-in-range');
    assert(healer.calls.some(call => call.method === 'heal' && call.id === defender.id));
    defender.hits = defender.hitsMax;
    const destination = {x: 11, y: 9};
    const plans = tick({objectives: new Map([[healer.id, destination]])});
    assert.equal(plans.get(healer.id).reason, 'contest-route-step');
    assert.deepEqual(movement(healer), [{method: 'move', direction: 3}]);
    assert(range(healer, destination) === 1);
});

test('a known move into the supporting cell prevents taking a new hold there', () => {
    const {healer, friends, tick} = fixture();
    const mover = unit('mover', 9, 9, ['move']);
    friends.push(mover);
    const plans = tick({objectives: new Map([[mover.id, {x: healer.x, y: healer.y}]])});
    assert.equal(plans.get(healer.id).reason, 'flag-fallback');
    assert.equal(plans.get(mover.id).reason, 'contest-route-step');
});

test('a melee incumbent retains the existing fallback even with ranged coverage nearby', () => {
    const {flag, healer, incumbent, friends, tick} = fixture();
    incumbent.body.find(p => p.type === 'ranged_attack').type = 'attack';
    friends.push(unit('second-ranged', 9, 10, ['ranged_attack', 'move']));
    assert.equal(tick().get(healer.id).reason, 'flag-fallback');
    assert.equal(movement(healer)[0].id, flag.id);
});
