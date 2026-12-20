// Isolated, generated regression controls. No historical readers or simulator.
import test from 'node:test';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {cohortWorld,range,cell,point,arrive} from '../fixtures/opening-melee-cohort-world.js';
import {moveCreeps} from '../../src/arena/execute.js';
import {planOpeningCohort,validOpeningCohortState,openingCohortSeparated,openingCohortLimits} from '../../src/strategy/opening-melee-cohort.js';
const raidUrl=process.env.PAG_OPENING_COHORT_BASELINE?pathToFileURL(process.env.PAG_OPENING_COHORT_BASELINE):
    new URL('../../src/strategy/flag-raid.js',import.meta.url);
const {planFlagRaid}=await import(raidUrl);
const serialize=x=>JSON.stringify(x,(_,v)=>v instanceof Map?[...v]:v instanceof Set?[...v]:v);
function legal(w,p){
    assert.equal(p.moves.size,14,'raid owns every living friendly');
    const next=[...p.moves.values()].filter(Boolean);assert.equal(new Set(next.map(cell)).size,next.length,'unique destinations');
    for(const[id,q]of p.moves)if(q){const c=w.actor(id);assert.equal(range(c,q),1);assert.equal(w.read(q),0);
        assert(q.x>=0&&q.x<100&&q.y>=0&&q.y<100);assert(!w.o.creeps.some(c=>c.exists!==false&&c.hits>0&&cell(c)===cell(q)));}
    if(p.diagnostic.openingCohort)for(const[k,n]of Object.entries(p.diagnostic.openingCohort.work))
        assert(Number.isFinite(n)&&n>=0&&n<=(openingCohortLimits[k]??-1),k);
    return p;
}
function plan(w,previous=null,overrides={}){
    const before=serialize(w.o),p=planFlagRaid(w.o,previous,{...w.options,...overrides});
    assert.equal(serialize(w.o),before,'planner must not move observations');return legal(w,p);
}
function active(w,p){
    assert.equal(p.state.phase,'active',p.state.reason);assert.equal(p.state.openingCohort?.phase,'active',p.state.openingCohort?.reason);
    assert.equal(p.state.openingCohort.ids.length,5);assert.equal(p.state.openingCohort.retainedIds.length,7);
    assert.equal(new Set([...p.state.openingCohort.ids,...p.state.openingCohort.retainedIds]).size,12);
    for(const id of p.state.openingCohort.retainedIds)assert.equal(p.moves.get(id),null,'retained support actors hold');
    return p;
}
function allIndependent(w,p){
    const s=p.state.openingCohort;assert(s?.ids&&s?.retainedIds);
    const ids=[...s.ids,...s.retainedIds],actors=ids.map(id=>w.actor(id));
    for(let mask=0;mask<4096;mask++){
        const at=actors.map((c,i)=>mask&(1<<i)?p.moves.get(c.id)??c:c);
        assert(at.slice(1,5).every(c=>range(c,at[0])<=3),`selected support mask=${mask}`);
        assert(at.slice(7).every(c=>[at[5],at[6]].some(h=>range(c,h)<=3)),`retained support mask=${mask}`);
    }
}
for(let symmetry=0;symmetry<8;symmetry++)test(`mixed birth owns a supported partition orientation=${symmetry}`,()=>{
    const w=cohortWorld(symmetry),p=active(w,plan(w));
    assert.equal(p.diagnostic.openingCohort.phase,'peel');assert.equal(p.diagnostic.openingCohort.deadline,49);
    assert(p.state.openingCohort.ids.some(id=>p.moves.get(id)),'actual peel proposals are required');
    assert.equal(p.state.assault,undefined,'neutral birth cannot invent assault admission');
    assert(!openingCohortSeparated(w.o,p.state.openingCohort),'birth is genuinely mixed');
    allIndependent(w,p);
});
test('all4096 first-map arrival subsets retain both independent support partitions',()=>{
    const w=cohortWorld(),p=active(w,plan(w));allIndependent(w,p);
});
test('actual movement executor issues each selected proposal once and preserves retained holds',()=>{
    const w=cohortWorld(),p=active(w,plan(w)),before=serialize(w.o);w.calls.length=0;
    moveCreeps(w.o.myCreeps,w.o.enemies,w.o.flags[0],new Map(),new Map(),null,null,null,false,null,
        {creeps:w.o.creeps,terrainAt:w.read},null,p.moves,'flag-raid');
    assert.equal(serialize(w.o),before);assert(!w.calls.some(c=>c.method==='moveTo'));
    const calls=w.calls.filter(c=>c.method==='move');assert.equal(new Set(calls.map(c=>c.actor)).size,calls.length);
    assert.equal(calls.length,[...p.moves.values()].filter(Boolean).length);
    for(const call of calls){assert(p.state.openingCohort.ids.includes(call.actor));
        const c=w.actor(call.actor),q=p.moves.get(c.id);assert(q);
        assert.equal(call.direction,[[8,1,2],[7,0,3],[6,5,4]][q.y-c.y+1][q.x-c.x+1]);}
});
test('direct module refuses late initialization and a terminal mission cannot rearm',()=>{
    const w=cohortWorld();w.o.tick=2;const p=planOpeningCohort(w.o,null,{read:w.read});
    assert.deepEqual(p.state,{phase:'finished',reason:'cohort-late-start'});assert.equal(p.moves.size,0);
    w.o.tick=1;const q=planOpeningCohort(w.o,p.state,{read:w.read});assert.deepEqual(q.state,p.state);assert.equal(q.moves.size,0);
});
for(let mask=0;mask<32;mask++)test(`selected partial arrival mask=${mask} preserves next-observation legality`,()=>{
    const w=cohortWorld(),p=active(w,plan(w));arrive(w,p,mask);const q=active(w,plan(w,p.state));
    assert.equal(q.state.openingCohort.lastTick,2);assert.deepEqual(q.state.openingCohort.ids,p.state.openingCohort.ids);
    assert.deepEqual(q.state.openingCohort.anchor,p.state.openingCohort.anchor);
    assert.equal(q.diagnostic.openingCohort.deadline,49);
    assert(q.state.openingCohort.ids.every(id=>!w.o.flags.some(f=>cell(f)===cell(w.actor(id)))));
});
test('all4096 outcomes after a failed healer/partial weapon arrival retain support',()=>{
    const w=cohortWorld(),p=active(w,plan(w));arrive(w,p,0b10110);const q=active(w,plan(w,p.state));allIndependent(w,q);
});
test('three consecutive failed attempted movements terminate without rearming',()=>{
    const w=cohortWorld();let p=active(w,plan(w));assert.equal(p.state.openingCohort.attempted,true);
    for(let tick=2;tick<=4;tick++){w.o.tick=tick;p=plan(w,p.state);
        if(tick<4){active(w,p);assert.equal(p.state.openingCohort.stalls,tick-1);assert.equal(p.state.openingCohort.attempted,true);}}
    assert.deepEqual(p.state.openingCohort,{phase:'finished',reason:'cohort-stalled'});
    w.o.tick=5;p=plan(w,p.state);assert.deepEqual(p.state.openingCohort,{phase:'finished',reason:'cohort-stalled'});
});
test('observed closure holds neutrally until fixed49 expiry, then stays spent',()=>{
    const w=cohortWorld();let p=active(w,plan(w)),ready=null;
    for(let tick=1;tick<=48;tick++){
        if(p.diagnostic.openingCohort?.phase==='ready'){
            ready??=tick;assert(openingCohortSeparated(w.o,p.state.openingCohort));
            for(const id of [...p.state.openingCohort.ids,...p.state.openingCohort.retainedIds])assert.equal(p.moves.get(id),null);
            assert.equal(p.state.openingCohort.attempted,false);assert.equal(p.state.openingCohort.stalls,0);
        }
        assert.equal(p.diagnostic.openingCohort.deadline,49);arrive(w,p);p=plan(w,p.state);
    }
    assert(ready!==null&&ready<49,'ready is an observed prerequisite, never a supplied formation');
    assert.equal(w.o.tick,49);assert.deepEqual(p.state.openingCohort,{phase:'finished',reason:'cohort-opening-expired'});
    arrive(w,p);p=plan(w,p.state);assert.deepEqual(p.state.openingCohort,{phase:'finished',reason:'cohort-opening-expired'});
});
for(const terrain of [1,2])test(`blocked terrain=${terrain} cannot manufacture peel destinations`,()=>{
    const w=cohortWorld(),occupied=new Set(w.o.creeps.map(cell));w.read=p=>occupied.has(cell(p))?0:terrain;
    const p=active(w,plan(w));assert(p.state.openingCohort.ids.every(id=>p.moves.get(id)===null));
    assert.equal(p.state.openingCohort.attempted,false);allIndependent(w,p);
});
test('a currently occupied support-route cell is never a proposed vacancy',()=>{
    const w=cohortWorld();Object.assign(w.actor('scout1'),{x:21,y:41});const p=active(w,plan(w));
    assert(![...p.moves.values()].some(q=>q&&q.x===21&&q.y===41));allIndependent(w,p);
});
test('single-remote admission may choose another receiver with independent retained coverage',()=>{
    const w=cohortWorld();Object.assign(w.actor('medic'),{x:10,y:10});const p=plan(w),s=p.state.openingCohort;
    assert.equal(s.phase,'assemble');assert.equal(s.ids[0],'guardH2');
    assert(s.retainedIds.includes('guardH1'));assert.equal(p.moves.get('guardH1'),null,'original donor really holds');
    assert.equal(range(w.actor('blade'),w.actor('guardH2')),4,'receiver support is not yet observed');
    const step=p.moves.get('blade');assert(step);assert(range(step,w.actor('guardH2'))<=3);
    for(const position of [w.actor('blade'),step])assert(range(position,w.actor('guardH1'))<=3,'one held donor covers both outcomes');
    assert(s.retainedIds.every(id=>p.moves.get(id)===null));
    for(const id of s.retainedIds.slice(2))assert(s.retainedIds.slice(0,2).some(h=>range(w.actor(id),w.actor(h))<=3),id);
    arrive(w,p);const next=plan(w,p.state);assert.equal(next.state.openingCohort.phase,'active');
    assert.deepEqual(next.state.openingCohort.ids,s.ids,'observed arrival keeps original receiver and members');
});
test('no eligible receiver may borrow its retained ranged dependencies',()=>{
    const w=cohortWorld();Object.assign(w.actor('medic'),{x:10,y:10});Object.assign(w.actor('guardR2'),{x:15,y:40});
    const has=(c,type)=>c.body.some(p=>p.type===type&&p.hits>0),healers=w.o.myCreeps.filter(c=>has(c,'heal')),
        melee=w.o.myCreeps.filter(c=>has(c,'attack')),ranged=w.o.myCreeps.filter(c=>has(c,'ranged_attack'));
    assert([...melee,...ranged].every(c=>healers.some(h=>range(c,h)<=3)),'the complete current army is supported');
    const eligible=healers.filter(h=>melee.filter(c=>range(c,h)<=3).length>=3&&melee.every(c=>range(c,h)<=24));
    assert.equal(eligible.length,2,'both the fully covered and three-plus-remote receiver are considered');
    for(const h of eligible)assert(ranged.some(c=>healers.every(other=>other===h||range(c,other)>3)),h.id+' has an indispensable ranged dependency');
    const p=plan(w);assert.equal(p.state.openingCohort.phase,'finished');assert.equal(p.state.openingCohort.reason,'cohort-partition-unavailable');
    assert.equal(p.diagnostic.openingCohort.work.cells,0,'refuse before buying a field');
    assert(!p.diagnostic.openingCohort.members.length,'no fabricated partition is reported');
});
const exclusions=[
    ['injured melee',w=>{w.actor('blade').hits--;w.actor('blade').body[0].hits--;}],
    ['lost MOVE',w=>{const c=w.actor('blade');for(const p of c.body)if(p.type==='move')p.hits=0;c.hits-=800;}],
    ['lost HEAL',w=>{const c=w.actor('guardH1');for(const p of c.body)if(p.type==='heal')p.hits=0;c.hits-=600;}],
    ['fatigued retained healer',w=>{w.actor('medic').fatigue=1;}],
    ['new pressure',w=>Object.assign(w.o.enemies.find(c=>c.id==='foe3'),{x:25,y:42})],
    ['injured scout',w=>{w.actor('scout1').hits--;w.actor('scout1').body[0].hits--;}],
    ['mixed role',w=>{w.actor('blade').body.push({type:'heal',hits:100});w.actor('blade').hits+=100;w.actor('blade').hitsMax+=100;}],
];
for(const[name,change]of exclusions)test(`opening transfer refuses ${name}`,()=>{
    const w=cohortWorld();change(w);const p=plan(w);assert.equal(p.state.openingCohort?.phase,'finished');
    assert(!p.diagnostic.openingCohort||p.diagnostic.openingCohort.status==='finished');
});
for(const owner of [undefined,true,false])test(`any army-occupied flag owner=${owner} prevents preparation departure`,()=>{
    const w=cohortWorld();Object.assign(w.o.flags.find(f=>f.id==='north'),point(w.actor('guardH1')),{my:owner});
    const p=plan(w);assert.equal(p.state.openingCohort?.phase,'finished');
    assert(!p.diagnostic.openingCohort||p.diagnostic.openingCohort.status==='finished');
});
const invalidStates=[
    ['extra key',s=>{s.extra=1;}],['duplicate member',s=>{s.ids[1]=s.ids[0];}],
    ['unknown retained actor',s=>{s.retainedIds[0]='unknown';}],['short group',s=>{s.ids.pop();}],
    ['extended clock',s=>{s.lastTick=49;}],['extra anchor key',s=>{s.anchor.extra=1;}],
    ['exhausted stalls',s=>{s.stalls=3;}],['nonboolean attempt',s=>{s.attempted=1;}],
];
for(const[name,change]of invalidStates)test(`exact state validator rejects ${name}`,()=>{
    const w=cohortWorld(),p=active(w,plan(w)),s=structuredClone(p.state.openingCohort);change(s);
    assert.equal(validOpeningCohortState(s,1,p.state.roster),false);
});
for(const[name,change]of invalidStates.slice(0,2))test(`raid refuses malformed cohort ${name} with complete holds`,()=>{
    const w=cohortWorld(),p=active(w,plan(w));change(p.state.openingCohort);w.o.tick=2;const q=plan(w,p.state);
    assert.equal(q.state.phase,'finished');assert.equal(q.state.reason,'state-unavailable');
    assert([...q.moves.values()].every(q=>q===null));
});
test('a missing observation terminates the existing raid without renewing opening time',()=>{
    const w=cohortWorld(),p=active(w,plan(w));w.o.tick=3;const q=plan(w,p.state);
    assert.equal(q.state.phase,'finished');assert.equal(q.state.reason,'observation-gap');assert([...q.moves.values()].every(q=>q===null));
});
test('identical duplicate observations issue holds without search or time renewal',()=>{
    const w=cohortWorld(),p=active(w,plan(w)),queries=w.queries,q=plan(w,p.state);
    assert.deepEqual(q.state,p.state);assert([...q.moves.values()].every(q=>q===null));assert.equal(w.queries,queries);
});
test('omitted and explicit false options retain identical ordinary raid decisions',()=>{
    const a=cohortWorld(),b=cohortWorld();let p=null,q=null;
    for(let tick=1;tick<=8;tick++){
        const absent={...a.options};delete absent.openingCohort;
        p=planFlagRaid(a.o,p?.state,absent);q=planFlagRaid(b.o,q?.state,{...b.options,openingCohort:false});
        assert.equal(serialize(p),serialize(q));assert.equal(p.state.openingCohort,undefined);
        assert.equal(p.diagnostic.openingCohort,undefined);arrive(a,p);arrive(b,q);
    }
    assert.equal(a.queries,b.queries);
});
for(const override of [{openingCohort:'true'},{localGroup:false},{groupTravelDetour:false}])test(`invalid opening configuration ${JSON.stringify(override)}`,()=>{
    const w=cohortWorld(),p=plan(w,null,override);assert.equal(p.state.phase,'finished');assert.equal(p.state.reason,'incompatible-configuration');
    assert([...p.moves.values()].every(q=>q===null));
});
test('removing the option from a live pin fails closed instead of silently transferring ownership',()=>{
    const w=cohortWorld(),p=active(w,plan(w));w.o.tick=2;const q=plan(w,p.state,{openingCohort:false});
    assert.equal(q.state.phase,'finished');assert.equal(q.state.reason,'incompatible-configuration');assert([...q.moves.values()].every(q=>q===null));
});
