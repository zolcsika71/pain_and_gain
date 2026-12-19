// Invented wall/traffic geometry, supplied movement, no engine or replay reader.
import test from 'node:test';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {meleeRecoveryWorld,meleeIds,cell,range} from '../fixtures/local-melee-recovery-world.js';
import {adoptionFlow} from '../fixtures/opening-adoption-flow-world.js';
import {groupDetourLimits} from '../../src/strategy/group-travel-detour.js';
const {planFlagContest,flagContestLimits,validFlagContestState}=await import(process.env.PAG_APPROACH_BASELINE?
    pathToFileURL(process.env.PAG_APPROACH_BASELINE):new URL('../../src/strategy/flag-raid-contest.js',import.meta.url));
function world(symmetry=0){
    const w=meleeRecoveryWorld(symmetry);w.o.tick=200;
    w.o.myCreeps.filter(c=>!w.group.includes(c)).forEach((c,i)=>Object.assign(c,w.project({x:10+i%4,y:10+Math.floor(i/4)})));
    [[30,40],[27,39],[32,43],[28,39]].forEach(([x,y],i)=>Object.assign(w.group[i],w.project({x,y})));
    Object.assign(w.goal,w.project({x:23,y:63}));Object.assign(w.guard,w.goal,{id:w.guard.id,my:false,body:w.guard.body});
    Object.assign(w.o.myCreeps.find(c=>c.id==='scout1'),w.project({x:34,y:46}));
    const walls=new Set();for(let y=40;y<=52;y++)for(let x=0;x<=29+Math.floor((y-40)/2);x++)walls.add(cell(w.project({x,y})));
    w.read=p=>walls.has(cell(p))?1:0;return w;
}
const frame=w=>w.o.creeps.map(({id,x,y})=>({id,x,y}));
function plan(w,previous=null,prior=null){
    const p=planFlagContest(w.o,previous,prior,{read:w.read,occupied:new Set(w.o.creeps.filter(c=>c.hits>0).map(cell)),groupTravelDetour:true,localGroup:true});
    assert(validFlagContestState(p.state,w.o.tick,w.o.myCreeps.map(c=>c.id),w.o.flags,true));
    for(const[k,n]of Object.entries(p.diagnostic.work))assert(n<=flagContestLimits[k],k);
    for(const[k,n]of Object.entries(p.diagnostic.detour?.work??{}))assert(n<=groupDetourLimits[k],k);
    const dest=[];
    for(const[id,q]of p.moves)if(q){
        assert.equal(w.read(q),0);assert(!w.o.creeps.some(c=>c.hits>0&&cell(c)===cell(q)));assert.equal(range(w.group.find(c=>c.id===id),q),1);dest.push(cell(q));
        if(id===meleeIds[0])assert(range(q,w.guard)>=3);
        for(const e of w.o.enemies.filter(c=>c.hits>0&&c!==w.guard)){
            const has=k=>e.body.some(p=>p.type===k&&p.hits>0);
            if(has('attack')||has('ranged_attack'))assert(range(q,e)-(has('ranged_attack')?3:1)-(has('move')?1:0)>=8);
        }
    }
    assert.equal(new Set(dest).size,dest.length);
    for(let mask=0;mask<16;mask++){
        const g=w.group.map((c,i)=>mask&(1<<i)?p.moves.get(c.id)??c:c);assert(g.slice(1).every(c=>range(c,g[0])<=3));
    }
    return p;
}
for(let symmetry=0;symmetry<8;symmetry++)test(`guarded approach clears wall and stationary ally, symmetry=${symmetry}`,t=>{
    const w=world(symmetry);let p=plan(w),contact=null;const start=w.o.tick,seen=new Set();let routeSteps=0;
    for(let n=0;n<48;n++){
        assert.equal(p.state.phase,'active');assert.equal(p.state.started,start);assert.equal(p.diagnostic.deadline,start+48);
        if(w.group.slice(1).every(c=>range(c,w.guard)===1)){contact=w.o.tick;break;}
        if(p.diagnostic.detour?.reason==='bounded-melee-approach'){
            const key=w.group.map(cell).join(';');assert(!seen.has(key),'no repeated routed formation');seen.add(key);routeSteps++;
        }
        const prior=frame(w);for(const[id,q]of p.moves)if(q)Object.assign(w.group.find(c=>c.id===id),q);w.o.tick++;p=plan(w,p.state,prior);
    }
    assert(contact!==null&&contact<start+48,'all three must reach current attack range before original deadline');assert(routeSteps>0);
    assert.equal(w.guard.hits,w.guard.hitsMax);assert.equal(w.goal.my,false);t.diagnostic(JSON.stringify({symmetry,contact,start,routeSteps}));
});
for(let mask=0;mask<16;mask++)test(`independent approach movement subset=${mask}`,()=>{
    const w=world();let p=plan(w);assert.equal(p.diagnostic.detour.reason,'bounded-melee-approach');const prior=frame(w);
    w.group.forEach((c,i)=>{if(mask&(1<<i)){const q=p.moves.get(c.id);if(q)Object.assign(c,q);}});w.o.tick++;p=plan(w,p.state,prior);
    assert.equal(p.state.phase,'active');assert.equal(p.state.started,200);assert.equal(p.diagnostic.deadline,248);
});
test('failed route movement retains original three-stall release',()=>{
    const w=world();let p=plan(w);
    for(w.o.tick=201;w.o.tick<=203;w.o.tick++)p=plan(w,p.state,frame(w));
    assert.equal(p.state.phase,'cooldown');assert.equal(p.diagnostic.reason,'stalled');assert.equal(p.state.until,208);
});
test('new non-isolated opposition cancels the approach',()=>{
    const w=world();let p=plan(w);Object.assign(w.o.enemies.find(c=>c.id==='foe6'),w.project({x:24,y:63}));w.o.tick++;
    p=plan(w,p.state,frame(w));assert.equal(p.diagnostic.reason,'guard-pressure');assert.equal(p.state.phase,'cooldown');
});
test('newly unavailable terrain cannot supply a route',()=>{
    const w=world();let p=plan(w);w.read=()=>1;w.o.tick++;
    p=plan(w,p.state,frame(w));assert.equal(p.diagnostic.detour.status,'unchanged');assert([...p.moves.values()].every(q=>q===null));
});
for(const symmetry of [0,6])test(`configured loop schedules three attacks after supplied approach, symmetry=${symmetry}`,async t=>{
    const scene=world(symmetry);const w=await adoptionFlow(t,{opening:false,probe:false,adoption:false,
        configurationOverrides:{flagRaidExperiment:true,raidGroupTravelDetourExperiment:true,raidLocalGroupExperiment:true},configure(w){
            for(const c of w.spacing.creeps)Object.assign(c,structuredClone(scene.o.creeps.find(u=>u.id===c.id)));
            for(const f of w.flags)Object.assign(f,scene.o.flags.find(u=>u.id===f.id));w.spacing.terrainAt=scene.read;w.distinct();}});
    w.searchPath=()=>({path:[],incomplete:true,ops:0});let attackTick=null;
    const group=meleeIds.map(id=>w.myCreeps.find(c=>c.id===id)),guard=w.enemies.find(c=>c.id===scene.guard.id);
    for(let tick=1;tick<=49;tick++){
        w.step(tick);
        if(group.slice(1).every(c=>range(c,guard)===1)){
            assert.equal(w.calls.filter(c=>c.method==='attack'&&meleeIds.includes(c.id)).length,3);attackTick=tick;break;
        }
        w.observe(w.calls.filter(c=>c.method==='move'));
    }
    assert(attackTick!==null);assert.equal(guard.hits,guard.hitsMax);assert.equal(w.flags.find(f=>f.id===scene.goal.id).my,false);
    t.diagnostic(JSON.stringify({symmetry,attackTick,suppliedMovement:true}));
});
test('largest fitting melee approach obeys existing field and support ceilings',()=>{
    const w=meleeRecoveryWorld();Object.assign(w.goal,{x:48,y:58});Object.assign(w.guard,{x:48,y:58});
    const p=plan(w);assert.equal(p.diagnostic.detour.reason,'bounded-melee-approach');assert.equal(p.diagnostic.detour.work.cells,1600);
    assert(p.diagnostic.detour.work.nodes<=1698);assert(p.diagnostic.detour.work.routeNeighbours<=24);
});
