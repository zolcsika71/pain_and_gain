import test from 'node:test';
import assert from 'node:assert/strict';
import {world,healer,target,duplicateWorld,heals} from '../fixtures/healing-generated-world.js';
import {runHealingTick} from '../fixtures/healing-intent-ledger-candidate.js';
import {planHealingRedistribution,prepareHealingRedistribution} from '../fixtures/healing-redistribution-candidate.js';
import {runRedistributedHealingTick,healingRedistributionExecutionLimits} from '../fixtures/healing-redistribution-executable.js';
const bounds=r=>{
    assert(r.executed);assert(r.solves.length<=3);assert(r.work.assignments<=3615);
    assert.equal(r.total,r.accepted.total);assert.equal(r.resolved,null);assert.equal(r.runtimeAdmitted,false);
    assert.equal(new Set(heals(r).map(a=>a[0])).size,heals(r).length);
    assert.equal(new Set(r.solves.map(s=>s.remainingHealers)).size,r.solves.length);
    for(const s of r.solves){assert(s.remainingHealers>=1);assert(s.work.assignments<=15**s.remainingHealers);assert.equal(s.work.assignments,s.combinations);assert.deepEqual(s.floors,r.guardFloors);}
    assert(r.preparationWork.eligibilityProbes<=42);assert(r.preparationWork.exposureChecks<=196);
};
const asymmetric=returns=>world([healer('flexible',10,10),healer('constrained',11,10),target('a',10,11,10),target('b',7,10,9)],{returns});
test('return-aware redistribution executes the guarded front improvement with one initial solve',async()=>{
    const w=world([healer('h1',22,29,6),healer('h2',22,30,6),healer('h3',22,31,6),target('a',23,30,60),target('b',23,31,60)],
        {enemies:[{id:'e1',x:26,y:29,parts:{move:6,ranged_attack:6}},{id:'e2',x:26,y:31,parts:{move:6,ranged_attack:6}}]});
    const before=JSON.stringify(w.friends),p=planHealingRedistribution(w),baseline=await runHealingTick(w),r=await runRedistributedHealingTick(w);bounds(r);
    assert.equal(baseline.total,60);assert.equal(p.plan.total,120);assert.equal(r.total,120);assert.equal(r.solves.length,1);
    assert.deepEqual(r.shortfalls,[]);assert.equal(JSON.stringify(w.friends),before);
});
test('return-aware redistribution recovers an early failure using only the remaining flexible healer',async()=>{
    const w=asymmetric({constrained:-9}),order=[w.friends[1],w.friends[0],...w.friends.slice(2)];
    const r=await runRedistributedHealingTick(w,{order});bounds(r);
    assert.deepEqual(heals(r),[['constrained','heal','a'],['flexible','heal','a']]);assert.equal(r.total,10);
    assert.deepEqual(r.solves.map(s=>s.remainingHealers),[2,1]);assert.equal(r.solves[0].plan.total,14);
    assert.deepEqual(r.shortfalls,[]);
});
test('return-aware redistribution retains irreversible late-failure loss and never performs a zero-healer solve',async()=>{
    const w=asymmetric({constrained:-9}),baseline=await runHealingTick(w),r=await runRedistributedHealingTick(w);bounds(r);
    assert.equal(baseline.total,10);assert.equal(r.total,4);assert.equal(r.solves.length,1);assert(r.shortfalls.length>0);
    assert.deepEqual(heals(r),[['flexible','rangedHeal','b'],['constrained','heal','a']]);
});
for(const rc of [undefined,null,'0',false,NaN,{},new Number(0),-9])test(`return-aware redistribution credits only primitive numeric0: ${String(rc)}`,async()=>{
    const r=await runRedistributedHealingTick(duplicateWorld({returns:{h1:rc,h2:rc}}));bounds(r);
    assert.equal(r.total,0);assert.deepEqual(r.solves.map(s=>s.remainingHealers),[2,1]);
});
test('return-aware redistribution preserves original infeasible floors and remaining baseline decisions',async()=>{
    const w=duplicateWorld({returns:{h1:-9},enemies:[{id:'e',x:9,y:11,parts:{move:1,attack:1}}]});
    const r=await runRedistributedHealingTick(w);bounds(r);assert.equal(r.exposureFloor.a,24);
    assert.equal(r.solves[1].plan,null);assert.equal(r.solves[1].reason,'remaining-floors-infeasible');
    assert.deepEqual(heals(r),[['h1','heal','a'],['h2','heal','a']]);assert.equal(r.accepted.targets.find(t=>t.targetId==='a').nominal,12);
    assert.equal(r.shortfalls.find(t=>t.targetId==='a').floor,24);
});
test('return-aware redistribution carries only successful earlier capacity into the next solve',async()=>{
    const w=world([healer('h1',10,10),healer('h2',11,10),healer('h3',10,12),target('a',10,11,4),target('b',11,11,4),target('c',12,11,4)],{returns:{h2:-9}});
    const r=await runRedistributedHealingTick(w);bounds(r);assert.deepEqual(r.solves.map(s=>s.remainingHealers),[3,1]);assert.equal(r.total,8);
    const first=heals(r)[0];assert.deepEqual(r.solves[1].plan.actions.find(a=>a.actorId===first[0]),r.solves[0].plan.actions.find(a=>a.actorId===first[0]));
    assert.equal(heals(r).find(a=>a[0]==='h3')[2],'b');
});
test('return-aware redistribution maximum failure chain is3375 plus225 plus15 without repeated preparation',async()=>{
    const cells=[];for(let y=9;y<=12;y++)for(let x=9;x<=12;x++)cells.push([x,y]);
    const w=world(cells.slice(0,14).map(([x,y],i)=>i<3?healer('h'+i,x,y,1,{deficit:1}):target('t'+i,x,y,1)),{returns:{h0:-9,h1:undefined,h2:-9}});
    const r=await runRedistributedHealingTick(w);bounds(r);assert.deepEqual(r.solves.map(s=>s.work.assignments),[3375,225,15]);
    assert.equal(r.work.assignments,3615);assert.equal(r.preparationWork.eligibilityProbes,42);assert.equal(r.total,0);
    assert.deepEqual(healingRedistributionExecutionLimits,{solves:3,assignments:3615,eligibilityProbes:42,exposureChecks:196,searches:0});
});
test('return-aware redistribution interleaved hybrid failure retains movement and compatible combat',async()=>{
    const w=world([healer('h1',10,10),{id:'hybrid',x:11,y:10,parts:{move:1,ranged_attack:1,heal:1}},healer('h2',9,10),target('a',10,11,4),target('b',12,11,4)],
        {returns:{hybrid:({method})=>method==='heal'?-9:0},enemies:[{id:'e',x:11,y:12,parts:{move:1,attack:1}}]});
    const baseline=await runHealingTick(w,{movement:true}),r=await runRedistributedHealingTick(w,{movement:true});bounds(r);
    const other=c=>!['heal','rangedHeal'].includes(c.method)||c.actor==='hybrid';assert.deepEqual(r.calls.filter(other),baseline.calls.filter(other));
    assert.deepEqual(heals(r).map(a=>a[0]),['h1','hybrid','h2']);assert.equal(r.solves.length,2);
});
test('return-aware redistribution first hybrid return is known before the only full solve',async()=>{
    const w=world([{id:'hybrid',x:10,y:10,parts:{move:1,heal:1,ranged_attack:1}},healer('h1',11,10),healer('h2',12,10),target('a',10,11,4),target('b',12,11,4)],{returns:{hybrid:undefined}});
    const r=await runRedistributedHealingTick(w);bounds(r);assert.equal(r.solves.length,1);assert.equal(r.solves[0].remainingHealers,2);
    assert.equal(r.solves[0].plan?.actions.find(a=>a.actorId==='hybrid')?.method??null,null);
});
test('return-aware redistribution rejects unverified completed records and invalid execution input',async()=>{
    const w=duplicateWorld(),p=prepareHealingRedistribution(w);
    for(const completed of [[],new Map([['fake',{}]]),new Map([['h1',{actorId:'h1',targetId:'a',method:'heal',nominal:999,planned:999}]])])assert.throws(()=>p.solve(completed),/Unverified/);
    for(const bad of [null,undefined,{...w,creeps:[]},{...w,friends:[...w.friends,w.friends[0]]}])assert.equal((await runRedistributedHealingTick(bad)).executed,false);
    assert.equal((await runRedistributedHealingTick(w,{order:[w.friends[0],w.friends[0],...w.friends.slice(2)]})).executed,false);assert.equal(w.calls.length,0);
});
test('return-aware redistribution has no zero-pure solve or cross-invocation accepted credit',async()=>{
    const empty=await runRedistributedHealingTick(world([target('healthy',10,10,0)]));bounds(empty);assert.equal(empty.solves.length,0);
    const w=duplicateWorld(),a=await runRedistributedHealingTick(w);w.tick++;const b=await runRedistributedHealingTick(w);bounds(a);bounds(b);assert.deepEqual(a.calls,b.calls);assert.equal(b.total,8);
});
