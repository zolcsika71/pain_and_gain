import * as evidence from './qualification-evidence.js';
// Registered by the single M2h feature entry point; no tests are filtered.
import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import path from 'node:path';import {spawnSync} from 'node:child_process';
import {openStore} from '../../tools/replay-store.js';import {openCatalog} from '../../tools/replay-catalog.js';import {retireFixtureScore as retire} from '../../tools/replay-score-retirement-fixture.js';
import {fixture,request,key,logical,database,expectedPhase} from '../fixtures/replay-score-retirement-m2h-helpers.js';
for(const schema of [1,2])for(const kind of [0,1]){
 for(const group of ['files','body','recovery'])test(`M2h ${schema}/${kind} ${group} primary errors and every cleanup attempt`,t=>{const r=evidence.captureSpawnSync(process.execPath,['--experimental-test-module-mocks',new URL('../fixtures/replay-score-retirement-m2h-faults.js',import.meta.url).pathname,String(schema),String(kind),group],{encoding:'utf8',timeout:30000,maxBuffer:1048576});t.diagnostic(r.stderr);assert.equal(r.status,0,r.stderr);t.diagnostic(r.stdout);const result=JSON.parse(r.stdout);assert.equal(result.passed,true);assert.equal(result.receipts.length,group==='recovery'?2:10);});
 for(const mode of ['before','after','retirement-after-unlink','retirement-directory-synced','retirement-before-finalize','hot'])for(const at of (['before','after'].includes(mode)?[1,2,3,4,5]:[0]))test(`M2h ${schema}/${kind} restart ${mode}/${at}`,async t=>{
  const f=await fixture(t,schema),q=request(f,kind);database(f.root,db=>db.exec('PRAGMA user_version=12345'));const before=observedlogical(f.root),r=evidence.captureSpawnSync(process.execPath,['--experimental-test-module-mocks',new URL('../fixtures/replay-score-retirement-m2h-restart.js',import.meta.url).pathname,mode,String(at),JSON.stringify(q)],{encoding:'utf8',timeout:15000,maxBuffer:1048576});assert.equal(r.signal,'SIGKILL',r.stderr);t.diagnostic(r.stderr);evidence.snapshot(f.root,'pre-recovery');fs.utimesSync(path.join(f.root,'.manifest.lock'),new Date(0),new Date(0));
  if(mode==='before'||mode==='hot')await assert.rejects(retire(q),{code:'RECOVERY_REQUIRED'});
  const h=await(schema===1?openStore:openCatalog)({root:f.root,mode:'write',recover:true});h.close();
  const committed=mode==='before'?at-1:mode==='after'?at:mode==='retirement-before-finalize'?4:mode==='hot'?0:1;
  let expected=before;if(committed>0)expected=expectedPhase(expected,key(q),'prepare');for(let i=0;i<Math.min(3,committed-1);i++)expected=expectedPhase(expected,key(q),'checkpoint',i);if(committed===5)expected=expectedPhase(expected,key(q),'finalize');assert.deepEqual(observedlogical(f.root),expected);database(f.root,db=>assert.equal(db.prepare('PRAGMA user_version').get().user_version,12345));
  const retry=await retire(q);assert.equal(retry.committedTransactions,committed===0?5:5-committed);assert.equal((await retire(q)).committedTransactions,0);await f.s.withWriter(()=>{});
 });
}

function observedlogical(root){const value=logical(root);evidence.observe('logical',()=>({root,value,files:evidence.fileState(root)}));return value;}
