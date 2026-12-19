import * as evidence from './qualification-evidence.js';
import fs from 'node:fs';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {mock} from 'node:test';
import {DatabaseSync} from 'node:sqlite';
import * as core from '../../tools/replay-store.js';
import * as catalog from '../../tools/replay-catalog.js';
import {makeFixture} from './replay-combined-analysis-m2e-store.js';
import {isPrimaryFailure} from './replay-review-m2f-helpers.js';
import {logical,json,clock,key,request} from './replay-score-review-m2g-helpers.js';
const schema=Number(process.argv[2]),f=await makeFixture(schema),q=request(f),roots=[f.root];let mode='none',escaped,attempts={},primary=null,changed=false;
process.stderr.write('Retained M2g fault fixture '+f.root+'\n');
await f.s.withWriter(w=>w.transaction(tx=>{for(const [ordinal,taskId]of [q.taskId,'other','subsequent','recovery-null','recovery-error'].entries())tx.putReview({recordKey:key(q),taskId,ordinal,value:{examinedAt:'examined',completedAt:null}});}));
const wrap=opener=>async options=>{
 const h=await opener({...options,fault:boundary=>{if(boundary===mode)throw primary;}}),s=h.evidence??h,writer=s.withWriter.bind(s),close=h.close.bind(h);
 s.getRecord=s.getReview=s.pageReviews=s.getMap=s.getReplay=()=>assert.fail('Public readers cannot authorize completion');
 s.withWriter=callback=>writer(w=>{escaped=w;const transaction=w.transaction.bind(w);w.transaction=fn=>transaction(tx=>{const value=fn(tx);if(mode==='body')throw primary;return value;});return callback(w);});
 h.close=()=>{attempts.owner=(attempts.owner??0)+1;close();if(['cleanup','body','postcommit','cleanup-null'].includes(mode))throw Error('owner-close');};return h;
};
mock.module(new URL('../../tools/replay-store.js',import.meta.url).href,{namedExports:{...core,openStore:wrap(core.openStore)}});
mock.module(new URL('../../tools/replay-catalog.js',import.meta.url).href,{namedExports:{...catalog,openCatalog:wrap(catalog.openCatalog)}});
const {completeFixtureScoreReview:rawOperation}=await import('../../tools/replay-score-review-fixture.js');
const complete=async q=>{let result,error,failed=false;try{return result=await rawOperation(q);}catch(e){failed=true;error=e;throw e;}finally{evidence.observe('fault-call',()=>({root:q.root,mode,result,error,failed,attempts:{...attempts},files:evidence.fileState(q.root)}));}};
const native={exec:DatabaseSync.prototype.exec,prepare:DatabaseSync.prototype.prepare,close:DatabaseSync.prototype.close,unlink:fs.unlinkSync};let writerDb;
DatabaseSync.prototype.prepare=function(sql){if(sql==='SELECT * FROM records WHERE collection=? AND replay_id=? AND fingerprint=?')writerDb=this;return native.prepare.call(this,sql);};
DatabaseSync.prototype.exec=function(sql){if(sql==='BEGIN IMMEDIATE')writerDb=this;const r=native.exec.call(this,sql);if(sql==='COMMIT'&&this===writerDb)changed=true;if(sql==='ROLLBACK'){attempts.rollback=(attempts.rollback??0)+1;if(['body','recovery'].includes(mode))throw Error('rollback-after-rollback');}return r;};
DatabaseSync.prototype.close=function(){const isWriter=this===writerDb,r=native.close.call(this);if(isWriter){writerDb=null;attempts.database=(attempts.database??0)+1;if(mode==='cleanup-null')throw null;if(['body','postcommit','cleanup','recovery'].includes(mode))throw Error('database-close');}return r;};
fs.unlinkSync=p=>{const r=native.unlink(p),cleanupFault=['body','postcommit','cleanup','cleanup-null'].includes(mode)||(mode==='recovery'&&attempts.rollback);if(String(p).endsWith('/.manifest.lock')){attempts.lock=(attempts.lock??0)+1;if(cleanupFault)throw Error('lock-release');}else if(/\.manifest\.lock\..*\.tmp$/.test(p)){attempts.ownerFile=(attempts.ownerFile??0)+1;if(cleanupFault)throw Error('owner-file');}return r;};
const receipts=[];
try{
 for(const fault of ['transaction-begin','transaction-commit','body'])for(const value of [null,new Error('primary')]){
  mode=fault;primary=value;attempts={};changed=false;const before=observedLogical(f.root);await assert.rejects(complete(q),e=>isPrimaryFailure(e,primary,...(fault==='body'?['rollback-after-rollback']:[])));assert.equal(changed,false);assert.deepEqual(observedLogical(f.root),before);assert.deepEqual(attempts,{...(fault==='transaction-begin'?{}:{rollback:1}),database:1,lock:1,ownerFile:1,owner:1});assert.throws(()=>escaped.readScoreCompletionFacts({recordKey:key(q),taskId:q.taskId}),{code:'CLOSED'});retainReceipt({fault,primary:value===null?'null':'Error',attempts:{...attempts},precommitUnchanged:true});mode='none';await f.s.withWriter(()=>{});
 }
 mode='postcommit';attempts={};changed=false;const before=observedLogical(f.root),restore=clock('2026-10-06T00:02:00.000Z');try{await assert.rejects(complete(q),{message:'database-close'});}finally{restore();}assert.equal(changed,true);const after=observedLogical(f.root);assert.equal(BigInt(after.store_meta[0].generation),BigInt(before.store_meta[0].generation)+1n);assert.deepEqual(attempts,{database:1,lock:1,ownerFile:1,owner:1});const cleanupAttempts={...attempts};
 mode='none';evidence.observe('pre-retry',()=>({root:f.root,attempts}));const retry=await complete(q);assert.equal(retry.changed,false);assert.deepEqual(observedLogical(f.root),after);assert.equal(retry.checkpoints.completedAt.value,'2026-10-06T00:02:00.000Z');retainReceipt({fault:'postcommit',committed:true,attempts:cleanupAttempts,retry});
 for(const failure of ['cleanup','cleanup-null']){mode=failure;attempts={};await assert.rejects(complete(q),e=>failure==='cleanup-null'?isPrimaryFailure(e,null,'lock-release','owner-file'):e.message==='database-close');assert.deepEqual(observedLogical(f.root),after);assert.deepEqual(attempts,{database:1,lock:1,ownerFile:1,owner:1});retainReceipt({fault:failure,attempts:{...attempts},unchanged:true});}mode='none';assert.equal((await complete({...q,taskId:'subsequent'})).changed,true);
 const opener=schema===1?core.openStore:catalog.openCatalog;
 for(const value of [null,new Error('recovery-primary')]){
  const recoveryRequest={...q,taskId:value===null?'recovery-null':'recovery-error'},before=observedLogical(f.root);
  const crash=evidence.captureSpawnSync(process.execPath,['--experimental-test-module-mocks',new URL('./replay-score-review-m2g-restart.js',import.meta.url).pathname,'before',JSON.stringify(recoveryRequest)],{encoding:'utf8',timeout:15000});assert.equal(crash.signal,'SIGKILL',crash.stderr);evidence.snapshot(f.root,'pre-recovery');fs.utimesSync(path.join(f.root,'.manifest.lock'),new Date(0),new Date(0));await assert.rejects(complete(recoveryRequest),{code:'RECOVERY_REQUIRED'});
  mode='recovery';primary=value;attempts={};changed=false;await assert.rejects(opener({root:f.root,mode:'write',recover:true,fault:boundary=>{if(boundary==='recovery-commit')throw primary;}}),e=>isPrimaryFailure(e,primary,'lock-release','owner-file')).finally(()=>evidence.observe('recovery-call',()=>({root:f.root,mode,attempts:{...attempts},files:evidence.fileState(f.root)})));evidence.observe('recovery-observation',()=>({root:f.root,attempts,changed}));assert.equal(changed,false);assert.deepEqual(attempts,{rollback:1,database:1,lock:2,ownerFile:1});evidence.observe('cleanup-attempts',()=>({root:f.root,attempts}));const captured={...attempts};
  mode='none';evidence.snapshot(f.root,'failed-recovery');evidence.observe('pre-retry',()=>({root:f.root,attempts}));const recovered=await opener({root:f.root,mode:'write',recover:true});recovered.close();assert.deepEqual(observedLogical(f.root),before);assert.equal((await complete(recoveryRequest)).changed,true);assert.equal((await complete(recoveryRequest)).changed,false);retainReceipt({fault:'recovery-commit',primary:value===null?'null':'Error',attempts:captured,precommitUnchanged:true,subsequentCompletion:true});
 }
 for(const statusOnly of [false,true]){
  mode='none';const g=await makeFixture(schema),a=request(g);roots.push(g.root);process.stderr.write('Retained final/status-only fault fixture '+g.root+'\n');
  try{
   await g.s.withWriter(w=>w.transaction(tx=>tx.putReview({recordKey:key(a),taskId:a.taskId,ordinal:7,value:{examinedAt:'x',completedAt:statusOnly?'retained':null}})));
   for(const fault of ['body','transaction-commit'])for(const value of [null,new Error('primary')]){mode=fault;primary=value;attempts={};changed=false;const before=observedLogical(g.root);await assert.rejects(complete(a),e=>isPrimaryFailure(e,primary,...(fault==='body'?['rollback-after-rollback']:[])));assert.equal(changed,false);assert.deepEqual(observedLogical(g.root),before);assert.deepEqual(attempts,{rollback:1,database:1,lock:1,ownerFile:1,owner:1});retainReceipt({fault,statusOnly,primary:value===null?'null':'Error',attempts:{...attempts},precommitUnchanged:true});}
   mode='postcommit';attempts={};changed=false;const before=observedLogical(g.root);await assert.rejects(complete(a),{message:'database-close'});assert.equal(changed,true);const after=observedLogical(g.root);assert.equal(BigInt(after.store_meta[0].generation),BigInt(before.store_meta[0].generation)+1n);assert.equal(after.records.find(r=>r.fingerprint===a.fingerprint).status,'done');assert.deepEqual(attempts,{database:1,lock:1,ownerFile:1,owner:1});evidence.observe('cleanup-attempts',()=>({root:f.root,attempts}));const captured={...attempts};mode='none';assert.equal((await complete(a)).changed,false);assert.deepEqual(observedLogical(g.root),after);retainReceipt({fault:'postcommit',statusOnly,attempts:captured,committed:true,retryNoop:true});
  }finally{mode='none';g.h.close();}
 }
 console.log(json({passed:true,schema,roots,receipts}));
}finally{Object.assign(DatabaseSync.prototype,{exec:native.exec,prepare:native.prepare,close:native.close});fs.unlinkSync=native.unlink;f.h.close();}

function retainReceipt(value){evidence.observe('fault-receipt',value);return receipts.push(value);}

function observedLogical(root){const value=logical(root);evidence.observe('logical',()=>({root,value,files:evidence.fileState(root)}));return value;}
