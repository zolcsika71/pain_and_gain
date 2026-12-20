import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import fs from 'node:fs';
import {registerHooks} from 'node:module';
import path from 'node:path';
import {pathToFileURL} from 'node:url';

const fixtureSources = [
    'tests/fixtures/replay-combined-analysis-m2e-recipe.js',
    'tests/fixtures/replay-combined-analysis-m2e-definitions.js',
    'tests/fixtures/replay-combined-analysis-m2e-store.js'
];
const hash = bytes => createHash('sha256').update(bytes).digest('hex');

export async function loadFrozenGenerator(pins, receipts) {
    for (const name of fixtureSources) {
        const source = new URL('../../' + name, import.meta.url);
        assert.equal(hash(fs.readFileSync(source)), pins[name].sha256, name);
    }

    // Use the oracle's Git blob only for constructing its historical inputs.
    // The store and the operations under test still come from this checkout.
    const parser = pins['tools/replay-logs.js'];
    assert.match(parser.blob, /^[a-f0-9]{40}$/);
    const bytes = execFileSync('git', ['cat-file', 'blob', parser.blob], {
        cwd: new URL('../../', import.meta.url)
    });
    assert.equal(hash(bytes), parser.sha256, 'Frozen replay parser');
    const parserFile = path.join(fs.realpathSync(receipts), 'frozen-replay-parser.mjs');
    fs.writeFileSync(parserFile, bytes, {flag: 'wx'});

    // Import a fresh instance even if another test helper already loaded the store.
    const fixture = new URL('./replay-combined-analysis-m2e-store.js', import.meta.url);
    fixture.searchParams.set('parser', parser.sha256);
    const hook = registerHooks({
        resolve(specifier, context, nextResolve) {
            if (context.parentURL === fixture.href && specifier === '../../tools/replay-logs.js') {
                return nextResolve(pathToFileURL(parserFile).href, context);
            }
            return nextResolve(specifier, context);
        }
    });
    try {
        const {makeFixture} = await import(fixture.href);
        return makeFixture;
    } finally {
        hook.deregister();
    }
}
