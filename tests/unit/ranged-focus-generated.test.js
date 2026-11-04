// Invented observations only. No replay, resolved damage or movement simulator.
import test from 'node:test';
import assert from 'node:assert/strict';
import {executeTactics} from '../../src/arena/execute.js';
import * as combat from '../../src/tactics/combat.js';
import * as config from '../../src/config.js';
import {buildId} from '../../src/debug/build-id.js';
import {validActionDecision,summarizeDiagnosticCoverage} from '../../tools/replay-logs.js';
import {presetFixture} from '../fixtures/secondary-generated-world.js';
import {adoptionFlow} from '../fixtures/opening-adoption-flow-world.js';
const distance=(a,b)=>Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y));
const guns=['bow1','bow2','guardR0'];
function arrange(w,mirror=false){
    w.tick=1;w.calls=[];
    w.flags.forEach(f=>Object.assign(f,{exists:true,my:f.scorePerTick===3}));
    w.myCreeps.forEach((c,i)=>Object.assign(c,{x:80+i%4,y:70+Math.floor(i/4)}));
    guns.forEach((id,i)=>Object.assign(w.myCreeps.find(c=>c.id===id),{x:40,y:39+2*i}));
    w.enemies.forEach((c,i)=>Object.assign(c,{x:90+i%4,y:80+Math.floor(i/4)}));
    for(let i=0;i<3;i++)Object.assign(w.enemies[i],{id:['a','b','c'][i],x:43,y:39+2*i});
    w.creeps=[...w.myCreeps,...w.enemies];
    if(mirror)for(const c of [...w.creeps,...w.flags])Object.assign(c,{x:99-c.x,y:99-c.y});
    for(const c of w.creeps){
        c.getRangeTo=function(p){return distance(this,p);};
        for(const method of ['attack','rangedAttack','heal','rangedHeal'])c[method]=target=>{w.calls.push({id:c.id,method,target:target.id});return w.returnCode??0;};
    }
    w.damagedFriends=w.myCreeps.filter(c=>c.hits<c.hitsMax);return w;
}
const world=(mirror=false)=>arrange(presetFixture(),mirror);
const shots=w=>w.calls.filter(c=>guns.includes(c.id)&&c.method==='rangedAttack').map(c=>[c.id,c.target]);
for(const mirror of [false,true])test(`ranged focus executor concentrates existing shots without adding calls mirror=${mirror}`,()=>{
    const w=world(mirror);executeTactics(w.myCreeps,w.enemies,[],null,w);
    assert.deepEqual(shots(w),[['bow1','a'],['bow2','a'],['guardR0','b']]);w.calls=[];
    executeTactics(w.myCreeps,w.enemies,[],null,w,true);
    assert.deepEqual(shots(w),guns.map(id=>[id,'b']));
    assert(w.calls.every(c=>!['move','moveTo'].includes(c.method)));
    assert.equal(w.calls.filter(c=>c.method==='rangedAttack').length,3);
});
const focus=w=>combat.planRangedFocus(w,w.myCreeps,w.enemies,w.damagedFriends);
test('ranged focus default is off and a false executor option retains exact baseline calls',()=>{
    assert.equal(config.raidRangedFocusExperiment,false);assert.equal(config.flagRaidExperiment,false);assert.equal(config.oneHealerEscortExperiment,true);
    const w=world();executeTactics(w.myCreeps,w.enemies,[],null,w);const before=w.calls;w.calls=[];
    executeTactics(w.myCreeps,w.enemies,[],null,w,false);assert.deepEqual(w.calls,before);
});
test('ranged focus counts functioning ranged parts and prioritizes a healer only on equal participation',()=>{
    const w=world();assert.equal(focus(w).target.id,'b');
    for(const p of w.myCreeps.find(c=>c.id==='guardR0').body)if(p.type==='ranged_attack')p.hits=0;
    const r=focus(w);assert.equal(r.target.id,'a');assert.equal(r.participants.length,2);
});
test('ranged focus ties by remaining HP then stable ID and is independent of roster iteration',()=>{
    const w=world();for(const c of w.myCreeps.filter(c=>guns.includes(c.id)))c.y=41;
    for(const e of w.enemies.slice(0,3))e.body=[{type:'move',hits:100},{type:'ranged_attack',hits:100}];
    w.enemies[2].hits=100;assert.equal(focus(w).target.id,'c');w.enemies[1].hits=100;
    assert.equal(focus(w).target.id,'b');w.myCreeps.reverse();w.enemies.reverse();w.creeps=[...w.myCreeps,...w.enemies];assert.equal(focus(w).target.id,'b');
});
test('ranged focus excludes ranged-healing shooters and preserves the actual healing choice',()=>{
    const w=world(),a=w.myCreeps.find(c=>c.id==='bow1'),b=w.myCreeps.find(c=>c.id==='bow2');
    a.body.push({type:'heal',hits:100});b.hits-=100;w.damagedFriends=[b];
    assert(!focus(w).participants.includes(a));executeTactics(w.myCreeps,w.enemies,w.damagedFriends,null,w,true);
    assert(w.calls.some(c=>c.id===a.id&&c.method==='rangedHeal'&&c.target===b.id));assert(!w.calls.some(c=>c.id===a.id&&c.method==='rangedAttack'));
});
test('ranged focus permits direct self-heal with ranged fire and preserves mixed melee targeting',()=>{
    for(const healing of [false,true]){
        const w=world(),a=w.myCreeps.find(c=>c.id==='bow1');w.enemies[0].x=41;
        a.body.push({type:'attack',hits:100});if(healing){a.body.push({type:'heal',hits:100});a.hits-=100;w.damagedFriends=[a];}
        executeTactics(w.myCreeps,w.enemies,w.damagedFriends,null,w,true);
        assert(w.calls.some(c=>c.id===a.id&&c.method==='rangedAttack'&&c.target==='b'));
        assert.equal(w.calls.some(c=>c.id===a.id&&c.method==='attack'&&c.target==='a'),!healing);
        assert.equal(w.calls.some(c=>c.id===a.id&&c.method==='heal'&&c.target===a.id),healing);
    }
});
test('ranged focus leaves disconnected shooters on their original in-range target',()=>{
    const w=world(),lone=w.myCreeps.find(c=>c.id==='guardR1');Object.assign(lone,{x:60,y:60});Object.assign(w.enemies[3],{x:61,y:60});
    const base=combat.selectCombatDecision(lone,w.enemies,null);executeTactics(w.myCreeps,w.enemies,[],null,w,true);
    assert(w.calls.some(c=>c.id===lone.id&&c.method==='rangedAttack'&&c.target===base.actions[0].target.id));
    assert.deepEqual(shots(w),guns.map(id=>[id,'b']));
});
test('ranged focus declines a single shooter and never invents a current-range action',()=>{
    const w=world();for(const c of w.myCreeps)if(c.id!=='bow1')for(const p of c.body)if(p.type==='ranged_attack')p.hits=0;
    assert.equal(focus(w).target,null);executeTactics(w.myCreeps,w.enemies,[],null,w,true);assert.deepEqual(shots(w),[['bow1','a']]);
});
test('ranged focus recomputes after target loss and never treats command returns as damage',()=>{
    const w=world();w.returnCode=-9;executeTactics(w.myCreeps,w.enemies,[],null,w,true);assert.deepEqual(shots(w),guns.map(id=>[id,'b']));
    w.calls=[];w.tick++;w.enemies.find(c=>c.id==='b').hits=0;w.enemies=w.enemies.filter(c=>c.hits>0);
    executeTactics(w.myCreeps,w.enemies,[],null,w,true);assert(!shots(w).some(([,id])=>id==='b'));
    assert(w.enemies.every(c=>c.hits===c.hitsMax));
});
test('ranged focus validates complete identity-bound inputs and falls back on malformed observations',()=>{
    for(const alter of [w=>w.tick=NaN,w=>w.creeps=[...w.creeps,w.creeps[0]],w=>w.creeps[0].body=[null],
        w=>w.creeps[0].body=Array(2),w=>w.creeps[0].x=100,w=>w.creeps[0].exists=false,w=>w.creeps[0].body[0].hits=101,
        w=>w.myCreeps=w.myCreeps.map(c=>({...c})),w=>w.enemies=w.enemies.slice(1),w=>w.damagedFriends=[w.myCreeps[0]],
        w=>w.myCreeps=Array(14),w=>w.creeps[0].my='yes']){
        const w=world();alter(w);assert.equal(focus(w).target,null);
    }
});
test('ranged focus bounds all14 by14 comparisons without mutation or extra API calls',()=>{
    const w=world();for(const c of w.myCreeps)c.body=[{type:'move',hits:100},{type:'ranged_attack',hits:100}];
    const before=JSON.stringify(w);const r=focus(w);assert.equal(r.work.pairChecks,196);assert.equal(r.work.healingSelections,14);
    assert.deepEqual(r.work,combat.rangedFocusLimits);assert.equal(JSON.stringify(w),before);assert.equal(w.calls.length,0);
});
async function flow(t,options={}){
    const w=await adoptionFlow(t,{opening:false,probe:false,adoption:false,configurationOverrides:{flagRaidExperiment:true,raidRangedFocusExperiment:true,...options},configure:arrange});
    w.searchPath=()=>({path:[],ops:0,incomplete:true});return w;
}
test('ranged focus real-loop configuration reaches the production policy and preserves movement and healing',async t=>{
    const baseline=await flow(t,{raidRangedFocusExperiment:false});baseline.step(1);
    const originalMoves=baseline.calls.filter(c=>['move','moveTo'].includes(c.method));
    const originalHealing=baseline.calls.filter(c=>['heal','rangedHeal'].includes(c.method));
    const candidate=await flow(t);candidate.step(1);
    assert.equal(candidate.game.flagRaid.phase,'active');assert.deepEqual(shots(candidate),guns.map(id=>[id,'b']));
    assert.deepEqual(candidate.calls.filter(c=>['move','moveTo'].includes(c.method)),originalMoves);
    assert.deepEqual(candidate.calls.filter(c=>['heal','rangedHeal'].includes(c.method)),originalHealing);
    const decisions=candidate.logs.filter(r=>r.type==='action-decision'&&r.reason==='ranged-focus');assert.equal(decisions.length,3);
    assert(decisions.every(r=>r.channel==='combat'&&r.actions.length===1));
    assert(decisions.every(validActionDecision));assert.equal(candidate.game.buildId,buildId);
    const coverage=summarizeDiagnosticCoverage(candidate.logs.filter(r=>r.type==='game-state').map(JSON.stringify),
        candidate.logs.filter(r=>r.recordId).map(entry=>({entry,key:entry.recordId})));
    assert.deepEqual(coverage.completeTicks,[1]);assert.deepEqual(coverage.gaps,[]);assert.deepEqual(coverage.correlationIssues,[]);
});
for(const options of [{flagRaidExperiment:false},{raidRangedFocusExperiment:null},{raidRangedFocusExperiment:'yes'},
    {openingDeploymentExperiment:true},{twoWingExperiment:true},{outerRallyExperiment:true}])test(`ranged focus rejects incompatible config before route work ${JSON.stringify(options)}`,async t=>{
    const w=await flow(t,options);let searches=0;w.searchPath=()=>{searches++;throw Error('unexpected route');};w.step(1);
    assert.equal(w.game.flagRaid.reason,'incompatible-configuration');assert.equal(searches,0);
    assert(!w.logs.some(r=>r.reason==='ranged-focus'));assert(!w.calls.some(c=>['move','moveTo'].includes(c.method)));
});
test('ranged focus preserves accepted-intent spillover instead of retargeting covered enemies',()=>{
    const w=world();w.flags.forEach(f=>f.my=undefined);
    Object.assign(w.enemies[0],{x:43,y:41,hits:1});Object.assign(w.enemies[1],{x:43,y:39});Object.assign(w.enemies[2],{x:90,y:90});
    for(const e of w.enemies.slice(0,3))e.body=[{type:'move',hits:100},{type:'ranged_attack',hits:100}];
    const melee=w.myCreeps.find(c=>c.id==='guardM0');Object.assign(melee,{x:42,y:41});
    w.myCreeps=[melee,...w.myCreeps.filter(c=>c!==melee)];w.creeps=[...w.myCreeps,...w.enemies];
    assert.equal(focus(w).target.id,'a');executeTactics(w.myCreeps,w.enemies,[],null,w,true);
    assert.equal(shots(w).find(([id])=>id==='bow1')[1],'b');assert.equal(shots(w).find(([id])=>id==='bow2')[1],'b');
});
