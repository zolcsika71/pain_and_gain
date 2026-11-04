// Invented observations, not a match, capture resolver or Arena CPU measurement.
import test from 'node:test';
import assert from 'node:assert/strict';
import {presetFixture} from '../fixtures/secondary-generated-world.js';
import {safety, cell, range} from '../fixtures/group-arrival-world.js';
import {planFlagContest} from '../../src/strategy/flag-raid-contest.js';

const ids = ['medic', 'bow1', 'bow2', 'guardR2'];
function world(symmetry = 0, distance = 14, options = {}) {
    const owner = Object.hasOwn(options, 'owner') ? options.owner : false;
    const o = presetFixture();
    o.myCreeps.forEach((c, i) => Object.assign(c, {x:5+i%4,y:80+Math.floor(i/4)}));
    o.enemies.forEach((c, i) => Object.assign(c, {x:90+i%4,y:90+Math.floor(i/4)}));
    const group = ids.map(id => o.myCreeps.find(c => c.id === id));
    [[30,40],[30,41],[31,40],[31,41]].forEach(([x,y],i) => Object.assign(group[i], {x,y}));
    const points = {centre:[90,90,false], north:[5,5,true], south:[90,88,false],
        east:[31+distance,40,owner], west:[92,88,false], near:[94,90,false], far:[92,90,false]};
    for (const f of o.flags) {const [x,y,my] = points[f.id]; Object.assign(f, {x,y,my});}
    const project = ({x,y}) => {
        if (symmetry & 1) [x,y] = [y,x];
        if (symmetry & 2) x = 99-x;
        if (symmetry & 4) y = 99-y;
        return {x,y};
    };
    o.creeps = [...o.myCreeps, ...o.enemies];
    for (const c of [...o.creeps, ...o.flags]) Object.assign(c, project(c));
    return {o, group, goal:o.flags.find(f => f.id === 'east'), project};
}
function plan(w, detour, previous = null, frame = null) {
    const before = JSON.stringify([w.o, previous, frame]);
    const p = planFlagContest(w.o, previous, frame, {read:() => 0,
        occupied:new Set(w.o.creeps.map(cell)), groupTravelDetour:detour});
    assert.equal(JSON.stringify([w.o, previous, frame]), before);
    safety(w.o, w.group, p.moves, () => 0, p.diagnostic);
    return p;
}

// The existing secondary-objective convention reserves one ownership observation
// and a positive scoring window before tick2000. Geometry is only a lower bound.
const boundaries = [
    {tick:2, distance:14, eligible:true},
    {tick:1984, distance:14, eligible:true},
    {tick:1985, distance:14, eligible:false},
    {tick:1990, distance:14, eligible:false},
    {tick:1997, distance:1, eligible:true},
    {tick:1998, distance:1, eligible:false},
    {tick:1998, distance:0, eligible:true},
    {tick:1999, distance:0, eligible:false},
    {tick:2000, distance:0, eligible:false},
];
test('fresh fallback rejects when travel alone would exceed the match limit', () => {
    const w = world(); w.o.tick = 1990;
    assert.equal(Math.min(...w.group.map(c => range(c, w.goal))), 14);
    assert.equal(plan(w, true).state, null);
});
for (let symmetry = 0; symmetry < 8; symmetry++) for (const detour of [false, true]) {
    test(`fresh fallback leaves a scoring window, symmetry=${symmetry}, detour=${detour}`, () => {
        for (const owner of [false, undefined]) for (const row of boundaries) {
            const w = world(symmetry, row.distance, {owner}); w.o.tick = row.tick;
            assert.equal(Math.min(...w.group.map(c => range(c, w.goal))), row.distance);
            const p = plan(w, detour), label = JSON.stringify({owner, ...row});
            if (row.eligible) {
                assert.equal(p.state?.flagId, w.goal.id, label);
                assert.deepEqual(p.state.ids, ids);
                assert.equal(p.state.started, row.tick);
                assert.equal(p.diagnostic.deadline, row.tick + 48, 'episode clock is unchanged');
            } else {
                assert.equal(p.state, null, label);
                assert.equal(p.moves.size, 0);
                assert.equal(p.diagnostic.reason, 'no-supported-advantage');
            }
        }
    });
}
test('optimistic arrival uses the closest member, including the healer', () => {
    for (const detour of [false, true]) {
        const w = world(0, 0); w.o.tick = 1998;
        Object.assign(w.group[0], {x:31,y:40});
        Object.assign(w.group[2], {x:29,y:40});
        assert(w.group.slice(1).every(c => range(c, w.goal) >= 1));
        assert.equal(plan(w, detour).state?.flagId, w.goal.id);
    }
});
test('fresh quiet high-value choices also need a remaining scoring window', () => {
    for (const detour of [false, true]) {
        const w = world(); w.o.tick = 1999;
        const high = w.o.flags.find(f => f.id === 'north');
        Object.assign(high, {x:35,y:40,my:false});
        assert.equal(plan(w, detour).state, null);
    }
});
test('an active fallback keeps its original episode near the match limit', () => {
    for (const detour of [false, true]) {
        const w = world(); w.o.tick = 1984;
        const p = plan(w, detour);
        assert.equal(p.state?.flagId, w.goal.id);
        const frame = w.o.creeps.map(c => ({id:c.id,x:c.x,y:c.y}));
        w.o.tick = 1985; // Withheld movement: fresh admission would now reject.
        const next = plan(w, detour, p.state, frame);
        assert.equal(next.state?.flagId, w.goal.id);
        assert.equal(next.state.started, 1984);
        assert.equal(next.state.stalls, 1);
        assert.equal(next.diagnostic.deadline, 2032);
    }
});
