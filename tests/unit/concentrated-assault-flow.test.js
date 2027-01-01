// Real raid/loop/executor; only observation, terrain and API results are supplied.
import test from 'node:test';
import assert from 'node:assert/strict';
import {world} from '../fixtures/concentrated-assault-world.js';
import {adoptionFlow} from '../fixtures/opening-adoption-flow-world.js';
import {TestCostMatrix} from '../fixtures/arena-cost-matrix.js';
import {planFlagRaid} from '../../src/strategy/flag-raid.js';
import {planConcentratedAssault} from '../../src/strategy/concentrated-assault.js';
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
test('reversing the seven flags keeps the admitted assault and its orders',()=>{
    const {w,p}=start();
    supply(w,p);
    const expected=planFlagRaid(w.o,p.state,options);
    assert.equal(expected.state.assault.phase,'active');
    assert.equal(w.o.flags.length,7);
    w.o.flags.reverse();
    const actual=planFlagRaid(w.o,p.state,options);
    assert.equal(actual.state.assault.phase,'active',actual.state.assault.reason);
    assert.deepEqual(actual.state.assault,expected.state.assault);
    for(const id of groupIds)assert.deepEqual(actual.moves.get(id),expected.moves.get(id));
});
test('all 5040 flag permutations preserve the assault target, focus, moves and work',()=>{
    const w=world();
    Object.assign(w.group[4],{x:30,y:42}); // Start assembled for the approach and focus checks.
    const plan=(flags,previous)=>planConcentratedAssault({...w.o,flags},previous,{read:w.read});
    const admitted=plan(w.o.flags,null);
    assert.equal(admitted.state.flagId,w.goal.id);
    w.o.tick++;
    const expected=plan(w.o.flags,admitted.state);
    assert.equal(expected.phase,'approach');
    assert(expected.focus);
    function* permutations(flags){
        if(!flags.length){yield [];return;}
        for(const flag of flags)
            for(const rest of permutations(flags.filter(f=>f!==flag)))yield [flag,...rest];
    }
    let count=0;
    for(const flags of permutations(w.o.flags.map(f=>Object.freeze({...f})))){
        Object.freeze(flags);
        assert.deepEqual(plan(flags,admitted.state),expected);
        count++;
    }
    assert.equal(count,5040);
});
test('assault binding still detects every static field on a non-target flag',()=>{
    const w=world(),plan=previous=>planConcentratedAssault(w.o,previous,{read:w.read});
    const {state}=plan(null);
    w.o.tick++;
    const index=w.o.flags.findIndex(f=>f.id!==state.flagId),flag=w.o.flags[index];
    for(const change of [{id:'replacement'},{x:flag.x+1},{y:flag.y+1},{effectType:'eff_heal_modifier'},{scorePerTick:4}]){
        w.o.flags[index]={...flag,...change};
        assert.equal(plan(state).state.reason,'observation-binding');
    }
});
test('raid rejects changed or invalid flag sets during an assault with complete holds',()=>{
    const {w,p}=start(),flags=w.o.flags;
    supply(w,p);
    const [first,...rest]=flags;
    for(const [observed,reason] of [
        [rest,'flags-unavailable'],
        [[...flags,{...first,id:'extra',x:1,y:1}],'flags-unavailable'],
        [[null,...rest],'flags-unavailable'],
        [[{...first,id:rest[0].id},...rest],'flags-unavailable'],
        [[{...first,scorePerTick:0},...rest],'flags-unavailable'],
        [[{...first,id:'replacement'},...rest],'flag-binding-changed'],
    ]){
        const q=planFlagRaid({...w.o,flags:observed},p.state,options);
        assert.equal(q.state.phase,'finished');
        assert.equal(q.state.reason,reason);
        assert.equal(q.moves.size,14);
        assert([...q.moves.values()].every(step=>step===null));
    }
});
test('rotated and shuffled observations allow execution, capture and no second assault',async t=>{
    const w=await flow(t);
    w.step(1);w.step(2);
    const admission=w.game.flagRaid.assault;
    assert.equal(admission.phase,'active');
    let seed=17;
    for(let tick=3;tick<=10;tick++){
        w.observe();
        if(tick===3)w.flags.push(w.flags.shift());
        else for(let i=w.flags.length-1;i>0;i--){
            seed=seed*16807%2147483647;
            const j=seed%(i+1);
            [w.flags[i],w.flags[j]]=[w.flags[j],w.flags[i]];
        }
        const order=w.flags.map(f=>f.id);
        w.step(tick);owned(w);
        assert.deepEqual(w.flags.map(f=>f.id),order);
        const assault=w.game.flagRaid.assault;
        assert.equal(assault.phase,'active');
        assert.equal(assault.deadline,admission.deadline);
        assert.deepEqual(assault.members,admission.members);
        assert(w.calls.some(c=>groupIds.includes(c.id)&&c.method==='move'));
    }
    w.observe();
    w.flags.find(f=>f.id==='north').my=true;
    w.step(11);
    assert.equal(w.game.flagRaid.assault.reason,'capture-observed');
    w.step(12);
    assert.equal(w.game.flagRaid.assault,undefined);
});
test('flag reordering cannot reset or interrupt an assault withdrawal',()=>{
    let {w,p}=contact();
    woundHealer(w);
    const until=w.o.tick+1+5;
    const blocked={...options,terrainAt:()=>1};
    do{
        supply(w,p,0);
        w.o.flags.reverse();
        p=planFlagRaid(w.o,p.state,blocked);
        if(w.o.tick===until)break;
        assert.equal(p.state.assault.phase,'withdraw');
        assert.equal(p.state.assault.reason,'healing-capacity');
        assert.equal(p.state.assault.withdrawUntil,until);
    }while(w.o.tick<until);
    assert.equal(p.state.assault.reason,'withdrawal-deadline');
});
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
