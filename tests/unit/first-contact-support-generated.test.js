// Invented geometry/observations, not a replay reconstruction or an Arena
// movement resolver. Actual loop, selectors, owners and tactics execute.
import test from 'node:test';
import assert from 'node:assert/strict';
import {adoptionFlow} from '../fixtures/opening-adoption-flow-world.js';
import {secondaryStepSupport} from '../../src/strategy/supported-contest.js';
import {selectMovementPlan} from '../../src/tactics/movement.js';

const front='blade',healer='guardH2',backup='guardR0';
const point=c=>({x:c.x,y:c.y});
const position=(p,y)=>typeof p==='number'?{x:p,y}:p;
const cell=c=>`${c.x},${c.y}`;
const range=(a,b)=>Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y));
const decision=(w,id)=>w.logs.find(r=>r.type==='action-decision'&&r.channel==='movement'&&r.actorId===id);
const movement=(w,id)=>w.calls.filter(c=>c.id===id&&['move','moveTo'].includes(c.method));
const owned=w=>w.logs.filter(r=>r.type==='action-decision'&&/^(opening-centre|opening-concentration|capture-route)-/.test(r.reason));
const healCalls=(w,id=healer)=>w.calls.filter(c=>c.id===id&&['heal','rangedHeal'].includes(c.method));
const hurt=c=>{c.hits-=10;c.body.find(p=>p.hits>10).hits-=10;};

function contact(w,{pressure=true,injured=true,cover=true,distant=false}={}){
    Object.assign(w.actor(front),{x:20,y:20});Object.assign(w.actor(healer),{x:22,y:20});
    Object.assign(w.actor(backup),cover?{x:21,y:19}:{x:65,y:60});
    Object.assign(w.actor('guardR1'),cover?{x:21,y:21}:{x:66,y:60});
    Object.assign(w.actor('scout1'),{x:27,y:24});
    w.enemies.forEach((c,i)=>Object.assign(c,{x:80+i%4,y:80+Math.floor(i/4)}));
    const enemy=(c,p,type)=>Object.assign(c,p,{body:[{type:'move',hits:100},{type,hits:100}],hits:200,hitsMax:200});
    enemy(w.enemies[0],{x:18,y:20},'attack');
    enemy(w.enemies[1],pressure?{x:20,y:23}:{x:17,y:19},'ranged_attack');
    if(injured)hurt(w.actor(front));if(distant)hurt(w.actor('scout1'));
    const allowed='23,19';
    const origin=point(w.actor(healer));
    const occupied=new Set(w.spacing.creeps.map(cell));
    w.spacing.terrainAt=(p,y)=>{
        p=position(p,y);
        return pressure&&range(p,origin)===1&&cell(p)!==allowed&&!occupied.has(cell(p))?1:0;
    };
}

const world=(t,options={},extra={})=>adoptionFlow(t,{opening:false,probe:false,adoption:false,
    configure:w=>contact(w,options),...extra});

function frame(w,tick){
    for(const c of w.spacing.creeps){
        assert.equal(w.spacing.terrainAt(point(c)),0,'no generated actor starts on a wall');
        assert.equal(w.spacing.terrainAt(c.x,c.y),0,'both Arena terrain signatures agree');
    }
    const before=JSON.stringify(w.spacing.creeps.map(c=>({id:c.id,...point(c),hits:c.hits,body:c.body})));
    w.step(tick);
    assert.equal(JSON.stringify(w.spacing.creeps.map(c=>({id:c.id,...point(c),hits:c.hits,body:c.body}))),before);
    for(const c of w.myCreeps){
        assert.equal(w.logs.filter(r=>r.type==='action-decision'&&r.channel==='movement'&&r.actorId===c.id).length,1);
        assert(movement(w,c.id).length<=1);
    }
}

// Supply adjacent, empty, distinct subsequent positions explicitly. No route is
// inferred from opaque moveTo or its return. All other actors stay observed.
function supply(w,entries){
    for(const [id,p]of entries){
        assert.equal(movement(w,id).length,1);assert.equal(range(w.actor(id),p),1);
        assert.equal(w.spacing.terrainAt(p),0);
        assert(!w.spacing.creeps.some(c=>c.hits>0&&cell(c)===cell(p)));
    }
    assert.equal(new Set(entries.map(([,p])=>cell(p))).size,entries.length);
    for(const [id,p]of entries)Object.assign(w.actor(id),p);
    w.distinct();
}

for(let mask=0;mask<4;mask++)test(`independent approach/pressure-retreat outcomes expose only the joint support loss: ${mask}`,async t=>{
    const w=await world(t);frame(w,1);
    assert.equal(decision(w,front).reason,'combat-approach');
    assert.equal(decision(w,healer).reason,'healer-pressure-retreat');
    assert.deepEqual(point(decision(w,healer).actions[0].target),{x:23,y:19});
    assert.equal(range(w.actor(front),w.actor(healer)),2);
    assert.equal(range(w.actor(front),{x:23,y:19}),3,'retreat retains access to the CURRENT injured weapon');
    assert.deepEqual(healCalls(w).map(c=>[c.method,c.target]),[['rangedHeal',front]]);
    assert(w.calls.some(c=>c.id===backup&&c.method==='rangedAttack'));
    assert.equal(w.requests.length,0);assert.equal(w.d,undefined);assert.equal(owned(w).length,0);
    const group=[front,healer,backup,'guardR1'];
    const proposed=new Map(group.map(id=>[id,null]));
    proposed.set(front,{x:19,y:20});proposed.set(healer,{x:23,y:19});
    assert.equal(secondaryStepSupport(w.myCreeps,group,proposed),false,
        'an owned all-outcome batch would reject this pair; ordinary movement has no such group proof');
    const supplied=[];
    if(mask&1)supplied.push([front,{x:19,y:20}]);
    if(mask&2)supplied.push([healer,{x:23,y:19}]);
    supply(w,supplied);
    assert.equal(range(w.actor(front),w.actor(healer)),[2,3,3,4][mask]);
    frame(w,2);
    if(mask===3){
        assert.equal(decision(w,front).reason,'combat-in-range');
        assert(w.calls.some(c=>c.id===front&&c.method==='attack'));
        assert.equal(decision(w,healer).reason,'injured-ally-approach');
        assert(!healCalls(w).some(c=>c.target===front),'current range4 is not healable on this observation');
    }
});

test('blocked retreat uses ordinary injury support rather than bypassing terrain or scheduling a second move',async t=>{
    const w=await world(t),terrain=w.spacing.terrainAt;
    w.spacing.terrainAt=(p,y)=>cell(position(p,y))==='23,19'?1:terrain(p,y);frame(w,1);
    assert.equal(decision(w,healer).reason,'injured-ally-in-range');
    assert.equal(movement(w,healer).length,0);assert.equal(healCalls(w)[0].target,front);
    assert.equal(decision(w,front).reason,'combat-approach');
    supply(w,[[front,{x:19,y:20}]]);
    assert.equal(range(w.actor(front),w.actor(healer)),3);
});

test('one evaluated approach hold admits the priority retreat under the existing all-outcome proof',async t=>{
    const w=await world(t);frame(w,1);
    const group=[front,healer,backup,'guardR1'];
    const candidate=new Map(group.map(id=>[id,null])).set(healer,{x:23,y:19});
    assert(secondaryStepSupport(w.myCreeps,group,candidate));
    for(const moved of [false,true]){
        const positions=group.map(id=>({...w.actor(id),...(moved?candidate.get(id):null)}));
        assert(positions.filter(c=>c.id!==healer).every(c=>range(c,positions.find(h=>h.id===healer))<=3));
    }
    // This is a proof witness for a follow-up, not substitution of a policy:
    // today's real loop still submits both original movement commands.
    assert.equal(decision(w,front).reason,'combat-approach');assert.equal(movement(w,front).length,1);
    assert.equal(decision(w,healer).reason,'healer-pressure-retreat');assert.equal(movement(w,healer).length,1);
});

test('existing escort wins its healthy engagement, then yields to injury without a second movement pass',async t=>{
    const w=await world(t,{pressure:false,injured:false});w.centre.my=true;frame(w,1);
    assert.equal(decision(w,healer).reason,'escort-in-range');assert.equal(movement(w,healer).length,0);
    assert.equal(decision(w,front).reason,'combat-approach');
    supply(w,[[front,{x:19,y:20}]]);hurt(w.actor(front));frame(w,2);
    assert(w.logs.some(r=>r.type==='healer-escort'&&r.event==='release'&&r.reason==='friendly-injured'));
    assert.equal(decision(w,healer).reason,'injured-ally-in-range');
    assert.equal(movement(w,healer).length,0);assert.equal(healCalls(w)[0].target,front);
});

test('distant injury moves a healer away while healing still targets the current nearby injured weapon',async t=>{
    const w=await world(t,{pressure:false,distant:true});frame(w,1);
    assert.equal(decision(w,front).reason,'combat-approach');
    assert.equal(decision(w,healer).reason,'injured-ally-approach');
    assert.equal(movement(w,healer)[0].target,'scout1');
    assert.equal(healCalls(w)[0].target,front);
    supply(w,[[front,{x:19,y:20}],[healer,{x:23,y:20}]]);
    assert.equal(range(w.actor(front),w.actor(healer)),4);
    const control=await world(t,{pressure:false,distant:false});frame(control,1);
    assert.equal(decision(control,healer).reason,'injured-ally-in-range');
    supply(control,[[front,{x:19,y:20}]]);assert.equal(range(control.actor(front),control.actor(healer)),3);
});

test('local contact waits offer two opportunities but do not command a healthy flag-bound healer to close',async t=>{
    const w=await world(t,{pressure:false,injured:false,cover:false});
    for(let tick=1;tick<=2;tick++){
        frame(w,tick);assert.equal(decision(w,front).reason,'await-close-combat-support');
        assert.equal(decision(w,healer).reason,'flag-fallback');
        supply(w,[[healer,{x:22+tick,y:20+tick}]]);
    }
    assert.equal(range(w.actor(front),w.actor(healer)),4);
    frame(w,3);assert.equal(decision(w,front).reason,'combat-approach');
    assert.equal(w.requests.length,0);
});

test('opening priority release discards all ownership before ordinary joint separation; observed rejoin preserves adjacent attacks',async t=>{
    const w=await world(t,{}, {opening:true,mode:'no-conflict',configure(w){
        contact(w,{injured:false});
        Object.assign(w.enemies[0],{x:8,y:30});Object.assign(w.enemies[1],{x:10,y:31});
    }});
    let releasedAt=null;
    for(let tick=1;tick<=10;tick++){
        frame(w,tick);
        if(tick===1){assert.equal(w.d.phase,'active',JSON.stringify(w.d));assert.equal(owned(w).length,12);}
        if(w.d.phase==='finished'){releasedAt??=tick;assert.equal(owned(w).length,0);}
        // Departing observations keep the active mission progressing. Retained
        // actors stay observed; command acceptance never supplies displacement.
        w.observe(w.calls.filter(c=>c.method==='move'&&['medic','bow1','bow2','guardR2'].includes(c.id)));
        // Explicit opponent observations close at most one cell per tick.
        Object.assign(w.enemies[0],{x:8+tick,y:30-tick});
        Object.assign(w.enemies[1],{x:10+tick,y:31-Math.min(tick,8)});
    }
    assert(releasedAt>1&&releasedAt<=10,'opening releases before contact instead of retaining its support guarantee');
    hurt(w.actor(front));frame(w,11);assert.equal(w.d.phase,'finished');assert.equal(owned(w).length,0);
    assert.equal(decision(w,front).reason,'combat-approach');assert.equal(decision(w,healer).reason,'healer-pressure-retreat');
    const requests=w.requests.length;
    supply(w,[[front,{x:19,y:20}],[healer,{x:23,y:19}]]);frame(w,12);
    assert.equal(decision(w,front).reason,'combat-in-range');assert(w.calls.some(c=>c.id===front&&c.method==='attack'));
    assert.equal(decision(w,healer).reason,'injured-ally-approach');assert(!healCalls(w).some(c=>c.target===front));
    supply(w,[[healer,{x:22,y:20}]]);frame(w,13);
    assert.equal(range(w.actor(front),w.actor(healer)),3);assert.equal(healCalls(w)[0].target,front);
    assert.equal(w.d.phase,'finished');assert.equal(owned(w).length,0);assert.equal(w.requests.length,requests);
});

async function rangedPursuit(t,options={}){
    const returnValue=Object.hasOwn(options,'returnValue')?options.returnValue:0;
    const w=await world(t,{pressure:false,injured:false,cover:false});
    Object.assign(w.actor(healer),{x:24,y:20});
    const target=w.enemies[0];target.body=[{type:'move',hits:100},{type:'ranged_attack',hits:100}];
    Object.assign(target,{x:17,y:20});Object.assign(w.enemies[1],{x:81,y:80});
    t.mock.method(w.actor(front),'moveTo',function(target){
        w.calls.push({id:this.id,method:'moveTo',target:target.id,...point(target)});return w.tick>=4?returnValue:0;
    });
    for(let tick=1;tick<=2;tick++){frame(w,tick);assert.equal(decision(w,front).reason,'await-local-healer');}
    frame(w,3);assert.equal(decision(w,front).reason,'combat-approach');
    supply(w,[[front,{x:19,y:20}]]);target.x=16;
    return w;
}

for(const rc of [0,-11,undefined])test(`existing ranged-only rejoin consumes five observations even without displacement: ${String(rc)}`,async t=>{
    const w=await rangedPursuit(t,{returnValue:rc});
    for(let tick=4;tick<=8;tick++){
        frame(w,tick);assert.equal(decision(w,front).reason,'melee-rejoin-support');
        assert.equal(movement(w,front)[0].target,healer);
        const attempted=w.logs.find(r=>r.type==='action-attempt'&&r.channel==='movement'&&r.actorId===front);
        assert.equal(attempted.returnCode,rc===undefined?null:rc);
        assert.deepEqual(point(w.actor(front)),{x:19,y:20});
    }
    frame(w,9);assert.equal(decision(w,front).reason,'rejoin-timeout');
    frame(w,10);assert.equal(decision(w,front).reason,'abandoned-ranged-pursuit');
    frame(w,1);assert.equal(decision(w,front).reason,'await-local-healer','real-loop match rewind clears the spent engagement');
});

test('a pinned rejoin healer losing HEAL releases without silently choosing another healer',async t=>{
    const w=await rangedPursuit(t);frame(w,4);assert.equal(decision(w,front).reason,'melee-rejoin-support');
    for(const p of w.actor(healer).body)if(p.type==='heal')p.hits=0;
    w.actor(healer).hits=w.actor(healer).body.reduce((n,p)=>n+p.hits,0);
    frame(w,5);assert.equal(decision(w,front).reason,'rejoin-support-lost');
    frame(w,6);assert.equal(decision(w,front).reason,'abandoned-ranged-pursuit');
});

test('the ranged-pursuit predicate does not turn unsupported adjacent melee combat into a recovery order',async t=>{
    const w=await world(t);Object.assign(w.actor(front),{x:19,y:20});
    Object.assign(w.actor(healer),{x:23,y:19});
    const previous={id:w.enemies[0].id,supportWaitTicks:2,
        pursuit:{x:20,y:20,targetX:17,targetY:20,range:3}};
    assert.equal(selectMovementPlan(w.actor(front),w.enemies,w.centre,previous,w.myCreeps).reason,'combat-in-range');
    frame(w,1);assert.equal(decision(w,front).reason,'combat-in-range');
    assert(w.calls.some(c=>c.id===front&&c.method==='attack'));
});
