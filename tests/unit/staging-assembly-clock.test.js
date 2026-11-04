// Generated full rosters and geometric lower bounds, not Arena outcomes.
import test from 'node:test';
import assert from 'node:assert/strict';
import {planFlagContest, validFlagContestState} from '../../src/strategy/flag-raid-contest.js';
import {planFlagRaid} from '../../src/strategy/flag-raid.js';
import {presetFixture} from '../fixtures/secondary-generated-world.js';
import {safety} from '../fixtures/group-arrival-world.js';
import {TestCostMatrix} from '../fixtures/arena-cost-matrix.js';
const ids=['medic','bow1','bow2','guardR2'];
const range=(a,b)=>Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y));
const cell=p=>`${p.x},${p.y}`;
function world({symmetry=0,dispersed=false,over=true,detour=false}={}) {
    const o=presetFixture();o.tick=2;
    o.myCreeps.forEach((c,i)=>Object.assign(c,{x:10+i%4,y:10+Math.floor(i/4)}));
    const group=ids.map(id=>o.myCreeps.find(c=>c.id===id));
    Object.assign(group[0],{x:10,y:80});
    const places=dispersed?[[10,over?65:66],[11,67],[12,68]]:[[11,80],[10,81],[11,81]];
    group.slice(1).forEach((c,i)=>Object.assign(c,{x:places[i][0],y:places[i][1]}));
    o.flags.forEach(f=>{f.my=false;});
    o.flags.find(f=>f.id==='centre').my=true;o.flags.find(f=>f.id==='south').my=true;
    const goal=o.flags.find(f=>f.id==='north');Object.assign(goal,{x:dispersed?71:over?83:82,y:80});
    o.flags.filter(f=>f.scorePerTick===3).forEach((f,i)=>Object.assign(f,{x:85+i,y:5}));
    o.enemies.forEach((c,i)=>Object.assign(c,{x:85+i%4,y:5+Math.floor(i/4)}));
    const guard=o.enemies.find(c=>c.body.some(p=>p.type==='attack'));
    Object.assign(guard,{x:goal.x,y:goal.y});let kept=false;
    for(const p of guard.body)if(p.type==='attack'){if(!kept)kept=true;else p.hits=0;}
    guard.hits=guard.body.reduce((n,p)=>n+p.hits,0);
    const project=p=>{let{x,y}=p;if(symmetry&1)[x,y]=[y,x];if(symmetry&2)x=99-x;if(symmetry&4)y=99-y;return{x,y};};
    o.creeps=[...o.myCreeps,...o.enemies];for(const p of [...o.creeps,...o.flags])Object.assign(p,project(p));
    assert.equal(new Set(o.creeps.map(cell)).size,28);
    return {o,group,goal,guard,project,context:{read:()=>0,occupied:new Set(o.creeps.map(cell)),groupTravelDetour:detour}};
}
function plan(w,previous=null,frame=null) {
    const input=JSON.stringify([w.o,previous,frame]);
    const p=planFlagContest(w.o,previous,frame,w.context);
    assert.equal(JSON.stringify([w.o,previous,frame]),input);
    safety(w.o,w.group,p.moves,()=>0,p.diagnostic);return p;
}
for(let symmetry=0;symmetry<8;symmetry++)for(const detour of [false,true])
for(const dispersed of [false,true])for(const over of [false,true]) {
    test(`fresh staging clock: symmetry=${symmetry}, detour=${detour}, dispersed=${dispersed}, over=${over}`,()=>{
        const w=world({symmetry,detour,dispersed,over}),h=w.group[0];
        const assembly=Math.max(0,...w.group.slice(1).map(c=>range(c,h)-3));
        const approach=Math.max(0,range(h,w.goal)-24);
        assert.equal(assembly+approach,over?49:48);
        // The healer holds until assembly. Even ideal one-cell displacement
        // cannot overlap that phase with its subsequent approach to range24.
        const p=plan(w);
        if(over) {assert.equal(p.state,null);assert.equal(p.diagnostic.reason,'no-supported-advantage');assert.equal(p.moves.size,0);assert.equal(p.diagnostic.work.assessments,0);}
        else {assert.equal(p.state?.mode,'stage');assert.equal(p.state.started,2);assert.equal(p.diagnostic.deadline,50);}
    });
}
for(let symmetry=0;symmetry<8;symmetry++)test(`existing staged episode retains clock and checks, symmetry=${symmetry}`,()=>{
    const w=world({symmetry}),previous={phase:'active',mode:'stage',flagId:w.goal.id,ids:ids.slice(),started:2,
        defenseStarted:null,arrivalWait:null,stalls:0,enemyHits:w.guard.hits,owner:'enemy'};
    assert(validFlagContestState(previous,2,w.o.myCreeps.map(c=>c.id),w.o.flags));w.o.tick=3;
    const p=plan(w,previous,w.o.creeps.map(({id,x,y})=>({id,x,y})));
    assert.equal(p.state?.mode,'stage');assert.equal(p.state.started,2);assert.equal(p.diagnostic.deadline,50);
});
for(const detour of [false,true]) {
    test(`opening and nondeficit gates remain, detour=${detour}`,()=>{
        const opening=world({detour});opening.o.tick=1;assert.equal(plan(opening).state,null);
        const ahead=world({detour});ahead.o.flags.filter(f=>f!==ahead.goal).forEach(f=>{f.my=true;});
        assert.equal(plan(ahead).state,null);
    });
    test(`ordinary contact remains eligible, detour=${detour}`,()=>{
        const w=world({detour});Object.assign(w.goal,w.project({x:30,y:80}));Object.assign(w.guard,{x:w.goal.x,y:w.goal.y});
        const p=plan(w);assert.equal(p.state?.mode,'contest');assert.equal(p.state.started,2);
    });
    test(`independently eligible healer remains available, detour=${detour}`,()=>{
        const w=world({detour});w.group.slice(1).forEach((c,i)=>Object.assign(c,{x:29+i,y:80}));
        Object.assign(w.o.myCreeps.find(c=>c.id==='guardH1'),{x:50,y:80});
        w.context.occupied=new Set(w.o.creeps.map(cell));
        const p=plan(w);assert.equal(p.state?.phase,'active');assert.equal(p.state.ids[0],'guardH1');
    });
}
for(const dispersed of [false,true])for(const over of [false,true])for(const detour of [false,true])
test(`public planner stages only a feasible clock: dispersed=${dispersed}, over=${over}, detour=${detour}`,()=>{
    const w=world({dispersed,over,detour});w.o.tick=1;
    const context={compatible:true,groupTravelDetour:detour,CostMatrix:TestCostMatrix,terrainAt:()=>0,
        search:()=>assert.fail('guarded scout goals must not start a native route')};
    const initial=planFlagRaid(w.o,null,context);assert.equal(initial.state.phase,'active');assert.equal(initial.state.contest,null);
    w.o.tick=2;const p=planFlagRaid(w.o,initial.state,context);assert.equal(p.state.phase,'active');
    if(over){assert.equal(p.state.contest,null);assert.equal(p.diagnostic.contest.reason,'no-supported-advantage');}
    else {assert.equal(p.state.contest.mode,'stage');assert.equal(p.state.contest.started,2);assert.equal(p.diagnostic.contest.deadline,50);}
});
