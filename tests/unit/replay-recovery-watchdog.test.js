import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import os from 'node:os';import path from 'node:path';
import {watched} from '../../tools/replay-recovery-watchdog.js';
import {pathToFileURL} from 'node:url';
import childProcess from 'node:child_process';
import {syncBuiltinESMExports} from 'node:module';
const node=process.execPath;
function mockRss(t, sample) {
    const original = childProcess.execFileSync;
    const mock = t.mock.method(childProcess, 'execFileSync', (file, args, ...rest) => {
        if (file !== '/bin/ps') return original(file, args, ...rest);
        assert.deepEqual(args.slice(0, 3), ['-o', 'rss=', '-p']);
        assert.match(args[3], /^\d+$/);
        return sample();
    });
    syncBuiltinESMExports();
    t.after(() => {
        mock.mock.restore();
        syncBuiltinESMExports();
    });
}
function options(t,args,overrides={},rss=()=>String(64*1024)){mockRss(t,rss);const root=fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()),'pain-gain-recovery-watchdog-'));t.diagnostic(JSON.stringify({root,retained:true}));return{node,args,cwd:root,env:{...process.env,NODE_OPTIONS:'',NODE_PATH:''},stdout:root+'/stdout',stderr:root+'/stderr',timeoutMs:1000,maxRetainedBytes:1048576,maxRssBytes:536870912,roots:[root],pollMs:25,...overrides};}
test('watchdog terminates only its child and confirms exit with retained output',async t=>{const o=options(t,['-e',"console.log('started');process.on('SIGTERM',()=>{});setInterval(()=>{},1000)"],{timeoutMs:200});const r=await watched(o);fs.writeFileSync(o.cwd+'/result.json',JSON.stringify(r));assert.equal(r.reason,'OUTER_TIMEOUT');assert.equal(r.signal,'SIGKILL');assert.equal(r.confirmedExit,true);assert.match(fs.readFileSync(o.stdout,'utf8'),/started/);assert.throws(()=>process.kill(r.pid,0),{code:'ESRCH'});});
test('watchdog rejects output growth and retains oversized child artifact',async t=>{const o=options(t,['-e',"require('fs').writeFileSync('new-artifact',Buffer.alloc(65536));setInterval(()=>{},1000)"],{maxRetainedBytes:4096});const r=await watched(o);fs.writeFileSync(o.cwd+'/result.json',JSON.stringify(r));assert.equal(r.reason,'RETAINED_OUTPUT_LIMIT');assert.equal(r.confirmedExit,true);assert.equal(fs.statSync(o.cwd+'/new-artifact').size,65536);});
test('child failures remain explicit and existing captures cannot be overwritten',async t=>{const o=options(t,['-e',"console.error('intentional');process.exitCode=23"]);const r=await watched(o);assert.equal(r.code,23);assert.equal(r.reason,'CHILD_FAILURE');assert.equal(r.confirmedExit,true);assert.match(fs.readFileSync(o.stderr,'utf8'),/intentional/);await assert.rejects(watched(o),/already exists/);});
test('instrumented writes reject before exceeding the finite phase I/O budget',async t=>{const module=pathToFileURL(path.resolve('tools/replay-recovery-watchdog.js')).href;const o=options(t,[]);o.args=['--input-type=module','-e',`import fs from 'node:fs';import{installMeter}from${JSON.stringify(module)};installMeter({ioBytes:32,heapBytes:268435456,rssBytes:536870912,deadlineMs:1000,writeRoots:[process.cwd()],readRoots:[process.cwd()]});fs.writeFileSync('blocked',Buffer.alloc(64));`];const r=await watched(o);assert.equal(r.reason,'CHILD_FAILURE');assert.equal(fs.existsSync(o.cwd+'/blocked'),false);assert.match(fs.readFileSync(o.stderr,'utf8'),/resource limit/);});
test('an excessive RSS sample terminates a live child above its declared bound',async t=>{const o=options(t,['-e','setInterval(()=>{},1000)'],{maxRssBytes:1024});const r=await watched(o);assert.equal(r.reason,'RSS_LIMIT');assert.equal(r.signal,'SIGKILL');assert.equal(r.confirmedExit,true);});
test('RSS monitor denial fails closed and reaps its child',async t=>{
    const o=options(t,['-e','setInterval(()=>{},1000)'],{},()=>{
        throw Object.assign(new Error('RSS sampler denied'),{code:'EPERM'});
    });
    const r=await watched(o);
    assert.equal(r.reason,'MONITOR_FAILURE');
    assert.match(r.monitorError,/RSS sampler denied/);
    assert.equal(r.signal,'SIGKILL');
    assert.equal(r.confirmedExit,true);
});
