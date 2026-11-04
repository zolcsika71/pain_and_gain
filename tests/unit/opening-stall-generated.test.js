// Generated analogues, not replay reconstruction. No retained payloads enter
// this file. The existing transport calls the actual runTick/opening/centre
// policies and supplies fixed API responses and subsequent observations only.
import test from 'node:test';
import assert from 'node:assert/strict';
import {adoptionFlow,moveCalls} from '../fixtures/opening-adoption-flow-world.js';
import {secondaryStepSupport} from '../../src/strategy/supported-contest.js';

const retained=['guardH2','blade','guardR0','guardR1'];
const departing=['medic','bow1','bow2','guardR2'];
const point=p=>({x:p.x,y:p.y});
const range=(a,b)=>Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y));
const cell=p=>`${p.x},${p.y}`;
const movesFor=(w,ids)=>moveCalls(w).filter(c=>ids.includes(c.id));
const owned=r=>r.type==='action-decision'&&/^(opening-centre|capture-route)-/.test(r.reason);
const armed=c=>c.body.some(p=>p.hits>0&&['attack','ranged_attack'].includes(p.type));
const heals=c=>c.body.some(p=>p.hits>0&&p.type==='heal');

function step(w,tick){
    const before=w.spacing.creeps.map(point),evaluations=w.centreEvaluations;
    const d=w.step(tick);
    assert.deepEqual(w.spacing.creeps.map(point),before,'scheduled commands do not supply displacement');
    for(const c of w.myCreeps)
        assert(w.calls.filter(a=>a.id===c.id&&['move','moveTo'].includes(a.method)).length<=1);
    if(d.phase!=='active'){
        assert.equal(w.centreEvaluations,evaluations);
        assert(!w.logs.some(owned),'release removes both opening ownership groups');
        return d;
    }
    assert.equal(w.centreEvaluations,evaluations+1);
    assert.equal(w.centrePlan.reason,'centre-supported');
    assert.equal(w.centrePlan.work.actors,8);
    assert(w.centrePlan.work.neighbours<=64);
    assert.equal(w.centrePlan.work.searches,0);
    assert.equal(w.centrePlan.work.subsets.length,2);
    assert(w.centrePlan.work.subsets.every(s=>s.examined<=16));
    assert(d.travel.examined<=16);
    assert.equal(d.startedAt,1);
    assert.equal(d.jointProposal,undefined);
    assert.equal(d.routeProbe,undefined);
    assert.equal(w.comparisonEvaluations,0);
    assert.equal(d.queries,tick===1?16:tick%5===1?4:0);
    for(const r of w.requests){
        assert.equal(r.diagnostic,false);
        assert.equal(r.maxOps,1000);
        assert.equal(r.range,0);
        assert(r.result.path.length<=40);
    }
    const moves=new Map([...w.centrePlan.moves,...d.travel.actors.map(a=>
        [w.spacing.creeps[d.memberSlots[a.slot]].id,a.admitted])]);
    assert.equal(moves.size,12);
    for(const [id,p]of moves){
        const decisions=w.logs.filter(r=>owned(r)&&r.actorId===id);
        assert.equal(decisions.length,1);
        const commands=w.calls.filter(c=>c.id===id&&['move','moveTo'].includes(c.method));
        assert.equal(commands.length,p?1:0);
        assert.equal(decisions[0].reason,p?(w.centrePlan.moves.has(id)?'opening-centre-step':'capture-route-step'):
            w.centrePlan.moves.has(id)?'opening-centre-hold':'capture-route-hold');
        if(p){
            assert.equal(commands[0].method,'move');
            assert.deepEqual(point(commands[0]),p);
            assert.equal(range(w.actor(id),p),1);
            assert.equal(w.spacing.terrainAt(p),0);
            assert(!w.spacing.creeps.some(c=>c.hits>0&&cell(c)===cell(p)));
        }
    }
    assert.equal(new Set(moveCalls(w).map(cell)).size,moveCalls(w).length,
        'departing reservations and retained proposals have distinct destinations');
    for(const squad of w.membership.squads){
        const steps=new Map(squad.memberIds.map(id=>[id,moves.get(id)]));
        assert(secondaryStepSupport(w.myCreeps,squad.memberIds,steps));
        for(let mask=0;mask<16;mask++){
            const group=squad.memberIds.map((id,i)=>({...w.actor(id),...(mask&(1<<i)?steps.get(id):null)}));
            const hs=group.filter(heals),ws=group.filter(armed);
            assert(ws.every(c=>hs.some(h=>range(c,h)<=3)));
            assert(hs.every(h=>ws.filter(c=>range(c,h)<=3).length>=2));
        }
    }
    return d;
}

async function world(t,{layout='summary',openExit=false,mode='improve'}={}){
    return adoptionFlow(t,{opening:true,joint:false,hold:false,probe:false,adoption:false,mode,
        configure(w){
            Object.assign(w.flags.find(f=>f.id===w.centreId),{x:49,y:49});
            // Summary B geometry is a control; the leash layout is invented.
            const positions=layout==='summary'?[[77,83],[75,83],[76,83],[75,84]]:
                [[77,83],[74,80],[75,80],[76,80]];
            retained.forEach((id,i)=>Object.assign(w.actor(id),{x:positions[i][0],y:positions[i][1]}));
            const walls=new Set(layout==='summary'?[]:['76,82','77,82','78,82']);
            if(openExit)walls.delete('76,82');
            w.spacing.terrainAt=p=>walls.has(cell(p))?1:0;
        }});
}

test('summary positions with declared plain terrain do not force the retained squad to hold',async t=>{
    const w=await world(t);const d=step(w,1);
    assert.equal(d.phase,'active');
    assert.deepEqual(Object.fromEntries(movesFor(w,retained).map(c=>[c.id,point(c)])),{
        blade:{x:74,y:82},guardR0:{x:75,y:82},guardR1:{x:74,y:83},guardH2:{x:76,y:82}});
});

test('a generated support leash and blocked healer exits hold the group; one opened exit permits staged progress',async t=>{
    const blocked=await world(t,{layout:'leash'});step(blocked,1);
    assert.equal(movesFor(blocked,retained).length,0);
    assert(blocked.centrePlan.details.filter(d=>retained.includes(d.actorId)).every(d=>
        d.reason==='no-safe-progress'&&d.proposed===null&&d.admitted===null));
    const holds=new Map(retained.map(id=>[id,null]));
    assert(secondaryStepSupport(blocked.myCreeps,retained,holds));
    // Every strict-progress weapon neighbour is plain and unoccupied, but
    // incompatible with its healer staying. A simultaneous move is insufficient.
    const centre=blocked.flags.find(f=>f.id===blocked.centreId);
    for(const id of retained.filter(id=>id!=='guardH2')){
        const c=blocked.actor(id);let candidates=0;
        for(let y=c.y-1;y<=c.y+1;y++)for(let x=c.x-1;x<=c.x+1;x++){
            const p={x,y};if(range(p,centre)>=range(c,centre))continue;
            candidates++;
            assert.equal(blocked.spacing.terrainAt(p),0);
            assert(!blocked.spacing.creeps.some(a=>cell(a)===cell(p)));
            assert.equal(secondaryStepSupport(blocked.myCreeps,retained,new Map(holds).set(id,p)),false);
        }
        assert.equal(candidates,3);
    }
    const open=await world(t,{layout:'leash',openExit:true});step(open,1);
    assert.deepEqual(movesFor(open,retained).map(c=>c.id),['guardH2']);
    assert.deepEqual(point(movesFor(open,retained)[0]),{x:76,y:82});
    assert.deepEqual(open.requests.map(r=>r.result),blocked.requests.map(r=>r.result));
    const before=point(open.actor('guardH2'));
    open.observe(movesFor(open,retained));step(open,2);
    assert.notDeepEqual(point(open.actor('guardH2')),before,'only a supplied observation establishes progress');
    assert.equal(movesFor(open,retained).length,4);
    assert.equal(open.d.cacheHits,4);
    assert.equal(open.d.unchanged,1,'centre progress does not replenish departing progress');
});

test('sixteen active generated frames preserve 64 owned retained holds while departing observations advance and refresh',async t=>{
    const w=await world(t,{layout:'leash',mode:'no-conflict'});
    const before=retained.map(id=>point(w.actor(id)));let holds=0;
    for(let tick=1;tick<=16;tick++){
        const d=step(w,tick);
        assert.equal(d.phase,'active');assert.equal(d.unchanged,0);
        assert.equal(movesFor(w,retained).length,0);
        holds+=w.logs.filter(r=>owned(r)&&retained.includes(r.actorId)&&r.reason==='opening-centre-hold').length;
        assert.equal(movesFor(w,departing).length,4);
        assert.deepEqual(retained.map(id=>point(w.actor(id))),before);
        if(tick<16)w.observe(movesFor(w,departing));
    }
    assert.equal(holds,64);
    assert.equal(w.requests.length,28,'16 acquisition plus three four-member age-five refreshes');
});

test('actual departing preflight retains convergence holds; a single supplied route change admits four',async t=>{
    const converging=await world(t);step(converging,1);
    assert.equal(movesFor(converging,departing).length,2);
    assert.deepEqual(movesFor(converging,departing).map(c=>c.id),['medic','guardR2']);
    assert.equal(converging.d.travel.examined,16);
    assert.equal(converging.d.travel.bestSize,3);
    assert.equal(converging.d.travel.tied,2);
    assert.equal(converging.d.travel.actors.filter(a=>a.holdReason==='converging').length,2);
    const distinct=await world(t,{mode:'no-conflict'});step(distinct,1);
    assert.equal(movesFor(distinct,departing).length,4);
    assert.equal(distinct.d.travel.examined,0,'unchanged conflict-free fast path');
    assert.equal(distinct.requests.length,converging.requests.length);
    const requests=w=>w.requests.map(({origin,goal,range,maxOps,result})=>({origin,goal,range,maxOps,result}));
    const a=requests(converging),b=requests(distinct);
    const changed=a.filter((r,i)=>JSON.stringify(r)!==JSON.stringify(b[i]));
    assert.equal(changed.length,1,'only the declared bow1/east report differs');
    assert.deepEqual(changed[0].origin,point(converging.actor('bow1')));
    assert.equal(changed[0].goal.id,'east');
    step(distinct,2);
    assert.equal(distinct.d.queries,0);assert.equal(distinct.d.cacheHits,4);
    assert.equal(movesFor(distinct,departing).length,4);
});

test('repeated generated non-displacement releases both groups at the original stall limit',async t=>{
    const w=await world(t,{layout:'leash'});
    for(let tick=1;tick<=6;tick++){
        // Explicit unchanged observations, including actors whose move returned0.
        const d=step(w,tick);
        assert.equal(d.phase,tick<5?'active':'finished');
        if(tick<5)assert.equal(d.unchanged,tick-1);
        else assert.equal(d.queries,0);
    }
    assert.equal(w.d.reason,'no-displacement');
    assert.equal(w.centreEvaluations,4);
    assert.equal(w.requests.length,16);
});

test('the original absolute deadline releases both groups without refresh or reacquisition',async t=>{
    const w=await world(t,{layout:'leash'});step(w,1);
    const d=step(w,61);
    assert.equal(d.phase,'finished');assert.equal(d.reason,'timeout');
    assert.equal(d.startedAt,1);assert.equal(d.queries,0);
    step(w,62);
    assert.equal(w.centreEvaluations,1);
    assert.equal(w.requests.length,16);
});
