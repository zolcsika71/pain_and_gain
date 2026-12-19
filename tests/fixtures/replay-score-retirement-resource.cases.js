// Registered by the single M2h feature entry point; no tests are filtered.
import test from 'node:test';
import {runResourceGate} from './replay-review-m2f-process.js';
for(const schema of [1,2])for(const R of [1,128,1000])for(const F of [3,8,128])test(`M2h ${schema} R=${R} F=${F} paired 10/1000 resource gate`,async t=>{
 const worker = new URL('./replay-score-retirement-m2h-worker.js', import.meta.url).pathname;
 await runResourceGate(t, {milestone: 'm2h', worker, schema, R, F});
});
