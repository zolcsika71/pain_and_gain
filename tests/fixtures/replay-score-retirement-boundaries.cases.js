import * as evidence from './qualification-evidence.js';
// Registered by the single M2h feature entry point; no tests are filtered.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {createFixtureStore,recordKey,recordOwner} from '../../tools/replay-store.js';
import {createCatalogFixture} from '../../tools/replay-catalog.js';
import {payloadPath} from '../../tools/replay-store-payloads.js';
import {retireFixtureScore as retire} from '../../tools/replay-score-retirement-fixture.js';
import {chunks} from '../fixtures/replay-combined-analysis-m2e-store.js';
import {fixture,request,key,logical,artifacts,database,expectedRetirement,expectedPhase,filesFor,task,complete,hash,golden} from '../fixtures/replay-score-retirement-m2h-helpers.js';
import {isPrimaryFailure} from './replay-review-m2f-helpers.js';
import {measure} from '../fixtures/replay-score-retirement-m2h-measure.js';
import {expectedRetirement as frozenRetirement} from '../fixtures/replay-score-retirement-m2h-expected.js';

const MAX=9223372036854775807n;
for(const schema of [1,2])test(`M2h ${schema} final-effect evaluation is exactly the frozen full simulation`,async t=>{
 const f=await fixture(t,schema,{R:1000}),original=observedlogical(f.root),originalHash=hash(JSON.stringify(original));
 for(const F of [3,8,128])for(const kind of [0,1]){
  const before=structuredClone(original),q=request(f,kind),k=key(q),owner=recordOwner(k);
  // Pure logical inputs: no payload is opened or published for this algebraic
  // equivalence check. Real file/row preservation has separate integration gates.
  before.records.find(r=>r.key===owner.key).ordinal=String(MAX);
  before.properties=before.properties.filter(p=>!(p.owner_kind==='record'&&p.owner_key===owner.key&&p.pointer==='/status')&&!(p.owner_kind==='collection'&&p.owner_key==='retiredScoreSources'&&p.pointer==='/present'));
  before.properties.push({owner_kind:'collection',owner_key:'retiredScoreSources',pointer:'/opaque',ordinal:String(MAX-1n),value:'{"zero":0,"flag":false}',payload_pointer:null});
  for(let i=3;i<F;i++)before.payloads.push({owner_kind:owner.kind,owner_key:owner.key,pointer:'/pure-extra-'+String(i).padStart(3,'0'),parent:null,path:'not-opened-'+i,hash:'a'.repeat(64),bytes:'0',ordinal:String(i),state:'ready',role:'extensions',encoding:'json-v1',items:null});
  const beforeHash=hash(JSON.stringify(before));assert.deepEqual(expectedRetirement(before,k),frozenRetirement(before,k));assert.equal(hash(JSON.stringify(before)),beforeHash);
  const retiring=structuredClone(before);retiring.records.find(r=>r.key===owner.key).status='retiring';assert.throws(()=>expectedRetirement(retiring,k),/fresh done/);
 }
 assert.equal(hash(JSON.stringify(original)),originalHash);
});
async function rejectUnchanged(f,q,code){const before=observedlogical(f.root),files=observedartifacts(f.root),m=measure(f.root,filesFor(before,key(q)).map(p=>p.path));try{await assert.rejects(retire(q),{code});assert.equal(m.m.artifactOpens,0);assert.equal(m.m.transactions,0);}finally{m.restore();}assert.deepEqual(observedlogical(f.root),before);assert.deepEqual(observedartifacts(f.root),files);}
async function outputOnly(t,schema,kind,F=1){
 const root=evidence.evidenceTemp(path.join(fs.realpathSync(os.tmpdir()),'pain-gain-store-v3-fixture-')),h=await(schema===1?createFixtureStore:createCatalogFixture)({root,filesystem:'local-apfs'}),s=h.evidence??h;
 t.after(()=>h.close());t.diagnostic('Retained output-only/chain fixture '+root);
 const q={root,schemaVersion:schema,replayId:'b'.repeat(24),fingerprint:golden.scoreFingerprints[kind]},k=key(q),owner=recordOwner(k),content=Buffer.from('{"synthetic":true}'),digest=hash(content),output=`replay-score-source-${q.replayId}-${q.fingerprint}.response`;
 const payloads=Array.from({length:F-1},(_,i)=>{const pointer='/chain-'+String(i).padStart(3,'0'),bytes=Buffer.from(JSON.stringify(i));return{owner,pointer,parentPointer:i?'/chain-'+String(i-1).padStart(3,'0'):null,role:'extensions',bytes,expectedHash:hash(bytes),expectedBytes:bytes.length,path:payloadPath(s.storeId,owner,pointer,'extensions',hash(bytes))};});
 await s.withWriter(async w=>{
  w.transaction(tx=>{tx.insertEntity({kind:'replay',key:q.replayId,ordinal:0});for(const [ordinal,name]of ['scoreRecords','retiredScoreSources'].entries())tx.insertEntity({kind:'collection',key:name,ordinal,value:{present:name==='scoreRecords'}});tx.insertEntity({kind:'record',key:recordKey(k),ordinal:MAX,value:{collection:'score',replayId:q.replayId,fingerprint:q.fingerprint,status:'pending'}});tx.reserveOutput({recordKey:k,path:output,expectedHash:digest,expectedBytes:content.length});tx.appendIntent({id:'output-only',recordKey:k,files:[{ordinal:0,path:output,hash:digest,bytes:content.length},...payloads.map((p,i)=>({ordinal:i+1,path:p.path,hash:p.expectedHash,bytes:p.expectedBytes,payload:{owner,pointer:p.pointer,role:p.role,parentPointer:p.parentPointer}}))]});});
  await w.publishOutput({recordKey:k,path:output,source:chunks(content),expectedHash:digest,expectedBytes:content.length});
  for(const p of payloads)await w.publishPayload({...p,source:chunks(p.bytes)});
  w.transaction(tx=>{tx.finishPublication({recordKey:k,operationId:'output-only'});tx.setStatus({recordKey:k,status:'done'});tx.putReview({recordKey:k,taskId:'constructor',ordinal:0,value:complete});});
 });return{root,h,s,q};
}
for(const schema of [1,2])for(const kind of [0,1]){
 for(const F of [1,128])test(`M2h ${schema}/${kind} output-only and maximum owner-local chain F=${F}`,async t=>{const f=await outputOnly(t,schema,kind,F),before=observedlogical(f.root),result=await retire(f.q);assert.equal(result.filesUnlinked,F);assert.equal(result.committedTransactions,F+2);assert.deepEqual(observedlogical(f.root),expectedRetirement(before,key(f.q)));assert.ok(Buffer.byteLength(JSON.stringify(result))<4096);result.tombstone.replayId='detached';assert.equal((await retire(f.q)).tombstone.replayId,f.q.replayId);});
 for(const corruption of ['cycle','self','missing','cross-owner'])test(`M2h ${schema}/${kind} dependency ${corruption} rejects before IO`,async t=>{
  const f=await fixture(t,schema,{F:8}),q=request(f,kind),owner=recordOwner(key(q));database(f.root,db=>{db.exec('PRAGMA foreign_keys=OFF');db.prepare('UPDATE payloads SET parent=? WHERE owner_kind=? AND owner_key=? AND pointer=?').run(corruption==='cycle'?'/m2h-extra-0004':corruption==='self'?'/m2h-extra-0000':corruption==='cross-owner'?'/m2h-extra-0001':'/missing',owner.kind,owner.key,'/m2h-extra-0000');});await rejectUnchanged(f,q,'INVALID_REFERENCE');
 });
 test(`M2h ${schema}/${kind} resume headroom and no unnecessary status allocation`,async t=>{
  const f=await fixture(t,schema),q=request(f,kind),native=fs.unlinkSync;fs.unlinkSync=p=>{if(p.endsWith('.response'))throw Error('prepared');return native(p);};try{await assert.rejects(retire(q),/prepared/);}finally{fs.unlinkSync=native;}
  database(f.root,db=>{db.prepare('UPDATE store_meta SET generation=?').run(MAX-3n);db.prepare("DELETE FROM properties WHERE owner_kind='record' AND owner_key=? AND pointer='/status'").run(recordKey(key(q)));db.prepare('INSERT INTO properties VALUES (?,?,?,?,?,NULL)').run('record',recordKey(key(q)),'/maximum',MAX,'null');});await rejectUnchanged(f,q,'RESOURCE_LIMIT');database(f.root,db=>db.prepare('UPDATE store_meta SET generation=?').run(MAX-4n));const before=observedlogical(f.root),r=await retire(q);assert.equal(r.generation,String(MAX));assert.equal(r.committedTransactions,4);let expected=before;for(let i=0;i<3;i++)expected=expectedPhase(expected,key(q),'checkpoint',i);expected=expectedPhase(expected,key(q),'finalize');assert.deepEqual(observedlogical(f.root),expected);
 });
 test(`M2h ${schema}/${kind} deleted path reappearance rejects without progress`,async t=>{
  const f=await fixture(t,schema),q=request(f,kind),selected=filesFor(observedlogical(f.root),key(q)),native=fs.unlinkSync;fs.unlinkSync=p=>{if(p===f.root+'/'+selected[1].path)throw Error('second');return native(p);};try{await assert.rejects(retire(q),/second/);}finally{fs.unlinkSync=native;}fs.writeFileSync(f.root+'/'+selected[0].path,f.data.files[selected[0].path]);await rejectUnchanged(f,q,'INVALID_ARTIFACT');
 });
 test(`M2h ${schema}/${kind} invalid last-page checkpoint is not hidden by unfinished first reviewer`,async t=>{
  const f=await fixture(t,schema,{R:129}),q=request(f,kind),rk=recordKey(key(q));database(f.root,db=>{const s=db.prepare("UPDATE properties SET value=? WHERE owner_kind='review' AND owner_key=? AND pointer='/completedAt'");s.run('null',JSON.stringify([rk,task(0)]));s.run('{}',JSON.stringify([rk,task(128)]));});await rejectUnchanged(f,q,'UNSUPPORTED_CHECKPOINT');
 });
 for(const boundary of ['row','page','cumulative','result'])test(`M2h ${schema}/${kind} ${boundary} byte guard before mutation`,async t=>{
  const f=await fixture(t,schema),q=request(f,kind),rk=recordKey(key(q)),native=JSON.stringify;
  if(boundary!=='result')database(f.root,db=>{const s=db.prepare('INSERT INTO properties VALUES (?,?,?,?,?,NULL)');const n=boundary==='row'?1:boundary==='page'?128:1200,width=boundary==='row'?65536:boundary==='page'?9000:8000;db.exec('BEGIN');for(let i=0;i<n;i++)s.run('record',rk,'/byte-'+String(i).padStart(4,'0')+'x'.repeat(width),100+i,'null');db.exec('COMMIT');});
  if(boundary==='result')JSON.stringify=function(v,...args){return native(v?.kind==='retired'?{...v,syntheticOverflow:'x'.repeat(4096)}:v,...args);};try{await rejectUnchanged(f,q,'RESOURCE_LIMIT');}finally{JSON.stringify=native;}
 });
 for(const ordinal of [0,1,2])for(const fault of ['read','close','unlink','fsync','directory-close'])test(`M2h ${schema}/${kind} selected ordinal ${ordinal} ${fault} preserves exact durable prefix`,async t=>{
  const f=await fixture(t,schema),q=request(f,kind),before=observedlogical(f.root),selected=filesFor(before,key(q)),target=f.root+'/'+selected[ordinal].path,native={open:fs.openSync,read:fs.readSync,close:fs.closeSync,unlink:fs.unlinkSync,fsync:fs.fsyncSync};let opens=0,fd,dir,deleted=false,fired=false;const primary=ordinal===1?null:Error('file-fault');
  fs.openSync=(p,...a)=>{const r=native.open(p,...a);if(p===target&&++opens===2)fd=r;if(deleted&&p===path.dirname(target))dir=r;return r;};
  fs.readSync=(handle,...a)=>{if(fault==='read'&&handle===fd){fired=true;throw primary;}return native.read(handle,...a);};
  fs.closeSync=handle=>{const r=native.close(handle);if(handle===fd){fd=undefined;if(fault==='close'){fired=true;throw primary;}}if(handle===dir){dir=undefined;if(fault==='directory-close'){fired=true;throw primary;}}return r;};
  fs.unlinkSync=p=>{if(p===target&&fault==='unlink'){fired=true;throw primary;}const r=native.unlink(p);if(p===target)deleted=true;return r;};
  fs.fsyncSync=handle=>{if(handle===dir&&fault==='fsync'){fired=true;throw primary;}return native.fsync(handle);};
  try{await assert.rejects(retire(q),e=>e===primary);}finally{Object.assign(fs,{openSync:native.open,readSync:native.read,closeSync:native.close,unlinkSync:native.unlink,fsyncSync:native.fsync});}assert.ok(fired);let expected=expectedPhase(before,key(q),'prepare');for(let i=0;i<ordinal;i++)expected=expectedPhase(expected,key(q),'checkpoint',i);assert.deepEqual(observedlogical(f.root),expected);const retry=await retire(q);assert.equal(retry.committedTransactions,4-ordinal);assert.equal(retry.filesCheckpointed,3-ordinal);assert.equal(retry.filesUnlinked,3-ordinal-(deleted?1:0));assert.equal((await retire(q)).committedTransactions,0);await f.s.withWriter(()=>{});
 });
 for(const change of ['grow','shrink'])test(`M2h ${schema}/${kind} ${change} during verification`,async t=>{
const f=await fixture(t,schema),q=request(f,kind),before=observedlogical(f.root),output=f.root+'/'+filesFor(before,key(q))[0].path,native={open:fs.openSync,read:fs.readSync},primaryClose=fs.closeSync;let fd,fired=false;fs.openSync=(p,...a)=>{const r=native.open(p,...a);if(p===output)fd=r;return r;};fs.readSync=(handle,...a)=>{if(handle===fd&&!fired){fired=true;if(change==='grow')fs.appendFileSync(output,'x');else{const writer=native.open(output,'r+');try{fs.ftruncateSync(writer,0);}finally{primaryClose(writer);}}}return native.read(handle,...a);};fs.closeSync=handle=>{const r=primaryClose(handle);if(handle===fd)throw Error('secondary-close');return r;};try{await assert.rejects(retire(q),{code:'INVALID_ARTIFACT'});}finally{Object.assign(fs,{openSync:native.open,readSync:native.read,closeSync:primaryClose});}assert.ok(fired);assert.deepEqual(observedlogical(f.root),before);await f.s.withWriter(()=>{});
 });
 test(`M2h ${schema}/${kind} abandoned retirement capability cannot continue`,async t=>{
  const f=await fixture(t,schema),q=request(f,kind);let abandoned,escaped;await assert.rejects(f.s.withWriter(w=>{escaped=w;abandoned=w.retireScore(key(q));abandoned.catch(()=>{});throw null;}),e=>e===null);await assert.rejects(abandoned,{code:'CLOSED'});const before=observedlogical(f.root);await assert.rejects(escaped.retireScore(key(q)),{code:'CLOSED'});assert.deepEqual(observedlogical(f.root),before);assert.equal((await retire(q)).kind,'retired');await f.s.withWriter(()=>{});
 });
 test(`M2h ${schema}/${kind} failed input accessor does not poison the writer`,async t=>{const f=await fixture(t,schema),q=request(f,kind);await f.s.withWriter(async w=>{await assert.rejects(w.retireScore({get collection(){throw null;}}),e=>e===null);assert.equal((await w.retireScore(key(q))).kind,'retired');});});
 test(`M2h ${schema}/${kind} interleaved writer transaction revokes retirement inventory`,async t=>{
  const f=await fixture(t,schema),q=request(f,kind),selected=filesFor(observedlogical(f.root),key(q));await f.s.withWriter(async w=>{const pending=w.retireScore(key(q));w.transaction(tx=>tx.setProperty({owner:{kind:'review',key:JSON.stringify([recordKey(key(q)),task(0)])},pointer:'/completedAt',ordinal:2,value:''}));await assert.rejects(pending,{code:'INVALID_STATE'});});const after=observedlogical(f.root);assert.equal(after.records.find(r=>r.key===recordKey(key(q))).status,'retiring');assert.equal(fs.existsSync(f.root+'/'+selected[0].path),false);for(const p of selected.slice(1))assert.equal(fs.existsSync(f.root+'/'+p.path),true);await assert.rejects(retire(q),{code:'NOT_REVIEWED'});assert.deepEqual(observedlogical(f.root),after);await f.s.withWriter(()=>{});
 });
 test(`M2h ${schema}/${kind} pending cleanup excludes snapshots and preserves all pinned artifacts`,async t=>{
  const f=await fixture(t,schema),q=request(f,kind),before=observedlogical(f.root),selected=filesFor(before,key(q));let escaped;
  await f.s.withReadSnapshot({recordKeys:[key(q)]},async view=>{escaped=view;const refs=[view.output(key(q)),...f.refs.find(r=>r.key.collection==='score'&&r.key.fingerprint===q.fingerprint).refs.map(r=>view.payload(r.owner,r.pointer))],handles=refs.map(r=>view.artifact(r)),buffers=refs.map(r=>Buffer.alloc(Number(r.bytes))),original=buffers.map((b,i)=>{assert.equal(view.read(handles[i],b,0),b.length);return Buffer.from(b);});const native=fs.unlinkSync;fs.unlinkSync=p=>{if(p===f.root+'/'+selected[1].path)throw Error('pending');return native(p);};try{await assert.rejects(retire(q),/pending/);}finally{fs.unlinkSync=native;}await assert.rejects(f.s.withReadSnapshot({recordKeys:[key(q)]},()=>assert.fail('Pending snapshot')));await retire(q);for(const [i,b]of buffers.entries()){assert.equal(view.read(handles[i],b,0),b.length);assert.deepEqual(b,original[i]);}});assert.throws(()=>escaped.output(key(q)),{code:'CLOSED'});assert.equal(f.s.getRecord(key(q)).kind,'retired');
 });
 for(const mode of ['missing-sidecar','symlink-parent','cross-kind'])test(`M2h ${schema}/${kind} ${mode} rejects before preparation`,async t=>{
  const f=await fixture(t,schema),q=request(f,kind),selected=filesFor(observedlogical(f.root),key(q)),file=f.root+'/'+selected[1].path;let retainedDirectory;
  if(mode==='missing-sidecar')fs.unlinkSync(file);
  if(mode==='symlink-parent'){const dir=path.dirname(file);retainedDirectory=dir+'-original';fs.renameSync(dir,retainedDirectory);fs.symlinkSync(retainedDirectory,dir);}
  if(mode==='cross-kind')database(f.root,db=>db.prepare('UPDATE maps SET path=?').run(selected[0].path));
  const before=observedlogical(f.root);await assert.rejects(retire(q),{code:mode==='missing-sidecar'?'UNAVAILABLE':mode==='symlink-parent'?'UNSAFE_PATH':'OWNERSHIP_CONFLICT'});assert.deepEqual(observedlogical(f.root),before);assert.ok(fs.existsSync(f.root+'/'+selected[0].path));if(retainedDirectory)assert.ok(fs.existsSync(retainedDirectory+'/'+path.basename(file)));await f.s.withWriter(()=>{});
 });
 for(const suffix of ['', '-2', '-20'])test(`M2h ${schema}/${kind} full fingerprint filename ${suffix||'plain'}`,async t=>{
  const f=await fixture(t,schema),q=request(f,kind),rk=recordKey(key(q)),old=filesFor(observedlogical(f.root),key(q))[0].path,name=`replay-score-source-${q.replayId}-${q.fingerprint}${suffix}.response`;fs.renameSync(f.root+'/'+old,f.root+'/'+name);database(f.root,db=>{db.prepare('UPDATE outputs SET path=? WHERE path=?').run(name,old);db.prepare('UPDATE records SET output_path=? WHERE key=?').run(name,rk);db.prepare("UPDATE properties SET value=? WHERE owner_kind='record' AND owner_key=? AND pointer='/outputPath'").run(JSON.stringify(name),rk);});const before=observedlogical(f.root);await retire(q);assert.deepEqual(observedlogical(f.root),expectedRetirement(before,key(q)));
 });
 test(`M2h ${schema}/${kind} unrelated tied tombstones and same-fingerprint log survive`,async t=>{
  const f=await fixture(t,schema),q=request(f,kind),k=key(q);await f.s.withWriter(w=>w.transaction(tx=>{for(const fingerprint of ['c'.repeat(64),'d'.repeat(64)])tx.insertEntity({kind:'retired',key:recordKey({...k,fingerprint}),ordinal:MAX,value:{sourceType:'replay-score-source',replayId:k.replayId,fingerprint,opaque:{zero:0,flag:false}}});tx.insertEntity({kind:'record',key:recordKey({...k,collection:'log'}),ordinal:MAX,value:{mapId:f.data.manifest.maps[0].id}});}));const before=observedlogical(f.root);await retire(q);assert.deepEqual(observedlogical(f.root),expectedRetirement(before,k));assert.equal(f.s.getRecord({...k,collection:'log'}).status,'pending');
 });
}
for(const schema of [1,2])for(const state of ['live','stale','malformed'])test(`M2h ${schema} ${state} owner lock boundary`,async t=>{
 const f=await fixture(t,schema),q=request(f),lock=f.root+'/.manifest.lock',before=observedlogical(f.root);fs.writeFileSync(lock,state==='malformed'?'{':state==='stale'?'':JSON.stringify({pid:process.pid,token:'live'}));fs.utimesSync(lock,new Date(0),new Date(0));if(state==='stale'){assert.equal((await retire(q)).kind,'retired');}else{await assert.rejects(retire(q),{code:state==='live'?'LOCKED':'UNSAFE_LOCK'});assert.deepEqual(observedlogical(f.root),before);fs.unlinkSync(lock);assert.equal((await retire(q)).kind,'retired');}await f.s.withWriter(()=>{});
});
for(const schema of [1,2])for(const mode of ['descriptor','owner-write','shared-hash'])for(const primary of [null,Error('primary')])test(`M2h ${schema} ${mode} keeps ${primary===null?'null':'Error'} across close cleanup`,async t=>{
 const f=await fixture(t,schema),q=request(f),selected=filesFor(observedlogical(f.root),key(q)),target=f.root+'/'+selected[0].path;
 if(mode==='shared-hash')await f.s.withWriter(w=>w.transaction(tx=>tx.appendIntent({id:'hash-primary',recordKey:key(q),files:[{ordinal:0,path:selected[0].path,hash:selected[0].hash,bytes:BigInt(selected[0].bytes)}]})));
 const before=observedlogical(f.root),native={open:fs.openSync,readFile:fs.readFileSync,writeFile:fs.writeFileSync,read:fs.readSync,close:fs.closeSync,unlink:fs.unlinkSync};let fd,closes=0,ownerRemovals=0;
 fs.openSync=(p,...a)=>{const r=native.open(p,...a);if(mode==='descriptor'&&p===f.root+'/manifest.json'||mode==='owner-write'&&/\.manifest\.lock\..*\.tmp$/.test(p)||mode==='shared-hash'&&p===target)fd=r;return r;};
 fs.readFileSync=(p,...a)=>{if(mode==='descriptor'&&p===fd)throw primary;return native.readFile(p,...a);};fs.writeFileSync=(p,...a)=>{if(mode==='owner-write'&&p===fd)throw primary;return native.writeFile(p,...a);};fs.readSync=(p,...a)=>{if(mode==='shared-hash'&&p===fd)throw primary;return native.read(p,...a);};fs.closeSync=p=>{const r=native.close(p);if(p===fd){fd=undefined;closes++;throw Error('secondary-close');}return r;};fs.unlinkSync=p=>{const r=native.unlink(p);if(mode==='owner-write'&&/\.manifest\.lock\..*\.tmp$/.test(p)){ownerRemovals++;throw Error('secondary-owner-file');}return r;};
 try{await assert.rejects(mode==='shared-hash'?f.s.withWriter(w=>w.publishOutput({recordKey:key(q),path:selected[0].path,source:[],expectedHash:selected[0].hash,expectedBytes:Number(selected[0].bytes)})):retire(q),e=>isPrimaryFailure(e,primary,mode==='owner-write'?'secondary-owner-file':'secondary-close'));}finally{Object.assign(fs,{openSync:native.open,readFileSync:native.readFile,writeFileSync:native.writeFile,readSync:native.read,closeSync:native.close,unlinkSync:native.unlink});}assert.equal(closes,1);assert.equal(ownerRemovals,mode==='owner-write'?1:0);assert.deepEqual(observedlogical(f.root),before);assert.ok(!fs.readdirSync(f.root).some(n=>n.startsWith('.manifest.lock')));await f.s.withWriter(()=>{});
});

function observedlogical(root){const value=logical(root);evidence.observe('logical',()=>({root,value,files:evidence.fileState(root)}));return value;}
function observedartifacts(root){const value=artifacts(root);evidence.observe('artifacts',()=>({root,value}));return value;}
