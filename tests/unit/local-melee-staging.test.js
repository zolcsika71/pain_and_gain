// Invented geometry, supplied movement and frozen enemies; no damage engine.
import test from 'node:test';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {meleeRecoveryWorld,cell,range} from '../fixtures/local-melee-recovery-world.js';
import {groupDetourLimits} from '../../src/strategy/group-travel-detour.js';
import {adoptionFlow} from '../fixtures/opening-adoption-flow-world.js';
const {planFlagContest,validFlagContestState,flagContestLimits}=await import(process.env.PAG_STAGE_BASELINE?
    pathToFileURL(process.env.PAG_STAGE_BASELINE):new URL('../../src/strategy/flag-raid-contest.js',import.meta.url));
function world(symmetry=0,distance=63){
    const w=meleeRecoveryWorld(symmetry);
    for(const [id,flag]of [['foe6','north'],['foe7','south']]){
        const f=w.o.flags.find(f=>f.id===flag),d=w.project({x:1,y:0}),origin=w.project({x:0,y:0});
        Object.assign(w.o.enemies.find(c=>c.id===id),{x:f.x+d.x-origin.x,y:f.y+d.y-origin.y});
    }
    [[76,37],[77,38],[76,39],[75,35]].forEach(([x,y],i)=>Object.assign(w.group[i],w.project({x,y})));
    Object.assign(w.goal,w.project({x:76-distance,y:49}));Object.assign(w.guard,w.goal,{id:w.guard.id,my:false,body:w.guard.body});
    return w;
}
const frame=w=>w.o.creeps.map(({id,x,y})=>({id,x,y}));
function plan(w,previous=null,prior=null,options={}){
    const before=JSON.stringify([w.o,previous,prior]);
    const p=planFlagContest(w.o,previous,prior,{read:w.read,occupied:new Set(w.o.creeps.filter(c=>c.hits>0).map(cell)),groupTravelDetour:true,localGroup:true,...options});
    assert.equal(JSON.stringify([w.o,previous,prior]),before);
    assert(validFlagContestState(p.state,w.o.tick,w.o.myCreeps.map(c=>c.id),w.o.flags,true));
    for(const[k,n]of Object.entries(p.diagnostic?.work??{}))assert(n<=flagContestLimits[k],k);
    for(const[k,n]of Object.entries(p.diagnostic?.detour?.work??{}))assert(n<=groupDetourLimits[k],k);
    const destinations=[];
    for(const[id,q]of p.moves)if(q){
        assert.equal(w.read(q),0);assert(!w.o.creeps.some(c=>c.hits>0&&cell(c)===cell(q)));
        assert.equal(range(w.group.find(c=>c.id===id),q),1);destinations.push(cell(q));
        for(const e of w.o.enemies.filter(c=>c.hits>0&&(p.state?.mode==='stage'||c!==w.guard))){
            const has=k=>e.body.some(p=>p.type===k&&p.hits>0);
            if(has('attack')||has('ranged_attack'))assert(range(q,e)-(has('ranged_attack')?3:1)-(has('move')?1:0)>=8);
        }
    }
    assert.equal(new Set(destinations).size,destinations.length);
    for(let mask=0;mask<16;mask++){
        const g=w.group.map((c,i)=>mask&(1<<i)?p.moves.get(c.id)??c:c);
        assert(g.slice(1).every(c=>range(c,g[0])<=3));
    }
    return p;
}
for(let symmetry=0;symmetry<8;symmetry++)test(`distant melee staging reaches combat, symmetry=${symmetry}`,t=>{
    const w=world(symmetry);let p=plan(w),handoff=null,contact=null;const starts=new Set();
    assert.equal(p.state?.mode,'stage');assert.equal(p.state.localMelee,true);assert.equal(p.state.flagId,w.goal.id);
    assert([...p.moves.values()].some(Boolean));
    for(let n=0;n<140;n++){
        if(p.state?.phase==='active'){
            starts.add(p.state.started);assert.equal(p.diagnostic.deadline,p.state.started+48);
            if(p.state.mode==='contest'&&handoff===null){handoff=w.o.tick;assert.equal(p.state.started,200);}
            if(w.group.slice(1).every(c=>range(c,w.guard)<=1)){contact=w.o.tick;break;}
        }
        const prior=frame(w);for(const[id,q]of p.moves)if(q)Object.assign(w.group.find(c=>c.id===id),q);
        w.o.tick++;p=plan(w,p.state,prior);
    }
    assert(handoff!==null,'observed stage-to-contest handoff');assert(contact!==null,'three fighters reach current attack range');
    assert.equal(w.guard.hits,w.guard.hitsMax);assert.equal(w.goal.my,false);
    t.diagnostic(JSON.stringify({symmetry,handoff,contact,starts:[...starts],suppliedMovement:true}));
});
for(let mask=0;mask<16;mask++)test(`staging preserves partial movement subset=${mask}`,()=>{
    const w=world(),p=plan(w),prior=frame(w);assert.equal(p.state?.mode,'stage');
    w.group.forEach((c,i)=>{if(mask&(1<<i)){const q=p.moves.get(c.id);if(q)Object.assign(c,q);}});
    w.o.tick++;const next=plan(w,p.state,prior);assert.equal(next.state.started,200);assert.equal(next.diagnostic.deadline,248);
});
test('staging movement failures retain three stalls and five cooldown',()=>{
    const w=world();let p=plan(w);assert.equal(p.state?.mode,'stage');
    for(w.o.tick=201;w.o.tick<=203;w.o.tick++)p=plan(w,p.state,frame(w));
    assert.equal(p.diagnostic.reason,'stalled');assert.equal(p.state.until,208);
});
for(const change of ['owned','neutral','dead','disarmed','reinforced'])test(`staging releases changed target: ${change}`,()=>{
    const w=world();let p=plan(w);assert.equal(p.state?.mode,'stage');
    if(change==='owned')w.goal.my=true;if(change==='neutral')w.goal.my=undefined;
    if(change==='dead')w.guard.hits=0;
    if(change==='disarmed')w.guard.body.filter(p=>p.type==='attack').forEach(p=>p.hits=0);
    if(change==='reinforced')Object.assign(w.o.enemies.find(c=>c.id==='foe6'),w.project({x:14,y:49}));
    w.o.tick++;p=plan(w,p.state,frame(w));assert.equal(p.state.phase,'cooldown');
});
for(const options of [{localGroup:false},{groupTravelDetour:false}])test(`disabled staging ${JSON.stringify(options)}`,()=>{
    assert.equal(plan(world(),null,null,options).state,null);
});
test('staging cannot expand the original optimistic lifetime or match horizon',()=>{
    for(const [distance,tick]of [[73,200],[63,1938]]){
        const w=world(0,distance);w.o.tick=tick;assert.equal(plan(w).state,null);
    }
});
test('range25 starts staging and observed range24 hands off without resetting the clock',()=>{
    const w=world(0,25);let p=plan(w);assert.equal(p.state?.mode,'stage');const prior=frame(w);
    for(const[id,q]of p.moves)if(q)Object.assign(w.group.find(c=>c.id===id),q);
    assert.equal(range(w.group[0],w.goal),24);w.o.tick++;p=plan(w,p.state,prior);
    assert.equal(p.state.mode,'contest');assert.equal(p.state.started,200);assert.equal(p.diagnostic.deadline,248);
});
test('a distant guarded three-point flag can use the last staging tier',()=>{
    const w=world(),oldGoal=w.goal;
    w.goal=w.o.flags.find(f=>f.id==='near');Object.assign(w.goal,{x:oldGoal.x,y:oldGoal.y,my:false});Object.assign(oldGoal,{x:95,y:5,my:undefined});
    const p=plan(w);assert.equal(w.goal.scorePerTick,3);assert.equal(p.state?.mode,'stage');assert.equal(p.state.flagId,w.goal.id);
});
test('staging state cannot claim travel, defense or mixed-role authority',()=>{
    const w=world(),p=plan(w),valid=s=>validFlagContestState(s,w.o.tick,w.o.myCreeps.map(c=>c.id),w.o.flags,true);
    assert.equal(p.state?.mode,'stage');
    for(const patch of [{mode:'travel'},{localMixed:true},{defenseStarted:200,owner:'own'},{arrivalWait:248}])assert(!valid({...p.state,...patch}));
    assert(!validFlagContestState(p.state,w.o.tick,w.o.myCreeps.map(c=>c.id),w.o.flags,false));
});
test('new pressure ends staging before guard contact is granted',()=>{
    const w=world();let p=plan(w);Object.assign(w.guard,w.project({x:70,y:37}));w.o.tick++;
    p=plan(w,p.state,frame(w));assert.equal(p.state.phase,'cooldown');
});
test('nearby three-point melee choice precedes distant higher-value staging',()=>{
    const w=world(),f=w.o.flags.find(f=>f.id==='west'),g=w.o.enemies.find(c=>c.id==='foe4');
    Object.assign(f,{x:60,y:37,my:false});assert.equal(f.scorePerTick,3);Object.assign(g,{x:60,y:37});
    const p=plan(w);assert.equal(p.state?.mode,'contest');assert.equal(p.state.flagId,f.id);
});
test('configured loop moves a distant quartet and schedules current-range attacks',async t=>{
    const scene=world();const w=await adoptionFlow(t,{opening:false,probe:false,adoption:false,
        configurationOverrides:{flagRaidExperiment:true,raidGroupTravelDetourExperiment:true,raidLocalGroupExperiment:true},configure(w){
            for(const c of w.spacing.creeps)Object.assign(c,structuredClone(scene.o.creeps.find(u=>u.id===c.id)));
            for(const f of w.flags)Object.assign(f,scene.o.flags.find(u=>u.id===f.id));w.spacing.terrainAt=scene.read;w.distinct();}});
    w.searchPath=()=>({path:[],incomplete:true,ops:0});let attackTick=null;
    const ids=scene.group.map(c=>c.id),group=ids.map(id=>w.myCreeps.find(c=>c.id===id)),guard=w.enemies.find(c=>c.id===scene.guard.id);
    for(let tick=1;tick<=140;tick++){
        w.step(tick);
        if(group.slice(1).every(c=>range(c,guard)===1)){
            assert.equal(w.calls.filter(c=>c.method==='attack'&&ids.includes(c.id)).length,3);attackTick=tick;break;
        }
        w.observe(w.calls.filter(c=>c.method==='move'));
    }
    assert(attackTick!==null);assert.equal(guard.hits,guard.hitsMax);assert.equal(w.flags.find(f=>f.id===scene.goal.id).my,false);
    t.diagnostic(JSON.stringify({attackTick,suppliedMovement:true}));
});
