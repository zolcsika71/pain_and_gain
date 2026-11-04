// Negative-only disposition of an already completed opening audit rejection.
// No executor, network, raw console or extracted observation reader exists here.
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {isDeepStrictEqual} from 'node:util';
import {fileURLToPath} from 'node:url';
import {publish,readResident,resident} from './retrieval-files.js';
import {metadataOutcome} from './arena-evaluation-adapter.js';

const need=(v,m)=>{if(!v)throw Error(m);};
const hash=b=>createHash('sha256').update(b).digest('hex');
const bytes=f=>{need(resident(f).size<=2*1024*1024,'rejection-input-bound');return readResident(f);};
const read=f=>JSON.parse(bytes(f));
const json=x=>Buffer.from(JSON.stringify(x,null,2)+'\n');
const same=(a,b,m)=>need(isDeepStrictEqual(a,b),m);
const pin=(f,h)=>need(typeof h==='string'&&/^[a-f0-9]{64}$/.test(h)&&hash(bytes(f))===h,'rejection-pin: '+f);
const prefix='execution/slot01/';
const prior={fetch:[prefix+'transport.json'],requests:[prefix+'review-request.json',prefix+'review-tail-request.json'],
    review:[prefix+'review/report.json',prefix+'review/observations.json'],
    'review-tail':[prefix+'review-tail/report.json',prefix+'review-tail/observations.json'],
    map:[prefix+'map-check.json'],'tail-map':[prefix+'map-check-tail.json']};

export async function resolveRejectedAudit(root,p,j){
    root=fs.realpathSync(root);
    need(/^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/.test(j?.id),'rejection-job');
    const state=read(path.join(root,'state.json'));
    need(state.planHash===hash(json(p))&&state.current===j.id&&state.sourceRestored===true&&j.phase==='collecting','rejection-state');
    same(state.jobs.find(x=>x.id===j.id),j,'rejection-current-job');
    const dir=path.join(root,'jobs',j.id),out=path.join(dir,prefix),v=p.variants[j.variant];
    need(v&&j.matchId&&j.terminalUI,'rejection-identity');
    for(const[f,h]of Object.entries(p.originalPins)){
        const q=path.join(p.originalSource,f);pin(q,h);
        need((fs.statSync(q).mode&0o777)===p.originalModes[f],'rejection-original-mode');
    }
    for(const[f,h]of Object.entries(v.inactivePins))pin(path.join(v.workspace,f),h);
    const execution=read(path.join(dir,'execution-record.json')),manifestFile=path.join(dir,'manifest.json');
    pin(manifestFile,execution.manifestSha256);const manifest=read(manifestFile),slot=execution.slots?.[0];
    need(execution.starts===1&&execution.slots.length===1&&slot.slot===1&&slot.replayId===j.matchId&&
        slot.expectedBuild===v.build&&slot.phase==='inactive-awaiting-independent-review'&&
        slot.sourceRestored===p.originalSource&&manifest.workspace===v.workspace&&manifest.originalSource===p.originalSource&&
        manifest.variants?.meleeTravel?.build===v.build,'rejection-manifest');
    same(slot.terminalUI,j.terminalUI,'rejection-ui-binding');same(slot.opponentVerified,j.opponent,'rejection-opponent');
    same(manifest.trialBindings,v.pins,'rejection-runtime-binding');same(manifest.runtimeBindings,v.inactivePins,'rejection-inactive-binding');
    for(const[f,h]of Object.entries(p.adapter.reviewHelpers)){same(manifest.reviewHelpers[f],h,'rejection-helper-binding');pin(f,h);}
    for(const[f,h]of Object.entries(p.adapter.executionHelpers))pin(path.join(dir,'execution',f),h);
    for(const[name,h]of Object.entries(p.adapter.auditPins)){
        const f=path.join(dir,name);same(manifest.reviewHelpers[f],h,'rejection-helper-binding');pin(f,h);
    }
    const travelAudit=path.join(dir,'audit-melee-travel.py'),travelPin=p.workflowPins['tools/arena-evaluation-audit.py'];
    same(manifest.reviewHelpers[travelAudit],travelPin,'rejection-helper-binding');pin(travelAudit,travelPin);
    const stages=read(path.join(dir,'stages.json'));
    need(stages['audit-opening']?.intent&&!stages['audit-opening'].completed&&
        !Object.hasOwn(stages,'audit-tail')&&!Object.hasOwn(stages,'audit-healing'),'rejection-stage');
    for(const[name,outputs]of Object.entries(prior)){
        const stage=stages[name];need(stage?.intent&&stage.completed,'rejection-prior-stage');
        same(Object.keys(stage.outputs).sort(),outputs.slice().sort(),'rejection-stage-outputs');
        for(const f of outputs){
            // Preserve the original reader's recorded bindings; never reopen
            // raw captures or observations merely to dispose a negative result.
            if(f.endsWith('/observations.json'))need(/^[a-f0-9]{64}$/.test(stage.outputs[f]),'rejection-observation-binding');
            else pin(path.join(dir,f),stage.outputs[f]);
        }
    }
    const transport=read(path.join(out,'transport.json')),identity=transport.terminalMetadata?.identity;
    need(transport.matchId===j.matchId&&transport.result==='metadata-and-selected-opening-logs-retained'&&
        transport.shutdown==='ticket-release-acknowledged-and-child-exit-confirmed'&&transport.retries===0&&
        transport.requests.length<=5&&transport.requests.every(x=>x.status===200&&x.validation?.status==='valid')&&
        identity?.matchId===j.matchId&&identity.status==='finished'&&identity.duration===j.terminalUI.ticks,'rejection-transport');
    need(transport.opponentBinding?.username===j.opponent.username&&transport.opponentBinding.version===j.opponent.version,'rejection-opponent');
    const logs=transport.requests.filter(x=>x.suffix!=='');
    need(logs.length>0&&logs.length<=4&&logs.every(x=>/^\/log\/\d+$/.test(x.suffix)&&
        isDeepStrictEqual(x.validation.buildIds,[v.build])),'rejection-log-build');
    const metadataRows=transport.requests.filter(x=>x.suffix==='');need(metadataRows.length===1,'rejection-metadata');
    const metadataRow=metadataRows[0];need(/^[A-Za-z0-9._-]{1,128}$/.test(metadataRow.file),'rejection-metadata-path');
    const metadataFile=path.join(out,'source',metadataRow.file);pin(metadataFile,metadataRow.sha256);
    const metadata=read(metadataFile),game=metadata.game?.game;
    need(metadata.game?._id===j.matchId&&game?._id===j.matchId&&metadata.game.arena===p.arenaId&&
        metadata.game.user===p.account.id,'rejection-metadata-identity');
    const own=identity.players.filter(x=>x.userId===p.account.id);need(own.length===1,'rejection-account');
    const outcome=metadataOutcome(game,own[0].codeId);need(outcome===j.terminalUI.result,'rejection-outcome');
    const report=read(path.join(out,'review/report.json')),last=Math.min(150,identity.duration-1),ticks=Array.from({length:last},(_,i)=>i+1);
    const coverage=report.extraction?.coverage;
    need(report.status==='extracted'&&report.identification?.replayId===j.matchId&&report.buildVerification?.status==='matching'&&
        report.buildVerification.observed.length>0&&report.buildVerification.observed.every(x=>x.buildId===v.build)&&
        report.extraction.status==='complete'&&report.extraction.firstTick===1&&report.extraction.lastTick===last&&
        report.extraction.sha256===stages.review.outputs[prefix+'review/observations.json'],'rejection-extraction');
    need(Array.isArray(report.responses)&&report.responses.length>0&&report.responses.every(x=>logs.some(r=>r.sha256===x.sha256)),'rejection-response-binding');
    for(const errors of [report.extraction.gaps,report.extraction.conflicts,...['missingClosures','gaps','conflicts','correlationIssues'].map(k=>coverage?.[k])])same(errors,[],'rejection-coverage');
    same(coverage.completeTicks,ticks,'rejection-coverage');
    const metricsFile=path.join(out,'metrics.json'),metrics=read(metricsFile),logFile=path.join(dir,'audit-opening.log'),log=bytes(logFile).toString('utf8');
    need(log.endsWith('\noperation failed\n'),'rejection-failure-log');
    const summary=JSON.parse(log.slice(0,-'\noperation failed\n'.length));
    const keys=['matchId','diagnosticTicks','trace','issues','observableAcceptance','ownedSteps','stepOutcomes','ordinaryCpuMaxMs','flagChanges'];
    same(summary,Object.fromEntries(keys.map(k=>[k,metrics[k]])),'rejection-completed-summary');
    need(metrics.matchId===j.matchId&&metrics.build==='matching'&&metrics.observableAcceptance===false&&
        Array.isArray(metrics.issues)&&metrics.issues.length>0&&metrics.issues.every(x=>{
            if(!Array.isArray(x)||x.length!==2)return false;
            if(Number.isInteger(x[0])&&x[0]>=1&&x[0]<=last&&typeof x[1]==='string'&&x[1].length>0)return true;
            if(x[0]!=='ordinary-CPU-threshold'||!Array.isArray(x[1])||!x[1].length)return false;
            return metrics.issues.filter(i=>Array.isArray(i)&&i[0]==='ordinary-CPU-threshold').length===1&&
                x[1].every((t,i,a)=>Number.isInteger(t)&&t>=1&&t<=last&&(!i||t>a[i-1]))&&
                isDeepStrictEqual(x[1],metrics.cpuThresholdBreaches)&&
                Number.isFinite(metrics.ordinaryCpuLimitMs)&&metrics.ordinaryCpuLimitMs>0&&
                Number.isFinite(metrics.ordinaryCpuMaxMs)&&metrics.ordinaryCpuMaxMs>=.8*metrics.ordinaryCpuLimitMs&&
                metrics.ordinaryCpuMaxMs>=p.gates.cpuStopMs;
        })&&
        metrics.diagnosticTicks===last&&metrics.interiorCoverage==='complete'&&
        Array.isArray(metrics.rows)&&metrics.rows.length===last&&metrics.rows.every((r,i)=>r.tick===i+1)&&
        Number.isFinite(metrics.ordinaryCpuMaxMs)&&metrics.ordinaryCpuMaxMs>=0&&
        metrics.mapChecksum===read(path.join(out,'map-check.json')).checksum,'rejection-negative-audit');
    const review={matchId:j.matchId,build:v.build,metadataResult:outcome,opponentBinding:transport.opponentBinding,
        valid:false,issues:metrics.issues,cpuMaxMs:metrics.ordinaryCpuMaxMs,passagePlannedTicks:null,bufferedGroupTicks:null,
        map:metrics.mapChecksum,ownSide:identity.ownSlot,diagnosticTicks:last,
        unknownChecks:['tail-audit','healing-audit','full-window-cpu','candidate-exercise'],
        disposition:'complete-opening-audit-rejected; remaining audits not run',evidence:path.relative(root,dir)};
    const bindings=Object.fromEntries(['stages.json','manifest.json','execution-record.json','audit-opening.log',prefix+'metrics.json',prefix+'transport.json',prefix+'review/report.json',prefix+'map-check.json'].map(f=>[f,hash(bytes(path.join(dir,f)))]));
    bindings[prefix+'source/'+metadataRow.file]=metadataRow.sha256;
    const resolutionFile=path.join(dir,'rejection-resolution.json');
    const resolverSha256=hash(bytes(fileURLToPath(import.meta.url)));
    if(fs.existsSync(resolutionFile)){
        const old=read(resolutionFile);need(old.schemaVersion===1&&old.kind==='negative-only-opening-audit-disposition'&&old.resolverSha256===resolverSha256,'rejection-resolution-changed');
        same(old.bindings,bindings,'rejection-resolution-changed');same(old.review,review,'rejection-resolution-changed');
    }else publish(resolutionFile,json({schemaVersion:1,kind:'negative-only-opening-audit-disposition',createdAt:new Date().toISOString(),
        resolverSha256,bindings,review,
        limits:'Original failed stage intent/log and acceptance remain unchanged. No execution/GET retry; unrun checks unknown. Raw captures/observations were not reopened.'}));
    return review;
}

if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
    try{
        const[root,job,...extra]=process.argv.slice(2);need(root&&job&&!extra.length,'Usage: arena-evaluation-rejection.js SESSION JOB');
        const {command}=await import('./arena-evaluation.js');
        console.log(JSON.stringify(await command(root,{type:'collect',job},{collect:resolveRejectedAudit}),null,2));
    }catch(error){console.error(error.message);process.exitCode=1;}
}
