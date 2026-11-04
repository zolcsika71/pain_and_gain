import fs from 'node:fs';
import {recordOwner} from '../../tools/replay-store.js';
import {payloadPath} from '../../tools/replay-store-payloads.js';
import {makeFixture,chunks} from './replay-combined-analysis-m2e-store.js';
import {hash} from './replay-review-m2f-helpers.js';
import {filesFor,expectedPhase} from './replay-score-retirement-m2h-expected.js';
export {hash,json,logical,artifacts,clock,database,dbPath} from './replay-review-m2f-helpers.js';
export {filesFor,expectedPhase};
// Evaluate the frozen *final* effect without cloning whole-store state F+2
// times. Preparation and checkpoints only change selected rows that the frozen
// finalizer removes; their sole surviving effect is the F+1 generation delta.
// Phase/fault tests still use the unchanged frozen transition function. The
// independent full simulation remains frozen and is the equivalence oracle.
export function expectedRetirement(original,k){
 const record=original.records.find(r=>r.key===JSON.stringify(['score',k.replayId,k.fingerprint]));
 if(record?.status!=='done'||original.operations.some(o=>o.collection==='score'&&o.replay_id===k.replayId&&o.fingerprint===k.fingerprint))throw Error('Final-effect shortcut requires fresh done without selected intent');
 const F=filesFor(original,k).length,result=expectedPhase(original,k,'finalize');
 result.store_meta[0].generation=String(BigInt(original.store_meta[0].generation)+BigInt(F+2));return result;
}
export const golden=JSON.parse(fs.readFileSync(new URL('./replay-score-retirement-m2h-oracle.json',import.meta.url)));
export const task=i=>'codex/m2h-r'+String(i).padStart(4,'0');
export const complete={claimedAt:'2026-10-07T00:00:00.000Z',examinedAt:'2026-10-07T00:00:10.000Z',completedAt:'2026-10-07T00:00:20.000Z',note:{zero:0,flag:false}};
export const request=(f,kind=0)=>({root:f.root,schemaVersion:f.schema,replayId:f.options.replayId,fingerprint:f.options.scoreFingerprints[kind]});
export const key=q=>({collection:'score',replayId:q.replayId,fingerprint:q.fingerprint});
export async function seed(f,R=1,F=3){
 await f.s.withWriter(w=>w.transaction(tx=>{for(const kind of [0,1]){const k=key(request(f,kind));tx.setStatus({recordKey:k,status:'done'});for(let i=0;i<R;i++)tx.putReview({recordKey:k,taskId:task(i),ordinal:7+2*i,value:complete});}}));
 const K=F-3;if(K<=0)return;
 for(const kind of [0,1]){
  const k=key(request(f,kind)),record=recordOwner(k),review={kind:'review',key:JSON.stringify([record.key,task(0)])},r=f.data.manifest.scoreRecords[kind];
  const inputs=Array.from({length:K},(_,j)=>{const content=Buffer.from(JSON.stringify(String(j).padStart(4,'0')+':'.repeat(1018))),owner=j%2?review:record,pointer='/m2h-extra-'+String(j).padStart(4,'0'),expectedHash=hash(content);return{owner,pointer,role:'extensions',parentPointer:j<2?null:'/m2h-extra-'+String(j-2).padStart(4,'0'),content,expectedHash,expectedBytes:content.length,propertyOrdinal:j%2?4+Math.floor(j/2):20+Math.floor(j/2),ordinal:j,path:payloadPath(f.s.storeId,owner,pointer,'extensions',expectedHash)};});
  await f.s.withWriter(async w=>{
   const id='m2h-setup-'+kind;w.transaction(tx=>tx.appendIntent({id,recordKey:k,files:[...inputs.map(v=>({ordinal:v.ordinal,path:v.path,hash:v.expectedHash,bytes:v.expectedBytes,payload:{owner:v.owner,pointer:v.pointer,role:v.role,parentPointer:v.parentPointer}})),{ordinal:K,path:r.outputPath,hash:r.outputFingerprint,bytes:f.data.files[r.outputPath].length}]}));
   const refs=[];for(const v of inputs)refs.push(await w.publishPayload({...v,source:chunks(v.content)}));
   await w.publishOutput({recordKey:k,path:r.outputPath,source:chunks(f.data.files[r.outputPath]),expectedHash:r.outputFingerprint,expectedBytes:f.data.files[r.outputPath].length});
   w.transaction(tx=>{for(const [j,v]of inputs.entries())tx.setProperty({owner:v.owner,pointer:v.pointer,ordinal:v.propertyOrdinal,payloadRef:refs[j]});tx.finishPublication({recordKey:k,operationId:id});});
  });
 }
}
export async function fixture(t,schema=1,{R=1,F=3,...options}={}){const f=await makeFixture(schema,'scale',options);t?.after(()=>f.h.close());t?.diagnostic('Retained fixture '+f.root);await seed(f,R,F);return f;}
