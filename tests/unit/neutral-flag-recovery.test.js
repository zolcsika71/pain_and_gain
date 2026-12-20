import test from 'node:test';
import assert from 'node:assert/strict';
import { moveCreeps } from '../../src/arena/execute.js';
import * as movement from '../../src/tactics/movement.js';
import { range, unit } from '../fixtures/ranged-generated-world.js';

function fixture() {
    // Match 6ae0a7a791848cad25eaa134 at command 11. Keep the healer,
    // neutral flag, occupied progress cell and uneven local congestion.
    const healer = unit('healer_1', 86, 82, ['heal', 'move']);
    const melee = unit('melee_1', 85, 81, ['attack', 'move']);
    const scouts = [unit('scout_1', 87, 80, ['move']), unit('scout_2', 87, 82, ['move'])];
    const ranged = [unit('ranged_1', 85, 83, ['ranged_attack', 'move']),
        unit('ranged_2', 84, 82, ['ranged_attack', 'move'])];
    const flag = { id: 'neutral-flag', x: 85, y: 49, my: undefined };
    const friends = [healer, melee, ...scouts, ...ranged];
    const enemies = [];
    const spacing = { creeps: [...friends], terrainAt: () => 0, flags: [flag],
        healerRecovery: { tick: 7, history: new Map(), flagHistory: new Map() } };
    const tick = ({ elapsed = 1, escort = null, pair = null } = {}) => {
        spacing.healerRecovery.tick += elapsed;
        healer.calls.length = 0;
        moveCreeps(friends, enemies, spacing.flags[0], new Map(), new Map(),
            escort, null, null, false, pair, spacing);
        assert.equal(healer.calls.length, 1);
        return healer.calls[0];
    };
    const ordinary = () => ({ method: 'moveTo', id: spacing.flags[0].id, x: spacing.flags[0].x, y: spacing.flags[0].y });
    const wait = () => { for (let i = 0; i < 3; i++) assert.deepEqual(tick(), ordinary()); };
    return { healer, melee, flag, friends, enemies, spacing, tick, ordinary, wait };
}

test('a neutral-flag witness can probe a free step after three accepted stationary moveTo commands', () => {
    const { healer, tick, ordinary, wait } = fixture();
    wait();
    assert.deepEqual(tick(), { method: 'move', direction: 2 });
    assert.deepEqual([healer.x, healer.y], [86, 82]);
    Object.assign(healer, { x: 87, y: 81 });
    assert.deepEqual(tick(), ordinary());
});

for (const result of [0, -11]) test(`one neutral-flag probe per stationary spell with direct return ${result}`, () => {
    const { healer, tick, ordinary, wait } = fixture();
    wait();
    healer.moveResult = result;
    assert.equal(tick().method, 'move');
    for (let i = 0; i < 6; i++) assert.deepEqual(tick(), ordinary());
});

for (const reason of ['fatigue', 'observation gap', 'objective change', 'rejected command']) {
    test(`neutral-flag stall evidence resets on ${reason}`, () => {
        const { healer, flag, spacing, tick, ordinary, wait } = fixture();
        wait();
        if (reason === 'fatigue') healer.fatigue = 1;
        if (reason === 'objective change') spacing.flags[0] = { ...flag, id: 'different-flag' };
        if (reason === 'rejected command') {
            // Restart the observation stream, then interleave an actual rejection.
            assert.deepEqual(tick({ elapsed: 2 }), ordinary());
            const moveTo = healer.moveTo;
            healer.moveTo = target => { moveTo(target); return -11; };
            assert.deepEqual(tick(), ordinary());
            healer.moveTo = moveTo;
        } else {
            assert.deepEqual(tick({ elapsed: reason === 'observation gap' ? 2 : 1 }), ordinary());
        }
        healer.fatigue = 0;
        const accepted = reason === 'fatigue' || reason === 'rejected command' ? 0 : 1;
        for (let i = accepted; i < 3; i++) assert.deepEqual(tick(), ordinary());
        assert.equal(tick().method, 'move');
    });
}

for (const block of ['owned flag', 'occupied flag', 'terrain', 'weapon reach', 'armed ally contact']) {
    test(`repeated neutral-flag fallback keeps its ordinary command under ${block}`, () => {
        const { flag, friends, enemies, spacing, tick, ordinary, wait } = fixture();
        wait();
        if (block === 'owned flag') flag.my = true;
        if (block === 'occupied flag') {
            const owner = unit('on-flag', flag.x, flag.y, ['move']);
            friends.push(owner);
            spacing.creeps.push(owner);
        }
        if (block === 'terrain') spacing.terrainAt = () => 1;
        if (block === 'weapon reach') {
            const enemy = unit('weapon', 86, 78, ['ranged_attack', 'move'], { my: false });
            enemies.push(enemy);
            spacing.creeps.push(enemy);
        }
        if (block === 'armed ally contact') {
            const supported = unit('rear-support', 86, 85, ['ranged_attack', 'move']);
            friends.push(supported);
            spacing.creeps.push(supported);
        }
        assert.deepEqual(tick(), ordinary());
    });
}

test('neutral-flag recovery leaves a paired destination reserved', () => {
    const { healer, melee, spacing, tick, wait } = fixture();
    wait();
    Object.assign(melee, { x: 88, y: 81 });
    spacing.terrainAt = p => range(p, { x: 87, y: 81 }) === 0 ? 0 : 1;
    const pair = { context: { leaderId: melee.id }, moves: new Map([
        [melee.id, { target: { x: 87, y: 81 }, reason: 'pair-leader-step' }],
    ]) };
    assert.equal(tick({ pair }).method, 'moveTo');
    assert.equal(healer.calls[0].id, spacing.flags[0].id);
});

test('an escort command keeps ownership and interrupts the ordinary flag sequence', () => {
    const { healer, melee, tick, ordinary, wait } = fixture();
    wait();
    assert.deepEqual(tick({ escort: { healerId: healer.id, allyId: melee.id, ally: melee, mode: 'move-attempt' } }),
        { method: 'moveTo', id: melee.id, x: melee.x, y: melee.y });
    for (let i = 0; i < 3; i++) assert.deepEqual(tick(), ordinary());
    assert.equal(tick().method, 'move');
});

test('flag recovery reserves the final retargeted pressure retreat even when its method is moveTo', () => {
    const { healer, flag, friends, spacing } = fixture();
    const peer = unit('retreating-healer', 88, 81, ['heal', 'move']);
    const changed = { x: 87, y: 81 };
    const original = { method: 'moveTo', plan: { reason: 'flag-fallback', target: flag, targetKind: 'score-flag' } };
    const retreat = { method: 'moveTo', plan: {
        reason: 'healer-pressure-retreat', target: changed, targetKind: 'position',
    } };
    const plans = new Map([[healer.id, original], [peer.id, retreat]]);
    const observed = new Map([[healer.id, { flag, misses: 3, probed: false }]]);
    friends.push(peer);
    spacing.creeps.push(peer);
    spacing.reserved = new Set(['87,80']); // The initial retreat candidate changed during coordination.
    spacing.terrainAt = p => range(p, changed) === 0 ? 0 : 1;
    movement.recoverNeutralFlagSteps(friends, [], plans, spacing, observed, new Set());
    assert.equal(plans.get(healer.id), original);
    assert.equal(plans.get(peer.id), retreat);
});

test('two stalled ordinary healers cannot both claim the same available cell', () => {
    const open = { x: 11, y: 10 };
    const a = unit('a', 10, 9, ['heal', 'move']);
    const b = unit('b', 10, 11, ['heal', 'move']);
    const flag = { id: 'neutral', x: 15, y: 10 };
    const spacing = { creeps: [a, b], terrainAt: p => range(p, open) === 0 ? 0 : 1, flags: [flag],
        healerRecovery: { tick: 0, history: new Map(), flagHistory: new Map() } };
    for (let tick = 1; tick <= 4; tick++) {
        spacing.healerRecovery.tick = tick;
        for (const h of [a, b]) h.calls.length = 0;
        moveCreeps([b, a], [], flag, new Map(), new Map(), null, null, null, false, null, spacing);
        assert.equal(a.calls[0].method, tick === 4 ? 'move' : 'moveTo');
        assert.equal(b.calls[0].method, 'moveTo');
    }
});
