// Synthetic retained controls/negative reports only. No client/network/payloads.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {resolveRejectedAudit} from '../../tools/arena-evaluation-rejection.js';
import {command,evaluationDefaults} from '../../tools/arena-evaluation.js';
const hash=b=>createHash('sha256').update(b).digest('hex');
const json=x=>JSON.stringify(x,null,2)+'\n';
const keys=['matchId','diagnosticTicks','trace','issues','observableAcceptance','ownedSteps','stepOutcomes','ordinaryCpuMaxMs','flagChanges'];
function fixture(t){
    const root=fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(),'pag-negative-audit-')));t.after(()=>fs.rmSync(root,{recursive:true}));
    const dir=path.join(root,'jobs/game02'),prefix='execution/slot01/',out=path.join(dir,prefix);
    const put=(f,x)=>{fs.mkdirSync(path.dirname(f),{recursive:true});fs.writeFileSync(f,typeof x==='string'?x:json(x));};
    const h=f=>hash(fs.readFileSync(f));
    const build='a'.repeat(64),matchId='1'.repeat(24),when='2026-10-30T03:00:00.000Z';
    const p={schemaVersion:1,id:'synthetic-negative',startedAt:when,authority:'explicit synthetic fixture',repository:root,
        clientControl:path.join(root,'client'),originalSource:path.join(root,'original'),originalPins:{},originalModes:{},
        limits:{...evaluationDefaults},gates:{minimumOpponents:2,minimumPerArm:1,requireExercise:false,cpuStopMs:80},
        account:{id:'me'},arenaId:'arena',workflowPins:{},guardInspector:{},guardRegistries:[],adapter:{reviewHelpers:{},executionHelpers:{},auditPins:{}},
        variants:{baseline:{workspace:path.join(root,'baseline'),build:'b'.repeat(64),pins:{},inactivePins:{}},candidate:{workspace:path.join(root,'candidate'),build,pins:{},inactivePins:{}}}};
    for(const q of [p.clientControl,p.originalSource,p.variants.baseline.workspace,p.variants.candidate.workspace])fs.mkdirSync(q,{recursive:true});
    const j={id:'game02',variant:'candidate',opponent:{username:'opponent',version:1},phase:'collecting',
        matchId,terminalUI:{result:'Victory',ticks:200},intentAt:when,terminalAt:when};
    p.jobs=[{id:'game01',variant:'baseline',opponent:j.opponent},...['game02'].map(id=>({id,variant:'candidate',opponent:j.opponent}))];
    for(const name of ['fetch-selected.mjs','make-requests.py','check-selected-map.mjs','check-tail-map.mjs','review-slot.py','opponent.mjs']){
        const f=path.join(dir,'execution',name);put(f,'// synthetic pinned helper');p.adapter.executionHelpers[name]=h(f);
    }
    const auditor=path.join(root,'audit.py');put(auditor,'# synthetic pinned negative auditor');p.adapter.reviewHelpers[auditor]=h(auditor);
    for(const name of ['audit-detour.py','audit-paired-retreat.py']){
        const f=path.join(dir,name);put(f,'# synthetic supplemental audit');p.adapter.auditPins[name]=h(f);
    }
    const travel=path.join(dir,'audit-melee-travel.py');put(travel,'# synthetic travel audit');p.workflowPins['tools/arena-evaluation-audit.py']=h(travel);
    put(path.join(root,'tools/arena-evaluation-audit.py'),fs.readFileSync(travel,'utf8'));
    const helpers={...p.adapter.reviewHelpers,...Object.fromEntries(Object.entries(p.adapter.auditPins).map(([name,h])=>[path.join(dir,name),h])),[travel]:h(travel)};
    const manifest={workspace:p.variants.candidate.workspace,originalSource:p.originalSource,variants:{meleeTravel:{build}},trialBindings:{},runtimeBindings:{},reviewHelpers:helpers};
    put(path.join(dir,'manifest.json'),manifest);
    put(path.join(dir,'execution-record.json'),{manifestSha256:h(path.join(dir,'manifest.json')),starts:1,slots:[{
        slot:1,replayId:matchId,expectedBuild:build,phase:'inactive-awaiting-independent-review',sourceRestored:p.originalSource,
        terminalUI:j.terminalUI,opponentVerified:j.opponent}]});
    const meta={game:{_id:matchId,arena:'arena',user:'me',game:{_id:matchId,usersCode:['own','foe'],result:{winner:1}}}};
    put(path.join(out,'source/metadata.json'),meta);
    const opponentBinding={userId:'enemy',username:'opponent',codeId:'foe',version:1};
    const transport={matchId,result:'metadata-and-selected-opening-logs-retained',shutdown:'ticket-release-acknowledged-and-child-exit-confirmed',retries:0,opponentBinding,
        terminalMetadata:{identity:{matchId,status:'finished',duration:200,ownSlot:'player2',players:[{userId:'enemy',codeId:'foe'},{userId:'me',codeId:'own'}]}},
        requests:[{suffix:'',file:'metadata.json',status:200,sha256:h(path.join(out,'source/metadata.json')),validation:{status:'valid'}},
            {suffix:'/log/200',file:'unread-log.json',status:200,sha256:'c'.repeat(64),validation:{status:'valid',buildIds:[build]}}]};
    put(path.join(out,'transport.json'),transport);
    const report={status:'extracted',identification:{replayId:matchId},buildVerification:{status:'matching',observed:[{buildId:build}]},
        extraction:{status:'complete',firstTick:1,lastTick:150,sha256:'d'.repeat(64),gaps:[],conflicts:[],coverage:{completeTicks:Array.from({length:150},(_,i)=>i+1),missingClosures:[],gaps:[],conflicts:[],correlationIssues:[]}},
        responses:[{sha256:'c'.repeat(64)}]};
    put(path.join(out,'review/report.json'),report);put(path.join(out,'review-tail/report.json'),{});
    for(const f of ['review-request.json','review-tail-request.json'])put(path.join(out,f),{});
    put(path.join(out,'map-check.json'),{checksum:'map'});put(path.join(out,'map-check-tail.json'),{});
    const metrics={matchId,build:'matching',observableAcceptance:false,issues:[[82,'contest-leash']],diagnosticTicks:150,
        interiorCoverage:'complete',mapChecksum:'map',rows:Array.from({length:150},(_,i)=>({tick:i+1})),ordinaryCpuMaxMs:30,
        trace:[[1,'active','capturing']],ownedSteps:100,stepOutcomes:{arrived:99},flagChanges:[]};
    const log=()=>{put(path.join(out,'metrics.json'),metrics);put(path.join(dir,'audit-opening.log'),json(Object.fromEntries(keys.map(k=>[k,metrics[k]])))+'\noperation failed\n');};log();
    const stages={};
    for(const[name,files]of Object.entries({fetch:['transport.json'],requests:['review-request.json','review-tail-request.json'],
        review:['review/report.json','review/observations.json'],'review-tail':['review-tail/report.json','review-tail/observations.json'],map:['map-check.json'],'tail-map':['map-check-tail.json']})){
        const outputs=files.map(f=>[prefix+f,f.endsWith('observations.json')?'d'.repeat(64):h(path.join(out,f))]);
        stages[name]={intent:when,completed:when,outputs:Object.fromEntries(outputs)};
    }
    stages['audit-opening']={intent:when};
    const state={schemaVersion:1,planHash:hash(json(p)),createdAt:Date.parse(when),deadline:Date.parse(when)+4*3600000,
        attempts:1,failedStarts:0,retries:0,current:j.id,sourceRestored:true,opponents:{},decisions:{},jobs:[{...p.jobs[0],phase:'ready'},j]};
    const save=()=>{put(path.join(dir,'stages.json'),stages);put(path.join(root,'plan.json'),p);state.planHash=hash(json(p));put(path.join(root,'state.json'),state);};save();
    const bound=(stage,f,value)=>{put(path.join(out,f),value);stages[stage].outputs[prefix+f]=h(path.join(out,f));save();};
    return {root,p,j,dir,out,state,report,metrics,transport,stages,put,save,bound,log,h};
}
test('complete negative audit yields only invalid evidence, preserves failed artifacts and reuses disposition after interruption',async t=>{
    const f=fixture(t),oldStages=fs.readFileSync(path.join(f.dir,'stages.json')),oldLog=fs.readFileSync(path.join(f.dir,'audit-opening.log'));
    const review=await resolveRejectedAudit(f.root,f.p,f.j);
    assert.equal(review.valid,false);assert.equal(review.metadataResult,'Victory');assert.equal(review.cpuMaxMs,30);
    assert.deepEqual(review.unknownChecks,['tail-audit','healing-audit','full-window-cpu','candidate-exercise']);assert.equal(review.bufferedGroupTicks,null);
    assert(!fs.existsSync(path.join(f.out,'source/unread-log.json')));assert(!fs.existsSync(path.join(f.out,'review/observations.json')),'no payload required or read');
    const resolution=fs.readFileSync(path.join(f.dir,'rejection-resolution.json'));
    assert.deepEqual(await resolveRejectedAudit(f.root,f.p,f.j),review);
    assert.deepEqual(fs.readFileSync(path.join(f.dir,'rejection-resolution.json')),resolution);
    assert.deepEqual(fs.readFileSync(path.join(f.dir,'stages.json')),oldStages);assert.deepEqual(fs.readFileSync(path.join(f.dir,'audit-opening.log')),oldLog);
});
test('existing guarded collector route records rejection and blocks new work until explicit candidate rejection',async t=>{
    const f=fixture(t),opts={now:Date.parse('2026-10-30T03:01:00Z'),guard:async()=>{}};
    const r=await command(f.root,{type:'collect',job:'game02'},{...opts,collect:resolveRejectedAudit});
    assert.equal(r.current,null);assert.equal(r.attempts,1);assert.equal(r.coverage.find(x=>x.variant==='candidate').invalid,1);
    await assert.rejects(command(f.root,{type:'prepare',job:'game01'},opts),/failed-acceptance-needs-decision/);
    await assert.rejects(command(f.root,{type:'decide',variant:'candidate',decision:'retain',reason:'cannot retain negative'},opts),/failed-acceptance/);
    const rejected=await command(f.root,{type:'decide',variant:'candidate',decision:'reject',reason:'complete negative audit'},opts);
    assert.equal(rejected.decisions.candidate.decision,'reject');
});
function rejects(name,edit,pattern){test(name,async t=>{const f=fixture(t);edit(f);await assert.rejects(resolveRejectedAudit(f.root,f.p,f.j),pattern);assert(!fs.existsSync(path.join(f.dir,'rejection-resolution.json')));});}
rejects('generic failed process without complete negative output stays unresolved',f=>f.put(path.join(f.dir,'audit-opening.log'),'Traceback: failed\noperation failed\n'));
rejects('missing metrics cannot be relabeled as audit rejection',f=>fs.unlinkSync(path.join(f.out,'metrics.json')));
rejects('positive audit cannot enter rejection-only disposition',f=>{f.metrics.observableAcceptance=true;f.log();},/rejection-negative-audit/);
rejects('empty issue list cannot enter rejection-only disposition',f=>{f.metrics.issues=[];f.log();},/rejection-negative-audit/);
rejects('incomplete issue ticks cannot enter rejection-only disposition',f=>{f.metrics.issues=[[151,'outside-window']];f.log();},/rejection-negative-audit/);
rejects('contradictory stdout and metrics remain unresolved',f=>{f.metrics.observableAcceptance=true;f.put(path.join(f.out,'metrics.json'),f.metrics);},/rejection-completed-summary/);
rejects('truncated failure log cannot enter disposition',f=>f.put(path.join(f.dir,'audit-opening.log'),'{}'),/rejection-failure-log/);
rejects('wrong emitted build cannot enter disposition even with rebound report metadata',f=>{f.report.buildVerification.observed[0].buildId='e'.repeat(64);f.bound('review','review/report.json',f.report);},/rejection-extraction/);
rejects('partial diagnostic coverage remains unresolved',f=>{f.report.extraction.coverage.completeTicks.pop();f.bound('review','review/report.json',f.report);},/rejection-coverage/);
rejects('different metadata outcome cannot be substituted with UI result',f=>{
    const file=path.join(f.out,'source/metadata.json'),meta=JSON.parse(fs.readFileSync(file));meta.game.game.result.winner=0;f.put(file,meta);
    f.transport.requests[0].sha256=f.h(file);f.bound('fetch','transport.json',f.transport);
},/rejection-outcome/);
rejects('unrestored client state cannot be disposed',f=>{f.state.sourceRestored=false;f.save();},/rejection-state/);
rejects('already completed audit is not a retained failed stage',f=>{f.stages['audit-opening'].completed='now';f.save();},/rejection-stage/);
rejects('changed prior stage artifact stops without execution',f=>f.put(path.join(f.out,'review/report.json'),{}),/rejection-pin/);
test('changed bindings after disposition cannot reuse an old resolution',async t=>{
    const f=fixture(t);await resolveRejectedAudit(f.root,f.p,f.j);
    f.metrics.issues=[[83,'contest-leash']];f.log();
    await assert.rejects(resolveRejectedAudit(f.root,f.p,f.j),/rejection-resolution-changed/);
});

// Global ordinary-CPU issue emitted by the retained reader, independently from tick/string findings.
function cpu(f,ticks=[12],max=83.714666){f.metrics.issues=[['ordinary-CPU-threshold',ticks]];f.metrics.cpuThresholdBreaches=ticks;f.metrics.ordinaryCpuMaxMs=max;f.metrics.ordinaryCpuLimitMs=100;f.log();}
test('complete CPU threshold issue yields invalid evidence with unrun checks unknown',async t=>{const f=fixture(t);cpu(f);const st=fs.readFileSync(path.join(f.dir,'stages.json')),lg=fs.readFileSync(path.join(f.dir,'audit-opening.log'));const review=await resolveRejectedAudit(f.root,f.p,f.j);assert.equal(review.valid,false);assert.equal(review.cpuMaxMs,83.714666);assert.deepEqual(review.issues,[['ordinary-CPU-threshold',[12]]]);assert.deepEqual(review.unknownChecks,['tail-audit','healing-audit','full-window-cpu','candidate-exercise']);assert.deepEqual(fs.readFileSync(path.join(f.dir,'stages.json')),st);assert.deepEqual(fs.readFileSync(path.join(f.dir,'audit-opening.log')),lg);assert.deepEqual(await resolveRejectedAudit(f.root,f.p,f.j),review);});
test('CPU issue can coexist with original per-tick negative findings',async t=>{const f=fixture(t);cpu(f,[12,150]);f.metrics.issues.push([82,'contest-leash']);f.log();assert.equal((await resolveRejectedAudit(f.root,f.p,f.j)).valid,false)});
test('exact80ms CPU boundary is a rejection under strict less-than80 gate',async t=>{const f=fixture(t);cpu(f,[1],80);assert.equal((await resolveRejectedAudit(f.root,f.p,f.j)).valid,false)});
test('stricter configured gate does not discard a genuine native80percent failure',async t=>{const f=fixture(t);cpu(f);f.p.gates.cpuStopMs=60;f.save();assert.equal((await resolveRejectedAudit(f.root,f.p,f.j)).valid,false)});
for(const ticks of [[true],[0],[151],[12,12],[13,12],[],[12.5]])rejects('CPU breach ticks reject malformed '+JSON.stringify(ticks),f=>cpu(f,ticks),/rejection-negative-audit/);
rejects('CPU breach list must match issue ticks',f=>{cpu(f);f.metrics.cpuThresholdBreaches=[13];f.log()},/rejection-negative-audit/);
rejects('duplicate CPU global findings cannot be hidden',f=>{cpu(f);f.metrics.issues.push(['ordinary-CPU-threshold',[12]]);f.log()},/rejection-negative-audit/);
rejects('other global finding remains unsupported',f=>{cpu(f);f.metrics.issues=[['ordinary-console-unreviewed',[12]]];f.log()},/rejection-negative-audit/);
rejects('CPU issue cannot manufacture high usage',f=>cpu(f,[12],79),/rejection-negative-audit/);
rejects('CPU must meet native80percent threshold too',f=>{cpu(f);f.metrics.ordinaryCpuLimitMs=120;f.log()},/rejection-negative-audit/);
for(const v of [null,0,-1,'100'])rejects('CPU native limit must be finite positive '+v,f=>{cpu(f);f.metrics.ordinaryCpuLimitMs=v;f.log()},/rejection-negative-audit/);
rejects('CPU max must be finite',f=>cpu(f,[12],null),/rejection-negative-audit/);
rejects('CPU positive acceptance never admits disposition',f=>{cpu(f);f.metrics.observableAcceptance=true;f.log()},/rejection-negative-audit/);
rejects('CPU summary must still match exact metrics',f=>{cpu(f);f.metrics.ordinaryCpuMaxMs=90;f.put(path.join(f.out,'metrics.json'),f.metrics)},/rejection-completed-summary/);
