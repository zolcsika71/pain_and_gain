// Generated observations and operation counts; no Arena CPU or match simulation.
import test from 'node:test';
import assert from 'node:assert/strict';
import {planFlagContest} from '../../src/strategy/flag-raid-contest.js';
import {presetFixture} from '../fixtures/secondary-generated-world.js';

function scene() {
    const o = presetFixture(); o.tick = 2;
    o.myCreeps.forEach((c, i) => Object.assign(c, {x: 5 + i % 4, y: 80 + Math.floor(i / 4)}));
    const ids = ['medic', 'bow1', 'bow2', 'guardR2'];
    ids.forEach((id, i) => Object.assign(o.myCreeps.find(c => c.id === id), {x: 40 + i % 2, y: 34 + Math.floor(i / 2)}));
    o.flags.forEach(f => { f.my = true; });
    o.flags.find(f => f.id === 'north').my = false;
    o.creeps = [...o.myCreeps, ...o.enemies];
    return o;
}
const context = o => ({read: () => 0, occupied: new Set(o.creeps.map(c => `${c.x},${c.y}`))});

for (let shift = 0; shift < 7; shift++) {
    test(`contest preparation scans a living enemy body once, type offset=${shift}`, () => {
        const o = scene(), enemy = o.enemies[0];
        const types = ['move', 'attack', 'ranged_attack', 'heal', 'tough', 'carry', 'work'];
        const body = Array.from({length: 50}, (_, i) => ({type: types[(i + shift) % types.length], hits: [0, 1, 100][i % 3]}));
        enemy.hits = body.reduce((n, p) => n + p.hits, 0); enemy.hitsMax = body.length * 100;
        let reads = 0, arrays = 0;
        enemy.body = new Proxy(body, {get(target, key, receiver) {
            if (key === 'filter') return (...args) => { arrays++; return Array.prototype.filter.apply(receiver, args); };
            if (typeof key === 'string' && /^[0-9]+$/.test(key)) reads++;
            return Reflect.get(target, key, receiver);
        }});
        const result = planFlagContest(o, null, null, context(o));
        assert.equal(result.state?.phase, 'active');
        assert.equal(arrays, 0);
        assert.equal(reads, body.length);
    });
}

for (const attack of [0, 1, 2]) for (const ranged of [0, 1, 2]) for (const heal of [0, 1, 2]) {
    test(`numeric strength retains hybrid functioning counts: ${attack}/${ranged}/${heal}`, () => {
        const o = scene(), enemy = o.enemies[0];
        Object.assign(enemy, {x: 28, y: 18}); // Assessment radius 12; exact quiet ranged/MOVE margin 8.
        enemy.body = [{type: 'move', hits: 100}, {type: 'tough', hits: 100}];
        for (const [type, n] of [['attack', attack], ['ranged_attack', ranged], ['heal', heal]]) {
            enemy.body.push({type, hits: 0}); // Destroyed parts must contribute zero.
            for (let i = 0; i < n; i++) enemy.body.push({type, hits: i ? 100 : 1});
        }
        enemy.hits = enemy.body.reduce((n, p) => n + p.hits, 0); enemy.hitsMax = enemy.body.length * 100;
        const before = JSON.stringify(o), p = planFlagContest(o, null, null, context(o));
        // Six flags are ours: two ranged penalties and vulnerability. The enemy
        // owns one healing penalty. All three guns retain six functioning parts.
        const outgoing = 3 * 6 * 10 * (1 - 0.2 * 2);
        const incoming = (attack * 30 + ranged * 10) * 1.1;
        const healing = heal * 12 * 0.75;
        // Capturing north also removes the enemy's healing penalty.
        if (outgoing > 1.25 * (incoming + healing) && outgoing > 1.25 * (incoming + heal * 12)) {
            assert.equal(p.state?.phase, 'active');
            assert.deepEqual(p.diagnostic.strength, [outgoing, incoming, healing]);
        } else {
            assert.equal(p.state, null);
            assert.equal(p.diagnostic.reason, 'no-supported-advantage');
        }
        assert.equal(JSON.stringify(o), before);
    });
}

for (const unavailable of ['dead', 'missing']) {
    test(`contest preparation ignores ${unavailable} enemy bodies`, () => {
        const o = scene(), enemy = o.enemies[0];
        if (unavailable === 'dead') enemy.hits = 0;
        else enemy.exists = false;
        let reads = 0;
        enemy.body = new Proxy(enemy.body, {get(target, key, receiver) {
            if (typeof key === 'string' && /^[0-9]+$/.test(key)) reads++;
            return Reflect.get(target, key, receiver);
        }});
        assert.equal(planFlagContest(o, null, null, context(o)).state?.phase, 'active');
        assert.equal(reads, 0);
    });
}
