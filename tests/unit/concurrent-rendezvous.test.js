// Invented geometry only: no retained inputs/readers, engine, or resolved combat.
import test from 'node:test';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {world} from '../fixtures/concentrated-assault-world.js';
import {TestCostMatrix} from '../fixtures/arena-cost-matrix.js';

const source=process.env.PAG_CONCURRENT_RENDEZVOUS_SOURCE
    ?pathToFileURL(process.env.PAG_CONCURRENT_RENDEZVOUS_SOURCE)
    :new URL('../../src/strategy/flag-raid.js',import.meta.url);
const {planFlagRaid}=await import(source);
const {planQuietRendezvous,groupDetourLimits}=await import(new URL('./group-travel-detour.js',source));
const parent=process.env.PAG_CONCURRENT_RENDEZVOUS_PARENT
    ?(await import(pathToFileURL(process.env.PAG_CONCURRENT_RENDEZVOUS_PARENT))).planFlagRaid:null;
const range=(a,b)=>Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y));
const point=c=>({x:c.x,y:c.y}),cell=c=>`${c.x},${c.y}`;
const has=(c,type)=>c.body.some(p=>p.type===type&&p.hits>0);
const needs=c=>c.hits<c.hitsMax||has(c,'attack')||has(c,'ranged_attack');

function scene(){
    const w=world(),o=w.o;o.tick=1;
    const actor=id=>o.myCreeps.find(c=>c.id===id);
    o.myCreeps.forEach((c,i)=>Object.assign(c,{x:10+i%4,y:80+Math.floor(i/4)}));
    o.enemies.forEach((c,i)=>Object.assign(c,{x:90+i%4,y:1+Math.floor(i/4)}));
    for(const [id,x,y]of [['medic',30,40],['blade',29,39],['guardM0',31,40],
        ['guardH1',42,40],['guardM1',43,40],['guardM2',60,48]])Object.assign(actor(id),{x,y});
    Object.assign(w.goal,{x:70,y:20});
    return {o,actor,donor:actor('medic'),receiver:actor('guardH1'),remote:actor('guardM2'),
        group:[actor('medic'),actor('blade'),actor('guardM0')]};
}
function helper(w,{remote=w.remote,read=()=>0,reserved=new Set(),group=w.group}={}){
    const before=JSON.stringify(w.o),p=planQuietRendezvous(w.o,group,w.receiver,{read,reserved,remote});
    assert.equal(JSON.stringify(w.o),before,'helper mutated observation');
    assert.equal(p.status,'planned',p.reason);
    assert.deepEqual(Object.keys(p.work).sort(),Object.keys(groupDetourLimits).sort());
    for(const [k,cap]of Object.entries(groupDetourLimits))assert(Number.isInteger(p.work[k])&&p.work[k]>=0&&p.work[k]<=cap,k);
    const destinations=new Set();
    for(const [id,q]of p.moves)if(q){
        assert.equal(range(w.actor(id),q),1);assert.equal(read(q),0);
        assert(!w.o.creeps.some(c=>cell(c)===cell(q)));assert(!reserved.has(cell(q)));
        assert(!destinations.has(cell(q)));destinations.add(cell(q));
    }
    return p;
}
function cohort(p,remote){return [...p.moves].filter(([id])=>id!==remote.id);}
function independentSupport(o,moves,evadingMask=0){
    const healers=o.myCreeps.filter(c=>has(c,'heal')),issues=[];
    for(const c of o.myCreeps.filter(needs)){
        if(evadingMask&(1<<o.creeps.indexOf(c))||!healers.some(h=>range(c,h)<=3))continue;
        for(const q of [c,moves.get(c.id)??c])if(!healers.some(h=>
            range(q,h)<=3&&range(q,moves.get(h.id)??h)<=3))issues.push({id:c.id,endpoint:point(q)});
    }
    return issues;
}
test('optional remote recruitment preserves subgroup proposals and every independent support outcome',()=>{
    const w=scene(),ordinary=helper(w,{remote:null}),p=helper(w);
    assert(p.moves.get(w.remote.id),'remote must make an observed proposal');
    assert.deepEqual(cohort(p,w.remote),[...ordinary.moves]);assert(!p.moves.has(w.receiver.id));
    assert.deepEqual(independentSupport(w.o,p.moves),[]);
    for(const h of w.o.myCreeps.filter(c=>has(c,'heal')&&c!==w.receiver))
        for(const hp of [h,p.moves.get(h.id)??h])for(const q of [w.remote,p.moves.get(w.remote.id)])assert(range(q,hp)>3);
});
test('reserved remote exits refuse optional work without discarding donor movement or consumed work',()=>{
    const w=scene(),reserved=new Set();
    for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)if(dx||dy)reserved.add(cell({x:w.remote.x+dx,y:w.remote.y+dy}));
    const ordinary=helper(w,{remote:null,reserved}),p=helper(w,{reserved});
    assert.deepEqual([...p.moves],[...ordinary.moves]);assert(!p.moves.has(w.remote.id));
    assert(p.work.cells>ordinary.work.cells,'failed route must retain actual classified work');
    assert(p.work.edges>ordinary.work.edges,'failed route must retain actual edge work');
});
test('disconnected remote component spends only the remaining shared field budget',()=>{
    const w=scene();Object.assign(w.receiver,{x:54,y:64});Object.assign(w.remote,{x:80,y:85});
    const read=p=>p.y===69?1:0;
    const ordinary=helper(w,{remote:null,read}),p=helper(w,{read});
    assert.deepEqual([...p.moves],[...ordinary.moves]);assert(!p.moves.has(w.remote.id));
    assert.equal(p.work.cells,groupDetourLimits.cells,'a disconnected large component exhausts the aggregate budget');
    assert.equal(p.work.terrainReads,groupDetourLimits.terrainReads);
    assert(p.work.cells>ordinary.work.cells);assert.deepEqual(independentSupport(w.o,p.moves),[]);
});
test('already covered remote remains stationary rather than being recruited again',()=>{
    const w=scene();Object.assign(w.remote,{x:45,y:42});
    const ordinary=helper(w,{remote:null}),p=helper(w);
    assert.deepEqual([...p.moves],[...ordinary.moves]);assert.deepEqual(p.work,ordinary.work);
    assert(!p.moves.has(w.remote.id));assert.deepEqual(independentSupport(w.o,p.moves),[]);
});
test('a proposed donor support band cannot become a remote route origin',()=>{
    const w=scene();Object.assign(w.donor,{x:38,y:40});
    Object.assign(w.actor('blade'),{x:40,y:39});Object.assign(w.actor('guardM0'),{x:40,y:41});
    Object.assign(w.remote,{x:34,y:40});
    const ordinary=helper(w,{group:[w.donor],remote:null}),next=ordinary.moves.get(w.donor.id);
    assert(next);assert(range(w.remote,w.donor)>3);assert(range(w.remote,next)<=3,'must exercise proposed-only donor coverage');
    const p=helper(w,{group:[w.donor]});assert.deepEqual([...p.moves],[...ordinary.moves]);
    assert(!p.moves.has(w.remote.id));assert(p.work.cells>ordinary.work.cells);
});

// Full planner priority check. A real foreign escape preempts idle rendezvous;
// it cannot exercise the unreachable historical guard-refusal composition.
// Supplying the explicit parent override compares both exact source arms. The
// default repository run still verifies the current policy's complete support.
test('foreign healer escape preempts rendezvous and retains complete support',t=>{
    const w=scene(),guarded=world();
    // Preserve the established goal guards so unrelated ordinary territory
    // travel cannot replace the support witness this priority case examines.
    for(const c of w.o.enemies)Object.assign(c,point(guarded.o.enemies.find(e=>e.id===c.id)));
    for(const [id,x,y]of [['foe3',70,20],['foe1',71,19],['foe2',71,21],['foe0',72,20]])
        Object.assign(w.o.enemies.find(c=>c.id===id),{x,y});
    Object.assign(w.actor('guardH2'),{x:64,y:44});
    Object.assign(w.actor('bow1'),{x:61,y:45});Object.assign(w.actor('bow2'),{x:61,y:42});
    Object.assign(w.actor('scout1'),{x:64,y:45});
    Object.assign(w.o.enemies.find(c=>c.id==='foe1'),{x:73,y:33});
    const walls=new Set(['62,46','63,46']);
    const context={compatible:true,localGroup:true,groupTravelDetour:true,concentratedAssault:true,
        CostMatrix:TestCostMatrix,search:()=>({path:[],incomplete:true,ops:0}),terrainAt:p=>walls.has(cell(p))?1:0};
    function twoTicks(policy){const initial=policy(w.o,null,context);assert.equal(initial.state.phase,'active');
        w.o.tick=2;const result=policy(w.o,initial.state,context);w.o.tick=1;
        assert.equal(result.state.phase,'active',result.state.reason);return result;}
    const control=parent?twoTicks(parent):null,p=twoTicks(planFlagRaid);
    for(const [label,result]of [['candidate',p],...(control?[['parent',control]]:[])]){
        const evades=id=>!!(result.diagnostic.evadingMask&(1<<w.o.creeps.indexOf(w.actor(id))));
        assert(evades('guardH2'),label+' must exercise a foreign healer evader');
        assert(result.moves.get('guardH2'),label+' must retain an actual foreign escape step');
        assert.equal(result.diagnostic.rendezvous,undefined,label+' idle rendezvous must yield');
        assert.equal(result.state.rendezvous,undefined,label+' must not create an idle pin');
        assert.equal(result.diagnostic.regroup,undefined,label+' idle regroup must yield');
        for(const id of ['bow1','bow2'])assert(!evades(id),label+' support check must include healthy ranged dependent '+id);
        assert.deepEqual(independentSupport(w.o,result.moves,result.diagnostic.evadingMask),[],
            label+' must retain every non-evading armed/injured ally under independent arrivals');
    }
    if(control){assert.deepEqual([...p.moves],[...control.moves],'inactive recruitment must preserve the complete parent movement map');
        t.diagnostic('Explicit c549 parent and candidate both exercise preemption and complete support.');}
});
