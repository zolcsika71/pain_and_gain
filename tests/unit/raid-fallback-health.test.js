// Generated invalid-value faults; no Arena/client or historical payload access.
import test from 'node:test';
import assert from 'node:assert/strict';
import {presetFixture} from '../fixtures/secondary-generated-world.js';
const moduleUrl = process.env.PAG_FALLBACK_MODULE ?? new URL('../../src/strategy/flag-raid.js', import.meta.url).href;
const {planFlagRaid} = await import(moduleUrl);
const variants = [
    ['symbol', () => Symbol('unknown-hp')], ['bigint', () => 100n], ['negative bigint', () => -1n],
    ['numeric string', () => '100'], ['zero string', () => '0'], ['nonnumeric string', () => 'unknown'],
    ['true', () => true], ['false', () => false], ['null', () => null], ['undefined', () => undefined],
    ['NaN', () => NaN], ['Infinity', () => Infinity], ['negative Infinity', () => -Infinity],
    ['boxed number', () => new Number(100)], ['plain object', () => ({})],
    ['throwing coercion', count => ({[Symbol.toPrimitive]() { count(); throw Error('HP must not be coerced'); }})],
];
function world() { const o = presetFixture(); o.tick = 1; o.creeps = [...o.myCreeps, ...o.enemies]; return o; }
for (const [name, make] of variants) for (const phase of ['observation', 'incompatible', 'tick', 'finished']) {
    test(`fallback owns a hold without coercing ${name}, phase=${phase}`, () => {
        const o = world(); let coercions = 0, calls = 0;
        const value = make(() => { coercions++; }), actor = o.myCreeps[0]; actor.hits = value;
        const context = {compatible: phase !== 'incompatible', search: () => { calls++; throw Error('unexpected search'); },
            terrainAt: () => { calls++; throw Error('unexpected terrain'); }, CostMatrix: class { constructor() { calls++; throw Error('unexpected matrix'); } }};
        if (phase === 'tick') o.tick = 0;
        const previous = phase === 'finished' ? {phase: 'finished', reason: 'supplied-terminal', lastTick: 1} : null;
        let p; assert.doesNotThrow(() => { p = planFlagRaid(o, previous, context); });
        assert.equal(p.state.phase, 'finished');
        const reason = phase === 'observation' ? 'observation-unavailable' : phase === 'incompatible' ? 'incompatible-configuration' : phase === 'tick' ? 'tick-unavailable' : 'supplied-terminal';
        assert.equal(p.diagnostic.reason, reason); if (previous) assert.strictEqual(p.state, previous);
        assert.equal(p.moves.size, 14); for (const c of o.myCreeps) { assert(p.moves.has(c.id), c.id); assert.equal(p.moves.get(c.id), null); }
        assert.equal(p.diagnostic.ownedMask, 16383); assert.equal(p.diagnostic.evadingMask, 0);
        assert(Object.values(p.diagnostic.work).every(n => n === 0));
        assert.equal(calls, 0); assert.equal(coercions, 0); assert.strictEqual(actor.hits, value);
    });
}
for (const hp of [0, -1, -0.5, 0.5, 1, 1200]) test(`finite HP keeps existing fallback classification: ${hp}`, () => {
    const o = world(), actor = o.myCreeps[0]; actor.hits = hp;
    const p = planFlagRaid(o, null, {compatible: false});
    assert.equal(p.moves.has(actor.id), hp > 0); assert.equal(p.moves.size, hp > 0 ? 14 : 13);
    assert([...p.moves.values()].every(v => v === null));
});
test('nonexistent actor remains excluded even with unknown health', () => {
    const o = world(), actor = o.myCreeps[0]; actor.exists = false; actor.hits = Symbol('absent');
    const p = planFlagRaid(o, null, {compatible: false}); assert(!p.moves.has(actor.id)); assert.equal(p.moves.size, 13);
});
for (const id of ['', null, Symbol('invalid-id')]) test(`invalid identity remains excluded: ${typeof id}`, () => {
    const o = world(); o.myCreeps[0].id = id; o.myCreeps[0].hits = Symbol('unknown');
    const p = planFlagRaid(o, null, {compatible: false}); assert.equal(p.moves.size, 13); assert(!p.moves.has(id));
});
test('oversized fallback roster remains bounded to no owned actors', () => {
    const o = world(); o.myCreeps.push({...o.myCreeps[0], id: 'extra', hits: Symbol('unknown')});
    const p = planFlagRaid(o, null, {compatible: false}); assert.equal(p.moves.size, 0);
});
