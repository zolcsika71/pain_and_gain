// The real loop and raid policy run unchanged; only Arena/configuration inputs
// and declared observations are transported. No replay or movement simulator.
import test from 'node:test';
import assert from 'node:assert/strict';
import {adoptionFlow} from '../fixtures/opening-adoption-flow-world.js';
import * as configuration from '../../src/config.js';
const range=(a,b)=>Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y));
const turn=(p,n)=>({x:n&1?99-p.x:p.x,y:n&2?99-p.y:p.y});
async function world(t,{n=0,enabled=true,extra={}}={}){
    const w=await adoptionFlow(t,{opening:false,probe:false,adoption:false,
        configurationOverrides:{flagRaidExperiment:enabled,...extra},configure(w){
            w.myCreeps.forEach((c,i)=>Object.assign(c,{x:10+i%4,y:75+Math.floor(i/4),fatigue:1}));
            Object.assign(w.actor('blade'),{x:40,y:50,fatigue:0});
            Object.assign(w.actor('medic'),{x:37,y:53,fatigue:0});
            w.enemies.forEach((c,i)=>Object.assign(c,{x:88+i%4,y:88+Math.floor(i/4)}));
            Object.assign(w.enemies.find(c=>c.body.some(p=>p.type==='attack')),{x:46,y:50});
            w.flags.forEach(f=>{f.my=true;});
            for(const p of [...w.spacing.creeps,...w.flags])Object.assign(p,turn(p,n));
            w.spacing.terrainAt=()=>0;w.distinct();
        }});
    w.searchPath=()=>assert.fail('owned flags do not need a route');return w;
}
function check(w){
    const healer=w.actor('medic'),fighter=w.actor('blade');
    const next=id=>w.calls.find(c=>c.id===id&&c.method==='move');
    for(const h of [healer,next(healer.id)??healer])for(const f of [fighter,next(fighter.id)??fighter])
        assert(range(h,f)<=3,'issued pair steps must preserve every independent movement outcome');
    const d=w.game.flagRaid,p=d.pairEscape;assert.equal(d.phase,'active');
    assert.equal(p.reason,'supported');assert.deepEqual(p.members.map(i=>w.game.creeps[i].id),['medic','blade']);
    for(const [k,cap]of Object.entries({links:196,allyChecks:196,assignments:81,supportPairs:324}))assert(p.work[k]<=cap,k);
    assert.equal(d.work.queries,0);assert(d.work.neighbours<=112);
    const decisions=w.logs.filter(r=>r.type==='action-decision'&&r.channel==='movement');
    assert.equal(decisions.length,14);
    for(const c of w.myCreeps){
        assert(decisions.some(d=>d.actorId===c.id));
        assert(w.calls.filter(a=>a.id===c.id&&['move','moveTo'].includes(a.method)).length<=1);
    }
    for(const i of p.members){assert(d.ownedMask&(1<<i));assert(d.evadingMask&(1<<i));}
    assert(!w.calls.some(c=>c.method==='moveTo'));
    const closure=w.logs.find(r=>r.type==='evidence-coverage');assert(closure);
    assert.equal(closure.phase,'after-actions');assert.equal(closure.buildId,w.game.buildId);
    const records=w.logs.filter(r=>Number.isInteger(r.sequence)&&r.type!=='evidence-coverage');
    assert.equal(records.length,closure.sequence);
    records.forEach((r,i)=>assert.equal(r.sequence,i));
}
for(let n=0;n<4;n++)for(let outcome=0;outcome<4;outcome++)
test(`real-loop pair ownership and independent displacement n=${n} outcome=${outcome}`,async t=>{
    const w=await world(t,{n});w.step(1);check(w);
    const h=w.actor('medic'),f=w.actor('blade');
    const hp=w.calls.find(c=>c.id===h.id&&c.method==='move')??h;
    const fp=w.calls.find(c=>c.id===f.id&&c.method==='move')??f;
    assert(range(outcome&1?hp:h,outcome&2?fp:f)<=3);
    w.observe(w.calls.filter(c=>c.method==='move'&&(c.id===h.id?outcome&1:c.id===f.id?outcome&2:false)));
    w.step(2);assert.equal(w.game.flagRaid.phase,'active');
    assert(!w.logs.some(r=>r.reason==='unexpected-displacement'));
});
test('default-off configuration retains ordinary loop and no pair work',async t=>{
    assert.equal(configuration.flagRaidExperiment,false);assert.equal(configuration.oneHealerEscortExperiment,true);
    const w=await world(t,{enabled:false});w.step(1);assert.equal(w.game.flagRaid,undefined);
});
test('incompatible raid is rejected before pair selection or routing',async t=>{
    const w=await world(t,{extra:{twoWingExperiment:true}});w.step(1);
    assert.equal(w.game.flagRaid.reason,'incompatible-configuration');assert.equal(w.game.flagRaid.pairEscape,undefined);
});
test('real-loop owned hold and actual failed move do not imply displacement',async t=>{
    const w=await world(t);w.actor('medic').fatigue=1;w.returns.set('blade',-11);w.step(1);check(w);
    assert(!w.calls.some(c=>c.id==='medic'&&c.method==='move'));
    assert(w.logs.some(r=>r.type==='action-decision'&&r.actorId==='medic'&&r.reason==='flag-raid-route-hold'));
    assert(w.logs.some(r=>r.type==='action-attempt'&&r.actorId==='blade'));
    w.step(2);assert.equal(w.game.flagRaid.phase,'active');
});
test('new urgent pressure releases pair selection immediately',async t=>{
    const w=await world(t);w.step(1);check(w);
    Object.assign(w.enemies.find(c=>c.body.some(p=>p.type==='attack')),{x:43,y:50});w.step(2);
    assert.equal(w.game.flagRaid.pairEscape.reason,'no-pair');assert(w.calls.some(c=>c.id==='blade'&&c.method==='move'));
});
test('observed healer loss clears the certificate and ownership without reacquisition',async t=>{
    const w=await world(t);w.step(1);check(w);w.actor('medic').hits=0;w.step(2);
    const d=w.game.flagRaid,i=w.game.creeps.findIndex(c=>c.id==='medic');
    assert.equal(d.pairEscape.reason,'no-pair');assert.equal(d.pairEscape.members,undefined);
    assert.equal(d.ownedMask&(1<<i),0);assert(!w.calls.some(c=>c.id==='medic'&&c.method==='move'));
});
