// Invented actual-loop observations; no native replay, damage or capture model.
import test from 'node:test';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {pathToFileURL} from 'node:url';
import {world} from '../fixtures/concentrated-assault-world.js';
import {adoptionFlow} from '../fixtures/opening-adoption-flow-world.js';
const baseline=process.env.PAG_ASSAULT_TRAVEL_BASELINE;
if(baseline)registerHooks({resolve(s,c,next){
    if(s==='./strategy/flag-raid.js'&&c.parentURL?.includes('/src/loop.js'))return {url:pathToFileURL(baseline).href,shortCircuit:true};
    return next(s,c);
}});
const raidUrl=baseline?pathToFileURL(baseline):new URL('../../src/strategy/flag-raid.js',import.meta.url);
const {flagRaidLimits}=await import(raidUrl);
const range=(a,b)=>Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y));
const point=c=>({x:c.x,y:c.y});
const ids=['medic','blade','guardM0','guardM1','guardM2'];
const switches={flagRaidExperiment:true,raidLocalGroupExperiment:true,raidGroupTravelDetourExperiment:true,raidConcentratedAssaultExperiment:true};
async function flow(t,{orientation=0,outsider={x:26,y:36},configure=null,switches:overrides={}}={}){
    const source=world(orientation);
    const w=await adoptionFlow(t,{opening:false,probe:false,adoption:false,configurationOverrides:{...switches,...overrides},configure(w){
        for(const c of [...w.myCreeps,...w.enemies]){const p=source.o.creeps.find(p=>p.id===c.id);Object.assign(c,point(p));}
        for(const f of w.flags){const p=source.o.flags.find(p=>p.id===f.id);Object.assign(f,{...point(p),my:p.my});}
        Object.assign(w.flags.find(f=>f.id==='east'),{...source.project({x:60,y:60}),my:true});
        Object.assign(w.actor('bow1'),source.project(outsider));configure?.(w,source);
    }});
    w.spacing.terrainAt=()=>0;w.searchPath=()=>({path:[],incomplete:true,ops:0});w.project=source.project;return w;
}
function moves(w){return w.calls.filter(c=>c.method==='move');}
function observe(w,include=c=>ids.includes(c.id)||c.id==='bow1'){
    w.observe(moves(w).filter(include));
}
function safeOutsideStep(w,id='bow1'){
    const h=w.actor('medic'),c=w.actor(id),q=moves(w).find(c=>c.id===id),nextH=moves(w).find(c=>c.id===h.id)??h;
    if(!q)return;
    assert(range(c,h)>3,'fixture starts without an outside dependency');
    assert(range(q,h)>3,'ordinary travel must not enter current assault healer support');
    assert(range(q,nextH)>3,'ordinary travel must not enter proposed assault healer support');
}
for(const orientation of [0,1,2,3,4,5,6,7])test(`actual loop ordinary ranged travel preserves assembly and reaches four-contact orientation=${orientation}`,async t=>{
    const w=await flow(t,{orientation});w.step(1);w.step(2);
    assert.equal(w.game.flagRaid.assault?.phase,'active');const deadline=w.game.flagRaid.assault.deadline;assert.equal(deadline,50);
    const trace=[];let contact=null;
    for(let tick=2;tick<50;tick++){
        if(tick>2){observe(w);if(tick===3)w.flags.find(f=>f.id==='east').my=false;w.step(tick);}
        for(const[k,cap]of Object.entries(flagRaidLimits))if(Object.hasOwn(w.game.flagRaid.work,k))assert(w.game.flagRaid.work[k]<=cap,k);
        const a=w.game.flagRaid.assault;trace.push({tick,phase:a?.phase,reason:a?.reason,healer:point(w.actor('medic')),outsider:point(w.actor('bow1')),moves:moves(w).filter(c=>ids.includes(c.id)||c.id==='bow1')});
        assert.equal(a?.phase,'active',JSON.stringify(trace));assert.equal(a.deadline,deadline);safeOutsideStep(w);
        const attacks=w.calls.filter(c=>ids.includes(c.id)&&c.method==='attack');
        if(attacks.length===4){assert.equal(new Set(attacks.map(c=>c.target)).size,1);const target=w.enemies.find(c=>c.id===attacks[0].target);assert(ids.slice(1).every(id=>range(w.actor(id),target)<=1));contact=tick;break;}
    }
    assert(contact!==null,'four-contact opportunity required within original48 tick clock');assert(deadline-contact>=5,'screen needs at least five active ticks remaining');
    t.diagnostic(JSON.stringify({orientation,contact,deadline,remaining:deadline-contact,observations:trace.length}));
});

for(let mask=0;mask<4;mask++)test(`proposed healer endpoint excludes new ordinary dependency for move/stay mask=${mask}`,async t=>{
    const w=await flow(t,{outsider:{x:34,y:35},configure(w){
        Object.assign(w.actor('guardM2'),{x:30,y:42});Object.assign(w.flags.find(f=>f.id==='east'),{x:34,y:60});
    }});
    w.step(1);w.step(2); // Supplied failed arrivals retain the original positions.
    w.flags.find(f=>f.id==='east').my=false;w.step(3);
    assert.equal(w.game.flagRaid.assault?.phase,'active');
    const h=w.actor('medic'),c=w.actor('bow1'),qh=moves(w).find(q=>q.id==='medic');
    assert.deepEqual(point(h),{x:30,y:40});assert.deepEqual(point(qh),{x:31,y:39});
    assert(range(c,h)>3&&range(c,qh)>3,'outsider currently outside both healer endpoints');safeOutsideStep(w);
    for(let outcome=0;outcome<32;outcome++){
        const positions=ids.map((id,i)=>outcome&(1<<i)?moves(w).find(q=>q.id===id)??w.actor(id):w.actor(id));
        assert(positions.slice(1).every(c=>range(c,positions[0])<=3),'all group outcomes retain support');
    }
    observe(w,q=>ids.includes(q.id)?q.id!=='medic'||!!(mask&1):q.id==='bow1'&&!!(mask&2));
    w.step(4);assert.equal(w.game.flagRaid.assault?.phase,'active');assert.equal(w.game.flagRaid.assault.deadline,50);
});

test('emergency evasion retains priority when an outside ranged actor is threatened',async t=>{
    const w=await flow(t,{configure(w){Object.assign(w.actor('guardM2'),{x:30,y:42});}});
    w.step(1);w.step(2);
    const enemy=w.enemies.find(c=>c.body.some(p=>p.type==='ranged_attack'));
    Object.assign(enemy,{x:23,y:33});w.flags.find(f=>f.id==='east').my=false;w.step(3);
    const index=w.spacing.creeps.findIndex(c=>c.id==='bow1');assert(w.game.flagRaid.evadingMask&(1<<index));
    assert(moves(w).some(c=>c.id==='bow1'),'threatened outsider still receives its escape command');
    assert.equal(w.calls.filter(c=>c.id==='bow1'&&['move','moveTo'].includes(c.method)).length,1);
});

for(const injured of [false,true])test(`ordinary scout route into healer support is ${injured?'held when injured':'unchanged when healthy'}`,async t=>{
    const w=await flow(t,{outsider:{x:10,y:10},configure(w){
        Object.assign(w.actor('scout1'),{x:30,y:36});Object.assign(w.flags.find(f=>f.id==='east'),{x:30,y:37});
        if(injured){const c=w.actor('scout1');c.hits-=50;c.body.find(p=>p.type==='move').hits-=50;}
    }});
    w.searchPath=(c,goal)=>c.id==='scout1'&&goal.pos.x===30&&goal.pos.y===37
        ?{path:[{x:30,y:37}],incomplete:false,ops:1}:{path:[],incomplete:true,ops:0};
    w.step(1);w.step(2);assert.equal(w.game.flagRaid.assault?.phase,'active');
    w.flags.find(f=>f.id==='east').my=false;w.step(3);assert.equal(w.game.flagRaid.assault?.phase,'active');
    const q=moves(w).find(c=>c.id==='scout1');
    if(injured)assert.equal(q,undefined,'injured scout must not create another support dependency');
    else assert.deepEqual(point(q),{x:30,y:37},'healthy scout is not an outside support dependent');
});

test('disabled assault leaves ordinary travel into the same area available',async t=>{
    const w=await flow(t,{switches:{raidConcentratedAssaultExperiment:false}});w.step(1);w.step(2);
    w.flags.find(f=>f.id==='east').my=false;w.step(3);assert.equal(w.game.flagRaid.assault,undefined);
    assert(moves(w).some(c=>c.id==='bow1'),'unowned ordinary ranged travel is not globally held');
});

test('new injury on an observed outside scout still cancels rather than weakening closure',async t=>{
    const w=await flow(t,{outsider:{x:10,y:10},configure(w){Object.assign(w.actor('scout1'),{x:27,y:37});}});w.step(1);w.step(2);
    const c=w.actor('scout1');c.hits-=50;c.body.find(p=>p.type==='move').hits-=50;w.step(3);
    assert.equal(w.game.flagRaid.assault?.phase,'finished',JSON.stringify(w.game.flagRaid));assert.equal(w.game.flagRaid.assault.reason,'capability-or-support');
    w.step(4);assert.equal(w.game.flagRaid.assault,undefined,'spent attempt cannot rearm');
});
