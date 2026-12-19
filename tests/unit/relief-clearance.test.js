// Invented flat geometry and supplied arrivals; no native combat or evidence imports.
import test from 'node:test';
import assert from 'node:assert/strict';
import {presetFixture} from '../fixtures/secondary-generated-world.js';
import {TestCostMatrix} from '../fixtures/arena-cost-matrix.js';
import {planFlagRaid} from '../../src/strategy/flag-raid.js';
import {groupDetourLimits} from '../../src/strategy/group-travel-detour.js';
const plan=planFlagRaid;
const range=(a,b)=>Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y));
const cell=c=>`${c.x},${c.y}`;const point=c=>({x:c.x,y:c.y});
const has=(c,k)=>c.body.some(p=>p.type===k&&p.hits>0);
const opts={compatible:true,localGroup:true,groupTravelDetour:true,concentratedAssault:true,CostMatrix:TestCostMatrix,search:()=>({path:[],incomplete:true,ops:0}),terrainAt:()=>0};
function scene(){
 const o=presetFixture();o.tick=1;const actor=id=>o.myCreeps.find(c=>c.id===id);
 for(const[id,x,y]of [['medic',70,45],['guardH1',64,40],['blade',69,45],['bow1',70,47],['bow2',63,38],['guardM0',45,32],['guardM1',44,33],['guardM2',44,31],['guardH2',6,65],['guardR0',9,63],['guardR1',6,72],['guardR2',7,62],['scout1',2,2],['scout2',3,2]])Object.assign(actor(id),{x,y});
 for(const f of o.flags)f.my=!['centre','north','south'].includes(f.id);
 for(const[id,x,y]of [['centre',49,49],['north',90,8],['south',8,90],['far',70,47],['near',5,49],['east',67,31],['west',31,67]])Object.assign(o.flags.find(f=>f.id===id),{x,y});
 for(const c of o.enemies)Object.assign(c,{x:90+o.enemies.indexOf(c)%4,y:85+Math.floor(o.enemies.indexOf(c)/4)});
 for(const[id,x,y]of [['foe3',49,49],['foe4',90,8],['foe5',8,90]])Object.assign(o.enemies.find(c=>c.id===id),{x,y});
 o.creeps=[...o.myCreeps,...o.enemies];
 return {o};
}

// Generate the actual pinned relief state using the current runtime before the clearance seam. No private pin is inserted.
function seed(){
 const {o}=scene();
 for(const f of o.flags)f.my=true;
 let p=plan(o,null,opts);assert.equal(p.state.phase,'active');assert([...p.moves.values()].every(q=>q===null));
 for(const f of o.flags)f.my=!['centre','north','south'].includes(f.id);
 for(let tick=2;tick<=13;tick++){
  o.tick=tick;p=plan(o,p.state,opts);assert.equal(p.state.phase,'active');
  if(tick===2)assert.equal(p.diagnostic.relief?.phase,'approach');
  if(tick===9)assert.equal(p.diagnostic.relief?.phase,'peel');
  if(tick===13)assert.equal(p.diagnostic.relief?.phase,'peel');
  const occupied=new Set(o.creeps.map(cell)),dest=new Set();
  for(const[id,q]of p.moves)if(q){const c=o.myCreeps.find(c=>c.id===id);assert.equal(range(c,q),1);assert(!occupied.has(cell(q)));assert(!dest.has(cell(q)));dest.add(cell(q));}
  for(const[id,q]of p.moves)if(q)Object.assign(o.myCreeps.find(c=>c.id===id),point(q));
 }
 o.tick=14;return {o,prior:p.state};
}
const initial=seed();
const get=(w,id)=>w.o.myCreeps.find(c=>c.id===id);
const previous=(w,id)=>w.prior.frame.find(c=>c.id===id);
const proposed=(w,id)=>w.prior.proposed.find(c=>c.id===id);
const fresh=()=>structuredClone(initial);
// Explicit synthetic history perturbations for predicate boundaries only.
function mutateHistory(w,id,from,to){Object.assign(previous(w,id),from);proposed(w,id).next=to?point(to):null;}
function setCurrentWithStationaryHistory(w,id,q){Object.assign(get(w,id),q);mutateHistory(w,id,q,null);}
function call(fn,w,context=opts){const before=JSON.stringify(w);const p=fn(w.o,w.prior,context);assert.equal(JSON.stringify(w),before,'planner mutated inputs/prior');return p;}
assert.deepEqual(point(get(initial,'medic')),{x:66,y:41});assert.deepEqual(point(get(initial,'blade')),{x:64,y:41});
assert.equal(range(get(initial,'medic'),get(initial,'guardH1')),3);
function clearanceProof(w,p){
 assert.equal(p.state.phase,'active');assert.equal(p.diagnostic.relief?.phase,'peel');assert.equal(p.diagnostic.relief.status,'planned');
 assert.equal(p.diagnostic.regroup,undefined);assert.equal(p.state.assault,undefined);assert.equal(p.diagnostic.assault,undefined);
 assert.deepEqual(p.state.relief,w.prior.relief);assert(p.moves.get('medic'),'expected actual donor step');
 assert(range(p.moves.get('medic'),get(w,'guardH1'))>3,'donor proposal does not clear receiver band');
 const moved=[...p.moves].filter(([,q])=>q!==null);assert(moved.every(([id])=>['medic','blade'].includes(id)));
 const occupied=new Set(w.o.creeps.map(cell)),dest=new Set();for(const[id,q]of moved){assert.equal(range(get(w,id),q),1);assert(!occupied.has(cell(q)));assert(!dest.has(cell(q)));dest.add(cell(q));}
 assert.equal(p.moves.get('bow1'),null);assert.equal(p.moves.get('bow2'),null);assert.equal(p.moves.get('guardH1'),null);
 const caps={...groupDetourLimits,selectionChecks:3136};assert.deepEqual(Object.keys(p.diagnostic.relief.work).sort(),Object.keys(caps).sort());
 for(const[k,cap]of Object.entries(caps)){const n=p.diagnostic.relief.work[k];assert(Number.isInteger(n)&&n>=0&&n<=cap,k);}
 const armed=w.o.myCreeps.filter(c=>c.hits>0&&(has(c,'attack')||has(c,'ranged_attack')||c.hits<c.hitsMax));
 const healers=w.o.myCreeps.filter(c=>c.hits>0&&has(c,'heal'));
 const supported=armed.filter(c=>healers.some(h=>range(c,h)<=3));
 for(let mask=0;mask<4;mask++){
  const at=c=>{const i=['medic','blade'].indexOf(c.id);return i>=0&&(mask&(1<<i))?p.moves.get(c.id)??c:c;};
  assert(supported.every(c=>healers.some(h=>range(at(c),at(h))<=3)),'lost existing support');
 }
}
const add=(name,fn)=>test(name,fn);
// The external frozen parent comparison supplies exact behavioral parity. These
// durable tests retain explicit ownership/release and work assertions without a
// copied parent runtime or evidence-packet dependency.
const checkFallback=(w,ctx=opts,verify=()=>{})=>{
 const p=call(plan,w,ctx);verify(p);
 for(const key of ['regroup','rendezvous','relief'])if(p.diagnostic[key]?.work){
  const caps={...groupDetourLimits,selectionChecks:3136};
  assert.deepEqual(Object.keys(p.diagnostic[key].work).sort(),Object.keys(caps).sort());
  for(const[k,cap]of Object.entries(caps)){const n=p.diagnostic[key].work[k];assert(Number.isInteger(n)&&n>=0&&n<=cap,k);}
 }
 return p;
};
add('genuine-progressing-peel-clears-receiver-before-five-assembly',()=>{const w=fresh();clearanceProof(w,call(plan,w));});
for(const subset of ['donor-only','carried-only','neither'])add('previous-arrival-'+subset,()=>{
 const w=fresh();if(subset!=='donor-only')Object.assign(get(w,'medic'),point(previous(w,'medic')));
 if(subset!=='carried-only')Object.assign(get(w,'blade'),point(previous(w,'blade')));
 checkFallback(w,opts,p=>{assert.equal(p.state.phase,'active');if(subset==='carried-only'){assert.equal(p.diagnostic.relief?.phase,'peel');assert.equal(p.diagnostic.regroup,undefined);assert.deepEqual(p.state.relief,w.prior.relief);}else assert.equal(p.diagnostic.relief?.phase,'peel');});
});
add('receiver-moved-despite-donor-distance-gain',()=>{const w=fresh();Object.assign(get(w,'guardH1'),{x:69,y:44});proposed(w,'guardH1').next={x:69,y:44};checkFallback(w,opts,p=>assert.equal(p.diagnostic.regroup?.members.length,5));});
for(const [label,from]of [['plateau',{x:67,y:41}],['decreasing-gap',{x:67,y:40}]])add('synthetic-history-'+label,()=>{const w=fresh();mutateHistory(w,'medic',from,get(w,'medic'));checkFallback(w,opts,p=>assert.equal(p.diagnostic.regroup?.members.length,5));});
add('already-clear-donor-releases-to-five-assembly',()=>{const w=fresh();mutateHistory(w,'medic',get(w,'medic'),{x:65,y:40});Object.assign(get(w,'medic'),{x:65,y:40});checkFallback(w,opts,p=>assert.equal(p.diagnostic.regroup?.members.length,5));});
add('no-prior-pin-does-not-promote-fresh-relief',()=>{const w=fresh();delete w.prior.relief;checkFallback(w,opts,p=>assert.equal(p.diagnostic.regroup?.members.length,5));});
add('malformed-pin-keeps-existing-rejection',()=>{const w=fresh();w.prior.relief.carriedIds=[];checkFallback(w,opts,p=>{assert.equal(p.state.phase,'finished');assert.equal(p.state.reason,'state-unavailable');});});
add('guard-off-owned-flag-does-not-extend-relief',()=>{const w=fresh();Object.assign(get(w,'bow1'),{x:71,y:47});proposed(w,'bow1').next={x:71,y:47};checkFallback(w,opts,p=>{assert.equal(p.state.phase,'active');assert.equal(p.diagnostic.relief,undefined);assert.equal(p.diagnostic.work.threatChecks,828,'doomed optional search must not add threat scans');});});
for(const id of ['medic','bow2','guardM1'])add('injured-'+id+'-does-not-create-clearance-precedence',()=>{const w=fresh(),c=get(w,id);c.body[0].hits--;c.hits--;checkFallback(w,opts,p=>{assert.equal(p.state.phase,'active');assert.equal(p.diagnostic.relief,undefined);if(id==='bow2')assert.equal(p.diagnostic.work.threatChecks,828,'doomed optional search must not add threat scans');});});
add('receiver-coverage-lost-does-not-create-clearance-precedence',()=>{const w=fresh();Object.assign(get(w,'guardH1'),{x:68,y:43});proposed(w,'guardH1').next={x:68,y:43};assert(range(get(w,'bow1'),get(w,'guardH1'))>3);checkFallback(w,opts,p=>{assert.equal(p.state.phase,'active');assert.equal(p.diagnostic.relief,undefined);});});
add('enemy-pressure-retains-nonzero-evasion',()=>{const w=fresh();Object.assign(w.o.enemies.find(c=>c.id==='foe1'),{x:68,y:40});checkFallback(w,opts,p=>{assert.equal(p.state.phase,'active');assert(p.diagnostic.evadingMask!==0);assert([...p.moves.values()].some(Boolean));});});
add('assault-disabled-keeps-relief-inactive',()=>checkFallback(fresh(),{...opts,concentratedAssault:false},p=>{assert.equal(p.state.phase,'active');assert.equal(p.diagnostic.relief,undefined);}));
add('all-experimental-owners-disabled-keeps-relief-inactive',()=>checkFallback(fresh(),{...opts,localGroup:false,groupTravelDetour:false,concentratedAssault:false},p=>{assert.equal(p.state.phase,'active');assert.equal(p.diagnostic.relief,undefined);}));
add('four-member-assembly-keeps-priority',()=>{const w=fresh();get(w,'guardM1').fatigue=1;checkFallback(w,opts,p=>assert.equal(p.diagnostic.regroup?.members.length,4));});
add('different-donor-four-member-assembly-keeps-priority',()=>{const w=fresh();get(w,'blade').fatigue=1;setCurrentWithStationaryHistory(w,'guardH2',{x:40,y:32});checkFallback(w,opts,p=>{assert.equal(p.diagnostic.regroup?.members.length,4);assert.notEqual(w.o.creeps[p.diagnostic.regroup.members[0]].id,'medic');});});
add('eligible-ordinary-contest-keeps-ownership',()=>{const w=fresh();setCurrentWithStationaryHistory(w,'guardM0',{x:66,y:42});setCurrentWithStationaryHistory(w,'guardM2',{x:65,y:41});checkFallback(w,opts,p=>{assert.equal(p.state.contest?.phase,'active');assert.equal(p.diagnostic.contest?.localMelee,true);});});
for(const mode of ['all-arrive','donor-fails'])add('continued-clearance-'+mode+'-releases-next-observation',()=>{
 const w=fresh(),p=call(plan,w);clearanceProof(w,p);
 for(const[id,q]of p.moves)if(q&&!(mode==='donor-fails'&&id==='medic'))Object.assign(get(w,id),point(q));
 w.prior=p.state;w.o.tick++;checkFallback(w,opts,next=>{assert.equal(next.state.phase,'active');assert.equal(next.diagnostic.relief,undefined);assert.equal(next.diagnostic.regroup?.members.length,5);});
});
