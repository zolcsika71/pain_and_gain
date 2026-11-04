import * as evidence from './qualification-evidence.js';
// Registered by the single M2h feature entry point; no tests are filtered.
import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import {DatabaseSync} from 'node:sqlite';
import {retireFixtureScore as retire} from '../../tools/replay-score-retirement-fixture.js';
import {recordKey,recordOwner} from '../../tools/replay-store.js';
import {fixture,request,key,logical,artifacts,database,expectedRetirement,expectedPhase,filesFor,task} from '../fixtures/replay-score-retirement-m2h-helpers.js';
const MAX=9223372036854775807n;
async function unchanged(f,q,code){const before=observedlogical(f.root),files=observedartifacts(f.root);await assert.rejects(retire(q),{code});assert.deepEqual(observedlogical(f.root),before);assert.deepEqual(observedartifacts(f.root),files);await f.s.withWriter(()=>{});}
test('M2h exact four-field fixture admission',async()=>{
 const q={root:'/invalid',schemaVersion:1,replayId:'b'.repeat(24),fingerprint:'a'.repeat(64)};
 for(const v of [null,undefined,[],1,new Date()])await assert.rejects(retire(v),{code:'INVALID_ARGUMENT'});
 for(const extra of [{taskId:'x'},{action:'retire'},{collection:'score'},{recover:true},{timestamp:'x'},{[Symbol()]:1}])await assert.rejects(retire({...q,...extra}),{code:'UNSUPPORTED_OPTION'});
 for(const name of Object.keys(q)){const missing={...q};delete missing[name];await assert.rejects(retire(missing),{code:'INVALID_ARGUMENT'});const accessor={...q};Object.defineProperty(accessor,name,{get(){assert.fail('Getter must not execute');}});await assert.rejects(retire(accessor),{code:'INVALID_ARGUMENT'});}
 for(const schemaVersion of ['1',null,{}])await assert.rejects(retire({...q,schemaVersion}),{code:'INVALID_ARGUMENT'});
 for(const schemaVersion of [0,3,NaN])await assert.rejects(retire({...q,schemaVersion}),{code:'UNSUPPORTED_STORE'});
 for(const replayId of ['',q.replayId.toUpperCase(),1])await assert.rejects(retire({...q,replayId}),{code:'INVALID_IDENTITY'});
});
for(const schema of [1,2]){
 test(`M2h ${schema} large/tied ordinals and absent original status/presence`,async t=>{
  const f=await fixture(t,schema),q=request(f),rk=recordKey(key(q));
  await f.s.withWriter(w=>w.transaction(tx=>{tx.setProperty({owner:recordOwner(key(q)),pointer:'/opaque',ordinal:9007199254741999n,value:{zero:0,flag:false}});tx.setProperty({owner:{kind:'collection',key:'retiredScoreSources'},pointer:'/opaque',ordinal:9007199254741998n,value:null});}));
  database(f.root,db=>{db.prepare('UPDATE records SET ordinal=? WHERE key=?').run(MAX,rk);db.prepare("DELETE FROM properties WHERE owner_kind='record' AND owner_key=? AND pointer='/status'").run(rk);db.prepare("DELETE FROM properties WHERE owner_kind='collection' AND owner_key='retiredScoreSources' AND pointer='/present'").run();db.prepare("UPDATE collections SET present=0 WHERE key='retiredScoreSources'").run();});
  const before=observedlogical(f.root);await retire(q);assert.deepEqual(observedlogical(f.root),expectedRetirement(before,key(q)));assert.equal(observedlogical(f.root).retired[0].ordinal,String(MAX));
 });
 for(const ownerKind of ['record','collection'])test(`M2h ${schema} ${ownerKind} missing-property allocation overflow`,async t=>{
  const f=await fixture(t,schema),q=request(f),owner=ownerKind==='record'?recordOwner(key(q)):{kind:'collection',key:'retiredScoreSources'},pointer=ownerKind==='record'?'/status':'/present';
  await f.s.withWriter(w=>w.transaction(tx=>tx.setProperty({owner,pointer:'/maximum-tail',ordinal:MAX,value:false})));
  database(f.root,db=>db.prepare('DELETE FROM properties WHERE owner_kind=? AND owner_key=? AND pointer=?').run(owner.kind,owner.key,pointer));await unchanged(f,q,'RESOURCE_LIMIT');
 });
 test(`M2h ${schema} exact fresh generation headroom and exhausted terminal no-op`,async t=>{
  const f=await fixture(t,schema),q=request(f);database(f.root,db=>db.prepare('UPDATE store_meta SET generation=?').run(MAX-4n));await unchanged(f,q,'RESOURCE_LIMIT');database(f.root,db=>db.prepare('UPDATE store_meta SET generation=?').run(MAX-5n));const before=observedlogical(f.root);const r=await retire(q);assert.equal(r.generation,String(MAX));assert.deepEqual(observedlogical(f.root),expectedRetirement(before,key(q)));const after=observedlogical(f.root);assert.equal((await retire(q)).committedTransactions,0);assert.deepEqual(observedlogical(f.root),after);
 });
 test(`M2h ${schema} foreign intent rejects before verification`,async t=>{
  const f=await fixture(t,schema),q=request(f),other=key(request(f,1)),file=filesFor(observedlogical(f.root),key(q))[0];await f.s.withWriter(w=>w.transaction(tx=>tx.appendIntent({id:'foreign-file',recordKey:other,files:[{ordinal:0,path:file.path,hash:file.hash,bytes:BigInt(file.bytes)}]})));await unchanged(f,q,'OWNERSHIP_CONFLICT');
 });
 for(const corruption of ['review-owner','review-orphan-property','retired-orphan-property','retired-absent','missing-collection','collection-inline','bad-checkpoint','checkpoint-sidecar','extra-intent','missing-intent-file','changed-intent','noncanonical-operation'])test(`M2h ${schema} rejects ${corruption}`,async t=>{
  const f=await fixture(t,schema),q=request(f),rk=recordKey(key(q)),owner=JSON.stringify([rk,task(0)]);
  if(['missing-intent-file','changed-intent','noncanonical-operation'].includes(corruption)){
   const native=fs.unlinkSync;fs.unlinkSync=p=>{if(p.endsWith('.response'))throw Error('pause after prepare');return native(p);};try{await assert.rejects(retire(q),/pause after prepare/);}finally{fs.unlinkSync=native;}
  }
  database(f.root,db=>{
   if(corruption==='review-owner')db.prepare('UPDATE reviews SET owner_key=? WHERE owner_key=?').run('malformed',owner);
   if(corruption==='review-orphan-property')db.prepare('INSERT INTO properties VALUES (?,?,?,?,?,NULL)').run('review',JSON.stringify([rk,'orphan']),'/x',0,'null');
   if(corruption==='retired-orphan-property')db.prepare('INSERT INTO properties VALUES (?,?,?,?,?,NULL)').run('retired',rk,'/x',0,'null');
   if(corruption==='retired-absent')db.prepare("UPDATE collections SET present=0 WHERE key='retiredScoreSources'").run();
   if(corruption==='missing-collection')db.prepare("DELETE FROM collections WHERE key='retiredScoreSources'").run();
   if(corruption==='collection-inline')db.prepare("UPDATE properties SET value='null' WHERE owner_kind='collection' AND owner_key='retiredScoreSources'").run();
   if(corruption==='bad-checkpoint')db.prepare("UPDATE properties SET value='{' WHERE owner_kind='review' AND owner_key=? AND pointer='/completedAt'").run(owner);
   if(corruption==='checkpoint-sidecar'){db.exec('PRAGMA foreign_keys=OFF');db.prepare("UPDATE properties SET value=NULL,payload_pointer='/ghost' WHERE owner_kind='review' AND owner_key=? AND pointer='/completedAt'").run(owner);}
   if(corruption==='extra-intent')db.prepare('INSERT INTO operations VALUES (?,?,?,?,?,?)').run('extra','score',q.replayId,q.fingerprint,'publish',0);
   if(corruption==='missing-intent-file')db.prepare('DELETE FROM operation_files WHERE operation_id=? AND ordinal=1').run(`m2h-retire:${q.replayId}:${q.fingerprint}`);
   if(corruption==='changed-intent')db.prepare('UPDATE operation_files SET hash=? WHERE operation_id=? AND ordinal=1').run('e'.repeat(64),`m2h-retire:${q.replayId}:${q.fingerprint}`);
   if(corruption==='noncanonical-operation')db.prepare('UPDATE operations SET ordinal=1 WHERE id=?').run(`m2h-retire:${q.replayId}:${q.fingerprint}`);
  });
  const code=['review-owner','review-orphan-property','noncanonical-operation'].includes(corruption)?'OWNERSHIP_CONFLICT':corruption==='checkpoint-sidecar'?'UNSUPPORTED_CHECKPOINT':corruption==='extra-intent'?'NOT_READY':'INVALID_REFERENCE';await unchanged(f,q,code);
 });
 for(const F of [127,129])test(`M2h ${schema} artifact ceiling ${F}`,async t=>{const f=await fixture(t,schema,{F}),q=request(f);if(F===129)await unchanged(f,q,'RESOURCE_LIMIT');else{const before=observedlogical(f.root);assert.equal((await retire(q)).filesCheckpointed,F);assert.deepEqual(observedlogical(f.root),expectedRetirement(before,key(q)));}});
 for(const Q of [8192,8193])test(`M2h ${schema} metadata row ceiling ${Q}`,async t=>{
  const f=await fixture(t,schema),q=request(f),owner=recordOwner(key(q));await f.s.withWriter(w=>w.transaction(tx=>{for(let i=0;i<Q-33;i++)tx.setProperty({owner,pointer:'/bounded-'+String(i).padStart(5,'0'),ordinal:20+i,value:{zero:0,flag:false}});}));if(Q===8193)await unchanged(f,q,'RESOURCE_LIMIT');else{const before=observedlogical(f.root);await retire(q);assert.deepEqual(observedlogical(f.root),expectedRetirement(before,key(q)));}
 });
 test(`M2h ${schema} selected byte admission cap`,async t=>{
  const f=await fixture(t,schema),q=request(f),all=filesFor(observedlogical(f.root),key(q)),sidecarBytes=all.slice(1).reduce((n,p)=>n+BigInt(p.bytes),0n);database(f.root,db=>db.prepare('UPDATE outputs SET bytes=? WHERE path=?').run(134217729n-sidecarBytes,all[0].path));await unchanged(f,q,'RESOURCE_LIMIT');database(f.root,db=>db.prepare('UPDATE outputs SET bytes=? WHERE path=?').run(134217728n-sidecarBytes,all[0].path));await unchanged(f,q,'INVALID_ARTIFACT');
 });
 test(`M2h ${schema} retired tombstone strict validation and unknown extensions`,async t=>{
  const f=await fixture(t,schema),q=request(f);await retire(q);await f.s.withWriter(w=>w.transaction(tx=>tx.setProperty({owner:{kind:'retired',key:recordKey(key(q))},pointer:'/unrelated',ordinal:MAX,value:{zero:0,flag:false}})));const before=observedlogical(f.root);assert.equal((await retire(q)).kind,'already-retired');assert.deepEqual(observedlogical(f.root),before);database(f.root,db=>db.prepare("DELETE FROM properties WHERE owner_kind='retired' AND owner_key=? AND pointer='/sourceType'").run(recordKey(key(q))));await unchanged(f,q,'INVALID_REFERENCE');
 });
 test(`M2h ${schema} writer cursors and escaped capabilities`,async t=>{
  const f=await fixture(t,schema);let escaped,cursor;const q=request(f),owner=recordOwner(key(q));await f.s.withWriter(w=>w.transaction(tx=>{for(let i=0;i<140;i++)tx.setProperty({owner,pointer:'/extra-'+i,ordinal:30+i,value:null});}));
  await f.s.withWriter(w=>{escaped=w;cursor=w.pageScoreRetirementInventory({recordKey:key(q),section:'record-properties'}).cursor;assert.ok(cursor);assert.throws(()=>w.pageScoreRetirementInventory({recordKey:key(q),section:'record-properties',after:{...cursor}}),{code:'STALE_CURSOR'});assert.throws(()=>w.pageScoreRetirementInventory({recordKey:key(q),section:'record-payloads',after:cursor}),{code:'STALE_CURSOR'});w.transaction(tx=>tx.setProperty({owner,pointer:'/later',ordinal:200,value:false}));assert.throws(()=>w.pageScoreRetirementInventory({recordKey:key(q),section:'record-properties',after:cursor}),{code:'STALE_CURSOR'});});
  assert.throws(()=>escaped.readScoreRetirementFacts({recordKey:key(q)}),{code:'CLOSED'});assert.throws(()=>escaped.pageScoreRetirementInventory({recordKey:key(q),section:'record-properties'}),{code:'CLOSED'});await assert.rejects(escaped.retireScore(key(q)),{code:'CLOSED'});await f.s.withWriter(w=>assert.throws(()=>w.pageScoreRetirementInventory({recordKey:key(q),section:'record-properties',after:cursor}),{code:'STALE_CURSOR'}));await retire(q);
 });
 test(`M2h ${schema} borrowed snapshot pins selected artifacts through retirement`,async t=>{
  const f=await fixture(t,schema),q=request(f),before=observedlogical(f.root),selected=filesFor(before,key(q));await f.s.withReadSnapshot({recordKeys:[key(q)]},async view=>{const ref=view.output(key(q));const buffer=Buffer.alloc(Number(selected[0].bytes));await retire(q);assert.equal(view.read(view.artifact(ref),buffer,0),buffer.length);assert.deepEqual(buffer,f.data.files[selected[0].path]);});assert.equal(f.s.getRecord(key(q)).kind,'retired');await assert.rejects(f.s.withReadSnapshot({recordKeys:[key(q)]},()=>assert.fail('Retired snapshot callback')));
 });
}

for(const schema of [1,2])for(const at of [1,2,3,4,5])for(const boundary of ['before-begin','before-commit','after-commit'])for(const nullPrimary of [false,true])test(`M2h ${schema} transaction ${at} ${boundary} ${nullPrimary?'null':'Error'}`,async t=>{
 const f=await fixture(t,schema),q=request(f),before=observedlogical(f.root),native=DatabaseSync.prototype.exec,primary=nullPrimary?null:Error('retirement-primary');let count=0,fired=false;
 DatabaseSync.prototype.exec=function(sql){if(sql==='BEGIN IMMEDIATE'){count++;if(count===at&&boundary==='before-begin'){fired=true;throw primary;}}if(sql==='COMMIT'&&count===at&&boundary==='before-commit'){fired=true;throw primary;}const result=native.call(this,sql);if(sql==='COMMIT'&&count===at&&boundary==='after-commit'){fired=true;throw primary;}return result;};
 try{await assert.rejects(retire(q),e=>e===primary);}finally{DatabaseSync.prototype.exec=native;}assert.ok(fired);
 const committed=at-(boundary==='after-commit'?0:1);let expected=before;if(committed>0)expected=expectedPhase(expected,key(q),'prepare');for(let i=0;i<Math.min(3,committed-1);i++)expected=expectedPhase(expected,key(q),'checkpoint',i);if(committed===5)expected=expectedPhase(expected,key(q),'finalize');assert.deepEqual(observedlogical(f.root),expected);
 const result=await retire(q),after=observedlogical(f.root);assert.equal(result.committedTransactions,committed===0?5:committed===5?0:5-committed);assert.equal((await retire(q)).committedTransactions,0);assert.deepEqual(observedlogical(f.root),after);await f.s.withWriter(()=>{});
});

function observedlogical(root){const value=logical(root);evidence.observe('logical',()=>({root,value,files:evidence.fileState(root)}));return value;}
function observedartifacts(root){const value=artifacts(root);evidence.observe('artifacts',()=>({root,value}));return value;}
