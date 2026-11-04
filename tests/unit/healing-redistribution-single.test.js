import test from 'node:test';
import assert from 'node:assert/strict';
import {world,healer,target,duplicateWorld,heals} from '../fixtures/healing-generated-world.js';
import {front} from '../fixtures/healing-front-world.js';
import {healingOracleCases} from '../fixtures/healing-joint-cases.js';
import {planHealingRedistribution,planSingleHealingRedistribution,prepareSingleHealingRedistribution,healingSingleChangeLimits} from '../fixtures/healing-redistribution-candidate.js';
import {runRedistributedHealingTick,runSingleHealingTick,healingSingleExecutionLimits} from '../fixtures/healing-redistribution-executable.js';
import {runHealingTick} from '../fixtures/healing-intent-ledger-candidate.js';
const verify=(r,reference)=>{
    assert(r.supported);assert.equal(r.runtimeAdmitted,false);assert.equal(r.accepted,null);assert.equal(r.resolved,null);
    assert.deepEqual(r.floors,reference.floors);assert.deepEqual(r.baseline,reference.baseline);
    assert(r.plan.total>=r.baseline.total);assert(r.plan.total<=reference.plan.total);assert(r.work.assignments<=43);
    assert(r.plan.actions.filter((a,i)=>a.targetId!==r.baseline.actions[i].targetId||a.method!==r.baseline.actions[i].method).length<=1);
    for(const f of r.floors){const a=r.plan.targets.find(a=>a.targetId===f.targetId);assert(a.capped>=f.baselineUseful);assert(a.planned>=f.minimumPlanned);}
};
for(const mirror of [false,true])test(`single-change healing retains all25 guarded front results mirror=${mirror}`,async()=>{
    let improved=0,full=0;
    for(let a=0;a<5;a++)for(let b=0;b<5;b++){
        const w=front(a,b,{mirror}),before=JSON.stringify(w.friends),reference=planHealingRedistribution(w),r=planSingleHealingRedistribution(w);verify(r,reference);
        assert.equal(r.plan.total,reference.plan.total);if(r.plan.total>r.baseline.total)improved++;if(r.plan.total===120)full++;
        const actual=await runSingleHealingTick(w);assert.equal(actual.total,r.plan.total);assert.equal(actual.total,actual.accepted.total);assert.equal(actual.solves.length,1);
        assert.equal(JSON.stringify(w.friends),before);
    }
    assert.equal(improved,6);assert.equal(full,23);
});
for(const modifiers of [1,2])test(`single-change healing retains guards with modifier count=${modifiers}`,()=>{
    for(let a=0;a<5;a++)for(let b=0;b<5;b++){
        const w=front(a,b,{modifiers});verify(planSingleHealingRedistribution(w),planHealingRedistribution(w));
    }
});
test('single-change healing reports the deliberate two-redirect optimum loss',async()=>{
    const w=world([healer('h1',10,10),healer('h2',11,10),healer('h3',10,12),target('a',10,11,4),target('b',11,11,4),target('c',12,11,4)]);
    const r=planSingleHealingRedistribution(w),reference=planHealingRedistribution(w);verify(r,reference);
    assert.equal(r.baseline.total,4);assert.equal(r.plan.total,8);assert.equal(reference.plan.total,12);
    assert.equal((await runSingleHealingTick(w)).total,8);assert.equal((await runRedistributedHealingTick(w)).total,12);
});
test('single-change healing bounds initial and failed residual enumeration at43 plus29 plus15',async()=>{
    const cells=[];for(let y=9;y<=12;y++)for(let x=9;x<=12;x++)cells.push([x,y]);
    const w=world(cells.slice(0,14).map(([x,y],i)=>i<3?healer('h'+i,x,y,1,{deficit:1}):target('t'+i,x,y,1)),
        {returns:{h0:-9,h1:undefined,h2:-9},enemies:Array.from({length:14},(_,i)=>({id:'e'+i,x:70+i%7,y:70+Math.floor(i/7),parts:{move:1,ranged_attack:1}}))});
    const reference=planHealingRedistribution(w),p=planSingleHealingRedistribution(w);verify(p,reference);
    assert.equal(reference.work.assignments,3375);assert.equal(p.work.assignments,43);
    assert.equal(p.work.eligibilityProbes,42);assert.equal(p.work.exposureChecks,196);
    const r=await runSingleHealingTick(w);assert.deepEqual(r.solves.map(s=>s.work.assignments),[43,29,15]);assert.equal(r.work.assignments,87);assert.equal(r.total,0);
    assert(r.solves.every(s=>s.work.assignments===s.combinations));assert.equal(new Set(heals(r).map(a=>a[0])).size,3);
    assert.deepEqual(healingSingleChangeLimits,{assignments:43,eligibilityProbes:42,exposureChecks:196,searches:0});
    assert.deepEqual(healingSingleExecutionLimits,{solves:3,assignments:87,eligibilityProbes:42,exposureChecks:196,searches:0});
});
test('single-change healing preserves the early recovery and irreversible late failure',async()=>{
    const w=world([healer('flexible',10,10),healer('constrained',11,10),target('a',10,11,10),target('b',7,10,9)],{returns:{constrained:-9}});
    const late=await runSingleHealingTick(w);assert.equal(late.total,4);assert.equal(late.solves.length,1);
    const order=[w.friends[1],w.friends[0],...w.friends.slice(2)],early=await runSingleHealingTick(w,{order});
    assert.equal(early.total,10);assert.deepEqual(early.solves.map(s=>s.remainingHealers),[2,1]);assert.deepEqual(heals(early),[['constrained','heal','a'],['flexible','heal','a']]);
    assert.equal(late.accepted.total,late.total);assert.equal(early.accepted.total,early.total);
});
test('single-change healing retains guarded baseline and fixed original floors after failures',async()=>{
    const w=duplicateWorld({returns:{h1:-9},enemies:[{id:'e',x:9,y:11,parts:{move:1,attack:1}}]}),r=await runSingleHealingTick(w);
    assert.equal(r.exposureFloor.a,24);assert.equal(r.solves[1].plan,null);assert.equal(r.solves[1].reason,'no-feasible-single-change');
    assert.deepEqual(r.solves[0].floors,r.solves[1].floors);assert.equal(r.shortfalls.find(f=>f.targetId==='a').acceptedNominal,12);
    assert.deepEqual(heals(r),[['h1','heal','a'],['h2','heal','a']]);
});
test('single-change healing preserves mixed actions and movement with actual failure callbacks',async()=>{
    const w=world([healer('h1',10,10),{id:'mixed',x:11,y:10,parts:{move:1,ranged_attack:1,heal:1}},healer('h2',9,10),target('a',10,11,4),target('b',12,11,4)],
        {returns:{mixed:({method})=>method==='heal'?undefined:0},enemies:[{id:'e',x:11,y:12,parts:{move:1,attack:1}}]});
    const baseline=await runHealingTick(w,{movement:true}),r=await runSingleHealingTick(w,{movement:true});
    const other=c=>!['heal','rangedHeal'].includes(c.method)||c.actor==='mixed';assert.deepEqual(r.calls.filter(other),baseline.calls.filter(other));
    assert.equal(r.total,r.accepted.total);assert(r.work.assignments<=87);assert.equal(r.resolved,null);
});
test('single-change healing keeps self-protection and every legacy useful/exposure floor',()=>{
    for(const [name,make]of healingOracleCases){const w=make(),r=planSingleHealingRedistribution(w),reference=planHealingRedistribution(w);verify(r,reference);
        const healers=new Set(w.friends.filter(c=>c.body.some(p=>p.type==='heal'&&p.hits>0)).map(c=>c.id));
        for(const a of r.baseline.actions.filter(a=>healers.has(a.targetId)))assert.deepEqual(r.plan.actions.find(b=>b.actorId===a.actorId),a,name);
    }
});
test('single-change healing is deterministic and does not persist credit',async()=>{
    const w=front(2,3),order=w.friends.slice(),a=planSingleHealingRedistribution(w),b=planSingleHealingRedistribution({...w,friends:[...w.friends].reverse(),creeps:[...w.creeps].reverse()}, {executionOrder:order});assert.deepEqual(a,b);
    const first=await runSingleHealingTick(w);w.tick++;const second=await runSingleHealingTick(w);assert.deepEqual(first.calls,second.calls);assert.equal(first.total,second.total);
});
test('single-change healing rejects malformed observations and unverified completed actions before execution',async()=>{
    const w=duplicateWorld();for(const bad of [undefined,null,{...w,flags:[]},{...w,friends:Array(15)}]){
        assert.equal(planSingleHealingRedistribution(bad).supported,false);assert.equal((await runSingleHealingTick(bad)).executed,false);
    }
    assert.equal(w.calls.length,0);const p=prepareSingleHealingRedistribution(w);assert.throws(()=>p.solve(new Map([['missing',{}]])),/Unverified/);
});
