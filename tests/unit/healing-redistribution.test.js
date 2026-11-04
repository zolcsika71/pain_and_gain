// Generated observations and real executor stubs only; no payload/HP resolver.
import test from 'node:test';
import assert from 'node:assert/strict';
import {world,healer,target,duplicateWorld} from '../fixtures/healing-generated-world.js';
import {runHealingTick} from '../fixtures/healing-intent-ledger-candidate.js';
import {healingOracleCases} from '../fixtures/healing-joint-cases.js';
import {jointHealingOracle,prepareJointHealingOracle} from '../fixtures/healing-joint-oracle.js';
import {planHealingRedistribution,healingRedistributionLimits} from '../fixtures/healing-redistribution-candidate.js';
import {selectHealingDecision} from '../../src/tactics/healing.js';
import {front} from '../fixtures/healing-front-world.js';

function plan(w,options){
    const before=JSON.stringify([w.friends,w.enemies,w.flags]),r=planHealingRedistribution(w,options);
    assert.equal(JSON.stringify([w.friends,w.enemies,w.flags]),before);assert.equal(r.runtimeAdmitted,false);
    assert.equal(r.accepted,null);assert.equal(r.resolved,null);
    if(r.supported){for(const [k,max]of Object.entries(healingRedistributionLimits))assert(r.work[k]<=max);
        assert(r.plan.total>=r.baseline.total);
        for(const f of r.floors){const q=r.plan.targets.find(t=>t.targetId===f.targetId);assert(q.capped>=f.baselineUseful);assert(q.planned>=f.minimumPlanned);}}
    return r;
}
async function execute(w,p,{movement=false}={}){
    const byId=new Map(w.friends.map(c=>[c.id,c])),seen=new Set();
    return runHealingTick(w,{movement,adapter:{select(c,injured){
        const a=p.plan.actions.find(a=>a.actorId===c.id),base=selectHealingDecision(c,injured);
        return {...base,action:a.method?{method:a.method,target:byId.get(a.targetId)}:null};
    },record(actorId,method,targetId){
        if(!['heal','rangedHeal'].includes(method))return;
        assert(!seen.has(actorId));seen.add(actorId);
        const a=p.plan.actions.find(a=>a.actorId===actorId);assert.equal(a.method,method);assert.equal(a.targetId,targetId);
        // Accepted capacity is measured by the independent existing reporter;
        // this fixed-plan fixture neither retries nor replans after a return.
    }}});
}
for(const mirror of [false,true])test(`healing redistribution compares25 front injury allocations mirror=${mirror}`,async()=>{
    let improved=0,legacyUncovered=0,fullyCovered=0,minimum=120;
    for(let a=0;a<5;a++)for(let b=0;b<5;b++){
        const w=front(a,b,{mirror}),p=plan(w);assert(p.supported);assert.equal(w.calls.length,0);assert(p.plan.total>=84);minimum=Math.min(minimum,p.plan.total);if(p.plan.total===120)fullyCovered++;
        if(p.plan.total>p.baseline.total)improved++;if(jointHealingOracle(w).constrained.total<120)legacyUncovered++;
        const baseline=await runHealingTick(w),candidate=await execute(w,p);
        assert.equal(candidate.total,p.plan.total);assert.equal(baseline.total,p.baseline.total);
        assert.deepEqual(candidate.calls.filter(c=>!['heal','rangedHeal'].includes(c.method)),baseline.calls.filter(c=>!['heal','rangedHeal'].includes(c.method)));
        assert.equal(new Set(candidate.calls.filter(c=>['heal','rangedHeal'].includes(c.method)).map(c=>c.actor)).size,3);
    }
    assert.equal(improved,6);assert.equal(legacyUncovered,6);assert.equal(fullyCovered,23);assert.equal(minimum,84);
});
for(const modifiers of [1,2])test(`healing redistribution accounts for heal modifiers=${modifiers}`,()=>{
    for(let a=0;a<5;a++)for(let b=0;b<5;b++){const w=front(a,b,{modifiers}),p=plan(w);assert(p.supported);
        assert(p.plan.total<=120);assert(p.plan.actions.every(a=>a.planned===a.nominal*(1-.25*modifiers)));}
});
test('healing redistribution preserves existing healer-target choices including self healing',()=>{
    const w=world([healer('h1',10,10,6,{deficit:60}),healer('h2',11,10,6),healer('h3',10,11,6),target('a',11,11,60)]),p=plan(w);
    for(const a of p.baseline.actions.filter(a=>a.targetId==='h1'))assert.deepEqual(p.plan.actions.find(b=>b.actorId===a.actorId),a);
});
test('healing redistribution preserves hybrid healing method and compatible combat through production executor',async()=>{
    const w=world([healer('h1',10,10),healer('h2',11,10),
        {id:'hybrid',x:12,y:10,parts:{move:2,heal:1,ranged_attack:1}},target('a',10,11,4),target('b',11,11,4)],
        {enemies:[{id:'e',x:13,y:11,parts:{move:1,ranged_attack:1}}]});
    const p=plan(w),base=await runHealingTick(w),candidate=await execute(w,p);
    assert.deepEqual(candidate.calls.filter(c=>c.actor==='hybrid'),base.calls.filter(c=>c.actor==='hybrid'));
});
test('healing redistribution respects adverse prior oracle cases without changing their implementation',()=>{
    for(const [name,make,expected]of healingOracleCases){const w=make(),p=plan(w);assert(p.supported,name);const legacy=jointHealingOracle(w);assert.deepEqual([legacy.baseline.total,legacy.unconstrained.total,legacy.constrained.total],[expected[0],expected[2],expected[3]],name);}
    const p=plan(duplicateWorld({enemies:[{id:'e',x:9,y:11,parts:{move:1,attack:1}}]}));
    assert.equal(p.reason,'guarded-baseline-fallback');assert.equal(p.plan.total,4);
});
test('healing redistribution full14 by14 work is bounded and issues no calls',()=>{
    const w=world([...Array.from({length:3},(_,i)=>healer('h'+i,10+i,10,1,{deficit:1})),
        ...Array.from({length:11},(_,i)=>target('t'+i,9+i%5,11+Math.floor(i/5),1))],
        {enemies:Array.from({length:14},(_,i)=>({id:'e'+i,x:70+i%7,y:70+Math.floor(i/7),parts:{move:1,ranged_attack:1}}))});
    const p=plan(w);assert(p.supported);assert.equal(p.work.assignments,3375);assert.equal(p.work.eligibilityProbes,42);assert.equal(p.work.exposureChecks,196);assert.equal(w.calls.length,0);
});
test('healing redistribution malformed or incomplete input declines without commands',()=>{
    for(const alter of [w=>w.tick=NaN,w=>w.creeps=w.creeps.slice(1),w=>w.friends=[...w.friends,w.friends[0]],
        w=>w.friends=Array(3),w=>w.flags=[],w=>w.enemies=[null]]){
        const w=duplicateWorld();alter(w);assert.equal(planHealingRedistribution(w).supported,false);assert.equal(w.calls.length,0);
    }
});
test('healing redistribution has no carry-over credit and recomputes on a fresh observation',()=>{
    const a=plan(front(2,3)),b=plan(front(2,3));assert.deepEqual(a,b);
    const healthy=world([healer('h',10,10),target('a',11,10,0)]),p=plan(healthy);assert.equal(p.plan.total,0);assert(p.plan.actions.every(a=>a.method===null));
});
test('healing redistribution retains the target-dependent failed-call counterexample without retries',async()=>{
    const w=world([healer('flexible',10,10),healer('constrained',11,10),target('a',10,11,10),target('b',7,10,9)],
        {returns:{constrained:({method,target})=>method==='heal'&&target.id==='a'?-9:0}});
    const p=plan(w);assert.equal(p.plan.total,14);const baseline=await runHealingTick(w),candidate=await execute(w,p);
    assert.equal(baseline.total,10);assert.equal(candidate.total,4);assert.equal(candidate.calls.filter(c=>['heal','rangedHeal'].includes(c.method)).length,2);
    assert.equal(w.friends.find(c=>c.id==='a').hitsMax-w.friends.find(c=>c.id==='a').hits,10);
});
test('healing redistribution canonical choice ignores irrelevant roster order and preserves execution order',()=>{
    const w=front(2,3),order=[...w.friends],a=plan(w),b=plan({...w,friends:[...w.friends].reverse(),creeps:[...w.creeps].reverse(),enemies:[...w.enemies].reverse()},
        {executionOrder:order,targets:[...w.friends].reverse()});
    assert.deepEqual(a,b);assert.deepEqual(b.plan.actions.map(a=>a.actorId),order.map(c=>c.id));
});
test('healing redistribution failure and unknown results receive no accepted credit or retry',async()=>{
    for(const rc of [-9,undefined,null,'0']){
        const w=front(2,3,{returns:{medic:rc,guardH1:rc,guardH2:rc}}),p=plan(w),r=await execute(w,p);
        assert.equal(r.total,0);assert.equal(r.calls.filter(c=>['heal','rangedHeal'].includes(c.method)).length,3);
        assert.equal(p.accepted,null);assert.equal(p.resolved,null);
    }
});
test('healing redistribution rejects a fourth healer and oversized observations before enumeration',()=>{
    const w=world(Array.from({length:4},(_,i)=>healer('h'+i,10+i,10)));
    assert.equal(plan(w).supported,false);assert.equal(w.calls.length,0);
    const bad={...duplicateWorld(),friends:Array(15).fill(null)};assert.equal(planHealingRedistribution(bad).supported,false);
});
test('healing redistribution leaves the existing movement pass unchanged',async()=>{
    const w=duplicateWorld(),p=plan(w),base=await runHealingTick(w,{movement:true}),candidate=await execute(w,p,{movement:true});
    assert.deepEqual(candidate.calls.filter(c=>['move','moveTo'].includes(c.method)),base.calls.filter(c=>['move','moveTo'].includes(c.method)));
    assert.equal(candidate.total,8);assert.equal(base.total,4);
});
test('healing redistribution exposed option descriptions cannot mutate the legacy solve',()=>{
    const problem=prepareJointHealingOracle(duplicateWorld()),before=problem.solve();
    problem.options[0][0].targetId='not-an-observed-target';problem.options[0].length=0;problem.work.eligibilityProbes=999;
    assert.deepEqual(problem.solve(),before);
});
