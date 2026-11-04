import * as evidence from './qualification-evidence.js';
// Registered by the single M2h feature entry point; no tests are filtered.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {retireFixtureScore} from '../../tools/replay-score-retirement-fixture.js';
import {recordKey} from '../../tools/replay-store.js';
import {fixture,request,key,golden,logical,artifacts,database,clock,expectedRetirement,expectedPhase,filesFor,task} from '../fixtures/replay-score-retirement-m2h-helpers.js';

for(const schema of [1,2])for(const scenario of golden.scenarios)test(`M2h schema ${schema} oracle ${scenario.id}: ${scenario.label}`,async t=>{
 const f=await fixture(t,schema),q=request(f,scenario.kind),k=key(q),rk=recordKey(k);
 await f.s.withWriter(w=>w.transaction(tx=>{for(const [i,[taskId,value]]of Object.entries(scenario.reviews).entries())tx.putReview({recordKey:k,taskId,ordinal:i,value});if(scenario.status!=='claim')tx.setStatus({recordKey:k,status:scenario.status});}));
 if(scenario.status==='claim')database(f.root,db=>{db.prepare("UPDATE records SET status='claim' WHERE key=?").run(rk);db.prepare("UPDATE properties SET value='\"claim\"' WHERE owner_kind='record' AND owner_key=? AND pointer='/status'").run(rk);});
 database(f.root,db=>{db.prepare('DELETE FROM properties WHERE owner_kind=? AND owner_key=?').run('review',JSON.stringify([rk,task(0)]));db.prepare('DELETE FROM reviews WHERE owner_key=?').run(JSON.stringify([rk,task(0)]));});
 const output=path.join(f.root,f.data.manifest.scoreRecords[scenario.kind].outputPath);
 if(['missing-record','retired','conflict'].includes(scenario.special))database(f.root,db=>{
  if(scenario.special!=='conflict')db.prepare('DELETE FROM records WHERE key=?').run(rk);
  if(scenario.special!=='missing-record'){db.prepare('INSERT INTO retired VALUES (?,?,?,?,?)').run('score',k.replayId,k.fingerprint,rk,2+scenario.kind);for(const [i,[name,value]]of Object.entries({sourceType:'replay-score-source',replayId:k.replayId,fingerprint:k.fingerprint}).entries())db.prepare('INSERT INTO properties VALUES (?,?,?,?,?,NULL)').run('retired',rk,'/'+name,i,JSON.stringify(value));}
 });
 if(scenario.special==='missing-file')fs.unlinkSync(output);
 if(scenario.special==='changed')fs.writeFileSync(output,'changed');
 if(scenario.special==='symlink'){fs.unlinkSync(output);fs.symlinkSync(path.join(f.root,f.data.manifest.maps[0].file),output);}
 if(scenario.special==='directory'){fs.unlinkSync(output);fs.mkdirSync(output);}
 if(scenario.special==='hardlink')fs.linkSync(output,path.join(f.root,'hardlink.response'));
 for(const [index,step]of scenario.steps.entries()){
  const before=observedlogical(f.root),restore=clock(step.clock),native=fs.unlinkSync,nativeExec=DatabaseSync.prototype.exec;let injected=false,transactions=0,finalFailure=false;
  if(index===0&&['unlink-failure','unlink-null'].includes(scenario.special))fs.unlinkSync=p=>{if(p===output){injected=true;throw scenario.special==='unlink-null'?null:Error('oracle unlink failure');}return native(p);};
  if(index===0&&scenario.special==='final-save-failure')DatabaseSync.prototype.exec=function(sql){if(sql==='BEGIN IMMEDIATE')transactions++;if(sql==='COMMIT'&&transactions===5){finalFailure=true;throw Error('oracle final save failure');}return nativeExec.call(this,sql);};
  let result,error,failed=false;try{result=await retireFixtureScore(q);}catch(e){failed=true;error=e;}finally{fs.unlinkSync=native;DatabaseSync.prototype.exec=nativeExec;restore();}
  if(scenario.special==='hardlink'){assert.equal(error?.code,'UNSAFE_PATH');assert.deepEqual(observedlogical(f.root),before);continue;}
  if(scenario.status==='retiring'){assert.equal(error?.code,'NOT_READY');assert.deepEqual(observedlogical(f.root),before);continue;}
  if(!scenario.admitted){assert.ok(failed);assert.ok(['UNSUPPORTED_CHECKPOINT','RESOURCE_LIMIT'].includes(error?.code));assert.deepEqual(observedlogical(f.root),before);continue;}
  assert.equal(failed,step.failed);
  if(finalFailure){let expected=expectedPhase(before,k,'prepare');for(const file of filesFor(before,k))expected=expectedPhase(expected,k,'checkpoint',file.ordinal);assert.deepEqual(observedlogical(f.root),expected);continue;}
  if(injected){assert.equal(scenario.special==='unlink-null'?error:error.message,scenario.special==='unlink-null'?null:'oracle unlink failure');assert.deepEqual(observedlogical(f.root),expectedPhase(before,k,'prepare'));continue;}
  if(failed){assert.deepEqual(observedlogical(f.root),before);continue;}
  assert.equal(result.kind,step.result.kind);assert.deepEqual(result.tombstone,step.tombstone);
  if(result.kind==='already-retired')assert.deepEqual(observedlogical(f.root),before);
  else if(result.resumed){let expected=before;for(const file of before.operation_files.filter(p=>p.operation_id===`m2h-retire:${k.replayId}:${k.fingerprint}`&&p.state==='pending'))expected=expectedPhase(expected,k,'checkpoint',file.ordinal);expected=expectedPhase(expected,k,'finalize');assert.deepEqual(observedlogical(f.root),expected);}
  else assert.deepEqual(observedlogical(f.root),expectedRetirement(before,k));
 }
});

for(const schema of [1,2])for(const R of [1,127,128,129,255,256,999,1000])test(`M2h ${schema} bounded reviewer traversal ${R}`,async t=>{
 const f=await fixture(t,schema,{R}),q=request(f),before=observedlogical(f.root),files=observedartifacts(f.root),owned=filesFor(before,key(q));const result=await retireFixtureScore(q);
 assert.equal(result.committedTransactions,5);assert.equal(result.filesCheckpointed,3);assert.deepEqual(observedlogical(f.root),expectedRetirement(before,key(q)));for(const p of owned)delete files[p.path];assert.deepEqual(observedartifacts(f.root),files);const after=observedlogical(f.root);assert.equal((await retireFixtureScore(q)).committedTransactions,0);assert.deepEqual(observedlogical(f.root),after);
});
for(const schema of [1,2])test(`M2h ${schema} reviewer overflow rejects before payload IO`,async t=>{const f=await fixture(t,schema,{R:1001}),before=observedlogical(f.root),files=observedartifacts(f.root);await assert.rejects(retireFixtureScore(request(f)),{code:'RESOURCE_LIMIT'});assert.deepEqual(observedlogical(f.root),before);assert.deepEqual(observedartifacts(f.root),files);});
for(const schema of [1,2])for(const F of [8,128])test(`M2h ${schema} record/reviewer dependency files ${F}`,async t=>{const f=await fixture(t,schema,{R:128,F}),before=observedlogical(f.root),q=request(f);const r=await retireFixtureScore(q);assert.equal(r.filesUnlinked,F);assert.equal(r.committedTransactions,F+2);assert.deepEqual(observedlogical(f.root),expectedRetirement(before,key(q)));});

function observedlogical(root){const value=logical(root);evidence.observe('logical',()=>({root,value,files:evidence.fileState(root)}));return value;}
function observedartifacts(root){const value=artifacts(root);evidence.observe('artifacts',()=>({root,value}));return value;}
