import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {Worker} from 'node:worker_threads';
import {notifyStorage} from '../fixtures/qualification-evidence.js';
import {createRun,context,manifest,verifyManifest,writeJSON,copyManifest,canonicalDirectory} from '../fixtures/qualification-evidence.js';
import {runCommand,assertComplete,assertQuiescent,assertRegression,validateCapturedOutput,validateResourceEvidence,validatePredecessorEvidence,validateInventory,validateLogicalInventory,validatePhaseEvidence,validateCallCounters,counterSchemas,validateTap,createBackup,appendBackup,restoreBackup,independentBackup,execute,exportBase,runRegressions,repository,copySources,sourceIdentity} from '../../tools/qualify-m2h.js';
import {producerBlockers,validateCpu,validateInlineInventories,validateM1InventoryLinkage,validateCatalogFixtureCounts,validateLegacyGeneration,validateGenerationReceipt,validateSupervisorEvidence,capacityReservations,checkCapacity,capacity} from '../../tools/qualify-m2h.js';
import {storagePolicy,storageObservation,validateStorageReview,createStorageGuard,allocatedUsage,recordOutcome,certifyNegativeControl,validateNegativeControl} from '../../tools/qualify-m2h.js';

const run=context()??createRun('safeguards'),helper=new URL('../fixtures/qualification-evidence.js',import.meta.url).href;
let seq=0;
const script=body=>`import fs from 'node:fs';import path from 'node:path';import * as e from ${JSON.stringify(helper)};${body}`;
const child=(label,body,options)=>runCommand(run,`safeguard-${++seq}-${label}`,process.execPath,['--input-type=module','-e',script(body)],options);
const tiny=prefix=>fs.mkdtempSync(path.join(run,'tmp',prefix));

// These small policies are NOT qualification approvals. Every disk observation
// below is injected; none calls statfs or performs capacity/backup preflight.
const tinyPolicy={attemptBytes:16*1048576,outputBytes:1048576,lowWaterBytes:1048576,reserveBytes:65536,monitorMs:20,staleMs:2000,termMs:2000,reapMs:3000};
const safeSample={allocated:0,available:32*1048576};
const outputBoundaryBytes=10; // Shared parser/live boundary control, not a qualification limit.
const storageRun=()=>createRun('storage-failure-safeguard',{parent:path.join(run,'tmp')});
const waitFor=async predicate=>{const until=Date.now()+6000;while(!predicate()&&Date.now()<until)await new Promise(r=>setTimeout(r,10));assert.ok(predicate(),'bounded wait expired');};

test('storage policy rejects missing/malformed limits and preserves shutdown deadlines',()=>{
 const good=storagePolicy(tinyPolicy);assert.deepEqual(good,tinyPolicy);
 for(const key of Object.keys(tinyPolicy))for(const value of [undefined,null,'1',0,-1,NaN,Infinity,1.5,Number.MAX_VALUE])assert.throws(()=>storagePolicy({...tinyPolicy,[key]:value}));
 for(const change of [{termMs:1},{reapMs:1},{staleMs:20},{reserveBytes:tinyPolicy.attemptBytes},{lowWaterBytes:1}])assert.throws(()=>storagePolicy({...tinyPolicy,...change}));
 assert.throws(()=>storagePolicy());assert.throws(()=>validateStorageReview({storagePolicy:tinyPolicy},{digest:'synthetic'}),/Reviewed numerical/);
 const config={storagePolicy:tinyPolicy,storagePolicyReview:{validated:true,candidateDigest:'synthetic',policyDigest:createHash('sha256').update(JSON.stringify(good)).digest('hex'),sizingEvidence:'synthetic control, not qualification'}};
 assert.throws(()=>validateStorageReview(config,{digest:'synthetic'}),/hashed evidence/);
 writeJSON(path.join(run,'receipts','synthetic-storage-policy.json'),{policy:good,approvedForQualification:false});
});

test('storage allocation/free-space boundaries and hard-link accounting',()=>{
 assert.equal(storageObservation(tinyPolicy,safeSample),null);
 assert.equal(storageObservation(tinyPolicy,{...safeSample,allocated:tinyPolicy.attemptBytes-tinyPolicy.reserveBytes-1}),null);
 assert.match(storageObservation(tinyPolicy,{...safeSample,allocated:tinyPolicy.attemptBytes-tinyPolicy.reserveBytes}),/allocation/);
 assert.equal(storageObservation(tinyPolicy,{...safeSample,available:tinyPolicy.lowWaterBytes+1}),null);
 assert.match(storageObservation(tinyPolicy,{...safeSample,available:tinyPolicy.lowWaterBytes}),/low-water/);
 for(const key of ['allocated','available'])for(const value of [undefined,NaN,-1,'0'])assert.throws(()=>storageObservation(tinyPolicy,{...safeSample,[key]:value}),/Invalid storage observation/);
 const root=tiny('allocation-');fs.mkdirSync(path.join(root,'nested'));fs.writeFileSync(path.join(root,'nested','a'),'data');fs.linkSync(path.join(root,'nested','a'),path.join(root,'b'));
 const paths=[root,path.join(root,'nested'),path.join(root,'b')],expected=paths.reduce((sum,p)=>sum+fs.lstatSync(p).blocks*512,0);
 assert.equal(allocatedUsage(root).allocated,expected);
});

test('storage reviews require accessible qualification-purpose source-bound sizing evidence',()=>{
 // Parser controls bind to an impossible candidate identity, never this patch.
 const identity={digest:'synthetic-parser-control-not-a-candidate'},policy=storagePolicy({...tinyPolicy,attemptBytes:128*2**30,outputBytes:outputBoundaryBytes}),policyDigest=createHash('sha256').update(JSON.stringify(policy)).digest('hex');
 const base={version:1,synthetic:false,validated:true,candidateDigest:identity.digest,policyDigest};let i=0;
 const ref=value=>{const file=path.join(run,'inventories',`review-control-${++i}.json`);writeJSON(file,value);return{path:file,sha256:createHash('sha256').update(fs.readFileSync(file)).digest('hex')};};
 const measurement=ref({...base,purpose:'qualification-storage-measurement',note:'Parser-only synthetic identity. No numerical qualification approval.'});
 const bounds=Object.fromEntries(['fixtures','evidence','transient','shutdownReserve','output','closeout','verification','backupMetadata'].map(n=>[n,{bytes:1,justification:'Parser control only',evidence:[measurement]}]));
 bounds.evidence.bytes=outputBoundaryBytes-2;
 const sizing={...base,purpose:'qualification-storage-sizing',payloadBytes:62.109375*2**30,bounds};
 const review={...base,purpose:'qualification-storage-policy-review',reviewer:'parser control',reviewedAt:'2026-10-08T00:00:00Z',status:'approved',sizingEvidence:ref(sizing)};
 const check=r=>validateStorageReview({storagePolicy:policy,storagePolicyReview:ref(r)},identity);
 assert.deepEqual(check(review),policy);
 for(const name of ['closeout','verification','backupMetadata']){
  const incomplete={...bounds};delete incomplete[name];
  assert.throws(()=>check({...review,sizingEvidence:ref({...sizing,bounds:incomplete})}),/Validated sizing bound required/);
 }
 const withOutput=bytes=>({...review,sizingEvidence:ref({...sizing,bounds:{...bounds,output:{...bounds.output,bytes}}})});
 assert.throws(()=>check(withOutput(outputBoundaryBytes-1)),/evidence must include generated output/);
 bounds.evidence.bytes=outputBoundaryBytes;
 assert.deepEqual(check(withOutput(outputBoundaryBytes-1)),policy);
 for(const bytes of [outputBoundaryBytes,outputBoundaryBytes+1])assert.throws(()=>check(withOutput(bytes)),/Policy does not cover reviewed reserve\/output/);
 for(const bytes of [undefined,null,'9',0,-1,1.5,NaN,Infinity,Number.MAX_SAFE_INTEGER+1])assert.throws(()=>check(withOutput(bytes)),/Validated sizing bound required: output/);
 for(const change of [{synthetic:true},{purpose:'safeguard-review'},{candidateDigest:'wrong'},{policyDigest:'wrong'},{status:'proposed'},{sizingEvidence:{path:path.join(run,'inventories','absent.json'),sha256:'0'.repeat(64)}},{sizingEvidence:{...review.sizingEvidence,sha256:'0'.repeat(64)}}])assert.throws(()=>check({...review,...change}));
 for(const change of [{synthetic:true},{candidateDigest:'wrong'},{policyDigest:'wrong'},{bounds:{}},{bounds:{...bounds,output:{...bounds.output,evidence:[]}}}])assert.throws(()=>check({...review,sizingEvidence:ref({...sizing,...change})}));
 assert.throws(()=>validateStorageReview({storagePolicy:tinyPolicy,storagePolicyReview:ref(review)},identity));
 writeJSON(path.join(run,'receipts','review-parser-controls.json'),{qualified:false,syntheticIdentity:identity.digest,outputBoundary:{thresholdBytes:outputBoundaryBytes,acceptedBytes:outputBoundaryBytes-1,rejectedBytes:[outputBoundaryBytes,outputBoundaryBytes+1],approvedForQualification:false}});
});

async function acknowledgementServer(mode){
 const worker=new Worker(`const {parentPort}=require('worker_threads'),net=require('net');const s=net.createServer(c=>{c.on('error',()=>{});c.once('data',()=>{switch(${JSON.stringify(mode)}){case 'valid':c.end('latched\\n');break;case 'split':c.write('lat');setTimeout(()=>c.end('ched\\n'),20);break;case 'empty':c.end();break;case 'partial':c.end('latched');break;case 'wrong':c.end('wrong\\n');break;case 'extra':c.end('latched\\nextra');break;case 'delay':setTimeout(()=>c.end('latched\\n'),1800);break;case 'timeout':break;}});});s.listen(0,'127.0.0.1',()=>parentPort.postMessage(JSON.stringify({port:s.address().port,token:'test'})));`,{eval:true});
 const endpoint=await new Promise((resolve,reject)=>{worker.once('message',resolve);worker.once('error',reject);});return{endpoint,close:()=>worker.terminate()};
}
test('storage acknowledgements require exact complete replies including fragmented controls',async()=>{
 const results=[];
 for(const mode of ['valid','split','empty','partial','wrong','extra','delay','timeout']){
  const server=await acknowledgementServer(mode);try{if(['valid','split'].includes(mode))notifyStorage({type:'failure',reason:'control'},server.endpoint);else assert.throws(()=>notifyStorage({type:'failure',reason:'control'},server.endpoint));results.push({mode,asserted:true});}finally{await server.close();}
 }
 writeJSON(path.join(run,'receipts','acknowledgement-controls.json'),{results,qualified:false});
});
test('storage failed and delayed ownership registration reaps bounded real children',async()=>{
 for(const mode of ['empty','delay']){
  const server=await acknowledgementServer(mode),r=storageRun(),old=process.env.PAIN_GAIN_STORAGE_FAILURE_ENDPOINT;
  try{
   process.env.PAIN_GAIN_STORAGE_FAILURE_ENDPOINT=server.endpoint;
   const result=await runCommand(r,'registration',process.execPath,['-e',"process.on('SIGTERM',()=>{});setInterval(()=>{},100)"],{timeout:7000});
   assert.match(result.failure,/registration/);assert.equal(result.complete,false);assert.equal(result.unreaped,false);assert.equal(result.closed,true);assert.ok(result.elapsedMs<7000);assertQuiescent(r);
   const owner=JSON.parse(fs.readFileSync(path.join(r,'receipts','registration.owner.json')));for(const pid of [owner.pid,-owner.processGroup])assert.throws(()=>process.kill(pid,0),e=>e.code==='ESRCH');
  }finally{if(old===undefined)delete process.env.PAIN_GAIN_STORAGE_FAILURE_ENDPOINT;else process.env.PAIN_GAIN_STORAGE_FAILURE_ENDPOINT=old;await server.close();}
 }
});

test('storage aggregates both outer streams across commands and blocks subsequent scheduling',async()=>{
 const r=storageRun(),g=await createStorageGuard(r,{...tinyPolicy,outputBytes:outputBoundaryBytes},{sample:safeSample});
 try{
  const a=await runCommand(r,'first',process.execPath,['-e',"process.stdout.write('1234');process.stderr.write('56789')"]);assertComplete([a],['first']);assert.equal(g.state().received,outputBoundaryBytes-1);assert.equal(g.state().failure,null);
  const b=await runCommand(r,'second',process.execPath,['-e',"process.stdout.write('0')"]);assert.equal(b.complete,false);assert.equal(g.state().received,outputBoundaryBytes);assert.equal(g.state().persisted,outputBoundaryBytes);assert.equal(g.state().failure,'aggregate outer output threshold');assert.equal(g.signal.aborted,true);
  assert.throws(()=>runCommand(r,'never',process.execPath,['-e','throw 0']),/output threshold/);assert.equal(fs.existsSync(path.join(r,'receipts','never.started.json')),false);
 }finally{await g.close();}
 assert.throws(()=>g.assertSealable(),/Incomplete/);await assert.rejects(createStorageGuard(r,tinyPolicy,{sample:safeSample}));
});

test('storage successful closure retains valid control and expected fault-child outcome',async()=>{
 const r=storageRun(),g=await createStorageGuard(r,tinyPolicy,{sample:safeSample});
 try{
  const result=await runCommand(r,'fault-control',process.execPath,['--input-type=module','-e',script("const r=e.captureSpawnSync(process.execPath,['-e',\"process.kill(process.pid,'SIGKILL')\"],{encoding:'utf8',timeout:2000});if(r.signal!=='SIGKILL')throw Error('fault changed');console.log('ok');")]);assertComplete([result],['fault-control']);validateCapturedOutput(r);assert.throws(()=>g.assertSealable(),/Incomplete/);
 }finally{await g.close();}
 assert.equal(g.state().failure,null);assert.equal(g.state().quiescent,true);g.assertSealable();
});

test('storage monitor errors, stale samples and thresholds fail live attempts',async()=>{
 for(const observation of [{error:'injected sample EIO'},{stall:true},{...safeSample,allocated:tinyPolicy.attemptBytes},{...safeSample,available:0}]){
  const r=storageRun(),g=await createStorageGuard(r,tinyPolicy,{sample:safeSample});
  try{
   const ready=path.join(r,'tmp','ready'),pending=runCommand(r,'live',process.execPath,['-e',`require('fs').writeFileSync(${JSON.stringify(ready)},'yes');setInterval(()=>{},100)`]);
   await waitFor(()=>fs.existsSync(ready));g.injectSample(observation);const result=await pending;assert.equal(result.complete,false);assert.equal(result.unreaped,false);assertQuiescent(r);assert.throws(()=>runCommand(r,'never',process.execPath,['-e','']),/./);
  }finally{await g.close();}
  assert.throws(()=>g.assertSealable(),/Incomplete/);
 }
});

test('storage watchdog kills TERM-resistant groups while runner event loop is blocked',async()=>{
 const r=storageRun(),g=await createStorageGuard(r,{...tinyPolicy,staleMs:600},{sample:safeSample});
 try{
  const ready=path.join(r,'tmp','ready'),pids=path.join(r,'tmp','pids');
  const body=`const {spawn}=require('child_process'),fs=require('fs');process.on('SIGTERM',()=>{});const c=spawn(process.execPath,['-e',\"process.on('SIGTERM',()=>{});process.stdout.write('ready');setInterval(()=>{},100)\"],{stdio:['ignore','pipe','inherit']});c.stdout.once('data',()=>{fs.writeFileSync(${JSON.stringify(pids)},JSON.stringify([process.pid,c.pid]));fs.writeFileSync(${JSON.stringify(ready)},'ready');});setInterval(()=>{},100);`;
  const pending=runCommand(r,'blocked',process.execPath,['-e',body]);await waitFor(()=>fs.existsSync(ready));
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)),0,0,3000);
  const result=await pending;assert.equal(result.complete,false);assert.equal(result.unreaped,false);assertQuiescent(r);
  for(const pid of JSON.parse(fs.readFileSync(pids)))assert.throws(()=>process.kill(pid,0),e=>e.code==='ESRCH');
 }finally{await g.close();}
 assert.match(g.state().failure,/stale|monitor/);
});

test('nested evidence receipt failure propagates even when producer catches the exception',async t=>{
 const r=storageRun(),g=await createStorageGuard(r,tinyPolicy,{sample:safeSample});
 try{
  const code=script(`const file=path.join(process.env.PAIN_GAIN_QUALIFICATION_RUN,'receipts','duplicate.json');e.writeJSON(file,{first:true});try{e.writeJSON(file,{second:true});}catch{}setInterval(()=>{},100);`);
  const pending=runCommand(r,'nested-failure',process.execPath,['--input-type=module','-e',code]);
  const {processGroup}=JSON.parse(fs.readFileSync(path.join(r,'receipts','nested-failure.owner.json')));
  const kill=process.kill;
  let delayedProbes=0;
  // Model the group briefly outliving the direct child's exit and pipe closure.
  const probe=t.mock.method(process,'kill',(pid,signal)=>{
   try{return kill(pid,signal);}catch(e){
    if(pid!==-processGroup||signal!==0||e.code!=='ESRCH'||delayedProbes===2)throw e;
    delayedProbes++;
    return true;
   }
  });
  const result=await pending;
  probe.mock.restore();
  assert.equal(delayedProbes,2);
  assert.equal(result.complete,false);
  assert.equal(result.exitSeen,true);
  assert.equal(result.closed,true);
  assert.equal(result.unreaped,false);
  assert.match(result.failure,/nested evidence: receipt write: EEXIST/);
  assert.match(g.state().failure,/nested|receipt/);
  assertQuiescent(r);
  assert.deepEqual(JSON.parse(fs.readFileSync(path.join(r,'receipts','duplicate.json'))),{first:true});
 }finally{await g.close();}
});

test('outer partial writes, ENOSPC and fsync failures preserve bytes and block sealing',async()=>{
 for(const fault of ['partial','ENOSPC','fsync']){
  const r=storageRun(),g=await createStorageGuard(r,tinyPolicy,{sample:safeSample}),native={write:fs.writeSync,sync:fs.fsyncSync};let writes=0;
  try{
   fs.writeSync=(fd,b,offset,length,...rest)=>{if(fault==='partial'&&!writes++){return native.write(fd,b,offset,Math.min(length,2),...rest);}if(fault==='ENOSPC'||fault==='partial'){const e=Error('injected ENOSPC');e.code='ENOSPC';throw e;}return native.write(fd,b,offset,length,...rest);};
   if(fault==='fsync')fs.fsyncSync=()=>{throw Error('injected fsync EIO');};
   const result=await runCommand(r,'write-fault',process.execPath,['-e',"process.stdout.write('abcdef')"]);assert.equal(result.complete,false);assert.equal(result.bytes.received,6);assert.equal(result.bytes.persisted,fault==='partial'?2:fault==='ENOSPC'?0:6);assert.equal(fs.readFileSync(path.join(r,'logs','write-fault.stdout')).length,result.bytes.persisted);
  }finally{fs.writeSync=native.write;fs.fsyncSync=native.sync;await g.close();}
  assert.throws(()=>g.assertSealable(),/Incomplete/);
 }
});

test('outcome and emergency receipt failures cannot manufacture completion',async()=>{
 const r=storageRun(),g=await createStorageGuard(r,tinyPolicy,{sample:safeSample});let calls=0;
 const outcome=recordOutcome(r,{status:'execution-passed-awaiting-backup-review'},()=>{calls++;throw Error('injected ENOSPC');});assert.equal(calls,2);assert.equal(outcome.qualified,false);assert.equal(outcome.status,'failed-incomplete');assert.equal(outcome.recordingFailures.length,2);assert.equal(fs.existsSync(path.join(r,'receipts','outcome.json')),false);
 await g.close();assert.throws(()=>g.assertSealable(),/Incomplete/);
 const unclosed=storageRun();writeJSON(path.join(unclosed,'receipts','unresolved.started.json'),{command:'negative-control-never-spawned',intentionallyNotSpawned:true});assert.throws(()=>assertQuiescent(unclosed),/Unfinished/);
 const record=certifyNegativeControl(run,unclosed,{expected:{unstarted:true},unfinished:['receipts/unresolved.started.json']});
 assert.equal(validateNegativeControl(run,record).length,1);
 for(const change of [{root:run},{unfinished:[]},{unfinished:['../escape.started.json']},{tree:{...record.tree,entries:record.tree.entries.filter(e=>!e.path.endsWith('.started.json'))}},{expected:{unstarted:false}}])assert.throws(()=>validateNegativeControl(run,{...record,...change}));
});

test('storage enclosing watchdog keeps negative attempts isolated and owns nested groups',async()=>{
 // Sibling negative attempts stay inside this command's accounting/manifest.
 const outer=createRun('enclosing-storage-safeguard',{parent:path.join(run,'tmp')}),g=await createStorageGuard(outer,tinyPolicy,{sample:safeSample}),runner=new URL('../../tools/qualify-m2h.js',import.meta.url).href;
 try{
  const body=script(`import * as r from ${JSON.stringify(runner)};const root=e.createRun('nested-storage-safeguard',{parent:${JSON.stringify(path.join(run,'tmp'))}});const guard=await r.createStorageGuard(root,${JSON.stringify(tinyPolicy)},{sample:${JSON.stringify(safeSample)}});const childCode=${JSON.stringify(script("const file=path.join(process.env.PAIN_GAIN_QUALIFICATION_RUN,'receipts','duplicate.json');e.writeJSON(file,1);try{e.writeJSON(file,2);}catch{}setInterval(()=>{},100);"))};let result;try{result=await r.runCommand(root,'negative',process.execPath,['--input-type=module','-e',childCode]);}finally{await guard.close();}if(result.complete||result.unreaped||!guard.state().failure)throw Error('negative not isolated');e.writeJSON(path.join(root,'receipts','asserted.json'),{expectedFailure:true,result});console.log('negative asserted');`);
  const result=await runCommand(outer,'nested-control',process.execPath,['--input-type=module','-e',body]);assertComplete([result],['nested-control']);assert.equal(g.state().failure,null);
 }finally{await g.close();writeJSON(path.join(outer,'receipts','test-manifest.json'),manifest(outer));writeJSON(path.join(run,'receipts','enclosing-storage-control.json'),{outer,state:g.state(),qualified:false});}
 g.assertSealable();
});

test('storage enclosing shutdown kills registered nested groups and rejects unresolved closure',async()=>{
 const outer=createRun('enclosing-stop-safeguard',{parent:path.join(run,'tmp')}),g=await createStorageGuard(outer,tinyPolicy,{sample:safeSample}),runner=new URL('../../tools/qualify-m2h.js',import.meta.url).href,ready=path.join(outer,'tmp','registered.json');let nestedRoot,result;
 try{
  const body=script(`import * as r from ${JSON.stringify(runner)};const root=e.createRun('nested-stop-safeguard',{parent:${JSON.stringify(path.join(run,'tmp'))}});const pending=r.runCommand(root,'nested-live',process.execPath,['-e',"process.on('SIGTERM',()=>{});setInterval(()=>{},100)"]);const owner=JSON.parse(fs.readFileSync(path.join(root,'receipts','nested-live.owner.json')));const staged=${JSON.stringify(ready+'.tmp')};e.writeJSON(staged,owner);fs.renameSync(staged,${JSON.stringify(ready)});await pending;`);
  const pending=runCommand(outer,'outer-live',process.execPath,['--input-type=module','-e',body]);await waitFor(()=>fs.existsSync(ready));const owner=JSON.parse(fs.readFileSync(ready));nestedRoot=owner.run;g.fail('injected enclosing exhaustion');result=await pending;assert.equal(result.complete,false);assert.equal(result.failure,'injected enclosing exhaustion');assert.equal(result.signal,'SIGTERM');
  await waitFor(()=>{try{process.kill(owner.pid,0);return false;}catch(e){return e.code==='ESRCH';}});assert.throws(()=>assertQuiescent(nestedRoot),/Unfinished/);
 }finally{await g.close();writeJSON(path.join(outer,'receipts','test-manifest.json'),manifest(outer));writeJSON(path.join(run,'receipts','enclosing-stop-control.json'),{outer,state:g.state(),qualified:false});}
 assert.throws(()=>g.assertSealable(),/Incomplete/);
 certifyNegativeControl(run,nestedRoot,{supervisor:path.join(outer,'receipts','outer-live.completed.json'),expected:{signal:'SIGTERM',failure:'injected enclosing exhaustion'},unfinished:['receipts/nested-live.started.json']});
});

test('storage watchdog ends an unresponsive runner with slow sampling without manufacturing closure',async()=>{
 const runner=new URL('../../tools/qualify-m2h.js',import.meta.url).href,ready=path.join(run,'tmp','unresponsive-runner.json');
 const body=script(`import * as r from ${JSON.stringify(runner)};const root=e.createRun('unresponsive-runner-safeguard',{parent:path.join(process.env.PAIN_GAIN_QUALIFICATION_RUN,'tmp')});const guard=await r.createStorageGuard(root,${JSON.stringify({...tinyPolicy,monitorMs:10000,staleMs:11000})},{sample:${JSON.stringify(safeSample)}});r.runCommand(root,'owned',process.execPath,['-e',"process.on('SIGTERM',()=>{});require('fs').writeFileSync(require('path').join(process.env.TMPDIR,'term-ready'),'ready');setInterval(()=>{},100)"]);const deadline=Date.now()+2000;while(!fs.existsSync(path.join(root,'tmp','term-ready'))&&Date.now()<deadline)await new Promise(resolve=>setTimeout(resolve,10));if(!fs.existsSync(path.join(root,'tmp','term-ready')))throw Error('child not ready');e.writeJSON(${JSON.stringify(ready)},{root,owner:JSON.parse(fs.readFileSync(path.join(root,'receipts','owned.owner.json')))});guard.fail('injected failure before slow-sampling blocked loop');Atomics.wait(new Int32Array(new SharedArrayBuffer(4)),0,0,15000);throw Error('watchdog did not terminate runner');`);
 const result=await runCommand(run,'unresponsive-runner',process.execPath,['--input-type=module','-e',body],{timeout:10000});
 assert.equal(result.signal,'SIGKILL');assert.equal(result.failure,null);assert.equal(result.unreaped,false);assert.ok(result.elapsedMs<9000);
 const {root,owner}=JSON.parse(fs.readFileSync(ready));assert.throws(()=>process.kill(owner.pid,0),e=>e.code==='ESRCH');assert.throws(()=>assertQuiescent(root),/Unfinished/);assert.equal(fs.existsSync(path.join(root,'receipts','storage-closed.json')),false);
 writeJSON(path.join(run,'receipts','unresponsive-runner-control.json'),{root,result,qualified:false,expectedIncomplete:true});
 const certificate=certifyNegativeControl(run,root,{supervisor:path.join(run,'receipts','unresponsive-runner.completed.json'),expected:{signal:'SIGKILL',failure:null},unfinished:['receipts/owned.started.json']});
 assert.throws(()=>validateNegativeControl(run,{...certificate,expected:{signal:'SIGTERM',failure:null}}));
 assert.throws(()=>validateNegativeControl(run,{...certificate,supervisor:{...certificate.supervisor,sha256:'0'.repeat(64)}}));
});

test('retains success and thrown failure; deletion-under-test remains real',async()=>{
 for(const failed of [false,true]){
  const root=tiny('retention-');
  const r=await child(failed?'failed':'passed',`const root=${JSON.stringify(root)};e.registerRoot(root);fs.writeFileSync(path.join(root,'selected'),'delete me');fs.writeFileSync(path.join(root,'unrelated'),'retain');try{fs.unlinkSync(path.join(root,'selected'));if(${failed})throw Error('expected synthetic failure');}finally{e.disposeFixture(root,{recursive:true,force:true});}`);
  assert.equal(r.code,failed?1:0);assert.equal(r.complete,true);assert.equal(fs.existsSync(path.join(root,'selected')),false);assert.equal(fs.readFileSync(path.join(root,'unrelated'),'utf8'),'retain');
 }
});

test('inactive mode keeps existing disposal; invalid activation fails closed',async()=>{
 const root=tiny('default-disposal-');fs.writeFileSync(path.join(root,'new-synthetic'),'x');
 const body=`const env={...process.env};delete env.PAIN_GAIN_QUALIFICATION_RUN;const {spawnSync}=await import('node:child_process');const r=spawnSync(process.execPath,['--input-type=module','-e',${JSON.stringify(`import {disposeFixture} from ${JSON.stringify(helper)};disposeFixture(${JSON.stringify(root)},{recursive:true,force:true});`)}],{env,encoding:'utf8'});if(r.status!==0)throw Error(r.stderr);`;
 const r=await child('default',body);assert.equal(r.code,0);assert.equal(fs.existsSync(root),false);
 assert.throws(()=>context({PAIN_GAIN_QUALIFICATION_RUN:run,TMPDIR:path.join(run,'candidate')}),/TMPDIR/);
 assert.throws(()=>context({PAIN_GAIN_QUALIFICATION_RUN:run+'/..',TMPDIR:path.join(run,'tmp')}),/Canonical/);
 const alias=path.join(run,'tmp','directory-alias');fs.symlinkSync(path.join(run,'candidate'),alias);assert.throws(()=>canonicalDirectory(alias),/Unsafe/);
 const wrong=tiny('foreign-');const bad=await child('foreign',`e.registerRoot(${JSON.stringify(path.join(run,'candidate'))});`);assert.equal(bad.code,1);assert.ok(fs.existsSync(wrong));
});

test('raw pre-retry tree and observations survive subsequent mutations',async()=>{
 const root=tiny('raw-state-');fs.writeFileSync(path.join(root,'database'),'committed-prefix');fs.writeFileSync(path.join(root,'database-journal'),'raw-journal');fs.writeFileSync(path.join(root,'.manifest.lock'),'original-lock');
 const r=await child('snapshot',`const root=${JSON.stringify(root)};const saved=e.snapshot(root);e.observe('before-retry',{root,commits:1,pending:true});fs.unlinkSync(path.join(root,'database-journal'));fs.writeFileSync(path.join(root,'database'),'after-retry');console.log(saved);`);
 assert.equal(r.code,0);const saved=fs.readFileSync(path.join(run,'logs',r.label+'.stdout'),'utf8').trim();
 assert.equal(fs.readFileSync(path.join(saved,'tree','database'),'utf8'),'committed-prefix');assert.equal(fs.readFileSync(path.join(saved,'tree','database-journal'),'utf8'),'raw-journal');assert.equal(fs.readFileSync(path.join(root,'database'),'utf8'),'after-retry');
 assert.notEqual(fs.statSync(path.join(saved,'tree','database')).ino,fs.statSync(path.join(root,'database')).ino);
});

test('interruption preserves fixture and cannot pass; shutdown is bounded',async()=>{
 const root=tiny('interrupted-'),ready=path.join(root,'ready'),abort=new AbortController();
 const pending=child('interrupt',`e.registerRoot(${JSON.stringify(root)});fs.writeFileSync(${JSON.stringify(ready)},'ready');process.on('SIGTERM',()=>{});setInterval(()=>{},100);`,{signal:abort.signal});
 const until=Date.now()+5000;while(!fs.existsSync(ready)&&Date.now()<until)await new Promise(r=>setTimeout(r,10));assert.ok(fs.existsSync(ready));abort.abort();const r=await pending;
 assert.equal(r.failure,'interrupted');assert.equal(r.complete,false);assert.ok(r.elapsedMs<9000);assert.ok(fs.existsSync(ready));assert.throws(()=>assertComplete([r],[r.label]),/Incomplete/);
});

test('missing, duplicated, overflow and unfinished evidence cannot qualify',()=>{
 const ok={label:'one',complete:true,code:0,signal:null,exitSeen:true,closed:true,unreaped:false,failure:null};assertComplete([ok],['one']);
 for(const records of [[],[ok,ok],[{...ok,complete:false}],[{...ok,unreaped:true}],[{...ok,failure:'overflow'}],[{...ok,code:1}],[{...ok,signal:'SIGKILL'}],[{...ok,exitSeen:false}],[{...ok,closed:false}]])assert.throws(()=>assertComplete(records,['one']),/Incomplete/);
 const root=tiny('incomplete-');fs.mkdirSync(path.join(root,'logs'));writeJSON(path.join(root,'logs','worker.started.json'),{});assert.throws(()=>validateCapturedOutput(root),/Unfinished/);
 writeJSON(path.join(root,'logs','worker.completed.json'),{complete:false,captureFailure:'output overflow'});assert.throws(()=>validateCapturedOutput(root),/Incomplete/);
 assert.throws(()=>validateResourceEvidence(run));
 assert.throws(()=>validatePredecessorEvidence(run));
 const tap=path.join(root,'incomplete.tap');fs.writeFileSync(tap,'# tests 1\n# pass 1\n# fail 0\n# cancelled 0\n# skipped 1\n# todo 0\n');assert.throws(()=>validateTap(tap),/Incomplete/);
 const complete='# tests 1\n# suites 0\n# pass 1\n# fail 0\n# cancelled 0\n# skipped 0\n# todo 0\n# duration_ms 1.23\n';
 for(const prefix of ['#','ℹ']){const file=path.join(root,prefix==='#'?'complete.tap':'complete.spec');fs.writeFileSync(file,(prefix==='#'?'TAP version 13\nok 1 - control\n1..1\n':'✔ control (1.0ms)\n')+complete.replaceAll('#',prefix));assert.equal(validateTap(file),true);}
});

test('specific BASE masking and candidate preservation are mandatory',()=>{
 const base={reads:1,closes:1,outcome:'primary-masked'},candidate={reads:1,closes:1,outcome:'primary-preserved'};assertRegression(base,'base');assertRegression(candidate,'candidate');
 for(const result of [{...base,reads:0},{...base,outcome:'unexpected'},candidate])assert.throws(()=>assertRegression(result,'base'));
 assert.throws(()=>assertRegression(base,'candidate'));
});

test('append-only backup verifies existing files and isolated restoration',()=>{
 const source=createRun('backup-safeguard',{parent:path.join(run,'tmp')}),parent=tiny('backup-mechanism-');writeJSON(path.join(source,'receipts','first.json'),{state:'failed',qualified:false});
 const destination=createBackup(source,parent),first=appendBackup(source,destination,'first');assert.throws(()=>createBackup(source,parent));assert.throws(()=>appendBackup(source,destination,'first'),/exists/);
 writeJSON(path.join(source,'receipts','second.json'),{state:'separate-outcome'});const final=appendBackup(source,destination,'final');
 const restored=path.join(run,'tmp','restore-'+seq++);assert.equal(restoreBackup(destination,'final',restored).verified,true);verifyManifest(restored,final);assert.throws(()=>restoreBackup(destination,'final',restored));
 const original=path.join(destination,'tree','receipts','first.json');fs.writeFileSync(original,'tampered');assert.throws(()=>appendBackup(source,destination,'tamper'),/mismatch/);assert.equal(fs.readFileSync(original,'utf8'),'tampered');assert.throws(()=>verifyManifest(restored,first),/file set/);
 assert.throws(()=>independentBackup(source,parent),/Independent/);writeJSON(path.join(run,'receipts','backup-mechanism-safeguard.json'),{source,destination,restored,verifiedMechanism:true,independentBackup:false});
});

test('backup preserves links and rejects escaped manifest members',()=>{
 const source=tiny('link-source-'),target=tiny('link-copy-');fs.writeFileSync(path.join(source,'a'),'bytes');fs.linkSync(path.join(source,'a'),path.join(source,'b'));fs.symlinkSync('a',path.join(source,'c'));fs.mkdirSync(path.join(source,'empty'));
 const m=manifest(source);copyManifest(source,target,m);verifyManifest(target,m);assert.equal(fs.statSync(path.join(target,'a')).ino,fs.statSync(path.join(target,'b')).ino);assert.notEqual(fs.statSync(path.join(source,'a')).ino,fs.statSync(path.join(target,'a')).ino);
 assert.throws(()=>copyManifest(source,target,{entries:[{path:'../escape',type:'file'}]}),/Unsafe/);
 fs.writeFileSync(path.join(target,'extra'),'x');assert.throws(()=>verifyManifest(target,m),/file set/);
});

test('runner cannot execute without independent review and capacity approval',async()=>{
 await assert.rejects(execute({}),/independent review/);await assert.rejects(execute({independentlyReviewed:true}),/allowances/);
 assert.deepEqual(producerBlockers,[]);await assert.rejects(execute({independentlyReviewed:true,allowancesValidated:true}),/Settled candidate differs/);
});

for(const field of ['localGiB','backupGiB'])test('capacity '+field+' rejects malformed inputs before disk access and preserves minimums',async()=>{
 const receipts=[],invalid=[undefined,null,false,true,'','0','invalid',[],{},NaN,Infinity,-Infinity,-1,Number.MAX_VALUE];
 const native={readFileSync:fs.readFileSync,statfsSync:fs.statfsSync,lstatSync:fs.lstatSync};let diskCalls=0;
 const minimum=field==='localGiB'?capacity.localRestoreGiB:capacity.backupGiB;
 try{
  for(const name of Object.keys(native))fs[name]=()=>{diskCalls++;throw Error('Unexpected disk access');};
  for(const [i,value]of invalid.entries()){
   const config={independentlyReviewed:true,allowancesValidated:true,[field]:value};
   assert.throws(()=>capacityReservations(config),/Invalid capacity reservation/);
   await assert.rejects(execute(config),/Invalid capacity reservation/);
   receipts.push({case:i,type:typeof value,value:String(value),rejected:true});
  }
  // Follow CLI JSON parsing too; 1e999 parses to Infinity, not JSON null.
  for(const literal of ['null','false','"invalid"','"0"','[]','{}','-1','1e999']){
   const config=JSON.parse('{"independentlyReviewed":true,"allowancesValidated":true,"'+field+'":'+literal+'}');
   await assert.rejects(execute(config),/Invalid capacity reservation/);receipts.push({json:literal,rejected:true});
  }
  assert.equal(diskCalls,0);
  for(const value of [0,minimum-1,minimum,minimum+1]){
   const config=JSON.parse(JSON.stringify({[field]:value})),reservations=capacityReservations(config);
   assert.equal(reservations[field],Math.max(value,minimum));receipts.push({value,reservation:reservations[field]});
  }
  assert.deepEqual(capacityReservations({}),{localGiB:capacity.localRestoreGiB,backupGiB:capacity.backupGiB});
 }finally{Object.assign(fs,native);}
 // Only a synthetic statfs stub is used: neither directory exists or is probed.
 try{
  let available;fs.statfsSync=directory=>{assert.equal(directory,'synthetic-capacity');diskCalls++;return{bavail:BigInt(available),bsize:1n};};
  for(const override of [0,minimum,minimum+1]){
   const required=capacityReservations({[field]:override})[field];available=required*2**30;
   assert.equal(checkCapacity('synthetic-capacity',required).required,available);
   available--;assert.throws(()=>checkCapacity('synthetic-capacity',required),/Insufficient capacity/);
  }
 }finally{Object.assign(fs,native);}
 writeJSON(path.join(run,'receipts','capacity-input-'+field+'.json'),{qualification:false,realPreflight:false,invalidDiskCalls:0,syntheticStatfsCalls:diskCalls,cases:receipts});
});

test('direct capacity validation rejects nonfinite and malformed reservations before statfs',()=>{
 const native=fs.statfsSync;let calls=0;
 try{fs.statfsSync=()=>{calls++;throw Error('Unexpected statfs');};for(const value of [undefined,null,false,'0',{},[],NaN,Infinity,-Infinity,-1,Number.MAX_VALUE])assert.throws(()=>checkCapacity('not-a-real-path',value),/Invalid capacity reservation/);assert.equal(calls,0);}
 finally{fs.statfsSync=native;}
 writeJSON(path.join(run,'receipts','capacity-direct-input.json'),{qualification:false,statfsCalls:calls,realPreflight:false});
});

test('real tiny BASE/candidate hash controls retain precise outcomes',async()=>{
 const base=fs.existsSync(path.join(run,'candidate/base'))?path.join(run,'candidate/base'):exportBase(run);
 const results=await runRegressions(run,repository,base,'safeguard-regression');assert.equal(results.length,8);assert.ok(results.every(r=>r.code===0&&r.complete));
 writeJSON(path.join(run,'receipts','real-regression-safeguard.json'),{results,qualification:false});
});

test('real overflow, spawn error and descendant pipe holder are not successes',async()=>{
 // Expected negative process evidence is isolated from the main attempt's
 // required workers; its rejection and exact result are asserted here.
 const negative=createRun('negative-process-safeguard',{parent:path.join(run,'tmp')});
 const guard=await createStorageGuard(negative,tinyPolicy,{sample:safeSample});let overflow;
 try{overflow=await runCommand(negative,'overflow',process.execPath,['--input-type=module','-e',script(`await new Promise(resolve=>e.captureSpawn(process.execPath,['-e',"process.stdout.write('x'.repeat(4096))"],{stdio:['ignore','pipe','pipe'],maxBuffer:64}).on('close',resolve));`)]);assert.equal(overflow.complete,false);assert.throws(()=>validateCapturedOutput(negative),/Incomplete|Unfinished/);}finally{await guard.close();}
 const separate=createRun('process-outcomes-safeguard',{parent:path.join(run,'tmp')});
 const missing=await runCommand(separate,'missing-executable',path.join(separate,'missing'),[]);assert.equal(missing.complete,false);assert.match(missing.failure,/ENOENT/);
 const held=await runCommand(separate,'descendant',process.execPath,['-e',"require('node:child_process').spawn(process.execPath,['-e','setInterval(()=>{},100)'],{stdio:['ignore',1,2]});setTimeout(()=>process.exit(0),30)"]);
 assert.equal(held.complete,false);assert.equal(held.failure,'unfinished descendants');assert.ok(held.elapsedMs<9000);
 writeJSON(path.join(run,'receipts','negative-process-safeguard.json'),{negative,overflow,missing,held,qualification:false});
});

test('tiny copied candidate CLI agrees with both frozen source-kind outcomes',async()=>{
 if(!fs.existsSync(path.join(run,'candidate/source')))copySources(run,sourceIdentity());
 if(!fs.existsSync(path.join(run,'candidate/base')))exportBase(run);
 const r=await runCommand(run,'safeguard-v2-cli',process.execPath,[path.join(run,'candidate/source/tests/fixtures/replay-score-retirement-v2-cli.js'),run]);assertComplete([r],[r.label]);
 const result=JSON.parse(fs.readFileSync(path.join(run,'logs',r.label+'.stdout')));assert.equal(result.passed,true);assert.equal(result.results.length,4);
});

test('tiny actual hot-journal recovery keeps raw state before mutation and retry',async()=>{
 const helpers=new URL('../fixtures/replay-score-retirement-m2h-helpers.js',import.meta.url).href,restart=new URL('../fixtures/replay-score-retirement-m2h-restart.js',import.meta.url).pathname,core=new URL('../../tools/replay-store.js',import.meta.url).href,adapter=new URL('../../tools/replay-score-retirement-fixture.js',import.meta.url).href;
 const r=await child('sqlite-recovery',`import assert from 'node:assert/strict';import {fixture,request,logical,database} from ${JSON.stringify(helpers)};import {openStore} from ${JSON.stringify(core)};import {retireFixtureScore} from ${JSON.stringify(adapter)};const f=await fixture(null,1),q=request(f,0);database(f.root,db=>db.exec('PRAGMA user_version=12345'));const before=logical(f.root);e.observe('before-crash',{root:f.root,value:before});const crash=e.captureSpawnSync(process.execPath,['--experimental-test-module-mocks',${JSON.stringify(restart)},'hot','0',JSON.stringify(q)],{encoding:'utf8',timeout:15000,maxBuffer:1048576});assert.equal(crash.signal,'SIGKILL');const saved=e.snapshot(f.root);assert.ok(e.manifest(path.join(saved,'tree')).entries.some(v=>v.path.endsWith('-journal')));fs.utimesSync(path.join(f.root,'.manifest.lock'),new Date(0),new Date(0));await assert.rejects(retireFixtureScore(q),{code:'RECOVERY_REQUIRED'});const h=await openStore({root:f.root,mode:'write',recover:true});h.close();const after=logical(f.root);e.observe('pre-retry',{root:f.root,value:after,files:e.fileState(f.root)});assert.deepEqual(after,before);assert.equal((await retireFixtureScore(q)).committedTransactions,5);assert.equal((await retireFixtureScore(q)).committedTransactions,0);e.verifyManifest(path.join(saved,'tree'),JSON.parse(fs.readFileSync(path.join(saved,'original.json'))));f.h.close();`);
 assertComplete([r],[r.label]);
});

test('output write failure fails closed; evidence emission bypasses operation counters',async()=>{
 const native=fs.writeSync;let fired=false;
 fs.writeSync=(fd,b,...args)=>{if(Buffer.isBuffer(b)&&b.includes(Buffer.from('injected-output-failure'))){fired=true;throw Error('synthetic disk write failure');}return native(fd,b,...args);};
 let r;try{r=await child('output-failure',`console.log('injected-output-failure');setInterval(()=>{},100);`);}finally{fs.writeSync=native;}
 assert.ok(fired);assert.equal(r.complete,false);assert.match(r.failure,/output write/);
 const unchanged=await child('counter-isolation',`const native=fs.writeSync;let writes=0;fs.writeSync=(...args)=>{writes++;return native(...args);};try{e.observe('counter-isolation',{observed:1});}finally{fs.writeSync=native;}if(writes!==0)throw Error('Evidence polluted operation counters');`);assertComplete([unchanged],[unchanged.label]);
});

test('live evidence owner prevents sealing and default runner launches no qualification',async()=>{
 const nested=createRun('live-owner-safeguard',{parent:path.join(run,'tmp')});
 writeJSON(path.join(nested,'receipts','active.owner.json'),{label:'deliberately-live-parent',pid:process.pid,processGroup:process.pid});
 assert.throws(()=>assertQuiescent(nested),/Unfinished/);
 const r=await runCommand(run,'default-plan',process.execPath,[path.join(repository,'tools/qualify-m2h.js')]);assertComplete([r],[r.label]);
 const plan=JSON.parse(fs.readFileSync(path.join(run,'logs',r.label+'.stdout')));assert.equal(plan.execute,false);assert.equal(plan.qualified,false);
});

test('owner-receipt EIO after real spawn terminates and reaps before sealing',async()=>{
 const runner=new URL('../../tools/qualify-m2h.js',import.meta.url).href;
 // Fresh imports bind the injected I/O; no injection API in the runner.
 const body=`import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';
 const native=fs.openSync;let fired=false;fs.openSync=(file,...args)=>{if(String(file).endsWith('/owner-EIO.owner.json')){fired=true;throw Error('synthetic owner EIO');}return native(file,...args);};
 const e=await import(${JSON.stringify(helper)}),r=await import(${JSON.stringify(runner)}),root=e.createRun('owner-EIO-safeguard',{parent:path.join(process.env.PAIN_GAIN_QUALIFICATION_RUN,'tmp')});
 const guard=await r.createStorageGuard(root,${JSON.stringify(tinyPolicy)},{sample:${JSON.stringify(safeSample)}});
 const pending=r.runCommand(root,'owner-EIO',process.execPath,['-e','setInterval(()=>{},100)'],{timeout:3000});assert.throws(()=>r.assertQuiescent(root),/Unfinished/);
 const result=await pending;await guard.close();assert.ok(fired);assert.match(result.failure,/receipt.*synthetic owner EIO/);assert.equal(result.complete,false);assert.equal(result.exitSeen,true);assert.equal(result.closed,true);assert.equal(result.unreaped,false);assert.ok(result.elapsedMs<8500);assert.throws(()=>process.kill(result.pid,0),{code:'ESRCH'});assert.throws(()=>process.kill(-result.processGroup,0),{code:'ESRCH'});assert.equal(r.assertQuiescent(root),true);assert.throws(()=>r.assertComplete([result],['owner-EIO']));e.writeJSON(path.join(root,'receipts','regression.json'),{result,reaped:true,qualified:false});console.log(JSON.stringify({root,result}));`;
 const result=await runCommand(run,'owner-EIO-regression',process.execPath,['--input-type=module','-e',body],{timeout:10000});assertComplete([result],[result.label]);
});

test('executed results reconcile with TAP/spec summaries and reject review probes',()=>{
 const root=tiny('reporter-regressions-'),summary='# tests 1\n# suites 0\n# pass 1\n# fail 0\n# cancelled 0\n# skipped 0\n# todo 0\n# duration_ms 1.2\n',tap='TAP version 13\nok 1 - control\n1..1\n';
 const cases={summaryOnly:summary,wrongPlan:tap.replace('1..1','1..2')+summary,bailout:'TAP version 13\nBail out! incomplete\n'+summary,trailing:tap+summary+'not ok 2 - late\n',zero:summary.replace('tests 1','tests 0').replace('pass 1','pass 0'),truncated:tap+summary.slice(0,summary.indexOf('# duration_ms')),duplicate:tap+summary+summary,wrongId:tap.replace('ok 1','ok 2')+summary};
 for(const [name,text]of Object.entries(cases)){const file=path.join(root,name+'.tap');fs.writeFileSync(file,text,{flag:'wx'});assert.throws(()=>validateTap(file),undefined,name);}
 for(const [name,text]of Object.entries({tap:tap+summary,spec:'✔ control (1.2ms)\n'+summary.replaceAll('#','ℹ')})){const file=path.join(root,name);fs.writeFileSync(file,text,{flag:'wx'});assert.equal(validateTap(file),true);}
});

test('raw capture bytes and outcome consistency are required; expected fault exits remain valid observations',()=>{
 const root=tiny('capture-regressions-');fs.mkdirSync(path.join(root,'logs'));
 const good={complete:true,captureFailure:null,error:null,exitSeen:true,closed:true,observedOutcome:true,code:0,signal:null,bytes:{stdout:3,stderr:0}};
 const check=(name,result,{out='ok\n',omit=false}={})=>{const dir=path.join(root,name);fs.mkdirSync(dir);fs.mkdirSync(path.join(dir,'logs'));const base=path.join(dir,'logs','worker');writeJSON(base+'.started.json',{command:process.execPath,args:['synthetic']});writeJSON(base+'.completed.json',result);if(!omit){fs.writeFileSync(base+'.stdout',out);fs.writeFileSync(base+'.stderr','');}return()=>validateCapturedOutput(dir);};
 assert.equal(check('positive',good)().length,1);assert.equal(check('expected-kill',{...good,code:null,signal:'SIGKILL'})().length,1);assert.equal(check('expected-nonzero',{...good,code:2})().length,1);
 for(const [name,value,options]of [['missing',good,{omit:true}],['length',good,{out:'o'}],['signal',{...good,signal:'SIGKILL'}],['exit',{...good,exitSeen:false}],['closure',{...good,closed:false}],['overflow',{...good,captureFailure:'overflow'}]])assert.throws(check(name,value,options));
});

test('manifest rejects both split and merged link identities with valid copies',()=>{
 const source=tiny('link-equivalence-');for(const name of ['a','c'])fs.writeFileSync(path.join(source,name),'same');fs.linkSync(path.join(source,'a'),path.join(source,'b'));const m=manifest(source);
 const positive=tiny('link-positive-');copyManifest(source,positive,m);assert.equal(verifyManifest(positive,m),true);
 const merged=tiny('link-merged-');for(const name of ['a','b','c']){if(name==='a')fs.writeFileSync(path.join(merged,name),'same');else fs.linkSync(path.join(merged,'a'),path.join(merged,name));}assert.throws(()=>verifyManifest(merged,m),/hard-link/);
 const split=tiny('link-split-');for(const name of ['a','b','c'])fs.writeFileSync(path.join(split,name),'same');assert.throws(()=>verifyManifest(split,m),/hard-link/);
});

test('actual inventory contents and per-call phase closure reject label-only evidence',()=>{
 const hash=value=>createHash('sha256').update(value).digest('hex'),root=tiny('phase-proof-'),roots=[tiny('store-proof-a-'),tiny('store-proof-b-')],all=[],g={gate:'m2d',phase:'generate',schema:1,R:null,F:null,key:'mock/m2d/1',roots,base:path.join(root,'worker'),argv:['synthetic-worker','generate','1',...roots],start:{stage:'mock'},end:{code:0,signal:null}};
 const stores=[];
 for(const store of roots){fs.mkdirSync(path.join(store,'store-v3/synthetic'),{recursive:true});fs.writeFileSync(path.join(store,'manifest.json'),JSON.stringify({version:3,storage:'sqlite-sidecars',payloadVersion:1,schemaVersion:1,storeId:'synthetic',database:'store-v3/synthetic/index.sqlite'}));fs.writeFileSync(path.join(store,'.storage-v3-fixture'),JSON.stringify({storeId:'synthetic'}));fs.writeFileSync(path.join(store,'store-v3/synthetic/index.sqlite'),'tiny synthetic database bytes; never opened');const value=Object.fromEntries(['manifest.json','.storage-v3-fixture','store-v3/synthetic/index.sqlite'].map(p=>[p,{bytes:fs.statSync(path.join(store,p)).size,hash:hash(fs.readFileSync(path.join(store,p)))}]));
  assert.equal(validateInventory(store,value,{current:true}),true);assert.throws(()=>validateInventory(store,{},{}));assert.throws(()=>validateInventory(store,{'manifest.json':value['manifest.json']},{current:true}),/file set/);
  all.push({stage:'mock',argv:['node',...g.argv],label:'phase-inventory',value:{root:store,phase:'generate',schema:1,value}},{stage:'mock',argv:['node',...g.argv],label:'m2d-query-plan',value:{root:store,phase:'generate',schema:1,plan:[{id:1,parent:0,detail:'SEARCH records USING INDEX synthetic'}]}});stores.push({count:stores.length?1000:10,inventoryHash:hash(JSON.stringify(value)),unrelatedBytes:629145600});
 }
 // Tiny explicit validator inputs, not resource-gate evidence or SQLite stores.
 fs.writeFileSync(g.base+'.stdout',JSON.stringify({phase:'generate',schema:1,elapsedMs:1,maxRssBytes:1024,stores}));assert.ok(validatePhaseEvidence(run,g,all));
 for(const bad of [all.filter(o=>o.label!=='m2d-query-plan'),all.map(o=>({...o,value:{root:o.value.root,phase:'generate',schema:1}})),all.map(o=>({...o,argv:['node','wrong-worker']})),[...all,all[0]]])assert.throws(()=>validatePhaseEvidence(run,g,bad));
 const missing={...g,roots:[path.join(run,'tmp','missing-required-store'),roots[1]]};assert.throws(()=>validatePhaseEvidence(run,missing,all));
 const operation={...g,phase:'operations',argv:['synthetic-worker','operations'],base:path.join(root,'operation')},calls=[];
 const runs=[];for(const [i,store]of roots.entries())for(const [q,reportMode]of ['full','compact'].entries()){const report={kind:'synthetic',q},metrics={sql:1,pragmas:0,rows:1,opens:12,bytes:123,reads:12,maxChunk:64,writes:0,metadataOpens:1,unselected:0};calls.push({stage:'mock',argv:['node',...operation.argv],label:'call-observation',value:{root:store,report,metrics}});runs.push({count:[10,1000][i],reportMode,reportHash:hash(JSON.stringify(report)+'\n'),...metrics});}
 fs.writeFileSync(operation.base+'.stdout',JSON.stringify({phase:'operations',schema:1,elapsedMs:1,maxRssBytes:1024,runs}));assert.ok(validatePhaseEvidence(run,operation,calls));assert.throws(()=>validatePhaseEvidence(run,operation,calls.slice(1)));
 writeJSON(path.join(root,'valid-call-observations.json'),calls);
 for(const field of ['bytes','opens','reads','unselected','metadataOpens'])for(const side of ['observation','receipt','both']){
  const altered=structuredClone(calls),rows=structuredClone(runs),probe={...operation,base:path.join(root,field+'-'+side)};
  if(side!=='receipt')delete altered[0].value.metrics[field];if(side!=='observation')delete rows[0][field];
  fs.writeFileSync(probe.base+'.stdout',JSON.stringify({phase:'operations',schema:1,elapsedMs:1,maxRssBytes:1024,runs:rows}));writeJSON(probe.base+'.observations.json',altered);
  assert.throws(()=>validatePhaseEvidence(run,probe,altered),new RegExp('Missing/malformed .*'+field));
 }
 assert.throws(()=>validatePredecessorEvidence(run));assert.throws(()=>validateResourceEvidence(run));
});

// Independent literal controls match producer layouts, not counterSchemas.
// Counts are deliberately tiny synthetic validator inputs, never gate results.
const counterControls={
 store:{sql:0,rows:0,connections:0,locks:0,payloadOpens:0,payloadReadBytes:0,payloadWriteBytes:0,fsReads:0,fsWrites:0},
 m2a:{sql:0,rows:0,opens:0,reads:0,bytes:0,openPaths:{},readPaths:{}},
 m2b:{opens:0,closes:0,peakHandles:0,reads:0,manifestBytes:0,markerBytes:0,peakElement:0,records:0},
 m2c:{sql:0,pragmas:0,rows:0,opens:0,reads:0,bytes:0,maxChunk:0,writes:0,metadataOpens:0,openPaths:{'/synthetic/selected':0},readPaths:{'/synthetic/selected':0}},
 m2d:{sql:0,pragmas:0,rows:0,opens:0,bytes:0,reads:0,maxChunk:0,writes:0,metadataOpens:0,unselected:0},
 m2e:{sql:0,pragmas:0,rows:0,opens:0,closes:0,bytes:0,reads:0,maxChunk:0,writes:0,metadataOpens:0,unselected:0},
 m2f:{sql:0,pragmas:0,rows:0,metadataOpens:0,connections:0,transactions:0,commits:0,rollbacks:0,payloadOpens:0,payloadReadBytes:0,payloadWrites:0,corpusScans:0},
 m2g:{sql:0,pragmas:0,statements:0,rows:0,pages:0,reviewerRows:0,metadataOpens:0,connections:0,transactions:0,commits:0,rollbacks:0,payloadOpens:0,payloadReadBytes:0,payloadWrites:0,corpusScans:0},
 m2h:{sql:0,pragmas:0,statements:0,rows:0,pages:0,reviewerRows:0,metadataOpens:0,connections:0,transactions:0,commits:0,readTransactions:0,readCommits:0,rollbacks:0,artifactOpens:0,verificationReads:0,verificationBytes:0,eofReads:0,unlinks:0,fsyncs:0,unrelatedAccess:0,artifactWrites:0,corpusScans:0,affectedRows:0,directRows:0,cascadeRows:0,diagnosticQueries:0}
};
function counterPair(gate){
 const metrics=structuredClone(counterControls[['m1','c1'].includes(gate)?'store':gate]);
 // Literal schema-only controls supplement the actual producer checks below.
 if(gate==='m2g')Object.assign(metrics,{readTransactions:0,readCommits:0});
 const call={metrics},receipt=['m1','c1'].includes(gate)?{metrics:structuredClone(metrics)}:structuredClone(metrics);
 if(gate==='m2c'){delete receipt.openPaths;delete receipt.readPaths;}
 if(gate==='m2a'){call.core=structuredClone(counterControls.store);receipt.core=structuredClone(call.core);}
 if(gate==='m2a'||gate==='m2b'){Object.assign(call,{bytes:0,calls:0,maxChunk:0});Object.assign(receipt,{outputBytes:0,[gate==='m2a'?'sinkCalls':'calls']:0,maxChunk:0});}
 if(gate==='m2h'){call.result={kind:'already-retired',filesPlanned:null,filesUnlinked:0,filesCheckpointed:0,committedTransactions:0};receipt.result=structuredClone(call.result);}
 return{call,receipt};
}

test('required counter schemas reject missing fields independently for every supported gate',()=>{
 const root=tiny('all-counter-schemas-');
 for(const gate of ['m1','c1','m2a','m2b','m2c','m2d','m2e','m2f','m2g','m2h']){
  const positive=counterPair(gate);writeJSON(path.join(root,gate+'-zero-control.json'),positive);assert.equal(validateCallCounters(gate,positive.call,positive.receipt),true);
  const expected=Object.keys(positive.call.metrics).filter(k=>!['openPaths','readPaths'].includes(k));assert.deepEqual([...counterSchemas[gate]].sort(),expected.sort());
  for(const field of expected)for(const side of ['observation','receipt','both']){
   const {call,receipt}=counterPair(gate);if(side!=='receipt')delete call.metrics[field];if(side!=='observation')delete (['m1','c1'].includes(gate)?receipt.metrics:receipt)[field];
   writeJSON(path.join(root,gate+'-'+field+'-'+side+'.json'),{call,receipt});assert.throws(()=>validateCallCounters(gate,call,receipt),new RegExp('Missing/malformed .*'+field));
  }
 }
});

for(const field of ['bytes','opens','reads','unselected','metadataOpens'])test('M2d rejects malformed required '+field+' in either or both records',()=>{
 const root=tiny('malformed-'+field+'-');
 const values=[null,false,'0',-1,0.5,Number.MAX_SAFE_INTEGER+1,{},[],NaN,Infinity,undefined];
 for(const [i,value]of values.entries())for(const side of ['observation','receipt','both']){
  const {call,receipt}=counterPair('m2d');if(side!=='receipt')call.metrics[field]=value;if(side!=='observation')receipt[field]=value;
  // JSON cannot represent NaN/Infinity/undefined; retain the exact mutation
  // description as well as the serialized input. Assertions use actual values.
  writeJSON(path.join(root,i+'-'+side+'.json'),{mutation:{field,side,type:typeof value,text:String(value)},call,receipt});
  assert.throws(()=>validateCallCounters('m2d',call,receipt),new RegExp('Missing/malformed .*'+field));
 }
 for(const value of [0,1,Number.MAX_SAFE_INTEGER]){const {call,receipt}=counterPair('m2d');call.metrics[field]=receipt[field]=value;assert.equal(validateCallCounters('m2d',call,receipt),true);writeJSON(path.join(root,'valid-'+value+'.json'),{call,receipt});}
 const {call,receipt}=counterPair('m2d');receipt[field]=1;assert.throws(()=>validateCallCounters('m2d',call,receipt),/metric mismatch/);
});

test('counter producer layouts preserve aliases, observation-only maps and terminal null counts',()=>{
 const root=tiny('counter-formats-');
 for(const gate of ['m2a','m2b'])for(const [side,field]of [['call','bytes'],['call','calls'],['call','maxChunk'],['receipt','outputBytes'],['receipt',gate==='m2a'?'sinkCalls':'calls'],['receipt','maxChunk']]){
  const p=counterPair(gate);delete p[side][field];assert.throws(()=>validateCallCounters(gate,p.call,p.receipt),/Missing\/malformed/);writeJSON(path.join(root,gate+'-'+side+'-'+field+'.json'),p);
 }
 for(const side of ['call','receipt'])for(const field of Object.keys(counterControls.store)){const p=counterPair('m2a');delete p[side].core[field];assert.throws(()=>validateCallCounters('m2a',p.call,p.receipt),/Missing\/malformed/);}
 for(const gate of ['m2a','m2c'])for(const field of ['openPaths','readPaths']){
  const p=counterPair(gate);delete p.call.metrics[field];assert.throws(()=>validateCallCounters(gate,p.call,p.receipt),/Missing/);
  for(const value of [null,[],{'/selected':-1},{'/selected':'0'}]){p.call.metrics[field]=value;assert.throws(()=>validateCallCounters(gate,p.call,p.receipt),/Malformed/);}
 }
 const old={call:{metrics:counterControls.m2g},receipt:counterControls.m2g};writeJSON(path.join(root,'old-m2g-producer-gap.json'),old);assert.throws(()=>validateCallCounters('m2g',old.call,old.receipt),/readTransactions/);
 for(const side of ['call','receipt'])for(const field of ['filesPlanned','filesUnlinked','filesCheckpointed','committedTransactions']){const p=counterPair('m2h');delete p[side].result[field];assert.throws(()=>validateCallCounters('m2h',p.call,p.receipt),/Missing\/malformed/);}
 const h=counterPair('m2h');h.call.result.kind=h.receipt.result.kind='retired';assert.throws(()=>validateCallCounters('m2h',h.call,h.receipt),/filesPlanned/);h.call.result.filesPlanned=h.receipt.result.filesPlanned=0;assert.equal(validateCallCounters('m2h',h.call,h.receipt),true);
});

test('M2d retains computed plan before assertion without executing generation',()=>{
 const source=fs.readFileSync(new URL('../fixtures/replay-score-analysis-m2d-worker.js',import.meta.url),'utf8'),line=source.split('\n').find(l=>l.includes("evidence.observe('m2d-query-plan'"));assert.ok(line);
 const start=line.indexOf('const plan='),end=line.indexOf('}finally');const statement=line.slice(start,end),root='synthetic-plan-root',schema=1,phase='generate';
 for(const bad of [false,true]){const rows=[{detail:bad?'SCAN records':'SEARCH records USING INDEX selected'}],events=[],db={prepare(sql){assert.equal(sql,"EXPLAIN QUERY PLAN SELECT key FROM records WHERE collection='score' LIMIT 1");return{all(){events.push('query');return rows;}};}},evidence={observe(label,value){events.push('saved');assert.equal(label,'m2d-query-plan');assert.deepEqual(value,{root,schema,phase,plan:rows});}};
  const execute=()=>Function('db','evidence','assert','root','schema','phase',statement)(db,evidence,assert,root,schema,phase);if(bad)assert.throws(execute);else execute();assert.deepEqual(events,['query','saved']);
 }
});

test('full logical inventory includes every schema-1 and schema-2 table',async()=>{
 const {makeFixture}=await import('../fixtures/replay-combined-analysis-m2e-store.js'),{logical}=await import('../fixtures/replay-review-m2f-helpers.js');
 for(const schema of [1,2]){
  const f=await makeFixture(schema);f.h.close();const value=logical(f.root);
  writeJSON(path.join(run,'inventories','logical-positive-'+schema+'.json'),{qualification:false,root:f.root,value});
  assert.equal(Object.hasOwn(value,'map_repairs'),schema===1);
  assert.equal(validateLogicalInventory(value,schema),true);
  const missing={...value};delete missing[schema===1?'migration_progress':'catalog_artifact_events'];
  assert.throws(()=>validateLogicalInventory(missing,schema),/Incomplete/);
  if(schema===1){
   const withoutMapRepair={...value};delete withoutMapRepair.map_repairs;
   assert.throws(()=>validateLogicalInventory(withoutMapRepair,schema),/Incomplete/);
  }
  const unexpected=schema===1?{...value,unexpected_table:[]}:{...value,map_repairs:[]};
  assert.throws(()=>validateLogicalInventory(unexpected,schema),/Incomplete/);
 }
});

const moduleUrl=relative=>pathToFileURL(path.join(repository,relative)).href;
const retainedObservations=()=>fs.readdirSync(path.join(run,'inventories')).filter(n=>n.endsWith('.json')).sort().map(n=>JSON.parse(fs.readFileSync(path.join(run,'inventories',n))));

test('actual M1/C1 producers retain tiny inventories and counters on success and assertion failure',async()=>{
 const result=await child('inline-producers',`import assert from 'node:assert/strict';import {DatabaseSync} from 'node:sqlite';
 process.argv[2]='evidence-producer-import';
 const m1=await import(${JSON.stringify(moduleUrl('tests/unit/replay-store-payloads.test.js'))}),c1=await import(${JSON.stringify(moduleUrl('tests/unit/replay-catalog.test.js'))}),records=[];
 const {createFixtureStore,openStore,recordKey,recordOwner}=await import(${JSON.stringify(moduleUrl('tools/replay-store.js'))}),{createCatalogFixture}=await import(${JSON.stringify(moduleUrl('tools/replay-catalog.js'))}),{jsonChunks,digestChunks}=await import(${JSON.stringify(moduleUrl('tools/replay-store-payloads.js'))});
 const replayId='b'.repeat(24),mapId='a'.repeat(64),key=i=>({collection:'log',replayId,fingerprint:i.toString(16).padStart(64,'0')});
 async function publish(s,i,pointer,role){const k=key(i),source=()=>jsonChunks({tiny:i});await s.withWriter(async w=>{const ref=await w.publishPayload({owner:recordOwner(k),pointer,role,source:source(),evidenceOnly:true,...digestChunks(source())});w.transaction(tx=>{tx.insertEntity({kind:'record',key:recordKey(k),ordinal:i,value:{mapId}});tx.finishPublication({recordKey:k,payloadRefs:[ref]});tx.setProperty({owner:recordOwner(k),pointer,ordinal:2,payloadRef:ref});});});}
 for(const [gate,p]of [['m1',m1],['c1',c1]]){const root=e.evidenceTemp(path.join(process.env.TMPDIR,'pain-gain-store-v3-fixture-'));let handle=await (gate==='m1'?createFixtureStore:createCatalogFixture)({root,filesystem:'local-apfs'});const count=gate==='m1'?10:0,rows=[];try{
  if(gate==='m1'){
   process.argv=[process.execPath,'tiny-M1-producer','scale-worker',root,'generate'];p.retainScaleInventory(root,'before');
   await handle.withWriter(w=>w.transaction(tx=>{tx.insertEntity({kind:'map',key:mapId,ordinal:0});tx.insertEntity({kind:'replay',key:replayId,ordinal:0,value:{mapId}});}));
   // Ten tiny payloads exercise the fixed file roles, NOT the 600 MiB gate.
   for(let i=0;i<10;i++)await publish(handle,i,'/large','extensions');p.retainScaleInventory(root,'after');handle.close();handle=await openStore({root,mode:'write'});
  }
  process.argv=[process.execPath,'tiny-'+gate+'-producer',root,gate==='m1'?'operations':'all'];p.retainScaleInventory(root,'before');
  for(const failed of [false,true]){handle.resetMetrics();const action=async()=>{if(gate==='m1')handle.getRecord(key(0));else handle.getCapture(key(0));assert.equal(failed,false,'intentional assertion after actual read');};
   if(failed)await assert.rejects(p.observeScaleCall(handle,count,'lookup',action),/intentional assertion/);else await p.observeScaleCall(handle,count,'lookup',action);
   rows.push({count,operation:'lookup',op:'lookup',metrics:{...handle.metrics},expectedFailure:failed});
  }
  if(gate==='m1')for(const count of [10,1000])await publish(handle,count+10000,'/summary','summaries');
  let counts;if(gate==='c1'){const db=new DatabaseSync(path.join(root,JSON.parse(fs.readFileSync(path.join(root,'manifest.json'))).database),{readOnly:true});try{counts=p.catalogFixtureCounts(handle,count,db);}finally{db.close();}}
  records.push({gate,root,rows,counts});
 }finally{try{p.retainScaleInventory(root,'after');}finally{handle.close();}}}
 e.writeJSON(path.join(process.env.PAIN_GAIN_QUALIFICATION_RUN,'receipts','actual-inline-producers.json'),{qualification:false,records});`);
 assertComplete([result],[result.label]);const records=JSON.parse(fs.readFileSync(path.join(run,'receipts/actual-inline-producers.json'))).records,all=retainedObservations(),negative=tiny('inline-invalid-');
 for(const {gate,root,rows,counts}of records){const phase=gate==='m1'?'operations':'all',obs=all.filter(o=>o.value?.root===root&&o.argv.at(-1)===phase),calls=obs.filter(o=>o.label===gate+'-call');assert.equal(calls.length,2);assert.equal(validateInlineInventories(gate,root,obs,phase),true);
  calls.forEach((o,i)=>assert.equal(validateCallCounters(gate,o.value,rows[i]),true));assert.ok(calls.every(o=>o.value.metrics.sql>0));
  const phases=[[phase,obs]],generated=all.filter(o=>o.value?.root===root&&o.argv.at(-1)==='generate');
  if(gate==='m1'){assert.equal(validateInlineInventories(gate,root,generated,'generate'),true);phases.push(['generate',generated]);assert.equal(validateM1InventoryLinkage(root,generated,obs),true);}
  for(const [which,observations]of phases)for(const moment of ['before','after']){
   const missing=observations.filter(o=>o.value.moment!==moment);writeJSON(path.join(negative,gate+'-'+which+'-missing-'+moment+'.json'),missing);assert.throws(()=>validateInlineInventories(gate,root,missing,which),/full inventory/);
   for(const [name,edit]of [['missing-manifest',v=>delete v['manifest.json']],['manifest-only',v=>{for(const p of Object.keys(v))if(p!=='manifest.json')delete v[p];}],['missing-marker',v=>delete v['.storage-v3-fixture']],['missing-database',v=>delete v[Object.keys(v).find(p=>p.endsWith('/index.sqlite'))]],['missing-payload',v=>{const p=Object.keys(v).find(p=>p.includes('/extensions/'));delete v[p??'.storage-v3-fixture'];}]]){
    const incomplete=structuredClone(observations);edit(incomplete.find(o=>o.value.moment===moment).value.files);writeJSON(path.join(negative,gate+'-'+which+'-'+moment+'-'+name+'.json'),incomplete);assert.throws(()=>validateInlineInventories(gate,root,incomplete,which));
   }
  }
  if(gate==='m1'){
   const changed=structuredClone(generated),files=changed.find(o=>o.value.moment==='after').value.files,db=Object.keys(files).find(p=>p.endsWith('/index.sqlite'));files[db].hash='0'.repeat(64);
   writeJSON(path.join(negative,'m1-generation-link-mismatch.json'),changed);
   const native={readFileSync:fs.readFileSync,readdirSync:fs.readdirSync,statSync:fs.statSync,lstatSync:fs.lstatSync};let reads=0;
   try{for(const name of Object.keys(native))fs[name]=()=>{reads++;throw Error('Historical linkage read current files');};assert.equal(validateM1InventoryLinkage(root,generated,obs),true);assert.throws(()=>validateM1InventoryLinkage(root,changed,obs),/inventory linkage/);assert.throws(()=>validateM1InventoryLinkage(root,generated,obs.filter(o=>o.value.moment!=='before')),/full inventory/);assert.equal(reads,0);}finally{Object.assign(fs,native);}
   writeJSON(path.join(run,'receipts','m1-historical-linkage.json'),{qualification:false,currentFilesystemReads:reads,validAccepted:true,mismatchedAndMissingRejected:true});
  }
  if(gate==='c1')for(const [name,edit]of [['store-identity',files=>{const db=Object.keys(files).find(p=>p.endsWith('/index.sqlite')),different=db.replace(/store-v3\/[^/]+\//,'store-v3/00000000-0000-4000-8000-000000000000/');files[different]=files[db];delete files[db];}],['immutable-marker',files=>files['.storage-v3-fixture'].hash='0'.repeat(64)]]){
   const changed=structuredClone(obs);edit(changed.find(o=>o.value.moment==='before').value.files);writeJSON(path.join(negative,'c1-phase-link-'+name+'.json'),changed);
   const native=fs.lstatSync;let reads=0;try{fs.lstatSync=()=>{reads++;throw Error('Historical mismatch reached current filesystem');};assert.throws(()=>validateInlineInventories(gate,root,changed,phase),/identity changed|immutable file changed/);assert.equal(reads,0);}finally{fs.lstatSync=native;}
  }
  if(counts){assert.equal(validateCatalogFixtureCounts(counts),true);for(const edit of [v=>delete v.tableCounts.catalog_captures,v=>v.tableCounts.catalog_captures='0',v=>v.count=1,v=>delete v.tableCounts]){const bad=structuredClone(counts);edit(bad);writeJSON(path.join(negative,'counts-'+seq+++'.json'),bad);assert.throws(()=>validateCatalogFixtureCounts(bad));}}
 }
});

for(const gate of ['m2e','m2g'])test('actual '+gate+' producer measurements agree with runner under both schemas',async()=>{
 const result=await child(gate+'-producer',`import assert from 'node:assert/strict';process.argv[2]='evidence-producer-import';
 const {makeFixture}=await import(${JSON.stringify(moduleUrl('tests/fixtures/replay-combined-analysis-m2e-store.js'))}),records=[];
 const gate=${JSON.stringify(gate)},producer=await import(${JSON.stringify(moduleUrl(gate==='m2e'?'tests/fixtures/replay-combined-analysis-m2e-worker.js':'tests/fixtures/replay-score-review-m2g-worker.js'))});
 const {analyzeFixtureCombinedReplay}=await import(${JSON.stringify(moduleUrl('tools/replay-combined-analysis-fixture.js'))}),g=await import(${JSON.stringify(moduleUrl('tests/fixtures/replay-score-review-m2g-helpers.js'))});
 for(const schema of [1,2]){const f=await makeFixture(schema);try{
  if(gate==='m2g')await g.seed(f,1);
  for(const q of [0,1]){let value;
   if(gate==='m2e')value=await producer.measuredCall(f.root,new Set(f.selected.map(p=>path.join(f.root,p.path))),()=>analyzeFixtureCombinedReplay({...f.options,reportMode:q?'compact':'full'}));
   else{value=await producer.measuredCall(g.request(f,0,g.task(0)),'2026-10-06T00:02:00.000Z');producer.successfulTransactions(value.metrics,q===0);assert.ok(value.metrics.readTransactions>0);}
   records.push({root:f.root,schema,q,...value});
  }
 }finally{f.h.close();}}
 e.writeJSON(path.join(process.env.PAIN_GAIN_QUALIFICATION_RUN,'receipts','actual-'+gate+'-producer.json'),{qualification:false,large:false,records});`);
 assertComplete([result],[result.label]);const records=JSON.parse(fs.readFileSync(path.join(run,'receipts','actual-'+gate+'-producer.json'))).records,all=retainedObservations(),negative=tiny(gate+'-invalid-');assert.equal(records.length,4);
 for(const [i,r]of records.entries()){const calls=all.filter(o=>o.label==='call-observation'&&o.value?.root===r.root);const call=calls[r.q].value,receipt={...r.metrics,result:r.result};assert.equal(validateCallCounters(gate,call,receipt),true);
  if(gate==='m2e')assert.equal(r.metrics.closes,12);else{assert.equal(r.metrics.commits,r.q===0?1:0);assert.equal(r.metrics.readCommits,r.metrics.readTransactions);}
  for(const field of gate==='m2e'?['closes']:['readTransactions','readCommits'])for(const side of ['observation','receipt','both']){const c=structuredClone(call),p=structuredClone(receipt);if(side!=='receipt')delete c.metrics[field];if(side!=='observation')delete p[field];writeJSON(path.join(negative,i+'-'+field+'-'+side+'.json'),{call:c,receipt:p});assert.throws(()=>validateCallCounters(gate,c,p),new RegExp(field));}
 }
});

test('legacy generation records enforce their own formats and unchanged payload requirements',()=>{
 const root=tiny('legacy-format-'),common={phase:'generate',elapsedMs:1,maxRssBytes:1024},controls={m1:{...common,bytes:629145600,metrics:counterControls.store},m2a:{...common,schema:1,unrelatedBytes:629145600},m2b:{...common,pretty:false,results:[10,1000].map(count=>({count,unrelatedBytes:629145600,manifestBytes:629145601}))}};
 // Format-only records: these constants are NOT measurements or generated payloads.
 for(const [gate,value]of Object.entries(controls)){writeJSON(path.join(root,gate+'-format-only.json'),{qualification:false,synthetic:true,value});assert.equal(validateLegacyGeneration(gate,value,{schema:1,pretty:false}),true);
  for(const field of Object.keys(value)){const bad=structuredClone(value);delete bad[field];writeJSON(path.join(root,gate+'-missing-'+field+'.json'),bad);assert.throws(()=>validateLegacyGeneration(gate,bad,{schema:1,pretty:false}));}
  for(const bad of [{...value,elapsedMs:'1'},{...value,elapsedMs:60001},{...value,maxRssBytes:null}])assert.throws(()=>validateLegacyGeneration(gate,bad,{schema:1,pretty:false}));
 }
 for(const field of Object.keys(counterControls.store)){const value=structuredClone(controls.m1);delete value.metrics[field];assert.throws(()=>validateLegacyGeneration('m1',value),new RegExp(field));}
 for(const schema of [1,2])assert.equal(validateLegacyGeneration('m2a',{...controls.m2a,schema},{schema}),true);
 for(const pretty of [false,true])assert.equal(validateLegacyGeneration('m2b',{...controls.m2b,pretty},{pretty}),true);
 for(const field of ['count','unrelatedBytes','manifestBytes'])for(const malformed of [undefined,null,'0',-1,0.5]){const value=structuredClone(controls.m2b);value.results[0][field]=malformed;assert.throws(()=>validateLegacyGeneration('m2b',value,{pretty:false}));}
});

test('referenced generation receipts must exist, remain inside the attempt and match captured generation',()=>{
 const generation={phase:'generate',schema:1,stores:[{count:10},{count:1000}]},root=tiny('generation-closure-'),file=path.join(root,'generation.json');writeJSON(file,generation);
 for(const gate of ['m2d','m2e'])for(const phase of ['operations','preservation']){const g={gate,phase,argv:['worker',phase,'1','a','b',file]};assert.equal(validateGenerationReceipt(run,g,generation),file);
  assert.throws(()=>validateGenerationReceipt(run,g,{...generation,schema:2}),/mismatch/);assert.throws(()=>validateGenerationReceipt(run,{...g,argv:[...g.argv.slice(0,-1),path.join(run,'candidate/generation.json')]},generation),/Foreign/);
  const missing=path.join(tiny('missing-generation-'),'generation.json');assert.throws(()=>validateGenerationReceipt(run,{...g,argv:[...g.argv.slice(0,-1),missing]},generation));
 }
});

test('actual supervisor output and CPU observations close M2f/M2g/M2h evidence',async()=>{
 const receipts=tiny('supervisor-producer-'),args=['--input-type=module','-e',"const at=performance.now(),cpu=process.cpuUsage();console.log(JSON.stringify({phase:'operations',schema:1,elapsedMs:performance.now()-at,cpu:process.cpuUsage(cpu),maxRssBytes:process.resourceUsage().maxRSS*1024}));"];
 const r=await child('supervisor-producer',`const {phase}=await import(${JSON.stringify(moduleUrl('tests/fixtures/replay-review-m2f-process.js'))});const result=await phase(${JSON.stringify(args)},30000,${JSON.stringify(receipts)},'operations');e.writeJSON(path.join(process.env.PAIN_GAIN_QUALIFICATION_RUN,'receipts','actual-supervisor.json'),{qualification:false,...result});`);assertComplete([r],[r.label]);
 const actual=JSON.parse(fs.readFileSync(path.join(run,'receipts/actual-supervisor.json'))),capture=validateCapturedOutput(run).find(v=>JSON.stringify(v.start.args)===JSON.stringify(args));assert.ok(capture);assert.equal(validateCpu(actual.result.cpu),true);
 for(const gate of ['m2f','m2g','m2h']){
  const g={...capture,gate,phase:'operations',receipts};assert.equal(validateSupervisorEvidence(run,g,actual.result),true);
  for(const omit of ['operations.process.json','operations.stdout.log','operations.stderr.log','operations.json']){const dir=tiny('supervisor-missing-');for(const file of fs.readdirSync(receipts).filter(f=>f!==omit))fs.copyFileSync(path.join(receipts,file),path.join(dir,file),fs.constants.COPYFILE_EXCL);assert.throws(()=>validateSupervisorEvidence(run,{...g,receipts:dir},actual.result));}
  for(const [file,bytes]of [['operations.stdout.log','wrong stdout'],['operations.stderr.log','wrong stderr'],['operations.json',JSON.stringify({...actual.result,schema:2})]]){const dir=tiny('supervisor-mismatch-');for(const name of fs.readdirSync(receipts).filter(f=>f!==file))fs.copyFileSync(path.join(receipts,name),path.join(dir,name),fs.constants.COPYFILE_EXCL);fs.writeFileSync(path.join(dir,file),bytes,{flag:'wx'});assert.throws(()=>validateSupervisorEvidence(run,{...g,receipts:dir},actual.result),/mismatch/);}
  for(const [i,edit]of [p=>p.signal='SIGKILL',p=>p.failure='deadline',p=>p.unreaped=true,p=>delete p.parentPeakRssBytes,p=>p.elapsedMs='1',p=>p.deadline=60000,p=>p.args=['wrong']].entries()){const dir=tiny('supervisor-invalid-'+i+'-');for(const file of fs.readdirSync(receipts)){const from=path.join(receipts,file),to=path.join(dir,file);if(file.endsWith('.process.json')){const value=JSON.parse(fs.readFileSync(from));edit(value);writeJSON(to,value);}else fs.copyFileSync(from,to,fs.constants.COPYFILE_EXCL);}assert.throws(()=>validateSupervisorEvidence(run,{...g,receipts:dir},actual.result));}
 }
 for(const field of ['user','system'])for(const value of [undefined,null,false,'0',-1,0.5,Infinity]){const cpu={...actual.result.cpu,[field]:value};assert.throws(()=>validateCpu(cpu),new RegExp(field));}assert.throws(()=>validateCpu(undefined));assert.equal(validateCpu({user:0,system:0}),true);
});
