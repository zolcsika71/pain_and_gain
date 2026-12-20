#!/usr/bin/env node
// Foreground Codex owns UI/engineering decisions. This finite controller owns
// durable evaluation transitions, shared-client admission and fixed collection.
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {publish,readResident,resident,acquireWriter} from './retrieval-files.js';
import {verifyBuildId} from './build-id.js';

export const evaluationDefaults=Object.freeze({hours:4,games:30,candidates:3,failedStarts:2,retries:0,operationMs:300000});
const need=(v,message)=>{if(!v)throw Error(message);};
const hash=b=>createHash('sha256').update(b).digest('hex');
const json=x=>Buffer.from(JSON.stringify(x,null,2)+'\n');
const read=f=>{need(resident(f).size<=1048576,'control-size');return JSON.parse(readResident(f));};
const id=x=>typeof x==='string'&&/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,63}$/.test(x);
const commandEvents=new Set(['status','close','prepare','reserve','terminal','failed-start','restored','decide','collect']);
export function validatePlan(p){
    need(p?.schemaVersion===1&&id(p.id)&&typeof p.authority==='string'&&p.authority.trim(),'plan-identity');
    need(p.mode===undefined||['comparison','diagnostic'].includes(p.mode),'plan-mode');
    const diagnostic=p.mode==='diagnostic';
    need(path.isAbsolute(p.repository)&&path.isAbsolute(p.clientControl)&&path.isAbsolute(p.originalSource),'plan-paths');
    const l=p.limits;
    for(const k of Object.keys(evaluationDefaults))need(typeof l?.[k]==='number'&&Number.isFinite(l[k])&&l[k]>=0,'plan-limits');
    need(l.hours>0&&l.hours<=4&&Number.isInteger(l.games)&&l.games>=(diagnostic?1:2)&&l.games<=30&&
        Number.isInteger(l.candidates)&&(diagnostic?l.candidates===0:l.candidates>=1&&l.candidates<=3)&&Number.isInteger(l.failedStarts)&&
        l.failedStarts<=l.games&&Number.isInteger(l.retries)&&l.retries<=l.games&&l.operationMs>0&&l.operationMs<=300000,'plan-limits');
    need(p.variants&&p.variants.baseline&&Object.keys(p.variants).length>=(diagnostic?1:2)&&Object.keys(p.variants).length<=l.candidates+1,'plan-candidates');
    for(const[name,v]of Object.entries(p.variants))need(id(name)&&path.isAbsolute(v.workspace)&&/^[a-f0-9]{64}$/.test(v.build)&&
        v.pins&&Object.keys(v.pins).length<=100,'variant-binding');
    need(Array.isArray(p.jobs)&&p.jobs.length>=(diagnostic?1:2)&&p.jobs.length<=l.games,'plan-jobs');
    const seen=new Set();
    for(const j of p.jobs){need(id(j.id)&&!seen.has(j.id)&&Object.hasOwn(p.variants,j.variant)&&
        typeof j.opponent?.username==='string'&&j.opponent.username.length>0&&
        (j.opponent.version===null||Number.isInteger(j.opponent.version)&&j.opponent.version>=1),'plan-job');seen.add(j.id);}
    need(p.jobs.some(j=>j.variant==='baseline')&&(diagnostic||p.jobs.some(j=>j.variant!=='baseline')),'comparison-required');
    need(p.adapter&&Object.keys(p.adapter.executionHelpers??{}).length===6&&p.guardInspector&&Array.isArray(p.guardRegistries)&&p.guardRegistries.length<=16,'plan-adapter');
    need(diagnostic?p.adapter.diagnosticMiddle===true:p.adapter.diagnosticMiddle===undefined,'plan-diagnostic-middle');
    need(Number.isFinite(Date.parse(p.startedAt))&&(diagnostic?
        p.gates&&Object.keys(p.gates).sort().join(',')==='cpuStopMs,requireExercise'&&p.gates.requireExercise===false:
        Number.isInteger(p.gates?.minimumOpponents)&&p.gates.minimumOpponents>=2&&
        Number.isInteger(p.gates.minimumPerArm)&&p.gates.minimumPerArm>=1&&typeof p.gates.requireExercise==='boolean')&&
        Number.isFinite(p.gates.cpuStopMs)&&p.gates.cpuStopMs>0&&p.gates.cpuStopMs<=80,'plan-gates');
    need(p.gates.exerciseField===undefined||['passagePlannedTicks','bufferedGroupTicks','ownedTargetTravelTicks','urgentPairHandoffTicks','quietRangedConstraintTicks','occupiedFlagApproachTicks','scoutTwoStepRetentionTicks','armyFieldTicks','quietHealerEscapeHoldTicks','unsupportedEscapeRejoinTicks','unarmedContestApproachTicks','openingCohortTicks'].includes(p.gates.exerciseField),'plan-exercise-field');
    need(p.gates.requireTotalWinImprovement===undefined||typeof p.gates.requireTotalWinImprovement==='boolean','plan-total-win-gate');
    need(p.gates.cpuImprovement===undefined||p.gates.cpuImprovement&&typeof p.gates.cpuImprovement==='object'&&!Array.isArray(p.gates.cpuImprovement)&&Object.keys(p.gates.cpuImprovement).length===1&&Object.hasOwn(p.gates.cpuImprovement,'medianMaxRatio')&&Number.isFinite(p.gates.cpuImprovement.medianMaxRatio)&&p.gates.cpuImprovement.medianMaxRatio>0&&p.gates.cpuImprovement.medianMaxRatio<=1,'plan-cpu-improvement-gate');
    return p;
}
export function initialState(p,now){
    validatePlan(p);
    return {schemaVersion:1,planHash:hash(json(p)),createdAt:now,deadline:now+p.limits.hours*3600000,
        attempts:0,failedStarts:0,retries:0,current:null,sourceRestored:true,opponents:{},decisions:{},
        jobs:p.jobs.map(j=>({...j,phase:'ready'}))};
}
const allCandidatesRejected=(p,s)=>{const candidates=Object.keys(p.variants).filter(v=>v!=='baseline');return candidates.length>0&&candidates.every(v=>s.decisions[v]?.decision==='reject');};
export function transition(input,event,p,now){
    const s=structuredClone(input),j=s.jobs.find(j=>j.id===event.job);
    const stamp=()=>new Date(now).toISOString();
    if(['prepare','reserve'].includes(event.type))need(!s.jobs.some(x=>x.review?.valid===false&&
        (x.variant==='baseline'||s.decisions[x.variant]?.decision!=='reject')),'failed-acceptance-needs-decision');
    if(event.type==='prepare'){
        need(!allCandidatesRejected(p,s),'comparison-rejected');
        need(now<s.deadline&&s.attempts<p.limits.games,'session-budget');
        need(!s.current&&s.sourceRestored&&j?.phase==='ready'&&s.decisions[j.variant]?.decision!=='reject','prepare-phase');
        s.prepared=j.id;s.current=j.id;s.sourceRestored=false;j.phase='selecting';
    }else if(event.type==='reserve'){
        need(now<s.deadline,'session-expired');need(s.attempts<p.limits.games,'game-limit');
        need(s.failedStarts<p.limits.failedStarts||s.failedStarts===0,'failed-start-limit');
        need(s.current===j?.id&&j.phase==='selecting'&&s.prepared===j.id,'reconcile-current-operation');
        need(!s.decisions[j.variant]||s.decisions[j.variant].decision!=='reject','candidate-rejected');
        need(event.source===path.join(p.variants[j.variant].workspace,'src'),'selected-source-mismatch');
        need(event.opponent?.username===j.opponent.username&&event.opponent.version===j.opponent.version,'selected-opponent-mismatch');
        need(typeof event.observation==='string'&&event.observation.trim(),'ui-observation-required');
        if(event.retryOf){need(s.retries<p.limits.retries&&s.jobs.some(x=>x.id===event.retryOf&&x.phase==='failed-start'),'retry-limit');s.retries++;}
        s.attempts++;s.current=j.id;s.sourceRestored=false;
        Object.assign(j,{phase:'launch-intent',source:event.source,selectionObservation:event.observation,intentAt:stamp(),retryOf:event.retryOf??null});
    }else if(event.type==='terminal'){
        need(s.current===j?.id&&j.phase==='launch-intent','terminal-phase');
        need(/^[a-f0-9]{24}$/.test(event.matchId)&&!s.jobs.some(x=>x.matchId===event.matchId),'match-identity');
        need(['Victory','Defeat','Draw'].includes(event.result)&&Number.isInteger(event.ticks)&&event.ticks>=2&&event.ticks<=2000,'terminal-observation');
        Object.assign(j,{phase:'terminal',matchId:event.matchId,terminalUI:{result:event.result,ticks:event.ticks},terminalAt:stamp()});
    }else if(event.type==='failed-start'){
        need(s.current===j?.id&&j.phase==='launch-intent'&&typeof event.reason==='string'&&event.reason.trim(),'failure-phase');
        s.failedStarts++;Object.assign(j,{phase:'failed-start',failure:event.reason});
    }else if(event.type==='restored'){
        need(s.current===j?.id&&['selecting','terminal','failed-start','launch-intent','collecting'].includes(j.phase),'restore-phase');
        need(event.source===p.originalSource&&typeof event.observation==='string'&&event.observation.trim(),'restoration-proof');
        s.sourceRestored=true;j.restoreObservation=event.observation;j.restoredAt=stamp();
        if(j.phase==='failed-start')s.current=null;
        if(j.phase==='selecting'){j.phase='ready';s.current=null;s.prepared=null;}
        // An ambiguous launch remains current even after restoration: no retry.
    }else if(event.type==='collecting'){
        need(s.current===j?.id&&s.sourceRestored&&['terminal','collecting'].includes(j.phase),'collection-phase');j.phase='collecting';
    }else if(event.type==='reviewed'){
        need(s.current===j?.id&&j.phase==='collecting'&&s.sourceRestored,'review-phase');
        const v=event.review;need(v&&v.matchId===j.matchId&&v.build===p.variants[j.variant].build&&typeof v.valid==='boolean','review-binding');
        need(v.metadataResult===j.terminalUI.result,'terminal-result-mismatch');
        const key=JSON.stringify(j.opponent),old=s.opponents[key];
        need(!old||JSON.stringify(old)===JSON.stringify(v.opponentBinding),'opponent-code-changed');s.opponents[key]=v.opponentBinding;
        j.phase='reviewed';j.review=v;j.reviewedAt=stamp();s.current=null;
    }else if(event.type==='decide'){
        need(p.mode!=='diagnostic','diagnostic-no-decision');
        need(event.variant!=='baseline'&&Object.hasOwn(p.variants,event.variant)&&!s.current&&s.sourceRestored,'decision-phase');
        need(['retain','reject','inconclusive'].includes(event.decision)&&typeof event.reason==='string'&&event.reason.trim(),'decision-required');
        const rows=s.jobs.filter(x=>x.variant===event.variant&&x.phase==='reviewed');need(rows.length>0,'no-candidate-evidence');
        need(event.decision!=='retain'||rows.every(x=>x.review.valid),'failed-acceptance');
        const evidence=evaluateCandidate(p,s,event.variant);
        if(event.decision==='retain')need(evidence.eligible,'evidence-gate: '+evidence.reason);
        s.decisions[event.variant]={decision:event.decision,reason:event.reason,evidence,at:stamp()};
    }else throw Error('unknown-transition');
    return s;
}
export function evaluateCandidate(p,s,variant){
    if(p.mode==='diagnostic')return {eligible:false,reason:'diagnostic-only'};
    const rows=s.jobs.filter(j=>j.variant===variant||j.variant==='baseline');
    if(rows.some(j=>j.phase!=='reviewed'))return {eligible:false,reason:'comparison-incomplete'};
    if(rows.some(j=>!j.review.valid))return {eligible:false,reason:'invalid-evidence'};
    const opponents=[...new Set(rows.filter(j=>j.variant===variant).map(j=>JSON.stringify(j.opponent)))];
    if(opponents.length<p.gates.minimumOpponents)return {eligible:false,reason:'opponent-coverage'};
    if(p.gates.cpuImprovement&&rows.some(j=>j.variant==='baseline'&&!opponents.includes(JSON.stringify(j.opponent))))return {eligible:false,reason:'unmatched-cpu-opponent'};
    for(const o of opponents){
        const a=rows.filter(j=>j.variant==='baseline'&&JSON.stringify(j.opponent)===o),b=rows.filter(j=>j.variant===variant&&JSON.stringify(j.opponent)===o);
        const minimum=p.gates.cpuImprovement?p.gates.minimumPerArm:b.some(j=>j.role==='validation')?1:p.gates.minimumPerArm;
        if(a.length<minimum||b.length<minimum)return {eligible:false,reason:'sample-size'};
        if(p.gates.requireTotalWinImprovement&&a.length!==b.length)return {eligible:false,reason:'unbalanced-win-comparison'};
        if(p.gates.cpuImprovement&&a.length!==b.length)return {eligible:false,reason:'unbalanced-cpu-comparison'};
        const rate=xs=>xs.filter(j=>j.review.metadataResult==='Victory').length/xs.length;
        if(rate(b)<rate(a))return {eligible:false,reason:'observed-win-rate-regression',opponent:JSON.parse(o)};
    }
    if(p.gates.requireTotalWinImprovement){
        const wins=variantName=>rows.filter(j=>j.variant===variantName&&j.review.metadataResult==='Victory').length;
        if(wins(variant)<=wins('baseline'))return {eligible:false,reason:'no-total-win-improvement'};
    }
    let cpuEvidence;
    if(p.gates.cpuImprovement){
        if(rows.some(j=>!Number.isFinite(j.review.cpuMaxMs)||j.review.cpuMaxMs<=0||j.review.cpuMaxMs>=p.gates.cpuStopMs))return {eligible:false,reason:'cpu-metrics-missing-or-invalid'};
        const summary=name=>{const xs=rows.filter(j=>j.variant===name).map(j=>j.review.cpuMaxMs).sort((a,b)=>a-b),m=Math.floor(xs.length/2);return {samples:xs.length,medianMs:xs.length%2?xs[m]:(xs[m-1]+xs[m])/2,maximumMs:xs.at(-1)};};
        cpuEvidence={baseline:summary('baseline'),candidate:summary(variant),requiredMedianRatio:p.gates.cpuImprovement.medianMaxRatio};
        if(cpuEvidence.candidate.medianMs>p.gates.cpuImprovement.medianMaxRatio*cpuEvidence.baseline.medianMs)return {eligible:false,reason:'cpu-median-improvement-not-met',cpuEvidence};
        if(cpuEvidence.candidate.maximumMs>cpuEvidence.baseline.maximumMs)return {eligible:false,reason:'cpu-maximum-regression',cpuEvidence};
    }
    const exerciseField=p.gates.exerciseField??'passagePlannedTicks';
    if(p.gates.requireExercise&& !rows.some(j=>j.variant===variant&&Number.isInteger(j.review[exerciseField])&&j.review[exerciseField]>0))return {eligible:false,reason:'candidate-unexercised'};
    return {eligible:true,reason:'predeclared-observational-gates-met',limitation:'Small samples and uncontrolled maps/sides do not prove superiority.',...(cpuEvidence?{cpuEvidence}:{})};
}
export function sessionReport(p,s,now=Date.now()){
    const coverage={};
    for(const j of s.jobs){const key=JSON.stringify([j.variant,j.opponent]);const r=coverage[key]??={variant:j.variant,opponent:j.opponent,valid:0,wins:0,losses:0,draws:0,invalid:0};
        if(j.phase==='reviewed'){if(!j.review.valid)r.invalid++;else{r.valid++;r[{Victory:'wins',Defeat:'losses',Draw:'draws'}[j.review.metadataResult]]++;}}}
    const pending=s.jobs.filter(j=>j.phase==='ready'&&s.decisions[j.variant]?.decision!=='reject');
    return {session:p.id,deadline:new Date(s.deadline).toISOString(),expired:now>=s.deadline,attempts:s.attempts,
        failedStarts:s.failedStarts,retries:s.retries,current:s.current,sourceRestored:s.sourceRestored,
        next:s.current?'reconcile '+s.current:allCandidatesRejected(p,s)?'comparison-rejected':now>=s.deadline?'budget-exhausted':p.mode==='diagnostic'&&s.jobs.some(j=>j.review?.valid===false)?'diagnostics-invalid':pending[0]?.id??(p.mode==='diagnostic'?'diagnostics-complete':'comparison-complete'),coverage:Object.values(coverage),decisions:s.decisions,...(p.mode==='diagnostic'?{mode:'diagnostic'}:{})};
}
function verifyPins(root,pins){
    for(const[f,pin]of Object.entries(pins)){const file=path.resolve(root,f);need(file===root||file.startsWith(root+'/'),'pin-path');need(hash(readResident(file))===pin,'changed-pin: '+f);}
}
function switchProfile(v,trial){
    verifyPins(v.profiles,v.profilePins);verifyPins(v.inactive,v.inactiveProfilePins);
    for(const[f,pin]of Object.entries(v.pins)){
        const current=hash(readResident(path.join(v.workspace,f)));
        need(current===pin||['src/config.js','src/debug/build-id.js'].includes(f)&&current===v.inactivePins[f],'changed-variant');
    }
    const source=trial?v.profiles:v.inactive;
    for(const f of ['src/config.js','src/debug/build-id.js']){
        const target=path.join(v.workspace,f),mode=fs.statSync(target).mode&0o777;
        publish(target,readResident(path.join(source,f)),true);
        fs.chmodSync(target,mode);
    }
    verifyPins(v.workspace,trial?v.pins:v.inactivePins);
    need(verifyBuildId(v.workspace)===(trial?v.build:v.inactiveBuild),'switched-build-mismatch');
}
async function guards(p){
    for(const[f,pin]of Object.entries(p.guardInspector.pins))need(hash(readResident(f))===pin,'guard-changed');
    const {inspectRegistries}=await import(p.guardInspector.module);
    inspectRegistries(p.repository,p.guardRegistries);
}
export async function command(root,event,{now=Date.now(),collect=null,guard=guards}={}){
    root=fs.realpathSync(root);const release=await acquireWriter(root);
    try{
        const p=validatePlan(read(path.join(root,'plan.json'))),file=path.join(root,'state.json');let s=read(file);
        need(s.planHash===hash(json(p)),'plan-changed');
        need(event&&commandEvents.has(event.type),'unknown-command');
        if(event.type==='status')return sessionReport(p,s,now);
        // Validate before publishing ownership or changing profiles. Derived
        // collection/review transitions are reachable only through the collector.
        if(event.type==='collect')need(typeof collect==='function','collector-not-configured');
        const next=event.type==='close'?null:transition(s,event.type==='collect'?{type:'collecting',job:event.job}:event,p,now);
        if(event.type==='close')need(!s.current&&s.sourceRestored,'restoration-or-reconciliation-required');
        verifyPins(p.repository,p.workflowPins);
        await guard(p);
        const control=fs.realpathSync(p.clientControl),clientRelease=await acquireWriter(control);
        try{
            const ownerFile=path.join(control,'owner.json'),owner=fs.existsSync(ownerFile)?read(ownerFile):null;
            need(!owner?.session||owner.session===root&&owner.planHash===s.planHash,'client-owned-by-another-session');
            if(event.type==='close'){
                verifyPins(p.originalSource,p.originalPins);for(const v of Object.values(p.variants))switchProfile(v,false);
                publish(ownerFile,json({session:null,releasedSession:root,at:new Date(now).toISOString()}),true);
                return sessionReport(p,s,now);
            }
            if(event.type==='reserve'){
                const job=s.jobs.find(j=>j.id===event.job);need(job,'unknown-job');const v=p.variants[job.variant];
                verifyPins(v.workspace,v.pins);need(verifyBuildId(v.workspace)===v.build,'build-mismatch');verifyPins(p.originalSource,p.originalPins);
            }
            if(event.type==='prepare'){
                const v=p.variants[s.jobs.find(j=>j.id===event.job).variant];
                switchProfile(v,true);
            }
            if(event.type==='restored')verifyPins(p.originalSource,p.originalPins);
            publish(ownerFile,json({session:root,planHash:s.planHash,at:new Date(now).toISOString()}),true);
            if(event.type==='collect'){
                s=next;publish(file,json(s),true);
                const review=await collect(root,p,s.jobs.find(j=>j.id===event.job));
                s=transition(s,{type:'reviewed',job:event.job,review},p,Date.now());
            }else{
                if(event.type==='restored'){
                    const v=p.variants[s.jobs.find(j=>j.id===event.job).variant];
                    switchProfile(v,false);
                }
                s=next;
            }
            publish(file,json(s),true);publish(path.join(root,'report.json'),json(sessionReport(p,s,now)),true);
            return sessionReport(p,s,now);
        }finally{await clientRelease();}
    }finally{await release();}
}
export async function initialize(root,p,now=Date.now(),guard=guards){
    validatePlan(p);need(fs.realpathSync(root)===root,'session-alias');
    const release=await acquireWriter(root);
    try{
        const f=path.join(root,'plan.json');
        if(fs.existsSync(f)){
            need(hash(readResident(f))===hash(json(p)),'existing-plan-mismatch');
            if(!fs.existsSync(path.join(root,'state.json')))publish(path.join(root,'state.json'),json(initialState(p,Date.parse(p.startedAt))));
            return commandAfterInit(root,p);
        }
        await guard(p);
        for(const v of Object.values(p.variants)){verifyPins(v.workspace,v.inactivePins);verifyPins(v.profiles,v.profilePins);verifyPins(v.inactive,v.inactiveProfilePins);}
        verifyPins(p.repository,p.workflowPins);verifyPins(p.originalSource,p.originalPins);
        const s=initialState(p,Date.parse(p.startedAt));publish(f,json(p));publish(path.join(root,'state.json'),json(s));
        return sessionReport(p,s,now);
    }finally{await release();}
}
function commandAfterInit(root,p){const s=read(path.join(root,'state.json'));need(s.planHash===hash(json(p)),'plan-changed');return sessionReport(p,s);}

if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
    try{
        const [verb,root,arg]=process.argv.slice(2);let result;
        if(verb==='init')result=await initialize(fs.realpathSync(root),read(arg));
        else if(['status','close'].includes(verb))result=await command(root,{type:verb});
        else if(verb==='event')result=await command(root,read(arg));
        else if(verb==='collect'){
            const {collectEvaluationJob}=await import('./arena-evaluation-adapter.js');
            result=await command(root,{type:'collect',job:arg},{collect:collectEvaluationJob});
        }else throw Error('Usage: arena-evaluation.js init ROOT PLAN | status ROOT | event ROOT EVENT | collect ROOT JOB | close ROOT');
        console.log(JSON.stringify(result,null,2));
    }catch(error){console.error(error.message);process.exitCode=1;}
}
