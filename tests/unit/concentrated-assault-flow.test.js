// Real raid/loop/executor; only observation, terrain and API results are supplied.
import test from 'node:test';
import assert from 'node:assert/strict';
import {world} from '../fixtures/concentrated-assault-world.js';
import {adoptionFlow} from '../fixtures/opening-adoption-flow-world.js';
import {TestCostMatrix} from '../fixtures/arena-cost-matrix.js';
import {planFlagRaid} from '../../src/strategy/flag-raid.js';
import * as config from '../../src/config.js';
const range=(a,b)=>Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y));
const options={compatible:true,localGroup:true,groupTravelDetour:true,concentratedAssault:true,
    terrainAt:()=>0,CostMatrix:TestCostMatrix,search:()=>({path:[],incomplete:true,ops:0})};
const switches={flagRaidExperiment:true,raidLocalGroupExperiment:true,raidGroupTravelDetourExperiment:true,
    raidConcentratedAssaultExperiment:true};
const groupIds=['medic','blade','guardM0','guardM1','guardM2'];
function pureWorld(){const w=world();w.o.tick=1;return w;}
function supply(w,p,mask=31){
    for(const[id,q]of p.moves)if(q&&(mask&(1<<groupIds.indexOf(id))))Object.assign(w.o.myCreeps.find(c=>c.id===id),q);
    w.o.tick++;
}
function start(){const w=pureWorld();let p=planFlagRaid(w.o,null,options);assert.equal(p.state.phase,'active');
    w.o.tick++;p=planFlagRaid(w.o,p.state,options);assert.equal(p.state.assault?.phase,'active');return {w,p};}
function contact(){let {w,p}=start();
    for(let i=0;i<40;i++){
        if(p.meleeFocus&&p.meleeFocus.participants.every(c=>range(c,p.meleeFocus.target)<=1))return {w,p};
        supply(w,p);p=planFlagRaid(w.o,p.state,options);assert.equal(p.state.phase,'active');assert.equal(p.state.assault?.phase,'active');
    }assert.fail('no four-weapon contact');
}
function woundHealer(w){const c=w.o.myCreeps.find(c=>c.id==='medic');const part=c.body.find(p=>p.type==='heal'&&p.hits>0);c.hits-=part.hits;part.hits=0;}
async function flow(t,overrides={},symmetry=0){
    const source=world(symmetry);
    const w=await adoptionFlow(t,{opening:false,probe:false,adoption:false,configurationOverrides:{...switches,...overrides},configure(w){
        for(const c of [...w.myCreeps,...w.enemies]){const p=source.o.creeps.find(p=>p.id===c.id);Object.assign(c,{x:p.x,y:p.y});}
        for(const f of w.flags){const p=source.o.flags.find(p=>p.id===f.id);Object.assign(f,{x:p.x,y:p.y,my:p.my});}
    }});
    w.spacing.terrainAt=()=>0;w.searchPath=()=>({path:[],incomplete:true,ops:0});return w;
}
function owned(w){const raid=w.game.flagRaid;assert.equal(raid.phase,'active');
    for(const c of w.myCreeps.filter(c=>c.hits>0))assert(raid.ownedMask&(1<<w.spacing.creeps.indexOf(c)));
    assert(!w.calls.some(c=>c.method==='moveTo'));
}
test('assault gate is false and missing dependent options reject before planning',()=>{
    assert.equal(config.raidConcentratedAssaultExperiment,false);assert.equal(config.flagRaidExperiment,false);
    for(const override of [{localGroup:false},{groupTravelDetour:false},{concentratedAssault:'true'}]){
        const w=pureWorld();const p=planFlagRaid(w.o,null,{...options,...override});
        assert.equal(p.state.reason,'incompatible-configuration');assert([...p.moves.values()].every(q=>q===null));
    }
});
test('assembly reserves all five members, including omitted helper holds',()=>{
    const {w,p}=start();assert.equal(p.state.assault.ids.length,5);assert.equal(p.state.contest,null);
    for(const row of p.state.assault.frame)assert.deepEqual(p.moves.get(row.id),row.next);
    assert.equal(p.moves.size,14);assert.equal(p.diagnostic.assault.reason,'assemble');
});
for(let mask=0;mask<32;mask++)test(`controller accepts independent assault arrivals mask=${mask}`,()=>{
    const {w,p}=contact();supply(w,p,mask);woundHealer(w);const q=planFlagRaid(w.o,p.state,options);
    assert.equal(q.state.phase,'active');assert.equal(q.state.assault.phase,'withdraw');assert.equal(q.meleeFocus,undefined);
    for(const row of q.state.assault.frame)assert.deepEqual(q.moves.get(row.id),row.next);
});
test('blocked withdrawal hands back to bounded raid evasion once, never rearms',()=>{
    let {w,p}=contact();supply(w,p,0);woundHealer(w);
    const blocked={...options,terrainAt:()=>1};p=planFlagRaid(w.o,p.state,blocked);const until=p.state.assault.withdrawUntil;
    while(w.o.tick<until){assert.equal(p.state.assault.phase,'withdraw');supply(w,p,0);p=planFlagRaid(w.o,p.state,blocked);}
    assert.equal(p.state.assault.reason,'withdrawal-deadline');assert.equal(p.diagnostic.assault.fallback,'raid-evasion');assert.equal(p.moves.size,14);
    assert([...p.moves.values()].every(q=>q===null));assert.equal(p.meleeFocus,undefined);
    supply(w,p,0);p=planFlagRaid(w.o,p.state,options);assert.equal(p.state.assault.reason,'withdrawal-deadline');
    assert.equal(p.diagnostic.assault,undefined);assert([...p.moves.values()].some(Boolean));assert.equal(p.moves.size,14);
});
test('dead healer survivors stay raid-owned and evade without fabricated support',()=>{
    let {w,p}=contact();supply(w,p,0);const h=w.o.myCreeps.find(c=>c.id==='medic');h.hits=0;h.body.forEach(p=>p.hits=0);
    p=planFlagRaid(w.o,p.state,options);assert.equal(p.state.phase,'active');assert.equal(p.state.assault.phase,'finished');
    assert.equal(p.state.assault.reason,'capability-or-support');assert.equal(p.diagnostic.assault.fallback,'raid-evasion');
    assert.equal(p.moves.size,13);assert(!p.moves.has(h.id));assert.equal(p.meleeFocus,undefined);
});
for(const mutate of [s=>s.assault.ids.pop(),s=>s.assault.frame[0].next={x:99,y:99},s=>s.assault.started=0,
    s=>s.assault.healParts=0,s=>s.assault.phase='other'])test(`invalid assault state fails with complete raid holds: ${mutate}`,()=>{
    const {w,p}=start();const state=structuredClone(p.state);mutate(state);w.o.tick++;
    const q=planFlagRaid(w.o,state,options);assert.equal(q.state.reason,'state-unavailable');assert.equal(q.moves.size,14);assert([...q.moves.values()].every(q=>q===null));
});
for(let symmetry=0;symmetry<8;symmetry++)test(`real tick owns assembly, four attacks and withdrawal orientation=${symmetry}`,async t=>{
    const w=await flow(t,{},symmetry);w.step(1);w.step(2);let contactTick=null;
    assert.equal(w.game.flagRaid.assault?.reason,'assemble');
    for(let tick=3;tick<45;tick++){
        w.observe();w.step(tick);owned(w);assert.equal(w.game.flagRaid.assault.phase,'active');
        const attacks=w.calls.filter(c=>groupIds.includes(c.id)&&c.method==='attack');
        if(attacks.length===4&&new Set(attacks.map(c=>c.target)).size===1){contactTick=tick;break;}
    }
    assert(contactTick);w.observe();const h=w.actor('medic'),part=h.body.find(p=>p.type==='heal'&&p.hits>0);h.hits-=part.hits;part.hits=0;
    w.step(contactTick+1);owned(w);assert.equal(w.game.flagRaid.assault.phase,'withdraw');assert.equal(w.game.flagRaid.assault.reason,'healing-capacity');
    assert(w.calls.some(c=>['heal','rangedHeal'].includes(c.method)));
    t.diagnostic(JSON.stringify({orientation:symmetry,firstFourAttackTick:contactTick,withdrawalTick:contactTick+1}));
});
test('real loop disabled option leaves the established quartet rejection unchanged',async t=>{
    const w=await flow(t,{raidConcentratedAssaultExperiment:false});w.step(1);w.step(2);owned(w);
    assert.equal(w.game.flagRaid.assault,undefined);assert.equal(w.game.flagRaid.contest.reason,'no-supported-advantage');
});
test('real loop rejects orphan assault switch without enabling another profile',async t=>{
    const w=await flow(t,{flagRaidExperiment:false});w.step(1);
    assert.equal(w.game.flagRaid.reason,'incompatible-configuration');assert(!w.calls.some(c=>['move','moveTo'].includes(c.method)));
});
test('real loop failed moves keep the original clock; tick reset permits a new match only',async t=>{
    const w=await flow(t);w.step(1);w.step(2);const deadline=w.game.flagRaid.assault.deadline;
    for(const id of groupIds)w.returns.set(id,-11);
    for(let tick=3;tick<deadline;tick++){w.step(tick);owned(w);assert.equal(w.game.flagRaid.assault.deadline,deadline);}
    w.step(deadline);owned(w);assert.equal(w.game.flagRaid.assault.phase,'finished');assert.equal(w.game.flagRaid.assault.reason,'deadline');
    w.step(deadline+1);owned(w);assert.equal(w.game.flagRaid.assault,undefined);
    w.step(1);w.step(2);owned(w);assert.equal(w.game.flagRaid.assault.phase,'active');assert.equal(w.game.flagRaid.assault.deadline,deadline);
});
test('real loop healer death keeps every survivor under raid ownership',async t=>{
    const w=await flow(t);w.step(1);w.step(2);
    for(let tick=3;tick<=30;tick++){w.observe();w.step(tick);owned(w);}
    w.observe();const h=w.actor('medic');h.hits=0;h.body.forEach(p=>p.hits=0);
    // Explicit next observation removes the destroyed actor from the API roster.
    w.myCreeps.splice(w.myCreeps.indexOf(h),1);w.spacing.creeps.splice(w.spacing.creeps.indexOf(h),1);
    w.step(31);owned(w);
    assert.equal(w.game.flagRaid.assault.fallback,'raid-evasion');assert.equal(w.game.flagRaid.assault.reason,'capability-or-support');
    assert(!w.calls.some(c=>c.id===h.id));assert(w.calls.some(c=>groupIds.includes(c.id)&&c.method==='move'));
});
test('duplicate observation holds without spending or renewing the assault; a gap stops safely',()=>{
    const {w,p}=start();const duplicate=planFlagRaid(w.o,p.state,options);
    assert.equal(duplicate.state,p.state);assert([...duplicate.moves.values()].every(q=>q===null));assert.equal(duplicate.meleeFocus,undefined);
    w.o.tick+=2;const gap=planFlagRaid(w.o,p.state,options);assert.equal(gap.state.reason,'observation-gap');assert.equal(gap.moves.size,14);
});
test('an existing quartet retains priority with the assault option enabled',()=>{
    const w=pureWorld();w.o.enemies.forEach((c,i)=>Object.assign(c,{x:90+i%4,y:90+Math.floor(i/4)}));
    const h=w.o.myCreeps.find(c=>c.id!=='medic'&&c.body.some(p=>p.type==='heal'));
    const ranged=w.o.myCreeps.filter(c=>c.body.some(p=>p.type==='ranged_attack')).slice(0,3);
    Object.assign(h,{x:35,y:40});ranged.forEach((c,i)=>Object.assign(c,{x:36,y:39+i}));
    const p=planFlagRaid(w.o,null,options);assert.equal(p.state.contest?.phase,'active');w.o.tick++;
    const q=planFlagRaid(w.o,p.state,options);assert.equal(q.state.contest?.phase,'active');assert.equal(q.state.assault,undefined);
    assert.deepEqual(q.state.contest.ids,p.state.contest.ids);
});
