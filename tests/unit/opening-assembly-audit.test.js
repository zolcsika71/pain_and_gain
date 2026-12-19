// Invented public trajectories only. No capture reads or full-source acceptance.
import test from 'node:test';
import assert from 'node:assert/strict';
import {assemblyAuditBuild as buildId,auditOpeningAssemblyRecords,auditOpeningAssemblyLiveness} from '../../tools/opening-assembly-audit.js';
const positions=[[9,11],[15,7],[10,11],[10,12],[9,12],[14,6],[14,11],
    [15,6],[14,7],[15,11],[14,12],[15,12],[12,9],[9,6]];
const path=[[15,7],[14,8],[13,7],[12,8],[11,8],[10,8]];
const gap=(a,b)=>Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y));
const caps={cells:0,terrainReads:0,threatChecks:0,nodes:0,edges:0,routeNeighbours:0,neighbours:0,
    supportPairs:0,selectionChecks:0,supportChecks:4,cohortCandidateChecks:0};
function move(f,i,target,code=0){
    const d=f.records.find(r=>r.type==='action-decision'&&r.actorId===`u${i}`);
    d.outcome='selected';d.reason='flag-raid-route-step';
    d.actions=[{method:'move',actionId:`${d.decisionId}#0`,target:{...target}}];
    f.records.push({type:'action-attempt',buildId,tick:f.state.tick,channel:'movement',actorId:d.actorId,
        decisionId:d.decisionId,...d.actions[0],returnCode:code});
    f.state.flagRaid.openingCohort.status='planned';
}
function fixture({last=51,noArrival=false,trajectory=path,finishAt=noArrival?4:49}={}){
    const frames=[];
    for(let tick=1;tick<=last;tick++){
        const ps=positions.map(p=>[...p]),here=noArrival?path[0]:trajectory[Math.min(tick-1,trajectory.length-1)];ps[1]=here;
        const creeps=ps.map(([x,y],i)=>({id:`u${i}`,my:true,x,y,hits:i<12?1000:500,hitsMax:i<12?1000:500,fatigue:0,
            activeBodyParts:{move:5,...(i===0||i===5||i===6?{heal:5}:i<5?{attack:5}:i<12?{ranged_attack:5}:{})}}));
        for(let i=0;i<14;i++)creeps.push({id:`e${i}`,my:false,x:80+i%4,y:80+Math.floor(i/4),hits:1000,hitsMax:1000,fatigue:0,activeBodyParts:{move:5,attack:5}});
        const state={type:'game-state',buildId,tick,phase:'before-actions',creeps,
            flags:Array.from({length:7},(_,i)=>({id:`f${i}`,x:40+i,y:50})),flagRaid:{ownedMask:16383,evadingMask:0}};
        const records=creeps.slice(0,12).map(c=>({type:'action-decision',buildId,tick,channel:'movement',actorId:c.id,
            decisionId:`${tick}:${c.id}`,outcome:'hold',reason:'flag-raid-route-hold',actions:[]}));
        const f={state,records};frames.push(f);
        if(tick>finishAt)continue;
        const selected=creeps.slice(0,5),rest=creeps.slice(5,12),covered=selected.slice(1).every(c=>gap(c,selected[0])<=3),
            separated=selected.every(c=>rest.every(other=>gap(c,other)>3));
        const phase=tick===finishAt?'finished':!covered?'assemble':separated?'ready':'peel';
        state.flagRaid.openingCohort={phase,reason:phase==='finished'?(noArrival?'cohort-stalled':'cohort-opening-expired'):phase==='ready'?'cohort-awaiting-source-admission':'invented-field',
            status:phase==='finished'?'finished':phase==='ready'?'holding':'unchanged',members:[0,1,2,3,4],retained:[5,6,7,8,9,10,11],deadline:49,
            work:{...caps,supportChecks:phase==='finished'?0:4}};
        if(tick<finishAt){
            const next=noArrival?path[1]:trajectory[Math.min(tick,trajectory.length-1)];
            if(next[0]!==here[0]||next[1]!==here[1])move(f,1,{x:next[0],y:next[1]});
        }
    }
    return frames;
}
const marker=f=>f.state.flagRaid.openingCohort;
const run=frames=>auditOpeningAssemblyRecords({buildId,frames});
test('strict public schema and single-recruit progress never grant native acceptance',()=>{
    const fs=fixture(),a=run(fs),r=auditOpeningAssemblyLiveness({buildId,frames:fs});
    assert.equal(a.checksPassed,true);assert.equal(a.nativeAcceptance,false);assert.equal(r.passed,true);
    assert.equal(r.receiverAt,4);assert.equal(r.closedAt,6);assert.equal(r.remote,'u1');assert.equal(r.earlyArrivals.u1,2);
    assert.deepEqual(r.issuedAtBirth,['u1']);assert.equal(r.exerciseTickIds.length,48);assert.equal(r.nativeAcceptance,false);
});
for(const[name,change,code]of[
    ['build',f=>{f.state.buildId='a'.repeat(64);},'assembly-record-identity'],
    ['record tick',f=>{f.records[0].tick++;},'assembly-record-identity'],
    ['duplicate actor',f=>{f.state.creeps[14].id='u0';},'assembly-creeps'],
    ['fractional part',f=>{f.state.creeps[1].activeBodyParts.attack=.5;},'assembly-creeps'],
    ['extra field',f=>{marker(f).accepted=true;},'assembly-marker-shape'],
    ['deadline',f=>{marker(f).deadline=50;},'assembly-marker-shape'],
    ['work cap',f=>{marker(f).work.cells=1601;},'assembly-work'],
    ['support quota',f=>{marker(f).work.supportChecks=3;},'assembly-support-work'],
    ['duplicate slot',f=>{marker(f).retained[0]=0;},'assembly-slots'],
    ['mixed role',f=>{f.state.creeps[1].activeBodyParts.heal=1;},'assembly-roles'],
    ['injured scout',f=>{f.state.creeps[12].hits--;},'assembly-health-or-flag'],
    ['retained fatigue',f=>{f.state.creeps[5].fatigue=1;},'assembly-health-or-flag'],
    ['flag occupied',f=>{Object.assign(f.state.flags[0],{x:9,y:11});},'assembly-health-or-flag'],
    ['negative ownership',f=>{f.state.flagRaid.ownedMask=-1;},'assembly-ownership'],
    ['missing owner',f=>{f.state.flagRaid.ownedMask=0;},'assembly-ownership'],
    ['other contest',f=>{f.state.flagRaid.contest={members:[0,1,2,3]};},'assembly-ownership'],
    ['donor departure',f=>{move(f,5,{x:13,y:6});},'assembly-owned-hold'],
    ['receiver departure',f=>{move(f,0,{x:8,y:11});},'assembly-owned-hold'],
    ['near-melee departure',f=>{move(f,2,{x:11,y:11});},'assembly-owned-hold'],
    ['retained-ranged departure',f=>{move(f,7,{x:16,y:6});},'assembly-owned-hold'],
    ['false outcome',f=>{f.records.find(r=>r.actorId==='u1'&&r.type==='action-decision').outcome='hold';},'assembly-owned-hold'],
    ['unplanned step',f=>{marker(f).status='unchanged';},'assembly-step'],
    ['occupied target',f=>{f.records.find(r=>r.actorId==='u1').actions[0].target={x:14,y:7};},'assembly-step'],
    ['empty action id',f=>{f.records.find(r=>r.actorId==='u1').actions[0].actionId='';f.records.at(-1).actionId='';},'assembly-move-attempt'],
    ['missing call',f=>{f.records.pop();},'assembly-move-attempt'],
    ['call correlation',f=>{f.records.at(-1).actionId='other';},'assembly-move-attempt'],
    ['retained dependency',f=>{f.state.creeps[7].x=20;},'assembly-independent-retained-support'],
    ['pressure',f=>{Object.assign(f.state.creeps[14],{x:20,y:7});},'assembly-pressure'],
])test(`new source public checks reject ${name}`,()=>{
    const f=fixture({last:1})[0];change(f);const r=run([f]);assert.equal(r.checksPassed,false);
    assert(r.issues.some(i=>i.code===code),JSON.stringify(r.issues));assert.equal(r.nativeAcceptance,false);
});
test('current and proposed endpoints need the same held-healer witness',()=>{
    const f=fixture({last:1})[0];Object.assign(f.state.creeps[1],{x:13,y:9});Object.assign(f.state.creeps[6],{x:16,y:12});
    const d=f.records.find(r=>r.type==='action-decision'&&r.actorId==='u1');d.actions[0].target={x:12,y:10};f.records.at(-1).target={x:12,y:10};
    assert(run([f]).issues.some(i=>i.code==='assembly-independent-melee-support'));
});
test('an uncovered recruit cannot borrow future receiver coverage',()=>{
    const f=fixture({last:1})[0];f.state.creeps[1].x=19;
    f.records.find(r=>r.actorId==='u1').actions[0].target={x:18,y:7};f.records.at(-1).target={x:18,y:7};
    assert(run([f]).issues.some(i=>i.code==='assembly-independent-melee-support'));
});
test('a proposed arrival cannot promote an unobserved recruit',()=>{
    const fs=fixture({last:2});marker(fs[1]).phase='peel';assert(run(fs).issues.some(i=>i.code==='assembly-receiver-not-observed'));
});
test('observed assembly cannot rearm after the peel begins',()=>{
    const fs=fixture({last:5});marker(fs[4]).phase='assemble';assert(run(fs).issues.some(i=>i.code==='assembly-premature-phase'));
});
test('ready means source admission is pending and all cohort actors hold',()=>{
    const fs=fixture({last:6});marker(fs[5]).reason='invented';assert(run(fs).issues.some(i=>i.code==='assembly-ready'));
    marker(fs[5]).reason='cohort-awaiting-source-admission';move(fs[5],1,{x:9,y:8});marker(fs[5]).status='holding';
    assert(run(fs).issues.some(i=>i.code==='assembly-step'));
});
test('scheduled OK without displacement safely retires but fails liveness and exercise',()=>{
    const fs=fixture({noArrival:true}),partial=run(fs),r=auditOpeningAssemblyLiveness({buildId,frames:fs});
    assert.equal(partial.checksPassed,true);assert.equal(r.passed,false);assert.equal(r.outcome,'stalled');assert.deepEqual(r.exerciseTickIds,[]);
});
test('a forged stall cannot retire before three failed attempted displacements',()=>{
    const fs=fixture({last:2,noArrival:true});Object.assign(marker(fs[1]),{phase:'finished',status:'finished',reason:'cohort-stalled'});
    assert(run(fs).issues.some(i=>i.code==='assembly-stall-retirement'));
});
test('a retired cohort cannot emit another terminal marker',()=>{
    const fs=fixture({noArrival:true,last:5});fs[4].state.flagRaid.openingCohort=structuredClone(marker(fs[3]));
    assert(run(fs).issues.some(i=>i.code==='assembly-rearmed-or-expired'));
});
test('absence/priority retirement needs independent source proof and earns zero credit',()=>{
    const fs=fixture({last:2});delete fs[1].state.flagRaid.openingCohort;
    const r=auditOpeningAssemblyLiveness({buildId,frames:fs});assert.equal(r.outcome,'aborted');assert.equal(r.requiresIndependentRefusalProof,true);
    assert.equal(r.passed,false);assert.equal(r.nativeAcceptance,false);assert.deepEqual(r.exerciseTickIds,[]);
});
test('gaps inside active assembly fail closed',()=>{
    const fs=fixture();fs.splice(1,1);assert.equal(run(fs).checksPassed,false);
});
test('a healthy oscillating recruit is not transferred',()=>{
    const trajectory=Array.from({length:50},(_,i)=>i%2?path[1]:path[0]);
    const r=auditOpeningAssemblyLiveness({buildId,frames:fixture({trajectory})});assert.equal(r.passed,false);assert.deepEqual(r.exerciseTickIds,[]);
});
test('coverage without observed cross-band clearance is insufficient',()=>{
    const trajectory=[...path.slice(0,4),...Array.from({length:47},(_,i)=>i%2?[12,8]:[11,9])];
    const r=auditOpeningAssemblyLiveness({buildId,frames:fixture({trajectory})});assert.equal(r.passed,false);assert.equal(r.outcome,'clearance-not-observed');
});
test('unknown and legacy sources cannot acquire this source exception',()=>{
    for(const build of ['a'.repeat(64),'adcbf1732608f8db703b95c9b7b06f7af2bd04f38d6b296ea244d794c0364e9c']){
        const r=auditOpeningAssemblyLiveness({buildId:build,frames:fixture()});assert.equal(r.applicable,false);assert.deepEqual(r.exerciseTickIds,[]);
    }
});
function coveredBirth({missing=false}={}){
    const fs=fixture({last:2}),start=[[20,20],[21,20],[21,21],[21,19],[20,21]],
        away=[[19,20],[20,19],[20,22],[20,18],[19,22]],rest=[[24,20],[24,21],[25,18],[25,19],[25,20],[25,21],[25,22],[10,30],[10,31]];
    for(const [index,f]of fs.entries()){
        [...(index?away:start),...rest].forEach(([x,y],i)=>Object.assign(f.state.creeps[i],{x,y}));
        if(index&&missing)Object.assign(f.state.creeps[4],{x:start[4][0],y:start[4][1]});
        f.records=f.records.filter(r=>r.type==='action-decision');
        for(const d of f.records)Object.assign(d,{outcome:'hold',reason:'flag-raid-route-hold',actions:[]});
        Object.assign(marker(f),{phase:index?'ready':'peel',reason:index?'cohort-awaiting-source-admission':'invented-field',status:index?'holding':'unchanged'});
        if(!index)for(let i=0;i<5;i++)if(!missing||i!==4)move(f,i,{x:away[i][0],y:away[i][1]});
    }
    return fs;
}
test('four-covered births retain five distinct observed arrivals',()=>{
    const r=auditOpeningAssemblyLiveness({buildId,frames:coveredBirth()});
    assert.equal(r.passed,true,JSON.stringify(r));assert.equal(r.remote,null);assert.equal(Object.keys(r.earlyArrivals).length,5);assert.equal(r.nativeAcceptance,false);
    const missing=auditOpeningAssemblyLiveness({buildId,frames:coveredBirth({missing:true})});
    assert.equal(missing.passed,false);assert.deepEqual(missing.exerciseTickIds,[]);
});
test('already-closed and refused births grant no public exercise exception',()=>{
    const [closed]=coveredBirth().slice(1);closed.state.tick=1;for(const r of closed.records)r.tick=1;
    const r=auditOpeningAssemblyLiveness({buildId,frames:[closed]});assert.equal(r.outcome,'already-closed');assert.equal(r.passed,false);assert.deepEqual(r.exerciseTickIds,[]);
    const [refused]=coveredBirth();Object.assign(marker(refused),{phase:'finished',reason:'cohort-partition-unavailable',status:'finished',members:[],retained:[]});
    const refusal=auditOpeningAssemblyLiveness({buildId,frames:[refused]});assert.equal(refusal.requiresIndependentRefusalProof,true);assert.equal(refusal.passed,false);
});
