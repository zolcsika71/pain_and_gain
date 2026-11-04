// Independent M2h logical effects, frozen before candidate implementation.
const json=v=>JSON.stringify(v,(_,x)=>typeof x==='bigint'?String(x):x);
export function filesFor(db,k){const key=JSON.stringify(['score',k.replayId,k.fingerprint]),owners=new Set(db.reviews.filter(r=>r.collection==='score'&&r.replay_id===k.replayId&&r.fingerprint===k.fingerprint).map(r=>r.owner_key));const output=db.outputs.find(r=>r.collection==='score'&&r.replay_id===k.replayId&&r.fingerprint===k.fingerprint);return [output,...db.payloads.filter(p=>p.owner_kind==='record'&&p.owner_key===key||p.owner_kind==='review'&&owners.has(p.owner_key)).sort((a,b)=>Buffer.compare(Buffer.from(json([a.owner_kind,a.owner_key,a.pointer])),Buffer.from(json([b.owner_kind,b.owner_key,b.pointer]))))].map((r,i)=>({operation_id:`m2h-retire:${k.replayId}:${k.fingerprint}`,ordinal:String(i),path:r.path,hash:r.hash,bytes:String(r.bytes),state:'pending',original_present:'1'}));}
export function expectedPhase(original,k,phase,ordinal=null){const db=structuredClone(original),key=JSON.stringify(['score',k.replayId,k.fingerprint]),op=`m2h-retire:${k.replayId}:${k.fingerprint}`,r=db.records.find(r=>r.key===key);if(phase==='terminal')return db;
 const bump=()=>db.store_meta[0].generation=String(BigInt(db.store_meta[0].generation)+1n);
 const property=(kind,owner,pointer,value)=>{const p=db.properties.find(p=>p.owner_kind===kind&&p.owner_key===owner&&p.pointer===pointer);if(p)p.value=JSON.stringify(value);else{const tail=db.properties.filter(p=>p.owner_kind===kind&&p.owner_key===owner).reduce((m,p)=>BigInt(p.ordinal)>m?BigInt(p.ordinal):m,-1n);db.properties.push({owner_kind:kind,owner_key:owner,pointer,ordinal:String(tail+1n),value:JSON.stringify(value),payload_pointer:null});}};
 if(phase==='prepare'){r.status='retiring';property('record',key,'/status','retiring');db.operations.push({id:op,collection:'score',replay_id:k.replayId,fingerprint:k.fingerprint,phase:'cleanup',ordinal:'0'});db.operation_files.push(...filesFor(original,k));}
 else if(phase==='checkpoint')db.operation_files.find(f=>f.operation_id===op&&f.ordinal===String(ordinal)).state='deleted';
 else if(phase==='finalize'){
  const reviews=new Set(db.reviews.filter(x=>x.collection==='score'&&x.replay_id===k.replayId&&x.fingerprint===k.fingerprint).map(x=>x.owner_key));
  db.properties=db.properties.filter(p=>!(p.owner_kind==='record'&&p.owner_key===key||p.owner_kind==='review'&&reviews.has(p.owner_key)));db.payloads=db.payloads.filter(p=>!(p.owner_kind==='record'&&p.owner_key===key||p.owner_kind==='review'&&reviews.has(p.owner_key)));
  for(const t of ['records','reviews','outputs','operations'])db[t]=db[t].filter(x=>!(x.collection==='score'&&x.replay_id===k.replayId&&x.fingerprint===k.fingerprint));db.operation_files=db.operation_files.filter(f=>f.operation_id!==op);
  db.retired.push({collection:'score',replay_id:k.replayId,fingerprint:k.fingerprint,key,ordinal:r.ordinal});
  for(const [i,[name,value]]of Object.entries({sourceType:'replay-score-source',replayId:k.replayId,fingerprint:k.fingerprint}).entries())db.properties.push({owner_kind:'retired',owner_key:key,pointer:'/'+name,ordinal:String(i),value:JSON.stringify(value),payload_pointer:null});
  db.collections.find(c=>c.key==='retiredScoreSources').present='1';property('collection','retiredScoreSources','/present',true);
 }else throw Error('Unknown independently specified phase');
 bump();return db;
}
export function expectedRetirement(original,k){let db=expectedPhase(original,k,'prepare');for(const f of filesFor(original,k))db=expectedPhase(db,k,'checkpoint',f.ordinal);return expectedPhase(db,k,'finalize');}
