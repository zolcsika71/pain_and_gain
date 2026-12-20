// Explicit new-match adapter over the retained selected-log retrieval/review
// packages. No history discovery, match-start HTTP endpoint or model process.
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {publish,readResident,resident} from './retrieval-files.js';
import {requestPlan} from './retrieve-match.js';

const need=(v,m)=>{if(!v)throw Error(m);};
const hash=b=>createHash('sha256').update(b).digest('hex');
const json=x=>Buffer.from(JSON.stringify(x,null,2)+'\n');
const read=f=>JSON.parse(readResident(f));
const pin=(f,h)=>need(hash(readResident(f))===h,'adapter-pin-changed: '+f);
export const diagnosticTransportLimits=Object.freeze({gets:7,logs:6,bytes:51380224,responseBytes:8388608,metadataBytes:1048576});
export function diagnosticReviewWindows(duration){
    need(Number.isSafeInteger(duration)&&duration>=2&&duration<=2000,'diagnostic-duration');
    return {opening:[1,Math.min(150,duration-1)],tail:[Math.max(1,duration-50),duration-1],
        ...(duration>151?{middle:[151,Math.min(400,duration-1)]}:{})};
}
export function diagnosticLogSpecs(duration){
    const windows=Object.values(diagnosticReviewWindows(duration));
    return requestPlan(duration).filter(s=>s.kind==='log'&&windows.some(([first,last])=>s.end>=first&&Math.floor((s.end-1)/100)*100+1<=last));
}
export function validateDiagnosticTransport(t){
    const duration=t.terminalMetadata?.identity?.duration,windows=diagnosticReviewWindows(duration),specs=diagnosticLogSpecs(duration);
    need(t.reviewWindows&&Object.keys(t.reviewWindows).sort().join(',')===Object.keys(windows).sort().join(',')&&
        Object.entries(windows).every(([k,v])=>JSON.stringify(t.reviewWindows[k])===JSON.stringify(v)),'diagnostic-window-binding');
    need(Array.isArray(t.requests)&&t.requests.length===specs.length+1&&t.requests.length<=diagnosticTransportLimits.gets&&t.retries===0,'diagnostic-transport-budget');
    const expected=[{suffix:'',end:null},...specs];
    need(expected.every((s,i)=>t.requests[i].suffix===s.suffix&&t.requests[i].end===s.end),'diagnostic-descriptor-binding');
    need(t.requests.every((r,i)=>Number.isSafeInteger(r.bytes)&&r.bytes>0&&r.bytes<=(i?diagnosticTransportLimits.responseBytes:diagnosticTransportLimits.metadataBytes))&&
        t.requests.reduce((n,r)=>n+r.bytes,0)<=diagnosticTransportLimits.bytes,'diagnostic-byte-budget');
    return windows;
}
// Installed client SCAGamePlayerVictoryPipe ranks the original usersCode list:
// winner1 means its first code, winner0 its second, and0.5 is a draw. Physical
// player slots may be reversed by firstPlayerIndex and are not winner indexes.
export function metadataOutcome(game,ownCodeId){
    need([0,0.5,1].includes(game?.result?.winner)&&Array.isArray(game.usersCode)&&game.usersCode.length===2&&
        new Set(game.usersCode).size===2&&game.usersCode.includes(ownCodeId),'winner-mapping-unknown');
    if(game.result.winner===0.5)return 'Draw';
    return game.usersCode[game.result.winner===1?0:1]===ownCodeId?'Victory':'Defeat';
}
// The marker names the exact changed internal travel branch; public geometry
// independently checks its observable preconditions. Other travel is no exercise.
export function ownedTargetTravelExercise(states){
    let ticks=0;const issues=[],range=(a,b)=>Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y));
    for(const z of states){
        const c=z.flagRaid?.contest;
        if(!c||!Object.hasOwn(c,'ownedTargetTravel'))continue;
        const flag=z.flags?.[c.flag],healer=z.creeps?.[c.members?.[0]];
        const guarded=flag&&z.creeps?.some(e=>e.my===false&&e.hits>0&&
            (e.activeBodyParts?.attack>0||e.activeBodyParts?.ranged_attack>0)&&range(e,flag)<=6);
        if(c.ownedTargetTravel!==true||c.phase!=='travel'||c.budget!=='travel'||flag?.owner!=='me'||
            !healer||healer.my!==true||!(healer.activeBodyParts?.heal>0)||!(range(healer,flag)>24)||!guarded)
            issues.push([z.tick,'owned-target-travel-marker']);
        else ticks++;
    }
    return {ticks,issues};
}
// Each window is audited independently. Selected opening/tail overlap counts
// once; metric ids must belong to the actual audited row set in that window.
function selectedExercise(opening,tail,countField,idField,error,required){
    const checked=m=>{
        const ids=m[idField],count=m[countField];
        const selected=new Set((m.rows??[]).map(r=>r.tick));
        if(ids===undefined&&count===undefined&&!required)return [];
        need(Array.isArray(ids)&&ids.length<=m.diagnosticTicks&&new Set(ids).size===ids.length&&
            ids.every(t=>Number.isInteger(t)&&t>=1&&t<2000&&selected.has(t))&&Number.isInteger(count)&&count===ids.length,error);
        return ids;
    };
    const a=checked(opening),b=checked(tail);
    return {ticks:new Set([...a,...b]).size,opening:a.length,tail:b.length,tickIds:[...new Set([...a,...b])].sort((x,y)=>x-y)};
}
export function occupiedFlagApproachExercise(opening,tail,{required=false}={}){
    return selectedExercise(opening,tail,'occupiedFlagApproachTicks','occupiedFlagApproachTickIds','occupied-flag-exercise-audit-missing',required);
}
export function scoutTwoStepRetentionExercise(opening,tail,{required=false}={}){
    return selectedExercise(opening,tail,'scoutTwoStepRetentionTicks','scoutTwoStepRetentionTickIds','scout-retention2-exercise-audit-missing',required);
}
export function armyFieldExercise(opening,tail,{required=false}={}){
    return selectedExercise(opening,tail,'armyFieldTicks','armyFieldTickIds','army-field-exercise-audit-missing',required);
}
export function quietHealerEscapeHoldExercise(opening,tail,{required=false}={}){
    return selectedExercise(opening,tail,'quietHealerEscapeHoldTicks','quietHealerEscapeHoldTickIds','quiet-healer-hold-exercise-audit-missing',required);
}
export function unsupportedEscapeRejoinExercise(opening,tail,{required=false}={}){
    return selectedExercise(opening,tail,'unsupportedEscapeRejoinTicks','unsupportedEscapeRejoinTickIds','unsupported-rejoin-exercise-audit-missing',required);
}
export function unarmedContestApproachExercise(opening,tail,{required=false}={}){
    return selectedExercise(opening,tail,'unarmedContestApproachTicks','unarmedContestApproachTickIds','unarmed-contest-approach-exercise-audit-missing',required);
}
// Metric bookkeeping only; this does not qualify a runtime or replace a full
// audit. A future qualified reviewer must supply these bound metrics. A marker,
// another mechanism or an unbound count cannot qualify this distinct gate.
export function openingCohortExercise(opening,tail,{required=false,expectedBuild,reviewerSha256}={}){
    const fields=['openingCohortTicks','openingCohortTickIds','openingCohortBuild','openingCohortReviewerSha256'];
    for(const metrics of [opening,tail]){
        if(!required&&!fields.some(k=>Object.hasOwn(metrics,k)))continue;
        need(fields.every(k=>Object.hasOwn(metrics,k)),'opening-cohort-exercise-audit-missing');
        need(/^[a-f0-9]{64}$/.test(expectedBuild)&&/^[a-f0-9]{64}$/.test(reviewerSha256)&&
            metrics.openingCohortBuild===expectedBuild&&metrics.openingCohortReviewerSha256===reviewerSha256,
            'opening-cohort-exercise-binding');
    }
    const result=selectedExercise(opening,tail,'openingCohortTicks','openingCohortTickIds','opening-cohort-exercise-audit-missing',required);
    need(result.tickIds.every(t=>t<=48),'opening-cohort-exercise-window');
    return result;
}
export function prepareEvaluationJob(root,p,j){
    const dir=path.join(root,'jobs',j.id);fs.mkdirSync(path.join(root,'jobs'),{recursive:true,mode:0o700});
    const a=p.adapter;pin(a.template,a.templateHash);const template=read(a.template);
    for(const[f,h]of Object.entries(a.reviewHelpers))pin(f,h);
    for(const[f,h]of Object.entries(template.retrievalToolPins))pin(path.join(p.repository,f),h);
    const audit=path.join(p.repository,'tools/arena-evaluation-audit.py');pin(audit,p.workflowPins['tools/arena-evaluation-audit.py']);
    fs.mkdirSync(path.join(dir,'execution/slot01'),{recursive:true,mode:0o700});
    const fixed=(file,bytes)=>{if(fs.existsSync(file))need(hash(readResident(file))===hash(bytes),'changed-job-control');else publish(file,bytes);};
    for(const[name,h]of Object.entries(a.executionHelpers)){
        const from=path.join(a.executionRoot,name);pin(from,h);fixed(path.join(dir,'execution',name),readResident(from));
    }
    const helpers={...a.reviewHelpers};
    if(a.legacyReviewSlot){
        need(path.isAbsolute(a.legacyReviewSlot),'legacy-review-path');
        pin(a.legacyReviewSlot,helpers[a.legacyReviewSlot]);
    }
    for(const name of ['audit-detour.py','audit-paired-retreat.py']){
        const from=path.join(a.auditRoot,name);pin(from,a.auditPins[name]);fixed(path.join(dir,name),readResident(from));helpers[path.join(dir,name)]=a.auditPins[name];
    }
    fixed(path.join(dir,'audit-melee-travel.py'),readResident(audit));helpers[path.join(dir,'audit-melee-travel.py')]=p.workflowPins['tools/arena-evaluation-audit.py'];
    const v=p.variants[j.variant];
    const manifestFile=path.join(dir,'manifest.json');
    const manifest={...template,createdAt:fs.existsSync(manifestFile)?read(manifestFile).createdAt:new Date().toISOString(),scope:'One predeclared new Test game in '+p.id,
        authority:p.authority,workspace:v.workspace,baseBuild:v.inactiveBuild,variants:{meleeTravel:{build:v.build}},
        runtimeBindings:v.inactivePins,trialBindings:v.pins,reviewHelpers:helpers,opponent:j.opponent,
        originalSource:p.originalSource,originalSourceBindings:Object.fromEntries(Object.entries(p.originalPins).map(([f,h])=>[f,{sha256:h,mode:p.originalModes[f]}])),
        qualification:p.qualification,...(a.legacyReviewSlot?{legacyReviewSlot:a.legacyReviewSlot}:{}),
        ...(p.mode==='diagnostic'?{evaluationMode:'diagnostic',diagnosticMiddle:true}:{})};
    fixed(manifestFile,json(manifest));
    const execution={manifestSha256:hash(json(manifest)),starts:1,sourceChanged:false,slots:[{slot:1,manifest:'manifest.json',
        phase:'terminal-ui-awaiting-independent-review',expectedBuild:v.build,replayId:j.matchId,opponentVerified:j.opponent,
        terminalUI:j.terminalUI,sourceRestored:p.originalSource}]};
    const recordFile=path.join(dir,'execution-record.json');
    if(fs.existsSync(recordFile)){
        const x=read(recordFile);need(x.manifestSha256===execution.manifestSha256&&x.slots[0].replayId===j.matchId&&
            x.slots[0].expectedBuild===v.build,'existing-job-mismatch');
    }else{
        need(!fs.existsSync(path.join(dir,'execution/slot01/source')),'unbound-existing-transport');publish(recordFile,json(execution));
    }
    return dir;
}
export async function collectEvaluationJob(root,p,j,{execute=execFileSync}={}){
    const dir=prepareEvaluationJob(root,p,j),out=path.join(dir,'execution/slot01'),stagesFile=path.join(dir,'stages.json');
    let stages=fs.existsSync(stagesFile)?read(stagesFile):{};
    const run=(name,exe,args,outputs)=>{
        if(stages[name]?.completed){for(const[f,h]of Object.entries(stages[name].outputs))pin(path.join(dir,f),h);return;}
        if(stages[name]?.intent){
            // Only a complete, independently bound transport can reconcile an
            // interrupted HTTP step. No second fetch is attempted.
            if(name==='fetch'){
                const t=read(path.join(out,'transport.json'));
                need(t.result==='metadata-and-selected-opening-logs-retained'&&t.shutdown==='ticket-release-acknowledged-and-child-exit-confirmed','interrupted-fetch-needs-decision');
                for(const x of t.requests)pin(path.join(out,'source',x.file),x.sha256);
            }else throw Error('interrupted-stage-needs-inspection: '+name);
        }else{
            stages[name]={intent:new Date().toISOString()};publish(stagesFile,json(stages),true);
            let text;
            try{text=execute(exe,args,{cwd:p.repository,timeout:p.limits.operationMs,maxBuffer:1048576,encoding:'utf8'});}
            catch(error){publish(path.join(dir,name+'.log'),Buffer.from(String(error.stdout??'')+String(error.stderr??'')+'\noperation failed\n'),true);throw Error('evaluation-stage-failed: '+name);}
            publish(path.join(dir,name+'.log'),Buffer.from(text??''),true);
        }
        const bindings={};for(const f of outputs)bindings[f]=hash(readResident(path.join(dir,f)));
        stages[name]={...stages[name],completed:new Date().toISOString(),outputs:bindings};publish(stagesFile,json(stages),true);
    };
    run('fetch',p.node,[path.join(dir,'execution/fetch-selected.mjs'),'1'],['execution/slot01/transport.json']);
    const transport=read(path.join(out,'transport.json'));
    need(transport.matchId===j.matchId&&transport.requests.length<=(p.mode==='diagnostic'?7:5)&&transport.retries===0,'transport-binding');
    const diagnosticWindows=p.mode==='diagnostic'?validateDiagnosticTransport(transport):null;
    const hasMiddle=!!diagnosticWindows?.middle;
    for(const x of transport.requests){need(x.status===200,'failed-response');pin(path.join(out,'source',x.file),x.sha256);}
    const created=Date.parse(transport.terminalMetadata.createdAt);
    need(Number.isFinite(created)&&created>=Date.parse(j.intentAt)-5000&&created<=Date.parse(j.terminalAt)+5000,'not-a-new-session-match');
    run('requests',p.python,[path.join(dir,'execution/make-requests.py')],['execution/slot01/review-request.json','execution/slot01/review-tail-request.json',...(hasMiddle?['execution/slot01/review-middle-request.json']:[])]);
    for(const kind of ['review','review-tail',...(hasMiddle?['review-middle']:[])])run(kind,p.node,[path.join(p.repository,'tools/replay-analysis.js'),'--review',path.join(out,kind+'-request.json'),path.join(out,kind)],['execution/slot01/'+kind+'/report.json','execution/slot01/'+kind+'/observations.json']);
    run('map',p.node,[path.join(dir,'execution/check-selected-map.mjs'),'1'],['execution/slot01/map-check.json']);
    run('tail-map',p.node,[path.join(dir,'execution/check-tail-map.mjs'),'1'],['execution/slot01/map-check-tail.json']);
    if(hasMiddle)run('middle-map',p.node,[path.join(dir,'execution/check-tail-map.mjs'),'1','middle'],['execution/slot01/map-check-middle.json']);
    const executionFile=path.join(dir,'execution-record.json'),execution=read(executionFile);
    execution.slots[0].phase='inactive-awaiting-independent-review';publish(executionFile,json(execution),true);
    for(const kind of ['opening','tail','healing',...(hasMiddle?['middle']:[])]){
        const profile='(version 1)(allow default)(deny network*)(deny file-write*)(allow file-write* (subpath '+JSON.stringify(dir)+'))';
        run('audit-'+kind,p.sandbox,['-p',profile,p.python,path.join(dir,'execution/review-slot.py'),'1',kind],
            ['execution/slot01/'+({opening:'metrics',tail:'tail-metrics',healing:'healing-metrics',middle:'middle-metrics'}[kind])+'.json']);
    }
    const a=read(path.join(out,'metrics.json')),b=read(path.join(out,'tail-metrics.json')),healing=read(path.join(out,'healing-metrics.json'));
    need([a,b,healing].every(x=>x.matchId===j.matchId)&&a.build==='matching','audit-result-binding');
    const issues=[...a.issues,...b.issues,...healing.issues],cpu=Math.max(a.ordinaryCpuMaxMs,b.ordinaryCpuMaxMs);
    const middle=hasMiddle?read(path.join(out,'middle-metrics.json')):null;
    if(middle){
        need(middle.matchId===j.matchId&&middle.build===p.variants[j.variant].build&&middle.auditCompleted===true&&
            JSON.stringify(middle.selectedTicks)===JSON.stringify(diagnosticWindows.middle)&&middle.contextTick===150&&
            middle.diagnosticTicks===diagnosticWindows.middle[1]-150&&Array.isArray(middle.issues)&&typeof middle.observableAcceptance==='boolean'&&
            Number.isFinite(middle.ordinaryCpuMaxMs)&&middle.ordinaryCpuMaxMs>0,'middle-audit-binding');
        issues.push(...middle.issues);
        if(middle.ordinaryCpuMaxMs>=p.gates.cpuStopMs)issues.push(['middle-CPU-threshold',middle.ordinaryCpuMaxMs]);
    }
    const identity=transport.terminalMetadata.identity,players=identity.players,own=players.findIndex(x=>x.userId===p.account.id);
    need(own>=0,'account-binding');
    const metadataRow=transport.requests.find(x=>x.suffix==='');need(metadataRow,'metadata-source-missing');
    const metadata=read(path.join(out,'source',metadataRow.file));
    const metadataResult=metadataOutcome(metadata.game.game,players[own].codeId);
    // This selected-window read is inside this new job's predeclared scope.
    const observation=read(path.join(out,'review/observations.json'));
    const states=observation.ticks.map(t=>JSON.parse(t.snapshots[0].raw));
    need(states.every(z=>z.buildId===p.variants[j.variant].build),'observed-build-mismatch');
    const passagePlannedTicks=states.filter(z=>z.flagRaid?.meleeTravel?.passage?.status==='planned').length;
    const bufferedGroupTicks=states.filter(z=>z.flagRaid?.bufferedGroup?.reason==='supported').length;
    const ownedTravel=ownedTargetTravelExercise(states);issues.push(...ownedTravel.issues);
    // Predeclared exercise scope is opening1–150 only; tail proof is audited
    // for safety but cannot qualify this opening-handoff hypothesis.
    const urgentPairHandoffTicks=a.urgentPairHandoffTicks??0;
    if(p.gates.exerciseField==='urgentPairHandoffTicks')need(Number.isInteger(a.urgentPairHandoffTicks)&&a.urgentPairHandoffTicks>=0&&a.urgentPairHandoffTicks<=a.diagnosticTicks,'urgent-pair-exercise-audit-missing');
    const quietRangedConstraintTicks=a.quietRangedConstraintTicks??0;
    if(p.gates.exerciseField==='quietRangedConstraintTicks')need(Number.isInteger(a.quietRangedConstraintTicks)&&a.quietRangedConstraintTicks>=0&&a.quietRangedConstraintTicks<=a.diagnosticTicks,'quiet-ranged-exercise-audit-missing');
    const occupiedApproach=occupiedFlagApproachExercise(a,b,{required:p.gates.exerciseField==='occupiedFlagApproachTicks'});
    const scoutRetention=scoutTwoStepRetentionExercise(a,b,{required:p.gates.exerciseField==='scoutTwoStepRetentionTicks'});
    const armyField=armyFieldExercise(a,b,{required:p.gates.exerciseField==='armyFieldTicks'});
    const healerHold=quietHealerEscapeHoldExercise(a,b,{required:p.gates.exerciseField==='quietHealerEscapeHoldTicks'});
    const unsupportedRejoin=unsupportedEscapeRejoinExercise(a,b,{required:p.gates.exerciseField==='unsupportedEscapeRejoinTicks'});
    const unarmedApproach=unarmedContestApproachExercise(a,b,{required:p.gates.exerciseField==='unarmedContestApproachTicks'});
    const openingRequired=p.gates.exerciseField==='openingCohortTicks',openingReviewer=p.adapter.executionHelpers['review-slot.py'];
    const openingCohort=openingCohortExercise(a,b,{required:openingRequired,expectedBuild:p.variants[j.variant].build,
        reviewerSha256:openingReviewer});
    const result={matchId:j.matchId,build:p.variants[j.variant].build,metadataResult,opponentBinding:transport.opponentBinding,
        valid:issues.length===0&&a.observableAcceptance&&b.observableAcceptance&&healing.observableAcceptance&&(!middle||middle.observableAcceptance)&&cpu<p.gates.cpuStopMs,
        issues,cpuMaxMs:cpu,passagePlannedTicks,bufferedGroupTicks,urgentPairHandoffTicks,quietRangedConstraintTicks,ownedTargetTravelTicks:ownedTravel.ticks,occupiedFlagApproachTicks:occupiedApproach.ticks,occupiedFlagApproachOpeningTicks:occupiedApproach.opening,occupiedFlagApproachTailTicks:occupiedApproach.tail,occupiedFlagApproachTickIds:occupiedApproach.tickIds,scoutTwoStepRetentionTicks:scoutRetention.ticks,scoutTwoStepRetentionOpeningTicks:scoutRetention.opening,scoutTwoStepRetentionTailTicks:scoutRetention.tail,scoutTwoStepRetentionTickIds:scoutRetention.tickIds,armyFieldTicks:armyField.ticks,armyFieldOpeningTicks:armyField.opening,armyFieldTailTicks:armyField.tail,armyFieldTickIds:armyField.tickIds,quietHealerEscapeHoldTicks:healerHold.ticks,quietHealerEscapeHoldOpeningTicks:healerHold.opening,quietHealerEscapeHoldTailTicks:healerHold.tail,quietHealerEscapeHoldTickIds:healerHold.tickIds,map:a.mapChecksum,ownSide:identity.ownSlot,diagnosticTicks:a.diagnosticTicks+b.diagnosticTicks,
        unsupportedEscapeRejoinTicks:unsupportedRejoin.ticks,unsupportedEscapeRejoinOpeningTicks:unsupportedRejoin.opening,
        unsupportedEscapeRejoinTailTicks:unsupportedRejoin.tail,unsupportedEscapeRejoinTickIds:unsupportedRejoin.tickIds,
        unarmedContestApproachTicks:unarmedApproach.ticks,unarmedContestApproachOpeningTicks:unarmedApproach.opening,
        unarmedContestApproachTailTicks:unarmedApproach.tail,unarmedContestApproachTickIds:unarmedApproach.tickIds,
        openingCohortTicks:openingCohort.ticks,openingCohortOpeningTicks:openingCohort.opening,
        openingCohortTailTicks:openingCohort.tail,openingCohortTickIds:openingCohort.tickIds,
        ...(openingRequired||openingCohort.ticks?{openingCohortBuild:p.variants[j.variant].build,
            openingCohortReviewerSha256:openingReviewer}:{}),
        openingSurvivors:a.rows.at(-1).friendsAlive,tailSurvivors:b.rows.at(-1).friendsAlive,
        finalIncome:[b.rows.at(-1).ourIncomeRate,b.rows.at(-1).enemyIncomeRate],
        transport:{gets:transport.requests.length,bytes:transport.requests.reduce((n,x)=>n+x.bytes,0),shutdown:transport.shutdown},
        evidence:path.relative(root,dir),bindings:Object.fromEntries(['metrics.json','tail-metrics.json','healing-metrics.json','transport.json',...(hasMiddle?['middle-metrics.json']:[])].map(f=>[f,hash(readResident(path.join(out,f)))])),
        ...(p.mode==='diagnostic'?{mode:'diagnostic',middle:middle?{status:middle.observableAcceptance?'audited':'invalid',selectedTicks:middle.selectedTicks,contextTick:150,diagnosticTicks:middle.diagnosticTicks,ordinaryCpuMaxMs:middle.ordinaryCpuMaxMs}:{status:'not-applicable',reason:'no-preterminal-tick-after150'}}:{})};
    publish(path.join(dir,'result.json'),json(result),true);return result;
}
