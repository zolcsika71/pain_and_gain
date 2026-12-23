#!/usr/bin/env node
// Local command batching only. No native controller, matches or activation.
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {spawn,ChildProcess} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {verifyBuildId} from './build-id.js';
import {freeFloorBytes,qualificationCapacity} from './qualification-storage.js';

const repository=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const kind='pain-gain-cohort-local-qualification';
const tests=['tests/unit/opening-melee-cohort.test.js','tests/unit/opening-melee-cohort-flow.test.js'];
const hash=value=>createHash('sha256').update(value).digest('hex');
const inside=(root,file)=>file===root||file.startsWith(root+path.sep);
const MiB=1024**2;
const peakBytes=128*MiB,closeoutBytes=32*MiB,stageLogBytes=4*MiB;
const retainedBytes=512*MiB,retainedRuns=8;
const storageMarker='cohort-scratch.json';

function syncPath(file){
    const fd=fs.openSync(file,fs.constants.O_RDONLY|fs.constants.O_NOFOLLOW);
    try{fs.fsyncSync(fd);}finally{fs.closeSync(fd);}
}

function durableRecord(file,value){
    fs.writeFileSync(file,JSON.stringify(value,null,2)+'\n',{flag:'wx',mode:0o600});
    syncPath(file);
    syncPath(path.dirname(file));
}

function saveReceipt(output,receipt){
    const temp=path.join(output,'.receipt-next.json');
    durableRecord(temp,receipt);
    fs.renameSync(temp,path.join(output,'receipt.json'));
    syncPath(output);
}

function withStorageLock(parent,work){
    // An interrupted or unconfirmed owner deliberately blocks new admission.
    const lock=path.join(parent,'.cohort-storage.lock');
    try{fs.mkdirSync(lock,{mode:0o700});}
    catch(error){
        if(error.code==='EEXIST')throw Error('Cohort storage lock already exists; verify its owner before retrying');
        throw error;
    }
    const previous=fs.lstatSync(lock),owner=path.join(lock,'owner.json');
    durableRecord(owner,{pid:process.pid,startedAt:new Date().toISOString()});
    const ownerIdentity=fs.lstatSync(owner);let retained=false;
    const release=()=>{
        if(retained)return;
        const current=fs.lstatSync(lock),record=fs.lstatSync(owner);
        if(!current.isDirectory()||current.dev!==previous.dev||current.ino!==previous.ino||
            !record.isFile()||record.dev!==ownerIdentity.dev||record.ino!==ownerIdentity.ino)
            throw Error('Cohort storage lock identity changed');
        fs.unlinkSync(owner);fs.rmdirSync(lock);syncPath(parent);
    };
    let result;
    try{result=work(()=>{retained=true;});}catch(error){release();throw error;}
    if(result&&typeof result.then==='function')return result.finally(release);
    release();return result;
}

function ownedScratch(output){
    const marker=path.join(output,storageMarker),scratch=path.join(output,'scratch');
    if(regular(marker).realpath!==marker)throw Error('Aliased scratch marker');
    const record=JSON.parse(fs.readFileSync(marker,'utf8'));
    if(record.kind!==kind||record.output!==output)throw Error('Invalid scratch marker');
    const st=fs.lstatSync(scratch,{throwIfNoEntry:false});
    if(!st)return null;
    if(!st.isDirectory()||st.uid!==process.getuid()||st.dev!==record.device||st.ino!==record.inode)
        throw Error('Scratch identity changed');
    return {scratch,device:st.dev};
}

function scratchBytes({scratch,device}){
    function visit(p){
        const st=fs.lstatSync(p);
        if(st.dev!==device||st.uid!==process.getuid()||
            (!st.isDirectory()&&(!st.isFile()||st.nlink!==1))||
            /(^|[./-])locks?$|^replay_logs$/i.test(path.basename(p)))
            throw Error('Scratch contains a link, lock or foreign entry');
        let bytes=st.blocks*512;
        if(st.isDirectory())for(const name of fs.readdirSync(p))bytes+=visit(path.join(p,name));
        return bytes;
    }
    return visit(scratch);
}

function admitScratch(output,allocations){
    const parent=path.dirname(output);
    qualificationCapacity(output,allocations);
    let bytes=0,runs=0;
    for(const entry of fs.readdirSync(parent,{withFileTypes:true})){
        if(!entry.isDirectory())continue;
        const prior=path.join(parent,entry.name);
        if(!fs.lstatSync(path.join(prior,storageMarker),{throwIfNoEntry:false}))continue;
        const owned=ownedScratch(prior);
        if(owned){runs++;bytes+=scratchBytes(owned);}
    }
    if(runs>=retainedRuns||bytes+peakBytes>retainedBytes)
        throw Error('Cohort scratch retention cap reached; review retained runs before retrying');
    const admission=qualificationCapacity(output,allocations);
    const scratch=path.join(output,'scratch');
    fs.mkdirSync(scratch,{mode:0o700});
    const st=fs.lstatSync(scratch);
    durableRecord(path.join(output,storageMarker),{kind,output,device:st.dev,inode:st.ino});
    return {scratch,device:st.dev,admission};
}

export function recordScratchReview(output,approval){
    if(!path.isAbsolute(output)||fs.realpathSync(output)!==output||inside(repository,output))
        throw Error('Use a canonical qualification output outside the repository');
    return withStorageLock(path.dirname(output),()=>{
        const file=path.join(output,'receipt.json');
        const stamp=regular(file),receipt=JSON.parse(fs.readFileSync(file,'utf8'));
        if(stamp.realpath!==file||receipt.kind!==kind||receipt.status!=='passed'||
            approval?.approved!==true||approval.receiptSha256!==stamp.sha256||
            typeof approval.reviewer!=='string'||!approval.reviewer.trim()||
            typeof approval.summary!=='string'||!approval.summary.trim()||
            receipt.steps?.map(step=>step.name).join(',')!=='cohort,check'||
            !receipt.steps.every(step=>step.exitCode===0&&step.outputComplete===true))
            throw Error('An approved review bound to a passing receipt is required');
        const review=path.join(output,'scratch-review.json');
        for(const step of receipt.steps)for(const channel of ['stdout','stderr']){
            const log=path.join(output,`${step.name}.${channel}.log`);
            const logged=regular(log);
            if(logged.realpath!==log||logged.sha256!==step.logs[channel].sha256)
                throw Error('Qualification log changed before disposition');
            syncPath(log);
        }
        syncPath(file);
        syncPath(path.join(output,'CHECKPOINT.md'));
        const record={kind,receiptSha256:stamp.sha256,reviewer:approval.reviewer,summary:approval.summary};
        if(fs.lstatSync(review,{throwIfNoEntry:false})){
            if(regular(review).realpath!==review||JSON.stringify(JSON.parse(fs.readFileSync(review,'utf8')))!==JSON.stringify(record))
                throw Error('A different scratch review already exists');
        }else{
            durableRecord(review,record);
        }
        if(fs.realpathSync(output)!==output)throw Error('Qualification output path changed');
        const scratch=ownedScratch(output);
        if(!scratch)return {status:'already-disposed'};
        const allocatedBytes=scratchBytes(scratch);
        fs.rmSync(scratch.scratch,{recursive:true});
        syncPath(output);
        durableRecord(path.join(output,'scratch-disposition.json'),
            {status:'disposed',allocatedBytes,receiptSha256:stamp.sha256});
        return {status:'disposed',allocatedBytes};
    });
}

function regular(file){
    const st=fs.lstatSync(file);
    if(!st.isFile()||st.isSymbolicLink())throw Error(`Regular file required: ${file}`);
    return {path:file,realpath:fs.realpathSync(file),mode:st.mode&0o777,sha256:hash(fs.readFileSync(file))};
}

function environment(env){
    // Fixed local tools need no account credentials, source overrides or preload.
    const result={};
    for(const key of ['PATH','HOME','USER','LOGNAME','TMPDIR','LANG','LC_ALL','LC_CTYPE','TZ','NODE_ENV','SystemRoot'])
        if(env[key]!==undefined)result[key]=env[key];
    result.PATH=path.dirname(process.execPath)+path.delimiter+(result.PATH??'');
    return {...result,FORCE_COLOR:'0',npm_config_offline:'true',npm_config_update_notifier:'false'};
}

function identity(root,env){
    const buildId=verifyBuildId(root),files=[path.join(root,'package.json')];
    const check=JSON.parse(fs.readFileSync(files[0],'utf8')).scripts?.check?.split(/\s*&&\s*/);
    if(!check||check[0]!=='node tools/build-id.js check'||check.slice(1).some(command=>
        !/^node --check (?:src|tools)\/[\w./-]+\.(?:js|mjs|cjs)$/.test(command)||command.includes('..')))
        throw Error('Package check must remain the reviewed build/syntax-only command');
    // Source bytes only: never open replay/JSON payloads. Include additions and
    // tooling/test changes conservatively rather than infer their dependencies.
    function visit(directory){
        for(const item of fs.readdirSync(directory,{withFileTypes:true})){
            const file=path.join(directory,item.name);
            if(item.isSymbolicLink())throw Error(`Source symlink unsupported: ${file}`);
            if(item.isDirectory())visit(file);
            else if(item.isFile()&&/\.(?:js|mjs|cjs)$/.test(item.name))files.push(file);
        }
    }
    for(const name of ['src','tools','tests'])visit(path.join(root,name));
    const value={root,buildId,node:regular(fs.realpathSync(process.execPath)),nodeVersion:process.version,
        checks:check.map(command=>command.slice('node '.length).split(' ')),environmentDigest:hash(JSON.stringify(env)),
        sources:files.sort().map(regular)};
    return {...value,digest:hash(JSON.stringify(value))};
}

export function tapCounts(output){
    const result={};
    for(const key of ['tests','pass','fail','cancelled','skipped','todo']){
        const rows=[...output.matchAll(new RegExp(`^# ${key} (\\d+)\\s*$`,'gm'))];
        if(rows.length!==1)throw Error(`Missing or ambiguous TAP summary: ${key}`);
        result[key]=Number(rows[0][1]);
    }
    if(!result.tests||result.pass!==result.tests||result.fail||result.cancelled||result.skipped||result.todo)
        throw Error('Cohort qualification requires positive coverage and no failures or skips');
    return result;
}

function priorSteps(file,current,commands){
    if(regular(file).realpath!==file)throw Error('Reuse receipt must be canonical');
    const prior=JSON.parse(fs.readFileSync(file,'utf8'));
    if(prior.kind!==kind||prior.version!==1||prior.status!=='passed')throw Error('Reuse requires a passing local receipt');
    const {digest,...fields}=prior.identity??{};
    if(digest!==hash(JSON.stringify(fields)))throw Error('Reuse identity integrity mismatch');
    if(prior.identity?.digest!==current.digest)return null;
    if(prior.steps?.length!==commands.length)throw Error('Incomplete reuse coverage');
    return prior.steps.map((step,i)=>{
        if(step.name!==commands[i].name||step.exitCode!==0||step.signal||step.error||step.outputComplete!==true||
            !Number.isFinite(step.elapsedMs)||step.elapsedMs<0||
            step.originalElapsedMs!==undefined&&(!Number.isFinite(step.originalElapsedMs)||step.originalElapsedMs<0)||
            JSON.stringify(step.command)!==JSON.stringify(commands[i].command))throw Error('Invalid reuse command/result');
        const logs={};
        for(const channel of ['stdout','stderr']){
            const name=`${step.name}.${channel}.log`;
            if(step.logs?.[channel]?.file!==name)throw Error('Invalid reuse log path');
            const log=path.join(path.dirname(file),name);regular(log);
            logs[channel]=fs.readFileSync(log);
            if(hash(logs[channel])!==step.logs[channel].sha256)throw Error('Reuse log integrity mismatch');
        }
        if(step.name==='cohort'){
            const counts=tapCounts(logs.stdout.toString());
            if(JSON.stringify(counts)!==JSON.stringify(step.counts))throw Error('Reuse coverage mismatch');
        }
        return {step,logs};
    });
}

function spawnCommand(file,args,{timeout,maxBuffer,encoding,...options}){
    // The controller owns deadlines and the whole group; native spawn timeout
    // would signal only the direct child and cannot establish quiescence.
    return spawn(file,args,options);
}

function runCommand(item,root,env,execute,timeout,maxBuffer,signal){
    return new Promise(resolve=>{
        let child,pid,status=null,exitSignal=null,error=null,closed=false,exitSeen=false,settled=false,stopping=false;
        let timer,killTimer,reapTimer,poll,drainTimer,terminationReason=null,groupExitObserved=false,lastProbeError=null;
        const parts={stdout:[],stderr:[]};let bytes=0;
        const note=message=>{error??=Error(message);};
        const groupStatus=()=>{
            if(groupExitObserved||!Number.isSafeInteger(pid)||pid<=0)return 'gone';
            try{process.kill(-pid,0);return 'alive';}catch(cause){
                if(cause.code==='ESRCH'){groupExitObserved=true;return 'gone';}
                // A dying group may transiently report EPERM. Unknown neither
                // fails an otherwise clean command nor authorizes a signal.
                lastProbeError=cause.code??'unknown';return 'unknown';
            }
        };
        const signalGroup=name=>{
            if(groupStatus()!=='alive')return;
            try{process.kill(-pid,name);}catch(cause){if(cause.code==='ESRCH')groupExitObserved=true;else note('Process group signal failed: '+cause.code);}
        };
        const finish=confirmed=>{
            if(settled)return;settled=true;
            for(const handle of [timer,killTimer,reapTimer,drainTimer])clearTimeout(handle);
            clearInterval(poll);signal?.removeEventListener('abort',cancel);
            if(!confirmed){
                note('Process group exit unconfirmed; storage lock retained');
                if(child instanceof ChildProcess){child.stdout?.destroy();child.stderr?.destroy();child.unref();}
            }
            resolve({status,signal:exitSignal,error,stdout:Buffer.concat(parts.stdout),stderr:Buffer.concat(parts.stderr),
                quiescent:confirmed,process:pid?{pid,processGroup:pid,exitSeen,closed,groupExitConfirmed:groupExitObserved,exitConfirmed:confirmed,terminationReason,lastProbeError}:null});
        };
        const confirm=()=>{
            // Disappearance is terminal even while a pipe is still open. Never
            // act on this numeric group again after observing ESRCH.
            const state=groupStatus();
            if(closed&&state==='gone'){finish(true);return true;}
            if(exitSeen&&state==='alive'&&!stopping&&!drainTimer){
                // Let naturally exiting Node workers drain before classifying
                // a zero-exit leader's remaining group as abandoned descendants.
                drainTimer=setTimeout(()=>{
                    drainTimer=null;
                    if(groupStatus()==='alive')stop('Command exited with unfinished descendants');
                },100);
            }
            return false;
        };
        const stop=reason=>{
            if(settled)return;note(reason);if(stopping)return;stopping=true;terminationReason=reason;
            clearTimeout(drainTimer);
            signalGroup('SIGTERM');
            killTimer=setTimeout(()=>{
                signalGroup('SIGKILL');
                reapTimer=setTimeout(()=>{if(!confirm())finish(false);},3000);
            },2000);
        };
        const cancel=()=>stop('Command interrupted');
        const capture=(channel,chunk)=>{
            const buffer=Buffer.from(chunk),kept=buffer.subarray(0,Math.max(0,maxBuffer-bytes));
            if(kept.length){parts[channel].push(kept);bytes+=kept.length;}
            if(kept.length!==buffer.length)stop('Stage output buffer exceeded');
        };
        try{child=execute(item.file,item.args,{cwd:root,env,encoding:'utf8',timeout,maxBuffer,
            detached:true,stdio:['ignore','pipe','pipe']});}
        catch(cause){error=cause;closed=true;finish(true);return;}
        if(!(child instanceof ChildProcess)){
            if(child.pid!==undefined){
                note('Unowned PID returned by synchronous executor; storage lock retained');
                closed=true;finish(false);return;
            }
            // Preserve result-only test doubles, without trusting a supplied PID.
            // Only native detached children returned by the spawn seam are owned.
            status=child.status;exitSignal=child.signal??null;error=child.error??null;closed=true;exitSeen=true;
            capture('stdout',child.stdout??'');capture('stderr',child.stderr??'');
            if(confirm())return;
        }else{
            pid=child.pid;
            child.stdout?.on('data',chunk=>capture('stdout',chunk));
            child.stderr?.on('data',chunk=>capture('stderr',chunk));
            for(const stream of [child.stdout,child.stderr])stream?.on('error',cause=>stop('Command output failed: '+cause.code));
            child.once('error',cause=>{error??=cause;});
            child.once('exit',(code,why)=>{
                status=code;exitSignal=why;exitSeen=true;
                confirm();
            });
            child.once('close',()=>{closed=true;confirm();});
        }
        timer=setTimeout(()=>stop('Stage timed out'),timeout);
        poll=setInterval(confirm,20);
        signal?.addEventListener('abort',cancel,{once:true});if(signal?.aborted)cancel();
    });
}

async function runStage(command,root,env,execute,stageTimeoutMs,signal){
    const started=performance.now(),limit=stageLogBytes,out={stdout:Buffer.alloc(0),stderr:Buffer.alloc(0),status:0,signal:null,error:null,quiescent:true,processes:[]};
    let bytes=0;
    for(const item of command){
        const remaining=stageTimeoutMs-(performance.now()-started);
        if(remaining<=0){out.error=Error('Stage timed out');out.status=null;break;}
        if(signal?.aborted){out.error=Error('Command interrupted');out.status=null;break;}
        const result=await runCommand(item,root,env,execute,Math.max(1,Math.ceil(remaining)),limit-bytes,signal);
        for(const channel of ['stdout','stderr']){
            const buffer=result[channel];out[channel]=Buffer.concat([out[channel],buffer]);bytes+=buffer.length;
        }
        out.status=result.status;out.signal=result.signal;out.error=result.error;out.quiescent=result.quiescent;
        if(result.process)out.processes.push(result.process);
        if(out.status!==0||out.signal||out.error||!out.quiescent)break;
    }
    return out;
}

export async function runQualification({root=repository,output,reuse=null,
    execute=spawnCommand,env=process.env,stageTimeoutMs=120000,signal}={}){
    if(!Number.isSafeInteger(stageTimeoutMs)||stageTimeoutMs<=0||stageTimeoutMs>120000)throw Error('Stage timeout must be at most 120 seconds');
    root=fs.realpathSync(root);
    if(!path.isAbsolute(output??'')||path.resolve(output)!==output||inside(root,output))
        throw Error('Use a new absolute output directory outside the repository');
    if(fs.realpathSync(path.dirname(output))!==path.dirname(output))throw Error('Output parent must be canonical');
    fs.mkdirSync(output,{mode:0o700}); // Never overwrite an earlier run.
    const started=performance.now(),receipt={kind,version:1,status:'running',startedAt:new Date().toISOString(),
        mode:'executed',steps:[],nativeCpu:'unmeasured',competitiveBenefit:'unknown',nativeOperations:0};
    const save=()=>saveReceipt(output,receipt);
    try{
        const childEnv=environment(env),current=identity(root,childEnv);receipt.identity=current;save();
        // Execute the existing reviewed check list directly: npm lifecycle hooks,
        // user config and script-shell never enter this local scope or cache.
        const commands=[{name:'cohort',command:[{file:process.execPath,args:['--test','--test-reporter=tap',...tests]}]},
            {name:'check',command:current.checks.map(args=>({file:process.execPath,args}))}];
        const cached=reuse?priorSteps(path.resolve(reuse),current,commands):null;
        if(reuse){receipt.reuse={path:path.resolve(reuse),sha256:regular(path.resolve(reuse)).sha256};
            if(!cached)receipt.reuseMiss='source, tools, tests or environment changed';}
        if(cached)receipt.mode='reused';
        const runCommands=async(retainLock=()=>{})=>{
          // Both concurrent test files share the scratch cap. All stage logs survive.
          const allocations={scratch:peakBytes,logs:commands.length*stageLogBytes,closeout:closeoutBytes};
          const scratch=cached?null:admitScratch(output,allocations);
          const runEnv=scratch?{...childEnv,TMPDIR:scratch.scratch,TMP:scratch.scratch,TEMP:scratch.scratch}:childEnv;
          if(scratch){
              receipt.storage={scratch:'scratch',expectedPeakBytes:peakBytes,closeoutBytes,freeFloorBytes,admission:scratch.admission};
              save();
          }
          for(let i=0;i<commands.length;i++){
            const {name,command}=commands[i],before=performance.now();
            const result=cached?null:await runStage(command,root,runEnv,execute,stageTimeoutMs,signal);
            if(!cached&&!result.quiescent){retainLock();receipt.storage.exitUnconfirmed=true;}
            const step={name,command,executed:!cached,elapsedMs:cached?0:performance.now()-before,
                exitCode:cached?0:result.status,signal:cached?null:result.signal??null,
                error:cached?null:result.error?.message??null,processes:cached?[]:result.processes,exitConfirmed:cached?true:result.quiescent,outputComplete:cached?true:!result.error&&!result.signal,logs:{}};
            if(cached)step.originalElapsedMs=cached[i].step.originalElapsedMs??cached[i].step.elapsedMs;
            receipt.steps.push(step);
            for(const channel of ['stdout','stderr']){
                const bytes=cached?cached[i].logs[channel]:Buffer.from(result[channel]??'');
                const file=`${name}.${channel}.log`;
                try{fs.writeFileSync(path.join(output,file),bytes,{mode:0o600});}
                catch(error){step.outputComplete=false;throw error;}
                step.logs[channel]={file,sha256:hash(bytes)};
            }
            save();
            if(step.exitCode!==0||step.signal||step.error)throw Error(`${name} command failed; inspect its logs`);
            if(name==='cohort')step.counts=tapCounts(fs.readFileSync(path.join(output,'cohort.stdout.log'),'utf8'));
            if(identity(root,childEnv).digest!==current.digest)throw Error('Sources changed during qualification');
            if(scratch&&scratchBytes(scratch)>peakBytes)throw Error('Cohort scratch exceeded its reviewed peak');
          }
        };
        if(cached)await runCommands();
        else await withStorageLock(path.dirname(output),runCommands);
        receipt.status='passed';
    }catch(error){receipt.status='failed';receipt.failure=error.message;}
    receipt.elapsedMs=performance.now()-started;receipt.finishedAt=new Date().toISOString();save();
    const next=receipt.status==='passed'?'Qualify the current enabled profile and collector bindings; native matches require fresh authorization.'
        :'Resolve the recorded local failure before proceeding; no automatic retry.';
    fs.writeFileSync(path.join(output,'CHECKPOINT.md'),`# Local cohort qualification\n\nStatus: ${receipt.status}; commands ${receipt.mode}.\nBuild: ${receipt.identity?.buildId??'unverified'}.\nElapsed: ${receipt.elapsedMs.toFixed(1)}ms (local wall time, not Arena CPU).\n\n${next}\n\nReceipt and complete command logs are retained here. This result grants no activation, native or competitive acceptance.\n`,{mode:0o600});
    return receipt;
}

if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
    try{
        const [output,flag,prior,...extra]=process.argv.slice(2);
        if(!output||extra.length||flag!==undefined&&(!['--reuse','--record-review'].includes(flag)||!prior))
            throw Error('Usage: npm run qualify:cohort -- /absolute/output [--reuse /absolute/prior/receipt.json | --record-review /absolute/review.json]');
        if(flag==='--record-review'){
            if(!path.isAbsolute(prior)||regular(prior).realpath!==prior)throw Error('Use a canonical review file');
            console.log(JSON.stringify(recordScratchReview(output,JSON.parse(fs.readFileSync(prior,'utf8')))));
        }else{
            const controller=new AbortController(),interrupt=()=>controller.abort();
            process.on('SIGINT',interrupt);process.on('SIGTERM',interrupt);
            let receipt;
            try{receipt=await runQualification({output,reuse:prior,signal:controller.signal});}
            finally{process.removeListener('SIGINT',interrupt);process.removeListener('SIGTERM',interrupt);}
            console.log(JSON.stringify({status:receipt.status,mode:receipt.mode,elapsedMs:receipt.elapsedMs,
                receipt:path.join(output,'receipt.json'),failure:receipt.failure??null}));
            if(receipt.status!=='passed')process.exitCode=1;
        }
    }catch(error){console.error(error.message);process.exitCode=1;}
}
