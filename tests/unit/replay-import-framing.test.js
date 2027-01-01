import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {cacheFrame, log, frames, fixture, replayId, buildId} from '../fixtures/replay-import-command-fixture.js';
import {parseCacheEntry, parseScoreCacheEntry} from '../../tools/replay-logs.js';

for (const tick of [1, 2, 3, 100, 101, 200, 201]) {
    test(`synthetic log framing binds the default endpoint to tick ${tick}`, () => {
        const value = log({tick});
        const parsed = parseCacheEntry(cacheFrame(value));
        assert.equal(parsed.kind, 'log', parsed.message);
        assert.equal(parsed.key, `1/0/https://arena.screeps.com/api/game/${replayId}/log/${tick}`);
        assert.equal(parsed.fingerprint, createHash('sha256').update(JSON.stringify(value)).digest('hex'));
        assert.equal(parsed.buildId, buildId);
        assert.deepEqual(parsed.diagnosticCoverage.completeTicks, [tick]);
    });
}

test('synthetic multi-tick framing uses the last tick without rewriting console lines', () => {
    const value = {...log(), ...log({tick:2}), ...log({tick:3})};
    const parsed = parseCacheEntry(cacheFrame(value));
    assert.equal(parsed.kind, 'log', parsed.message);
    assert.ok(parsed.key.endsWith('/log/3'));
    assert.equal(parsed.fingerprint, createHash('sha256').update(JSON.stringify(value)).digest('hex'));
    assert.deepEqual(parsed.diagnosticCoverage.completeTicks, [1, 2, 3]);
});

for (const [type, options] of [
    ['map-state', {game:false, diagnostics:false}],
    ['game-state', {map:false, diagnostics:false}],
    ['runtime-cpu', {map:false, game:false}],
]) {
    test(`explicit synthetic endpoint preserves out-of-chunk ${type} rejection`, () => {
        const value = log({tick:2, ...options});
        assert.equal(parseCacheEntry(cacheFrame(value)).kind, 'log');
        const parsed = parseCacheEntry(cacheFrame(value, {time:1}));
        assert.equal(parsed.kind, 'malformed');
        assert.match(parsed.message, new RegExp(`Out-of-chunk ${type} entry`));
    });
}

test('synthetic framing cannot repair a cross-chunk body or a mismatched record tick', () => {
    const cross = {...log({tick:100}), ...log({tick:101})};
    const parsed = parseCacheEntry(cacheFrame(cross));
    assert.equal(parsed.kind, 'malformed');
    assert.match(parsed.message, /Out-of-chunk map-state entry 100:1.*\/log\/101/);
    const mismatch = {2:log({tick:3})[3]};
    const bad = parseCacheEntry(cacheFrame(mismatch));
    assert.equal(bad.kind, 'malformed');
    assert.match(bad.message, /Out-of-chunk map-state entry 2:1.*\/log\/2/);
});

test('synthetic framing retains raw-buffer defaults and explicit endpoint overrides', () => {
    const body = Buffer.from(JSON.stringify(log({tick:2})));
    const bad = parseCacheEntry(cacheFrame(body));
    assert.equal(bad.kind, 'malformed');
    assert.match(bad.message, /Out-of-chunk map-state.*\/log\/1/);
    assert.equal(parseCacheEntry(cacheFrame(body, {time:2})).kind, 'log');
    const value = log({tick:2});
    assert.deepEqual(cacheFrame(value, {time:100}), cacheFrame(body, {time:100}));
});

test('synthetic framing reaches diagnostic schema and provenance checks at later ticks', () => {
    const value = log({tick:2, map:false, game:false});
    const lines = value[2].split('\n').map(JSON.parse);
    lines[0].recordId = 'wrong';
    value[2] = lines.map(x => JSON.stringify(x)).join('\n');
    const bad = parseCacheEntry(cacheFrame(value));
    assert.equal(bad.kind, 'malformed');
    assert.match(bad.message, /Invalid runtime-cpu/);
    const identity = log({tick:2});
    identity[2] = identity[2].split('\n').map(line => JSON.stringify({...JSON.parse(line), replayId:'c'.repeat(24)})).join('\n');
    assert.match(parseCacheEntry(cacheFrame(identity)).message, /Conflicting declared replay identity/);
});

test('synthetic score, first-tick and ordinary-console framing remain byte-identical', () => {
    assert.deepEqual(cacheFrame(log()), cacheFrame(log(), {time:1}));
    assert.deepEqual(cacheFrame({note:'ordinary console'}), cacheFrame({note:'ordinary console'}, {time:1}));
    for (const time of [undefined, 2, null]) {
        const value = time === null ? {_id:replayId, players:['ours','other']} : frames();
        const options = {collection:'score', ...(time === undefined ? {} : {time})};
        assert.deepEqual(cacheFrame(value, options), cacheFrame(value, {...options, time:time === undefined ? 1 : time}));
        assert.equal(parseScoreCacheEntry(cacheFrame(value, options)).kind, 'score-source');
    }
});

test('synthetic writer and direct framing share the same tick-consistent bytes', async t => {
    const f = await fixture(t), value = log({tick:3});
    const input = f.write('later', value);
    const bytes = fs.readFileSync(path.join(input.sourceRoot, input.sourceFile));
    assert.deepEqual(bytes, cacheFrame(value, {time:3}));
    assert.equal(parseCacheEntry(bytes).kind, 'log');
});
