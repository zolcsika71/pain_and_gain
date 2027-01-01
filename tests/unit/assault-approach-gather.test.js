// Invented translated geometry and supplied outcomes, not native combat replay.
import test from 'node:test';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {world} from '../fixtures/concentrated-assault-world.js';
const {planConcentratedAssault,validAssaultState,assaultLimits}=await import(process.env.PAG_ASSAULT_APPROACH_BASELINE
    ?pathToFileURL(process.env.PAG_ASSAULT_APPROACH_BASELINE):new URL('../../src/strategy/concentrated-assault.js',import.meta.url));
const cell=p=>`${p.x},${p.y}`;
const range=(a,b)=>Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y));
function scene(symmetry=0){
    const w=world(symmetry);
    [[53,21],[53,18],[54,23],[54,24],[53,19]].forEach(([x,y],i)=>Object.assign(w.group[i],w.project({x,y})));
    Object.assign(w.goal,w.project({x:90,y:8}));
    ['foe3','foe1','foe2','foe0'].forEach((id,i)=>Object.assign(w.o.enemies.find(c=>c.id===id),w.project({x:89+i%2,y:9+Math.floor(i/2)})));
    const swamp=new Set();
    for(let y=18;y<=22;y++)swamp.add(cell(w.project({x:54,y})));
    for(let y=22;y<=24;y++)swamp.add(cell(w.project({x:55,y})));
    w.read=p=>swamp.has(cell(p))?2:0;w.o.tick=2;return w;
}
// These remain continuation regressions for the same far-target geometry. New
// fresh admission stages before this distance; it does not rewrite an already
// admitted state or its original deadline. Declare an already-active history
// with one supplied legal forward arrival, rather than claiming fresh admission
// here. The first observed all-hold still triggers gathering on the next frame.
function admitted(w){
    return {phase:'active',started:1,lastTick:1,ids:w.group.map(c=>c.id),flagId:w.goal.id,
        binding:JSON.stringify(w.o.flags.slice().sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0)
            .map(f=>[f.id,f.x,f.y,f.effectType,f.scorePerTick])),
        healParts:w.group[0].body.filter(p=>p.type==='heal'&&p.hits>0).length,
        frame:w.group.map((c,i)=>({id:c.id,...(i===4?w.project({x:52,y:20}):{x:c.x,y:c.y}),
            next:i===4?{x:c.x,y:c.y}:null}))};
}
function plan(w,previous=admitted(w)){
    const before=JSON.stringify(w.o),p=planConcentratedAssault(w.o,previous,{read:w.read});
    assert.equal(JSON.stringify(w.o),before);
    for(const[k,limit]of Object.entries(assaultLimits))if(k in p.work)assert(p.work[k]<=limit,k);
    if(p.state.phase!=='finished')assert(validAssaultState(p.state,w.o.tick,w.o.myCreeps.map(c=>c.id),w.o.flags));
    const destinations=[...p.moves.values()].filter(Boolean).map(cell);assert.equal(new Set(destinations).size,destinations.length);
    for(const[id,q]of p.moves)if(q){assert.equal(w.read(q),0);assert.equal(range(w.o.myCreeps.find(c=>c.id===id),q),1);assert(!w.o.creeps.some(c=>cell(c)===cell(q)));}
    if(p.state.phase==='active')for(let mask=0;mask<32;mask++){
        const outcomes=w.group.map((c,i)=>mask&(1<<i)?p.moves.get(c.id)??c:c);
        for(const c of outcomes.slice(1))assert(range(c,outcomes[0])<=3,'all independent current/proposed outcomes preserve support');
    }
    return p;
}
function arrive(w,p,mask=31){
    w.group.forEach((c,i)=>{const q=p.moves.get(c.id);if(q&&mask&(1<<i))Object.assign(c,q);});w.o.tick++;
}
for(let symmetry=0;symmetry<8;symmetry++)test(`quiet stalled approach gathers rear melee and advances the healer orientation=${symmetry}`,()=>{
    const w=scene(symmetry),origin=cell(w.group[0]);let p=plan(w);
    assert([...p.moves.values()].every(q=>q===null));arrive(w,p);p=plan(w,p.state);
    assert.equal(p.phase,'approach-gather');assert.equal(p.moves.get(w.group[0].id),null);
    assert(p.moves.get(w.group[3].id),'rear member takes a support-preserving step despite worse target distance');
    assert(range(p.moves.get(w.group[3].id),w.goal)>range(w.group[3],w.goal));
    arrive(w,p);p=plan(w,p.state);assert(p.moves.get(w.group[0].id));
    for(const c of w.group.slice(1))assert.equal(p.moves.get(c.id),null,'compact weapons wait for observed healer advancement');
    assert.equal(p.state.gather.done,true);arrive(w,p);assert.notEqual(cell(w.group[0]),origin);
    assert.equal(p.state.started,1);
});
for(let mask=0;mask<32;mask++)test(`partial gather outcome keeps support and original clock mask=${mask}`,()=>{
    const w=scene();let p=plan(w);arrive(w,p);p=plan(w,p.state);assert.equal(p.phase,'approach-gather');
    arrive(w,p,mask);p=plan(w,p.state);assert.equal(p.state.phase,'active');assert.equal(p.state.started,1);
    if(p.phase==='approach-gather')assert.equal(p.moves.get(w.group[0].id),null);
});
test('failed gather arrivals retry observed geometry and expire on the original deadline',()=>{
    const w=scene();let p=plan(w),gatherMoves=null;
    for(let tick=3;tick<=49;tick++){
        w.o.tick=tick;p=plan(w,p.state);
        if(tick===49){assert.equal(p.state.phase,'finished');assert.equal(p.state.reason,'deadline');break;}
        assert.equal(p.phase,'approach-gather');assert.equal(p.state.started,1);
        gatherMoves??=[...p.moves];assert.deepEqual([...p.moves],gatherMoves);
    }
});
test('failed healer handoff arrivals retain compact weapon holds until actual displacement',()=>{
    const w=scene();let p=plan(w);arrive(w,p);p=plan(w,p.state);arrive(w,p);p=plan(w,p.state);
    const first=p.moves.get(w.group[0].id);assert(first);
    for(let i=0;i<5;i++){
        arrive(w,p,0);p=plan(w,p.state);assert.equal(p.state.started,1);
        assert.deepEqual(p.moves.get(w.group[0].id),first);
        for(const c of w.group.slice(1))assert.equal(p.moves.get(c.id),null);
    }
    arrive(w,p);p=plan(w,p.state);assert.equal(cell(w.group[0]),cell(first));
    assert([...p.moves].some(([id,q])=>id!==w.group[0].id&&q),'ordinary weapon approach resumes after observed healer displacement');
});
test('one completed gather per stationary healer position prevents repeated re-gathering',()=>{
    const w=scene();let p=plan(w);const starts=new Map();let priorPending=false,priorAnchor=null,healerMoves=0;
    for(let tick=3;tick<=49;tick++){
        arrive(w,p);p=plan(w,p.state);if(p.state.phase==='finished')break;
        const pending=p.phase==='approach-gather',anchor=p.state.gather&&cell(p.state.gather);
        if(pending&&(!priorPending||anchor!==priorAnchor))starts.set(anchor,(starts.get(anchor)??0)+1);
        priorPending=pending;priorAnchor=anchor;
        if(p.moves.get(w.group[0].id))healerMoves++;
    }
    assert(starts.size>0);assert([...starts.values()].every(n=>n===1));assert(healerMoves>=2);
});
test('blocked inner field emits no speculative step and stays within the 49-cell budget',()=>{
    const w=scene();let p=plan(w);w.read=()=>1;arrive(w,p);p=plan(w,p.state);
    assert.equal(p.phase,'approach-gather');assert.equal(p.work.cells,49);assert.equal(p.work.nodes,0);
    assert([...p.moves.values()].every(q=>q===null));
});
for(const change of ['injury','pressure','outside-dependent'])test(`fresh ${change} does not admit quiet gathering`,()=>{
    const w=scene();let p=plan(w);arrive(w,p);
    if(change==='injury')w.group[3].hits--;
    if(change==='pressure')Object.assign(w.o.enemies.find(c=>c.id==='foe3'),{x:59,y:21});
    if(change==='outside-dependent'){
        const c=w.o.myCreeps.find(c=>!w.group.includes(c));Object.assign(c,{x:52,y:22});c.hits--;
    }
    p=plan(w,p.state);assert.notEqual(p.phase,'approach-gather');
});
test('fatigued edge member holds while other eligible edge member can gather',()=>{
    const w=scene();let p=plan(w);arrive(w,p);w.group[3].fatigue=1;p=plan(w,p.state);
    assert.equal(p.phase,'approach-gather');assert.equal(p.moves.get(w.group[3].id),null);assert(p.moves.get(w.group[1].id));
});
test('invalid gather latch cannot bypass private state binding',()=>{
    const w=scene();let p=plan(w);arrive(w,p);p=plan(w,p.state);
    for(const gather of [null,{x:-1,y:21,done:false},{x:53,y:21,done:0},{x:53,y:22,done:false},{x:53,y:21,done:false,extra:true}]){
        const s={...p.state,gather};assert(!validAssaultState(s,w.o.tick,w.o.myCreeps.map(c=>c.id),w.o.flags));
        const next={...w.o,tick:w.o.tick+1};assert.equal(planConcentratedAssault(next,s,{read:w.read}).state.reason,'state-binding');
    }
});
