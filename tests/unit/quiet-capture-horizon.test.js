// Invented complete armies and supplied observations, not a game/capture engine.
import test from 'node:test';
import assert from 'node:assert/strict';
import {planFlagContest, validFlagContestState} from '../../src/strategy/flag-raid-contest.js';
import {presetFixture} from '../fixtures/secondary-generated-world.js';
import {safety, cell, range} from '../fixtures/group-arrival-world.js';
import {localWorld, localIds} from '../fixtures/local-flag-group-world.js';
import {adoptionFlow} from '../fixtures/opening-adoption-flow-world.js';

const ids = ['medic','bow1','bow2','guardR2'];
function world(points = 4, distance = 14, symmetry = 0, owner = false) {
    const o = presetFixture(); o.tick = 2;
    o.myCreeps.forEach((c,i) => Object.assign(c,{x:5+i%4,y:80+Math.floor(i/4)}));
    o.enemies.forEach((c,i) => Object.assign(c,{x:90+i%4,y:90+Math.floor(i/4)}));
    const group = ids.map(id => o.myCreeps.find(c => c.id === id));
    [[30,40],[30,41],[31,40],[31,41]].forEach(([x,y],i) => Object.assign(group[i],{x,y}));
    const positions = {centre:[90,90],north:[90,88],south:[92,88],east:[5,5],
        west:[94,90],near:[92,90],far:[94,88]};
    for (const f of o.flags) Object.assign(f,{x:positions[f.id][0],y:positions[f.id][1],my:f.id==='east'});
    const goal = o.flags.find(f => f.id === (points === 5 ? 'centre' : 'north'));
    Object.assign(goal,{x:31+distance,y:40,my:owner});
    const project = ({x,y}) => {
        if (symmetry & 1) [x,y] = [y,x];
        if (symmetry & 2) x = 99-x;
        if (symmetry & 4) y = 99-y;
        return {x,y};
    };
    o.creeps = [...o.myCreeps,...o.enemies];
    for (const c of [...o.creeps,...o.flags]) Object.assign(c,project(c));
    return {o,group,goal,read:() => 0,project};
}
const frame = w => w.o.creeps.map(({id,x,y}) => ({id,x,y}));
function plan(w, detour = true, previous = null, before = null, localGroup = false) {
    const original = JSON.stringify([w.o,previous,before]);
    const p = planFlagContest(w.o,previous,before,{read:w.read,
        occupied:new Set(w.o.creeps.map(cell)),groupTravelDetour:detour,localGroup});
    assert.equal(JSON.stringify([w.o,previous,before]),original);
    safety(w.o,w.group,p.moves,w.read,p.diagnostic);
    assert(validFlagContestState(p.state,w.o.tick,w.o.myCreeps.map(c => c.id),w.o.flags,localGroup));
    return p;
}
const boundaries = [
    [2,14,true],[1984,14,true],[1985,14,false],[1990,14,false],
    [1997,1,true],[1998,1,false],[1998,0,true],[1999,0,false],[2000,0,false],
];
for (let symmetry = 0; symmetry < 8; symmetry++) for (const detour of [false,true]) {
    test(`quiet high-value captures leave scoring time, symmetry=${symmetry}, detour=${detour}`, () => {
        for (const points of [4,5]) for (const owner of [false,undefined]) for (const [tick,distance,eligible] of boundaries) {
            const w = world(points,distance,symmetry,owner); w.o.tick = tick;
            assert.equal(Math.min(...w.group.map(c => range(c,w.goal))),distance);
            const p = plan(w,detour), label = JSON.stringify({points,owner,tick,distance});
            if (eligible) {
                assert.equal(p.state?.flagId,w.goal.id,label);
                assert.deepEqual(p.state.ids,ids);
                assert.equal(p.diagnostic.deadline,tick+48);
            } else {
                assert.equal(p.state,null,label); assert.equal(p.moves.size,0);
            }
        }
    });
}
test('local mixed capture uses the closest member, including its melee unit', () => {
    for (let symmetry = 0; symmetry < 8; symmetry++) for (const eligible of [true,false]) {
        const w = localWorld({symmetry}); w.group = localIds.map(id => w.o.myCreeps.find(c => c.id===id));
        const closest = Math.min(...w.group.map(c => range(c,w.goal)));
        assert.equal(closest,9); assert.equal(range(w.group[3],w.goal),closest);
        assert(w.group.slice(0,3).every(c => range(c,w.goal)>closest));
        w.o.tick = 2000-closest-(eligible ? 2 : 1);
        const p = plan(w,true,null,null,true);
        if (eligible) {
            assert.equal(p.state?.flagId,w.goal.id); assert.equal(p.state.localMixed,true);
            assert.deepEqual(p.state.ids,localIds);
        } else {assert.equal(p.state,null); assert.equal(p.moves.size,0);}
    }
});
test('a closest healer can still reach a quiet high-value flag before the limit', () => {
    for (const points of [4,5]) {
        const w = world(points,0); w.o.tick = 1998;
        Object.assign(w.group[0],{x:31,y:40}); Object.assign(w.group[2],{x:29,y:40});
        assert(w.group.slice(1).every(c => range(c,w.goal)>0));
        assert.equal(plan(w).state?.flagId,w.goal.id);
    }
});
test('guarded contact and staging keep their existing admission at the boundary', () => {
    for (const distance of [14,44]) for (const detour of [false,true]) {
        const w = world(4,distance); w.o.tick = 1999;
        Object.assign(w.o.enemies.find(c => c.id==='foe1'),{x:w.goal.x+5,y:w.goal.y});
        const p = plan(w,detour);
        assert.equal(p.state?.flagId,w.goal.id);
        assert.equal(p.state.mode,distance===14 ? 'contest' : 'stage');
    }
});
test('already-owned local defense needs no new capture scoring window', () => {
    for (const detour of [false,true]) {
        const w = world(4,0,0,true); w.o.tick = 1999;
        w.o.flags.forEach(f => {f.my=true;});
        const previous = {phase:'cooldown',until:1999,defendedFlagId:w.goal.id};
        assert(validFlagContestState(previous,1998,w.o.myCreeps.map(c => c.id),w.o.flags));
        const p = plan(w,detour,previous,frame(w));
        assert.equal(p.state?.flagId,w.goal.id); assert.equal(p.state.defenseStarted,1999);
        assert.equal(p.diagnostic.deadline,2047);
    }
});
test('active high-value capture retains its original clock across the fresh-admission boundary', () => {
    for (const detour of [false,true]) {
        const w = world(); w.o.tick = 1984;
        const first = plan(w,detour),before = frame(w); w.o.tick = 1985;
        const next = plan(w,detour,first.state,before);
        assert.equal(next.state?.flagId,w.goal.id); assert.equal(next.state.started,1984);
        assert.equal(next.state.stalls,1); assert.equal(next.diagnostic.deadline,2032);
    }
});
test('actual consecutive loop rejects a fresh quiet capture after the scoring window closes', async t => {
    const scene = world(),w = await adoptionFlow(t,{opening:false,probe:false,adoption:false,
        configurationOverrides:{flagRaidExperiment:true,raidGroupTravelDetourExperiment:true},configure(w) {
            for (const c of w.spacing.creeps) Object.assign(c,structuredClone(scene.o.creeps.find(s => s.id===c.id)));
            for (const f of w.flags) Object.assign(f,scene.o.flags.find(s => s.id===f.id));
            w.flags.find(f => f.id===scene.goal.id).my = true;
            w.spacing.terrainAt = () => 0; w.distinct();
        }});
    w.searchPath = () => ({path:[],incomplete:true,ops:0});
    // Withhold movement and supply the ownership change; no engine is resolved.
    for (let tick = 1; tick <= 1999; tick++) {
        if (tick===1999) w.flags.find(f => f.id===scene.goal.id).my = false;
        w.step(tick);
        assert.equal(w.game.flagRaid.phase,'active');
        assert(!w.game.flagRaid.contest?.members,`unexpected fresh group at tick${tick}`);
    }
    assert.equal(w.game.flagRaid.contest?.reason,'no-supported-advantage');
});
