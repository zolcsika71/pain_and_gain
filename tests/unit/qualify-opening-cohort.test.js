import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {spawn} from 'node:child_process';
import {runQualification,tapCounts,recordScratchReview} from '../../tools/qualify-opening-cohort.js';
import {generateBuildId} from '../../tools/build-id.js';

const tap='# tests 2\n# pass 2\n# fail 0\n# cancelled 0\n# skipped 0\n# todo 0\n';
function fixture(t){
    const statfs=t.mock.method(fs,'statfsSync',()=>({bavail:200_000_000_000n,bsize:1n})).mock;
    const base=fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(),'cohort-batch-'))),root=path.join(base,'repo');
    t.after(()=>fs.rmSync(base,{recursive:true,force:true}));
    for(const dir of ['src/debug','tools','tests/unit'])fs.mkdirSync(path.join(root,dir),{recursive:true});
    fs.writeFileSync(path.join(root,'src/main.mjs'),'export function loop() {}\n');
    fs.writeFileSync(path.join(root,'tools/check.js'),'// local source\n');
    fs.writeFileSync(path.join(root,'package.json'),'{"scripts":{"check":"node tools/build-id.js check && node --check src/main.mjs"}}\n');
    for(const name of ['opening-melee-cohort','opening-melee-cohort-flow'])
        fs.writeFileSync(path.join(root,`tests/unit/${name}.test.js`),'// generated test source\n');
    generateBuildId(root);
    const calls=[],env={PATH:path.dirname(process.execPath),LANG:'C',PAG_OPENING_COHORT_BASELINE:'/must/not/be/imported',NODE_OPTIONS:'--must-not-load'};
    const execute=(file,args,options)=>{calls.push({file,args,options});return {status:0,signal:null,stdout:args.includes('--test')?tap:'checked\n',stderr:''};};
    let next=0;
    return {base,root,env,calls,execute,statfs,options:()=>({root,env,execute,output:path.join(base,`run${++next}`)})};
}

test('one batch runs tests then existing checks, records durations/logs and strips source overrides',async t=>{
    const f=fixture(t),o=f.options(),r=await runQualification(o);
    assert.equal(r.status,'passed');assert.equal(r.mode,'executed');assert.equal(f.calls.length,3);
    assert.deepEqual(f.calls[0].args.slice(-2),['tests/unit/opening-melee-cohort.test.js','tests/unit/opening-melee-cohort-flow.test.js']);
    assert.deepEqual(f.calls[1].args,['tools/build-id.js','check']);
    assert.deepEqual(f.calls[2].args,['--check','src/main.mjs']);
    assert.equal(f.calls[0].options.env.PAG_OPENING_COHORT_BASELINE,undefined);
    assert.equal(f.calls[0].options.env.NODE_OPTIONS,undefined);
    assert(f.calls[0].options.timeout>0&&f.calls[0].options.timeout<=120000);
    assert(r.steps.every(s=>s.elapsedMs>=0&&s.exitCode===0));assert.equal(r.steps[0].counts.pass,2);
    assert.equal(r.nativeOperations,0);assert.equal(r.nativeCpu,'unmeasured');
    assert.match(fs.readFileSync(path.join(o.output,'CHECKPOINT.md'),'utf8'),/fresh authorization/);
    assert(!fs.readFileSync(path.join(o.output,'receipt.json'),'utf8').includes('/must/not/be/imported'));
});

test('a failing command stops the batch without retrying or running checks',async t=>{
    const f=fixture(t);let calls=0;
    const r=await runQualification({...f.options(),execute:()=>{calls++;return {status:1,stdout:'failure detail',stderr:'bad input'};}});
    assert.equal(r.status,'failed');assert.equal(calls,1);assert.equal(r.steps.length,1);
    assert.match(r.failure,/cohort command failed/);
});

test('exit0 with missing, zero or skipped TAP coverage cannot pass qualification',async t=>{
    const f=fixture(t);
    for(const output of ['',tap.replace('# tests 2','# tests 0'),tap.replace('# pass 2','# pass 1').replace('# skipped 0','# skipped 1')]){
        let calls=0;const r=await runQualification({...f.options(),execute:()=>{calls++;return {status:0,stdout:output,stderr:''};}});
        assert.equal(r.status,'failed');assert.equal(calls,1);
    }
    assert.throws(()=>tapCounts(tap+tap),/ambiguous/);
});

test('a timed out child is a recorded failure, never a successful empty result',async t=>{
    const f=fixture(t),r=await runQualification({...f.options(),execute:()=>({status:null,signal:'SIGTERM',error:Error('ETIMEDOUT'),stdout:tap,stderr:''})});
    assert.equal(r.status,'failed');assert.equal(r.steps.length,1);assert.equal(r.steps[0].signal,'SIGTERM');
});

test('source changes during execution invalidate the result before the next command',async t=>{
    const f=fixture(t);let calls=0;
    const r=await runQualification({...f.options(),execute:(...args)=>{calls++;fs.appendFileSync(path.join(f.root,'tools/check.js'),'// changed\n');return f.execute(...args);}});
    assert.equal(r.status,'failed');assert.match(r.failure,/Sources changed/);assert.equal(calls,1);
});

test('an intact passing receipt reuses logs with zero child executions and honest timing',async t=>{
    const f=fixture(t),first=f.options(),a=await runQualification(first);assert.equal(a.status,'passed');
    let calls=0;const b=await runQualification({...f.options(),reuse:path.join(first.output,'receipt.json'),execute:()=>{calls++;throw Error('must not execute');}});
    assert.equal(b.status,'passed');assert.equal(b.mode,'reused');assert.equal(calls,0);
    assert(b.steps.every(s=>!s.executed&&s.elapsedMs===0&&s.originalElapsedMs>=0));
    assert.deepEqual(b.steps[0].counts,a.steps[0].counts);
});

test('changed source invalidates reuse and runs the current batch',async t=>{
    const f=fixture(t),first=f.options();await runQualification(first);f.calls.length=0;
    fs.appendFileSync(path.join(f.root,'tests/unit/opening-melee-cohort.test.js'),'// new coverage\n');
    const r=await runQualification({...f.options(),reuse:path.join(first.output,'receipt.json')});
    assert.equal(r.status,'passed');assert.equal(r.mode,'executed');assert.equal(f.calls.length,3);assert(r.reuseMiss);
});

test('locale changes invalidate reuse; ignored source overrides do not',async t=>{
    const f=fixture(t),first=f.options();await runQualification(first);f.calls.length=0;
    const r=await runQualification({...f.options(),reuse:path.join(first.output,'receipt.json'),env:{...f.env,LANG:'en_US.UTF-8'}});
    assert.equal(r.mode,'executed');assert.equal(f.calls.length,3);
    const s=await runQualification({...f.options(),reuse:path.join(first.output,'receipt.json'),env:{...f.env,PAG_OPENING_COHORT_BASELINE:'different'}});
    assert.equal(s.mode,'reused');
});

test('tampered cached logs or a failing receipt are refused without executing commands',async t=>{
    const f=fixture(t),first=f.options();await runQualification(first);f.calls.length=0;
    fs.appendFileSync(path.join(first.output,'cohort.stdout.log'),'tamper');
    const r=await runQualification({...f.options(),reuse:path.join(first.output,'receipt.json')});
    assert.equal(r.status,'failed');assert.match(r.failure,/integrity/);assert.equal(f.calls.length,0);
    const p=path.join(first.output,'receipt.json'),v=JSON.parse(fs.readFileSync(p));v.status='failed';fs.writeFileSync(p,JSON.stringify(v));
    const s=await runQualification({...f.options(),reuse:p});assert.equal(s.status,'failed');assert.match(s.failure,/passing local receipt/);
});

test('existing output directories and symlinked inputs are not overwritten or reused',async t=>{
    const f=fixture(t),o=f.options();fs.mkdirSync(o.output);fs.writeFileSync(path.join(o.output,'keep'),'original');
    await assert.rejects(()=>runQualification(o),/EEXIST/);assert.equal(fs.readFileSync(path.join(o.output,'keep'),'utf8'),'original');
    fs.symlinkSync(path.join(f.root,'tools/check.js'),path.join(f.root,'tools/alias.js'));
    const r=await runQualification(f.options());assert.equal(r.status,'failed');assert.match(r.failure,/symlink/);
});

test('a stale runtime build fails before any test process starts',async t=>{
    const f=fixture(t);fs.appendFileSync(path.join(f.root,'src/main.mjs'),'// stale\n');
    const r=await runQualification(f.options());assert.equal(r.status,'failed');assert.equal(f.calls.length,0);assert.match(r.failure,/Stale/);
});

test('package check cannot silently expand into a native or arbitrary command',async t=>{
    const f=fixture(t);fs.writeFileSync(path.join(f.root,'package.json'),'{"scripts":{"check":"node tools/arena-evaluation.js collect"}}');
    const r=await runQualification(f.options());assert.equal(r.status,'failed');assert.equal(f.calls.length,0);
    assert.match(r.failure,/build\/syntax-only/);
});

test('npm lifecycle hooks are never dispatched by the direct check batch',async t=>{
    const f=fixture(t),p=path.join(f.root,'package.json'),v=JSON.parse(fs.readFileSync(p));
    v.scripts.precheck='unapproved-native-action';v.scripts.postcheck='another-unapproved-action';fs.writeFileSync(p,JSON.stringify(v));
    const r=await runQualification(f.options());assert.equal(r.status,'passed');assert.equal(f.calls.length,3);
    assert(f.calls.every(c=>c.file===process.execPath&&!c.args.some(a=>a.includes('unapproved'))));
});

test('a cached identity cannot be changed while retaining its previous digest',async t=>{
    const f=fixture(t),o=f.options();await runQualification(o);f.calls.length=0;
    const p=path.join(o.output,'receipt.json'),v=JSON.parse(fs.readFileSync(p));v.identity.nodeVersion='forged';fs.writeFileSync(p,JSON.stringify(v));
    const r=await runQualification({...f.options(),reuse:p});assert.equal(r.status,'failed');assert.match(r.failure,/identity integrity/);assert.equal(f.calls.length,0);
});

test('reuse rejects an aliased receipt before parsing its contents',async t=>{
    const f=fixture(t),real=path.join(f.base,'artifact');fs.mkdirSync(real);fs.writeFileSync(path.join(real,'receipt.json'),'not JSON');
    fs.symlinkSync(real,path.join(f.base,'alias'));
    const r=await runQualification({...f.options(),reuse:path.join(f.base,'alias/receipt.json')});
    assert.equal(r.status,'failed');assert.match(r.failure,/canonical/);assert.equal(f.calls.length,0);
});

function approvedReview(output){
    return {approved:true,reviewer:'fixture reviewer',summary:'Checked the recorded outcomes',
        receiptSha256:createHash('sha256').update(fs.readFileSync(path.join(output,'receipt.json'))).digest('hex')};
}

test('passing scratch is disposed only when a bound review is recorded, and reuse still works',async t=>{
    const f=fixture(t),o=f.options();
    const result=await runQualification({...o,execute:(...args)=>{
        const scratch=args[2].env.TMPDIR;
        assert.equal(scratch,path.join(o.output,'scratch'));
        assert.equal(args[2].env.TMP,scratch);
        fs.writeFileSync(path.join(scratch,'generated.txt'),'one generated observation');
        return f.execute(...args);
    }});
    const scratch=path.join(o.output,'scratch');
    assert.equal(result.status,'passed');
    assert(fs.existsSync(path.join(scratch,'generated.txt')));
    assert.throws(()=>recordScratchReview(o.output,{...approvedReview(o.output),receiptSha256:'wrong'}),/bound/);
    assert(fs.existsSync(scratch));
    assert.equal(recordScratchReview(o.output,approvedReview(o.output)).status,'disposed');
    assert(!fs.existsSync(scratch));
    assert.equal(recordScratchReview(o.output,approvedReview(o.output)).status,'already-disposed');
    assert(fs.existsSync(path.join(o.output,'scratch-review.json')));
    assert(fs.existsSync(path.join(o.output,'scratch-disposition.json')));
    const reuse=await runQualification({...f.options(),reuse:path.join(o.output,'receipt.json'),
        execute:()=>{throw Error('must not execute');}});
    assert.equal(reuse.mode,'reused');
});

test('admission rejects low space before executing any child',async t=>{
    const f=fixture(t);
    f.statfs.mockImplementation(()=>({bavail:1n,bsize:4096n}));
    const r=await runQualification(f.options());
    assert.equal(r.status,'failed');
    assert.match(r.failure,/Insufficient space/);
    assert.equal(f.calls.length,0);
});

test('cohort reserve admits the exact combined peak and refuses one byte less',async t=>{
    const f=fixture(t),required=100_000_000_000+(128+2*4+32)*1024**2;
    let available=required-1;
    f.statfs.mockImplementation(()=>({bavail:BigInt(available),bsize:1n}));
    const denied=await runQualification(f.options());
    assert.equal(f.calls.length,0);
    assert.match(denied.failure,new RegExp(`available=${available} required=${required} missing=1`));
    available=required;
    const accepted=await runQualification(f.options());
    assert.equal(accepted.status,'passed');
    assert.equal(accepted.storage.admission.required,required);
    assert.equal(f.calls.length,3);
});

test('cohort reserve rechecks after the retention scan before launching any child',async t=>{
    const f=fixture(t),o=f.options();
    let calls=0;
    f.statfs.mockImplementation(directory=>{
        assert(fs.existsSync(path.join(f.base,'.cohort-storage.lock')));
        assert.equal(directory,o.output);
        return {bavail:++calls===1?200_000_000_000n:100_000_000_000n,bsize:1n};
    });
    const r=await runQualification(o);
    assert.equal(calls,2);
    assert.equal(f.calls.length,0);
    assert.equal(r.status,'failed');
    assert.match(r.failure,/Insufficient space/);
    assert(!fs.existsSync(path.join(o.output,'scratch')));
    assert(!fs.existsSync(path.join(f.base,'.cohort-storage.lock')));
});

test('cohort reserve permits exact reuse but gates fresh commands on a reuse miss',async t=>{
    const f=fixture(t),first=f.options();
    assert.equal((await runQualification(first)).status,'passed');
    const reuse=path.join(first.output,'receipt.json');
    f.calls.length=0;
    const probe=t.mock.fn(()=>({bavail:1n,bsize:1n}));f.statfs.mockImplementation(probe);
    const hit=await runQualification({...f.options(),reuse});
    assert.equal(hit.status,'passed');
    assert.equal(hit.mode,'reused');
    assert.equal(probe.mock.callCount(),0);
    fs.appendFileSync(path.join(f.root,'tools/check.js'),'// changed\n');
    const miss=await runQualification({...f.options(),reuse});
    assert.equal(miss.status,'failed');
    assert.match(miss.failure,/Insufficient space/);
    assert.equal(f.calls.length,0);
});

test('cohort reserve fails closed on unavailable or unreliable filesystem measurements',async t=>{
    const f=fixture(t);
    let observation;
    f.statfs.mockImplementation(()=>{
        if(!observation)throw Error('EIO');
        return observation;
    });
    for(observation of [null,{}, {bavail:-1n,bsize:-1n},{bavail:1n,bsize:0n},
        {bavail:Infinity,bsize:1},{bavail:'200000000000',bsize:1},{bavail:2n**63n,bsize:4096n}]){
        const r=await runQualification(f.options());
        assert.equal(r.status,'failed');
        assert.match(r.failure,/available=unknown required=\d+ missing=unknown/);
        assert.equal(f.calls.length,0);
    }
});

test('interrupted scratch is preserved and new attempts stop at the retention cap',async t=>{
    const f=fixture(t);
    let launches=0;
    for(let i=0;i<8;i++){
        const o=f.options();
        const r=await runQualification({...o,execute:(_file,_args,{env})=>{
            launches++;
            fs.writeFileSync(path.join(env.TMPDIR,'witness.txt'),`interrupted ${i}`);
            return {status:null,signal:'SIGTERM',stdout:'',stderr:''};
        }});
        assert.equal(r.status,'failed');
        assert.throws(()=>recordScratchReview(o.output,approvedReview(o.output)),/passing receipt/);
        assert(fs.existsSync(path.join(o.output,'scratch/witness.txt')));
    }
    const r=await runQualification(f.options());
    assert.equal(r.status,'failed');
    assert.match(r.failure,/retention cap/);
    assert.equal(launches,8);
    assert.equal(f.calls.length,0);
});

test('disposition fails closed on a symlink added to scratch after completion',async t=>{
    const f=fixture(t),o=f.options();
    assert.equal((await runQualification(o)).status,'passed');
    const original=path.join(f.base,'original');
    fs.writeFileSync(original,'preserved');
    fs.symlinkSync(original,path.join(o.output,'scratch/link'));
    assert.throws(()=>recordScratchReview(o.output,approvedReview(o.output)),/link/);
    assert.equal(fs.readFileSync(original,'utf8'),'preserved');
    assert(fs.lstatSync(path.join(o.output,'scratch/link')).isSymbolicLink());
});

test('pre-existing storage lock blocks children and remains present',async t=>{
    const f=fixture(t),lock=path.join(f.base,'.cohort-storage.lock');
    fs.mkdirSync(lock);
    const r=await runQualification(f.options());
    assert.equal(r.status,'failed');
    assert.match(r.failure,/lock already exists/);
    assert.equal(f.calls.length,0);
    assert(fs.existsSync(lock));
});


const wait = ms => new Promise(resolve=>setTimeout(resolve,ms));
function alive(pid){try{process.kill(pid,0);return true;}catch(error){if(error.code==='ESRCH')return false;throw error;}}
async function waitFor(condition,timeout=6000){
    const deadline=performance.now()+timeout;
    while(!condition()){if(performance.now()>deadline)throw Error('Timed out waiting for fixture state');await wait(20);}
}
function readWorkers(file){
    const text=fs.readFileSync(file,'utf8');
    let record;
    try{record=JSON.parse(text);}catch(cause){
        // The worker writes one flat object directly to the final path.
        if(!text||(text.startsWith('{')&&!text.includes('}')))throw cause;
        throw Error(`Malformed ${file}: ${cause.message}`,{cause});
    }
    const pids=[record?.runner,record?.worker,record?.descendant];
    if(!pids.every(pid=>Number.isSafeInteger(pid)&&pid>1&&pid<=0x7fffffff)||new Set(pids).size!==3)
        throw Error(`Invalid ${file}: expected distinct runner, worker and descendant PIDs`);
    return record;
}
async function waitForWorkers(file,pending,{heartbeat,timeout=6000}={}){
    const deadline=performance.now()+timeout;
    let ended,cause;
    pending?.then(result=>{
        ended=Error(`Qualification ended before ${file} was ready: ${result.failure??result.status}`,{cause});
    },error=>{ended=error;});
    do{
        if(ended)throw ended;
        try{
            const record=readWorkers(file);
            if(heartbeat)fs.statSync(heartbeat);
            return record;
        }catch(error){
            if(error.code!=='ENOENT'&&!(error instanceof SyntaxError))throw error;
            cause=error;
        }
        const remaining=deadline-performance.now();
        if(remaining<=0)break;
        await wait(Math.min(20,remaining));
    }while(performance.now()<deadline);
    throw Error(`Timed out waiting for ${file}: ${cause.message}`,{cause});
}
function realProcessFixture(t,mode='ignore'){
    let dispose;
    const f=fixture({mock:t.mock,after:fn=>{dispose=fn;}}),groups=[],descendants=[],goneGroups=new Set();
    t.after(async()=>{
        for(const entry of fs.readdirSync(f.base)){
            const file=path.join(f.base,entry,'scratch/workers.json');
            if(fs.existsSync(file)){const {runner,descendant}=readWorkers(file);if(!groups.includes(runner))groups.push(runner);descendants.push(descendant);}
        }
        for(const pid of groups){
            if(goneGroups.has(pid))continue;
            try{process.kill(-pid,0);process.kill(-pid,'SIGKILL');}catch(error){if(error.code!=='ESRCH')throw error;goneGroups.add(pid);}
        }
        await waitFor(()=>groups.every(pid=>{
            if(goneGroups.has(pid))return true;
            try{process.kill(-pid,0);return false;}catch(error){if(error.code==='ESRCH'){goneGroups.add(pid);return true;}throw error;}
        }));
        await waitFor(()=>descendants.every(pid=>!alive(pid)));
        dispose();
    });
    fs.copyFileSync(new URL('../../tools/build-id.js',import.meta.url),path.join(f.root,'tools/build-id.js'));
    const child=`const fs=require('node:fs');const path=require('node:path');const root=process.env.TMPDIR;
        process.on('SIGTERM',()=>{fs.appendFileSync(path.join(root,'signals'),'TERM\\n');${mode==='delayed'?"setTimeout(()=>{fs.writeFileSync(path.join(root,'delayed-exit'),'done');process.exit(0);},300);":''}});
        setInterval(()=>fs.appendFileSync(path.join(root,'heartbeat'),'x'),40);setTimeout(()=>process.exit(0),30000);`;
    let source=`import test from 'node:test';import fs from 'node:fs';import path from 'node:path';import {spawn} from 'node:child_process';
        const child=spawn(process.execPath,['-e',${JSON.stringify(child)}],{stdio:'ignore'});child.unref();
        fs.writeFileSync(path.join(process.env.TMPDIR,'workers.json'),JSON.stringify({runner:process.ppid,worker:process.pid,descendant:child.pid}));
        test('generated controlled worker',()=>{});${mode==='leader-exit'?'':'setInterval(()=>{},100);'}`;
    if(mode==='normal')source="import test from 'node:test';test('generated controlled worker',()=>{});\n";
    fs.writeFileSync(path.join(f.root,'tests/unit/opening-melee-cohort.test.js'),source);
    fs.writeFileSync(path.join(f.root,'tests/unit/opening-melee-cohort-flow.test.js'),"import test from 'node:test';test('generated peer',()=>{});\n");
    return {...f,groups,record(result){
        for(const p of result.steps.flatMap(step=>step.processes??[]))if(p.exitConfirmed&&p.groupExitConfirmed)goneGroups.add(p.processGroup);
        return result;
    }};
}

test('real timed-out test descendants keep the storage lock until termination is confirmed',async t=>{
    const f=realProcessFixture(t),options={...f.options(),execute:undefined,stageTimeoutMs:1500};
    const pending=Promise.resolve(runQualification(options));
    const scratch=path.join(options.output,'scratch'),workers=path.join(scratch,'workers.json'),lock=path.join(f.base,'.cohort-storage.lock');
    const {descendant}=await waitForWorkers(workers,pending,{heartbeat:path.join(scratch,'heartbeat')});
    assert(alive(descendant));
    assert(fs.existsSync(lock),'lock must be held while the command family is live');
    const result=f.record(await pending);
    assert.equal(result.status,'failed');
    assert(!alive(descendant),'timeout must stop the descendant before returning');
    assert(!fs.existsSync(lock),'confirmed termination releases the owned lock');
    assert(fs.existsSync(scratch),'failed scratch remains available for diagnosis');
});


test('native default executor excludes a concurrent run while a TERM-resistant group stops',async t=>{
    const f=realProcessFixture(t),o={...f.options(),execute:undefined,stageTimeoutMs:1500};
    const pending=runQualification(o),scratch=path.join(o.output,'scratch'),lock=path.join(f.base,'.cohort-storage.lock');
    await waitFor(()=>fs.existsSync(path.join(scratch,'signals')));
    const owner=fs.lstatSync(lock),record=JSON.parse(fs.readFileSync(path.join(lock,'owner.json')));
    assert.equal(record.pid,process.pid);
    const blocked=await runQualification({...f.options(),execute:undefined,stageTimeoutMs:1500});
    assert.equal(blocked.status,'failed');assert.match(blocked.failure,/lock already exists/);
    assert.equal(fs.lstatSync(lock).ino,owner.ino);
    const result=f.record(await pending);
    assert.equal(result.status,'failed');assert.match(result.steps[0].error,/timed out/);
    assert.equal(result.steps.length,1);
    assert(result.steps[0].processes.every(p=>p.exitSeen&&p.closed&&p.groupExitConfirmed&&p.exitConfirmed));
    const heartbeat=fs.readFileSync(path.join(scratch,'heartbeat'));await wait(100);
    assert.deepEqual(fs.readFileSync(path.join(scratch,'heartbeat')),heartbeat);
    assert(!fs.existsSync(lock));
});

test('delayed TERM completion is awaited before releasing the storage lock',async t=>{
    const f=realProcessFixture(t,'delayed'),o={...f.options(),execute:undefined,stageTimeoutMs:1500};
    const pending=runQualification(o),scratch=path.join(o.output,'scratch'),lock=path.join(f.base,'.cohort-storage.lock');
    await waitFor(()=>fs.existsSync(path.join(scratch,'signals')));
    assert(fs.existsSync(lock));
    const result=f.record(await pending);
    assert.equal(result.status,'failed');assert(fs.existsSync(path.join(scratch,'delayed-exit')));
    assert(result.steps[0].exitConfirmed);assert(!fs.existsSync(lock));
});

test('a zero-exit leader cannot pass with surviving descendants',async t=>{
    const f=realProcessFixture(t,'leader-exit'),o={...f.options(),execute:undefined,stageTimeoutMs:5000};
    const result=f.record(await runQualification(o));
    assert.equal(result.status,'failed');assert.equal(result.steps[0].exitCode,0);
    assert.match(result.steps[0].error,/unfinished descendants/);
    assert(result.steps[0].exitConfirmed);
    const {descendant}=readWorkers(path.join(o.output,'scratch/workers.json'));
    assert(!alive(descendant));assert(!fs.existsSync(path.join(f.base,'.cohort-storage.lock')));
});

test('real successful qualification confirms every process and permits reviewed disposition',async t=>{
    const f=realProcessFixture(t,'normal'),o={...f.options(),execute:undefined,stageTimeoutMs:5000};
    const result=f.record(await runQualification(o));
    assert.equal(result.status,'passed');assert.equal(result.steps[0].counts.pass,2);
    const processes=result.steps.flatMap(step=>step.processes);assert.equal(processes.length,3);
    assert(processes.every(p=>p.exitSeen&&p.closed&&p.groupExitConfirmed&&p.exitConfirmed));
    assert(!fs.existsSync(path.join(f.base,'.cohort-storage.lock')));
    assert.equal(recordScratchReview(o.output,approvedReview(o.output)).status,'disposed');
});

test('an unowned synchronous PID is never signaled and cannot release admission',async t=>{
    const f=fixture(t),o=f.options(),calls=[];
    const kill=t.mock.method(process,'kill',(...args)=>{calls.push(args);throw Error('must not inspect an unowned PID');});
    const result=await runQualification({...o,execute:()=>({status:0,pid:process.pid,stdout:tap,stderr:''})});
    kill.mock.restore();
    assert.equal(result.status,'failed');assert.match(result.steps[0].error,/Unowned PID/);
    assert.equal(result.steps[0].exitConfirmed,false);assert.equal(result.storage.exitUnconfirmed,true);
    assert.deepEqual(calls,[]);assert(fs.existsSync(path.join(f.base,'.cohort-storage.lock/owner.json')));
});

test('unconfirmed termination retains its lock even when command-log persistence fails',async t=>{
    const f=realProcessFixture(t),o={...f.options(),execute:undefined,stageTimeoutMs:1500};
    const pending=runQualification(o),scratch=path.join(o.output,'scratch'),lock=path.join(f.base,'.cohort-storage.lock');
    const {runner,descendant}=await waitForWorkers(path.join(scratch,'workers.json'),pending);
    const nativeKill=process.kill.bind(process),nativeWrite=fs.writeFileSync;
    let killSent=false;
    const probing=t.mock.method(process,'kill',(pid,signal)=>{
        if(pid===-runner&&signal===0&&killSent)throw Object.assign(Error('injected unknown group'),{code:'EPERM'});
        const result=nativeKill(pid,signal);if(pid===-runner&&signal==='SIGKILL')killSent=true;return result;
    });
    const writing=t.mock.method(fs,'writeFileSync',(file,...args)=>{
        if(file===path.join(o.output,'cohort.stdout.log'))throw Error('injected closeout failure');
        return nativeWrite(file,...args);
    });
    let result;
    try{result=f.record(await pending);}finally{probing.mock.restore();writing.mock.restore();}
    assert.equal(result.status,'failed');assert.match(result.failure,/injected closeout failure/);
    assert(killSent);assert.equal(result.storage.exitUnconfirmed,true);assert.equal(result.steps[0].exitConfirmed,false);
    assert.equal(result.steps[0].outputComplete,false);
    assert(!alive(descendant));assert(fs.existsSync(lock));
    const blocked=await runQualification({...f.options(),execute:undefined});
    assert.equal(blocked.status,'failed');assert.match(blocked.failure,/lock already exists/);
});


test('ESRCH remains terminal while a real child close notification is unconfirmed',async t=>{
    const f=realProcessFixture(t,'normal'),o={...f.options(),stageTimeoutMs:1500};
    const nativeKill=process.kill.bind(process);let ownedPid,gone=false;const afterDisappearance=[];
    const probing=t.mock.method(process,'kill',(pid,signal)=>{
        if(pid===-ownedPid&&gone){afterDisappearance.push(signal);throw Error('must not inspect an extinct group');}
        try{return nativeKill(pid,signal);}catch(error){
            if(pid===-ownedPid&&signal===0&&error.code==='ESRCH')gone=true;
            throw error;
        }
    });
    o.execute=(file,_args,{timeout,maxBuffer,encoding,...options})=>{
        const child=spawn(file,['-e','setTimeout(()=>{},100);'],options);
        ownedPid=child.pid;f.groups.push(ownedPid);
        const once=child.once.bind(child);
        // Delay only the controller's close observation. The actual child and
        // its streams terminate normally, so this control cannot leave workers.
        child.once=(event,listener)=>event==='close'?child:once(event,listener);
        return child;
    };
    let result;
    try{result=f.record(await runQualification(o));}finally{probing.mock.restore();}
    assert(gone);assert.deepEqual(afterDisappearance,[]);
    assert.equal(result.status,'failed');assert.equal(result.steps[0].exitConfirmed,false);
    assert.equal(result.steps[0].processes[0].exitSeen,true);
    assert.equal(result.steps[0].processes[0].groupExitConfirmed,true);
    assert.equal(result.steps[0].processes[0].closed,false);
    assert(!alive(ownedPid));assert(fs.existsSync(path.join(f.base,'.cohort-storage.lock')));
});

test('native spawn failure without a PID never probes or signals a process group',async t=>{
    const f=fixture(t),calls=[],o={...f.options(),stageTimeoutMs:1500};
    const probing=t.mock.method(process,'kill',(...args)=>{calls.push(args);throw Error('absent child must not own a group');});
    o.execute=(_file,_args,{timeout,maxBuffer,encoding,...options})=>spawn('/no-such-cohort-executable',[],options);
    let result;
    try{result=await runQualification(o);}finally{probing.mock.restore();}
    assert.equal(result.status,'failed');assert.match(result.steps[0].error,/ENOENT/);
    assert.deepEqual(calls,[]);assert(result.steps[0].exitConfirmed);
    assert(!fs.existsSync(path.join(f.base,'.cohort-storage.lock')));
});

test('binary overflow keeps at most 4 MiB of raw aggregate command logs',async t=>{
    const f=fixture(t),o=f.options(),MiB=1024**2;let executions=0;
    const result=await runQualification({...o,execute:()=>{
        executions++;return {status:0,stdout:Buffer.alloc(3*MiB,0xff),stderr:Buffer.alloc(2*MiB,0xff)};
    }});
    assert.equal(result.status,'failed');assert.equal(executions,1);assert.equal(result.steps.length,1);
    assert.match(result.steps[0].error,/output buffer exceeded/);assert.equal(result.steps[0].outputComplete,false);
    const out=fs.readFileSync(path.join(o.output,'cohort.stdout.log')),err=fs.readFileSync(path.join(o.output,'cohort.stderr.log'));
    assert.equal(out.length+err.length,4*MiB);
    assert(out.every(byte=>byte===0xff)&&err.every(byte=>byte===0xff),'logs preserve original bytes without UTF-8 expansion');
});


test('transient EPERM before a clean group exit is unresolved rather than a qualification failure',async t=>{
    const f=realProcessFixture(t,'normal'),o={...f.options(),execute:undefined,stageTimeoutMs:5000};
    const nativeKill=process.kill.bind(process);let injected=false;const signals=[];
    const probing=t.mock.method(process,'kill',(pid,signal)=>{
        if(pid<0&&signal===0&&!injected){injected=true;throw Object.assign(Error('transient dying group'),{code:'EPERM'});}
        if(pid<0&&signal!==0)signals.push(signal);
        return nativeKill(pid,signal);
    });
    let result;
    try{result=f.record(await runQualification(o));}finally{probing.mock.restore();}
    assert(injected);assert.equal(result.status,'passed');assert.deepEqual(signals,[]);
    assert(result.steps.every(step=>step.exitConfirmed&&step.error===null));
    assert(result.steps.flatMap(step=>step.processes).some(p=>p.lastProbeError==='EPERM'));
    assert(!fs.existsSync(path.join(f.base,'.cohort-storage.lock')));
});

const workerRecord={runner:42,worker:43,descendant:44};
function workerFile(t){return path.join(fixture(t).base,'workers.json');}

test('worker readiness returns a valid record from the successful read',async t=>{
    const file=workerFile(t);
    fs.writeFileSync(file,JSON.stringify(workerRecord));
    const reading=waitForWorkers(file);
    fs.unlinkSync(file);
    assert.deepEqual(await reading,workerRecord);
});

test('worker readiness tolerates an empty file and partial keys or PID values',async t=>{
    const file=workerFile(t),text=JSON.stringify(workerRecord);
    for(const n of [0,5,10,11,text.length-1]){
        fs.writeFileSync(file,text.slice(0,n));
        const reading=waitForWorkers(file);
        fs.appendFileSync(file,text.slice(n));
        assert.deepEqual(await reading,workerRecord);
    }
});

test('worker readiness waits for delayed publication and the required heartbeat',async t=>{
    const file=workerFile(t),heartbeat=file+'.heartbeat';
    const reading=waitForWorkers(file,undefined,{heartbeat});
    fs.writeFileSync(file,JSON.stringify(workerRecord));
    await assert.rejects(waitForWorkers(file,undefined,{heartbeat,timeout:0}),/Timed out.*heartbeat/);
    fs.writeFileSync(heartbeat,'x');
    assert.deepEqual(await reading,workerRecord);
});

test('worker readiness reports permanently malformed JSON with the file and cause',async t=>{
    const file=workerFile(t);
    fs.writeFileSync(file,'{"runner":}');
    await assert.rejects(waitForWorkers(file),error=>
        error.message.includes('Malformed '+file)&&error.cause instanceof SyntaxError);
});

test('worker readiness rejects incomplete or unsafe PID records',async t=>{
    const file=workerFile(t);
    const unsafe=[0,1,-1,2.5,2**32].map(runner=>({...workerRecord,runner}));
    for(const record of [null,{},{runner:42,worker:43},{...workerRecord,worker:'43'},{...workerRecord,descendant:42},...unsafe]){
        fs.writeFileSync(file,JSON.stringify(record));
        await assert.rejects(waitForWorkers(file),/Invalid .*workers.json.*runner, worker and descendant PIDs/);
    }
});

test('worker readiness times out explicitly on missing or persistently truncated metadata',async t=>{
    const file=workerFile(t);
    await assert.rejects(waitForWorkers(file,undefined,{timeout:1}),error=>
        error.message.includes('Timed out waiting for '+file)&&error.cause.code==='ENOENT');
    fs.writeFileSync(file,'{"runner":');
    await assert.rejects(waitForWorkers(file,undefined,{timeout:1}),error=>
        error.message.includes('Timed out waiting for '+file)&&error.cause instanceof SyntaxError);
});

test('worker readiness propagates filesystem errors other than absence',async t=>{
    const file=workerFile(t);
    fs.mkdirSync(file);
    await assert.rejects(waitForWorkers(file),{code:'EISDIR'});
});

test('worker readiness stops when the real process exits before publication',async t=>{
    const file=workerFile(t),child=spawn(process.execPath,['-e','process.exit(7)']);
    const pending=new Promise((resolve,reject)=>{
        child.once('error',reject);
        child.once('close',code=>resolve({failure:'exit '+code}));
    });
    await assert.rejects(waitForWorkers(file,pending),/Qualification ended before .*workers.json was ready: exit 7/);
    assert.equal(child.exitCode,7);
});
