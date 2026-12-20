// Invented generated observations. No retained payload, engine or combat simulation.
import test from 'node:test';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {registerHooks} from 'node:module';
import {adoptionFlow} from '../fixtures/opening-adoption-flow-world.js';
import {world} from '../fixtures/concentrated-assault-world.js';
import {TestCostMatrix} from '../fixtures/arena-cost-matrix.js';
const source=process.env.PAG_RENDEZVOUS_SOURCE?pathToFileURL(process.env.PAG_RENDEZVOUS_SOURCE):new URL('../../src/strategy/flag-raid.js',import.meta.url);
if(process.env.PAG_RENDEZVOUS_SOURCE)registerHooks({resolve(specifier,context,next){
 if(specifier==='./strategy/flag-raid.js'&&context.parentURL?.includes('/src/loop.js'))return {url:source.href,shortCircuit:true};
 return next(specifier,context);
}});
const {planFlagRaid}=await import(source);
const field=await import(new URL('./group-travel-detour.js',source));
const range=(a,b)=>Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y)),point=c=>({x:c.x,y:c.y}),cell=c=>`${c.x},${c.y}`;
const opts={compatible:true,localGroup:true,groupTravelDetour:true,concentratedAssault:true,CostMatrix:TestCostMatrix,search:()=>({path:[],incomplete:true,ops:0}),terrainAt:()=>0};
function scene(){
 const w=world(),o=w.o;o.tick=1;
 const actor=id=>o.myCreeps.find(c=>c.id===id),donor=actor('medic'),receiver=actor('guardH1');
 for(const[id,x,y]of [['medic',30,40],['blade',29,39],['guardM0',31,40],['guardM1',43,40],['guardM2',60,48],['guardH1',42,40]])Object.assign(actor(id),{x,y});
 Object.assign(w.goal,{x:70,y:20});
 for(const[id,x,y]of [['foe3',70,20],['foe1',71,19],['foe2',71,21],['foe0',72,20]])Object.assign(o.enemies.find(c=>c.id===id),{x,y});
 return {o,actor,donor,receiver,goal:w.goal};
}
function plan(w,previous=null,overrides={}){
 const before=JSON.stringify(w.o),p=planFlagRaid(w.o,previous,{...opts,...overrides});assert.equal(JSON.stringify(w.o),before);
 assert.equal(p.state.phase,'active',p.state.reason);assert.equal(p.moves.size,14);
 const destinations=[...p.moves.values()].filter(Boolean);assert.equal(new Set(destinations.map(cell)).size,destinations.length);
 for(const[id,q]of p.moves)if(q){assert.equal(range(w.actor(id),q),1);assert(!w.o.creeps.some(c=>cell(c)===cell(q)));}
 const rv=p.diagnostic.rendezvous;if(rv){assert.equal(p.state.assault,undefined);assert.equal(p.state.contest,null);for(const[k,v]of Object.entries(rv.work))assert(Number.isInteger(v)&&v>=0&&v<=(k==='selectionChecks'?3136:field.groupDetourLimits[k]),k);}
 return p;
}
function ready(w=scene(),overrides={}){let p=plan(w,null,overrides);w.o.tick=2;return {w,p:plan(w,p.state,overrides)};}
function next(w,p,arrive=()=>true,overrides={}){for(const[id,q]of p.moves)if(q&&arrive(id))Object.assign(w.actor(id),q);w.o.tick++;return plan(w,p.state,overrides);}
function helper(w,group,extra={}){assert.equal(typeof field.planQuietRendezvous,'function');return field.planQuietRendezvous(w.o,group,w.receiver,{read:()=>0,...extra});}
function prove(group,moves){for(let mask=0;mask<(1<<group.length);mask++){const at=group.map((c,i)=>mask&(1<<i)?moves.get(c.id)??c:c);assert(at.slice(1).every(c=>range(c,at[0])<=3));}}
for(const count of [1,2])test(`bounded helper carries ${count} melee with every independent arrival outcome supported`,()=>{
 const w=scene(),members=[w.donor,w.actor('blade'),...(count===2?[w.actor('guardM0')]:[])];if(count===1)Object.assign(w.actor('guardM0'),{x:55,y:70});
 const p=helper(w,members);assert.equal(p.status,'planned');assert([...p.moves.values()].some(Boolean));prove(members,p.moves);
 assert(!p.moves.has(w.receiver.id));for(const[k,n]of Object.entries(p.work))assert(n<=field.groupDetourLimits[k],k);
});
function shared(){const w=scene();Object.assign(w.donor,{x:38,y:40});Object.assign(w.actor('blade'),{x:40,y:39});Object.assign(w.actor('guardM0'),{x:40,y:41});return w;}
test('donor departure requires observed receiver support, not a future receiver step',()=>{
 const w=shared();Object.assign(w.actor('blade'),{x:35,y:39});const p=helper(w,[w.donor]);assert.equal(p.status,'unchanged');assert.equal(p.reason,'handoff-unobserved');assert.equal(p.moves.size,0);
});
test('observed handoff moves only donor and preserves failed departure outcome',()=>{
 const w=shared(),p=helper(w,[w.donor]);assert.equal(p.reason,'observed-support-handoff');assert.deepEqual([...p.moves.keys()],[w.donor.id]);assert(p.moves.get(w.donor.id));
 for(const c of [w.actor('blade'),w.actor('guardM0')])assert(range(c,w.receiver)<=3);
 const retry=helper(w,[w.donor]);assert.deepEqual([...retry.moves],[...p.moves]);
});
test('sealed or reserved donor departure safely holds',()=>{
 const w=shared(),reserved=new Set();for(let y=37;y<=41;y++)for(let x=35;x<=39;x++)reserved.add(`${x},${y}`);
 const p=helper(w,[w.donor],{reserved});assert.equal(p.moves.get(w.donor.id),null);assert(p.work.neighbours<=8);
});
test('idle split cohorts rendezvous with one stable pin and no assault clock',()=>{
 let {w,p}=ready();assert.equal(p.diagnostic.rendezvous?.phase,'approach');assert.deepEqual(p.state.rendezvous,{donorId:w.donor.id,receiverId:w.receiver.id,flagId:w.goal.id});
 const pin=structuredClone(p.state.rendezvous);for(let i=0;i<5;i++){assert.deepEqual(p.state.rendezvous,pin);assert.equal(p.state.assault,undefined);p=next(w,p);}
});
test('failed preparation arrivals retry without inventing progress or an assault start',()=>{
 let {w,p}=ready(),positions=w.o.myCreeps.map(point);assert(p.diagnostic.rendezvous);
 for(let i=0;i<6;i++){p=next(w,p,()=>false);assert.deepEqual(w.o.myCreeps.map(point),positions);assert.equal(p.state.assault,undefined);assert.equal(p.diagnostic.rendezvous?.phase,'approach');}
});
test('partial donor or weapon arrivals retain supported observed state',()=>{
 for(const movingHealer of [false,true]){let {w,p}=ready();p=next(w,p,id=>(id===w.donor.id)===movingHealer);for(const c of [w.actor('blade'),w.actor('guardM0')])assert(range(c,w.donor)<=3);assert(p.diagnostic.rendezvous);assert.equal(p.state.assault,undefined);}
});
for(const [name,mutate]of [
 ['extra pin field',p=>p.rendezvous.extra=1],['same donor and receiver',p=>p.rendezvous.receiverId=p.rendezvous.donorId],['unknown donor',p=>p.rendezvous.donorId='missing'],['non-four-point goal',p=>p.rendezvous.flagId='east']
])test(`malformed rendezvous pin rejects: ${name}`,()=>{
 let {w,p}=ready();assert(p.state.rendezvous);const previous=structuredClone(p.state);mutate(previous);w.o.tick++;
 const rejected=planFlagRaid(w.o,previous,opts);assert.equal(rejected.state.phase,'finished');assert.equal(rejected.state.reason,'state-unavailable');assert.equal(rejected.diagnostic.rendezvous,undefined);assert([...rejected.moves.values()].every(q=>q===null));
});
for(const [name,change]of [
 ['injured donor',w=>{w.donor.hits-=50;w.donor.body[0].hits-=50;}],['fatigued donor',w=>w.donor.fatigue=1],
 ['injured carried melee',w=>{const c=w.actor('blade');c.hits-=50;c.body[0].hits-=50;}],
 ['outside ranged dependency',w=>Object.assign(w.actor('bow1'),{x:30,y:39})],
 ['outside injured scout dependency',w=>{const c=w.actor('scout1');Object.assign(c,{x:30,y:39});c.hits-=50;c.body[0].hits-=50;}],
 ['donor standing on owned flag',w=>Object.assign(w.o.flags.find(f=>f.id==='east'),{x:30,y:40,my:true})]
])test(`unsafe recruitment rejected: ${name}`,()=>{const w=scene();change(w);const {p}=ready(w);assert.equal(p.diagnostic.rendezvous,undefined);assert.equal(p.state.rendezvous,undefined);});
test('disabled assault preserves existing plan even with a valid previous rendezvous pin',()=>{
 const {w,p}=ready();assert(p.state.rendezvous);const prior=structuredClone(p.state),plain=structuredClone(p.state);delete plain.rendezvous;w.o.tick++;
 const a=plan(w,prior,{concentratedAssault:false}),b=plan(w,plain,{concentratedAssault:false});assert.deepEqual(a,b);assert.equal(a.state.rendezvous,undefined);
});
test('late-match idle partition cannot start preparation without enough remaining time',()=>{
 const w=scene(),p=plan(w);w.o.tick=1999;const previous={...p.state,lastTick:1998,contest:null,assignments:[],blocked:[],frame:w.o.myCreeps.map(c=>({id:c.id,...point(c)})),proposed:w.o.myCreeps.map(c=>({id:c.id,next:null}))};delete previous.assault;
 const q=plan(w,previous);assert.equal(q.diagnostic.rendezvous,undefined);assert.equal(q.state.rendezvous,undefined);
});

for(const arrival of [true,false])test(`actual runTick keeps rendezvous ownership with ${arrival?'supplied':'failed'} arrivals`,async t=>{
 const generated=scene(),switches={flagRaidExperiment:true,raidLocalGroupExperiment:true,raidGroupTravelDetourExperiment:true,raidConcentratedAssaultExperiment:true};
 const w=await adoptionFlow(t,{opening:false,probe:false,adoption:false,configurationOverrides:switches,configure(w){
  for(const c of [...w.myCreeps,...w.enemies])Object.assign(c,point(generated.o.creeps.find(x=>x.id===c.id)));
  for(const f of w.flags){const from=generated.o.flags.find(x=>x.id===f.id);Object.assign(f,{...point(from),my:from.my});}
 }});
 w.spacing.terrainAt=()=>0;w.searchPath=()=>({path:[],incomplete:true,ops:0});w.step(1);w.step(2);
 const initial=w.myCreeps.map(point),first=w.game.flagRaid.rendezvous;assert(first,'public rendezvous diagnostic emitted');
 assert.equal(w.game.creeps[first.donor].id,'medic');assert.equal(w.game.creeps[first.receiver].id,'guardH1');
 for(let tick=2;tick<=7;tick++){
  if(tick>2){if(arrival)w.observe(w.calls.filter(c=>c.method==='move'));w.step(tick);}
  const raid=w.game.flagRaid,rv=raid.rendezvous;assert(rv,'private pairing state must survive runTick continuation');
  assert.equal(rv.donor,first.donor);assert.equal(rv.receiver,first.receiver);assert.equal(rv.goal,first.goal);assert.equal(raid.assault,undefined);
  const decisions=w.logs.filter(r=>r.type==='action-decision'&&r.channel==='movement'),attempts=w.logs.filter(r=>r.type==='action-attempt'&&r.channel==='movement');
  assert.equal(decisions.length,14);assert.equal(new Set(decisions.map(d=>d.actorId)).size,14);
  assert.equal(attempts.length,w.calls.filter(c=>['move','moveTo'].includes(c.method)).length);
  for(const c of w.myCreeps)assert(w.calls.filter(a=>a.id===c.id&&['move','moveTo'].includes(a.method)).length<=1);
  for(const c of [w.actor('blade'),w.actor('guardM0')])assert(range(c,w.actor('medic'))<=3);
 }
 if(arrival)assert.notDeepEqual(w.myCreeps.map(point),initial);else assert.deepEqual(w.myCreeps.map(point),initial);
});
