import * as evidence from './qualification-evidence.js';
import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';import {mock} from 'node:test';import {DatabaseSync} from 'node:sqlite';import {spawnSync} from 'node:child_process';
import * as core from '../../tools/replay-store.js';import * as catalog from '../../tools/replay-catalog.js';
import {isPrimaryFailure} from './replay-review-m2f-helpers.js';
import {fixture,request,key,logical,json,expectedPhase,database} from './replay-score-retirement-m2h-helpers.js';
const [schemaText,kindText,group]=process.argv.slice(2),schema=Number(schemaText),kind=Number(kindText),receipts=[];assert.ok(['files','body','recovery'].includes(group));let mode='none',primary,attempts={},writerDb,artifactFd,directoryFd,deleted=false,output;
let bodyAt=0,bodyCount=0;
const wrap=opener=>async options=>{const h=await opener(options),s=h.evidence??h,close=h.close.bind(h),writer=s.withWriter.bind(s);s.getRecord=s.getReview=s.pageReviews=s.pagePayloads=s.pageProperties=()=>assert.fail('Public reader authorization');s.withWriter=callback=>writer(w=>{const tx=w.transaction.bind(w);w.transaction=fn=>tx(api=>{const r=fn(api);if(mode==='body'&&++bodyCount===bodyAt)throw primary;return r;});return callback(w);});h.close=()=>{close();if(mode!=='none'){attempts.owner=(attempts.owner??0)+1;throw Error('owner-close');}};return h;};
mock.module(new URL('../../tools/replay-store.js',import.meta.url).href,{namedExports:{...core,openStore:wrap(core.openStore)}});mock.module(new URL('../../tools/replay-catalog.js',import.meta.url).href,{namedExports:{...catalog,openCatalog:wrap(catalog.openCatalog)}});
const {retireFixtureScore:rawOperation}=await import('../../tools/replay-score-retirement-fixture.js');
const retire=async q=>{let result,error,failed=false;try{return result=await rawOperation(q);}catch(e){failed=true;error=e;throw e;}finally{evidence.observe('fault-call',()=>({root:q.root,mode,result,error,failed,attempts:{...attempts},files:evidence.fileState(q.root)}));}};
const native={open:fs.openSync,read:fs.readSync,close:fs.closeSync,fsync:fs.fsyncSync,unlink:fs.unlinkSync,prepare:DatabaseSync.prototype.prepare,exec:DatabaseSync.prototype.exec,dbClose:DatabaseSync.prototype.close};
fs.openSync=(p,...a)=>{const fd=native.open(p,...a);if(mode!=='none'&&p===output)artifactFd=fd;if(mode==='directory'&&deleted&&p===path.dirname(output))directoryFd=fd;return fd;};
fs.readSync=(fd,...a)=>{if(mode==='read'&&fd===artifactFd)throw primary;return native.read(fd,...a);};
fs.closeSync=fd=>{const r=native.close(fd);if(mode!=='none'&&fd===artifactFd){artifactFd=undefined;attempts.descriptor=(attempts.descriptor??0)+1;if(['read','mismatch','close'].includes(mode))throw mode==='close'?primary:Error('descriptor-close');}if(mode==='directory'&&fd===directoryFd){directoryFd=undefined;attempts.directory=(attempts.directory??0)+1;throw Error('directory-close');}return r;};
fs.fsyncSync=fd=>{if(mode==='directory'&&fd===directoryFd)throw primary;return native.fsync(fd);};
DatabaseSync.prototype.prepare=function(sql){if(mode!=='none'&&sql==='SELECT * FROM records WHERE collection=? AND replay_id=? AND fingerprint=?')writerDb=this;return native.prepare.call(this,sql);};
DatabaseSync.prototype.exec=function(sql){if(mode==='recovery'&&sql==='BEGIN IMMEDIATE')writerDb=this;const r=native.exec.call(this,sql);if(sql==='ROLLBACK'&&['body','recovery'].includes(mode)){attempts.rollback=(attempts.rollback??0)+1;throw Error('secondary-rollback');}return r;};
DatabaseSync.prototype.close=function(){const was=this===writerDb,r=native.dbClose.call(this);if(was&&mode!=='none'){writerDb=undefined;attempts.database=(attempts.database??0)+1;throw mode==='postcommit'?primary:Error('database-close');}return r;};
fs.unlinkSync=p=>{const r=native.unlink(p);if(mode!=='none'){if(p===output)deleted=true;if(p.endsWith('/.manifest.lock')){attempts.lock=(attempts.lock??0)+1;if(mode!=='recovery'||attempts.rollback)throw Error('lock-close');}if(/\.manifest\.lock\..*\.tmp$/.test(p)){attempts.ownerFile=(attempts.ownerFile??0)+1;throw Error('owner-file-close');}}return r;};
try{
 for(const fault of group==='files'?['read','mismatch','close','directory','postcommit']:[])for(const value of [null,Error('primary')]){
  mode='none';const f=await fixture(null,schema),q=request(f,kind);output=path.join(f.root,f.data.manifest.scoreRecords[kind].outputPath);process.stderr.write('Retained fault fixture '+f.root+'\n');
  if(fault==='mismatch'){const b=Buffer.from(f.data.files[path.basename(output)]);b[0]^=1;fs.writeFileSync(output,b);}
  const before=observedlogical(f.root);attempts={};deleted=false;primary=value;mode=fault;let caught,failed=false;
  try{await retire(q);}catch(e){caught=e;failed=true;}finally{mode='none';}assert.ok(failed);if(fault==='mismatch')assert.equal(caught?.code,'INVALID_ARTIFACT');else {
   const cleanup = {read:['descriptor-close'],close:['database-close'],directory:['directory-close'],postcommit:['lock-close','owner-file-close']};
   assert.ok(isPrimaryFailure(caught,primary,...cleanup[fault]));
  }
  assert.equal(attempts.database,1);assert.equal(attempts.lock,1);assert.equal(attempts.ownerFile,1);assert.equal(attempts.owner,1);if(['read','mismatch','close'].includes(fault))assert.equal(attempts.descriptor,1);if(fault==='directory')assert.equal(attempts.directory,1);
  evidence.observe('cleanup-attempts',()=>({root:f.root,attempts}));const captured={...attempts},after=observedlogical(f.root);
  if(fault==='postcommit'){assert.equal(f.s.getRecord(key(q)).kind,'retired');assert.equal((await retire(q)).committedTransactions,0);assert.deepEqual(observedlogical(f.root),after);}
  else if(fault==='directory'){assert.deepEqual(after,expectedPhase(before,key(q),'prepare'));assert.equal(fs.existsSync(output),false);const retry=await retire(q);assert.equal(retry.committedTransactions,4);assert.equal(retry.filesUnlinked,2);}
  else assert.deepEqual(after,before);
  await f.s.withWriter(()=>{});retainReceipt({fault,primary:value===null?'null':'Error',root:f.root,attempts:captured,passed:true});f.h.close();
 }
 for(const at of group==='body'?[1,2,3,4,5]:[])for(const value of [null,Error('body-primary')]){
  mode='none';const f=await fixture(null,schema),q=request(f,kind),before=observedlogical(f.root);process.stderr.write('Retained transaction-body fixture '+f.root+'\n');attempts={};bodyCount=0;bodyAt=at;primary=value;mode='body';await assert.rejects(retire(q),e=>isPrimaryFailure(e,primary,'secondary-rollback'));mode='none';assert.equal(attempts.rollback,1);for(const n of ['database','lock','ownerFile','owner'])assert.equal(attempts[n],1);evidence.observe('cleanup-attempts',()=>({root:f.root,attempts}));const captured={...attempts};let expected=before;if(at>1)expected=expectedPhase(expected,key(q),'prepare');for(let i=0;i<at-2;i++)expected=expectedPhase(expected,key(q),'checkpoint',i);assert.deepEqual(observedlogical(f.root),expected);assert.equal((await retire(q)).committedTransactions,at===1?5:6-at);await f.s.withWriter(()=>{});retainReceipt({fault:'body',at,primary:value===null?'null':'Error',root:f.root,attempts:captured,passed:true});f.h.close();
 }
 for(const value of group==='recovery'?[null,Error('recovery-primary')]:[]){
  mode='none';const f=await fixture(null,schema),q=request(f,kind);database(f.root,db=>db.exec('PRAGMA user_version=12345'));const before=observedlogical(f.root);process.stderr.write('Retained recovery-cleanup fixture '+f.root+'\n');const crash=evidence.captureSpawnSync(process.execPath,['--experimental-test-module-mocks',new URL('./replay-score-retirement-m2h-restart.js',import.meta.url).pathname,'before','1',JSON.stringify(q)],{encoding:'utf8',timeout:15000});assert.equal(crash.signal,'SIGKILL',crash.stderr);evidence.snapshot(f.root,'pre-recovery');fs.utimesSync(f.root+'/.manifest.lock',new Date(0),new Date(0));await assert.rejects(retire(q),{code:'RECOVERY_REQUIRED'});
  attempts={};primary=value;mode='recovery';const opener=schema===1?core.openStore:catalog.openCatalog;await assert.rejects(opener({root:f.root,mode:'write',recover:true,fault:b=>{if(b==='recovery-commit')throw primary;}}),e=>isPrimaryFailure(e,primary,'lock-close','owner-file-close')).finally(()=>evidence.observe('recovery-call',()=>({root:f.root,mode,attempts:{...attempts},files:evidence.fileState(f.root)})));mode='none';assert.deepEqual(attempts,{lock:2,rollback:1,database:1,ownerFile:1});evidence.observe('cleanup-attempts',()=>({root:f.root,attempts}));const captured={...attempts};evidence.snapshot(f.root,'failed-recovery');const h=await opener({root:f.root,mode:'write',recover:true});h.close();assert.deepEqual(observedlogical(f.root),before);database(f.root,db=>assert.equal(db.prepare('PRAGMA user_version').get().user_version,12345));assert.equal((await retire(q)).committedTransactions,5);assert.equal((await retire(q)).committedTransactions,0);retainReceipt({fault:'recovery',primary:value===null?'null':'Error',root:f.root,attempts:captured,passed:true});f.h.close();
 }
 assert.equal(receipts.length,group==='recovery'?2:10);console.log(json({passed:true,schema,kind,group,receipts}));
}finally{Object.assign(fs,{openSync:native.open,readSync:native.read,closeSync:native.close,fsyncSync:native.fsync,unlinkSync:native.unlink});Object.assign(DatabaseSync.prototype,{prepare:native.prepare,exec:native.exec,close:native.dbClose});}

function observedlogical(root){const value=logical(root);evidence.observe('logical',()=>({root,value,files:evidence.fileState(root)}));return value;}

function retainReceipt(value){evidence.observe('fault-receipt',value);return receipts.push(value);}
