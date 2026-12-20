import test from 'node:test';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {stagingPassageWorld} from '../fixtures/melee-staging-passage-world.js';
import {cell,range} from '../fixtures/local-melee-recovery-world.js';
import {groupDetourLimits} from '../../src/strategy/group-travel-detour.js';
import {adoptionFlow} from '../fixtures/opening-adoption-flow-world.js';
const {planFlagContest,validFlagContestState,flagContestLimits}=await import(process.env.PAG_PASSAGE_BASELINE?
    pathToFileURL(process.env.PAG_PASSAGE_BASELINE):new URL('../../src/strategy/flag-raid-contest.js',import.meta.url));
const frame=w=>w.o.creeps.map(({id,x,y})=>({id,x,y}));
function plan(w,previous=null,prior=null){
    const before=JSON.stringify([w.o,previous,prior]);
    const p=planFlagContest(w.o,previous,prior,{read:w.read,occupied:new Set(w.o.creeps.filter(c=>c.hits>0).map(cell)),groupTravelDetour:true,localGroup:true});
    assert.equal(JSON.stringify([w.o,previous,prior]),before);
    assert(validFlagContestState(p.state,w.o.tick,w.o.myCreeps.map(c=>c.id),w.o.flags,true));
    for(const[k,n]of Object.entries(p.diagnostic?.work??{}))assert(n<=flagContestLimits[k],k);
    for(const[k,n]of Object.entries(p.diagnostic?.detour?.work??{}))assert(n<=groupDetourLimits[k],k);
    const dest=[];
    for(const[id,q]of p.moves)if(q){
        const c=w.group.find(c=>c.id===id);assert.equal(range(c,q),1);assert.equal(w.read(q),0);assert.equal(c.fatigue,0);
        assert(!w.o.creeps.some(c=>c.hits>0&&cell(c)===cell(q)));dest.push(cell(q));
        for(const e of w.o.enemies.filter(e=>e.hits>0&&(p.state.mode==='stage'||e!==w.guard))){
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
for(const width of [1,2])for(let symmetry=0;symmetry<8;symmetry++)test(`supported staging crosses width${width} passage, symmetry=${symmetry}`,t=>{
    const w=stagingPassageWorld(symmetry,width);let p=plan(w),handoff=null,contact=null;const starts=new Set();
    assert.equal(p.state?.mode,'stage');const seen=new Set();
    for(let n=0;n<220;n++){
        if(p.state?.phase==='active'){
            starts.add(p.state.started);assert.equal(p.diagnostic.deadline,p.state.started+48);
            if(p.state.mode==='contest'&&handoff===null)handoff=w.o.tick;
            if(w.group.slice(1).every(c=>range(c,w.guard)<=1)){contact=w.o.tick;break;}
            if([...p.moves.values()].some(Boolean)){
                const key=w.group.map(cell).join(';');assert(!seen.has(key),'moving formations must not cycle');seen.add(key);
            }
        }
        const prior=frame(w);for(const[id,q]of p.moves)if(q)Object.assign(w.group.find(c=>c.id===id),q);
        w.o.tick++;p=plan(w,p.state,prior);
    }
    assert(handoff!==null,'reach existing combat admission');assert(contact!==null,'all three reach current attack range');
    assert.equal(w.guard.hits,w.guard.hitsMax);assert.equal(w.goal.my,false);
    t.diagnostic(JSON.stringify({width,symmetry,handoff,contact,starts:[...starts],suppliedMovement:true}));
});
for(let mask=0;mask<16;mask++)test(`independent first movement subset=${mask}`,()=>{
    const w=stagingPassageWorld(),p=plan(w),prior=frame(w);
    w.group.forEach((c,i)=>{if(mask&(1<<i)){const q=p.moves.get(c.id);if(q)Object.assign(c,q);}});
    w.o.tick++;const q=plan(w,p.state,prior);assert.equal(q.state.started,200);assert.equal(q.diagnostic.deadline,248);
});
function enterPassage(){
    const w=stagingPassageWorld();let p=plan(w);
    for(let i=0;i<8;i++){
        const prior=frame(w);for(const[id,q]of p.moves)if(q)Object.assign(w.group.find(c=>c.id===id),q);
        w.o.tick++;p=plan(w,p.state,prior);
    }
    return {w,p};
}
for(let mask=0;mask<16;mask++)test(`independent movement inside the choke subset=${mask}`,()=>{
    const {w,p}=enterPassage(),prior=frame(w);
    w.group.forEach((c,i)=>{if(mask&(1<<i)){const q=p.moves.get(c.id);if(q)Object.assign(c,q);}});
    w.o.tick++;const q=plan(w,p.state,prior);assert.equal(q.state.started,200);assert.equal(q.diagnostic.deadline,248);
});
test('unobserved passage commands still expire after three stalls',()=>{
    const {w,p:first}=enterPassage();let p=first;
    for(let n=0;n<3;n++){const prior=frame(w);w.o.tick++;p=plan(w,p.state,prior);}
    assert.equal(p.diagnostic.reason,'stalled');assert.equal(p.state.until,w.o.tick+5);
});
for(let i=0;i<4;i++)test(`fatigued passage member ${i} cannot move`,()=>{
    const {w,p}=enterPassage(),prior=frame(w);w.group[i].fatigue=1;w.o.tick++;
    const q=plan(w,p.state,prior);assert.equal(q.moves.get(w.group[i].id),null);
});
test('a longer passage does not renew the deadline to finish contact',()=>{
    const w=stagingPassageWorld(0,1,20);let p=plan(w),handoff=null,released=null;
    for(let n=0;n<110;n++){
        if(p.state?.mode==='contest')handoff??=w.o.tick;
        if(w.o.tick>253&&p.diagnostic?.reason==='deadline'){released=w.o.tick;break;}
        const prior=frame(w);for(const[id,q]of p.moves)if(q)Object.assign(w.group.find(c=>c.id===id),q);
        w.o.tick++;p=plan(w,p.state,prior);
    }
    assert(handoff!==null);assert.equal(released,301);assert.equal(p.state.until,306);
    assert(w.group.slice(1).every(c=>range(c,w.guard)>1));
});
for(const symmetry of [0,6])test(`configured loop attacks after crossing a passage, symmetry=${symmetry}`,async t=>{
    const scene=stagingPassageWorld(symmetry);const w=await adoptionFlow(t,{opening:false,probe:false,adoption:false,
        configurationOverrides:{flagRaidExperiment:true,raidGroupTravelDetourExperiment:true,raidLocalGroupExperiment:true},configure(w){
            for(const c of w.spacing.creeps)Object.assign(c,structuredClone(scene.o.creeps.find(u=>u.id===c.id)));
            for(const f of w.flags)Object.assign(f,scene.o.flags.find(u=>u.id===f.id));w.spacing.terrainAt=scene.read;w.distinct();}});
    w.searchPath=()=>({path:[],incomplete:true,ops:0});let attackTick=null;
    const ids=scene.group.map(c=>c.id),group=ids.map(id=>w.myCreeps.find(c=>c.id===id)),guard=w.enemies.find(c=>c.id===scene.guard.id);
    for(let tick=1;tick<=160;tick++){
        w.step(tick);
        const moves=w.calls.filter(c=>c.method==='move');assert.equal(new Set(moves.map(c=>c.id)).size,moves.length);
        if(group.slice(1).every(c=>range(c,guard)===1)){
            assert.equal(w.calls.filter(c=>c.method==='attack'&&ids.includes(c.id)).length,3);attackTick=tick;break;
        }
        w.observe(moves);
    }
    assert(attackTick!==null);assert.equal(guard.hits,guard.hitsMax);assert.equal(w.flags.find(f=>f.id===scene.goal.id).my,false);
    t.diagnostic(JSON.stringify({symmetry,attackTick,suppliedMovement:true}));
});
