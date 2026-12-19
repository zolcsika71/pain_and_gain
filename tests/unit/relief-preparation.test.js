// Invented flat geometry; no retained payload or resolved combat.
import test from 'node:test';
import assert from 'node:assert/strict';
import {presetFixture} from '../fixtures/secondary-generated-world.js';
import {TestCostMatrix} from '../fixtures/arena-cost-matrix.js';
import {planFlagRaid} from '../../src/strategy/flag-raid.js';
import {planQuietRelief,groupDetourLimits} from '../../src/strategy/group-travel-detour.js';
const range=(a,b)=>Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y));
const cell=c=>`${c.x},${c.y}`;
const point=c=>({x:c.x,y:c.y});
const has=(c,k)=>c.body.some(p=>p.type===k&&p.hits>0);
const opts={compatible:true,localGroup:true,groupTravelDetour:true,concentratedAssault:true,CostMatrix:TestCostMatrix,search:()=>({path:[],incomplete:true,ops:0}),terrainAt:()=>0};
function scene(){
 const o=presetFixture();o.tick=1;const actor=id=>o.myCreeps.find(c=>c.id===id);
 for(const[id,x,y]of [['medic',70,45],['guardH1',64,40],['blade',69,45],['bow1',70,47],['bow2',63,38],['guardM0',15,60],['guardM1',21,59],['guardM2',10,60],['guardH2',6,65],['guardR0',9,63],['guardR1',6,72],['guardR2',7,62],['scout1',2,2],['scout2',3,2]])Object.assign(actor(id),{x,y});
 for(const f of o.flags)f.my=!['centre','north','south'].includes(f.id);
 for(const[id,x,y]of [['centre',49,49],['north',90,8],['south',8,90],['far',70,47],['near',5,49],['east',67,31],['west',31,67]])Object.assign(o.flags.find(f=>f.id===id),{x,y});
 for(const c of o.enemies)Object.assign(c,{x:90+o.enemies.indexOf(c)%4,y:85+Math.floor(o.enemies.indexOf(c)/4)});
 for(const[id,x,y]of [['foe3',49,49],['foe4',90,8],['foe5',8,90]])Object.assign(o.enemies.find(c=>c.id===id),{x,y});
 o.creeps=[...o.myCreeps,...o.enemies];
 return {o,actor,donor:actor('medic'),receiver:actor('guardH1'),carried:[actor('blade')],guards:[actor('bow1')],escort:[actor('bow2')],anchor:actor('guardM1')};
}
function prove(w,p){
 assert.deepEqual(Object.keys(p.work).sort(),Object.keys(groupDetourLimits).sort());
 for(const[k,cap]of Object.entries(groupDetourLimits))assert(Number.isInteger(p.work[k])&&p.work[k]>=0&&p.work[k]<=cap,k);
 const ids=[...p.moves.keys()],initial=w.o.myCreeps.filter(c=>has(c,'attack')||has(c,'ranged_attack')).filter(c=>w.o.myCreeps.some(h=>has(h,'heal')&&range(c,h)<=3));
 assert(ids.length<=2);assert.equal(p.moves.has(w.guards[0].id),false);
 for(let mask=0;mask<(1<<ids.length);mask++){
  const at=c=>{const index=ids.indexOf(c.id);return index>=0&&(mask&(1<<index))?p.moves.get(c.id)??c:c;};
  for(const c of initial)assert(w.o.myCreeps.some(h=>has(h,'heal')&&range(at(c),at(h))<=3),c.id);
 }
 const destinations=[...p.moves.values()].filter(Boolean);assert.equal(new Set(destinations.map(cell)).size,destinations.length);
 for(const[id,q]of p.moves)if(q){assert.equal(range(w.actor(id),q),1);assert(!w.o.creeps.some(c=>cell(c)===cell(q)));}
}
test('relief approach moves only the receiver pair, preserving all outcomes',()=>{
 const w=scene(),before=JSON.stringify(w.o),p=planQuietRelief(w.o,w,{read:()=>0});assert.equal(p.phase,'approach');assert.equal(p.status,'planned');assert.deepEqual([...p.moves.keys()],[w.receiver.id,w.escort[0].id]);assert.equal(JSON.stringify(w.o),before);prove(w,p);
});
test('observed guard coverage switches to supported donor peel',()=>{
 const w=scene();Object.assign(w.receiver,{x:67,y:44});Object.assign(w.escort[0],{x:64,y:41});const p=planQuietRelief(w.o,w,{read:()=>0});assert.equal(p.phase,'peel');assert.equal(p.status,'planned');assert.deepEqual([...p.moves.keys()],[w.donor.id,w.carried[0].id]);prove(w,p);
});
test('a proposed receiver arrival cannot authorize donor peel',()=>{
 const w=scene();Object.assign(w.receiver,{x:66,y:43});Object.assign(w.escort[0],{x:63,y:40});const p=planQuietRelief(w.o,w,{read:()=>0});assert.equal(p.phase,'approach');assert.equal(p.moves.has(w.donor.id),false);prove(w,p);
});
test('failed arrivals repeat bounded observed preparation without changing actors',()=>{
 const w=scene(),before=w.o.myCreeps.map(point),a=planQuietRelief(w.o,w,{read:()=>0}),b=planQuietRelief(w.o,w,{read:()=>0});assert.deepEqual(a,b);assert.deepEqual(w.o.myCreeps.map(point),before);prove(w,a);
});
test('sealed preparation holds without a partial unsafe route',()=>{
 const w=scene(),p=planQuietRelief(w.o,w,{read:()=>1});assert.equal(p.status,'unchanged');assert.equal(p.moves.size,0);prove(w,p);
});
test('public relief work has every exact counter and never starts an assault attempt',()=>{
 const w=scene();let p=planFlagRaid(w.o,null,opts);w.o.tick=2;p=planFlagRaid(w.o,p.state,opts);
 assert(p.diagnostic.relief,'expected invented mixed support scene to enter relief');
 assert.deepEqual(Object.keys(p.diagnostic.relief.work).sort(),[...Object.keys(groupDetourLimits),'selectionChecks'].sort());
 for(const[k,cap]of Object.entries({...groupDetourLimits,selectionChecks:3136})){
  const n=p.diagnostic.relief.work[k];assert(Number.isFinite(n)&&Number.isInteger(n)&&n>=0&&n<=cap,k);
 }
 assert.equal(p.state.assault,undefined);assert.equal(p.diagnostic.assault,undefined);
 assert.deepEqual(Object.keys(p.state.relief).sort(),['donorId','receiverId','flagId','carriedIds','escortIds','guardIds'].sort());
});

// Generated lifecycle regressions. The prior is an actual planner-produced
// approach, not a hand-written private state; staying put is a legal outcome.
const reliefRoles=['donorId','receiverId','carriedIds','escortIds','guardIds'];
const boundId=(pin,key)=>Array.isArray(pin[key])?pin[key][0]:pin[key];
function approaching(){
 const w=scene();let p=planFlagRaid(w.o,null,opts);
 w.o.tick=2;p=planFlagRaid(w.o,p.state,opts);
 assert.equal(p.diagnostic.relief?.phase,'approach');assert(p.state.relief);
 return {...w,prior:p.state};
}
for(const role of reliefRoles)for(const loss of ['missing','dead'])test(`relief ${role} ${loss} retires without a finished latch`,()=>{
 const w=approaching(),lost=w.actor(boundId(w.prior.relief,role));
 const before=JSON.stringify(w.prior);
 if(loss==='missing'){
  w.o.myCreeps=w.o.myCreeps.filter(c=>c!==lost);w.o.creeps=w.o.creeps.filter(c=>c!==lost);
 }else {lost.hits=0;for(const part of lost.body)part.hits=0;}
 w.o.tick=3;const p=planFlagRaid(w.o,w.prior,opts);
 assert.equal(p.state.phase,'active',p.state.reason);
 assert.equal(p.state.relief,undefined,'retired pin must not be reacquired on the loss observation');
 assert.equal(p.diagnostic.relief,undefined);
 assert.equal(JSON.stringify(w.prior),before,'previous state must remain immutable');
 w.o.tick=4;const next=planFlagRaid(w.o,p.state,opts);
 assert.equal(next.state.phase,'active',next.state.reason);
});
for(const role of reliefRoles)test(`absent original scout cannot occupy relief ${role}, while disabled ignores the pin`,()=>{
 const w=approaching(),prior=structuredClone(w.prior),scoutId=prior.scouts[0];
 w.o.myCreeps=w.o.myCreeps.filter(c=>c.id!==scoutId);w.o.creeps=w.o.creeps.filter(c=>c.id!==scoutId);
 prior.relief[role]=Array.isArray(prior.relief[role])?[scoutId]:scoutId;
 const before=JSON.stringify(prior);w.o.tick=3;
 const p=planFlagRaid(w.o,prior,opts);
 assert.equal(p.state.phase,'finished');assert.equal(p.state.reason,'state-unavailable');
 assert([...p.moves.values()].every(q=>q===null));
 const withoutPin=structuredClone(prior);delete withoutPin.relief;
 const disabled={...opts,concentratedAssault:false};
 assert.deepEqual(planFlagRaid(w.o,prior,disabled),planFlagRaid(w.o,withoutPin,disabled));
 assert.equal(JSON.stringify(prior),before,'previous state must remain immutable');
});
