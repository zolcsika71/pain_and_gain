// Registered by the single M2h feature entry point; no tests are filtered.
import fs from 'node:fs';import os from 'node:os';import path from 'node:path';import test from 'node:test';
import {phase} from '../fixtures/replay-review-m2f-process.js';
for(const schema of [1,2])for(const R of [1,128,1000])for(const F of [3,8,128])test(`M2h ${schema} R=${R} F=${F} paired 10/1000 resource gate`,async t=>{
 const tmp=fs.realpathSync(os.tmpdir()),roots=[10,1000].map(()=>fs.mkdtempSync(path.join(tmp,'pain-gain-store-v3-fixture-'))),receipts=fs.mkdtempSync(path.join(tmp,'pain-gain-m2h-gate-'));
 t.diagnostic(JSON.stringify({schema,R,F,roots,receipts}));const worker=new URL('../fixtures/replay-score-retirement-m2h-worker.js',import.meta.url).pathname;
 for(const [name,deadline]of [['generate',60000],['operations',30000],['preservation',60000]])t.diagnostic(JSON.stringify(await phase(['--max-old-space-size=192',worker,name,String(schema),String(R),String(F),receipts,...roots],deadline,receipts,name==='generate'?'generation':name)));
});
