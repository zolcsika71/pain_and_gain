import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {runResourceGate} from './fixtures/replay-review-m2f-process.js';

const workerSource = `
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
const [phase, schema] = process.argv.slice(2);
const roots = process.argv.slice(-2);
const files = roots.map(root => path.join(root, 'payload.txt'));
if (phase === 'generate') {
    for (const file of files) fs.writeFileSync(file, 'fixture', {flag: 'wx'});
} else {
    for (const file of files) assert.equal(fs.readFileSync(file, 'utf8'), 'fixture');
}
if (phase === 'preservation') assert.notEqual(schema, '2', 'preservation failed');
console.log(JSON.stringify({phase, maxRssBytes: process.resourceUsage().maxRSS * 1024}));
`;

const scenarios = [
    {name: 'successful preservation removes only the two fixture roots', milestone: 'm2f', schema: 1, disposed: true},
    {name: 'failed preservation keeps the fixture roots and failure receipts', milestone: 'm2g', schema: 2, R: 128},
    {name: 'explicit retention keeps original fixture identities on success', milestone: 'm2h', schema: 1, R: 1000, F: 8, retain: true},
    {name: 'an interrupted test keeps its fixtures even when the last worker succeeds', milestone: 'm2h', schema: 1, R: 128, F: 3, abort: true},
];

for (const {name, milestone, schema, R, F, disposed, retain, abort} of scenarios) {
    test(name, async t => {
        const scratch = fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()), 'pain-gain-gate-teardown-test-'));
        const originalTmp = process.env.TMPDIR;
        const originalRetention = process.env.PAIN_GAIN_RETAIN_RESOURCE_FIXTURES;
        t.after(() => {
            if (originalTmp === undefined) delete process.env.TMPDIR;
            else process.env.TMPDIR = originalTmp;
            if (originalRetention === undefined) delete process.env.PAIN_GAIN_RETAIN_RESOURCE_FIXTURES;
            else process.env.PAIN_GAIN_RETAIN_RESOURCE_FIXTURES = originalRetention;
            fs.rmSync(scratch, {recursive: true});
        });
        process.env.TMPDIR = scratch;
        if (retain) process.env.PAIN_GAIN_RETAIN_RESOURCE_FIXTURES = '1';
        else delete process.env.PAIN_GAIN_RETAIN_RESOURCE_FIXTURES;

        const worker = path.join(scratch, 'worker.mjs');
        fs.writeFileSync(worker, workerSource);
        const controller = new AbortController();
        let roots, receipts, originalInodes;
        const context = {
            signal: controller.signal,
            diagnostic(message) {
                const record = JSON.parse(message);
                if (!record.roots) return;
                ({roots, receipts} = record);
                originalInodes = roots.map(root => fs.lstatSync(root).ino);
                if (abort) controller.abort();
            },
        };
        const run = runResourceGate(context, {milestone, worker, schema, R, F});
        if (schema === 2) await assert.rejects(run, /Worker exit 1/);
        else await run;

        const readReceipt = name => JSON.parse(fs.readFileSync(path.join(receipts, name), 'utf8'));
        for (const phase of ['generation', 'operations']) assert.equal(readReceipt(phase + '.process.json').code, 0);
        const preservation = readReceipt('preservation.process.json');
        assert.equal(preservation.code, schema === 2 ? 1 : 0);
        assert.equal(preservation.unreaped, false);
        assert.deepEqual(preservation.args.slice(3, -3), [schema, R, F].filter(value => value !== undefined).map(String));
        assert.equal(fs.existsSync(path.join(receipts, 'preservation.json')), schema !== 2);
        if (disposed) {
            assert.deepEqual(readReceipt('disposal-intent.json').roots.map(root => root.ino), originalInodes);
            assert.deepEqual(readReceipt('disposal-complete.json').roots, roots);
            assert.ok(roots.every(root => !fs.existsSync(root)));
        } else {
            assert.ok(!fs.existsSync(path.join(receipts, 'disposal-intent.json')));
            assert.deepEqual(roots.map(root => fs.lstatSync(root).ino), originalInodes);
            for (const root of roots) assert.equal(fs.readFileSync(path.join(root, 'payload.txt'), 'utf8'), 'fixture');
        }
        assert.equal(fs.readFileSync(worker, 'utf8'), workerSource);
    });
}
