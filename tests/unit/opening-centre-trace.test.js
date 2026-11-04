// Generated-only: real runtime policies, fixed Arena response tables, no replay
// readers. A trace describes preparation; commands and later effects are separate.
import test from 'node:test';
import assert from 'node:assert/strict';
import {adoptionFlow,moveCalls,serialize} from '../fixtures/opening-adoption-flow-world.js';
import {centreWorld} from '../fixtures/opening-centre-support-world.js';
import {planCentreSupport} from '../../src/strategy/opening-centre-support.js';
import {localRetreatStep} from '../../src/tactics/movement.js';
import {openingCentreTraceExperiment} from '../../src/config.js';
import {logMapOnce} from '../../src/debug/game-state.js';
import {parseDecodedConsoleJson} from '../../tools/replay-logs.js';

const ids=['guardH2','blade','guardR0','guardR1'];
const key=p=>`${p.x},${p.y}`;
const point=p=>({x:p.x,y:p.y});
const flow=(t,extra={})=>adoptionFlow(t,{opening:true,adoption:false,probe:false,...extra});
function leash(w,open=false){
    Object.assign(w.centre,{x:49,y:49});
    const positions=[[77,83],[74,80],[75,80],[76,80]];
    ids.forEach((id,i)=>Object.assign(w.actor(id),{x:positions[i][0],y:positions[i][1]}));
    const blocked=new Set(open?['77,82','78,82']:['76,82','77,82','78,82']);
    w.spacing.terrainAt=p=>blocked.has(key(p))?1:0;
}
const row=(w,id)=>w.d.centreTrace.actors.find(r=>w.game.creeps[r[0]].id===id);
function shape(w){
    const trace=w.d.centreTrace;
    assert.equal(trace.version,1);assert.equal(trace.status,'centre-supported');assert.equal(trace.owned,true);
    assert.equal(trace.actors.length,8);
    assert.equal(new Set(trace.actors.map(r=>r[0])).size,8);
    for(const [slot,status,proposed,admitted,gates]of trace.actors){
        assert(Number.isInteger(slot)&&slot>=0&&slot<28);
        assert(status>=0&&status<=5);
        assert(proposed>=0&&proposed<=8);assert(admitted>=0&&admitted<=8);
        assert.match(gates,/^[0-9]{8}$/);
        const id=w.game.creeps[slot].id,detail=w.centrePlan.details.find(d=>d.actorId===id);
        assert(detail);
        if(admitted){
            const n=admitted-1,dx=n<4?n%3-1:(n+1)%3-1,dy=Math.floor((n<4?n:n+1)/3)-1;
            assert.deepEqual(detail.admitted,{x:w.actor(id).x+dx,y:w.actor(id).y+dy});
        }else assert.equal(detail.admitted,null);
    }
    assert(JSON.stringify(trace).length<=320);
    assert.equal(w.centrePlan.work.searches,0);
    assert(w.centrePlan.work.neighbours<=64);
}

test('centre trace defaults off; opening-off ignores it without changing ordinary actions',async t=>{
    assert.equal(openingCentreTraceExperiment,false);
    const rows=[];
    for(const trace of [false,true]){
        const w=await flow(t,{opening:false,trace});w.step(1);
        assert.equal(w.d,undefined);assert.equal(w.centreEvaluations,0);assert.equal(w.requests.length,0);
        rows.push(serialize(w.calls));
    }
    assert.equal(rows[0],rows[1]);
});

test('real-loop trace changes only its optional snapshot field, including refresh, partial observation and release',async t=>{
    const traces=[];
    for(const trace of [false,true]){
        const w=await flow(t,{trace,mode:'no-conflict'}),frames=[];
        // Make the shared map logger see a genuine tick rewind for both runs.
        // The generated marker is cleared from w.logs by the first w.step.
        logMapOnce(2000,()=>({}));
        let reads=0;const terrain=w.spacing.terrainAt;w.spacing.terrainAt=p=>{reads++;return terrain(p);};
        for(let tick=1;tick<=10;tick++){
            w.step(tick);
            const {centreTrace,...d}=w.d;
            if(trace&&d.phase==='active')shape(w);
            else assert.equal(centreTrace,undefined);
            const {trace:privateTrace,...policy}=w.centrePlan;
            assert.equal(privateTrace!==undefined,trace);
            frames.push(serialize({d,calls:w.calls,policy,state:w.livePlan.state,reads,
                requests:w.requests.map(({origin,goal,range,maxOps,result})=>({origin,goal,range,maxOps,result}))}));
            if(tick<6)w.observe(moveCalls(w).filter(c=>tick!==2||c.id!=='bow1'));
        }
        assert.equal(w.d.phase,'finished');assert.equal(w.d.reason,'no-displacement');
        assert(!w.logs.some(r=>r.type==='action-decision'&&/^(opening-centre|capture-route)-/.test(r.reason)));
        traces.push(frames);
    }
    assert.deepEqual(traces[0],traces[1]);
});

test('trace distinguishes terrain rejection from all-outcome support, then records the opened healer exit',async t=>{
    const blocked=await flow(t,{trace:true,configure:w=>leash(w)});blocked.step(1);shape(blocked);
    assert.equal(row(blocked,'guardH2')[4],'22277777');
    for(const id of ids.filter(id=>id!=='guardH2')){
        assert.equal(row(blocked,id)[1],0);
        assert.equal(row(blocked,id)[4].slice(0,3),'888');
    }
    assert(!moveCalls(blocked).some(c=>ids.includes(c.id)));
    const open=await flow(t,{trace:true,configure:w=>leash(w,true)});open.step(1);shape(open);
    assert.deepEqual(row(open,'guardH2').slice(1),[5,1,1,'92277777']);
    const commanded=moveCalls(open).filter(c=>ids.includes(c.id));
    assert.deepEqual(commanded.map(c=>c.id),['guardH2']);
    open.observe(commanded);open.step(2);shape(open);
    assert.equal(moveCalls(open).filter(c=>ids.includes(c.id)).length,4);
});

test('existing local scan records first gate only, in unchanged short-circuit order',()=>{
    const c={id:'a',my:true,x:10,y:10,hits:100,fatigue:0,body:[{type:'move',hits:100}],
        getRangeTo:p=>Math.max(Math.abs(p.x-10),Math.abs(p.y-10))};
    const occupant={id:'b',exists:true,hits:100,x:9,y:9};
    const enemy=(x,y,type)=>({id:'enemy',x,y,body:[{type,hits:100}]});
    const cases=[
        {terrain:1,reserved:true,occupant:true,enemies:[enemy(8,8,'attack')],gate:2},
        {reserved:true,occupant:true,enemies:[enemy(8,8,'attack')],gate:3},
        {occupant:true,enemies:[enemy(8,8,'attack')],gate:4},
        {enemies:[enemy(8,8,'attack')],gate:5},
        {enemies:[enemy(6,8,'ranged_attack')],gate:6},
        {gate:9},
    ];
    for(const scenario of cases){
        const runs=[];
        for(const enabled of [false,true]){
            const terrain=[],accepted=[],gates=new Map();
            const p=localRetreatStep(c,scenario.enemies??[],{
                creeps:scenario.occupant?[c,occupant]:[c],
                terrainAt:p=>{terrain.push(point(p));return key(p)==='9,9'?(scenario.terrain??0):0;},
                reserved:new Set(scenario.reserved?['9,9']:[]),
            },p=>{accepted.push(point(p));return false;},enabled?(p,g)=>gates.set(key(p),g):null);
            assert.equal(p,null);assert.equal(terrain.length,8);
            if(enabled){assert.equal(gates.size,8);assert.equal(gates.get('9,9'),scenario.gate);}
            runs.push({terrain,accepted});
        }
        assert.deepEqual(runs[0],runs[1]);
    }
});

test('out-of-bounds and unscanned are distinct; a successful local scan does not invent later gates',()=>{
    const c={id:'edge',my:true,x:0,y:0,hits:100,fatigue:0,body:[{type:'move',hits:100}]};
    const reads=[],seen=[];const spacing={creeps:[c],terrainAt:p=>{reads.push(point(p));return 0;}};
    const found=localRetreatStep(c,[],spacing,()=>true,(p,g)=>seen.push([point(p),g]));
    assert.deepEqual(found,{x:1,y:0});assert.equal(reads.length,1);
    assert.deepEqual(seen.map(r=>r[1]),[1,1,1,1,9]);
    c.fatigue=1;seen.length=0;
    assert.equal(localRetreatStep(c,[],spacing,()=>true,(p,g)=>seen.push([point(p),g])),null);
    assert.deepEqual(seen,[]);
});

test('core priority handoff records an empty trace rather than fabricated neighbour rejections',()=>{
    const w=centreWorld(),mission=w.plan();
    const result=planCentreSupport({observation:w,membership:w.membership,mission,
        spacing:w.spacing,trace:true,escort:{healerId:'guardH2',allyId:'blade'}});
    assert.equal(result.reason,'priority-handoff');
    assert.deepEqual(result.trace,{version:1,status:'priority-handoff',actors:[]});
    assert.equal(result.work.neighbours,0);
});

test('a fatigued retained actor has unobserved gates, not eight terrain failures',()=>{
    const w=centreWorld(),mission=w.plan();w.actor('guardH2').fatigue=1;
    const result=planCentreSupport({observation:w,membership:w.membership,mission,spacing:w.spacing,trace:true});
    assert.equal(result.reason,'centre-supported');
    const actor=result.trace.actors.find(r=>w.spacing.creeps[r[0]].id==='guardH2');
    assert.deepEqual(actor.slice(1),[0,0,0,'00000000']);
    assert(result.work.neighbours<=56);
});

test('trace composes with supported probe, adoption and both joint modes without IDs or oversized snapshots',async t=>{
    for(const extra of [{},{probe:true},{probe:true,adoption:true},{joint:true},{joint:true,hold:true}]){
        const w=await flow(t,{trace:true,rename:true,...extra});
        for(const tick of [1,2]){w.step(tick);shape(w);assert(JSON.stringify(w.d).length<2700);}
        assert(!JSON.stringify(w.d.centreTrace).includes('renamed-'));
    }
});

test('late adoption cancellation discards trace actor rows with both movement groups',async t=>{
    const w=await flow(t,{trace:true,probe:true,adoption:true});w.step(1);
    w.afterSearch=({extra})=>{if(extra)w.flags.find(f=>f.id==='east').my=false;};
    w.step(2);
    assert.equal(w.d.phase,'finished');assert.equal(w.d.routeAdoption[0],7);
    assert.deepEqual(w.d.centreTrace,{version:1,status:'centre-supported',owned:false,actors:[]});
    assert(!w.logs.some(r=>r.type==='action-decision'&&/^(opening-centre|capture-route)-/.test(r.reason)));
});

test('unknown trace configuration rejects before route work; absolute timeout emits no stale trace',async t=>{
    for(const trace of [null,1,'true']){
        const w=await flow(t,{trace});w.step(1);
        assert.equal(w.d.reason,'incompatible-configuration');assert.equal(w.requests.length,0);
        assert.equal(w.centreEvaluations,0);assert.equal(w.d.centreTrace,undefined);
    }
    const w=await flow(t,{trace:true});w.step(1);shape(w);w.step(61);
    assert.equal(w.d.reason,'timeout');assert.equal(w.d.centreTrace,undefined);
    assert.equal(w.requests.length,16);
});

test('widest snapshot plus trace keeps the existing 900-character probe reservation below2700',async t=>{
    const w=await flow(t);w.step(1);
    const wide=-0.0000010000000000000002;
    const d={...w.d,reason:'x'.repeat(64),startedAt:2000,unchanged:2000,memberSlots:[27,27,27,27],
        queries:24,reportedOps:24000,cacheHits:4,utility:wide,territorialSwing:wide,ownCapacityLoss:wide,enemyCapacityRelief:wide,
        jointProposal:[14,null],
        rejectedQuery:{ordinal:24,origin:{x:99,y:99},goal:{x:99,y:99},pathType:'undefined',pathIsArray:false,
            pathLength:4294967295,incompleteType:'undefined',incomplete:false,ops:Number.MAX_SAFE_INTEGER},
        excludedCandidates:{geometry:7,routeLimit:7,first:{flagSlot:6,reason:'geometric-route-limit',lowerBound:99,
            queryOrdinal:24,pathLength:4294967295}},
        travel:{examined:16,bestSize:4,tied:16,actors:Array.from({length:4},(_,slot)=>({slot,
            proposed:{x:99,y:99},admitted:{x:99,y:99},holdReason:'subset-hold'}))},
        centreTrace:{version:1,status:'unsupported-membership',owned:false,
            actors:Array.from({length:8},()=>[27,5,8,8,'99999999'])}};
    const size=JSON.stringify(d).length;
    assert(size+900<2700,'trace must fit without displacing probe/adoption eligibility');
    t.diagnostic(JSON.stringify({widestSnapshot:size,includingProbeReservation:size+900}));
});

test('generated console extraction preserves the complete trace and its original snapshot bytes',async t=>{
    const w=await flow(t,{trace:true,configure:w=>leash(w)});w.step(1);
    const raw=JSON.stringify(w.game);
    // Caller-declared synthetic identity only; no cache, file or network access.
    const parsed=parseDecodedConsoleJson(Buffer.from(JSON.stringify({1:raw})),{
        key:'1/0/https://arena.screeps.com/api/game/ffffffffffffffffffffffff/log/1'});
    assert.equal(parsed.kind,'log');assert.equal(parsed.keyBinding,'caller-declared');
    assert.deepEqual(parsed.gameState,[raw]);
    assert.deepEqual(JSON.parse(parsed.gameState[0]).secondaryObjective.centreTrace,w.d.centreTrace);
});
