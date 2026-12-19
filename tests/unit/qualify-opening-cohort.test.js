import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {runQualification,tapCounts,recordScratchReview} from '../../tools/qualify-opening-cohort.js';
import {generateBuildId} from '../../tools/build-id.js';

const tap='# tests 2\n# pass 2\n# fail 0\n# cancelled 0\n# skipped 0\n# todo 0\n';
function fixture(t){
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
    return {base,root,env,calls,execute,options:()=>({root,env,execute,output:path.join(base,`run${++next}`)})};
}

test('one batch runs tests then existing checks, records durations/logs and strips source overrides',t=>{
    const f=fixture(t),o=f.options(),r=runQualification(o);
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

test('a failing command stops the batch without retrying or running checks',t=>{
    const f=fixture(t);let calls=0;
    const r=runQualification({...f.options(),execute:()=>{calls++;return {status:1,stdout:'failure detail',stderr:'bad input'};}});
    assert.equal(r.status,'failed');assert.equal(calls,1);assert.equal(r.steps.length,1);
    assert.match(r.failure,/cohort command failed/);
});

test('exit0 with missing, zero or skipped TAP coverage cannot pass qualification',t=>{
    const f=fixture(t);
    for(const output of ['',tap.replace('# tests 2','# tests 0'),tap.replace('# pass 2','# pass 1').replace('# skipped 0','# skipped 1')]){
        let calls=0;const r=runQualification({...f.options(),execute:()=>{calls++;return {status:0,stdout:output,stderr:''};}});
        assert.equal(r.status,'failed');assert.equal(calls,1);
    }
    assert.throws(()=>tapCounts(tap+tap),/ambiguous/);
});

test('a timed out child is a recorded failure, never a successful empty result',t=>{
    const f=fixture(t),r=runQualification({...f.options(),execute:()=>({status:null,signal:'SIGTERM',error:Error('ETIMEDOUT'),stdout:tap,stderr:''})});
    assert.equal(r.status,'failed');assert.equal(r.steps.length,1);assert.equal(r.steps[0].signal,'SIGTERM');
});

test('source changes during execution invalidate the result before the next command',t=>{
    const f=fixture(t);let calls=0;
    const r=runQualification({...f.options(),execute:(...args)=>{calls++;fs.appendFileSync(path.join(f.root,'tools/check.js'),'// changed\n');return f.execute(...args);}});
    assert.equal(r.status,'failed');assert.match(r.failure,/Sources changed/);assert.equal(calls,1);
});

test('an intact passing receipt reuses logs with zero child executions and honest timing',t=>{
    const f=fixture(t),first=f.options(),a=runQualification(first);assert.equal(a.status,'passed');
    let calls=0;const b=runQualification({...f.options(),reuse:path.join(first.output,'receipt.json'),execute:()=>{calls++;throw Error('must not execute');}});
    assert.equal(b.status,'passed');assert.equal(b.mode,'reused');assert.equal(calls,0);
    assert(b.steps.every(s=>!s.executed&&s.elapsedMs===0&&s.originalElapsedMs>=0));
    assert.deepEqual(b.steps[0].counts,a.steps[0].counts);
});

test('changed source invalidates reuse and runs the current batch',t=>{
    const f=fixture(t),first=f.options();runQualification(first);f.calls.length=0;
    fs.appendFileSync(path.join(f.root,'tests/unit/opening-melee-cohort.test.js'),'// new coverage\n');
    const r=runQualification({...f.options(),reuse:path.join(first.output,'receipt.json')});
    assert.equal(r.status,'passed');assert.equal(r.mode,'executed');assert.equal(f.calls.length,3);assert(r.reuseMiss);
});

test('locale changes invalidate reuse; ignored source overrides do not',t=>{
    const f=fixture(t),first=f.options();runQualification(first);f.calls.length=0;
    const r=runQualification({...f.options(),reuse:path.join(first.output,'receipt.json'),env:{...f.env,LANG:'en_US.UTF-8'}});
    assert.equal(r.mode,'executed');assert.equal(f.calls.length,3);
    const s=runQualification({...f.options(),reuse:path.join(first.output,'receipt.json'),env:{...f.env,PAG_OPENING_COHORT_BASELINE:'different'}});
    assert.equal(s.mode,'reused');
});

test('tampered cached logs or a failing receipt are refused without executing commands',t=>{
    const f=fixture(t),first=f.options();runQualification(first);f.calls.length=0;
    fs.appendFileSync(path.join(first.output,'cohort.stdout.log'),'tamper');
    const r=runQualification({...f.options(),reuse:path.join(first.output,'receipt.json')});
    assert.equal(r.status,'failed');assert.match(r.failure,/integrity/);assert.equal(f.calls.length,0);
    const p=path.join(first.output,'receipt.json'),v=JSON.parse(fs.readFileSync(p));v.status='failed';fs.writeFileSync(p,JSON.stringify(v));
    const s=runQualification({...f.options(),reuse:p});assert.equal(s.status,'failed');assert.match(s.failure,/passing local receipt/);
});

test('existing output directories and symlinked inputs are not overwritten or reused',t=>{
    const f=fixture(t),o=f.options();fs.mkdirSync(o.output);fs.writeFileSync(path.join(o.output,'keep'),'original');
    assert.throws(()=>runQualification(o),/EEXIST/);assert.equal(fs.readFileSync(path.join(o.output,'keep'),'utf8'),'original');
    fs.symlinkSync(path.join(f.root,'tools/check.js'),path.join(f.root,'tools/alias.js'));
    const r=runQualification(f.options());assert.equal(r.status,'failed');assert.match(r.failure,/symlink/);
});

test('a stale runtime build fails before any test process starts',t=>{
    const f=fixture(t);fs.appendFileSync(path.join(f.root,'src/main.mjs'),'// stale\n');
    const r=runQualification(f.options());assert.equal(r.status,'failed');assert.equal(f.calls.length,0);assert.match(r.failure,/Stale/);
});

test('package check cannot silently expand into a native or arbitrary command',t=>{
    const f=fixture(t);fs.writeFileSync(path.join(f.root,'package.json'),'{"scripts":{"check":"node tools/arena-evaluation.js collect"}}');
    const r=runQualification(f.options());assert.equal(r.status,'failed');assert.equal(f.calls.length,0);
    assert.match(r.failure,/build\/syntax-only/);
});

test('npm lifecycle hooks are never dispatched by the direct check batch',t=>{
    const f=fixture(t),p=path.join(f.root,'package.json'),v=JSON.parse(fs.readFileSync(p));
    v.scripts.precheck='unapproved-native-action';v.scripts.postcheck='another-unapproved-action';fs.writeFileSync(p,JSON.stringify(v));
    const r=runQualification(f.options());assert.equal(r.status,'passed');assert.equal(f.calls.length,3);
    assert(f.calls.every(c=>c.file===process.execPath&&!c.args.some(a=>a.includes('unapproved'))));
});

test('a cached identity cannot be changed while retaining its previous digest',t=>{
    const f=fixture(t),o=f.options();runQualification(o);f.calls.length=0;
    const p=path.join(o.output,'receipt.json'),v=JSON.parse(fs.readFileSync(p));v.identity.nodeVersion='forged';fs.writeFileSync(p,JSON.stringify(v));
    const r=runQualification({...f.options(),reuse:p});assert.equal(r.status,'failed');assert.match(r.failure,/identity integrity/);assert.equal(f.calls.length,0);
});

test('reuse rejects an aliased receipt before parsing its contents',t=>{
    const f=fixture(t),real=path.join(f.base,'artifact');fs.mkdirSync(real);fs.writeFileSync(path.join(real,'receipt.json'),'not JSON');
    fs.symlinkSync(real,path.join(f.base,'alias'));
    const r=runQualification({...f.options(),reuse:path.join(f.base,'alias/receipt.json')});
    assert.equal(r.status,'failed');assert.match(r.failure,/canonical/);assert.equal(f.calls.length,0);
});

function approvedReview(output){
    return {approved:true,reviewer:'fixture reviewer',summary:'Checked the recorded outcomes',
        receiptSha256:createHash('sha256').update(fs.readFileSync(path.join(output,'receipt.json'))).digest('hex')};
}

test('passing scratch is disposed only when a bound review is recorded, and reuse still works',t=>{
    const f=fixture(t),o=f.options();
    const result=runQualification({...o,execute:(...args)=>{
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
    const reuse=runQualification({...f.options(),reuse:path.join(o.output,'receipt.json'),
        execute:()=>{throw Error('must not execute');}});
    assert.equal(reuse.mode,'reused');
});

test('admission rejects low space before executing any child',t=>{
    const f=fixture(t);
    t.mock.method(fs,'statfsSync',()=>({bavail:1n,bsize:4096n}));
    const r=runQualification(f.options());
    assert.equal(r.status,'failed');
    assert.match(r.failure,/Insufficient space/);
    assert.equal(f.calls.length,0);
});

test('interrupted scratch is preserved and new attempts stop at the retention cap',t=>{
    const f=fixture(t);
    let launches=0;
    for(let i=0;i<8;i++){
        const o=f.options();
        const r=runQualification({...o,execute:(_file,_args,{env})=>{
            launches++;
            fs.writeFileSync(path.join(env.TMPDIR,'witness.txt'),`interrupted ${i}`);
            return {status:null,signal:'SIGTERM',stdout:'',stderr:''};
        }});
        assert.equal(r.status,'failed');
        assert.throws(()=>recordScratchReview(o.output,approvedReview(o.output)),/passing receipt/);
        assert(fs.existsSync(path.join(o.output,'scratch/witness.txt')));
    }
    const r=runQualification(f.options());
    assert.equal(r.status,'failed');
    assert.match(r.failure,/retention cap/);
    assert.equal(launches,8);
    assert.equal(f.calls.length,0);
});

test('disposition fails closed on a symlink added to scratch after completion',t=>{
    const f=fixture(t),o=f.options();
    assert.equal(runQualification(o).status,'passed');
    const original=path.join(f.base,'original');
    fs.writeFileSync(original,'preserved');
    fs.symlinkSync(original,path.join(o.output,'scratch/link'));
    assert.throws(()=>recordScratchReview(o.output,approvedReview(o.output)),/link/);
    assert.equal(fs.readFileSync(original,'utf8'),'preserved');
    assert(fs.lstatSync(path.join(o.output,'scratch/link')).isSymbolicLink());
});

test('pre-existing storage lock blocks children and remains present',t=>{
    const f=fixture(t),lock=path.join(f.base,'.cohort-storage.lock');
    fs.mkdirSync(lock);
    const r=runQualification(f.options());
    assert.equal(r.status,'failed');
    assert.match(r.failure,/lock already exists/);
    assert.equal(f.calls.length,0);
    assert(fs.existsSync(lock));
});
