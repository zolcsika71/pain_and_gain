// Invented record trajectories. No runtime/source registration or capture I/O.
import test from 'node:test';
import assert from 'node:assert/strict';
import {auditOpeningCohortLiveness,cohortLivenessBuild as buildId} from '../../tools/opening-cohort-liveness.js';
const start=[[20,20],[21,20],[21,21],[21,19],[20,21]],away=[[19,20],[20,19],[20,22],[20,18],[19,22]],
    cycle=[[20,19],[22,20],[22,21],[22,19],[20,22]];
function fixture({mode='transfer',arrivals=[0,1,2,3,4],last=49,handoff=false}={}){
    const result=[];
    for(let tick=1;tick<=last;tick++){
        const coordinates=mode==='cycle'&&tick%2===0?cycle:mode==='transfer'&&tick>1?away:start;
        const cs=start.map((p,i)=>({id:`u${i}`,my:true,x:coordinates[i][0],y:coordinates[i][1],hits:1000,hitsMax:1000,fatigue:0,
            activeBodyParts:{move:5,...(i?{attack:5}:{heal:5})}}));
        if(mode==='transfer'&&tick>1)for(let i=0;i<5;i++)if(!arrivals.includes(i))Object.assign(cs[i],{x:start[i][0],y:start[i][1]});
        const rest=[[24,20],[24,21],[25,18],[25,19],[25,20],[25,21],[25,22],[10,30],[10,31]];
        rest.forEach(([x,y],i)=>cs.push({id:`u${i+5}`,my:true,x,y,hits:1000,hitsMax:1000,fatigue:0,activeBodyParts:{move:5,...(i<2?{heal:5}:i<7?{ranged_attack:5}:{})}}));
        for(let i=0;i<14;i++)cs.push({id:`e${i}`,my:false,x:80+i%4,y:70+Math.floor(i/4),hits:1000,hitsMax:1000,fatigue:0,activeBodyParts:{move:5,attack:5}});
        const clear=cs.slice(0,5).every(c=>cs.slice(5,12).every(r=>Math.max(Math.abs(c.x-r.x),Math.abs(c.y-r.y))>3));
        const state={type:'game-state',phase:'before-actions',tick,buildId,creeps:cs,flags:Array.from({length:7},(_,i)=>({id:`f${i}`,x:50+i,y:50})),
            flagRaid:{ownedMask:16383,openingCohort:{phase:tick===49?'finished':clear?'ready':'peel',reason:tick===49?'cohort-opening-expired':clear?'cohort-awaiting-source-admission':'no-step',
                status:tick===49?'finished':clear?'holding':'unchanged',members:[0,1,2,3,4],retained:[5,6,7,8,9,10,11],deadline:49,
                work:{cells:0,terrainReads:0,threatChecks:0,nodes:0,edges:0,routeNeighbours:0,neighbours:0,supportPairs:0,selectionChecks:0,supportChecks:0,cohortCandidateChecks:0}}}};
        const records=cs.slice(0,12).map(c=>({type:'action-decision',tick,buildId,channel:'movement',actorId:c.id,decisionId:`${tick}:${c.id}`,outcome:'hold',reason:'flag-raid-route-hold',actions:[]}));
        if(tick<49&&(mode==='cycle'||mode==='transfer'&&tick===1))for(let i=0;i<5;i++){
            if(!arrivals.includes(i))continue;
            const [x,y]=mode==='cycle'?(tick%2===1?cycle:start)[i]:away[i],d=records[i];
            Object.assign(d,{outcome:'selected',reason:'flag-raid-route-step',actions:[{method:'move',target:{x,y},actionId:`${d.decisionId}#0`}]});
            records.push({type:'action-attempt',tick,buildId,channel:'movement',actorId:d.actorId,decisionId:d.decisionId,...d.actions[0],returnCode:0});
            state.flagRaid.openingCohort.status='planned';
        }
        if(handoff&&tick>=3){delete state.flagRaid.openingCohort;state.flagRaid.assault={phase:'active',deadline:51,members:[0,4,3,2,1]};}
        result.push({state,records});
    }
    return result;
}
const run=frames=>auditOpeningCohortLiveness({buildId,frames});
test('complete transfer uses five correlated arrivals and observed clearance, with no native credit',()=>{
    const r=run(fixture());assert.equal(r.passed,true,JSON.stringify(r));assert.equal(r.outcome,'transferred');
    assert.equal(Object.keys(r.earlyArrivals).length,5);assert.equal(r.closedAt,2);assert.equal(r.nativeAcceptance,false);assert.equal(r.exerciseTickIds.length,48);
});
test('genuine same-five handoff can reorder melee',()=>{
    const r=run(fixture({last:3,handoff:true}));assert.equal(r.passed,true);assert.equal(r.handoffAt,3);
});
test('unknown and inactive builds cannot acquire the cohort exception',()=>{
    for(const build of ['a'.repeat(64),'857cea4278844154af3c7764865780be71e665afa23eb11db12462efafbe239f']){
        const r=auditOpeningCohortLiveness({buildId:build,frames:fixture()});assert.equal(r.applicable,false);assert.equal(r.outcome,'legacy-rule-required');assert.deepEqual(r.exerciseTickIds,[]);
    }
});
test('missing one early arrival cannot be replaced by other actors or marker ticks',()=>{
    const r=run(fixture({arrivals:[0,1,2,3]}));assert.equal(r.passed,false);assert.equal(r.outcome,'early-arrivals-missing');assert.deepEqual(r.exerciseTickIds,[]);
});
test('all five early arrivals followed by a cycle without closure do not pass',()=>{
    const r=run(fixture({mode:'cycle'}));assert.equal(r.outcome,'clearance-not-observed',JSON.stringify(r));assert.equal(Object.keys(r.earlyArrivals).length,5);assert.equal(r.passed,false);
});
test('safe frozen holds and truncated records cannot qualify progress',()=>{
    assert.equal(run(fixture({mode:'hold'})).outcome,'no-birth-departure');
    assert.equal(run(fixture({last:1})).outcome,'incomplete');
});
test('already-closed birth is distinct and earns zero peel exercise',()=>{
    const rows=[fixture({last:2})[1]];rows[0].state.tick=1;for(const r of rows[0].records)r.tick=1;
    const r=run(rows);assert.equal(r.outcome,'already-closed',JSON.stringify(r));assert.equal(r.passed,false);assert.deepEqual(r.exerciseTickIds,[]);
});
test('refusal requires independent cause proof and grants no public exception',()=>{
    const f=fixture({last:1})[0];Object.assign(f.state.flagRaid.openingCohort,{phase:'finished',status:'finished',reason:'cohort-partition-unavailable',members:[],retained:[]});
    f.state.flagRaid.openingCohort.work={...f.state.flagRaid.openingCohort.work,selectionChecks:7};
    const r=run([f]);assert.equal(r.outcome,'inactive-or-refused');assert.equal(r.requiresIndependentRefusalProof,true);assert.equal(r.passed,false);
});
for(const [name,mutate]of[
    ['failed call',rows=>rows[0].records.find(r=>r.type==='action-attempt').returnCode=-11],
    ['forged action ID',rows=>rows[0].records.find(r=>r.type==='action-attempt').actionId='foreign'],
    ['missing observation',rows=>rows.splice(1,1)],
    ['retained teleport',rows=>rows[1].state.creeps[5].x++],
    ['roster substitution',rows=>rows[1].state.flagRaid.openingCohort.members[4]=5],
    ['clock renewal',rows=>rows[1].state.flagRaid.openingCohort.deadline=50],
])test(`invalid public records never earn exception: ${name}`,()=>{
    const rows=fixture();mutate(rows);const r=run(rows);assert.equal(r.passed,false);assert.deepEqual(r.exerciseTickIds,[]);
});
test('later ordinary separation cannot complete an aborted opening',()=>{
    const rows=fixture({mode:'cycle',last:12});
    Object.assign(rows[9].state.flagRaid.openingCohort,{phase:'finished',status:'finished',reason:'cohort-pressure'});
    for(const f of rows.slice(10)){delete f.state.flagRaid.openingCohort;for(let i=0;i<5;i++)Object.assign(f.state.creeps[i],{x:away[i][0],y:away[i][1]});}
    const r=run(rows);assert.equal(r.closedAt,null);assert.equal(r.outcome,'aborted',JSON.stringify(r));assert.equal(r.passed,false);
});
test('early injury retirement requires source proof before departure/arrival tests',()=>{
    const rows=fixture({mode:'hold',last:2});
    Object.assign(rows[1].state.flagRaid.openingCohort,{phase:'finished',status:'finished',reason:'cohort-health-or-flag'});rows[1].state.creeps[0].hits--;
    const r=run(rows);assert.equal(r.outcome,'aborted');assert.equal(r.requiresIndependentRefusalProof,true);assert.equal(r.passed,false);
});
test('stall retirement is a liveness miss, not a safe-abort exception',()=>{
    const rows=fixture({mode:'hold',last:2});Object.assign(rows[1].state.flagRaid.openingCohort,{phase:'finished',status:'finished',reason:'cohort-stalled'});
    const r=run(rows);assert.equal(r.outcome,'stalled');assert.equal(r.requiresIndependentRefusalProof,undefined);assert.equal(r.passed,false);
});
test('post-retirement gaps add no progress and do not erase completed transfer',()=>{
    const rows=fixture({last:3,handoff:true}),tail=structuredClone(rows[2]);tail.state.tick=100;
    for(const r of tail.records)r.tick=100;delete tail.state.flagRaid.assault;rows.push(tail);
    const r=run(rows);assert.equal(r.passed,true);assert.equal(r.closedAt,2);assert.equal(r.handoffAt,3);assert.deepEqual(r.exerciseTickIds,[1,2]);
});
