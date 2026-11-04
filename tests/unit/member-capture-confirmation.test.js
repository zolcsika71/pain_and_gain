// Generated complete rosters and declared boundary observations, not an engine.
import test from 'node:test';
import assert from 'node:assert/strict';
import {planFlagContest, validFlagContestState} from '../../src/strategy/flag-raid-contest.js';
import {presetFixture} from '../fixtures/secondary-generated-world.js';
import {safety, cell, range} from '../fixtures/group-arrival-world.js';

const ids = ['medic', 'bow1', 'bow2', 'guardR2'];
function world(symmetry = 0, capturer = 0) {
    const o = presetFixture(); o.tick = 2;
    o.myCreeps.forEach((c,i) => Object.assign(c, {x:5+i%4,y:80+Math.floor(i/4)}));
    o.enemies.forEach((c,i) => Object.assign(c, {x:90+i%4,y:90+Math.floor(i/4)}));
    const points = {centre:[90,90,false],north:[5,5,true],south:[90,88,false],
        east:[45,40,false],west:[92,88,false],near:[94,90,false],far:[92,90,false]};
    for (const f of o.flags) {const [x,y,my] = points[f.id]; Object.assign(f, {x,y,my});}
    const group = ids.map(id => o.myCreeps.find(c => c.id === id));
    const offsets = [[0,0],[1,0],[0,1],[1,1]];
    [offsets[0], offsets[capturer]] = [offsets[capturer], offsets[0]];
    group.forEach((c,i) => Object.assign(c, {x:45+offsets[i][0],y:40+offsets[i][1]}));
    const project = ({x,y}) => {
        if (symmetry & 1) [x,y] = [y,x];
        if (symmetry & 2) x = 99-x;
        if (symmetry & 4) y = 99-y;
        return {x,y};
    };
    o.creeps = [...o.myCreeps, ...o.enemies];
    for (const c of [...o.creeps, ...o.flags]) Object.assign(c, project(c));
    return {o,group,goal:o.flags.find(f => f.id === 'east'),project};
}
const frame = w => w.o.creeps.map(({id,x,y}) => ({id,x,y}));
const retained = w => ({phase:'active',mode:'travel',flagId:w.goal.id,ids:ids.slice(),started:2,
    defenseStarted:null,arrivalWait:null,stalls:0,enemyHits:0,owner:'enemy'});
function plan(w, previous, before, detour) {
    assert(validFlagContestState(previous, w.o.tick-1, w.o.myCreeps.map(c => c.id), w.o.flags));
    const input = JSON.stringify([w.o,previous,before]);
    const p = planFlagContest(w.o,previous,before,{read:() => 0,
        occupied:new Set(w.o.creeps.map(cell)),groupTravelDetour:detour});
    assert.equal(JSON.stringify([w.o,previous,before]), input);
    safety(w.o,w.group,p.moves,() => 0,p.diagnostic);
    assert(validFlagContestState(p.state,w.o.tick,w.o.myCreeps.map(c => c.id),w.o.flags));
    return p;
}

for (let symmetry = 0; symmetry < 8; symmetry++) for (const detour of [false,true]) {
    test(`any group member earns only one confirmation hold, symmetry=${symmetry}, detour=${detour}`, () => {
        for (let capturer = 0; capturer < 4; capturer++) for (const confirmed of [false,true]) {
            const w = world(symmetry,capturer); w.o.tick = 50;
            assert.equal(range(w.group[capturer],w.goal),0);
            assert(w.group.filter((_,i) => i!==capturer).every(c => range(c,w.goal)>0));
            // A valid retained episode and final-step observation are supplied.
            // No intervening route or successful capture is reconstructed.
            const before = frame(w);
            const origin = w.project({x:0,y:0}),delta = w.project({x:1,y:1});
            for (const c of before.filter(c => ids.includes(c.id))) {
                c.x += delta.x-origin.x; c.y += delta.y-origin.y;
            }
            const p = plan(w,retained(w),before,detour);
            assert.equal(p.diagnostic.phase,'capture-pending');
            assert.equal(p.state.started,2); assert.equal(p.state.arrivalWait,50);
            assert.equal(p.state.defenseStarted,null); assert.equal(p.diagnostic.deadline,51);
            assert.equal(p.moves.size,4); assert([...p.moves.values()].every(p => p===null));
            w.o.tick = 51; w.goal.my = confirmed;
            const next = plan(w,p.state,frame(w),detour);
            if (confirmed) {
                assert.equal(next.state.started,2); assert.equal(next.state.defenseStarted,51);
                assert.equal(next.state.arrivalWait,null); assert.equal(next.diagnostic.deadline,99);
            } else {
                assert.equal(next.diagnostic.reason,'capture-unconfirmed');
                assert.equal(next.moves.size,0); assert.equal(next.state.until,56);
            }
        }
    });
}
test('real controller proposals can put a healer on the flag while weapons are fatigued', () => {
    for (const detour of [false,true]) {
        const w = world(); w.o.tick = 49;
        [[44,40],[43,39],[44,39],[43,40]].forEach(([x,y],i) => Object.assign(w.group[i],{x,y}));
        // A lost MOVE part permits residual fatigue on plain terrain while
        // retaining the original health threshold, role and five working MOVE.
        w.group.slice(1).forEach(c => {
            c.body.find(p => p.type==='move').hits=0; c.hits-=100; c.fatigue=2;
        });
        Object.assign(w.o.enemies.find(c => c.id==='foe1'),{x:50,y:40});
        const s = {...retained(w),mode:'contest'},before = frame(w);
        const approach = plan(w,s,before,detour);
        assert.deepEqual(approach.moves.get(ids[0]),{x:w.goal.x,y:w.goal.y});
        assert(w.group.slice(1).every(c => approach.moves.get(c.id)===null));
        const observed = frame(w);
        Object.assign(w.group[0],approach.moves.get(ids[0])); // Declared displacement.
        w.group.slice(1).forEach(c => {c.fatigue=0;}); // Supplied next observation.
        w.o.tick = 50;
        assert(w.group.slice(1).every(c => range(c,w.goal)>0));
        assert.equal(plan(w,approach.state,observed,detour).diagnostic.phase,'capture-pending');
    }
});
test('an outside scout cannot grant an off-target group extra time', () => {
    const w = world(); w.o.tick = 50;
    w.group.forEach(c => {c.x -= 2;});
    Object.assign(w.o.myCreeps.find(c => c.id==='scout1'),{x:w.goal.x,y:w.goal.y});
    const before = frame(w);
    const p = plan(w,retained(w),before,true);
    assert.equal(p.diagnostic.reason,'deadline'); assert.equal(p.moves.size,0);
});
test('healer standing on the flag never bypasses health or pressure gates', () => {
    for (const fault of ['health','pressure']) {
        const w = world(); w.o.tick = 50;
        if (fault==='health') for (const part of w.group[0].body.slice(0,3)) {
            part.hits=0; w.group[0].hits-=100;
        }
        else Object.assign(w.o.enemies.find(c => c.id==='foe1'),{x:49,y:40});
        const before = frame(w);
        const p = plan(w,retained(w),before,true);
        assert.equal(p.diagnostic.reason,fault==='health'?'capability-or-health':'unsafe-assembly');
        assert.equal(p.moves.size,0);
    }
});
