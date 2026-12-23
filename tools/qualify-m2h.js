// Explicit synthetic qualification orchestration; never accepts qualification.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import assert from 'node:assert/strict';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {spawn,execFileSync} from 'node:child_process';
import {createHash,randomUUID} from 'node:crypto';
import {Worker,isMainThread,parentPort,workerData} from 'node:worker_threads';
import net from 'node:net';
import {freeFloorBytes,measureCapacity,qualificationCapacity} from './qualification-storage.js';
import {createRun,validateRun,canonicalDirectory,writeJSON,manifest,verifyManifest,copyManifest,hashFile,durableParent,onEvidenceFailure,notifyStorage} from '../tests/fixtures/qualification-evidence.js';

export const BASE='a14cac014b1c7ec7db50250699437917cb6d5036';
export const repository=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
export const capacity={payloadGiB:62.109375,attemptGiB:96.109375,localGiB:116.109375,localRestoreGiB:212.21875,backupGiB:116.109375,provisional:true};
// Resolved only after actual tiny producer/validator controls passed. Future
// known gaps belong here; configuration cannot bypass this launch check.
// Empty is NOT qualification: source-bound review/capacity/backup gates remain.
export const producerBlockers=[];
export const stages=[
 ['affected-core','node','--test',...['replay-store','replay-store-payloads','replay-catalog','replay-review-fixture','replay-score-review-fixture'].map(n=>`tests/unit/${n}.test.js`)],
 ['focused','node','--test',...['replay-logs','replay-other','replay-score-sources','replay-analysis','replay-analysis-fixture','replay-score-analysis','replay-score-analysis-fixture','replay-combined-analysis-fixture','replay-legacy-reader','replay-evidence'].map(n=>`tests/unit/${n}.test.js`)],
 ['full','npm','test'],['check','npm','run','check']
];
const digest=v=>createHash('sha256').update(JSON.stringify(v)).digest('hex');
const git=(...args)=>execFileSync('git',['--no-optional-locks',...args],{cwd:repository,encoding:'utf8',maxBuffer:32*1048576});
export function sourceIdentity(){
 const docs=['plan','acceptance-retention','readiness-design','run','qualified-run'].map(n=>`docs/architecture/replay-storage-v3-m2h-${n}-2026-10-07.${n.endsWith('run')?'json':'md'}`);docs.push('docs/architecture/replay-storage-v3-m2h-2026-10-07.md');
 const paths=[...new Set([...git('ls-files','--cached','--others','--exclude-standard','--','src','tools','tests','package.json','package-lock.json').trim().split('\n'),...docs])].filter(Boolean).sort();
 const files=paths.map(p=>{const absolute=path.join(repository,p);if(!fs.existsSync(absolute))return{path:p,missing:true};
  const flags=execFileSync('stat',['-f','%Sf',absolute],{encoding:'utf8'});if(flags.includes('dataless'))throw Error('Dataless source: '+p);
  const st=fs.lstatSync(absolute);if(!st.isFile()||st.isSymbolicLink())throw Error('Nonregular source: '+p);
  return{path:p,sha256:hashFile(absolute),bytes:st.size};});
 return{files,digest:digest(files)};
}
export function protectedState(){
 const worktrees=git('worktree','list','--porcelain'),trials=[];
 for(const line of worktrees.split('\n').filter(l=>l.startsWith('worktree '))){const root=line.slice(9);if(root===repository)continue;const rows=[];
  function walk(dir){for(const n of fs.readdirSync(dir).sort()){const p=path.join(dir,n),s=fs.lstatSync(p);rows.push([path.relative(root,p),s.dev,s.ino,s.mode,s.size,s.mtimeMs]);if(s.isDirectory())walk(p);}}walk(root);trials.push({root,metadataDigest:digest(rows)});
 }
 return{head:git('rev-parse','HEAD').trim(),refs:git('show-ref'),status:git('status','--porcelain=v1'),index:hashFile(path.join(repository,'.git/index')),worktrees,trials};
}
export function copySources(run,identity){
 const target=path.join(run,'candidate/source');fs.mkdirSync(target,{mode:0o700});
 for(const e of identity.files){if(e.missing)continue;const to=path.join(target,e.path);fs.mkdirSync(path.dirname(to),{recursive:true,mode:0o700});fs.copyFileSync(path.join(repository,e.path),to,fs.constants.COPYFILE_EXCL);assert.equal(hashFile(to),e.sha256);}
 writeJSON(path.join(run,'candidate/source-identity.json'),identity);return target;
}
export function exportBase(run){
 validateRun(run);const receipt=JSON.parse(fs.readFileSync(path.join(repository,'docs/architecture/replay-storage-v3-m2h-run-2026-10-07.json'))),target=path.join(run,'candidate/base');fs.mkdirSync(target,{mode:0o700});const entries=[];
 for(const [p,expected]of Object.entries(receipt.oracle.sources)){
  if(!/^(tools\/|tests\/fixtures\/|package.json$)/.test(p)||p.includes('..'))throw Error('Unsafe BASE source');
  const blob=git('rev-parse',`${BASE}:${p}`).trim();assert.equal(blob,expected.blob);
  const bytes=execFileSync('git',['show',`${BASE}:${p}`],{cwd:repository,maxBuffer:32*1048576}),sha256=createHash('sha256').update(bytes).digest('hex');assert.equal(sha256,expected.sha256);
  const to=path.join(target,p);fs.mkdirSync(path.dirname(to),{recursive:true,mode:0o700});fs.writeFileSync(to,bytes,{flag:'wx',mode:0o600});entries.push({path:p,blob,sha256});
 }
 writeJSON(path.join(run,'candidate/base-export.json'),{base:BASE,entries,historicalGeneratorMissing:true});return target;
}
export function diskInfo(directory){
 canonicalDirectory(directory);const device=execFileSync('df',['-P',directory],{encoding:'utf8'}).trim().split('\n').at(-1).split(/\s+/)[0];
 if(!/^\/dev\/disk[0-9]+s[0-9]+$/.test(device))throw Error('Unrecognized local filesystem');
 const plist=execFileSync('diskutil',['info','-plist',device]);
 const info=JSON.parse(execFileSync('plutil',['-convert','json','-o','-','-'],{input:plist,encoding:'utf8'}));
 assert.equal(info.DeviceIdentifier,path.basename(device),'APFS volume identity changed');
 return info;
}
function reservationGiB(value,label){assert.ok(typeof value==='number'&&value>=0&&Number.isSafeInteger(Math.ceil(value*2**30)),'Invalid capacity reservation: '+label);return value;}
export function capacityReservations(config){
 assert.ok(config&&typeof config==='object'&&!Array.isArray(config),'Invalid capacity configuration');
 const value=name=>Object.hasOwn(config,name)?reservationGiB(config[name],name):0;
 return{localGiB:Math.max(value('localGiB'),capacity.localRestoreGiB),backupGiB:Math.max(value('backupGiB'),capacity.backupGiB)};
}
export function checkCapacity(directory,GiB){
 return measureCapacity(directory,Math.ceil(reservationGiB(GiB,'GiB')*2**30));
}

// independentBackup has already excluded a shared APFS pool. The attempt
// includes fixtures, concurrent transients, output and the shutdown reserve.
export function measureM2hCapacity(backup,reservations,{policy,closeout,verification,backupMetadata}){
 const attempt=policy.attemptBytes;
 const local=qualificationCapacity(durableParent,{attempt,closeout,restore:attempt+closeout,verification},
  Math.ceil(reservations.localGiB*2**30),Math.max(freeFloorBytes,policy.lowWaterBytes+1));
 const independent=qualificationCapacity(backup,{attempt,closeout,backupMetadata},Math.ceil(reservations.backupGiB*2**30));
 return {local,independent};
}
export function allocatedUsage(root){
 canonicalDirectory(root);const first=fs.lstatSync(root);let bytes=first.size,allocated=first.blocks*512;const identities=new Set([`${first.dev}:${first.ino}`]);
 function walk(dir){let names;try{names=fs.readdirSync(dir);}catch(e){if(e.code==='ENOENT')return;throw e;}for(const n of names){const p=path.join(dir,n);let s;try{s=fs.lstatSync(p);}catch(e){if(e.code==='ENOENT')continue;throw e;}const id=`${s.dev}:${s.ino}`;if(!identities.has(id)){identities.add(id);bytes+=s.size;allocated+=s.blocks*512;}if(s.isDirectory())walk(p);}}walk(root);return{root,bytes,allocated,at:new Date().toISOString()};
}

// Sampling is not a quota. Reserve/latency adequacy requires independent review.
export function storagePolicy(value){
 const names=['attemptBytes','outputBytes','lowWaterBytes','reserveBytes','monitorMs','staleMs','termMs','reapMs'];
 assert.ok(value&&typeof value==='object'&&!Array.isArray(value),'Explicit storage policy required');
 for(const name of names)assert.ok(Number.isSafeInteger(value[name])&&value[name]>0,'Invalid storage policy: '+name);
 assert.equal(value.termMs,2000,'Preserve two-second TERM grace');assert.equal(value.reapMs,3000,'Preserve three-second reap deadline');
 assert.ok(value.monitorMs<value.staleMs&&value.staleMs<=2147483647,'Invalid monitor/staleness deadlines');
 assert.ok(value.reserveBytes<value.attemptBytes&&value.lowWaterBytes>=value.reserveBytes,'Invalid storage reserve');
 return Object.freeze(Object.fromEntries(names.map(n=>[n,value[n]])));
}
const storageGuards=new Map(),S={failed:0,main:1,sample:2,received:3,persisted:4,allocated:5,available:6,samples:7,watch:8,stop:9,failedAt:10,pids:16,length:80};
const controlMs=20; // Shutdown/ownership control is independent of storage scans.
onEvidenceFailure((reason,file)=>{let handled=false,isolated=true;for(const [run,guard]of storageGuards)if(file===run||file.startsWith(run+path.sep)){guard.fail(reason);handled=true;isolated&&=guard.synthetic;}return handled&&isolated;});
const clock=()=>BigInt(Math.floor(performance.timeOrigin+performance.now()));
const readShared=(a,n)=>Number(Atomics.load(a,n));
export function storageObservation(policy,value){
 for(const key of ['allocated','available'])assert.ok(Number.isSafeInteger(value?.[key])&&value[key]>=0,'Invalid storage observation: '+key);
 if(value.allocated>=policy.attemptBytes-policy.reserveBytes)return'attempt allocation threshold';
 if(value.available<=policy.lowWaterBytes)return'free-space low-water';
 return null;
}
export function validateStorageReview(config,identity){
 return reviewedStorage(config,identity).policy;
}
function reviewedStorage(config,identity){
 const policy=storagePolicy(config.storagePolicy);
 const record=ref=>{
  assert.ok(ref&&typeof ref.path==='string'&&ref.path.startsWith(durableParent+path.sep)&&/^[a-f0-9]{64}$/.test(ref.sha256),'Reviewed numerical storage policy requires a hashed evidence reference');
  regularEvidence(ref.path);assert.ok(!execFileSync('stat',['-f','%Sf',ref.path],{encoding:'utf8'}).includes('dataless'),'Dataless review evidence');
  const bytes=fs.readFileSync(ref.path);assert.equal(createHash('sha256').update(bytes).digest('hex'),ref.sha256,'Review evidence digest mismatch');return JSON.parse(bytes);
 };
 const bound=(r,purpose)=>assert.ok(r?.version===1&&r.purpose===purpose&&r.synthetic===false&&r.validated===true&&r.candidateDigest===identity.digest&&r.policyDigest===digest(policy),'Qualification-purpose source/policy-bound review required');
 const review=record(config.storagePolicyReview);bound(review,'qualification-storage-policy-review');
 assert.ok(typeof review.reviewer==='string'&&review.reviewer.trim()&&Number.isFinite(Date.parse(review.reviewedAt))&&review.status==='approved','Independent numerical approval required');
 const sizing=record(review.sizingEvidence);bound(sizing,'qualification-storage-sizing');
 assert.ok(sizing.payloadBytes===capacity.payloadGiB*2**30,'Prescribed payload accounting required');
 for(const name of ['fixtures','evidence','transient','shutdownReserve','output','closeout','verification','backupMetadata']){
  const item=sizing.bounds?.[name];assert.ok(item&&Number.isSafeInteger(item.bytes)&&item.bytes>0&&typeof item.justification==='string'&&item.justification.trim()&&Array.isArray(item.evidence)&&item.evidence.length,'Validated sizing bound required: '+name);
  for(const ref of item.evidence)bound(record(ref),'qualification-storage-measurement');
 }
 assert.ok(sizing.bounds.shutdownReserve.bytes<=policy.reserveBytes&&sizing.bounds.output.bytes<policy.outputBytes,'Policy does not cover reviewed reserve/output');
 assert.ok(sizing.bounds.output.bytes<=sizing.bounds.evidence.bytes,'Reviewed evidence must include generated output');
 assert.ok(sizing.payloadBytes+sizing.bounds.fixtures.bytes+sizing.bounds.evidence.bytes+sizing.bounds.transient.bytes<policy.attemptBytes-policy.reserveBytes,'Policy does not cover reviewed attempt peak');
 return {policy,closeout:sizing.bounds.closeout.bytes,verification:sizing.bounds.verification.bytes,backupMetadata:sizing.bounds.backupMetadata.bytes};
}

export async function createStorageGuard(run,value,{sample}={}){
 const policy=storagePolicy(value);validateRun(run);
 if(storageGuards.has(run)||fs.existsSync(path.join(run,'receipts','storage-policy.json')))throw Error('Storage attempt cannot be reopened');
 if(sample!==undefined)assert.ok(JSON.parse(fs.readFileSync(path.join(run,'run.json'))).purpose.endsWith('safeguard'),'Injected observations are safeguard-only');
 const shared=new BigInt64Array(new SharedArrayBuffer(S.length*8));for(const n of [S.main,S.sample,S.watch])Atomics.store(shared,n,clock());
 const controller=new AbortController();let reason=null,closed=false,closing=false,endpoint,worker,summary,quiescent=false,fallbackKill;
 const signalOwned=signal=>{for(let i=S.pids;i<S.length;i++){const pid=readShared(shared,i);if(pid>0)try{process.kill(-pid,signal);}catch(e){if(e.code!=='ESRCH')reason??='group signal: '+e.message;}}};
 const guard={policy,shared,synthetic:sample!==undefined,signal:controller.signal,get endpoint(){return endpoint;},
  fail(why){const first=reason===null;reason??=String(why);Atomics.compareExchange(shared,S.failedAt,0n,clock());Atomics.store(shared,S.failed,1n);if(first){signalOwned('SIGTERM');fallbackKill=setTimeout(()=>signalOwned('SIGKILL'),Math.max(0,readShared(shared,S.failedAt)+policy.termMs-Number(clock())));}controller.abort();},
  assertHealthy(){if(readShared(shared,S.failed)){guard.fail(reason??'storage monitor failure');throw Error(reason);}if(closed)throw Error('Storage monitor already closed');},
  assertSealable(){if(readShared(shared,S.failed)||!closed)throw Error('Incomplete storage evidence');},
  own(pid){for(let i=S.pids;i<S.length;i++)if(Atomics.compareExchange(shared,i,0n,BigInt(pid))===0n)return i;guard.fail('Storage ownership slots exhausted');},
  release(slot){if(slot!==undefined)Atomics.store(shared,slot,0n);},
  received(n){Atomics.add(shared,S.received,BigInt(n));if(readShared(shared,S.received)>=policy.outputBytes)guard.fail('aggregate outer output threshold');},
  persisted(n){Atomics.add(shared,S.persisted,BigInt(n));},
  injectSample(value){assert.ok(sample!==undefined,'Injected observations are safeguard-only');worker.postMessage({sample:value});},
  state(){return{policy,failure:reason??(readShared(shared,S.failed)?'storage monitor failure':null),received:readShared(shared,S.received),persisted:readShared(shared,S.persisted),lostReceived:readShared(shared,S.received)-readShared(shared,S.persisted),unreceivedBytesUnknown:!!readShared(shared,S.failed),samples:readShared(shared,S.samples),lastAllocated:readShared(shared,S.allocated),lastAvailable:readShared(shared,S.available),closed,quiescent,monitor:summary??null};},
  async close(){
   if(closed)return guard.state();if(closing)throw Error('Storage closure already pending');closing=true;
   try{assertQuiescent(run);quiescent=true;}catch(e){guard.fail(e.message);await new Promise(resolve=>setTimeout(resolve,policy.termMs+policy.reapMs));try{assertQuiescent(run);quiescent=true;}catch{}}
   Atomics.store(shared,S.stop,1n);
   try{await Promise.race([exited,new Promise((_,reject)=>{closeTimer=setTimeout(()=>reject(Error('Storage monitor did not close')),policy.reapMs);})]);}catch(e){guard.fail(e.message);try{await worker?.terminate();}catch(error){guard.fail('monitor termination: '+error.message);}}
   clearTimeout(closeTimer);clearInterval(heartbeat);if(quiescent)clearTimeout(fallbackKill);closed=true;
   try{writeJSON(path.join(run,'receipts','storage-closed.json'),guard.state());}catch(e){guard.fail('storage closure receipt: '+e.message);}
   return guard.state();
  }
 };
 storageGuards.set(run,guard);
 writeJSON(path.join(run,'receipts','storage-policy.json'),{policy,synthetic:sample!==undefined,qualified:false});
 let closeTimer,exitResolve;const exited=new Promise(resolve=>{exitResolve=resolve;});
 const heartbeat=setInterval(()=>{Atomics.store(shared,S.main,clock());if(Number(clock())-readShared(shared,S.watch)>policy.staleMs)guard.fail('watchdog stale');if(readShared(shared,S.failed))guard.fail(reason??'storage monitor failure');},controlMs);
 const ready=new Promise((resolve,reject)=>{
  worker=new Worker(new URL(import.meta.url),{workerData:{role:'storage-watch',run,policy,shared:shared.buffer,sample},execArgv:[]});
  worker.on('message',m=>{if(m.endpoint){endpoint=m.endpoint;resolve();}if(m.failure){guard.fail(m.failure);reject(Error(m.failure));}if(m.summary)summary=m.summary;});
  worker.on('error',e=>{guard.fail('watchdog error: '+e.message);reject(e);});
  worker.on('exit',code=>{if(!closing){guard.fail('unexpected watchdog exit: '+code);reject(Error('Watchdog exited before ready'));}exitResolve();});
 });
 try{await ready;guard.assertHealthy();return guard;}catch(e){guard.fail(e.message);if(!worker)exitResolve();await guard.close();throw e;}
}

async function storageWorker(){
 const {role,run,policy,sample}=workerData,a=new BigInt64Array(workerData.shared);
 if(role==='storage-sample'){
  let observation=sample;
  const scan=()=>{
   try{
    if(observation?.stall)return;
    if(observation?.error)throw Error(observation.error);
    const value=observation??{allocated:allocatedUsage(run).allocated,available:(()=>{const s=fs.statfsSync(run);return s.bavail*s.bsize;})()};
    const failure=storageObservation(policy,value);Atomics.store(a,S.allocated,BigInt(value.allocated));Atomics.store(a,S.available,BigInt(value.available));Atomics.add(a,S.samples,1n);Atomics.store(a,S.sample,clock());if(failure)parentPort.postMessage({failure});
   }catch(e){parentPort.postMessage({failure:'storage sample: '+e.message});}
  };scan();const timer=setInterval(scan,policy.monitorMs);parentPort.on('message',m=>{observation=m.sample;scan();});return;
 }
 const start=performance.now(),cpu=process.cpuUsage(),nested=new Map();let failure=null,killingAt=null,stopping=false,ready=false,killTimer,reapTimer;
 const killAll=signal=>{for(let i=S.pids;i<S.length;i++){const pid=readShared(a,i);if(pid>0)try{process.kill(-pid,signal);}catch(e){if(e.code!=='ESRCH')fail('group signal failed: '+e.message);}}};
 const fail=why=>{if(failure)return;failure=why;Atomics.compareExchange(a,S.failedAt,0n,clock());Atomics.store(a,S.failed,1n);killingAt=readShared(a,S.failedAt);killAll('SIGTERM');parentPort.postMessage({failure});
  killTimer=setTimeout(()=>killAll('SIGKILL'),Math.max(0,killingAt+policy.termMs-Number(clock())));
  reapTimer=setTimeout(()=>{killAll('SIGKILL');if(Number(clock())-readShared(a,S.main)>controlMs*5)process.kill(process.pid,'SIGKILL');},Math.max(0,killingAt+policy.termMs+policy.reapMs-Number(clock())));
 };
 const scanner=new Worker(new URL(import.meta.url),{workerData:{...workerData,role:'storage-sample'},execArgv:[]});
 scanner.on('message',m=>{if(m.failure)fail(m.failure);});scanner.on('error',e=>fail('sampler error: '+e.message));scanner.on('exit',()=>{if(!stopping)fail('sampler exited');});
 parentPort.on('message',m=>{if(Object.hasOwn(m,'sample')&&sample!==undefined)scanner.postMessage(m);});
 const token=randomUUID();
 const server=net.createServer(socket=>{let body='';socket.setTimeout(1000,()=>socket.destroy());socket.on('error',()=>{});socket.on('data',b=>{body+=b.toString();if(body.length>4096){socket.destroy();return;}if(body.includes('\n')){try{
  const m=JSON.parse(body);if(m.token!==token)throw Error('Bad token');
  if(m.type==='failure')fail('nested evidence: '+String(m.reason).slice(0,1024));else{
   assert.ok(Number.isSafeInteger(m.pid)&&m.pid>1);
   if(m.type==='own'){
    if(!nested.has(m.pid)){for(let i=S.pids;i<S.length;i++)if(Atomics.compareExchange(a,i,0n,BigInt(m.pid))===0n){nested.set(m.pid,i);break;}if(!nested.has(m.pid)){fail('nested ownership slots exhausted');throw Error('No ownership slot');}}
    if(failure)killAll(Number(clock())-killingAt>=policy.termMs?'SIGKILL':'SIGTERM');
   }else if(m.type==='release'){if(nested.has(m.pid)){Atomics.store(a,nested.get(m.pid),0n);nested.delete(m.pid);}}else throw Error('Bad event');
  }socket.end('latched\n');
 }catch{socket.destroy();}}});});
 server.on('error',e=>fail('failure channel: '+e.message));server.listen(0,'127.0.0.1');
 const timer=setInterval(async()=>{
  const now=Number(clock());Atomics.store(a,S.watch,clock());
  if(now-readShared(a,S.main)>policy.staleMs)fail('runner heartbeat stale');
  if(now-readShared(a,S.sample)>policy.staleMs)fail('allocation monitor stale');
  if(readShared(a,S.failed)&&!failure)fail('attempt failure latch');
  if(!ready&&server.listening&&readShared(a,S.samples)>0&&!failure){ready=true;parentPort.postMessage({endpoint:JSON.stringify({port:server.address().port,token})});}
  if(readShared(a,S.stop)&&!stopping){stopping=true;clearInterval(timer);clearTimeout(killTimer);clearTimeout(reapTimer);server.close();server.closeAllConnections?.();await scanner.terminate();parentPort.postMessage({summary:{elapsedMs:performance.now()-start,processCpu:process.cpuUsage(cpu),rss:process.memoryUsage().rss,samplingNotQuota:true}});parentPort.close();}
 },controlMs);
}
if(!isMainThread&&workerData?.role?.startsWith('storage-'))await storageWorker();
export function validateStatic(identity){
 const checked=[];
 for(const e of identity.files){if(e.missing)throw Error('Missing candidate source: '+e.path);const p=path.join(repository,e.path),text=fs.readFileSync(p,'utf8');
  if(e.path.endsWith('.json'))JSON.parse(text);
  // Check changed text only: do not make unrelated historical whitespace a gate.
  if(git('status','--porcelain=v1','--',e.path).trim()&&/\.(?:js|mjs|md|json)$/.test(e.path)){if(text.split('\n').some(l=>/[\t ]+$/.test(l)))throw Error('Trailing whitespace: '+e.path);}
  if(e.path.endsWith('.md'))for(const match of text.matchAll(/\[[^\]]*\]\(([^)]+)\)/g)){const link=match[1];if(/^[a-z]+:/i.test(link))continue;const [relative,anchor]=link.split('#'),target=path.resolve(path.dirname(p),decodeURIComponent(relative));if(!target.startsWith(repository+path.sep))throw Error('Escaped documentation link');assert.ok(fs.existsSync(target),'Missing documentation link '+link);if(anchor&&target.endsWith('.md')){const body=fs.readFileSync(target,'utf8'),heads=[...body.matchAll(/^#+\s+(.+)$/gm)].map(m=>m[1].toLowerCase().replace(/[^\p{L}\p{N}_\- ]/gu,'').replaceAll(' ','-'));assert.ok(heads.includes(anchor),'Missing documentation anchor '+link);}}
  checked.push(e.path);
 }
 return{checked,json:true,linksAndAnchors:true,changedWhitespace:true,examples:'independent source-bound review required'};
}
export function independentBackup(source,backup){
 canonicalDirectory(source);canonicalDirectory(backup);if(fs.statSync(source).dev===fs.statSync(backup).dev)throw Error('Independent writable external backup required');
 return validateBackupDisks(diskInfo(source),diskInfo(backup));
}
function backingDisks(disk){
 const stores=disk.APFSPhysicalStores;
 if(disk.FilesystemType!=='apfs'||typeof disk.APFSContainerReference!=='string'||!/^disk\d+$/.test(disk.APFSContainerReference)||!Array.isArray(stores)||!stores.length)
  throw Error('Cannot establish independent APFS capacity pools');
 return stores.map(store=>{
  // Separate APFS partitions of one backing disk share its failure domain.
  const id=store?.APFSPhysicalStore;
  const match=typeof id==='string'&&/^(disk\d+)(?:s\d+)*$/.exec(id);
  if(!match)throw Error('Cannot identify APFS backing disk');
  return match[1];
 });
}
export function validateBackupDisks(a,b){
 const source=backingDisks(a),backup=backingDisks(b);
 if(a.APFSContainerReference===b.APFSContainerReference||b.Internal!==false||b.Writable!==true||backup.some(id=>source.includes(id)))throw Error('Independent writable external APFS backup required');
 return{source:a,backup:b};
}
export function createBackup(run,parent){
 validateRun(run);canonicalDirectory(parent);const destination=path.join(parent,path.basename(run));fs.mkdirSync(destination,{mode:0o700});fs.mkdirSync(path.join(destination,'tree'),{mode:0o700});fs.mkdirSync(path.join(destination,'manifests'),{mode:0o700});writeJSON(path.join(destination,'attempt.json'),{run,id:path.basename(run)});return destination;
}
export function appendBackup(run,destination,label){
 const guard=storageGuards.get(run);if(guard){if(['final','verification'].includes(label))guard.assertSealable();else guard.assertHealthy();}
 validateRun(run);assertQuiescent(run);canonicalDirectory(destination);if(JSON.parse(fs.readFileSync(path.join(destination,'attempt.json'))).run!==run)throw Error('Backup attempt mismatch');
 if(!/^[a-zA-Z0-9_.-]+$/.test(label))throw Error('Unsafe backup label');
 const target=path.join(destination,'manifests',label+'.json');if(fs.existsSync(target))throw Error('Backup outcome already exists');
 const m=manifest(run);copyManifest(run,path.join(destination,'tree'),m);verifyManifest(path.join(destination,'tree'),m);writeJSON(target,{sourceManifest:m,digest:digest(m)});return m;
}
export function restoreBackup(destination,label,target){
 canonicalDirectory(destination);canonicalDirectory(path.dirname(target));const record=JSON.parse(fs.readFileSync(path.join(destination,'manifests',label+'.json')));assert.equal(digest(record.sourceManifest),record.digest);
 verifyManifest(path.join(destination,'tree'),record.sourceManifest);fs.mkdirSync(target,{mode:0o700});copyManifest(path.join(destination,'tree'),target,record.sourceManifest);verifyManifest(target,record.sourceManifest);return{target,manifestDigest:record.digest,verified:true,identityRecreated:false};
}

// Top-level stages have no new suite timeout. Inner gates retain their limits.
const ownedChildren=new Map();
export function runCommand(run,label,command,args,{cwd=repository,env={},timeout,signal}={}){
 const guard=storageGuards.get(run);guard?.assertHealthy();
 validateRun(run);if(!/^[a-zA-Z0-9_.-]+$/.test(label))throw Error('Unsafe stage label');
 if(signal?.aborted)throw Error('Interrupted before stage start');
 const receipt=path.join(run,'receipts',label),startedAt=new Date().toISOString(),at=performance.now();
 const childEnv={...process.env,...env,TMPDIR:path.join(run,'tmp'),PAIN_GAIN_QUALIFICATION_RUN:run,PAIN_GAIN_QUALIFICATION_STAGE:label,...(guard?{PAIN_GAIN_STORAGE_FAILURE_ENDPOINT:guard.endpoint}:{})};
 writeJSON(receipt+'.started.json',{command,args,cwd,startedAt,environment:{TMPDIR:childEnv.TMPDIR,NODE_OPTIONS:childEnv.NODE_OPTIONS??null,stage:label}});
 let out,err;try{out=fs.openSync(path.join(run,'logs',label+'.stdout'),'wx',0o600);err=fs.openSync(path.join(run,'logs',label+'.stderr'),'wx',0o600);}catch(e){guard?.fail('output open: '+e.message);if(out!==undefined)try{fs.closeSync(out);}catch{}throw e;}
 return new Promise(resolve=>{
  const p=spawn(command,args,{cwd,env:childEnv,detached:true,stdio:['ignore','pipe','pipe']});let failure=null,finished=false,stopping=false,timer,killTimer,reapTimer,groupPoll,code=null,exitSignal=null,exitSeen=false,closed=false;
  // Establish in-memory ownership before any receipt I/O. An unresolved started
  // receipt also blocks sealing across a runner restart when owner I/O failed.
  const owner={run,label,pid:p.pid,processGroup:p.pid,startedAt};ownedChildren.set(receipt,owner);const slot=p.pid?guard?.own(p.pid):undefined,bytes={received:0,persisted:0};
  const kill=s=>{try{process.kill(-p.pid,s);}catch(e){if(e.code!=='ESRCH')failure??=e.message;}};
  const groupAlive=()=>{if(!p.pid)return false;try{process.kill(-p.pid,0);return true;}catch(e){return e.code!=='ESRCH';}};
  const finish=unreaped=>{if(finished)return;finished=true;clearTimeout(timer);clearTimeout(killTimer);clearTimeout(reapTimer);clearInterval(groupPoll);signal?.removeEventListener('abort',cancel);guard?.signal.removeEventListener('abort',storageCancel);
   for(const fd of [out,err]){try{fs.fsyncSync(fd);}catch(e){failure??=e.message;guard?.fail('output fsync: '+e.message);}try{fs.closeSync(fd);}catch(e){failure??=e.message;guard?.fail('output close: '+e.message);}}
   const value={label,command,args,pid:p.pid??null,processGroup:p.pid??null,startedAt,endedAt:new Date().toISOString(),elapsedMs:performance.now()-at,code,signal:exitSignal,exitSeen,closed,unreaped,failure,bytes:{...bytes,lostReceived:bytes.received-bytes.persisted,unreceivedBytesUnknown:!!failure||unreaped},complete:exitSeen&&closed&&!unreaped&&!failure};
   if(!unreaped){ownedChildren.delete(receipt);guard?.release(slot);try{if(p.pid)notifyStorage({type:'release',pid:p.pid});}catch(e){failure??='owner release: '+e.message;guard?.fail(failure);value.failure=failure;value.complete=false;}}
   try{writeJSON(receipt+'.completed.json',value);}catch(e){value.failure??='completion receipt: '+e.message;value.complete=false;}
   resolve(value);
  };
  const confirmGroupExit=()=>{if(!closed||groupAlive())return false;finish(false);return true;};
  const stop=why=>{
   failure??=why;if(stopping)return;stopping=true;guard?.fail(why);kill('SIGTERM');
   killTimer=setTimeout(()=>{
    kill('SIGKILL');
    reapTimer=setTimeout(()=>{
     if(confirmGroupExit())return;
     p.stdout.destroy();p.stderr.destroy();p.unref();finish(true);
    },3000);
   },2000);
  };
  const storageCancel=()=>stop(guard.state().failure??'storage failure');guard?.signal.addEventListener('abort',storageCancel,{once:true});if(guard?.signal.aborted)storageCancel();
  const cancel=()=>stop('interrupted');signal?.addEventListener('abort',cancel,{once:true});if(signal?.aborted)cancel();
  if(timeout!==undefined)timer=setTimeout(()=>stop('deadline'),timeout);
  for(const [stream,fd]of [[p.stdout,out],[p.stderr,err]])stream.on('data',b=>{bytes.received+=b.length;guard?.received(b.length);try{for(let offset=0;offset<b.length;){const n=fs.writeSync(fd,b,offset,b.length-offset);if(n<=0)throw Error('zero-length output write');offset+=n;bytes.persisted+=n;guard?.persisted(n);}}catch(e){stop('output write: '+e.message);}});
  for(const stream of [p.stdout,p.stderr])stream.on('error',e=>stop('output read: '+e.message));
  p.on('error',e=>{failure=e.message;guard?.fail(e.message);});p.on('exit',(c,s)=>{code=c;exitSignal=s;exitSeen=true;if(guard&&(c!==0||s!==null))stop('unexpected command exit');if(groupAlive()&&!failure)stop('unfinished descendants');});
  p.on('close',()=>{
   if(finished)return;
   closed=true;if(confirmGroupExit())return;
   // Descendants can leave the process group after the direct child closes.
   stop('unfinished descendants');groupPoll=setInterval(confirmGroupExit,controlMs);
  });
  // All termination/closure handlers are installed before fallible recording.
  try{if(p.pid){writeJSON(receipt+'.owner.json',owner);notifyStorage({type:'own',pid:p.pid});}}catch(e){stop('owner receipt/registration: '+e.message);}
 });
}

export function assertComplete(records,required){
 for(const name of required){const matches=records.filter(r=>r.label===name),r=matches[0];if(matches.length!==1||r.complete!==true||r.code!==0||r.signal!==null||r.exitSeen!==true||r.closed!==true||r.unreaped!==false||r.failure!==null)throw Error('Incomplete required stage: '+name);}
 return true;
}
// A negative control is not a completed attempt. Bind the exact incomplete
// originals and a separately observed termination; never exempt a whole tree.
export function validateNegativeControl(parent,record){
 const {root,tree,supervisor,expected,unfinished}=record;validateRun(root);
 assert.equal(path.dirname(root),path.join(parent,'tmp'),'Negative control outside enclosing attempt');
 assert.ok(readJSON(path.join(root,'run.json')).purpose.endsWith('safeguard'),'Negative controls are safeguard-only');
 verifyManifest(root,tree);assert.equal(tree.root,root);
 assert.ok(Array.isArray(unfinished)&&unfinished.length,'Exact unfinished records required');
 for(const relative of unfinished){assert.ok(/^receipts\/[\w.-]+\.started\.json$/.test(relative),'Invalid unfinished receipt');assert.ok(tree.entries.some(e=>e.path===relative&&e.type==='file'),'Missing original started receipt');}
 if(expected.unstarted===true){
  assert.equal(supervisor,null);assert.equal(unfinished.length,1);
  assert.deepEqual(readJSON(path.join(root,unfinished[0])),{command:'negative-control-never-spawned',intentionallyNotSpawned:true});
  assert.ok(!tree.entries.some(e=>e.path.endsWith('.owner.json')),'Unstarted control has ownership');
 }else{
  assert.ok(supervisor.path.startsWith(parent+path.sep)&&supervisor.path.endsWith('.completed.json'),'Supervisor outside attempt');
  assert.equal(hashFile(regularEvidence(supervisor.path)),supervisor.sha256,'Supervisor bytes changed');const result=readJSON(supervisor.path);
  assert.equal(result.signal,expected.signal);assert.equal(result.failure,expected.failure);
  assert.ok(result.closed===true&&result.exitSeen===true&&result.unreaped===false&&(result.signal!==null||typeof result.failure==='string'),'Expected terminated negative outcome required');
  assertDead(result);
  for(const relative of unfinished){const owner=path.join(root,relative.replace(/\.started\.json$/,'.owner.json'));assertDead(readJSON(owner));}
 }
 return unfinished.map(p=>path.join(root,p));
}
function assertDead(r){
 assert.ok(Number.isSafeInteger(r.pid)&&r.pid>1&&r.processGroup===r.pid,'Unresolved process identity');
 for(const pid of [r.pid,-r.processGroup])try{process.kill(pid,0);throw Error('Unfinished evidence process: '+r.label);}catch(e){if(e.code!=='ESRCH')throw e;}
}
export function certifyNegativeControl(parent,root,{supervisor=null,expected,unfinished}){
 validateRun(parent);const record={version:1,root,tree:manifest(root),supervisor:supervisor?{path:supervisor,sha256:hashFile(supervisor)}:null,expected,unfinished,qualified:false};
 validateNegativeControl(parent,record);writeJSON(path.join(parent,'receipts','negative-control-'+path.basename(root)+'.json'),record);return record;
}
export function assertQuiescent(run){
 validateRun(run);const owners=[],allowed=new Set();
 for(const name of fs.readdirSync(path.join(run,'receipts')).filter(n=>n.startsWith('negative-control-')&&n.endsWith('.json')))for(const p of validateNegativeControl(run,readJSON(path.join(run,'receipts',name))))allowed.add(p);
 for(const owner of ownedChildren.values())if(owner.run===run||owner.run.startsWith(run+path.sep))throw Error('Unfinished evidence process: '+owner.label);
 function walk(dir){for(const n of fs.readdirSync(dir)){const p=path.join(dir,n),s=fs.lstatSync(p);if(s.isDirectory())walk(p);else if(s.isFile()&&n.endsWith('.owner.json')){const r=JSON.parse(fs.readFileSync(p));if(Number.isSafeInteger(r.processGroup))owners.push(r);}else if(s.isFile()&&n.endsWith('.started.json')&&path.basename(dir)==='receipts'){
   const end=p.replace(/\.started\.json$/,'.completed.json');if(!fs.existsSync(end)){if(allowed.has(p))continue;throw Error('Unfinished evidence recording: '+p);}const r=JSON.parse(fs.readFileSync(end));if(r.closed!==true||r.unreaped!==false){if(!allowed.has(p))throw Error('Unfinished evidence process: '+p);}if(r.processGroup)owners.push(r);
  }}}walk(run);
 for(const r of owners)for(const pid of [r.pid,-r.processGroup])try{process.kill(pid,0);throw Error('Unfinished evidence process: '+r.label);}catch(e){if(e.code!=='ESRCH')throw e;}
 return true;
}
const readJSON=file=>JSON.parse(fs.readFileSync(regularEvidence(file),'utf8'));
function regularEvidence(file){canonicalDirectory(path.dirname(file));const s=fs.lstatSync(file);assert.ok(s.isFile()&&!s.isSymbolicLink(),'Missing/nonregular evidence: '+file);return file;}
function object(value,label){assert.ok(value&&typeof value==='object'&&!Array.isArray(value)&&Object.keys(value).length,'Missing '+label);return value;}
function one(values,label){assert.equal(values.length,1,'Missing/duplicate '+label);return values[0];}
function successExit(r){assert.equal(r.code??r.status,0,'Worker failed');assert.equal(r.signal,null,'Contradictory worker signal');}
export function validateCapturedOutput(run){
 const records=[],dir=path.join(run,'logs'),names=fs.readdirSync(dir);
 for(const name of names.filter(n=>n.endsWith('.started.json'))){
  const base=path.join(dir,name.slice(0,-'.started.json'.length)),start=readJSON(base+'.started.json'),end=base+'.completed.json';
  if(!fs.existsSync(end))throw Error('Unfinished worker: '+name);const r=readJSON(end);
  assert.ok(r.complete===true&&r.captureFailure===null&&r.error===null&&r.exitSeen===true&&r.closed===true&&r.observedOutcome===true,'Incomplete worker evidence: '+name);
  const code=Object.hasOwn(r,'code')?r.code:r.status;
  assert.notEqual(Object.hasOwn(r,'code'),Object.hasOwn(r,'status'),'Ambiguous worker exit fields');
  assert.ok((Number.isInteger(code)&&code>=0&&r.signal===null)||(code===null&&typeof r.signal==='string'&&r.signal.startsWith('SIG')),'Contradictory worker outcome');
  assert.ok(typeof start.command==='string'&&Array.isArray(start.args),'Missing worker command');
  for(const stream of ['stdout','stderr']){
   assert.ok(Number.isSafeInteger(r.bytes?.[stream])&&r.bytes[stream]>=0,'Missing raw output length');
   assert.equal(fs.statSync(regularEvidence(base+'.'+stream)).size,r.bytes[stream],'Raw output length mismatch');
  }
  // SIGKILL/nonzero is an observed outcome, not success. Required resource
  // workers must separately pass successExit; fault parents assert expectations.
  records.push({base,start,end:r});
 }
 for(const name of names.filter(n=>n.endsWith('.completed.json')))assert.ok(names.includes(name.replace('.completed.json','.started.json')),'Orphan worker completion');
 return records;
}
function observations(run){
 return fs.readdirSync(path.join(run,'inventories')).filter(n=>n.endsWith('.json')).sort().map(n=>readJSON(path.join(run,'inventories',n)));
}
function storeRoot(run,root,legacy=false,schema){
 assert.equal(path.dirname(root),path.join(run,'tmp'),'Foreign store root');canonicalDirectory(root);
 if(legacy){assert.equal(readJSON(path.join(root,'.replay-v2-reader-fixture.json')).fixture,'replay-v2-reader');regularEvidence(path.join(root,'replay_logs/manifest.json'));return;}
 const descriptor=readJSON(path.join(root,'manifest.json'));
 assert.equal(descriptor.version,3);assert.equal(descriptor.storage,'sqlite-sidecars');assert.equal(descriptor.payloadVersion,1);
 assert.ok([1,2].includes(descriptor.schemaVersion));if(schema!==undefined)assert.equal(descriptor.schemaVersion,schema,'Wrong store schema');
 assert.equal(descriptor.database,`store-v3/${descriptor.storeId}/index.sqlite`,'Missing database binding');
 assert.equal(readJSON(path.join(root,'.storage-v3-fixture')).storeId,descriptor.storeId,'Wrong store identity');
 const db=path.resolve(root,descriptor.database);assert.ok(db.startsWith(root+path.sep),'Escaped database');regularEvidence(db);
}
export function validateInventory(root,value,{current=false,identities=false}={}){
 object(value,'full artifact inventory');
 for(const [relative,row]of Object.entries(value)){
  assert.ok(relative&&!path.isAbsolute(relative)&&path.normalize(relative)===relative&&!relative.split(path.sep).includes('..'),'Unsafe inventory path');
  assert.ok(Number.isSafeInteger(row.bytes)&&row.bytes>=0&&/^[0-9a-f]{64}$/.test(row.hash),'Missing inventory contents');
  if(identities)for(const k of ['dev','ino','nlink','blocks'])assert.ok(Number.isSafeInteger(row[k])&&row[k]>=0,'Missing artifact identity '+k);
  if(current){const file=regularEvidence(path.join(root,relative)),s=fs.statSync(file);assert.equal(s.size,row.bytes);assert.equal(hashFile(file),row.hash,'Artifact mismatch');if(identities)for(const k of ['dev','ino','nlink','blocks'])assert.equal(s[k],row[k],'Artifact identity mismatch');}
 }
 if(current){const files=[];function walk(dir){for(const n of fs.readdirSync(dir)){const p=path.join(dir,n),s=fs.lstatSync(p);if(s.isDirectory())walk(p);else if(!identities||!p.endsWith('/index.sqlite'))files.push(path.relative(root,p));}}walk(root);assert.deepEqual(files.sort(),Object.keys(value).sort(),'Incomplete inventory file set');}
 return true;
}
function plans(value,{rows=false}={}){
 assert.ok(Array.isArray(value)&&value.length,'Missing query plans');
 for(const p of rows?[{plan:value}]:value){if(!rows)assert.ok(typeof p.sql==='string'&&p.sql.length,'Missing query SQL');assert.ok(Array.isArray(p.plan),'Missing query rows');for(const row of p.plan)assert.ok(typeof row.detail==='string'&&row.detail.length,'Missing query detail');}
}
export function validateLogicalInventory(value,schema){
 object(value,'full logical inventory');
 const source=fs.readFileSync(path.join(repository,'tools/replay-store.js'),'utf8'),tables=[...source.matchAll(/CREATE TABLE (\w+) /g)].map(m=>m[1]);
 // Current schema-1 fixtures create map-repair-v1 from its separate declaration.
 if(schema===1)tables.push('map_repairs');
 if(schema===2){const catalog=fs.readFileSync(path.join(repository,'tools/replay-catalog.js'),'utf8');tables.push(...[...catalog.matchAll(/CREATE TABLE (catalog_\w+) |\$\{(?:typed|event)\('(catalog_\w+)'/g)].map(m=>m[1]??m[2]));}
 assert.deepEqual(Object.keys(value).sort(),[...new Set(tables)].sort(),'Incomplete logical table inventory');
 for(const rows of Object.values(value)){assert.ok(Array.isArray(rows),'Missing logical rows');for(const row of rows)object(row,'logical row');}
 assert.equal(value.store_meta.length,1);return true;
}
function workerGroup(record){
 const a=record.start.args,i=a.findIndex(v=>typeof v==='string'&&/-(m2[c-h])-worker\.js$/.test(v));if(i<0)return null;
 const gate=a[i].match(/-(m2[c-h])-worker\.js$/)[1],phase=a[i+1];if(!['generate','operations','preservation'].includes(phase))return null;
 const schema=Number(a[i+2]),later=['m2f','m2g','m2h'].includes(gate),offset=i+3+(gate==='m2g'?1:gate==='m2h'?2:0),roots=later?a.slice(offset+1):a.slice(offset,offset+2);
 const R=gate==='m2g'||gate==='m2h'?Number(a[i+3]):null,F=gate==='m2h'?Number(a[i+4]):null;
 assert.ok([1,2].includes(schema),'Unexpected schema');if(R!==null)assert.ok([1,128,1000].includes(R));if(F!==null)assert.ok([3,8,128].includes(F));
 assert.ok(a.includes('--max-old-space-size=192'),'Missing worker heap bound');
 const workers={m2c:'replay-analysis',m2d:'replay-score-analysis',m2e:'replay-combined-analysis',m2f:'replay-review',m2g:'replay-score-review',m2h:'replay-score-retirement'};
 assert.equal(a[i],path.join(repository,'tests/fixtures',workers[gate]+'-'+gate+'-worker.js'),'Wrong worker source');
 return{...record,gate,phase,schema,R,F,roots,receipts:later?a[offset]:null,argv:a.slice(i),key:[record.start.stage,gate,schema,R,F].join('/')};
}
function phaseObservations(all,g,label,root){
 return all.filter(o=>o.stage===g.start.stage&&o.label===label&&o.value?.root===root&&JSON.stringify(o.argv?.slice(1))===JSON.stringify(g.argv)).map(o=>o.value);
}
// Required numeric counters are nonnegative safe integers, including zero.
// These are evidence schemas, not replacement workload/budget assertions.
// M1/C1 and M2a.core: replay-store.js:newMetrics, used by the inline gates.
// M2a/M2b: replay-other.test.js:88,153-161 / replay-legacy-reader.test.js:82,95-104;
// plans M2a:228-241 and M2b:292-307 (sink aliases are handled below).
// M2c/d/e: their worker instrument/measure objects; plans M2c:362-371,
// M2d:452-465, M2e:494-504. M2c path maps intentionally leave the phase receipt.
// M2f/g/h: their helpers/measure objects; plans M2f:363-369,
// M2g:426-437,489-500, M2h:541-574.
const storeCounters='sql rows connections locks payloadOpens payloadReadBytes payloadWriteBytes fsReads fsWrites';
export const counterSchemas=Object.freeze(Object.fromEntries(Object.entries({
 m1:storeCounters,c1:storeCounters,
 m2a:'sql rows opens reads bytes',
 m2b:'opens closes peakHandles reads manifestBytes markerBytes peakElement records',
 m2c:'sql pragmas rows opens reads bytes maxChunk writes metadataOpens',
 m2d:'sql pragmas rows opens bytes reads maxChunk writes metadataOpens unselected',
 m2e:'sql pragmas rows opens closes bytes reads maxChunk writes metadataOpens unselected',
 m2f:'sql pragmas rows metadataOpens connections transactions commits rollbacks payloadOpens payloadReadBytes payloadWrites corpusScans',
 // M2g plan requires independently measured read/write transaction counts.
 m2g:'sql pragmas statements rows pages reviewerRows metadataOpens connections transactions commits readTransactions readCommits rollbacks payloadOpens payloadReadBytes payloadWrites corpusScans',
 m2h:'sql pragmas statements rows pages reviewerRows metadataOpens connections transactions commits readTransactions readCommits rollbacks artifactOpens verificationReads verificationBytes eofReads unlinks fsyncs unrelatedAccess artifactWrites corpusScans affectedRows directRows cascadeRows diagnosticQueries'
}).map(([gate,fields])=>[gate,Object.freeze(fields.split(' '))])));
function requiredCounters(record,fields,label){
 object(record,label);
 for(const field of fields)assert.ok(Object.hasOwn(record,field)&&Number.isSafeInteger(record[field])&&record[field]>=0,`Missing/malformed ${label}.${field}`);
}
function pathCounters(record,field,label){
 assert.ok(Object.hasOwn(record,field),`Missing ${label}.${field}`);const value=record[field];
 assert.ok(value&&typeof value==='object'&&!Array.isArray(value),`Malformed ${label}.${field}`);
 for(const [p,count]of Object.entries(value))assert.ok(p.length&&Number.isSafeInteger(count)&&count>=0,`Malformed ${label}.${field} count`);
}
export function validateCallCounters(gate,call,receipt){
 assert.ok(Object.hasOwn(counterSchemas,gate),'Unsupported counter gate: '+gate);
 object(call,'call observation');object(receipt,'call receipt');
 const nested=gate==='m1'||gate==='c1',observed=call.metrics,reported=nested?receipt.metrics:receipt,fields=counterSchemas[gate];
 // Validate each side independently BEFORE any value comparison. Iterating
 // only observed keys would accept a field lost from both records.
 requiredCounters(observed,fields,gate+' observation.metrics');requiredCounters(reported,fields,gate+' receipt');
 if(gate==='m2e')for(const record of [observed,reported])assert.equal(record.closes,record.opens,'M2e artifact close balance');
 if(gate==='m2g')for(const record of [observed,reported]){assert.equal(record.commits,record.transactions,'M2g write commits');assert.equal(record.readCommits,record.readTransactions,'M2g read commits');assert.equal(record.rollbacks,0,'M2g successful rollback count');}
 if(gate==='m2a'||gate==='m2c')for(const field of ['openPaths','readPaths']){
  pathCounters(observed,field,gate+' observation.metrics');
  if(gate==='m2a')pathCounters(reported,field,gate+' receipt');else object(observed[field],'selected path observations');
 }
 if(gate==='m2a'){
  requiredCounters(call.core,storeCounters.split(' '),'m2a observation.core');requiredCounters(receipt.core,storeCounters.split(' '),'m2a receipt.core');
  assert.deepEqual(call.core,receipt.core,'M2a core counter mismatch');
 }
 if(gate==='m2a'||gate==='m2b'){
  requiredCounters(call,['bytes','calls','maxChunk'],gate+' observation');
  requiredCounters(receipt,['outputBytes',gate==='m2a'?'sinkCalls':'calls','maxChunk'],gate+' receipt');
  assert.equal(call.bytes,receipt.outputBytes);assert.equal(call.calls,receipt[gate==='m2a'?'sinkCalls':'calls']);assert.equal(call.maxChunk,receipt.maxChunk);
 }
 if(gate==='m2h')for(const [label,result]of [['observation',call.result],['receipt',receipt.result]]){
  requiredCounters(result,['filesUnlinked','filesCheckpointed','committedTransactions'],'m2h '+label+'.result');
  assert.ok(Object.hasOwn(result,'filesPlanned')&&(result.kind==='already-retired'?result.filesPlanned===null:Number.isSafeInteger(result.filesPlanned)&&result.filesPlanned>=0),'Missing/malformed m2h '+label+'.result.filesPlanned');
 }
 for(const [k,v]of Object.entries(observed)){
  if(gate==='m2c'&&['openPaths','readPaths'].includes(k))continue;
  assert.deepEqual(reported[k],v,'Per-call metric mismatch: '+k);
 }
 return true;
}
function phaseEnvelope(result,deadline){
 assert.ok(Number.isFinite(result.elapsedMs)&&result.elapsedMs>=0&&result.elapsedMs<=deadline,'Invalid phase duration');
 assert.ok(Number.isSafeInteger(result.maxRssBytes)&&result.maxRssBytes>0&&result.maxRssBytes<=256*1048576,'Invalid worker RSS');
}
export function validateCpu(cpu){requiredCounters(cpu,['user','system'],'phase CPU');return true;}
export function validateLegacyGeneration(gate,result,{schema=null,pretty=null}={}){
 assert.equal(result.phase,'generate');phaseEnvelope(result,60000);
 if(gate==='m1'){assert.equal(result.bytes,629145600);requiredCounters(result.metrics,counterSchemas.m1,'M1 generation.metrics');}
 else if(gate==='m2a'){assert.ok([1,2].includes(schema));assert.equal(result.schema,schema);assert.equal(result.unrelatedBytes,629145600);}
 else if(gate==='m2b'){
  assert.equal(typeof pretty,'boolean');assert.equal(result.pretty,pretty);assert.equal(result.results?.length,2,'Missing M2b generated stores');
  for(const [i,row]of result.results.entries()){requiredCounters(row,['count','unrelatedBytes','manifestBytes'],'M2b generation store');assert.equal(row.count,[10,1000][i]);assert.equal(row.unrelatedBytes,629145600);assert.ok(row.manifestBytes>row.unrelatedBytes);}
 }else assert.fail('Unsupported legacy generation gate');
 return true;
}
export function validateCatalogFixtureCounts(row){
 requiredCounters(row,['count'],'C1 fixture');object(row.tableCounts,'C1 table counts');
 const source=fs.readFileSync(path.join(repository,'tools/replay-catalog.js'),'utf8'),tables=[...new Set([...source.matchAll(/CREATE TABLE (catalog_\w+) |\$\{(?:typed|event)\('(catalog_\w+)'/g)].map(m=>m[1]??m[2]))].sort();
 assert.deepEqual(Object.keys(row.tableCounts).sort(),tables,'Incomplete C1 table counts');requiredCounters(row.tableCounts,tables,'C1 tableCounts');assert.equal(row.tableCounts.catalog_captures,row.count);return true;
}
// Fixed inline recipes: M1 creates ten /large extensions, then two /summary
// imports; C1 creates metadata only. See their scale-worker bodies and ADR 0006.
// Derive paths from retained entries, never from the later filesystem/descriptor.
function inlineInventoryPair(gate,root,obs,phase){
 assert.ok((gate==='m1'&&['generate','operations'].includes(phase))||(gate==='c1'&&phase==='all'),'Wrong inline phase');
 const pair={};let database;
 for(const moment of ['before','after']){
  const files=one(obs.filter(o=>o.label===gate+'-inventory'&&o.value?.root===root&&o.value.moment===moment),gate+' '+moment+' full inventory').value.files;
  validateInventory(root,files);const keys=Object.keys(files),db=one(keys.filter(p=>/^store-v3\/[a-f0-9-]{36}\/index\.sqlite$/.test(p)),'inline database file set');
  if(database)assert.equal(db,database,'Inline store identity changed');database=db;
  const expected=['.storage-v3-fixture','manifest.json',db],directory=path.posix.dirname(db);
  const payload=(index,pointer,role)=>{
   const owner=digest(['record',JSON.stringify(['log','b'.repeat(24),index.toString(16).padStart(64,'0')]),pointer]);
   const p=one(keys.filter(p=>p.startsWith(directory+'/'+role+'/')&&p.split('/').at(-2)===owner),'M1 required '+role+' file set');
   const hash=files[p].hash;assert.equal(p,`${directory}/${role}/${hash.slice(0,2)}/${owner}/${hash}.json`,'M1 payload path/hash binding');expected.push(p);
  };
  if(gate==='m1'&&(phase==='operations'||moment==='after'))for(let i=0;i<10;i++)payload(i,'/large','extensions');
  if(gate==='m1'&&phase==='operations'&&moment==='after')for(const count of [10,1000])payload(count+10000,'/summary','summaries');
  assert.deepEqual(keys.sort(),expected.sort(),'Incomplete inline inventory file set');pair[moment]=files;
 }
 for(const [p,row]of Object.entries(pair.before))if(p!==database)assert.deepEqual(pair.after[p],row,'Inline immutable file changed: '+p);
 return pair;
}
export function validateInlineInventories(gate,root,obs,phase){
 const pair=inlineInventoryPair(gate,root,obs,phase);
 if(phase!=='generate')validateInventory(root,pair.after,{current:true});
 return true;
}
export function validateM1InventoryLinkage(root,generation,operations){
 const generated=inlineInventoryPair('m1',root,generation,'generate'),operated=inlineInventoryPair('m1',root,operations,'operations');
 assert.deepEqual(operated.before,generated.after,'M1 generation/operations inventory linkage');
 return true;
}
export function validateGenerationReceipt(run,g,generation){
 assert.ok(['m2d','m2e'].includes(g.gate)&&['operations','preservation'].includes(g.phase));assert.equal(g.argv.length,6,'Wrong generation receipt arguments');
 const file=g.argv.at(-1);assert.equal(path.basename(file),'generation.json');assert.equal(path.dirname(path.dirname(file)),path.join(run,'tmp'),'Foreign generation receipt');
 assert.deepEqual(readJSON(file),generation,'Referenced generation receipt mismatch');return file;
}
export function validateSupervisorEvidence(run,g,result){
 assert.ok(['m2f','m2g','m2h'].includes(g.gate));assert.equal(path.dirname(g.receipts),path.join(run,'tmp'),'Foreign supervisor receipts');canonicalDirectory(g.receipts);
 const name=g.phase==='generate'?'generation':g.phase,p=readJSON(path.join(g.receipts,name+'.process.json')),deadline=g.phase==='operations'?30000:60000;
 assert.deepEqual(p.args,g.start.args);successExit(p);assert.equal(p.failure,null);assert.equal(p.unreaped,false);assert.equal(p.deadline,deadline);
 assert.ok(Number.isFinite(p.elapsedMs)&&p.elapsedMs>=0&&p.elapsedMs<=deadline,'Invalid supervisor duration');
 assert.ok(p.elapsedMs>=result.elapsedMs,'Supervisor duration shorter than worker');
 assert.ok(Number.isSafeInteger(p.parentPeakRssBytes)&&p.parentPeakRssBytes>=0&&p.parentPeakRssBytes<=256*1048576,'Invalid parent RSS observation');
 for(const stream of ['stdout','stderr']){const file=regularEvidence(path.join(g.receipts,name+'.'+stream+'.log'));assert.ok(fs.statSync(file).size<=1048576);assert.equal(hashFile(file),hashFile(regularEvidence(g.base+'.'+stream)),'Supervisor/capture output mismatch');}
 assert.ok(fs.statSync(g.base+'.stdout').size<=512*1024);assert.deepEqual(readJSON(path.join(g.receipts,name+'.json')),result,'Supervisor result mismatch');validateCpu(result.cpu);return true;
}
export function validatePhaseEvidence(run,g,all){
 successExit(g.end);assert.equal(g.roots.length,2,'Missing phase roots');assert.notEqual(...g.roots);
 const raw=fs.readFileSync(g.base+'.stdout','utf8');assert.ok(raw.length&&Buffer.byteLength(raw)<=1048576,'Missing/oversized worker output');
 const result=JSON.parse(raw);assert.equal(result.phase,g.phase);assert.equal(result.schema,g.schema);
 phaseEnvelope(result,g.phase==='operations'?30000:60000);
 if(g.R!==null)assert.equal(result.R,g.R);if(g.F!==null)assert.equal(result.F,g.F);
 const later=['m2f','m2g','m2h'].includes(g.gate),perStore=later?{m2f:24,m2g:8,m2h:6}[g.gate]:2;
 if(later)validateSupervisorEvidence(run,g,result);
 for(const [i,root]of g.roots.entries()){
  storeRoot(run,root,false,g.schema);
  const get=label=>one(phaseObservations(all,g,label,root),g.key+'/'+g.phase+'/'+label+'/'+root);
  if(g.phase==='operations'){
   assert.equal(result.runs?.length,2*perStore,'Incomplete phase calls');
   const calls=phaseObservations(all,g,'call-observation',root);assert.equal(calls.length,perStore,'Missing/duplicate per-call observations');
   calls.forEach((call,q)=>{
    const receipt=result.runs[i*perStore+q];assert.equal(receipt.N??receipt.count,[10,1000][i],'Wrong call root/count');validateCallCounters(g.gate,call,receipt);
    if(later){assert.equal(receipt.q,q);object(call.result,'call result');assert.deepEqual(receipt.result,call.result);plans(call.plans);
     assert.equal(typeof call.result.changed,'boolean');assert.match(call.result.generation,/^(0|[1-9][0-9]*)$/);assert.ok(BigInt(call.result.generation)<=9223372036854775807n);
     const before=readJSON(path.join(g.receipts,'before-'+i+'.json'));assert.equal(typeof before.db.store_meta[0].generation,'string');
     assert.equal(receipt.normalizedHash,digest({...call.result,generation:String(BigInt(call.result.generation)-BigInt(before.db.store_meta[0].generation))}),'Missing/mismatched normalized result hash');
     assert.ok(Number.isFinite(receipt.elapsedMs)&&receipt.elapsedMs>=0&&receipt.elapsedMs<=result.elapsedMs,'Invalid call duration');
     assert.deepEqual(readJSON(path.join(g.receipts,'plans-'+i+'-'+q+'.json')),call.plans,'Missing/mismatched call plan');
    }else{object(call.report,'call report');assert.equal(receipt.reportMode,['full','compact'][q]);assert.equal(receipt.reportHash,createHash('sha256').update(JSON.stringify(call.report)+'\n').digest('hex'));}
   });
  }else if(later){
   const db=get('phase-logical'),files=get('phase-artifacts');for(const v of [db,files]){assert.equal(v.phase,g.phase);assert.equal(v.schema,g.schema);}
   validateLogicalInventory(db.value,g.schema);validateInventory(root,files.value,{current:g.phase==='preservation',identities:true});
   const receipt=result.stores?.[i];assert.equal(receipt?.N??receipt?.count,[10,1000][i]);assert.equal(digest(db.value),receipt.logicalHash);assert.equal(digest(files.value),receipt.artifactHash??receipt.artifactsHash);
   if(g.phase==='generate'){const before=readJSON(path.join(g.receipts,'before-'+i+'.json'));assert.deepEqual(before.db,db.value);assert.deepEqual(before.files,files.value);assert.equal(db.value.records.length,[10,1000][i]);assert.equal(receipt.unrelatedBytes,629145600);}
  }else{
   const inv=get('phase-inventory');assert.equal(inv.phase,g.phase);assert.equal(inv.schema,g.schema);validateInventory(root,inv.value,{current:g.phase==='preservation'});
   const expected=g.phase==='generate'?result.stores?.[i]?.inventoryHash:(result.hashes??result.inventoryHashes)?.[i];assert.equal(digest(inv.value),expected,'Missing/mismatched full inventory');
   if(g.phase==='generate'){assert.equal(result.stores[i].count,[10,1000][i]);assert.equal(result.stores[i].unrelatedBytes,629145600);}
   if(g.gate==='m2d'&&g.phase==='generate'){const p=get('m2d-query-plan');assert.equal(p.schema,g.schema);assert.equal(p.phase,g.phase);plans(p.plan,{rows:true});}
  }
 }
 return result;
}
// Exact command membership; never satisfy one command with another's receipts.
export function validatePredecessorEvidence(run){
 const captures=validateCapturedOutput(run),all=observations(run),groups=new Map(),seenRoots=new Set();
 for(const g of captures.map(workerGroup).filter(Boolean)){
  if(!groups.has(g.key))groups.set(g.key,[]);groups.get(g.key).push(g);
 }
 const expected={'affected-core':['m2f','m2g'],focused:['m2c','m2d','m2e'],full:['m2c','m2d','m2e','m2f','m2g','m2h']},keys=[];
 for(const [stage,gates]of Object.entries(expected))for(const gate of gates)for(const schema of [1,2])for(const R of ['m2g','m2h'].includes(gate)?[1,128,1000]:[null])for(const F of gate==='m2h'?[3,8,128]:[null])keys.push([stage,gate,schema,R,F].join('/'));
 assert.deepEqual([...groups.keys()].sort(),keys.sort(),'Missing/duplicate required worker groups');
 for(const [key,group]of groups){
  const phases=['generate','operations','preservation'].map(p=>one(group.filter(g=>g.phase===p),key+'/'+p));
  for(const root of phases[0].roots){assert.ok(!seenRoots.has(root),'Reused resource store');seenRoots.add(root);}
  let generation;for(const g of phases){assert.deepEqual(g.roots,phases[0].roots,'Phase roots changed');assert.equal(g.receipts,phases[0].receipts,'Phase receipt directory changed');const result=validatePhaseEvidence(run,g,all);if(g.phase==='generate')generation=result;else if(['m2d','m2e'].includes(g.gate))assert.equal(validateGenerationReceipt(run,g,generation),phases[1].argv.at(-1),'Changed generation receipt path');}
 }
 validateLegacyEvidence(run,captures,all);
 return true;
}
function validateLegacyEvidence(run,captures,all){
 const definitions={m1:['replay-store-payloads.test.js','scale-worker'],c1:['replay-catalog.test.js','catalog-scale-worker'],m2a:['replay-other.test.js','m2a-scale'],m2b:['replay-legacy-reader.test.js','m2b-scale']};
 const usedRoots=new Map(),bindings=new Map();
 for(const [stage,gates]of Object.entries({'affected-core':['m1','c1'],focused:['m2a','m2b'],full:['m1','c1','m2a','m2b']}))for(const gate of gates){
  const [file,tag]=definitions[gate],records=captures.filter(r=>r.start.stage===stage&&r.start.args.some((a,i)=>path.basename(a)===file&&r.start.args[i+1]===tag));
  assert.equal(records.length,{m1:2,c1:1,m2a:4,m2b:4}[gate],'Missing '+stage+'/'+gate+' phases');const phaseKeys=new Set(),inlinePhases=new Map();
  for(const r of records){
   successExit(r.end);const a=r.start.args,i=a.indexOf(tag),phase=gate==='c1'?'all':a[i+(gate==='m2b'?2:2)],schema=gate==='m2a'?Number(a[i+3]):null,legacy=gate==='m2b'?JSON.parse(a[i+1]):null;
   const roots=gate==='c1'?a.slice(i+1):legacy?legacy.roots:[a[i+1]],key=[phase,schema,legacy?.pretty].join('/');assert.ok(!phaseKeys.has(key),'Duplicate legacy phase');phaseKeys.add(key);
   assert.equal(a[i-1],path.join(repository,'tests/unit',file),'Wrong legacy worker source');
   const group=[stage,gate,schema,legacy?.pretty].join('/');assert.equal(roots.length,gate==='c1'||gate==='m2b'?2:1);
   if(bindings.has(group))assert.deepEqual(bindings.get(group),roots,'Legacy phase roots changed');else{bindings.set(group,roots);for(const root of roots){assert.ok(!usedRoots.has(root),'Reused legacy store');usedRoots.set(root,group);}}
   assert.ok(gate==='c1'||['generate','operations'].includes(phase));if(gate==='m2a')assert.ok([1,2].includes(schema));if(legacy)assert.equal(typeof legacy.pretty,'boolean');
   const result=JSON.parse(fs.readFileSync(r.base+'.stdout','utf8'));phaseEnvelope(result,phase==='generate'?60000:gate==='m2b'?120000:30000);if(gate!=='c1')assert.equal(result.phase,phase);
   if(gate==='m2a')assert.equal(result.schema,schema);if(gate==='m2b')assert.equal(result.pretty,legacy.pretty);
   if(phase==='generate')validateLegacyGeneration(gate,result,{schema,pretty:legacy?.pretty});
   if(gate==='c1'){assert.equal(result.fixtureCounts?.length,2,'Missing C1 fixture counts');for(const [i,row]of result.fixtureCounts.entries()){validateCatalogFixtureCounts(row);assert.equal(row.count,[10,1000][i]);}}
   for(const [index,root]of roots.entries()){
    storeRoot(run,root,gate==='m2b',gate==='m2a'?schema:gate==='m1'?1:gate==='c1'?2:undefined);const obs=all.filter(o=>o.stage===stage&&o.value?.root===root&&JSON.stringify(o.argv?.slice(1))===JSON.stringify(a.slice(i-1)));
    if(gate==='m1'||gate==='c1'){validateInlineInventories(gate,root,obs,phase);if(gate==='m1')inlinePhases.set(phase,{root,obs});}
    if(phase==='generate')continue;
    const calls=obs.filter(o=>o.label===gate+'-call').map(o=>o.value),expected=gate==='m1'?8:gate==='c1'?5:gate==='m2a'?2:1;assert.equal(calls.length,expected,'Missing '+gate+' call observations');
    calls.forEach((call,q)=>{const row=(result.runs??result.measurements??result.results)[gate==='c1'?index*5+q:gate==='m2b'?index:q];validateCallCounters(gate,call,row);
     if(gate!=='m2b'){assert.equal(call.count,row.count);assert.equal(call.count,gate==='c1'?[10,1000][index]:gate==='m1'?[10,1000][Math.floor(q/4)]:[10,1000][q]);}
     if(gate==='m1')assert.equal(call.operation,['list','lookup','review','import'][q%4]);if(gate==='c1')assert.equal(call.op,['list','lookup','support','history','review'][q]);
     for(const field of ['op','operation'])if(Object.hasOwn(call,field))assert.equal(call[field],row[field]);
    });
    if(gate==='c1'){const rows=obs.filter(o=>o.label==='c1-query-plan');assert.equal(rows.length,5);for(const p of rows)plans(p.value.plan,{rows:true});
     const value=one(obs.filter(o=>o.label==='c1-fixture-counts'),'C1 observed counts').value;validateCatalogFixtureCounts(value);assert.deepEqual({count:value.count,tableCounts:value.tableCounts},result.fixtureCounts[index]);
     const count=one(obs.filter(o=>o.label==='c1-anchor-count'),'C1 observed anchor count').value;assert.equal(count.count,[10,1000][index]);assert.equal(count.actual,count.count);
    }
    if(gate==='m1')for(const count of [10,1000]){const value=one(obs.filter(o=>o.label==='m1-record-count'&&o.value.count===count),'M1 observed record count').value;assert.equal(value.actual,count);}
    if(gate==='m2a'){const before=obs.filter(o=>o.label==='m2a-before');assert.equal(before.length,2);for(const o of before){assert.match(o.value.beforeDb,/^[a-f0-9]{64}$/);object(o.value.beforeFiles,'M2a before inventory');for(const [file,identity]of Object.entries(o.value.beforeFiles)){assert.ok(file.startsWith(root+path.sep),'Foreign M2a artifact');assert.ok(Array.isArray(identity)&&identity.length===4&&identity.every(Number.isFinite),'Missing M2a identity');}}}
    if(gate==='m2b'){assert.match(calls[0].before,/^[a-f0-9]{64}$/);object(calls[0].stamp,'M2b manifest metadata');assert.ok(calls[0].markerBefore?.base64,'Missing M2b marker');assert.equal(hashFile(path.join(root,'replay_logs/manifest.json')),calls[0].before);}
   }
  }
  if(gate==='m1'){const generated=inlinePhases.get('generate'),operated=inlinePhases.get('operations');assert.ok(generated&&operated,'Missing M1 inventory phases');assert.equal(generated.root,operated.root);validateM1InventoryLinkage(generated.root,generated.obs,operated.obs);}
 }
}
export function validateTap(file){
 const text=fs.readFileSync(file,'utf8').replaceAll('\r\n','\n'),spec=text.includes('\nℹ tests ');
 const normalized=text.replace(/^ℹ /gm,'# '),summary=[...normalized.matchAll(/^# tests (\d+)\n# suites (\d+)\n# pass (\d+)\n# fail 0\n# cancelled 0\n# skipped 0\n# todo 0\n# duration_ms (\d+(?:\.\d+)?)\n?$/gm)];
 assert.equal(summary.length,1,'Incomplete test summary');const s=summary[0],count=Number(s[1]);
 assert.ok(count>0&&count===Number(s[3]),'Incomplete test totals');
 // Current prescribed files register flat tests (no suites). Reject unknown
 // reporter topology rather than guessing which container results count.
 assert.equal(Number(s[2]),0,'Unsupported suite topology');assert.equal(normalized.slice(s.index+s[0].length).trim(),'','Trailing test output');
 const body=normalized.slice(0,s.index);assert.ok(!/Bail out!|^\s*not ok\b|^\s*[✖✗×]|#\s*(?:SKIP|TODO)\b/im.test(body),'Failed or bailed test output');
 if(spec){
  assert.ok(!/^\s*(?:ok \d|1\.\.)/m.test(body),'Mixed reporters');
  const results=[...body.matchAll(/^✔ .+ \(\d+(?:\.\d+)?ms\)$/gm)];assert.equal(results.length,count,'Executed result count mismatch');
 }else{
  assert.equal((body.match(/^TAP version 13$/gm)??[]).length,1,'Missing TAP header');
  const results=[...body.matchAll(/^ok (\d+) - .+$/gm)],plans=[...body.matchAll(/^1\.\.(\d+)$/gm)];
  assert.equal(results.length,count,'Executed result count mismatch');assert.equal(plans.length,1,'Missing/duplicate TAP plan');assert.equal(Number(plans[0][1]),count,'TAP plan mismatch');
  results.forEach((r,i)=>assert.equal(Number(r[1]),i+1,'TAP result sequence'));
  assert.ok(!/^\s+(?:ok |not ok |1\.\.)/m.test(body),'Unsupported nested TAP topology');
 }
 return true;
}
export function validateResourceEvidence(run){
 const all=observations(run),groups=validateCapturedOutput(run).map(workerGroup).filter(g=>g?.gate==='m2h');
 assert.equal(groups.length,54,'Exactly one complete M2h workload');const seen=new Set(),directories=new Set(),bindings=new Map(),stores=new Set();let calls=0,commits=0,unlinks=0;
 for(const g of groups){
  assert.equal(g.start.stage,'full');const key=g.key+'/'+g.phase;assert.ok(!seen.has(key),'Duplicate M2h group/phase');seen.add(key);
  const binding={roots:g.roots,receipts:g.receipts};if(bindings.has(g.key))assert.deepEqual(binding,bindings.get(g.key),'Changed group identity');else bindings.set(g.key,binding);
  if(g.phase==='generate')for(const root of g.roots){assert.ok(!stores.has(root),'Reused M2h store');stores.add(root);}
  assert.equal(path.dirname(g.receipts),path.join(run,'tmp'));canonicalDirectory(g.receipts);directories.add(g.receipts);
  const r=validatePhaseEvidence(run,g,all);
  if(g.phase==='operations'){calls+=r.runs.length;for(const call of r.runs){assert.equal(call.commits,call.result.committedTransactions);assert.equal(call.unlinks,call.result.filesUnlinked);commits+=call.commits;unlinks+=call.unlinks;}}
 }
 assert.equal(directories.size,18);
 for(const schema of [1,2])for(const R of [1,128,1000])for(const F of [3,8,128])for(const phase of ['generate','operations','preservation'])assert.ok(seen.has(['full','m2h',schema,R,F,phase].join('/')),'Missing M2h group');
 assert.deepEqual({calls,commits,unlinks},{calls:216,commits:3480,unlinks:3336});return true;
}

// Run in separate child processes so BASE and candidate imports cannot mix.
export async function hashRegressionSubject(source,schema,primaryKind){
 const {makeFixture}=await import(pathToFileURL(path.join(source,'tests/fixtures/replay-combined-analysis-m2e-store.js'))),f=await makeFixture(schema),r=f.data.manifest.scoreRecords[0],key={collection:'score',replayId:r.replayId,fingerprint:r.fingerprint};
 const primary=primaryKind==='null'?null:Error('primary'),secondary=Error('secondary-close'),native={open:fs.openSync,read:fs.readSync,close:fs.closeSync};let fd,caught,reads=0,closes=0;
 await f.s.withWriter(w=>w.transaction(tx=>tx.appendIntent({id:'regression',recordKey:key,files:[{ordinal:0,path:r.outputPath,hash:r.outputFingerprint,bytes:f.data.files[r.outputPath].length}]})));
 fs.openSync=(p,...args)=>{const n=native.open(p,...args);if(p===path.join(f.root,r.outputPath))fd=n;return n;};
 fs.readSync=(n,...args)=>{if(n===fd){reads++;throw primary;}return native.read(n,...args);};
 fs.closeSync=n=>{const value=native.close(n);if(n===fd){fd=undefined;closes++;throw secondary;}return value;};
 try{await f.s.withWriter(w=>w.publishOutput({recordKey:key,path:r.outputPath,source:[],expectedHash:r.outputFingerprint,expectedBytes:f.data.files[r.outputPath].length}));}catch(e){caught=e;}finally{Object.assign(fs,{openSync:native.open,readSync:native.read,closeSync:native.close});f.h.close();}
 // A non-Error read failure retains its identity as the aggregate cause.
 // Require both injected values in order so a masked primary cannot pass.
 const preserved=caught===primary||(primary===null&&caught instanceof AggregateError&&caught.cause===primary&&
  caught.errors.length===2&&caught.errors[0]===primary&&caught.errors[1]===secondary);
 return{schema,primaryKind,root:f.root,reads,closes,outcome:preserved?'primary-preserved':caught===secondary?'primary-masked':'unexpected'};
}
export function assertRegression(result,subject){assert.equal(result.reads,1);assert.equal(result.closes,1);assert.equal(result.outcome,subject==='base'?'primary-masked':'primary-preserved');return true;}
export async function runRegressions(run,source,base,prefix='regression',signal){
 const results=[];for(const schema of [1,2])for(const primary of ['null','Error'])for(const subject of ['base','candidate']){
  const label=`${prefix}-${subject}-${schema}-${primary}`,r=await runCommand(run,label,process.execPath,[fileURLToPath(import.meta.url),'--hash-subject',subject==='base'?base:source,String(schema),primary],{signal});assertComplete([r],[label]);
  const result=JSON.parse(fs.readFileSync(path.join(run,'logs',label+'.stdout')));assertRegression(result,subject);writeJSON(path.join(run,'receipts',label+'.assertion.json'),{subject,result,expectedNegative:subject==='base',acceptedControl:true});results.push(r);
 }return results;
}
export function recordOutcome(run,outcome,write=writeJSON){
 const result={...outcome,qualified:false},guard=storageGuards.get(run);if(guard?.state().failure){result.failure??=guard.state().failure;result.status='failed-incomplete';}
 try{write(path.join(run,'receipts','outcome.json'),result);return result;}catch(e){
  guard?.fail('outcome receipt: '+e.message);result.status='failed-incomplete';result.failure??='outcome receipt: '+e.message;result.recordingFailures=[e.message];
  try{write(path.join(run,'receipts','emergency-outcome.json'),result);}catch(error){result.recordingFailures.push(error.message);}
  return result; // Unresolved start/ownership files survive. Never manufacture closure.
 }
}
export async function execute(config){
 // This gate is deliberately unusable without concrete, reviewed readiness data.
 assert.equal(config.independentlyReviewed,true,'Readiness independent review required');assert.equal(config.allowancesValidated,true,'Capacity allowances remain provisional');
 assert.equal(producerBlockers.length,0,'Required producer corrections pending: '+producerBlockers.join('; '));
 const reservations=capacityReservations(config); // Reject malformed overrides before source/disk access.
 const identity=sourceIdentity();assert.equal(config.candidateDigest,identity.digest,'Settled candidate differs');
 const storage=reviewedStorage(config,identity),{policy}=storage;
 const runtime={node:process.version,sqlite:process.versions.sqlite??null,platform:process.platform,arch:process.arch};assert.deepEqual(config.runtime,runtime,'Runtime departure requires review');
 assert.equal(execFileSync('node',['--version'],{encoding:'utf8'}).trim(),process.version,'PATH node differs from runner');
 assert.equal(config.examplesReview?.candidateDigest,identity.digest,'Source-bound documentation/example review required');assert.equal(config.examplesReview?.passed,true);
 const backup=config.backupParent;if(!backup)throw Error('No independent backup destination established');
 const disks=independentBackup(durableParent,backup),local=diskInfo(durableParent);assert.equal(local.FilesystemType,'apfs');assert.equal(local.Writable,true);
 const proof=JSON.parse(fs.readFileSync(config.backupProof));assert.equal(proof.verified,true);assert.equal(proof.backupParent,backup);assert.equal(proof.backupDevice,disks.backup.DeviceIdentifier);assert.ok(proof.restoration?.verified);assert.equal(path.dirname(proof.backupDestination),backup);assert.equal(path.dirname(proof.restoration.target),durableParent);validateRun(proof.source);verifyManifest(path.join(proof.backupDestination,'tree'),proof.manifest);verifyManifest(proof.restoration.target,proof.manifest);
 measureM2hCapacity(backup,reservations,storage);
 const run=createRun('qualification'),controller=new AbortController(),cancel=()=>controller.abort();process.once('SIGINT',cancel);process.once('SIGTERM',cancel);
 const results=[];let failure=null,guard,destination;
 try{
  const admission=measureM2hCapacity(backup,reservations,storage);
  guard=await createStorageGuard(run,policy);
  const before=protectedState(),source=copySources(run,identity),base=exportBase(run);destination=createBackup(run,backup);
  writeJSON(path.join(run,'receipts','started.json'),{status:'started',identity:identity.digest,before,capacity,admission,config,disks,runtime,versions:process.versions,cpus:os.availableParallelism(),executables:['node','npm'].map(name=>{const executable=fs.realpathSync(execFileSync('which',[name],{encoding:'utf8'}).trim());return{name,path:executable,sha256:hashFile(executable)};}),environment:Object.fromEntries(['LANG','LC_ALL','LC_CTYPE','TZ','NODE_OPTIONS'].map(k=>[k,process.env[k]??null])),historicalRetentionLoss:true,consolidatedM2hEntrypoint:true,retentionOverheadCharged:true});appendBackup(run,destination,'started');
  results.push(...await runRegressions(run,source,base,'regression',controller.signal));
  for(const [label,command,...args]of stages){const available=checkCapacity(durableParent,20+capacity.attemptGiB);assert.deepEqual(sourceIdentity(),identity);const r=await runCommand(run,label,command,args,{cwd:repository,signal:controller.signal});results.push(r);assertComplete([r],[label]);if(label!=='check')validateTap(path.join(run,'logs',label+'.stdout'));validateCapturedOutput(run);assertQuiescent(run);writeJSON(path.join(run,'receipts',label+'.capacity.json'),{preflight:available,usage:allocatedUsage(run),backup:checkCapacity(backup,20)});appendBackup(run,destination,label);}
  const cli=await runCommand(run,'v2-cli',process.execPath,[path.join(source,'tests/fixtures/replay-score-retirement-v2-cli.js'),run],{cwd:source,signal:controller.signal});results.push(cli);assertComplete([cli],['v2-cli']);validateCapturedOutput(run);validatePredecessorEvidence(run);validateResourceEvidence(run);assert.deepEqual(sourceIdentity(),identity);assert.deepEqual(protectedState(),before);
  writeJSON(path.join(run,'receipts','static-checks.json'),validateStatic(identity));
 }catch(e){failure=e.message;guard?.fail(e.message);}
 finally{
  if(guard)try{await guard.close();if(guard.state().failure)failure??=guard.state().failure;}catch(e){failure??=e.message;}
  process.removeListener('SIGINT',cancel);process.removeListener('SIGTERM',cancel);
 }
 const outcome=recordOutcome(run,{status:failure?(controller.signal.aborted?'interrupted':'failed'):'execution-passed-awaiting-backup-review',failure,results,notRun:stages.map(s=>s[0]).filter(label=>!results.some(r=>r.label===label)),qualified:false});
 if(outcome.failure||!guard)return{run,...outcome,backup:'blocked-incomplete'};
 if(results.some(r=>r.unreaped))return{run,...outcome,backup:'blocked-unreaped'};
 try{assertQuiescent(run);}catch(e){return{run,...outcome,failure:e.message,backup:'blocked-live-process'};}
 try{appendBackup(run,destination,'final');const restore=restoreBackup(destination,'final',path.join(durableParent,path.basename(run)+'-restore'));writeJSON(path.join(destination,'restoration.json'),restore);writeJSON(path.join(run,'receipts','backup-restoration.json'),{destination,...restore});appendBackup(run,destination,'verification');return{run,...outcome};}
 catch(e){const failed={qualified:false,destination,failure:e.message,status:'backup-or-restoration-failed'};try{writeJSON(path.join(run,'receipts','backup-failure.json'),failed);}catch(error){failed.recordingFailure=error.message;}return{run,...outcome,...failed};}
}
if(isMainThread&&process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 try{if(process.argv[2]==='--hash-subject')console.log(JSON.stringify(await hashRegressionSubject(process.argv[3],Number(process.argv[4]),process.argv[5])));
  else if(process.argv[2]==='--execute'){const result=await execute(JSON.parse(fs.readFileSync(process.argv[3])));console.log(JSON.stringify(result));if(result.failure)process.exitCode=1;}
  else if(process.argv.length===2||process.argv[2]==='--plan')console.log(JSON.stringify({execute:false,qualified:false,stages,capacity,blockers:[...producerBlockers,'independent review','validated allowances and refreshed capacity','independent destination and small backup/restore proof']}));
  else throw Error('Usage: qualify-m2h.js [--plan | --execute reviewed-config.json]');
 }catch(e){console.error(e.stack);process.exitCode=1;}
}
