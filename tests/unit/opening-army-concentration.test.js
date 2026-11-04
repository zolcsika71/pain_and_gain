// Generated API tables and observations only; actual runtime policies execute.
import test from 'node:test';
import assert from 'node:assert/strict';
import {adoptionFlow,moveCalls,serialize,tacticalCalls} from '../fixtures/opening-adoption-flow-world.js';
import {concentrateOpeningArmy} from '../../src/strategy/opening-army-concentration.js';
import {secondaryStepSupport} from '../../src/strategy/supported-contest.js';
import {openingArmyConcentrationExperiment,openingCentreRotationExperiment,oneHealerEscortExperiment} from '../../src/config.js';

const range=(a,b)=>Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y));
const point=p=>({x:p.x,y:p.y});
const cell=p=>`${p.x},${p.y}`;
const departing=['medic','bow1','bow2','guardR2'];
const owned=r=>r.type==='action-decision'&&/^(opening-centre|opening-concentration|capture-route)-/.test(r.reason);
const army=w=>w.membership.squads.flatMap(s=>s.memberIds).map(id=>w.actor(id));
const span=cs=>Math.max(...cs.flatMap(a=>cs.map(b=>range(a,b))));
const flow=(t,extra={})=>adoptionFlow(t,{opening:true,probe:false,adoption:false,concentrate:true,mode:'no-conflict',...extra});
const maskIds=(w,mask)=>w.spacing.creeps.filter((c,i)=>mask&(1<<i)).map(c=>c.id).sort();

function safety(w,{exhaustive=false}={}){
    const p=w.concentrationPlan;
    assert.equal(p.reason,'concentrated');
    assert.deepEqual(p.work,{pairs:66,outcomes:p.work.outcomes,scoutCells:p.work.scoutCells,
        scoutPreflights:p.work.scoutPreflights,searches:0});
    assert(p.work.outcomes<=198);assert(p.work.scoutCells<=24);assert(p.work.scoutPreflights<=2);
    assert.equal(w.concentrationEvaluations,w.centreEvaluations);
    assert(w.centrePlan.work.neighbours<=64);assert(w.centrePlan.work.subsets.every(s=>s.examined<=16));
    assert(w.d.travel.examined<=16);assert.equal(w.d.startedAt,1);
    assert.deepEqual(maskIds(w,w.d.concentration[2]),[...p.held].sort());
    assert.deepEqual(maskIds(w,w.d.concentration[3]),[...p.scoutIds].sort());
    const destinations=[];
    for(const [id,step]of p.moves){
        const decisions=w.logs.filter(r=>owned(r)&&r.actorId===id);
        assert.equal(decisions.length,1);
        const calls=w.calls.filter(c=>c.id===id&&['move','moveTo'].includes(c.method));
        assert.equal(calls.length,step?1:0);
        if(step){
            assert.equal(calls[0].method,'move');assert.deepEqual(point(calls[0]),step);
            assert.equal(range(w.actor(id),step),1);assert.equal(w.spacing.terrainAt(step),0);
            assert(!w.spacing.creeps.some(c=>c.hits>0&&cell(c)===cell(step)));destinations.push(cell(step));
        }
        if(p.held.has(id)||p.scoutIds.has(id))assert.equal(decisions[0].reason,'opening-concentration-hold');
    }
    assert.equal(new Set(destinations).size,destinations.length);
    for(const s of w.membership.squads){
        assert(secondaryStepSupport(w.myCreeps,s.memberIds,p.moves));
        for(let bits=0;bits<16;bits++){
            const group=s.memberIds.map((id,i)=>({...w.actor(id),...(bits&(1<<i)?p.moves.get(id):null)}));
            const has=(c,t)=>c.body.some(p=>p.type===t&&p.hits>0);
            const hs=group.filter(c=>has(c,'heal')),ws=group.filter(c=>has(c,'attack')||has(c,'ranged_attack'));
            assert(ws.every(c=>hs.some(h=>range(c,h)<=3)));
            assert(hs.every(h=>ws.filter(c=>range(c,h)<=3).length>=2));
        }
    }
    const group=army(w);
    if(exhaustive)for(let bits=0;bits<4096;bits++){
        assert(span(group.map((c,i)=>({...c,...(bits&(1<<i)?p.moves.get(c.id):null)})))<=p.limit);
    }
    for(const a of w.d.travel.actors){
        const id=w.spacing.creeps[w.d.memberSlots[a.slot]].id;
        assert.deepEqual(a.admitted,p.moves.get(id));
    }
    for(const row of w.d.centreTrace?.actors??[]){
        const id=w.spacing.creeps[row[0]].id;
        if(p.held.has(id)){assert.equal(row[1],4);assert.equal(row[3],0);}
    }
}

test('configured guard holds the leading squad while the rear catches up, then admits route progress',async t=>{
    const baseline=await flow(t,{concentrate:false});baseline.step(1);
    const initial=span(army(baseline));
    baseline.observe(moveCalls(baseline).filter(c=>departing.includes(c.id)));
    assert(span(army(baseline))>initial,'baseline permits a growing separation under partial movement');
    const w=await flow(t,{concentrate:process.env.PAIN_GAIN_CONCENTRATION_BASELINE!=='1',trace:true});w.step(1);
    assert.equal(moveCalls(w).filter(c=>departing.includes(c.id)).length,0);
    safety(w,{exhaustive:true});assert.equal(w.concentrationPlan.held.size,4);
    const before=span(army(w));w.observe();assert(span(army(w))<=before);
    w.step(2);safety(w);assert.equal(w.d.concentration[0],initial);
    assert.equal(w.d.unchanged,1,'only observed departing progress affects the timer');
    w.observe();assert(span(army(w))<before);w.step(3);safety(w,{exhaustive:true});
    assert.equal(moveCalls(w).filter(c=>departing.includes(c.id)).length,4);
    w.observe();w.step(4);safety(w);assert.equal(w.d.unchanged,0);
});

test('multi-tick progress preserves the pinned envelope, cache age and one-pass bounds',async t=>{
    const w=await flow(t,{trace:true});
    for(let tick=1;tick<=8;tick++){
        w.step(tick);assert.equal(w.d.phase,'active');safety(w);
        assert.equal(w.d.concentration[0],15);
        assert.equal(w.d.queries,tick===1?16:tick===6?4:0);
        if(tick<8)w.observe();
    }
    assert(w.actor('medic').x>25);assert(span(army(w))<=15);
    assert(w.requests.every(r=>r.maxOps===1000&&r.range===0&&r.result.path.length<=40));
});

test('blocked retained squad bounds the leader and releases at the unchanged stall limit',async t=>{
    const w=await flow(t,{configure(w){
        const blocked=new Set(['11,11','10,11','9,11','12,10','12,9','12,11','12,12']);
        w.spacing.terrainAt=p=>blocked.has(cell(p))?1:0;
    }});
    for(let tick=1;tick<=4;tick++){
        w.step(tick);assert.equal(w.d.phase,'active');safety(w);
        w.observe(moveCalls(w).filter(c=>['guardH2','blade','guardR0','guardR1'].includes(c.id)));
    }
    w.step(5);assert.equal(w.d.reason,'no-displacement');assert(!w.logs.some(owned));
    assert.equal(w.concentrationEvaluations,4);w.step(6);assert.equal(w.concentrationEvaluations,4);
});

test('converging departure reports remain authoritative and cannot gain invented routes',async t=>{
    const w=await flow(t,{mode:'improve'});w.step(1);safety(w);
    assert.equal(w.d.travel.examined,16);assert.equal(w.d.travel.tied,2);
    assert.equal(w.d.travel.actors.filter(a=>a.holdReason==='converging').length,2);
    const before=serialize(w.livePlan.state);w.step(2);assert.equal(w.d.cacheHits,4);
    assert.equal(w.d.unchanged,1);assert.equal(w.d.queries,0);assert(before.includes('routeControl'));
});

test('an adjacent ordinary scout holds while distant scouts stay ordinary; original cells stay reserved',async t=>{
    const baseline=await flow(t);baseline.step(1);
    const target=[...baseline.concentrationPlan.moves.values()].find(Boolean);
    const near=[];
    for(let y=target.y-1;y<=target.y+1;y++)for(let x=target.x-1;x<=target.x+1;x++){
        const p={x,y};if(!baseline.spacing.creeps.some(c=>cell(c)===cell(p))&&cell(p)!==cell(target))near.push(p);
    }
    assert(near.length);
    const w=await flow(t,{configure(w){Object.assign(w.actor('scout1'),near[0]);}});w.step(1);safety(w);
    assert(w.concentrationPlan.scoutIds.has('scout1'));
    assert(!w.calls.some(c=>c.id==='scout1'&&['move','moveTo'].includes(c.method)));
    assert(w.calls.some(c=>c.id==='scout2'&&c.method==='moveTo'));
    assert(![...w.concentrationPlan.moves.values()].some(p=>p&&cell(p)===cell(w.actor('scout1'))));
    const input=w.concentrationInput;
    for(const owner of [{escort:{allyId:'scout1',healerId:'guardH1'}},{pair:{moves:new Map([['scout1',null]])}}]){
        const p=concentrateOpeningArmy({...input,...owner});assert.equal(p.reason,'scout-priority');assert.equal(p.moves,null);
    }
    assert(near.length>=2);
    const both=await flow(t,{configure(w){
        Object.assign(w.actor('scout1'),near[0]);Object.assign(w.actor('scout2'),near[1]);
    }});both.step(1);safety(both);
    assert.equal(both.concentrationPlan.scoutIds.size,2);assert.equal(both.concentrationPlan.work.scoutPreflights,2);
    both.flags.find(f=>f.id==='east').my=true;both.step(2);assert(!both.logs.some(owned));
});

test('disabled and opening-off preserve actions; default switches and escort remain unchanged',async t=>{
    assert.equal(openingArmyConcentrationExperiment,false);assert.equal(openingCentreRotationExperiment,false);
    assert.equal(oneHealerEscortExperiment,true);
    const frames=[];
    for(const concentrate of [false,true,null]){
        const w=await flow(t,{opening:false,concentrate});w.step(1);
        assert.equal(w.concentrationEvaluations,0);assert.equal(w.requests.length,0);
        assert.equal(w.d,undefined);frames.push(serialize(w.calls));
    }
    assert.equal(new Set(frames).size,1);
    const w=await flow(t,{concentrate:false});w.step(1);
    assert.equal(w.concentrationEvaluations,0);assert.equal(w.d.concentration,undefined);
    assert.equal(moveCalls(w).filter(c=>departing.includes(c.id)).length,4);
});

for(const extra of [{concentrate:null},{concentrate:'true'},{concentrate:1},{concentrate:{}},
    {rotate:true},{coordinate:true},{probe:true},{adoption:true}]){
    test(`unsupported concentration configuration rejects before routing: ${JSON.stringify(extra)}`,async t=>{
        const w=await flow(t,extra);w.step(1);assert.equal(w.d.reason,'incompatible-configuration');
        assert.equal(w.requests.length,0);assert.equal(w.centreEvaluations,0);assert.equal(w.concentrationEvaluations,0);
    });
}

test('joint modes retain actual cache reports and limits; tactical choices do not change',async t=>{
    for(const hold of [false,true]){
        const rows=[];
        for(const concentrate of [false,true]){
            const w=await flow(t,{joint:true,hold,concentrate,mode:'improve'});w.step(1);
            if(concentrate)safety(w);
            rows.push(serialize({state:w.livePlan.state,calls:tacticalCalls(w),requests:w.requests,joint:w.d.jointProposal}));
        }
        assert.equal(rows[0],rows[1]);
    }
});

test('partial and rejected commands do not replenish time; release, duplicate and new-match rewind are original',async t=>{
    const w=await flow(t);w.step(1);w.observe(moveCalls(w).slice(0,1));
    for(const id of departing)w.returns.set(id,-11);
    for(let tick=2;tick<=4;tick++){w.step(tick);assert.equal(w.d.phase,'active');safety(w);assert.equal(w.d.unchanged,tick-1);}
    w.step(5);assert.equal(w.d.reason,'no-displacement');assert(!w.logs.some(owned));
    w.step(1);assert.equal(w.d.phase,'active');assert.equal(w.d.concentration[0],span(army(w)));
    w.step(1);assert.equal(w.d.reason,'duplicate-observation');assert(!w.logs.some(owned));
});

for(const release of ['capture','timeout','priority','missing','support']){
    test(`${release} discards all concentration ownership before the movement pass`,async t=>{
        const w=await flow(t,{trace:true});w.step(1);const n=w.concentrationEvaluations;
        if(release==='capture')w.flags.find(f=>f.id==='east').my=true;
        if(release==='priority')Object.assign(w.enemies[0],{x:w.actor('guardH1').x+1,y:w.actor('guardH1').y+2});
        if(release==='missing')w.actor('guardH1').hits=0;
        if(release==='support')w.actor('guardH1').x=2;
        w.step(release==='timeout'?61:2);
        assert.equal(w.d.phase,'finished');assert.equal(w.d.concentration,undefined);assert(!w.logs.some(owned));
        assert.equal(w.concentrationEvaluations,n);
    });
}

test('bounded pair proof rejects mutual-only expansion symmetrically and is order independent',async t=>{
    const w=await flow(t);w.step(1);
    const input=w.concentrationInput,group=army(w);
    // Isolate pair arithmetic, not a new support/occupancy admission fixture.
    group.forEach((c,i)=>Object.assign(c,{x:10+i%3,y:10+Math.floor(i/3)}));
    Object.assign(w.actor('scout1'),{x:0,y:0});Object.assign(w.actor('scout2'),{x:0,y:1});
    const moves=new Map(group.map(c=>[c.id,{x:c.x+1,y:c.y}]));
    moves.set(group[0].id,{x:9,y:10});
    const p=concentrateOpeningArmy({...input,moves,limit:3});
    assert.equal(p.work.outcomes,198);assert.equal(p.work.pairs,66);
    const max=concentrateOpeningArmy({...input,moves,limit:4});
    assert.deepEqual(max.work,{pairs:66,outcomes:198,scoutCells:24,scoutPreflights:0,searches:0});
    assert(p.held.has(group[0].id));assert(p.held.has(group[2].id));
    const reversed={...w.membership,squads:w.membership.squads.slice().reverse().map(s=>({...s,memberIds:s.memberIds.slice().reverse()}))};
    const q=concentrateOpeningArmy({...input,moves:new Map([...moves].reverse()),membership:reversed,limit:3});
    assert.deepEqual([...q.held].sort(),[...p.held].sort());
    for(const limit of [null,2,100,NaN]){
        const r=concentrateOpeningArmy({...input,observation:{...input.observation,tick:2},moves,limit});
        assert.equal(r.reason,'invalid-envelope');assert.equal(r.moves,null);
    }
});

test('filter leaves prepared maps, membership and controller/cache state unchanged',async t=>{
    const w=await flow(t);w.step(1);
    const input=w.concentrationInput,before=serialize({input,state:w.livePlan.state,centre:w.centrePlan});
    concentrateOpeningArmy(input);
    assert.equal(serialize({input,state:w.livePlan.state,centre:w.centrePlan}),before);
    const d={...w.d,reason:'x'.repeat(80),travel:{...w.d.travel,actors:w.d.travel.actors.map(a=>({...a,
        proposed:{x:99,y:99},admitted:{x:99,y:99},holdReason:'subset-hold'}))},
        centreTrace:{version:1,status:'unsupported-membership',owned:true,
            actors:Array.from({length:8},(_,i)=>[27-i,5,8,8,'88888888'])},concentration:[99,99,268435455,268435455]};
    assert(JSON.stringify(d).length<2700);
});

test('retained moves also obey the envelope; trace admission and roster masks follow the final map',async t=>{
    const w=await flow(t,{trace:true,configure(w){Object.assign(w.centre,{x:0,y:0});}});
    w.step(1);assert.equal(w.d.phase,'active');safety(w,{exhaustive:true});
    assert([...w.concentrationPlan.held].some(id=>!departing.includes(id)));
    assert(w.d.centreTrace.actors.some(row=>row[1]===4&&row[3]===0));
});

test('unexpected observed expansion cancels the complete map and clears trace ownership in the actual loop',async t=>{
    const w=await flow(t,{trace:true});w.step(1);
    w.actor('guardH1').x--;
    w.step(2);assert.equal(w.d.phase,'finished');assert.equal(w.d.reason,'concentration-invalid-envelope');
    assert.equal(w.concentrationPlan.moves,null);assert.equal(w.d.concentration,undefined);
    assert.equal(w.d.centreTrace.owned,false);assert.deepEqual(w.d.centreTrace.actors,[]);
    assert(!w.logs.some(owned));assert.equal(w.concentrationEvaluations,2);
    w.step(3);assert.equal(w.concentrationEvaluations,2);
});

test('renaming actors leaves geometry, masks and decisions unchanged',async t=>{
    const rows=[];
    for(const rename of [false,true]){
        const w=await flow(t,{rename,trace:true});w.step(1);safety(w);
        rows.push({mask:w.d.concentration,steps:moveCalls(w).map(point),trace:w.d.centreTrace});
    }
    assert.deepEqual(rows[0],rows[1]);
});
