// Invented public records. Does not register a runtime build or read captures.
import test from 'node:test';
import assert from 'node:assert/strict';
import {auditOpeningCohortRecords} from '../../tools/opening-cohort-audit.js';
const buildId='b'.repeat(64);
function frame(tick=1){
    const positions=[[20,20],[20,21],[21,20],[21,21],[19,21],[23,20],[23,21],
        [24,18],[24,19],[24,20],[24,21],[24,22],[10,30],[10,31]];
    const creeps=positions.map(([x,y],i)=>({id:`u${i}`,my:true,x,y,hits:1000,hitsMax:1000,fatigue:0,
        activeBodyParts:{move:5,...(i===0||i===5||i===6?{heal:5}:i<5?{attack:5}:i<12?{ranged_attack:5}:{})}}));
    for(let i=0;i<14;i++)creeps.push({id:`e${i}`,my:false,x:80+i%4,y:70+Math.floor(i/4),hits:1000,hitsMax:1000,fatigue:0,activeBodyParts:{move:5,attack:5}});
    const state={type:'game-state',phase:'before-actions',tick,buildId,creeps,
        flags:Array.from({length:7},(_,i)=>({id:`f${i}`,x:50+i,y:50})),
        flagRaid:{ownedMask:16383,openingCohort:{phase:'peel',reason:'no-step',status:'unchanged',members:[0,1,2,3,4],retained:[5,6,7,8,9,10,11],deadline:49,
            work:{cells:0,terrainReads:0,threatChecks:0,nodes:0,edges:0,routeNeighbours:0,neighbours:0,supportPairs:0,selectionChecks:0,supportChecks:0,cohortCandidateChecks:0}}}};
    const records=creeps.slice(0,12).map(c=>({type:'action-decision',buildId,tick,channel:'movement',actorId:c.id,
        decisionId:`${tick}:${c.id}`,outcome:'hold',reason:'flag-raid-route-hold',actions:[]}));
    return {state,records};
}
const marker=f=>f.state.flagRaid.openingCohort;
const run=frames=>auditOpeningCohortRecords({buildId,frames});
function move(f,i,x,y,code=0){
    const d=f.records.find(r=>r.type==='action-decision'&&r.actorId===`u${i}`);
    Object.assign(d,{outcome:'selected',reason:'flag-raid-route-step',actions:[{method:'move',actionId:`${d.decisionId}#0`,target:{x,y}}]});
    marker(f).status='planned';
    f.records.push({type:'action-attempt',buildId,tick:f.state.tick,channel:'movement',actorId:d.actorId,decisionId:d.decisionId,...d.actions[0],returnCode:code});
}
test('valid partial record checks never grant native/source acceptance',()=>{
    const r=run([frame(),frame(2)]);assert.equal(r.checksPassed,true);assert.equal(r.nativeAcceptance,false);assert.deepEqual(r.tickIds,[1,2]);assert.match(r.limitations,/no exact source/);
});
for(const[name,mutate,code]of[
    ['build',f=>f.state.buildId='a'.repeat(64),'cohort-record-identity'],
    ['record tick',f=>f.records[0].tick++,'cohort-record-identity'],
    ['extra marker field',f=>marker(f).accepted=true,'cohort-marker-shape'],
    ['deadline',f=>marker(f).deadline++,'cohort-marker-shape'],
    ['work',f=>marker(f).work.cohortCandidateChecks=33,'cohort-work'],
    ['duplicate slot',f=>marker(f).retained[0]=0,'cohort-slots'],
    ['role',f=>f.state.creeps[1].activeBodyParts.heal=1,'cohort-roles'],
    ['injured scout',f=>f.state.creeps[12].hits--,'cohort-health-or-flag'],
    ['fatigue',f=>f.state.creeps[0].fatigue=1,'cohort-health-or-flag'],
    ['flag occupancy',f=>Object.assign(f.state.flags[0],{x:20,y:20}),'cohort-health-or-flag'],
    ['ownership',f=>f.state.flagRaid.ownedMask=0,'cohort-ownership'],
    ['negative ownership',f=>f.state.flagRaid.ownedMask=-1,'cohort-ownership'],
    ['premature ready',f=>Object.assign(marker(f),{phase:'ready',status:'holding'}),'cohort-clearance-phase'],
    ['missing decision',f=>f.records.pop(),'cohort-movement-ownership'],
    ['duplicate decision',f=>f.records.push({...f.records[0]}),'cohort-movement-ownership'],
    ['bad hold',f=>f.records[0].reason='unowned','cohort-owned-hold'],
    ['retained departure',f=>move(f,7,25,18),'cohort-owned-step'],
    ['occupied target',f=>move(f,1,21,21),'cohort-occupied-step'],
    ['missing call',f=>{move(f,1,20,22);f.records.pop();},'cohort-move-attempt'],
    ['call correlation',f=>{move(f,1,20,22);f.records.at(-1).actionId='other';},'cohort-move-attempt'],
    ['current support',f=>f.state.creeps[1].y=24,'cohort-independent-support'],
    ['pressure',f=>Object.assign(f.state.creeps[14],{x:26,y:20}),'cohort-pressure'],
])test(`rejects ${name}`,()=>{
    const f=frame();mutate(f);const r=run([f]);assert.equal(r.checksPassed,false);assert(r.issues.some(e=>e.code===code),JSON.stringify(r.issues));
});
test('scheduled and failed independent moves can both remain unobserved',()=>{
    for(const code of[0,-11]){const f=frame();move(f,1,20,22,code);assert.equal(run([f,frame(2)]).checksPassed,true);}
});
test('three attempted batches without observed displacement retire before fourth active marker',()=>{
    const frames=[frame(),frame(2),frame(3),frame(4)];for(const f of frames)move(f,1,20,22);
    assert(run(frames).issues.some(e=>e.tick===4&&e.code==='cohort-stall-retirement'));
    assert.equal(run([frame(),frame(2),frame(3),frame(4)]).checksPassed,true);
});
test('identity, expiry, gaps and missing handoff fail closed',()=>{
    const changed=frame(2);[marker(changed).members[1],marker(changed).members[2]]=[2,1];
    assert(run([frame(),changed]).issues.some(e=>e.code==='cohort-roster-changed'));
    assert(run([frame(),frame(3)]).issues.some(e=>e.code==='cohort-unobserved-history'));
    const late=Array.from({length:49},(_,i)=>frame(i+1));assert(run(late).issues.some(e=>e.tick===49&&e.code==='cohort-rearmed-or-late'));
    const missing=frame(2);delete missing.state.flagRaid.openingCohort;
    assert(run([frame(),missing]).unknown.some(e=>e.code==='cohort-priority-retirement-unqualified'));
});
test('finished markers cannot rearm; no marker supplies no exercise',()=>{
    const end=frame(2);Object.assign(marker(end),{phase:'finished',status:'finished',reason:'cohort-stalled'});
    assert(run([frame(),end,frame(3)]).issues.some(e=>e.code==='cohort-rearmed-or-late'));
    const absent=frame();delete absent.state.flagRaid.openingCohort;const r=run([absent]);assert.equal(r.checksPassed,true);assert.deepEqual(r.tickIds,[]);
});
test('actual arrivals permit the same healer/four melee handoff in assault source order',()=>{
    const a=frame(),b=frame(2),starts=[[20,20],[21,20],[21,21],[21,19],[20,21]],
        targets=[[19,20],[20,19],[20,22],[20,18],[19,22]];
    for(const f of[a,b]){
        for(let i=5;i<12;i++)f.state.creeps[i].x++;
        for(let i=0;i<5;i++)Object.assign(f.state.creeps[i],{x:starts[i][0],y:starts[i][1]});
    }
    for(let i=0;i<5;i++){move(a,i,...targets[i]);Object.assign(b.state.creeps[i],{x:targets[i][0],y:targets[i][1]});}
    delete b.state.flagRaid.openingCohort;
    b.state.flagRaid.assault={phase:'active',deadline:50,members:[0,4,3,2,1]};
    assert.equal(run([a,b]).checksPassed,true);
    b.state.creeps[1].x--;assert(run([a,b]).issues.some(e=>e.code==='cohort-observed-move-binding'));
});

test('a bounded refusal can retire with accumulated work and a missing member',()=>{
    const end=frame(2);Object.assign(marker(end),{phase:'finished',status:'finished',reason:'cohort-roster-unavailable'});
    marker(end).work.selectionChecks=7;end.state.creeps[4].id='other';marker(end).members[4]=-1;
    assert.equal(run([frame(),end]).checksPassed,true);
});

test('terminal refusal cannot conceal displacement of a surviving retained actor',()=>{
    const end=frame(2);Object.assign(marker(end),{phase:'finished',status:'finished',reason:'cohort-pressure'});
    end.state.creeps[5].x++;assert(run([frame(),end]).issues.some(e=>e.code==='cohort-observed-move-binding'));
});
