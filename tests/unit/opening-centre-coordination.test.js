// Generated-only real-loop coverage. The existing Arena transport calls the
// production policies; only observations, fixed route responses and config vary.
import test from 'node:test';
import assert from 'node:assert/strict';
import {adoptionFlow,moveCalls,serialize} from '../fixtures/opening-adoption-flow-world.js';
import {secondaryStepSupport} from '../../src/strategy/supported-contest.js';
import {openingCentreCoordinationExperiment} from '../../src/config.js';
import {planCentreSupport} from '../../src/strategy/opening-centre-support.js';
import {logMapOnce} from '../../src/debug/game-state.js';
import {centreWorld} from '../fixtures/opening-centre-support-world.js';

const roles=['guardH2','blade','guardR0','guardR1'];
const point=p=>({x:p.x,y:p.y});
const cell=p=>`${p.x},${p.y}`;
const range=(a,b)=>Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y));
async function world(t,{coordinate=true,trace=false,mirror=false,rename=false,reverse=false,
    layout='corridor',occupied=false,configure=null,...extra}={}){
    const p=(x,y)=>({x:mirror?99-(x+10):x+10,y});
    const enabled=coordinate===true&&process.env.PAIN_GAIN_CENTRE_FORCE_BASELINE==='1'?false:coordinate;
    const w=await adoptionFlow(t,{opening:true,probe:false,adoption:false,joint:false,hold:false,
        mode:layout==='support-trap'?'improve':'no-conflict',...extra,coordinate:enabled,trace,rename,
        configure(w){
            Object.assign(w.centre,{x:mirror?50:49,y:49});
            const positions=layout==='four-rounds'?[[21,15],[20,15],[22,15],[23,15]]:
                layout==='support-trap'?[[23,17],[22,15],[23,15],[21,15]]:
                [[22,17],[22,14],[23,14],[21,14]];
            positions.forEach(([x,y],i)=>Object.assign(w.actor(roles[i]),p(x,y)));
            const walls=layout==='four-rounds'?[[23,16],[24,16]]:
                layout==='support-trap'?[[23,16],[24,16],[22,18],[23,18]]:
                [[23,15],[24,15],[23,16],[23,17]];
            if(layout==='ambiguous')walls.shift();
            if(layout==='singleton-conflict')walls.push([20,15],[21,15]);
            const blocked=new Set(walls.map(([x,y])=>cell(p(x,y))));
            w.spacing.terrainAt=q=>blocked.has(cell(q))?1:0;
            if(occupied)Object.assign(w.actor('scout1'),p(20,15));
            configure?.(w,p);
            if(reverse){w.myCreeps.reverse();w.enemies.reverse();w.spacing.creeps.reverse();}
        }});
    w.ids=roles.map(id=>w.actor(id).id);w.point=p;
    return w;
}
const ownMoves=w=>moveCalls(w).filter(c=>w.ids.includes(c.id));
const departing=w=>moveCalls(w).filter(c=>!w.centrePlan.moves.has(c.id));
function profile(w){
    const {trace,...plan}=w.centrePlan,{coordination,...work}=plan.work;
    const {centreTrace,...diagnostic}=w.d;
    return serialize({plan:{...plan,work},diagnostic,calls:w.calls,state:w.livePlan.state,
        requests:w.requests.map(({origin,goal,range,maxOps,result})=>({origin,goal,range,maxOps,result}))});
}
function safe(w){
    const d=w.d;
    assert.equal(d.startedAt,1);
    assert(d.queries<=(w.tick===1?24:4));
    assert(d.travel.examined<=16);
    assert.equal(w.centrePlan.work.actors,8);assert(w.centrePlan.work.neighbours<=64);
    assert.equal(w.centrePlan.work.searches,0);
    assert.equal(w.centrePlan.work.subsets.length,2);
    assert(w.centrePlan.work.subsets.every(s=>s.examined<=16));
    assert.equal(w.centrePlan.work.coordination.length,2);
    for(const c of w.centrePlan.work.coordination){
        assert(c.rounds<=4);assert(c.cellChecks<=128);assert(c.supportProofs<=1);
    }
    const moves=new Map([...w.centrePlan.moves,...d.travel.actors.map(a=>
        [w.game.creeps[d.memberSlots[a.slot]].id,a.admitted])]);
    for(const [id,p]of moves){
        const calls=w.calls.filter(c=>c.id===id&&['move','moveTo'].includes(c.method));
        assert.equal(calls.length,p?1:0);
        if(p){assert.equal(calls[0].method,'move');assert.deepEqual(point(calls[0]),p);
            assert.equal(range(w.actor(id),p),1);assert.equal(w.spacing.terrainAt(p),0);
            assert(!w.spacing.creeps.some(c=>c.hits>0&&cell(c)===cell(p)));}
    }
    assert.equal(new Set(moveCalls(w).map(cell)).size,moveCalls(w).length);
    for(const squad of w.membership.squads){
        const steps=new Map(squad.memberIds.map(id=>[id,moves.get(id)]));
        assert(secondaryStepSupport(w.myCreeps,squad.memberIds,steps));
        for(let mask=0;mask<16;mask++){
            const group=squad.memberIds.map((id,i)=>({...w.actor(id),...(mask&(1<<i)?steps.get(id):null)}));
            const hs=group.filter(c=>c.body.some(p=>p.type==='heal'&&p.hits>0));
            const ws=group.filter(c=>c.body.some(p=>['attack','ranged_attack'].includes(p.type)&&p.hits>0));
            assert(ws.every(c=>hs.some(h=>range(c,h)<=3)));
            assert(hs.every(h=>ws.filter(c=>range(c,h)<=3).length>=2));
        }
    }
}

test('configured production coordinator admits the unique supported three-move batch',async t=>{
    const w=await world(t);w.step(1);
    assert.equal(w.d.phase,'active',JSON.stringify(w.d));
    assert.equal(ownMoves(w).length,3);
    assert.deepEqual(Object.fromEntries(ownMoves(w).map(c=>[c.id,point(c)])),{
        blade:w.point(21,15),guardR0:w.point(22,15),guardR1:w.point(20,15)});
    assert.equal(w.centrePlan.work.coordination.find(s=>s.squadId==='B').status,'selected');
    safe(w);
});

for(const options of [{mirror:true},{rename:true},{reverse:true},{mirror:true,rename:true,reverse:true}])
    test(`unique physical batch is independent of generated names/order and mirrored geometry ${JSON.stringify(options)}`,async t=>{
        const w=await world(t,options);w.step(1);safe(w);
        assert.deepEqual(Object.fromEntries(ownMoves(w).map(c=>[c.id,point(c)])),{
            [w.actor('blade').id]:w.point(21,15),[w.actor('guardR0').id]:w.point(22,15),
            [w.actor('guardR1').id]:w.point(20,15)});
    });

for(const options of [{layout:'ambiguous'},{layout:'singleton-conflict'},{occupied:true},{layout:'support-trap'}])
    test(`uncertified or unsafe assignment keeps the complete original prepared result ${JSON.stringify(options)}`,async t=>{
        const baseline=await world(t,{...options,coordinate:false});baseline.step(1);const saved=profile(baseline);
        const w=await world(t,options);w.step(1);safe(w);
        assert.equal(profile(w),saved);
        assert.equal(w.centrePlan.work.coordination.find(s=>s.squadId==='B').status,
            options.layout==='support-trap'?'support-rejected':'uncertified');
    });

test('new inter-group collision restores both original batches without group/ID priority',async t=>{
    const configure=w=>{
        for(const [id,x,y]of [['guardH1',28,15],['guardM0',27,14],['guardM1',28,14],['guardM2',29,14]])
            Object.assign(w.actor(id),{x,y});
    };
    const baseline=await world(t,{coordinate:false,configure});baseline.step(1);const saved=profile(baseline);
    const w=await world(t,{configure});w.step(1);safe(w);
    assert.equal(w.centrePlan.work.coordination.find(s=>s.squadId==='B').status,'cross-squad-fallback');
    assert.equal(profile(w),saved);
});

test('four certificate rounds and all eight centre actors stay within the original scan/subset ceilings',async t=>{
    const configure=w=>{
        for(const [id,x]of [['guardH1',11],['guardM0',10],['guardM1',12],['guardM2',13]])Object.assign(w.actor(id),{x,y:5});
        const terrain=w.spacing.terrainAt;
        w.spacing.terrainAt=p=>p.y===6&&[13,14].includes(p.x)?1:terrain(p);
    };
    const w=await world(t,{layout:'four-rounds',configure});w.step(1);safe(w);
    assert.equal(w.centrePlan.work.neighbours,64);
    assert(w.centrePlan.work.coordination.every(c=>c.status==='selected'&&c.rounds===4));
    assert.equal([...w.centrePlan.moves.values()].filter(Boolean).length,8);
});

test('ambiguous batches can still spend both original16-subset budgets, never a third selection',async t=>{
    const w=await world(t,{layout:'ambiguous',configure(w){
        for(const [id,x,y]of [['guardH1',12,7],['guardM0',12,4],['guardM1',13,4],['guardM2',11,4]])
            Object.assign(w.actor(id),{x,y});
        const terrain=w.spacing.terrainAt;
        const walls=new Set(['14,5','13,6','13,7']);w.spacing.terrainAt=p=>walls.has(cell(p))?1:terrain(p);
    }});
    w.step(1);safe(w);
    assert.equal(w.centrePlan.work.neighbours,64);
    assert.deepEqual(w.centrePlan.work.subsets.map(s=>s.examined),[16,16]);
    assert(w.centrePlan.work.coordination.every(c=>c.status==='uncertified'));
});

test('an original cross-squad convergence fence bypasses coordination without changing either batch',()=>{
    const w=centreWorld(),positions={guardH1:[10,10],guardM0:[11,9],guardM1:[11,10],guardM2:[10,11],
        guardH2:[13,10],blade:[14,9],guardR0:[14,10],guardR1:[13,11]};
    for(const [id,[x,y]]of Object.entries(positions))Object.assign(w.actor(id),{x,y});
    w.centre.x=12;w.membership=null;w.bind();w.reports();
    const mission=w.plan(),input={observation:w,membership:w.membership,mission,spacing:w.spacing};
    const baseline=planCentreSupport(input),actual=planCentreSupport({...input,coordinate:true});
    assert(baseline.details.some(d=>d.reason==='cross-squad-convergence'));
    const {coordination,...work}=actual.work;assert.deepEqual({...actual,work},baseline);
    assert(coordination.every(c=>c.status==='cross-squad-fallback'&&c.cellChecks===0));
});

test('trace on/off preserves decisions, candidates, terrain reads, routes and progress/cache state',async t=>{
    const frames=[];
    for(const trace of [false,true]){
        const w=await world(t,{trace});logMapOnce(2000,()=>({}));
        const terrain=w.spacing.terrainAt;let reads=0;w.spacing.terrainAt=p=>{reads++;return terrain(p);};
        const series=[];
        for(let tick=1;tick<=7;tick++){
            w.step(tick);safe(w);assert.equal(ownMoves(w).length,3);
            series.push({profile:profile(w),coordination:serialize(w.centrePlan.work.coordination),reads});
            if(tick<7)w.observe(departing(w));
        }
        assert.equal(w.d.startedAt,1);assert.equal(w.requests.length,20);frames.push(series);
    }
    assert.deepEqual(frames[0],frames[1]);
});

test('coordination adds no terrain reads or route calls and leaves current-position tactics unchanged',async t=>{
    const rows=[];
    for(const coordinate of [false,true]){
        const w=await world(t,{coordinate});logMapOnce(2000,()=>({}));
        const terrain=w.spacing.terrainAt;let reads=0;w.spacing.terrainAt=p=>{reads++;return terrain(p);};
        w.step(1);
        rows.push(serialize({reads,neighbours:w.centrePlan.work.neighbours,state:w.livePlan.state,diagnostic:w.d,
            tactics:w.calls.filter(c=>!['move','moveTo'].includes(c.method)),
            requests:w.requests.map(({origin,goal,range,maxOps,result})=>({origin,goal,range,maxOps,result}))}));
    }
    assert.equal(rows[0],rows[1]);
});

test('centre-only observed progress cannot extend the departing stall; return0 is not displacement',async t=>{
    const w=await world(t);
    for(let tick=1;tick<=6;tick++){
        w.step(tick);
        if(tick<5){safe(w);assert.equal(w.d.unchanged,tick-1);w.observe(ownMoves(w));}
        else{
            assert.equal(w.d.phase,'finished');assert.equal(w.d.reason,'no-displacement');assert.equal(w.d.queries,0);
            assert(!w.logs.some(r=>r.type==='action-decision'&&/^(opening-centre|capture-route)-/.test(r.reason)));
        }
    }
    assert.equal(w.centreEvaluations,4);assert.equal(w.requests.length,16);
});

test('capture, timeout and current injury release both groups without another coordination pass',async t=>{
    for(const event of ['captured','timeout','injury']){
        const w=await world(t);w.step(1);safe(w);
        if(event==='captured')w.flags.find(f=>f.id==='east').my=true;
        if(event==='injury')w.actor('blade').hits--;
        w.step(event==='timeout'?61:2);
        assert.equal(w.d.phase,'finished');assert.equal(w.centreEvaluations,1);assert.equal(w.d.queries,0);
        assert(!w.logs.some(r=>r.type==='action-decision'&&/^(opening-centre|capture-route)-/.test(r.reason)));
    }
});

test('default-off retains zero baseline movers; opening-off ignores coordination even for an unknown value',async t=>{
    assert.equal(openingCentreCoordinationExperiment,false);
    const baseline=await world(t,{coordinate:false});baseline.step(1);
    assert.equal(ownMoves(baseline).length,0);assert.equal(baseline.centrePlan.work.coordination,undefined);
    const calls=[];
    for(const coordinate of [false,true,'unknown']){
        const w=await world(t,{opening:false,coordinate});w.step(1);
        assert.equal(w.d,undefined);assert.equal(w.centreEvaluations,0);assert.equal(w.requests.length,0);calls.push(serialize(w.calls));
    }
    assert.equal(calls[0],calls[1]);assert.equal(calls[1],calls[2]);
});

test('unknown coordination settings reject before route work',async t=>{
    for(const coordinate of [null,1,'true']){
        const w=await world(t,{coordinate});w.step(1);
        assert.equal(w.d.reason,'incompatible-configuration');assert.equal(w.requests.length,0);
        assert.equal(w.centreEvaluations,0);
    }
});

test('existing probe/adoption and both joint modes compose before the same centre/movement pass',async t=>{
    for(const options of [{probe:true},{probe:true,adoption:true},{joint:true},{joint:true,hold:true}]){
        const w=await world(t,{...options,trace:true,mode:'improve'});w.step(1);safe(w);w.step(2);safe(w);
        assert.equal(ownMoves(w).length,3);assert(JSON.stringify(w.d).length<2700);
        if(options.probe)assert.equal(w.requests.filter(r=>r.diagnostic).length,2);
        if(options.joint)assert(w.d.jointProposal);
    }
});

test('late adoption cancellation releases the coordinated batch and clears trace rows',async t=>{
    const w=await world(t,{trace:true,probe:true,adoption:true,mode:'improve'});w.step(1);safe(w);
    w.afterSearch=({extra})=>{if(extra)w.flags.find(f=>f.id==='east').my=false;};
    w.step(2);
    assert.equal(w.d.phase,'finished');assert.equal(w.d.routeAdoption[0],7);
    assert.equal(w.d.centreTrace.owned,false);assert.deepEqual(w.d.centreTrace.actors,[]);
    assert(!w.logs.some(r=>r.type==='action-decision'&&/^(opening-centre|capture-route)-/.test(r.reason)));
});

test('duplicate ticks spend the attempt; only the original strict match rewind rearms it',async t=>{
    const w=await world(t);w.step(1);safe(w);w.step(1);
    assert.equal(w.d.phase,'finished');assert.equal(w.centreEvaluations,1);
    w.step(2);assert.equal(w.d.phase,'finished');assert.equal(w.centreEvaluations,1);
    w.step(1);safe(w);assert.equal(ownMoves(w).length,3);assert.equal(w.centreEvaluations,2);
});

test('shared reservations and explicit priority owners retain the original preparation boundaries',async t=>{
    const w=await world(t);w.step(1);
    const mission={...w.livePlan,moves:new Map(w.d.travel.actors.map(a=>
        [w.game.creeps[w.d.memberSlots[a.slot]].id,a.admitted]))};
    for(const extra of [{spacing:{...w.spacing,reserved:new Set([cell(w.point(20,15))])}},
        {escort:{healerId:w.actor('guardH2').id,allyId:w.actor('blade').id}},
        {pair:{moves:new Map([[w.actor('guardH2').id,null]])}}]){
        const input={observation:w,membership:w.membership,mission,spacing:w.spacing,...extra};
        const baseline=planCentreSupport(input),actual=planCentreSupport({...input,coordinate:true});
        const {coordination,...work}=actual.work;
        assert.deepEqual({...actual,work},baseline);
        if(extra.escort||extra.pair)assert.equal(actual.work.neighbours,0);
    }
});

test('duplicate squad labels cannot share cached support proofs',async t=>{
    const w=await world(t,{layout:'support-trap',configure(w){
        w.centre.x=30;
        for(const [id,x]of [['guardH1',11],['guardM0',10],['guardM1',12],['guardM2',13]])Object.assign(w.actor(id),{x,y:5});
        const terrain=w.spacing.terrainAt;w.spacing.terrainAt=p=>p.y===6&&[13,14].includes(p.x)?1:terrain(p);
    }});
    w.step(1);
    const mission={...w.livePlan,moves:new Map(w.d.travel.actors.map(a=>
        [w.game.creeps[w.d.memberSlots[a.slot]].id,a.admitted]))};
    const input={observation:w,membership:w.membership,mission,spacing:w.spacing,coordinate:true};
    const baseline=planCentreSupport(input);
    assert(baseline.details.filter(d=>w.ids.includes(d.actorId)).every(d=>d.reason==='group-support-hold'));
    const membership={...w.membership,squads:w.membership.squads.map(s=>({...s,id:'same-label'}))};
    const actual=planCentreSupport({...input,membership});
    assert.deepEqual(actual.moves,baseline.moves);
    assert.deepEqual(actual.details,baseline.details);
});
