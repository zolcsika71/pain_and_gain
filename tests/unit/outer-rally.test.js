import test from 'node:test';
import assert from 'node:assert/strict';
import {planOuterRally} from '../../src/strategy/outer-rally.js';
import {presetFixture} from '../fixtures/secondary-generated-world.js';
import {adoptionFlow} from '../fixtures/opening-adoption-flow-world.js';
import * as config from '../../src/config.js';
function arrange(w){
    const birth=presetFixture();
    for(const c of w.myCreeps){const b=birth.myCreeps.find(b=>b.id===c.id);Object.assign(c,{x:10+b.x-38,y:10+b.y-38});}
    for(const f of w.flags)f.my=undefined;
    const positions={centre:[49,49],east:[60,25],west:[25,60],north:[80,10],south:[10,80],near:[10,30],far:[80,65]};
    for(const f of w.flags)[f.x,f.y]=positions[f.id];
    w.tick=1;return w;
}
const observation=()=>arrange(presetFixture());

test('outer rally is default off and does not alter escort',()=>{
    assert.equal(config.outerRallyExperiment,false);assert.equal(config.oneHealerEscortExperiment,true);
});
test('an observed whole-army arrival advantage selects one outer flag without changing inputs',()=>{
    const w=observation(),before=JSON.stringify(w),p=planOuterRally(w,null,true);
    assert.equal(p.flag.id,'near');assert.equal(p.state.phase,'travel');assert.equal(JSON.stringify(w),before);
});
test('rally is geometric under rotation, actor renaming and flag order changes',()=>{
    const w=observation(),p=planOuterRally(w,null,true),turned=structuredClone(w);
    for(const c of [...turned.myCreeps,...turned.enemies,...turned.flags]){[c.x,c.y]=[99-c.y,c.x];c.id='renamed-'+c.id;}
    turned.flags.reverse();turned.myCreeps.reverse();turned.enemies.reverse();
    const q=planOuterRally(turned,null,true);assert.equal(q.flag.id,'renamed-'+p.flag.id);
});
test('capture retains the same rally without stacking territory penalties or chasing new flags',()=>{
    const w=observation(),p=planOuterRally(w,null,true);w.tick=2;w.flags.find(f=>f.id===p.flag.id).my=true;
    const q=planOuterRally(w,p.state,true);assert.equal(q.flag.id,p.flag.id);assert.equal(q.state.phase,'holding');
    w.tick=3;w.flags.find(f=>f.id===p.flag.id).my=false;
    const lost=planOuterRally(w,q.state,true);assert.equal(lost.flag,null);assert.equal(lost.state.reason,'target-changed');
    w.tick=4;assert.equal(planOuterRally(w,lost.state,true).flag,null);
});
test('late, incomplete, invalid-effect and unknown/incompatible observations decline',()=>{
    for(const change of [w=>w.tick=2,w=>w.myCreeps.pop(),w=>w.flags[0].effectType='__proto__',w=>w.flags[1].scorePerTick=99]){
        const w=observation();change(w);assert.equal(planOuterRally(w,null,true).flag,null);
    }
    assert.equal(planOuterRally(observation()).flag,null);
});
test('no army arrival advantage cannot manufacture a distant safe objective',()=>{
    const w=observation();w.enemies.forEach((c,i)=>Object.assign(c,{x:10+i%4,y:27+Math.floor(i/4)}));
    assert.equal(planOuterRally(w,null,true).state.reason,'no-arrival-advantage');
});
test('real-loop configuration changes the existing fallback goal with no search, ownership or extra movement pass',async t=>{
    const w=await adoptionFlow(t,{opening:false,probe:false,adoption:false,configurationOverrides:{outerRallyExperiment:true},configure:arrange});
    w.searchPath=()=>{throw Error('Rally must not request routes');};w.step(1);
    assert.equal(w.game.selectedFlagId,'near');assert.equal(w.game.twoWing,undefined);assert.equal(w.game.secondaryObjective,undefined);
    const movement=w.logs.filter(r=>r.type==='action-decision'&&r.channel==='movement');
    assert.equal(movement.length,14);assert(movement.every(r=>r.reason==='flag-fallback'));
    assert(movement.flatMap(r=>r.actions).every(a=>a.target.id==='near'));
    for(const c of w.myCreeps)assert(w.calls.filter(a=>a.id===c.id&&['move','moveTo'].includes(a.method)).length<=1);
    w.flags.find(f=>f.id==='near').my=true;w.step(2);assert.equal(w.game.selectedFlagId,'near');
});
test('active rally and opening reject before opening route work',async t=>{
    const w=await adoptionFlow(t,{opening:true,probe:false,adoption:false,configurationOverrides:{outerRallyExperiment:true},configure:arrange});
    w.step(1);assert.equal(w.game.selectedFlagId,'centre');assert.equal(w.requests.length,0);
    assert.equal(w.d.phase,'finished');
});
