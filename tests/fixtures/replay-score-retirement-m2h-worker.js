import * as evidence from './qualification-evidence.js';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {makeFixture} from './replay-combined-analysis-m2e-store.js';
import {retireFixtureScore} from '../../tools/replay-score-retirement-fixture.js';
import {golden,request,key,seed,hash,json,logical,artifacts,clock,filesFor,expectedRetirement} from './replay-score-retirement-m2h-helpers.js';
import {measure} from './replay-score-retirement-m2h-measure.js';
const [phase,schemaText,rText,fText,receipts,...roots]=process.argv.slice(2),schema=Number(schemaText),R=Number(rText),F=Number(fText),started=performance.now(),cpu=process.cpuUsage();
const schedule=golden.scales.find(s=>s.schema===schema&&s.R===R&&s.F===F),save=(name,v)=>fs.writeFileSync(path.join(receipts,name),json(v)),load=name=>JSON.parse(fs.readFileSync(path.join(receipts,name)));
const qFor=(root,kind)=>({root,schemaVersion:schema,replayId:'b'.repeat(24),fingerprint:golden.scoreFingerprints[kind]});
const output=v=>{const result={phase,schema,R,F,...v,elapsedMs:performance.now()-started,cpu:process.cpuUsage(cpu),maxRssBytes:process.resourceUsage().maxRSS*1024};assert.ok(result.maxRssBytes<=256*1048576,'256 MiB RSS limit');assert.ok(Buffer.byteLength(json(result))<=512*1024);console.log(json(result));};
if(phase==='generate'){
 for(const name of ['tests/fixtures/replay-combined-analysis-m2e-recipe.js','tests/fixtures/replay-combined-analysis-m2e-definitions.js','tests/fixtures/replay-combined-analysis-m2e-store.js','tools/replay-logs.js'])assert.equal(hash(fs.readFileSync(new URL('../../'+name,import.meta.url))),golden.sources[name].sha256);
 const stores=[];
 for(const [i,root]of roots.entries()){
  const N=[10,1000][i],f=await makeFixture(schema,'scale',{root,count:N,large:true});await seed(f,R,F);f.h.close();
  const db=retainedlogical(root),files=retainedartifacts(root),keys=f.options.scoreFingerprints.map(fingerprint=>JSON.stringify(['score',f.options.replayId,fingerprint]));
  assert.equal(db.records.length,N);assert.equal(db.reviews.length,2*R);assert.equal(db.retired.length,0);assert.equal(db.operations.length,6);assert.equal(db.operation_files.length,12);assert.equal(db.store_meta[0].generation,String(schedule.G));
  assert.equal(db.properties.filter(p=>p.owner_kind==='record'&&keys.includes(p.owner_key)||p.owner_kind==='review').length,40+8*R+2*(F-3));
  const selectedFiles=f.options.scoreFingerprints.map((_,kind)=>filesFor(db,key(request(f,kind))));for(const selected of selectedFiles)assert.equal(selected.length,F);
  for(const a of golden.artifactHashes){let p=a.logical;if(!files[p]){const record=f.refs.find(r=>a.logical.startsWith(r.key.fingerprint));p=record.refs.find(r=>r.pointer===a.logical.slice(64)).path;}assert.equal(files[p].bytes,a.bytes);assert.equal(files[p].hash,a.hash);}
  for(const p of db.payloads.filter(p=>p.pointer.startsWith('/m2h-extra-'))){const j=Number(p.pointer.slice(-4));assert.equal(files[p.path].bytes,golden.extraHashes[j].bytes);assert.equal(files[p.path].hash,golden.extraHashes[j].hash);}
  const inodes=new Set();let bytes=0;for(const [j,ref]of f.largeRefs.entries()){const st=files[ref.path];assert.equal(st.bytes,golden.largeHashes[j].bytes);assert.equal(st.hash,golden.largeHashes[j].hash);assert.equal(st.nlink,1);assert.ok(st.blocks*512>=st.bytes);inodes.add(`${st.dev}:${st.ino}`);bytes+=st.bytes;}assert.equal(inodes.size,12);assert.equal(bytes,629145600);
  save(`before-${i}.json`,{db,files,selectedFiles});stores.push({N,generation:db.store_meta[0].generation,logicalHash:hash(json(db)),artifactHash:hash(json(files)),unrelatedBytes:bytes,selectedFiles:selectedFiles.map(s=>s.length),Q:schedule.Q});
 }output({stores});
}else if(phase==='operations'){
 const runs=[];
 for(const [i,root]of roots.entries()){
  const before=load(`before-${i}.json`);
  for(const step of schedule.steps){const selected=before.selectedFiles[step.kind],B=selected.reduce((n,p)=>n+Number(p.bytes),0),restore=clock(step.clock),measured=measure(root,selected.map(p=>p.path)),at=performance.now();let result;
   try{result=await retireFixtureScore(qFor(root,step.kind));}finally{try{measured.restore();}finally{restore();evidence.observe('call-observation',()=>({root,result,metrics:measured.m,plans:measured.plans}));}}
   assert.deepEqual(result,step.result);const m=measured.m,P=Math.floor(R/128)+Math.floor(schedule.Q/128)+Math.floor(F/128)+24,fresh=step.result.changed;
   assert.ok(m.sql+m.pragmas<=(fresh?512+8*P+24*F:128),json(m));assert.ok(m.rows<=(fresh?512+4*schedule.Q+4*R+16*F+4*P:128),json(m));assert.ok(m.affectedRows<=(fresh?2*schedule.Q+4*F+32:0));assert.equal(m.pages,step.reviewerPages);assert.equal(m.reviewerRows,step.reviewerRows);assert.equal(m.transactions,step.result.committedTransactions);assert.equal(m.commits,m.transactions);assert.equal(m.rollbacks,0);assert.equal(m.artifactOpens,fresh?2*F:0);assert.equal(m.verificationBytes,fresh?2*B:0);assert.equal(m.eofReads,fresh?2*F:0);assert.equal(m.unlinks,fresh?F:0);assert.equal(m.unrelatedAccess+m.artifactWrites+m.corpusScans,0);
   runs.push({N:[10,1000][i],q:step.q,result,normalizedHash:hash(json({...result,generation:String(BigInt(result.generation)-BigInt(schedule.G))})),...m,elapsedMs:performance.now()-at});save(`plans-${i}-${step.q}.json`,measured.plans);
  }
 }
 for(let q=0;q<6;q++)for(const name of Object.keys(runs[q]).filter(n=>!['N','q','result','elapsedMs'].includes(n)))assert.equal(runs[q][name],runs[q+6][name],name);
 assert.equal(runs.filter(r=>r.result.changed).length,4);assert.equal(runs.reduce((n,r)=>n+r.commits,0),4*(F+2));assert.equal(runs.reduce((n,r)=>n+r.unlinks,0),4*F);output({runs});
}else if(phase==='preservation'){
 const stores=[];for(const [i,root]of roots.entries()){
  const before=load(`before-${i}.json`),after=retainedlogical(root),files=retainedartifacts(root);let expected=before.db;for(const kind of [0,1])expected=expectedRetirement(expected,key(qFor(root,kind)));
  const expectedFiles=structuredClone(before.files);for(const selected of before.selectedFiles)for(const p of selected)delete expectedFiles[p.path];assert.deepEqual(after,expected);assert.deepEqual(files,expectedFiles);assert.equal(after.records.length,[8,998][i]);assert.equal(after.retired.length,2);assert.equal(after.operations.length,6);assert.equal(after.operation_files.length,12);assert.ok(!fs.existsSync(path.join(root,'.manifest.lock')));stores.push({N:[10,1000][i],generation:after.store_meta[0].generation,logicalHash:hash(json(after)),artifactHash:hash(json(files)),removedFiles:2*F});
 }output({stores});
}else throw Error('Unknown retirement resource phase');

function retainedlogical(root){const value=logical(root);evidence.observe('phase-logical',()=>({phase,schema,root,value}));return value;}

function retainedartifacts(root){const value=artifacts(root);evidence.observe('phase-artifacts',()=>({phase,schema,root,value}));return value;}
