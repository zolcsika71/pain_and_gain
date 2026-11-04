// Generated observations and counted body visits; these are not Arena CPU timings.
import test from 'node:test';
import assert from 'node:assert/strict';
import {presetFixture} from '../fixtures/secondary-generated-world.js';
import {localWorld} from '../fixtures/local-flag-group-world.js';
const moduleUrl = process.env.PAG_PREPARED_ROLE_MODULE ?? new URL('../../src/strategy/flag-raid-contest.js', import.meta.url).href;
const {planFlagContest} = await import(moduleUrl);
const ids = ['medic', 'bow1', 'bow2', 'guardR2'];
const cell = c => `${c.x},${c.y}`;
function world(mixed = false, shift = 0) {
    let w;
    if (mixed) w = localWorld();
    else {
        const o = presetFixture(); o.tick = 2;
        o.myCreeps.forEach((c, i) => Object.assign(c, {x: 5 + i % 4, y: 80 + Math.floor(i / 4)}));
        ids.forEach((id, i) => Object.assign(o.myCreeps.find(c => c.id === id), {x: 40 + i % 2, y: 34 + Math.floor(i / 2)}));
        o.flags.forEach(f => { f.my = true; }); o.flags.find(f => f.id === 'north').my = false;
        o.creeps = [...o.myCreeps, ...o.enemies]; w = {o, read: () => 0};
    }
    for (const c of w.o.creeps) {
        while (c.body.length < 50) c.body.push({type: 'tough', hits: 100});
        c.body = [...c.body.slice(shift), ...c.body.slice(0, shift)];
        c.hits = c.hitsMax = 5000;
    }
    w.context = {read: w.read, occupied: new Set(w.o.creeps.map(cell)), groupTravelDetour: mixed, localGroup: mixed};
    return w;
}
const frame = o => o.creeps.map(({id, x, y}) => ({id, x, y}));
function measured(w, previous = null, before = null) {
    const reads = new Map(), restore = [];
    for (const c of w.o.creeps) {
        const body = c.body; reads.set(c.id, 0); restore.push(() => { c.body = body; });
        c.body = new Proxy(body, {get(target, key, receiver) {
            if (typeof key === 'string' && /^[0-9]+$/.test(key)) reads.set(c.id, reads.get(c.id) + 1);
            return Reflect.get(target, key, receiver);
        }});
    }
    try { return {result: planFlagContest(w.o, previous, before, w.context), reads}; }
    finally { restore.forEach(f => f()); }
}
for (const mixed of [false, true]) for (const shift of [0, 11, 25, 49]) for (const active of [false, true]) {
    test(`prepared friendly roles visit each body once: mixed=${mixed}, shift=${shift}, active=${active}`, () => {
        const w = world(mixed, shift), initial = planFlagContest(w.o, null, null, w.context);
        assert.equal(initial.state?.phase, 'active'); assert.equal(initial.state.localMixed === true, mixed);
        const before = frame(w.o); if (active) w.o.tick++;
        const input = JSON.stringify(w.o), {result, reads} = measured(w, active ? initial.state : null, active ? before : null);
        assert.equal(result.state?.phase, 'active'); assert.equal(result.state.localMixed === true, mixed);
        for (const c of w.o.creeps.filter(c => !mixed || c.my)) assert.equal(reads.get(c.id), c.body.length, c.id);
        assert.equal(JSON.stringify(w.o), input);
    });
}
for (const mixed of [false, true]) for (const unavailable of ['dead', 'missing']) {
    test(`prepared roles exclude ${unavailable} bodies, mixed=${mixed}`, () => {
        const w = world(mixed), c = w.o.myCreeps.find(c => c.id === 'guardM0');
        if (unavailable === 'dead') c.hits = 0; else c.exists = false;
        const {reads} = measured(w); assert.equal(reads.get(c.id), 0);
        for (const u of w.o.creeps.filter(u => u !== c && (!mixed || u.my))) assert.equal(reads.get(u.id), u.body.length, u.id);
    });
}
for (const mixed of [false, true]) test(`unexpired cooldown still skips preparation, mixed=${mixed}`, () => {
    const w = world(mixed); w.o.tick = 3;
    const previous = {phase: 'cooldown', until: 7, ...(mixed ? {localMixed: true} : {})};
    const {result, reads} = measured(w, previous); assert.deepEqual(result.state, previous);
    assert([...reads.values()].every(n => n === 0));
});
for (const mixed of [false, true]) test(`expired cooldown builds current roles once, mixed=${mixed}`, () => {
    const w = world(mixed), {result, reads} = measured(w, {phase: 'cooldown', until: 2, ...(mixed ? {localMixed: true} : {})});
    assert.equal(result.state?.phase, 'active');
    for (const c of w.o.creeps.filter(c => !mixed || c.my)) assert.equal(reads.get(c.id), c.body.length, c.id);
});
for (const mixed of [false, true]) for (const slot of [0, 1, 2, 3]) {
    test(`destroyed off-role part still excludes active member: mixed=${mixed}, slot=${slot}`, () => {
        const w = world(mixed), first = planFlagContest(w.o, null, null, w.context), c = w.o.myCreeps.find(c => c.id === first.state.ids[slot]);
        const foreign = slot === 0 ? 'attack' : 'heal';
        Object.assign(c.body.find(p => p.type === 'tough'), {type: foreign, hits: 0}); c.hits -= 100; w.o.tick++;
        assert.equal(measured(w, first.state, frame(w.o)).result.diagnostic.reason, 'capability-or-health');
    });
}
for (const mixed of [false, true]) test(`body changes are prepared again on the next observation, mixed=${mixed}`, () => {
    const w = world(mixed), first = planFlagContest(w.o, null, null, w.context), c = w.o.myCreeps.find(c => c.id === first.state.ids[0]);
    const moves = c.body.filter(p => p.type === 'move'); moves.forEach(p => { p.hits = 0; }); c.hits = c.body.reduce((n, p) => n + p.hits, 0); w.o.tick++;
    assert.equal(measured(w, first.state, frame(w.o)).result.diagnostic.reason, 'capability-or-health');
    moves.forEach(p => { p.hits = 100; }); c.hits = c.body.reduce((n, p) => n + p.hits, 0); w.o.tick++;
    assert.equal(measured(w, first.state, frame(w.o)).result.state?.phase, 'active');
});
