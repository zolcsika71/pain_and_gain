// Invented complete rosters and supplied observations, not a replay or engine.
import test from 'node:test';
import assert from 'node:assert/strict';
import {localWorld, localIds, cell, range} from '../fixtures/local-flag-group-world.js';
import {runRecruitment} from '../fixtures/wide-recruitment-world.js';
import {adoptionFlow} from '../fixtures/opening-adoption-flow-world.js';
import {checkLocalGroupPublicFrame as proof} from '../fixtures/local-flag-group-public-proof.js';
import {buildId as build} from '../../src/debug/build-id.js';
const {planFlagContest,validFlagContestState} = await import(process.env.PAG_MIXED_CLOCK_MODULE ??
    new URL('../../src/strategy/flag-raid-contest.js',import.meta.url).href);

function world({symmetry=0,third=24}={}) {
    const w=localWorld({symmetry});
    Object.assign(w.o.myCreeps.find(c=>c.id==='guardR2'),w.project({x:30,y:40-third}));
    Object.assign(w.goal,w.project({x:61,y:40}));
    assert.equal(new Set(w.o.creeps.map(cell)).size,28);
    return w;
}
const actor=(w,id)=>w.o.myCreeps.find(c=>c.id===id);
const frame=w=>w.o.creeps.map(({id,x,y})=>({id,x,y}));
function plan(w,{enabled=true,previous=null,previousFrame=null}={}) {
    const before=JSON.stringify([w.o,previous,previousFrame]);
    const p=planFlagContest(w.o,previous,previousFrame,{read:w.read,
        occupied:new Set(w.o.creeps.map(cell)),groupTravelDetour:true,localGroup:enabled});
    assert.equal(JSON.stringify([w.o,previous,previousFrame]),before);
    return p;
}
const run=(w,options={})=>runRecruitment(w,(o,p,f,c)=>planFlagContest(o,p,f,{...c,localGroup:true}),
    {...options,stateValidator:(s,t,roster,flags)=>validFlagContestState(s,t,roster,flags,true)});

for(let symmetry=0;symmetry<8;symmetry++) {
    test(`an impossible distant third cannot block a supported quartet, symmetry=${symmetry}`,t=>{
        const w=world({symmetry}),h=actor(w,'medic'),third=actor(w,'guardR2');
        assert.equal(range(h,third),24);
        assert.equal(Math.max(0,range(h,third)-3)+Math.max(0,range(h,w.goal)-3),49);
        assert(['bow1','bow2','guardR2'].map(id=>actor(w,id)).every(c=>range(c,w.goal)<=51),
            'the old per-member51 bound is not the failure being tested');
        const off=plan(w,{enabled:false});assert.equal(off.state,null);
        const p=plan(w);assert.deepEqual(p.state?.ids,localIds);
        assert.equal(p.state.localMixed,true);assert.equal(p.state.mode,'travel');
        assert.equal(p.diagnostic.work.assessments,1);assert.equal(p.diagnostic.deadline,50);
        const r=run(w);assert(r.defense!==null&&r.defense<=50);
        assert(r.rows.every(row=>row.started===2));
        t.diagnostic(JSON.stringify({symmetry,generated:true,ordinaryMinimum:49,localArrival:r.localArrival,defense:r.defense}));
    });
    test(`the feasible48 boundary keeps ordinary selection, symmetry=${symmetry}`,()=>{
        const w=world({symmetry,third:23});
        const original=plan(w,{enabled:false});assert.equal(original.state?.phase,'active');
        assert.equal(original.state.localMixed,undefined);assert.deepEqual(plan(w),original);
    });
}
for(let mask=0;mask<16;mask++)test(`new quartet retains all independent first outcomes, mask=${mask}`,()=>{
    const r=run(world(),{firstMask:mask});assert(r.defense!==null&&r.defense<=50);
    assert(r.rows.every(row=>row.ids.length===4&&row.started===2));
});
test('a nearer fourth ranged unit prevents claiming that every ordinary trio is over budget',()=>{
    const w=world();Object.assign(actor(w,'guardR0'),w.project({x:30,y:17}));
    assert.deepEqual(plan(w),plan(w,{enabled:false}));
    assert.equal(plan(w).state?.localMixed,undefined);
});
test('disabled profile, opening, nondeficit, owned and guarded targets keep their old scope',()=>{
    for(const kind of ['opening','nondeficit','owned','guarded']) {
        const w=world();
        if(kind==='opening')w.o.tick=1;
        if(kind==='nondeficit')w.o.flags.forEach(f=>{if(f!==w.goal)f.my=true;});
        if(kind==='owned')w.goal.my=true;
        if(kind==='guarded')Object.assign(w.o.enemies.find(c=>c.id==='foe1'),{x:w.goal.x,y:w.goal.y});
        assert.deepEqual(plan(w),plan(w,{enabled:false}),kind);
    }
});
test('new admission keeps existing current strength, health and support closure guards',()=>{
    for(const kind of ['strength','injury','outside-support']) {
        const w=world();
        if(kind==='strength')for(const [i,e] of w.o.enemies.filter(c=>c.body.some(p=>p.type==='ranged_attack')).slice(0,3).entries())
            Object.assign(e,w.project({x:73,y:40+i}));
        if(kind==='injury')actor(w,'blade').hits=actor(w,'blade').hitsMax*0.79;
        if(kind==='outside-support')Object.assign(actor(w,'guardM0'),w.project({x:30,y:42}));
        assert.equal(plan(w).state,null,kind);
    }
});
test('withheld and alternate arrivals retain the original stall/deadline release',()=>{
    const none=run(world(),{arrivals:'none'});assert.equal(none.rows.at(-1).reason,'stalled');
    assert.equal(none.rows.at(-1).tick,5);
    const slow=run(world(),{arrivals:'alternate'});assert.equal(slow.defense,null);
    assert.equal(slow.rows.at(-1).reason,'deadline');assert.equal(slow.rows.at(-1).tick,50);
});
test('a newly supported outsider releases pinned membership into owned holds',()=>{
    const w=world(),first=plan(w);assert(first.state?.localMixed);
    w.o.tick++;Object.assign(actor(w,'guardR2'),w.project({x:30,y:43}));
    const next=plan(w,{previous:first.state,previousFrame:frame(w)});
    assert.equal(next.diagnostic.reason,'outside-support');assert.equal(next.state.until,8);
    assert.deepEqual(next.state.ids,localIds);assert.equal(next.moves.size,4);
    assert([...next.moves.values()].every(p=>p===null));
});
test('remote ownership keeps mixed travel and the original clock until observed local arrival',()=>{
    const w=world();let p=plan(w);w.goal.my=true;
    for(let tick=3;tick<=6;tick++) {
        w.o.tick=tick;p=plan(w,{previous:p.state,previousFrame:frame(w)});
        if(tick<6) {
            assert.equal(p.diagnostic.phase,'travel');assert.equal(p.diagnostic.budget,'travel');
            assert.equal(p.diagnostic.deadline,50);assert.equal(p.state.defenseStarted,null);
            assert.equal(p.state.started,2);
        } else assert.equal(p.diagnostic.reason,'stalled');
    }
});
test('unmarked ranged ownership behavior stays outside the mixed handoff correction',()=>{
    const w=world({third:2}),first=plan(w,{enabled:false});
    assert.equal(first.state.localMixed,undefined);w.goal.my=true;w.o.tick++;
    const next=plan(w,{enabled:false,previous:first.state,previousFrame:frame(w)});
    assert.equal(next.diagnostic.phase,'guard');assert.equal(next.diagnostic.budget,'travel');
    assert.equal(next.state.defenseStarted,null);
});
test('blocked terrain releases the new quartet under the same stall bound',()=>{
    const w=world(),occupied=new Set(w.o.creeps.map(cell));w.read=p=>occupied.has(cell(p))?0:1;
    const r=run(w);assert.equal(r.defense,null);assert.equal(r.rows.at(-1).reason,'stalled');
    assert.equal(r.rows.at(-1).tick,5);
});
test('eight healers and three over-budget objectives do not double-assess ordinary pairs',()=>{
    const w=world(),weapons=['bow1','bow2','blade','guardR2'];
    const healers=w.o.myCreeps.filter(c=>!weapons.includes(c.id)&&!c.id.startsWith('scout'));
    const positions=[[29,38],[30,38],[31,38],[29,39],[30,39],[31,39],[29,40],[30,40]];
    healers.forEach((c,i)=>{
        c.body=[...Array.from({length:6},()=>({type:'move',hits:100})),...Array.from({length:6},()=>({type:'heal',hits:100}))];
        c.hits=c.hitsMax=1200;Object.assign(c,{x:positions[i][0],y:positions[i][1]});
    });
    for(const [i,id] of ['centre','north','south'].entries())Object.assign(w.o.flags.find(f=>f.id===id),{x:64,y:39+i,my:false});
    assert.equal(new Set(w.o.creeps.map(cell)).size,28);
    const off=plan(w,{enabled:false});assert.equal(off.state,null);assert.equal(off.diagnostic.work.assessments,0);
    const on=plan(w);assert.equal(on.state?.localMixed,true);assert.equal(on.diagnostic.work.assessments,24);
});
for(let symmetry=0;symmetry<8;symmetry++)test(`actual loop reaches supplied defense with all nonmembers moving, symmetry=${symmetry}`,async t=>{
    const scene=world({symmetry});
    const w=await adoptionFlow(t,{opening:false,probe:false,adoption:false,
        configurationOverrides:{flagRaidExperiment:true,raidGroupTravelDetourExperiment:true,raidLocalGroupExperiment:true},
        configure(w){
            for(const c of w.spacing.creeps)Object.assign(c,structuredClone(scene.o.creeps.find(p=>p.id===c.id)));
            for(const f of w.flags)Object.assign(f,scene.o.flags.find(p=>p.id===f.id));
            w.spacing.terrainAt=scene.read;w.distinct();
        }});
    w.searchPath=()=>({path:[],incomplete:true,ops:0});let birth,defense,capture;
    for(let tick=1;tick<=50;tick++) {
        w.step(tick);birth??=structuredClone(w.game);
        const result=proof(w.logs,{build,birth,read:w.spacing.terrainAt,enabled:true});
        if(tick>1) {
            assert.equal(result.kind,'active');assert.deepEqual(result.memberIds,localIds);
            if(result.budget==='defense'){defense=tick;break;}
            assert.equal(result.deadline,50);
        }
        const moves=w.calls.filter(c=>c.method==='move');
        assert.equal(new Set(moves.map(c=>c.id)).size,moves.length);
        assert.equal(w.logs.filter(r=>r.type==='action-decision').length,42);
        // Supply every issued friendly move after the deliberately withheld
        // opening. Enemies remain static; ownership is a later observation.
        if(tick>1)w.observe(moves);
        for(const f of w.flags) {
            const captor=w.myCreeps.find(c=>cell(c)===cell(f));
            if(captor) {
                if(f.id===scene.goal.id&&f.my!==true)capture={observedAt:tick+1,actor:captor.id,member:localIds.includes(captor.id)};
                f.my=true;
            }
        }
    }
    assert(defense!==undefined&&defense<=50);
    assert(capture&&capture.observedAt<defense);
    t.diagnostic(JSON.stringify({symmetry,generated:true,capture,defense,nonmemberMovesSupplied:true}));
});
