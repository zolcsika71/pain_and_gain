// Generated observations; diagnostic resource counters, not Arena CPU.
import test from 'node:test';
import assert from 'node:assert/strict';
import {presetFixture} from '../fixtures/secondary-generated-world.js';
import {TestCostMatrix} from '../fixtures/arena-cost-matrix.js';
import {planFlagContest,validFlagContestState} from '../../src/strategy/flag-raid-contest.js';
import {planFlagRaid} from '../../src/strategy/flag-raid.js';
const ids=['medic','bow1','bow2','guardR2'];
const cell=p=>`${p.x},${p.y}`;
function scene({tick=6,mixed=false,dead=false,changed=false,detour=true,local=true}={}){
    const o=presetFixture();o.tick=tick;o.creeps=[...o.myCreeps,...o.enemies];
    if(dead){const c=o.myCreeps.find(c=>c.id==='guardM0');c.hits=0;c.body.forEach(p=>{p.hits=0;});}
    if(changed){o.flags.find(f=>f.id==='east').my=true;o.flags.find(f=>f.id==='west').my=undefined;}
    const previous={phase:'cooldown',until:10,ids:mixed?['medic','bow1','bow2','blade']:ids,
        stalledFlagId:'north',defendedFlagId:'centre',...(mixed?{localMixed:true}:{})};
    return{o,previous,context:{read:()=>0,occupied:new Set(o.creeps.filter(c=>c.hits>0).map(cell)),groupTravelDetour:detour,localGroup:local}};
}
function measured(w,planner=planFlagContest){
    const stats={bodyArrays:0,partReads:0},restore=[];
    for(const c of w.o.creeps){const original=c.body;restore.push(()=>{c.body=original;});
        c.body=new Proxy(original,{get(target,key,receiver){
            if(key==='filter')return(...args)=>{stats.bodyArrays++;return Array.prototype.filter.apply(receiver,args);};
            if(typeof key==='string'&&/^[0-9]+$/.test(key))stats.partReads++;
            return Reflect.get(target,key,receiver);
        }});
    }
    try{return{plan:planner(w.o,w.previous,w.frame??null,w.context),stats};}
    finally{restore.forEach(f=>f());}
}
for(const tick of[6,7,8,9])for(const mixed of[false,true])for(const dead of[false,true]){
    test(`cooldown skips unused strength preparation, tick=${tick}, mixed=${mixed}, dead=${dead}`,()=>{
        const changed=tick%2===0,w=scene({tick,mixed,dead,changed}),before=JSON.stringify([w.o,w.previous]);let terrain=0;w.context.read=()=>{terrain++;return 0;};
        assert(validFlagContestState(w.previous,tick-1,w.o.myCreeps.map(c=>c.id),w.o.flags,true));
        const {plan:p,stats}=measured(w);
        assert.equal(stats.bodyArrays,0);assert.equal(stats.partReads,0);
        assert.equal(terrain,0);assert.deepEqual(p.state,w.previous);assert.notStrictEqual(p.state,w.previous);
        assert.equal(p.moves.size,0);assert.equal(p.diagnostic.phase,'cooldown');assert.equal(p.diagnostic.reason,'recovery');
        assert.deepEqual(p.diagnostic.income,changed?[8,14]:[5,17]);
        assert.deepEqual(p.diagnostic.work,{assessments:0,neighbours:0,supportPairs:0,withdrawalSubsets:0});
        assert.equal(JSON.stringify([w.o,w.previous]),before);
    });
}
test('mixed disable retains priority over cooldown and skips unused preparation',()=>{
    for(const[detour,local]of[[false,false],[false,true],[true,false]]){
        const w=scene({mixed:true,detour,local}),{plan:p,stats}=measured(w);
        assert.equal(p.diagnostic.reason,'local-group-disabled');assert.equal(p.state.until,11);
        assert.equal(p.state.localMixed,true);assert.equal(stats.bodyArrays,0);assert.equal(stats.partReads,0);
    }
});
test('cooldown expiry still builds current capability and admission data',()=>{
    const w=scene({tick:10}),{plan:p,stats}=measured(w);
    assert(stats.partReads>0);assert.equal(stats.bodyArrays,0);assert.equal(p.state?.phase,'active');assert.equal(p.state.started,10);
    assert(p.diagnostic.work.assessments>0);assert.equal(p.diagnostic.deadline,58);
});
test('public planner still validates current observations before cooldown',()=>{
    const o=presetFixture();o.tick=1;o.creeps=[...o.myCreeps,...o.enemies];
    const context={compatible:true,search:()=>({path:[],incomplete:true,ops:0}),CostMatrix:TestCostMatrix,terrainAt:()=>0};
    const first=planFlagRaid(o,null,context);assert.equal(first.state?.phase,'active');
    const previous={...first.state,contest:{phase:'cooldown',until:6,ids}};
    o.tick=2;o.enemies[0].body[0].hits=NaN;
    const next=planFlagRaid(o,previous,context);assert.equal(next.diagnostic.reason,'observation-unavailable');
});
