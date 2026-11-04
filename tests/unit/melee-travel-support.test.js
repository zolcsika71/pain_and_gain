// Invented quiet travel geometry, not a reconstruction or HP simulation.
import test from 'node:test';
import assert from 'node:assert/strict';
import {planFlagRaid,meleeTravelLimits,flagRaidLimits} from '../../src/strategy/flag-raid.js';
import {presetFixture} from '../fixtures/secondary-generated-world.js';
import {TestCostMatrix} from '../fixtures/arena-cost-matrix.js';
import {adoptionFlow} from '../fixtures/opening-adoption-flow-world.js';
import * as config from '../../src/config.js';

const range=(a,b)=>Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y));
function arrange(w){
    w.tick=1;
    w.myCreeps.forEach((c,i)=>{
        Object.assign(c,{x:10+i%4,y:80+Math.floor(i/4),fatigue:1});
        // No functioning ranged group can acquire the healer under test.
        for(const p of c.body)if(p.type==='ranged_attack')p.hits=0;
    });
    Object.assign(w.myCreeps.find(c=>c.id==='medic'),{x:40,y:50,fatigue:0});
    Object.assign(w.myCreeps.find(c=>c.id==='blade'),{x:43,y:50,fatigue:0});
    w.flags.forEach(f=>{f.my=true;});
    Object.assign(w.flags[0],{x:30,y:50,my:undefined});
    Object.assign(w.flags[1],{x:55,y:50,my:undefined});
    return w;
}
function world(){const w=arrange(presetFixture());w.creeps=[...w.myCreeps,...w.enemies];return w;}
const context={compatible:true,CostMatrix:TestCostMatrix,terrainAt:()=>0,search:()=>assert.fail('fatigued scouts need no native query')};
const actor=(w,id)=>w.myCreeps.find(c=>c.id===id);
function supported(w,p){
    const h=actor(w,'medic'),f=actor(w,'blade');
    for(const hp of [h,p.moves.get(h.id)??h])for(const fp of [f,p.moves.get(f.id)??f])
        assert(range(hp,fp)<=3,'quiet travel must preserve healing access for every move/stay outcome');
}
test('different flag gradients cannot separate a currently supported quiet melee/healer',()=>{
    const w=world(),p=planFlagRaid(w,null,context);
    assert.equal(p.state.phase,'active');supported(w,p);
    assert([...p.moves.values()].some(Boolean),'support is not a blanket army hold');
});

function verify(w,p){
    assert.equal(p.state.phase,'active');supported(w,p);
    const d=p.diagnostic.meleeTravel;assert(d);
    assert(d.pairs.some(([h,f])=>w.creeps[h].id==='medic'&&w.creeps[f].id==='blade'));
    for(const[k,cap]of Object.entries(meleeTravelLimits))assert(d.work[k]<=cap,k);
    for(const[k,cap]of Object.entries(flagRaidLimits))if(k in p.diagnostic.work)assert(p.diagnostic.work[k]<=cap,k);
    const steps=[...p.moves.values()].filter(Boolean);assert.equal(new Set(steps.map(p=>`${p.x},${p.y}`)).size,steps.length);
    for(const[id,q]of p.moves)if(q){assert.equal(range(actor(w,id),q),1);assert(!w.creeps.some(c=>c.hits>0&&range(c,q)===0));}
}
for(let symmetry=0;symmetry<4;symmetry++)for(let outcome=0;outcome<4;outcome++)
test(`quiet travel supports independent outcomes symmetry=${symmetry} outcome=${outcome}`,()=>{
    const w=world();for(const p of [...w.creeps,...w.flags]){
        if(symmetry&1)p.x=99-p.x;if(symmetry&2)p.y=99-p.y;
    }
    let previous=null,steps=0;
    for(let tick=1;tick<=12;tick++){
        w.tick=tick;const p=planFlagRaid(w,previous,context);verify(w,p);
        for(const[id,q]of p.moves)if(q&&(id==='medic'?outcome&1:id==='blade'?outcome&2:false)){Object.assign(actor(w,id),q);steps++;}
        previous=p.state;
    }
    if(outcome===3)assert(steps>10,'both actors must make sustained progress, not just one cosmetic step');
});
for(const id of ['medic','blade'])test(`fatigued ${id} holds without its partner abandoning support`,()=>{
    const w=world();actor(w,id).fatigue=3;const p=planFlagRaid(w,null,context);verify(w,p);assert.equal(p.moves.get(id),null);
});
test('blocked healer exits keep support while another safe member can advance',()=>{
    const w=world(),h=actor(w,'medic');
    const p=planFlagRaid(w,null,{...context,terrainAt:q=>range(q,h)===1?1:0});verify(w,p);
    assert.equal(p.moves.get(h.id),null);assert(p.moves.get('blade'));
});
for(const variant of ['dead','nonfunctioning','injured','hybrid','distant'])test(`unavailable ${variant} anchor leaves ordinary travel and no false certificate`,()=>{
    const w=world(),h=actor(w,'medic');
    const previous=variant==='dead'?planFlagRaid(w,null,context).state:null;
    if(previous)w.tick=2;
    if(variant==='dead')h.hits=0;
    if(variant==='nonfunctioning')for(const p of h.body)if(p.type==='heal')p.hits=0;
    if(variant==='injured')h.hits=Math.floor(h.hitsMax*.79);
    if(variant==='hybrid')h.body.push({type:'ranged_attack',hits:0});
    if(variant==='distant')h.x=20;
    const p=planFlagRaid(w,previous,context);assert.equal(p.state.phase,'active');assert(!p.diagnostic.meleeTravel.pairs.some(([,i])=>w.creeps[i].id==='blade'));
    assert(p.moves.get('blade'),'no distant recovery claim or unbounded waiting');
});

test('supported travellers reach and capture their flag under supplied movement observations',()=>{
    const w=world();let previous=null,captured=false;
    for(let tick=1;tick<=25;tick++){
        w.tick=tick;const p=planFlagRaid(w,previous,context);verify(w,p);
        for(const[id,q]of p.moves)if(q)Object.assign(actor(w,id),q);
        if(w.myCreeps.some(c=>range(c,w.flags[0])===0)){captured=true;break;}
        previous=p.state;
    }
    assert(captured,'preventing isolation must retain an actual flag-arrival path');
});
test('exact health boundary is admitted; current terrain refresh can cancel only new steps',()=>{
    const w=world();actor(w,'medic').hits=actor(w,'medic').hitsMax*.8;
    const p=planFlagRaid(w,null,context);verify(w,p);w.tick=2;
    const next=planFlagRaid(w,p.state,{...context,terrainAt:()=>1});
    assert.equal(next.state.phase,'active');assert([...next.moves.values()].every(x=>x===null));supported(w,next);
});
test('busy contest healer is not acquired by quiet travel',()=>{
    const w=world();
    for(const[id,x,y]of [['bow1',39,50],['bow2',40,49],['guardR0',41,49]]){
        const c=actor(w,id);Object.assign(c,{x,y,fatigue:0});for(const p of c.body)if(p.type==='ranged_attack')p.hits=100;
    }
    const p=planFlagRaid(w,null,context);assert.equal(p.state.phase,'active');
    const members=p.diagnostic.contest.members??[];assert(members.includes(w.creeps.indexOf(actor(w,'medic'))),'fixture must acquire the near healer');
    for(const[h,f]of p.diagnostic.meleeTravel?.pairs??[])assert(!members.includes(h)&&!members.includes(f));
});
test('oversized observation cannot spend quiet support work',()=>{
    const w=world();w.myCreeps.push({...actor(w,'blade'),id:'extra',x:44});w.creeps=[...w.myCreeps,...w.enemies];
    const p=planFlagRaid(w,null,context);assert.equal(p.state.reason,'observation-unavailable');assert.equal(p.diagnostic.meleeTravel,undefined);
});
test('new enemy pressure releases travel anchors to original non-worsening evasion',()=>{
    const w=world(),p=planFlagRaid(w,null,context);verify(w,p);w.tick=2;
    Object.assign(w.enemies[3],{x:48,y:50});
    const q=planFlagRaid(w,p.state,context);assert.equal(q.state.phase,'active');
    assert(!q.diagnostic.meleeTravel?.pairs.some(([,i])=>w.creeps[i].id==='blade'));
    assert(q.diagnostic.evadingMask&(1<<w.creeps.indexOf(actor(w,'blade'))));
});
test('duplicate observations hold without extra support work and gaps clear certificates',()=>{
    const w=world(),p=planFlagRaid(w,null,context);verify(w,p);
    const duplicate=planFlagRaid(w,p.state,context);assert([...duplicate.moves.values()].every(p=>p===null));assert.equal(duplicate.diagnostic.meleeTravel,undefined);
    w.tick=3;const gap=planFlagRaid(w,p.state,context);assert.equal(gap.state.reason,'observation-gap');assert.equal(gap.diagnostic.meleeTravel,undefined);
});
test('multiple melee followers retain every independent outcome with one healer',()=>{
    const w=world();for(const[id,x,y]of [['guardM0',43,48],['guardM1',43,52],['guardM2',42,53]])Object.assign(actor(w,id),{x,y,fatigue:0});
    const p=planFlagRaid(w,null,context);verify(w,p);assert.equal(p.diagnostic.meleeTravel.pairs.length,4);
    for(const[h,f]of p.diagnostic.meleeTravel.pairs)for(const hp of [w.creeps[h],p.moves.get(w.creeps[h].id)??w.creeps[h]])
        for(const fp of [w.creeps[f],p.moves.get(w.creeps[f].id)??w.creeps[f]])assert(range(hp,fp)<=3);
});
test('real loop config reaches quiet support with failed calls, holds and one movement pass',async t=>{
    const w=await adoptionFlow(t,{opening:false,probe:false,adoption:false,configurationOverrides:{flagRaidExperiment:true},configure:arrange});
    w.searchPath=context.search;w.spacing.terrainAt=()=>0;w.returns.set('blade',-11);w.step(1);
    const d=w.game.flagRaid;assert(d.meleeTravel.pairs.some(([h,f])=>w.game.creeps[h].id==='medic'&&w.game.creeps[f].id==='blade'));
    const moves=new Map(w.calls.filter(c=>c.method==='move').map(c=>[c.id,c]));supported(w,{moves});
    const decisions=w.logs.filter(r=>r.type==='action-decision'&&r.channel==='movement');assert.equal(decisions.length,14);
    assert(!w.calls.some(c=>c.method==='moveTo'));assert(w.logs.some(r=>r.type==='evidence-coverage'));
    for(const c of w.myCreeps)assert(w.calls.filter(a=>a.id===c.id&&a.method==='move').length<=1);
    w.step(2);assert.equal(w.game.flagRaid.phase,'active','failed scheduling must not imply observed displacement');
});
test('default-off loop has no quiet support policy or changed escort setting',async t=>{
    assert.equal(config.flagRaidExperiment,false);assert.equal(config.oneHealerEscortExperiment,true);
    const w=await adoptionFlow(t,{opening:false,probe:false,adoption:false,configure:arrange});w.step(1);assert.equal(w.game.flagRaid,undefined);
});
