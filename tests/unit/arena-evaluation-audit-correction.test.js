// Generated control documents only. No client, network or historical payload.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {applyAuditCorrection,validateAuditCorrection} from '../../tools/arena-evaluation-audit-correction.js';
import {evaluationDefaults} from '../../tools/arena-evaluation.js';
const hash=b=>createHash('sha256').update(b).digest('hex'),json=x=>Buffer.from(JSON.stringify(x,null,2)+'\n');
function fixture(t){
 const root=fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(),'audit-correction-')));t.after(()=>fs.rmSync(root,{recursive:true}));
 const session=path.join(root,'session'),client=path.join(root,'client'),archive=path.join(root,'archive'),job=path.join(session,'jobs/game01');
 const put=(f,b)=>{fs.mkdirSync(path.dirname(f),{recursive:true});fs.writeFileSync(f,b);};
 for(const d of [session,client,archive])fs.mkdirSync(d,{recursive:true});
 const guard=path.join(root,'guard.mjs');put(guard,'export function inspectRegistries(){}');
 const variant={workspace:root,build:'75f9a90b272de0c1f24b9112e17635510385c5ee9eae802df6ce9f1a51bc8b36',pins:{},inactivePins:{}};
 const old={schemaVersion:1,id:'synthetic',authority:'generated correction',startedAt:'2026-10-30T18:17:50.492Z',repository:root,clientControl:client,originalSource:root,originalPins:{},originalModes:{},
  limits:{...evaluationDefaults},gates:{minimumOpponents:2,minimumPerArm:1,requireExercise:false,cpuStopMs:80},
  variants:{baseline:variant,candidate:{...variant,build:'c'.repeat(64)}},jobs:[{id:'game01',variant:'baseline',opponent:{username:'one',version:1}},{id:'game02',variant:'candidate',opponent:{username:'one',version:1}}],
  workflowPins:{},adapter:{executionRoot:root,executionHelpers:Object.fromEntries(['review-slot.py','a','b','c','d','e'].map(x=>[x,hash('old')])),reviewHelpers:{}},guardInspector:{module:guard,pins:{}},guardRegistries:[]};
 const p=structuredClone(old),files=['tools/arena-evaluation-audit.py','tools/arena-evaluation-adapter.js','tools/arena-evaluation-review.py','tools/arena-evaluation-audit-correction.js'];
 for(const f of files){put(path.join(root,f),'new '+f);p.workflowPins[f]=hash('new '+f);}
 p.adapter.executionRoot=path.join(root,'new-execution');p.adapter.executionHelpers['review-slot.py']=p.workflowPins['tools/arena-evaluation-review.py'];
 p.adapter.legacyReviewSlot=path.join(root,'review-slot.py');p.adapter.reviewHelpers[p.adapter.legacyReviewSlot]=old.adapter.executionHelpers['review-slot.py'];
 const state={planHash:hash(json(old)),current:'game01',sourceRestored:true,attempts:1,failedStarts:0,retries:0,deadline:12345,jobs:[{id:'game01',variant:'baseline',phase:'collecting',matchId:'1'.repeat(24),terminalUI:{result:'Defeat',ticks:1405}}]};
 const owner={session,planHash:state.planHash},manifest={reviewHelpers:{},workspace:root,originalSource:root,trialBindings:{},runtimeBindings:{}},m2={...manifest,reviewHelpers:{[p.adapter.legacyReviewSlot]:old.adapter.executionHelpers['review-slot.py'],[path.join(job,'audit-melee-travel.py')]:p.workflowPins['tools/arena-evaluation-audit.py']},legacyReviewSlot:p.adapter.legacyReviewSlot};
 const execution={manifestSha256:hash(json(manifest)),starts:1,slots:[{replayId:'1'.repeat(24),expectedBuild:variant.build,phase:'inactive-awaiting-independent-review',terminalUI:state.jobs[0].terminalUI}]},stages={fetch:{intent:'one',completed:'two',outputs:{}},'audit-opening':{intent:'three'}};
 const log=Buffer.from('original rejection\n'),metrics=json({matchId:'1'.repeat(24),build:'matching',diagnosticTicks:150,observableAcceptance:false,issues:Array.from({length:150},(_,i)=>[i+1,'pair-shape'])});
 put(path.join(archive,'log.original'),log);put(path.join(archive,'metrics.original'),metrics);
 const evidence={log:{file:'log.original',sha256:hash(log)},metrics:{file:'metrics.original',sha256:hash(metrics)}};
 const newStages={fetch:stages.fetch,'audit-opening-contract-rejection':{...stages['audit-opening'],archive,originalLogHash:evidence.log.sha256,originalMetricsHash:evidence.metrics.sha256}};
 const data={plan:{before:old,after:p},state:{before:state,after:{...state,planHash:hash(json(p))}},owner:{before:owner,after:{...owner,planHash:hash(json(p))}},manifest:{before:manifest,after:m2},execution:{before:execution,after:{...execution,manifestSha256:hash(json(m2))}},stages:{before:stages,after:newStages}};
 const targets={plan:path.join(session,'plan.json'),state:path.join(session,'state.json'),owner:path.join(client,'owner.json'),manifest:path.join(job,'manifest.json'),execution:path.join(job,'execution-record.json'),stages:path.join(job,'stages.json'),runner:path.join(job,'execution/review-slot.py'),auditor:path.join(job,'audit-melee-travel.py')};
 const c={schemaVersion:1,kind:'exact-build-pair-audit-correction',reason:'generated contract mismatch',archive,session,job:'game01',changes:{},evidence,retainedBindings:{}};
 for(const [k,target]of Object.entries(targets)){
  const before=data[k]?json(data[k].before):Buffer.from('old'),after=data[k]?json(data[k].after):fs.readFileSync(path.join(root,k==='runner'?'tools/arena-evaluation-review.py':'tools/arena-evaluation-audit.py'));
  put(target,before);put(path.join(archive,k+'.before'),before);put(path.join(archive,k+'.after'),after);c.changes[k]={target,beforeHash:hash(before),afterHash:hash(after)};
 }
 put(path.join(archive,'correction.json'),json(c));return {root,archive,c,data,targets};
}
test('correction preserves match, counters, failed evidence and completed transport; idempotent',async t=>{
 const f=fixture(t),original=fs.readFileSync(path.join(f.archive,'log.original'));
 const result=await applyAuditCorrection(f.archive);assert.match(result.result,/no game or HTTP/);
 assert.deepEqual(await applyAuditCorrection(f.archive),result);
 const s=JSON.parse(fs.readFileSync(f.targets.state));assert.equal(s.attempts,1);assert.equal(s.jobs[0].matchId,'1'.repeat(24));assert.equal(s.deadline,12345);
 assert.deepEqual(fs.readFileSync(path.join(f.archive,'log.original')),original);
 const stages=JSON.parse(fs.readFileSync(f.targets.stages));assert.deepEqual(stages.fetch,f.data.stages.before.fetch);assert(stages['audit-opening-contract-rejection']);
});
for(const stop of ['plan','owner','runner'])test(`partial correction resumes after ${stop} publication`,async t=>{
 const f=fixture(t);await assert.rejects(applyAuditCorrection(f.archive,{checkpoint:k=>{if(k===stop)throw Error('injected crash');}}),/injected crash/);
 await applyAuditCorrection(f.archive);assert.equal(hash(fs.readFileSync(f.targets.state)),f.c.changes.state.afterHash);
});
for(const change of ['budget','runtime','attempts','match','gate','owner','stage'])test(`correction rejects unrelated ${change} changes`,t=>{
 const f=fixture(t),d=JSON.parse(JSON.stringify(f.data));
 if(change==='budget')d.plan.after.limits.games++;
 if(change==='runtime')d.plan.after.variants.candidate.build='d'.repeat(64);
 if(change==='gate')d.plan.after.gates.cpuStopMs=90;
 if(change==='attempts')d.state.after.attempts=0;
 if(change==='match')d.state.after.jobs[0].matchId='2'.repeat(24);
 if(change==='owner')d.owner.after.session='/foreign';
 if(change==='stage')d.stages.after.fetch.outputs.changed='x';
 assert.throws(()=>validateAuditCorrection(f.c,d));
});
test('unknown intermediate bytes and modified failure archive fail closed',async t=>{
 const f=fixture(t);fs.writeFileSync(f.targets.runner,'unexpected');await assert.rejects(applyAuditCorrection(f.archive),/correction-current-pin/);
 fs.writeFileSync(f.targets.runner,fs.readFileSync(path.join(f.archive,'runner.before')));
 fs.writeFileSync(path.join(f.archive,'log.original'),'changed');await assert.rejects(applyAuditCorrection(f.archive),/correction-evidence-pin/);
});
for(const key of ['replayId','expectedBuild','manifestSha256'])test(`correction binds original execution ${key}`,t=>{
 const f=fixture(t),d=JSON.parse(JSON.stringify(f.data));
 if(key==='manifestSha256')d.execution.before[key]='0'.repeat(64);else d.execution.before.slots[0][key]='changed';
 assert.throws(()=>validateAuditCorrection(f.c,d),/correction-job-binding/);
});
