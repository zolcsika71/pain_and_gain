// Generated descriptor/transport qualification only; no client or network calls.
import test from 'node:test';
import assert from 'node:assert/strict';
import {diagnosticReviewWindows,diagnosticLogSpecs,diagnosticTransportLimits,
    validateDiagnosticTransport} from '../../tools/arena-evaluation-adapter.js';
import {requestPlan} from '../../tools/retrieve-match.js';

const transport=duration=>({terminalMetadata:{identity:{duration}},
    reviewWindows:diagnosticReviewWindows(duration),retries:0,
    requests:[{suffix:'',end:null,bytes:1},...diagnosticLogSpecs(duration).map(s=>({...s,bytes:1}))]});

test('every supported duration clips preterminal windows and deduplicates at most six native log descriptors',()=>{
    let maxLogs=0;
    for(let duration=2;duration<=2000;duration++){
        const windows=diagnosticReviewWindows(duration),specs=diagnosticLogSpecs(duration);
        assert.deepEqual(windows.opening,[1,Math.min(150,duration-1)]);
        assert.deepEqual(windows.tail,[Math.max(1,duration-50),duration-1]);
        assert.deepEqual(windows.middle,duration>151?[151,Math.min(400,duration-1)]:undefined);
        assert.equal(new Set(specs.map(s=>s.suffix)).size,specs.length);
        assert(specs.length<=6);maxLogs=Math.max(maxLogs,specs.length);
        const native=requestPlan(duration).filter(s=>s.kind==='log');
        for(const spec of specs)assert(native.some(n=>n.suffix===spec.suffix&&n.end===spec.end));
        const selected=new Set(Object.values(windows).flatMap(([a,b])=>Array.from({length:b-a+1},(_,i)=>a+i)));
        for(const tick of selected)assert.equal(specs.filter(s=>tick>=Math.floor((s.end-1)/100)*100+1&&tick<=s.end).length,1);
        for(const spec of specs)assert([...selected].some(tick=>tick>=Math.floor((spec.end-1)/100)*100+1&&tick<=spec.end));
        assert.deepEqual(validateDiagnosticTransport(transport(duration)),windows);
    }
    assert.equal(maxLogs,6);
});

for(const duration of [undefined,null,0,1,2001,-1,1.5,NaN,Infinity,'152',true])
test('invalid duration cannot choose diagnostic capture: '+String(duration),()=>{
    assert.throws(()=>diagnosticReviewWindows(duration),/diagnostic-duration/);
    assert.throws(()=>diagnosticLogSpecs(duration),/diagnostic-duration/);
});

const changes={
    'missing middle':t=>delete t.reviewWindows.middle,
    'extra window':t=>t.reviewWindows.extra=[401,402],
    'changed opening':t=>t.reviewWindows.opening[1]=149,
    'context counted as middle':t=>t.reviewWindows.middle[0]=150,
    'terminal selected':t=>t.reviewWindows.tail[1]=2000,
    'overlong middle':t=>t.reviewWindows.middle[1]=401,
    'retries':t=>t.retries=1,
    'missing retries':t=>delete t.retries,
    'missing descriptor':t=>t.requests.pop(),
    'extra descriptor':t=>t.requests.push({...t.requests.at(-1)}),
    'duplicate descriptor':t=>t.requests[2]={...t.requests[1]},
    'reordered descriptors':t=>[t.requests[1],t.requests[2]]=[t.requests[2],t.requests[1]],
    'wrong endpoint':t=>t.requests[1].suffix='/replay/100',
    'wrong native end':t=>t.requests[1].end=99,
    'metadata endpoint':t=>t.requests[0].suffix='/metadata',
    'metadata end':t=>t.requests[0].end=0,
    'oversized metadata':t=>t.requests[0].bytes=diagnosticTransportLimits.metadataBytes+1,
    'oversized log':t=>t.requests[1].bytes=diagnosticTransportLimits.responseBytes+1,
    'empty body':t=>t.requests[1].bytes=0,
    'negative bytes':t=>t.requests[1].bytes=-1,
    'fractional bytes':t=>t.requests[1].bytes=0.5,
    'missing bytes':t=>delete t.requests[1].bytes,
    'string bytes':t=>t.requests[1].bytes='1',
    'nonfinite bytes':t=>t.requests[1].bytes=Infinity,
};
for(const[name,change]of Object.entries(changes))test('diagnostic transport rejects '+name,()=>{
    const t=transport(2000);change(t);assert.throws(()=>validateDiagnosticTransport(t));
});
test('exact maximum body sizes meet the independently declared aggregate bound',()=>{
    const t=transport(1950);t.requests.forEach((r,i)=>r.bytes=i?8388608:1048576);
    assert.equal(t.requests.length,7);
    assert.equal(t.requests.reduce((n,r)=>n+r.bytes,0),51380224);
    validateDiagnosticTransport(t);
});
test('short completed game has no fabricated middle request',()=>{
    for(const duration of [2,100,150,151]){
        const t=transport(duration);assert(!Object.hasOwn(t.reviewWindows,'middle'));validateDiagnosticTransport(t);
        t.reviewWindows.middle=[151,151];assert.throws(()=>validateDiagnosticTransport(t),/diagnostic-window-binding/);
    }
});
