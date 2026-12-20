// Invented separated field components; supplied movement is not a game engine.
import test from 'node:test';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {meleeRecoveryWorld, cell, range} from '../fixtures/local-melee-recovery-world.js';
import {adoptionFlow} from '../fixtures/opening-adoption-flow-world.js';
import {groupDetourLimits, planGroupTravelDetour} from '../../src/strategy/group-travel-detour.js';
const {planFlagContest, validFlagContestState} = await import(process.env.PAG_REACHABLE_PARENT ?
    pathToFileURL(process.env.PAG_REACHABLE_PARENT) : new URL('../../src/strategy/flag-raid-contest.js', import.meta.url));
const frame = w => w.o.myCreeps.map(({id,x,y}) => ({id,x,y}));
function world(symmetry=0, maximum=false) {
    const w=meleeRecoveryWorld(symmetry);
    const positions=maximum?[[70,30],[73,27],[67,33],[69,31]]:[[70,30],[69,29],[69,30],[69,31]];
    positions.forEach(([x,y],i)=>Object.assign(w.group[i],w.project({x,y})));
    Object.assign(w.goal,w.project({x:20,y:70}));Object.assign(w.guard,{x:w.goal.x,y:w.goal.y});
    // Other guarded targets have reserves, so they cannot win nearby admission.
    const origin=w.project({x:0,y:0}),offset=w.project({x:1,y:0});
    for(const [id,name]of [['foe6','north'],['foe7','south']]){
        const f=w.o.flags.find(f=>f.id===name);
        Object.assign(w.o.enemies.find(c=>c.id===id),{x:f.x+offset.x-origin.x,y:f.y+offset.y-origin.y});
    }
    const walls=new Set();for(let x=38;x<100;x++)walls.add(cell(w.project({x,y:45})));
    // The reachable side requires turning upward before heading toward the flag.
    // Greedy movement toward the disconnected lower component enters this pocket.
    for(let y=29;y<45;y++)walls.add(cell(w.project({x:65,y})));
    w.read=p=>walls.has(cell(p))?1:0;
    return w;
}
function plan(w, previous=null, prior=null, options={}) {
    const before=JSON.stringify([w.o,previous,prior]);let reads=0;
    const p=planFlagContest(w.o,previous,prior,{read:q=>{reads++;return w.read(q);},occupied:new Set(w.o.creeps.filter(c=>c.hits>0).map(cell)),groupTravelDetour:true,localGroup:true,...options});
    assert.equal(JSON.stringify([w.o,previous,prior]),before);
    assert(validFlagContestState(p.state,w.o.tick,w.o.myCreeps.map(c=>c.id),w.o.flags,true));
    for(const [k,n]of Object.entries(p.diagnostic?.detour?.work??{}))assert(n<=groupDetourLimits[k],`${k}=${n}`);
    if(p.diagnostic?.detour?.status==='planned')assert.equal(reads,p.diagnostic.detour.work.terrainReads,'no terrain reclassification');
    const destinations=[];
    for(const [id,q]of p.moves)if(q){
        const actor=w.group.find(c=>c.id===id);assert.equal(range(actor,q),1);assert(!actor.fatigue);
        assert.equal(w.read(q),0);assert(!w.o.creeps.some(c=>c.hits>0&&cell(c)===cell(q)));destinations.push(cell(q));
        if(p.state.mode==='stage')for(const e of w.o.enemies.filter(c=>c.hits>0)){
            const has=k=>e.body.some(b=>b.type===k&&b.hits>0);
            if(has('attack')||has('ranged_attack'))assert(range(q,e)-(has('ranged_attack')?3:1)-(has('move')?1:0)>=8);
        }
    }
    assert.equal(new Set(destinations).size,destinations.length);
    for(let mask=0;mask<16;mask++){
        const next=w.group.map((c,i)=>mask&(1<<i)?p.moves.get(c.id)??c:c);
        assert(next.slice(1).every(c=>range(c,next[0])<=3),'support for every independent outcome');
    }
    return p;
}
for(let symmetry=0;symmetry<8;symmetry++)test(`reachable staging waypoint bypasses disconnected best cell, symmetry=${symmetry}`,()=>{
    const w=world(symmetry),p=plan(w);
    assert.equal(p.state.mode,'stage');assert.equal(p.state.flagId,w.goal.id);
    assert.equal(p.diagnostic.detour.status,'planned');assert.equal(p.diagnostic.detour.reason,'bounded-melee-staging-follow');
    assert([...p.moves.values()].some(Boolean));assert.equal(p.diagnostic.deadline,248);
});
for(let mask=0;mask<16;mask++)test(`reachable staging preserves partial movement outcome=${mask}`,()=>{
    const w=world(),p=plan(w),prior=frame(w);assert.equal(p.diagnostic.detour.status,'planned');
    w.group.forEach((c,i)=>{if(mask&(1<<i)){const q=p.moves.get(c.id);if(q)Object.assign(c,q);}});
    w.o.tick++;const next=plan(w,p.state,prior);assert.equal(next.state.started,200);assert.equal(next.diagnostic.deadline,248);
});
test('maximum assembled staging window stays within the unchanged field budget',()=>{
    const w=world(0,true),p=plan(w);assert.equal(p.diagnostic.detour.status,'planned');
    assert.equal(p.diagnostic.detour.work.cells,1296);
    assert(p.diagnostic.detour.work.nodes<=2*1296+147);
});
test('unobserved movement still exhausts three stalls',()=>{
    const w=world();let p=plan(w);
    for(let i=0;i<3;i++){w.o.tick++;p=plan(w,p.state,frame(w));}
    assert.equal(p.diagnostic.reason,'stalled');
});
test('reachable waypoint cannot renew the admission deadline',()=>{
    const w=world(),p=plan(w);w.o.tick=248;
    assert.equal(plan(w,p.state,frame(w)).diagnostic.reason,'deadline');
});
for(let i=0;i<4;i++)test(`fatigued member ${i} stays put during reachable staging`,()=>{
    const w=world(),p=plan(w);w.group[i].fatigue=1;w.o.tick++;
    const next=plan(w,p.state,frame(w));assert.equal(next.moves.get(w.group[i].id),null);
});
test('local group gate still blocks this melee admission',()=>{
    const w=world(),p=plan(w,null,null,{localGroup:false});assert.notEqual(p.state?.localMelee,true);
});
test('a component with no closer vacant waypoint retains fallback',()=>{
    const w=world(),cells=new Set(w.group.map(cell));cells.add('45,55');w.read=q=>cells.has(cell(q))?0:1;
    const p=plan(w);assert.equal(p.diagnostic.detour?.reason,'staging-goal-unavailable');assert(![...p.moves.values()].some(Boolean));
});
test('a reserved healer cell cannot seed the reachability fallback',()=>{
    const w=world(),p=plan(w),q=planGroupTravelDetour(w.o,p,{read:w.read,reserved:new Set([cell(w.group[0])])});
    assert.equal(q.status,'unchanged');assert.equal(q.reason,'staging-disconnected');
});
test('foreign reservations remain unavailable to reachable staging steps',()=>{
    const w=world(),p=plan(w),reserved=new Set([...p.moves.values()].filter(Boolean).map(cell));
    const q=planGroupTravelDetour(w.o,p,{read:w.read,reserved});assert.equal(q.status,'planned');
    for(const next of q.moves.values())if(next)assert(!reserved.has(cell(next)));
});
for(let symmetry=0;symmetry<8;symmetry++)test(`occupied progress frontier cannot pull the leader backward, symmetry=${symmetry}`,()=>{
    const w=world(symmetry);
    [[66,41],[66,44],[67,41],[68,41]].forEach(([x,y],i)=>Object.assign(w.group[i],w.project({x,y})));
    const walls=new Set();
    for(let y=0;y<=45;y++)walls.add(cell(w.project({x:65,y})));
    for(let x=65;x<100;x++)walls.add(cell(w.project({x,y:45})));
    w.read=p=>walls.has(cell(p))?1:0;
    const p=plan(w);assert.equal(p.diagnostic.detour.reason,'staging-goal-unavailable');
    assert.equal(p.moves.get(w.group[1].id),null);
});
for(const symmetry of [0,6])test(`supplied staging journey reaches handoff, symmetry=${symmetry}`,()=>{
    const w=world(symmetry);let p=plan(w),handoff=null;
    for(let n=0;n<48;n++){
        if(p.state.mode==='contest'){handoff=w.o.tick;break;}
        assert.equal(p.state.started,200);assert.equal(p.diagnostic.deadline,248);
        const prior=frame(w);for(const [id,q]of p.moves)if(q)Object.assign(w.group.find(c=>c.id===id),q);
        w.o.tick++;p=plan(w,p.state,prior);
    }
    assert(handoff!==null);assert.equal(w.goal.my,false);assert.equal(w.guard.hits,w.guard.hitsMax);
});
test('configured loop uses supported reachable staging without another movement pass',async t=>{
    const scene=world(),w=await adoptionFlow(t,{opening:false,probe:false,adoption:false,
        configurationOverrides:{flagRaidExperiment:true,raidGroupTravelDetourExperiment:true,raidLocalGroupExperiment:true},configure(w){
            for(const c of w.spacing.creeps)Object.assign(c,structuredClone(scene.o.creeps.find(u=>u.id===c.id)));
            for(const f of w.flags)Object.assign(f,scene.o.flags.find(u=>u.id===f.id));w.spacing.terrainAt=scene.read;w.distinct();
        }});
    w.searchPath=()=>({path:[],incomplete:true,ops:0});w.step(1);w.step(2);
    assert.equal(w.game.flagRaid.contest?.detour?.reason,'bounded-melee-staging-follow');
    const moves=w.calls.filter(c=>c.method==='move');assert.equal(new Set(moves.map(c=>c.id)).size,moves.length);
});
