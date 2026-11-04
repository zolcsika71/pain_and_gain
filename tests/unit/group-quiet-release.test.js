// Invented quiet-release geometry, not the Geodafence replay or a damage model.
import test from 'node:test';
import assert from 'node:assert/strict';
import {planFlagRaid, flagRaidLimits} from '../../src/strategy/flag-raid.js';
import {presetFixture} from '../fixtures/secondary-generated-world.js';
import {TestCostMatrix} from '../fixtures/arena-cost-matrix.js';

const ids = ['medic', 'bow1', 'bow2', 'guardR2'];
const range = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
const cell = p => `${p.x},${p.y}`;
const transforms = [p => p, p => ({x: 99-p.x, y:p.y}),
    p => ({x:p.x, y:99-p.y}), p => ({x:99-p.x, y:99-p.y})];
function world(transform) {
    const w = presetFixture(); w.tick = 1;
    w.myCreeps.forEach((c, i) => Object.assign(c, {x:10+i%4, y:75+Math.floor(i/4)}));
    [[40,40],[43,39],[43,40],[43,41]].forEach(([x,y], i) =>
        Object.assign(w.myCreeps.find(c => c.id === ids[i]), {x,y}));
    w.flags.forEach(f => {f.my = true;});
    Object.assign(w.flags.find(f => f.id === 'east'), {x:70,y:40,my:undefined});
    Object.assign(w.flags.find(f => f.id === 'west'), {x:10,y:40,my:undefined});
    // No scout destination is excluded from the army without a validated route.
    w.myCreeps.filter(c => c.id.startsWith('scout')).forEach(c => {c.fatigue = 1;});
    for (const c of [...w.myCreeps, ...w.enemies, ...w.flags]) Object.assign(c, transform({x:c.x,y:c.y}));
    w.creeps = [...w.myCreeps, ...w.enemies];
    const context = {compatible:true, CostMatrix:TestCostMatrix, terrainAt:() => 0,
        search:() => ({path:[],incomplete:true,ops:0})};
    w.plan = state => planFlagRaid(w, state, context);
    w.group = ids.map(id => w.myCreeps.find(c => c.id === id));
    const initial = w.plan(null); assert.equal(initial.state.phase, 'active');
    // Valid generated cooldown input, not a claim that this is a live state.
    initial.state.contest = {phase:'cooldown',until:6,ids:ids.slice()};
    w.tick = 2; return {w, previous:initial.state};
}
function failures(group, moves) {
    const failed = [];
    for (let mask=0;mask<16;mask++) {
        const ps = group.map((c,i) => mask & (1<<i) ? moves.get(c.id) ?? c : c);
        if (ps.slice(1).some(c => range(c, ps[0]) > 3)) failed.push(mask);
    }
    return failed;
}
function safe(w, moves) {
    const steps = [...moves].filter(([,p]) => p);
    assert.equal(new Set(steps.map(([,p]) => cell(p))).size, steps.length);
    for (const [id,p] of steps) {
        const c = w.myCreeps.find(c => c.id === id);
        assert.equal(range(c,p),1); assert(!c.fatigue);
        assert(!w.creeps.some(c => cell(c) === cell(p)));
    }
}
function margin(w, p) {
    const has = (c, type) => c.body.some(b => b.type === type && b.hits > 0);
    return Math.min(...w.enemies.filter(c => has(c,'attack') || has(c,'ranged_attack'))
        .map(c => range(p,c) - (has(c,'ranged_attack') ? 3 : 1) - (has(c,'move') ? 1 : 0)));
}
// Test-only subset feasibility oracle. It is deliberately NOT wired into runtime:
// the obstructed control below demonstrates the unresolved zero-progress case.
function quietSubset(group, moves) {
    let best = null, count = 0;
    for (let mask=0;mask<16;mask++) {
        const selected = new Map(group.map((c,i) => [c.id,mask & (1<<i) ? moves.get(c.id) : null]));
        if (failures(group,selected).length) continue;
        const moving = [...selected.values()].filter(Boolean).length;
        if (moving > count) {best=selected;count=moving;}
    }
    return {moves:best ?? new Map(group.map(c => [c.id,null])), moving:count};
}

for (const [symmetry,transform] of transforms.entries()) {
    test(`quiet cooldown releases supported membership before ordinary travel, mirror=${symmetry}`, () => {
        const {w,previous} = world(transform), p = w.plan(previous);
        assert.equal(p.state.phase,'active'); assert.equal(p.state.contest.phase,'cooldown');
        assert.equal(p.state.contest.until,6); assert.equal(p.state.contest.ids,undefined);
        assert.equal(previous.contest.ids.length,4, 'input state remains unchanged');
        assert(w.group.every(c => margin(w,c) >= 8 && margin(w,p.moves.get(c.id) ?? c) >= 8));
        assert(failures(w.group,p.moves).length > 0, 'independent legal steps can lose healer access');
        safe(w,p.moves);
        for (const [k,v] of Object.entries(p.diagnostic.work))
            assert(v <= (k === 'ops' ? flagRaidLimits.queries * flagRaidLimits.maxOps : flagRaidLimits[k]), k);
        const candidate = quietSubset(w.group,p.moves);
        assert(candidate.moving > 0); assert.deepEqual(failures(w.group,candidate.moves),[]);
        for (const [id,destination] of candidate.moves)
            if (destination) assert.deepEqual(destination, p.moves.get(id));
        safe(w,candidate.moves);
    });
    test(`supported subset alone cannot guarantee quiet handoff progress, mirror=${symmetry}`, () => {
        const {w} = world(transform), healer=w.group[0], gun=w.group[1];
        const direction = Math.sign(gun.x-healer.x);
        // Declared blocked healer exit: only an outward gun step is available.
        const ordinary = new Map(w.group.map(c => [c.id,null]));
        ordinary.set(gun.id,{x:gun.x+direction,y:gun.y});
        safe(w,ordinary); assert(failures(w.group,ordinary).length > 0);
        const candidate=quietSubset(w.group,ordinary);
        assert.equal(candidate.moving,0); assert.deepEqual(failures(w.group,candidate.moves),[]);
        // Releasing the unchanged ordinary proposal at any fixed expiry restores
        // the same support loss. More holding is not a solution to the geometry.
        assert(failures(w.group,ordinary).length > 0);
    });
}
