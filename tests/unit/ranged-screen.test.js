// Invented first-contact geometry; no replay reader, resolver or predicted HP.
import test from 'node:test';
import assert from 'node:assert/strict';
import {adoptionFlow} from '../fixtures/opening-adoption-flow-world.js';
import * as configuration from '../../src/config.js';
import {validActionDecision,validActionAttempt,summarizeDiagnosticCoverage} from '../../tools/replay-logs.js';
const front='bow1',medic='guardH2';
const range=(a,b)=>Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y));
const point=c=>({x:c.x,y:c.y}),cell=c=>`${c.x},${c.y}`;
const has=(c,k)=>c.body.some(p=>p.type===k&&p.hits>0);
const movement=(w,id)=>w.calls.filter(c=>c.id===id&&['move','moveTo'].includes(c.method));
const decision=(w,id)=>w.logs.find(d=>d.type==='action-decision'&&d.channel==='movement'&&d.actorId===id);
const tactics=w=>w.calls.filter(c=>!['move','moveTo'].includes(c.method));
function arrange(w,{inRange=false,cohort=false,rotate=false}={}){
    w.myCreeps.forEach((c,i)=>Object.assign(c,{x:27+i%5,y:24+Math.floor(i/5)}));
    w.enemies.forEach((c,i)=>Object.assign(c,{x:2+i%4,y:2+Math.floor(i/4)}));
    Object.assign(w.actor(front),{x:inRange?19:20,y:20});Object.assign(w.actor(medic),{x:21,y:22});
    const shooters=w.enemies.filter(c=>has(c,'ranged_attack')).sort((a,b)=>a.id.localeCompare(b.id));
    assert.equal(shooters.length,5);
    for(let i=0;i<4;i++)Object.assign(shooters[i],{x:16,y:[20,19,21,22][i]});
    if(cohort)for(const [id,p]of [['bow2',{x:18,y:19}],['guardR0',{x:18,y:21}],['guardR1',{x:18,y:22}]])Object.assign(w.actor(id),p);
    w.flags.forEach((f,i)=>Object.assign(f,{exists:true,my:undefined,x:70+i,y:10}));
    w.spacing.terrainAt=()=>0;
    if(rotate)for(const c of [...w.myCreeps,...w.enemies,...w.flags])[c.x,c.y]=[99-c.y,c.x];
    w.distinct();
}
const world=(t,options={},enabled=true,extra={})=>adoptionFlow(t,{opening:false,probe:false,adoption:false,
    configurationOverrides:{firstContactApproachExperiment:true,rangedScreenExperiment:enabled,...extra},configure:w=>arrange(w,options)});
function frame(w,tick){
    const before=JSON.stringify(w.spacing.creeps.map(c=>[c.id,c.x,c.y,c.hits,c.body]));w.step(tick);
    assert.equal(JSON.stringify(w.spacing.creeps.map(c=>[c.id,c.x,c.y,c.hits,c.body])),before);
    assert.equal(w.requests.length,0);assert.equal(w.matrices,0);
    for(const c of w.myCreeps){assert(movement(w,c.id).length<=1);assert.equal(w.logs.filter(d=>d.type==='action-decision'&&d.channel==='movement'&&d.actorId===c.id).length,1);}
    const diagnostics=w.logs.filter(d=>['membership-baseline','membership-change','action-decision','action-attempt','runtime-cpu','evidence-coverage'].includes(d.type));
    for(const d of diagnostics){if(d.type==='action-decision')assert(validActionDecision(d));if(d.type==='action-attempt')assert(validActionAttempt(d));}
    const c=summarizeDiagnosticCoverage([JSON.stringify(w.game)],diagnostics.map(entry=>({type:entry.type,entry,raw:JSON.stringify(entry)})));
    assert.deepEqual(c.completeTicks,[tick]);assert.deepEqual(c.correlationIssues,[]);
}
const shooting=(c,e)=>has(c,'ranged_attack')&&range(c,e)<=3||has(c,'attack')&&range(c,e)<=1;

test('all options remain off except unchanged escort',()=>{
    for(const [k,v]of Object.entries(configuration))if(k.endsWith('Experiment'))assert.equal(v,k==='oneHealerEscortExperiment',k);
});
test('existing contact support can admit one shooter against four while retaining healer access',async t=>{
    const w=await world(t,{},false);frame(w,1);assert.equal(decision(w,front).reason,'supported-combat-step');
    const p=point(decision(w,front).actions[0].target);assert.equal(range(p,w.actor(medic)),2);
    for(let y=21;y<=23;y++)for(let x=20;x<=22;x++)assert(range(p,{x,y})<=3);
    assert.equal(w.enemies.filter(e=>shooting(e,p)).length,4);
    assert.equal(w.myCreeps.filter(c=>w.enemies.some(e=>shooting(c.id===front?{...c,...p}:c,e))).length,1);
});
test('isolated multi-shooter entry uses only the original two pauses and never replenishes on retarget',async t=>{
    const w=await world(t);
    for(let tick=1;tick<=2;tick++){frame(w,tick);assert.equal(decision(w,front).reason,'await-ranged-screen');assert.equal(movement(w,front).length,0);}
    w.enemies.filter(c=>has(c,'ranged_attack')).forEach(c=>c.id='retarget-'+c.id);
    frame(w,3);assert.equal(decision(w,front).reason,'combat-approach');
    frame(w,1);assert.equal(decision(w,front).reason,'await-ranged-screen');
});
test('outgunned in-range ranged actor withdraws on a proven adjacent cell and keeps its current attack',async t=>{
    const off=await world(t,{inRange:true},false);frame(off,1);const old=tactics(off);
    const on=await world(t,{inRange:true});frame(on,1);assert.equal(decision(on,front).reason,'ranged-screen-withdraw');
    const p=decision(on,front).actions[0].target;assert.equal(range(on.actor(front),p),1);
    assert(on.enemies.filter(e=>shooting(e,p)).length<4);assert.deepEqual(tactics(on),old);
    assert(on.calls.some(c=>c.id===front&&c.method==='rangedAttack'));
    assert.equal(decision(on,medic).reason,decision(off,medic).reason);
});

for(const rc of [-11,null,0])test(`withdraw call ${rc} never implies displacement`,async t=>{
    const w=await world(t,{inRange:true});w.returns.set(front,rc);frame(w,1);
    assert.equal(decision(w,front).reason,'ranged-screen-withdraw');
    assert.equal(w.logs.find(d=>d.type==='action-attempt'&&d.actorId===front&&d.channel==='movement').returnCode,rc);
    const before=point(w.actor(front));frame(w,2);assert.deepEqual(point(w.actor(front)),before);
    assert.equal(decision(w,front).reason,'ranged-screen-withdraw');
});
test('observed local cohort readiness admits the original supported approach',async t=>{
    const w=await world(t,{cohort:true});frame(w,1);
    assert.equal(decision(w,front).reason,'supported-combat-step');
});
test('rotating geometry rotates withdrawal without a preferred world axis',async t=>{
    const a=await world(t,{inRange:true});frame(a,1);const p=decision(a,front).actions[0].target;
    const w=await world(t,{inRange:true,rotate:true});frame(w,1);
    assert.equal(decision(w,front).reason,'ranged-screen-withdraw');
    assert.deepEqual(point(decision(w,front).actions[0].target),{x:99-p.y,y:p.x});
});
test('single enemy ranged contact retains existing decisions',async t=>{
    const w=await world(t,{inRange:true});
    w.enemies.filter(c=>has(c,'ranged_attack')).slice(1).forEach((c,i)=>Object.assign(c,{x:2+i,y:8}));
    frame(w,1);assert.equal(decision(w,front).reason,'combat-in-range');
});
for(const config of [{firstContactApproachExperiment:false},{twoWingExperiment:true},
    {combatApproachSupportExperiment:true},{rangedScreenExperiment:'unknown'}])test(`configuration rejects screening: ${JSON.stringify(config)}`,async t=>{
    const w=await world(t,{inRange:true},true,config);frame(w,1);
    assert(!w.logs.some(d=>['ranged-screen-withdraw','await-ranged-screen'].includes(d.reason)));
    if(config.twoWingExperiment)assert.equal(w.game.twoWing.queries,0);
});
test('opening rejects before route work; owned-rally options may compose',async t=>{
    const w=await adoptionFlow(t,{opening:true,probe:false,adoption:false,configurationOverrides:{rangedScreenExperiment:true}});
    frame(w,1);assert.equal(w.d.phase,'finished');
    const on=await world(t,{inRange:true},true,{outerRallyExperiment:true,rallyHealerSupportExperiment:true});frame(on,1);
    // This declared near-contact fixture cannot acquire an early rally; screen
    // remains an ordinary tactical option, not new route/ownership authority.
    assert.equal(decision(on,front).reason,'ranged-screen-withdraw');
});

import {prepareRangedScreen} from '../../src/tactics/ranged-screen.js';
function unit(id,x,y,types,my=true){return {id,x,y,my,exists:true,hits:types.length*100,hitsMax:types.length*100,fatigue:0,
    body:types.map(type=>({type,hits:100})),move(){return 0;},getRangeTo(p){return range(this,p);}};}
function flagSet(){return ['eff_damage_taken_modifier','eff_heal_modifier','eff_heal_modifier','eff_attack_modifier',
    'eff_attack_modifier','eff_ranged_attack_modifier','eff_ranged_attack_modifier'].map((effectType,i)=>
    ({id:'f'+i,exists:true,my:undefined,x:70+i,y:10,effectType,scorePerTick:i===0?5:i<3?4:3}));}
function small(entry=false){
    const c=unit('c',entry?20:19,20,['ranged_attack','move']),h=unit('h',21,22,['heal','move']),rear=unit('rear',27,24,['attack','move']);
    const enemies=[20,19,21,22].map((y,i)=>unit('e'+i,16,y,['ranged_attack','move'],false));
    const prepared=new Map([['c',{method:entry?'move':null,plan:{target:entry?{x:19,y:20}:null,targetKind:entry?'position':null,
        outcome:entry?'selected':'hold',reason:entry?'supported-combat-step':'combat-in-range',engagement:{id:'e0',outsideTicks:0}}}],
        ['h',{method:null,plan:{target:null,reason:'injured-ally-in-range'}}],['rear',{method:'moveTo',plan:{target:{x:70,y:10},reason:'flag-fallback'}}]]);
    return {friends:[c,h,rear],enemies,prepared,spacing:{creeps:[c,h,rear,...enemies],flags:flagSet(),terrainAt:()=>0},excluded:new Set()};
}
const assess=w=>prepareRangedScreen(w.friends,w.enemies,w.prepared,w.spacing,w.excluded);
function add(w,c,record){w.friends.push(c);w.spacing.creeps.push(c);w.prepared.set(c.id,record);}
function envelope(c,r){
    if(!r.method)return [point(c)];
    if(r.method==='move')return [point(c),point(r.plan.target)];
    return Array.from({length:9},(_,i)=>({x:c.x+i%3-1,y:c.y+Math.floor(i/3)-1}));
}

test('private planning preserves input maps, native inherited fields and the existing enemy engagement',()=>{
    const w=small(),before=JSON.stringify([...w.prepared]);
    for(const c of w.spacing.creeps){const p={};for(const k of ['id','x','y','my','exists','hits','hitsMax','fatigue','body']){p[k]=c[k];delete c[k];}Object.setPrototypeOf(c,p);}
    const result=assess(w);assert.equal(result.plans.get('c').plan.reason,'ranged-screen-withdraw');
    assert.equal(JSON.stringify([...w.prepared]),before);assert.equal(result.plans.get('c').plan.engagement,w.prepared.get('c').plan.engagement);
});
test('one ally covering several shooters is counted once, not four times',()=>{
    const w=small(true);add(w,unit('peer',18,20,['ranged_attack','move']),{method:null,plan:{reason:'combat-in-range',target:null}});
    assert.equal(assess(w).plans.get('c').plan.reason,'await-ranged-screen');
});
test('opaque peer destinations and their stays cannot certify a future cohort arrival',()=>{
    const w=small(true);
    for(const [i,y]of [17,18,21].entries())add(w,unit('peer'+i,19,y,['ranged_attack','move']),
        {method:'moveTo',plan:{target:{x:16,y:20},reason:'flag-fallback'}});
    assert.equal(assess(w).plans.get('c').plan.reason,'await-ranged-screen');
});
test('a currently capable cohort whose full envelopes retain access avoids the isolated-entry gate',()=>{
    const w=small(true);
    for(const [i,y]of [19,21,22].entries())add(w,unit('peer'+i,18,y,['ranged_attack','move']),
        {method:null,plan:{target:null,reason:'combat-in-range'}});
    const {plans}=assess(w);assert.equal(plans.get('c'),w.prepared.get('c'));
    const peers=w.friends.filter(c=>c.id.startsWith('peer'));
    // Every peer retains an attack opportunity even if a different peer's new
    // withdrawal actually moves or stays; no arrival is inferred from a call.
    for(const c of peers)for(const p of envelope(c,plans.get(c.id)))assert(w.enemies.some(e=>range(p,e)<=3));
});
test('independent healer/weapon move-stay products retain one same support witness',()=>{
    for(const healMethod of [null,'move','moveTo']){
        const w=small(),h=w.friends[1];w.prepared.set('h',{method:healMethod,plan:{target:healMethod==='move'?{x:22,y:22}:healMethod==='moveTo'?{x:70,y:10}:null,reason:'test-healer-order'}});
        const {plans}=assess(w),record=plans.get('c');assert.equal(record.plan.reason,'ranged-screen-withdraw');
        for(const p of envelope(w.friends[0],record))for(const q of envelope(h,plans.get('h')))assert(range(p,q)<=3);
        assert.equal(plans.get('h'),w.prepared.get('h'));
    }
});
test('existing direct healing band is preserved across all admitted withdrawal outcomes',()=>{
    const w=small();Object.assign(w.friends[1],{x:18,y:20});
    // This exit reduces shooter exposure and retains range3, but loses the
    // existing direct-heal band. It must not be admitted.
    w.spacing.terrainAt=p=>cell(p)==='20,21'?0:1;
    assert.equal(assess(w).plans.get('c'),w.prepared.get('c'));
});
test('two different healers cannot stitch a current and next witness',()=>{
    const w=small();Object.assign(w.friends[1],{x:16,y:23});
    add(w,unit('h2',23,21,['heal','move']),{method:null,plan:{target:null,reason:'injured-ally-in-range'}});
    w.spacing.terrainAt=p=>cell(p)==='20,21'?0:1;
    assert.equal(assess(w).plans.get('c'),w.prepared.get('c'));
});
test('terrain, occupancy, reservations, uncaptured flags and new shooter exposure retain original holds',()=>{
    for(const type of ['wall','swamp','occupied','reserved','flag','new-shooter']){
        const w=small();w.spacing.terrainAt=p=>cell(p)==='20,21'?0:1;
        if(type==='wall')w.spacing.terrainAt=()=>1;
        if(type==='swamp')w.spacing.terrainAt=()=>2;
        if(type==='occupied')add(w,unit('block',20,21,['move']),{method:null,plan:{target:null,reason:'hold'}});
        if(type==='reserved')w.spacing.reserved=new Set(['20,21']);
        if(type==='flag')Object.assign(w.spacing.flags[0],{x:20,y:21});
        if(type==='new-shooter'){const e=unit('new',23,21,['ranged_attack','move'],false);w.enemies.push(e);w.spacing.creeps.push(e);}
        assert.equal(assess(w).plans.get('c'),w.prepared.get('c'),type);
    }
});
test('equal best regroup cells do not select an ID or axis tie-break',()=>{
    const w=small();Object.assign(w.friends[1],{x:21,y:20});Object.assign(w.friends[2],{x:27,y:20});
    w.spacing.terrainAt=p=>['20,19','20,21'].includes(cell(p))?0:1;
    assert.equal(assess(w).plans.get('c'),w.prepared.get('c'));
});
test('malformed observations, ownership, priority, hybrid or unavailable move never replace the original plan',()=>{
    for(const change of [w=>w.prepared.get('c').objectiveOwned=true,w=>w.prepared.get('c').engagementOwned=true,
        w=>w.excluded.add('c'),w=>w.excluded.add('h'),w=>w.friends[0].fatigue=1,w=>w.friends[0].move=undefined,
        w=>w.friends[0].body.push({type:'attack',hits:0}),w=>w.friends[0].body.push({type:'heal',hits:0}),
        w=>w.prepared.get('c').plan.reason='ranged-melee-retreat',w=>w.prepared.get('c').plan.engagement.rejoin={},
        w=>w.prepared.set('foreign',{plan:{target:null},method:null}),w=>w.spacing.flags={},w=>w.spacing.flags=[undefined],w=>w.spacing.flags.pop(),w=>w.friends[0].x=NaN,
        w=>w.friends[0].body.push(null),w=>w.friends[0].body.push({type:'unknown',hits:100}),w=>w.friends[0].exists=undefined,
        w=>w.friends[0].hits=1.5,w=>w.spacing.creeps.push(w.friends[0]),
        w=>{const e=unit('melee',18,20,['attack','move'],false);w.enemies.push(e);w.spacing.creeps.push(e);}]){
        const w=small();change(w);assert.equal(assess(w).plans.get('c'),w.prepared.get('c'));
    }
});
test('terrain failure discards every tentative change, including an earlier entry hold',()=>{
    const w=small(true),c=unit('second',19,21,['ranged_attack','move']);
    add(w,c,{method:null,plan:{target:null,reason:'combat-in-range',engagement:{id:'e0'}}});
    w.spacing.terrainAt=()=>{throw Error('controlled terrain failure');};
    const {plans}=assess(w);assert.equal(plans.get('c'),w.prepared.get('c'));assert.equal(plans.get('second'),w.prepared.get('second'));
});
test('fourteen friends/enemies bound local, readiness and support work; oversized input bypasses',()=>{
    const w=small();w.friends=[];
    for(let i=0;i<13;i++)w.friends.push(unit('c'+i,i<7?20:21,20+i%7,['ranged_attack','move']));
    w.friends.push(unit('h',23,23,['heal','move']));
    w.enemies=Array.from({length:14},(_,i)=>unit('e'+i,i<7?17:16,19+i%7,['ranged_attack','move'],false));
    w.spacing.creeps=[...w.friends,...w.enemies];w.prepared=new Map(w.friends.map(c=>[c.id,{method:null,plan:{target:null,
        reason:c.id==='h'?'injured-ally-in-range':'combat-in-range',engagement:{id:'e0'}}}]));
    const {plans,work}=assess(w);assert.equal(work.cells,56);
    assert(work.cells<=112&&work.terrainReads<=112&&work.outcomePoints<=126);
    assert(work.readinessComparisons<=1764&&work.threatComparisons<=1764&&work.readinessUnions<=1764);
    assert(work.supportComparisons<=3969&&work.regroupTerms<=1456);
    const cells=[...plans.values()].filter(r=>r.plan.reason==='ranged-screen-withdraw').map(r=>cell(r.plan.target));assert.equal(new Set(cells).size,cells.length);
    add(w,unit('extra',40,40,['move']),{method:null,plan:{target:null}});assert.equal(assess(w).work.cells,0);
});


test('injured-ally healing and existing melee-pressure retreat retain their actual priorities',async t=>{
    for(const scenario of ['injury','melee']){
        const traces=[];
        for(const enabled of [false,true]){
            const w=await world(t,{inRange:true},enabled);
            if(scenario==='injury'){w.actor(front).hits-=10;w.actor(front).body.find(p=>p.type==='ranged_attack').hits-=10;}
            else Object.assign(w.enemies.find(e=>has(e,'attack')),{x:18,y:20});
            frame(w,1);
            if(scenario==='injury'){
                assert.equal(decision(w,medic).reason,'injured-ally-in-range');
                assert(w.calls.some(c=>c.id===medic&&c.method==='rangedHeal'&&c.target===front));
                if(enabled)assert.equal(decision(w,front).reason,'ranged-screen-withdraw');
                traces.push(tactics(w));
            }else{
                assert.equal(decision(w,front).reason,'ranged-melee-retreat');traces.push(w.calls);
            }
        }
        assert.deepEqual(traces[0],traces[1]);
    }
});

test('a new enemy advance triggers an observed withdrawal without resetting the shared pause count',async t=>{
    const w=await world(t);frame(w,1);assert.equal(decision(w,front).reason,'await-ranged-screen');
    // Declared one-cell enemy observations, not predicted enemy orders.
    for(const e of w.enemies.filter(e=>has(e,'ranged_attack')&&e.x===16))e.x=17;
    frame(w,2);assert.equal(decision(w,front).reason,'ranged-screen-withdraw');
    assert(w.calls.some(c=>c.id===front&&c.method==='rangedAttack'));
    const p=point(decision(w,front).actions[0].target);
    assert.equal(range(w.actor(front),p),1);assert(!w.spacing.creeps.some(c=>cell(c)===cell(p)));assert.equal(w.spacing.terrainAt(p),0);
    Object.assign(w.actor(front),p);w.distinct();assert.equal(w.enemies.filter(e=>shooting(e,w.actor(front))).length,0);
    frame(w,3);assert.equal(decision(w,front).reason,'await-ranged-screen');
    frame(w,4);assert.equal(decision(w,front).reason,'combat-approach','withdrawal does not replenish the two-pause allowance');
});
test('adverse strength mismatch remains explicit: equal opportunity counts are not a damage-capacity proof',()=>{
    const w=small(true);
    for(const [i,y]of [19,21,22].entries())add(w,unit('peer'+i,18,y,['ranged_attack','move']),
        {method:null,plan:{target:null,reason:'combat-in-range'}});
    for(const e of w.enemies){e.body=Array.from({length:12},(_,i)=>({type:i<6?'ranged_attack':'move',hits:100}));e.hits=e.hitsMax=1200;}
    assert.equal(assess(w).plans.get('c'),w.prepared.get('c'));
    assert.equal(w.friends.reduce((n,c)=>n+c.body.filter(p=>p.type==='ranged_attack'&&p.hits>0).length,0),4);
    assert.equal(w.enemies.reduce((n,c)=>n+c.body.filter(p=>p.type==='ranged_attack'&&p.hits>0).length,0),24);
});
