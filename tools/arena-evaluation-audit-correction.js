// Explicit, reviewed correction of one stopped pre-pair audit. Never launches
// a game or runs a collector. Every replacement is bound to retained old/new bytes.
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {isDeepStrictEqual} from 'node:util';
import {fileURLToPath} from 'node:url';
import {readResident,publish,acquireWriter} from './retrieval-files.js';
import {validatePlan} from './arena-evaluation.js';

const need=(v,m)=>{if(!v)throw Error(m);};
const hash=b=>createHash('sha256').update(b).digest('hex');
const json=x=>Buffer.from(JSON.stringify(x,null,2)+'\n');
const same=(a,b,m)=>need(isDeepStrictEqual(a,b),m);
const kinds=['plan','state','owner','manifest','execution','stages','runner','auditor'];
const legacyBuild='75f9a90b272de0c1f24b9112e17635510385c5ee9eae802df6ce9f1a51bc8b36';
const auditFiles=['tools/arena-evaluation-audit.py','tools/arena-evaluation-adapter.js',
    'tools/arena-evaluation-review.py','tools/arena-evaluation-audit-correction.js'];

export function validateAuditCorrection(c,data){
    need(c.schemaVersion===1&&c.kind==='exact-build-pair-audit-correction'&&typeof c.reason==='string'&&c.reason.trim(),'correction-identity');
    same(Object.keys(c.changes).sort(),kinds.slice().sort(),'correction-files');
    const old=data.plan.before,p=data.plan.after,s=data.state.before;
    validatePlan(old);validatePlan(p);
    const normalized=structuredClone(p);
    normalized.workflowPins=old.workflowPins;
    for(const k of ['executionRoot','executionHelpers','reviewHelpers','legacyReviewSlot']){
        if(Object.hasOwn(old.adapter,k))normalized.adapter[k]=old.adapter[k];else delete normalized.adapter[k];
    }
    same(normalized,old,'correction-plan-scope');
    same(Object.fromEntries(Object.entries(p.workflowPins).filter(([f])=>!auditFiles.includes(f))),
        Object.fromEntries(Object.entries(old.workflowPins).filter(([f])=>!auditFiles.includes(f))),'correction-workflow-scope');
    need(auditFiles.every(f=>/^[a-f0-9]{64}$/.test(p.workflowPins[f])),'correction-workflow-pins');
    const oldRunner=path.join(old.adapter.executionRoot,'review-slot.py');
    same(p.adapter.reviewHelpers,{...old.adapter.reviewHelpers,[oldRunner]:old.adapter.executionHelpers['review-slot.py']},'correction-helper-scope');
    need(p.adapter.legacyReviewSlot===oldRunner,'correction-legacy-runner');
    same({...p.adapter.executionHelpers,'review-slot.py':old.adapter.executionHelpers['review-slot.py']},old.adapter.executionHelpers,'correction-executor-scope');
    need(p.adapter.executionHelpers['review-slot.py']===p.workflowPins['tools/arena-evaluation-review.py'],'correction-runner-binding');
    need(s.planHash===c.changes.plan.beforeHash&&s.current===c.job&&s.sourceRestored,'correction-operation');
    const j=s.jobs.find(x=>x.id===c.job);
    need(j?.phase==='collecting'&&p.variants[j.variant].build===legacyBuild,'correction-legacy-job');
    const v=p.variants[j.variant],ex=data.execution.before,slot=ex.slots?.[0];
    need(ex.manifestSha256===c.changes.manifest.beforeHash&&ex.starts===1&&ex.slots.length===1&&
        slot.replayId===j.matchId&&slot.expectedBuild===v.build&&slot.phase==='inactive-awaiting-independent-review','correction-job-binding');
    same(slot.terminalUI,j.terminalUI,'correction-outcome-binding');
    need(data.manifest.before.workspace===v.workspace&&data.manifest.before.originalSource===p.originalSource,'correction-source-binding');
    same(data.manifest.before.trialBindings,v.pins,'correction-runtime-binding');
    same(data.manifest.before.runtimeBindings,v.inactivePins,'correction-inactive-binding');
    same(data.state.after,{...s,planHash:c.changes.plan.afterHash},'correction-state-scope');
    need(data.owner.before.session===c.session&&data.owner.before.planHash===s.planHash,'correction-owner');
    same(data.owner.after,{...data.owner.before,planHash:c.changes.plan.afterHash},'correction-owner-scope');
    const manifest=structuredClone(data.manifest.before);
    manifest.legacyReviewSlot=oldRunner;
    manifest.reviewHelpers[oldRunner]=old.adapter.executionHelpers['review-slot.py'];
    manifest.reviewHelpers[path.join(c.session,'jobs',c.job,'audit-melee-travel.py')]=p.workflowPins['tools/arena-evaluation-audit.py'];
    same(data.manifest.after,manifest,'correction-manifest-scope');
    same(data.execution.after,{...data.execution.before,manifestSha256:c.changes.manifest.afterHash},'correction-execution-scope');
    const stages=structuredClone(data.stages.before),failed=stages['audit-opening'];
    need(failed?.intent&&!failed.completed&&!stages['audit-tail']&&!stages['audit-healing'],'correction-stage');
    delete stages['audit-opening'];
    stages['audit-opening-contract-rejection']={...failed,archive:c.archive,originalLogHash:c.evidence.log.sha256,originalMetricsHash:c.evidence.metrics.sha256};
    same(data.stages.after,stages,'correction-stage-scope');
    need(c.changes.runner.afterHash===p.adapter.executionHelpers['review-slot.py']&&
        c.changes.auditor.afterHash===p.workflowPins['tools/arena-evaluation-audit.py'],'correction-copied-helper');
    return p;
}

export async function applyAuditCorrection(archive,{checkpoint=()=>{}}={}){
    archive=fs.realpathSync(archive);
    const read=f=>JSON.parse(readResident(f)),c=read(path.join(archive,'correction.json'));
    need(c.archive===archive&&fs.realpathSync(c.session)===c.session,'correction-path');
    const data={},buffers={};
    for(const k of kinds){
        const change=c.changes[k];need(change,'correction-file-missing');buffers[k]={};
        for(const side of ['before','after']){
            const f=path.join(archive,k+'.'+side),b=readResident(f);
            need(hash(b)===change[side+'Hash'],'correction-archive-pin');buffers[k][side]=b;
        }
        if(!['runner','auditor'].includes(k))data[k]=Object.fromEntries(Object.entries(buffers[k]).map(([side,b])=>[side,JSON.parse(b)]));
    }
    const p=validateAuditCorrection(c,data),job=path.join(c.session,'jobs',c.job);
    const targets={plan:path.join(c.session,'plan.json'),state:path.join(c.session,'state.json'),owner:path.join(p.clientControl,'owner.json'),
        manifest:path.join(job,'manifest.json'),execution:path.join(job,'execution-record.json'),stages:path.join(job,'stages.json'),
        runner:path.join(job,'execution/review-slot.py'),auditor:path.join(job,'audit-melee-travel.py')};
    for(const k of kinds)need(c.changes[k].target===targets[k],'correction-target');
    for(const item of Object.values(c.evidence))need(hash(readResident(path.join(archive,item.file)))===item.sha256,'correction-evidence-pin');
    const metrics=read(path.join(archive,c.evidence.metrics.file));
    const currentJob=data.state.before.jobs.find(j=>j.id===c.job);
    need(metrics.matchId===currentJob.matchId&&metrics.build==='matching'&&metrics.diagnosticTicks===150&&
        metrics.observableAcceptance===false&&metrics.issues.length===150&&metrics.issues.every(([t,k],i)=>t===i+1&&k==='pair-shape'),'correction-original-rejection');
    const release=await acquireWriter(c.session);
    try{
        const clientRelease=await acquireWriter(p.clientControl);
        try{
            for(const [f,h]of Object.entries(p.guardInspector.pins))need(hash(readResident(f))===h,'correction-guard-pin');
            const {inspectRegistries}=await import(p.guardInspector.module);inspectRegistries(p.repository,p.guardRegistries);
            for(const [f,h]of Object.entries(c.retainedBindings))need(hash(readResident(f))===h,'correction-retained-pin');
            for(const [f,h]of Object.entries(p.workflowPins))need(hash(readResident(path.join(p.repository,f)))===h,'correction-workflow-pin');
            for(const [f,h]of Object.entries(p.originalPins)){
                const source=path.join(p.originalSource,f);need(hash(readResident(source))===h,'correction-original-pin');
                need((fs.statSync(source).mode&0o777)===p.originalModes[f],'correction-original-mode');
            }
            for(const v of Object.values(p.variants))for(const [f,h]of Object.entries(v.inactivePins))need(hash(readResident(path.join(v.workspace,f)))===h,'correction-runtime-pin');
            // Admit only the two recorded states after an interrupted replacement.
            for(const k of kinds){const h=hash(readResident(targets[k]));need([c.changes[k].beforeHash,c.changes[k].afterHash].includes(h),'correction-current-pin');}
            for(const k of kinds){
                if(hash(readResident(targets[k]))!==c.changes[k].afterHash)publish(targets[k],buffers[k].after,true);
                checkpoint(k);
            }
            const result={kind:c.kind,correctionHash:hash(readResident(path.join(archive,'correction.json'))),
                beforePlanHash:c.changes.plan.beforeHash,afterPlanHash:c.changes.plan.afterHash,job:c.job,
                result:'audit-contract-corrected; resume original collect with retained stages; no game or HTTP executed'};
            const receipt=path.join(archive,'applied.json');
            if(fs.existsSync(receipt))same(read(receipt),result,'correction-receipt-changed');else publish(receipt,json(result));
            return result;
        }finally{await clientRelease();}
    }finally{await release();}
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
    try{need(process.argv.length===3,'Usage: arena-evaluation-audit-correction.js ARCHIVE');console.log(JSON.stringify(await applyAuditCorrection(process.argv[2]),null,2));}
    catch(error){console.error(error.message);process.exitCode=1;}
}
