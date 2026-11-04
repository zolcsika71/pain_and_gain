// Generated geometry and observations only. No replay reader or move resolver.
import test from 'node:test';
import assert from 'node:assert/strict';
import {adoptionFlow} from '../fixtures/opening-adoption-flow-world.js';
import * as configuration from '../../src/config.js';
import {prepareRallyHealerSupport} from '../../src/tactics/rally-healer-support.js';
import {validActionDecision,validActionAttempt,summarizeDiagnosticCoverage} from '../../tools/replay-logs.js';

const front='bow1',medic='guardH2';
const range=(a,b)=>Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y));
const point=c=>({x:c.x,y:c.y}),cell=c=>`${c.x},${c.y}`;
const decision=(w,id)=>w.logs.find(d=>d.type==='action-decision'&&d.channel==='movement'&&d.actorId===id);
const movements=(w,id)=>w.calls.filter(c=>c.id===id&&['move','moveTo'].includes(c.method));
function arrange(w){
    const excluded=new Set(['25,23','27,23']);const slots=[];
    for(let y=21;y<=25;y++)for(let x=24;x<=28;x++)if(!excluded.has(`${x},${y}`))slots.push({x,y});
    w.myCreeps.filter(c=>![front,medic,'medic','guardH1'].includes(c.id)).forEach((c,i)=>Object.assign(c,slots[i]));
    Object.assign(w.actor(front),{x:20,y:20});Object.assign(w.actor(medic),{x:23,y:20});
    Object.assign(w.actor('medic'),{x:25,y:23});Object.assign(w.actor('guardH1'),{x:27,y:23});
    w.enemies.forEach((c,i)=>Object.assign(c,{x:2+i%4,y:2+Math.floor(i/4)}));
    Object.assign(w.enemies[1],{x:8,y:20});
    w.flags.forEach((f,i)=>Object.assign(f,{exists:true,my:undefined,x:70+i,y:10}));
    Object.assign(w.flags.find(f=>f.id==='near'),{x:25,y:23});
    w.spacing.terrainAt=()=>0;w.distinct();
}
const world=(t,enabled=true,extra={},configure=null)=>adoptionFlow(t,{opening:false,probe:false,adoption:false,
    configurationOverrides:{outerRallyExperiment:true,firstContactApproachExperiment:true,rallyHealerSupportExperiment:enabled,...extra},
    configure:w=>{arrange(w);configure?.(w);}});
function frame(w,tick){
    const before=JSON.stringify(w.spacing.creeps.map(c=>[c.id,c.x,c.y,c.hits,c.body]));w.step(tick);
    assert.equal(JSON.stringify(w.spacing.creeps.map(c=>[c.id,c.x,c.y,c.hits,c.body])),before);
    assert.equal(w.requests.length,0);assert.equal(w.matrices,0);
    for(const c of w.myCreeps){assert(movements(w,c.id).length<=1);
        assert.equal(w.logs.filter(d=>d.type==='action-decision'&&d.channel==='movement'&&d.actorId===c.id).length,1);}
    const diagnostics=w.logs.filter(d=>['membership-baseline','membership-change','action-decision','action-attempt','runtime-cpu','evidence-coverage'].includes(d.type));
    for(const d of diagnostics){
        if(d.type==='action-decision')assert(validActionDecision(d));
        if(d.type==='action-attempt')assert(validActionAttempt(d));
    }
    const coverage=summarizeDiagnosticCoverage([JSON.stringify(w.game)],diagnostics.map(entry=>({type:entry.type,entry,raw:JSON.stringify(entry)})));
    assert.deepEqual(coverage.completeTicks,[tick]);assert.deepEqual(coverage.correlationIssues,[]);
}
function approach(w,{capture=true}={}){
    for(let tick=1;tick<=8;tick++){
        w.enemies[1].x=7+tick;
        if(tick>=2&&capture)w.flags.find(f=>f.id==='near').my=true;
        frame(w,tick);assert.equal(w.game.selectedFlagId,'near');
    }
}
function observe(w,id,p){
    assert.equal(movements(w,id).length,1);assert.equal(range(w.actor(id),p),1);
    assert.equal(w.spacing.terrainAt(p),0);assert(!w.spacing.creeps.some(c=>cell(c)===cell(p)));
    Object.assign(w.actor(id),p);w.distinct();
}

test('new option is default off, and all existing experimental switches/escort retain their settings',()=>{
    for(const [name,value]of Object.entries(configuration))if(name.endsWith('Experiment'))
        assert.equal(value,name==='oneHealerEscortExperiment',name);
});

test('existing contact policy alone reproduces the healthy-healer opaque-fallback gap',async t=>{
    const w=await world(t,false);approach(w);
    assert.equal(decision(w,front).reason,'combat-approach');
    assert.equal(decision(w,medic).reason,'flag-fallback');
    assert.equal(range(w.actor(front),w.actor(medic)),3);
    assert.equal(movements(w,medic)[0].method,'moveTo');
    // Independently declared adjacent observation, not inferred from moveTo0.
    observe(w,front,{x:19,y:19});w.enemies[1].x=16;frame(w,9);
    assert.equal(range(w.actor(front),w.actor(medic)),4);
    assert.equal(decision(w,front).reason,'combat-in-range');
    assert(w.calls.some(c=>c.id===front&&c.method==='rangedAttack'));
});

test('healthy staging gives the unchanged approach proof a current/next healer witness',async t=>{
    const w=await world(t);approach(w);
    assert.equal(decision(w,medic).reason,'rally-healer-step');
    assert.equal(movements(w,medic)[0].method,'move');
    assert.deepEqual(point(decision(w,medic).actions[0].target),{x:22,y:20});
    assert.equal(decision(w,front).reason,'await-contact-support');
    assert.equal(movements(w,front).length,0);
    observe(w,medic,{x:22,y:20});w.enemies[1].x=16;frame(w,9);
    assert.equal(decision(w,medic).reason,'rally-healer-hold');
    assert.equal(decision(w,front).reason,'supported-combat-step');
    const next=point(decision(w,front).actions[0].target);
    assert.deepEqual(next,{x:19,y:20});assert(range(next,w.actor(medic))<=3);
    observe(w,front,next);w.enemies[1].x=17;frame(w,10);
    assert.equal(decision(w,front).reason,'combat-in-range');
    assert(w.calls.some(c=>c.id===front&&c.method==='rangedAttack'));
});

test('blocked safe staging converts only the healthy fallback into a supported hold',async t=>{
    const w=await world(t);approach(w);
    const occupied=new Set(w.spacing.creeps.map(cell));
    w.spacing.terrainAt=p=>occupied.has(cell(p))?0:1;
    frame(w,9);
    assert.equal(decision(w,medic).reason,'rally-healer-hold');
    assert.equal(movements(w,medic).length,0);
    assert.equal(decision(w,front).reason,'await-contact-support');
});

test('stays and unknown/rejected direct calls do not invent arrival or extend the weapon pause budget',async t=>{
    for(const rc of [-11,null,0]){
        const w=await world(t);w.returns.set(medic,rc);approach(w);
        assert.equal(decision(w,medic).reason,'rally-healer-step');
        assert.equal(w.logs.find(d=>d.type==='action-attempt'&&d.actorId===medic&&d.channel==='movement').returnCode,rc);
        const before=point(w.actor(medic));frame(w,9);assert.deepEqual(point(w.actor(medic)),before);
        assert.equal(decision(w,front).reason,'await-contact-support');
        frame(w,10);assert.equal(decision(w,front).reason,'combat-approach');
    }
});

for(const moved of [false,true])test(`healer-first step/stay retains support without inferring success: ${moved}`,async t=>{
    const w=await world(t);approach(w);
    assert.equal(decision(w,front).reason,'await-contact-support');
    assert.equal(decision(w,medic).reason,'rally-healer-step');
    if(moved)observe(w,medic,{x:22,y:20});
    assert(range(w.actor(front),w.actor(medic))<=3);
    frame(w,9);
    assert.equal(decision(w,front).reason,moved?'supported-combat-step':'await-contact-support');
});

test('any newly injured friend releases proactive staging to the exact existing movement/healing priorities',async t=>{
    const traces=[];
    for(const enabled of [false,true]){
        const w=await world(t,enabled);approach(w);
        const c=w.actor(front);c.hits-=10;c.body.find(p=>p.type==='ranged_attack').hits-=10;
        frame(w,9);
        assert.equal(decision(w,medic).reason,'injured-ally-in-range');
        assert(!w.logs.some(d=>/^rally-healer-/.test(d.reason??'')));
        assert(w.calls.some(c=>c.id===medic&&c.method==='rangedHeal'&&c.target===front));
        traces.push(w.calls);
    }
    assert.deepEqual(traces[0],traces[1]);
});

test('uncaptured or lost rally cannot trigger healer staging or new capture movement',async t=>{
    const w=await world(t);approach(w,{capture:false});
    assert.equal(decision(w,medic).reason,'flag-fallback');
    assert(!w.logs.some(d=>/^rally-healer-/.test(d.reason??'')));
    w.flags.find(f=>f.id==='near').my=true;frame(w,9);assert.equal(decision(w,medic).reason,'rally-healer-step');
    w.flags.find(f=>f.id==='near').my=false;frame(w,10);
    assert(!w.logs.some(d=>/^rally-healer-/.test(d.reason??'')));
});

for(const extra of [{firstContactApproachExperiment:false},{outerRallyExperiment:false},
    {combatApproachSupportExperiment:true},{rallyHealerSupportExperiment:'unknown'}])
    test(`unsupported configuration never stages healers: ${JSON.stringify(extra)}`,async t=>{
        const w=await world(t,true,extra);frame(w,1);
        assert(!w.logs.some(d=>/^rally-healer-/.test(d.reason??'')));
    });

test('opening and two-wing combinations reject before any routes',async t=>{
    for(const kind of ['opening','wings']){
        const w=await adoptionFlow(t,{opening:kind==='opening',probe:false,adoption:false,twoWings:kind==='wings',
            configurationOverrides:{rallyHealerSupportExperiment:true}});frame(w,1);
        assert(kind==='opening'?w.d.phase==='finished':w.game.twoWing.phase==='finished');
        assert(!w.logs.some(d=>/^rally-healer-/.test(d.reason??'')));
    }
});

function unit(id,x,y,types,my=true){return {id,x,y,my,exists:true,fatigue:0,hits:types.length*100,hitsMax:types.length*100,
    body:types.map(type=>({type,hits:100})),move(){return 0;},getRangeTo(p){return range(this,p);}};}
function flags(){return ['eff_damage_taken_modifier','eff_heal_modifier','eff_heal_modifier','eff_attack_modifier',
    'eff_attack_modifier','eff_ranged_attack_modifier','eff_ranged_attack_modifier'].map((effectType,i)=>
    ({id:'f'+i,x:70+i,y:10,exists:true,my:undefined,effectType,scorePerTick:i===0?5:i<3?4:3}));}
const hold=()=>({method:null,plan:{target:null,targetKind:null,outcome:'hold',reason:'combat-in-range',engagement:null}});
function small(){
    const a=unit('a',20,20,['ranged_attack','move']),h=unit('h',23,20,['heal','move']);
    const e=unit('e',15,20,['ranged_attack','move'],false),f=flags(),flag=f[5];Object.assign(flag,{x:25,y:23,my:true});
    const prepared=new Map([['a',{method:'moveTo',plan:{target:e,targetKind:'creep',outcome:'selected',
        reason:'combat-approach',engagement:{id:e.id,outsideTicks:0}}}],['h',{method:'moveTo',plan:{target:flag,
        targetKind:'score-flag',outcome:'selected',reason:'flag-fallback',engagement:null}}]]);
    return {friends:[a,h],enemies:[e],prepared,flag,spacing:{creeps:[a,h,e],flags:f,terrainAt:()=>0},excluded:new Set()};
}
const assess=w=>prepareRallyHealerSupport(w.friends,w.enemies,w.prepared,w.spacing,w.flag,w.excluded);

test('safe local staging preserves inputs and inherited native fields',()=>{
    const w=small();
    for(const c of w.spacing.creeps){const p={};for(const k of ['id','x','y','my','exists','fatigue','hits','hitsMax','body']){
        p[k]=c[k];delete c[k];}Object.setPrototypeOf(c,p);}
    const before=JSON.stringify([...w.prepared]);const r=assess(w);
    assert.equal(r.plans.get('h').plan.reason,'rally-healer-step');
    assert.deepEqual(point(r.plans.get('h').plan.target),{x:22,y:20});
    assert.equal(JSON.stringify([...w.prepared]),before);
});

test('rear support cannot be sacrificed merely to improve the contact target distance',()=>{
    const w=small(),rear=unit('rear',26,20,['attack','move']);
    w.friends.push(rear);w.spacing.creeps.push(rear);w.prepared.set(rear.id,hold());
    const r=assess(w);assert.equal(r.plans.get('h').plan.reason,'rally-healer-hold');
    assert(range(rear,w.friends[1])<=3);assert(range(rear,{x:22,y:20})>3);
});

test('a different stable healer may witness the rear unit without stitching different outcome identities',()=>{
    const w=small(),rear=unit('rear',26,20,['attack','move']),h2=unit('h2',27,20,['heal','move']);
    w.friends.push(rear,h2);w.spacing.creeps.push(rear,h2);w.prepared.set(rear.id,hold());w.prepared.set(h2.id,hold());
    const r=assess(w);assert.equal(r.plans.get('h').plan.reason,'rally-healer-step');
    for(const moved of [false,true]){
        const hp=moved?r.plans.get('h').plan.target:w.friends[1];
        assert(range(w.friends[0],hp)<=3);assert(range(rear,h2)<=3);
    }
});

test('one current/proposed healer must cover each weapon; an unproved group falls back as a whole',()=>{
    const w=small(),rear=unit('rear',29,22,['attack','move']),h2=unit('h2',29,25,['heal','move']);
    w.friends.push(rear,h2);w.spacing.creeps.push(rear,h2);w.prepared.set(rear.id,hold());
    w.prepared.set(h2.id,{method:'moveTo',plan:{target:w.flag,reason:'flag-fallback'}});
    const r=assess(w);assert.equal(r.plans.get('h'),w.prepared.get('h'),'rear has no robust prepared healer witness');
});

test('injury, threat, fatigue, hybrids, ownership and malformed observations preserve the original map',()=>{
    for(const change of [w=>{w.friends[0].hits--;},w=>{w.friends[1].hits--;},w=>w.friends[1].fatigue=1,
        w=>w.friends[1].move=undefined,w=>w.friends[1].body.push({type:'attack',hits:0}),
        w=>w.friends[0].body.push({type:'heal',hits:0}),w=>w.friends[1].body.push(null),
        w=>w.friends[1].body.push({type:'unknown',hits:100}),w=>w.friends[1].exists=undefined,
        w=>w.friends[1].hits=1.5,w=>w.friends[1].x=NaN,w=>w.spacing.creeps.push(w.friends[0]),
        w=>w.spacing.flags.pop(),w=>w.flag.my=undefined,w=>w.flag.my=false,
        w=>w.excluded.add('a'),w=>w.excluded.add('h'),w=>w.prepared.get('a').objectiveOwned=true,
        w=>w.prepared.get('h').engagementOwned=true,w=>w.prepared.get('h').plan.reason='healer-pressure-retreat',
        w=>w.prepared.get('h').plan.reason='injured-ally-approach',w=>Object.assign(w.enemies[0],{x:23,y:17})]){
        const w=small();change(w);assert.equal(assess(w).plans.get('h'),w.prepared.get('h'));
    }
});

test('shared neighbour scan retains terrain, occupancy, reservations, flag and weapon-exposure gates',()=>{
    for(const type of ['wall','swamp','occupied','reserved','flag','enemy']){
        const w=small();w.spacing.terrainAt=p=>cell(p)==='22,20'?0:1;
        if(type==='wall')w.spacing.terrainAt=()=>1;
        if(type==='swamp')w.spacing.terrainAt=()=>2;
        if(type==='occupied'){const c=unit('block',22,20,['move']);w.friends.push(c);w.spacing.creeps.push(c);}
        if(type==='reserved')w.spacing.reserved=new Set(['22,20']);
        if(type==='flag')Object.assign(w.spacing.flags[1],{x:22,y:20});
        if(type==='enemy'){const c=unit('foe',19,20,['ranged_attack','move'],false);w.enemies.push(c);w.spacing.creeps.push(c);}
        assert.equal(assess(w).plans.get('h').plan.reason,'rally-healer-hold',type);
    }
});

test('terrain failure discards the entire tentative map, including preparatory holds',()=>{
    const w=small();w.spacing.terrainAt=()=>{throw Error('controlled terrain exception');};
    assert.equal(assess(w).plans.get('h'),w.prepared.get('h'));
});

test('equal geometric optima hold rather than using a world-axis or ID tie-break',()=>{
    const w=small();w.spacing.terrainAt=p=>['22,19','22,21'].includes(cell(p))?0:1;
    // Only22,21 remains within the original radius-three rally: move the flag
    // to an equally owned radius covering both symmetric candidates.
    Object.assign(w.flag,{x:24,y:21});
    assert.equal(assess(w).plans.get('h').plan.reason,'rally-healer-hold');
});

test('maximum fourteen-member observations and three healers bound all added local work',()=>{
    const w=small();w.friends=[];const positions=[];
    for(let y=20;y<=23;y++)for(let x=20;x<=23;x++)positions.push({x,y});
    for(let i=0;i<14;i++)w.friends.push(unit('c'+i,positions[i].x,positions[i].y,i<11?['attack','move']:['heal','move']));
    w.enemies=Array.from({length:14},(_,i)=>unit('e'+i,i===0?18:2+i%4,i===0?20:2+Math.floor(i/4),['attack','move'],false));
    Object.assign(w.flag,{x:22,y:22});w.spacing.creeps=[...w.friends,...w.enemies];
    w.prepared=new Map(w.friends.map((c,i)=>[c.id,i<11?{method:'moveTo',plan:{target:w.enemies[0],reason:'combat-approach'}}:
        {method:'moveTo',plan:{target:w.flag,reason:'flag-fallback'}}]));
    const {plans,work}=assess(w);assert(work.proofs>=1);assert.equal(work.cells,24);
    assert(work.cells<=24&&work.terrainReads<=24&&work.proofs<=25&&work.supportComparisons<=7425);
    const steps=[...plans.values()].filter(r=>r.plan.reason==='rally-healer-step').map(r=>cell(r.plan.target));
    assert.equal(new Set(steps).size,steps.length);
    // Independent Cartesian oracle: each of three healers may stay or take its
    // declared adjacent step; no command return is treated as an observation.
    const healers=w.friends.slice(11),weapons=w.friends.slice(0,11);
    for(let mask=0;mask<8;mask++){
        const actual=healers.map((h,i)=>mask&(1<<i)&&plans.get(h.id).method==='move'?plans.get(h.id).plan.target:h);
        for(const c of weapons)assert(actual.some(h=>range(c,h)<=3),`mask${mask}:${c.id}`);
    }
    const extra=unit('extra',35,35,['move']);w.friends.push(extra);w.spacing.creeps.push(extra);
    assert.equal(assess(w).work.cells,0);
});

test('malformed flag containers and a missing rally safely retain original orders',()=>{
    for(const value of [null,{},[undefined]]){
        const w=small();w.spacing.flags=value;assert.equal(assess(w).plans.get('h'),w.prepared.get('h'));
    }
    const w=small();w.flag=undefined;w.spacing.flags=[undefined];
    assert.equal(assess(w).plans.get('h'),w.prepared.get('h'));
});
