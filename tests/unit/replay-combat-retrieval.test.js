import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { spawnSync } from 'node:child_process';
import { evidenceTemp, disposeFixture } from '../fixtures/qualification-evidence.js';
import { requestPlan, validateResponse } from '../../tools/retrieve-match.js';
import { sha256 } from '../../tools/replay-logs.js';
import * as combat from '../../tools/replay-combat.js';

const replayId = 'c'.repeat(24), buildId = 'd'.repeat(64);
const accountId = 'a'.repeat(24), opponentId = 'b'.repeat(24);
const codeId = '1'.repeat(24), otherCode = '2'.repeat(24);
const time = '2026-10-10T00:00:00.000Z';
const success = 'retrieved-all-planned-responses';
const domain = 'explicit-match-http-v1-url-and-body-sha256';

function inputs() {
    // Reversed usersCode order. Commands 1 and 2 correspond to frames 1 and 2.
    const metadata = { ok: 1, game: { _id: replayId, user: accountId,
        users: [{ _id: accountId, username: 'local' }, { _id: opponentId, username: 'other' }],
        codes: [{ _id: codeId, user: accountId, version: 1 },
            { _id: otherCode, user: opponentId, version: 2 }],
        game: { _id: replayId, usersCode: [otherCode, codeId], firstPlayerIndex: 1,
            status: 'finished', hasReplay: true, meta: { ticks: 3 } } } };
    const flag = { id: 'flag', x: 5, y: 5, effectType: 'attack', scorePerTick: 3 };
    const map = { arena: { name: 'Pain and Gain', season: '4', level: 1, ticksLimit: 2000 },
        terrain: { width: 100, height: 100, rows: Array.from({ length: 100 }, () => Array(100).fill(0)) },
        objects: [{ ...flag, type: 'ScoreFlag' }] };
    const frames = [0, 1, 2, 3].map(gameTime => ({ gameTime, objects: [
        { _id: 'us', type: 'creep', prototypeName: 'Creep', user: 'player1', x: 10 + gameTime, y: 10, hits: 100, actionLog: {} },
        { _id: 'them', type: 'creep', prototypeName: 'Creep', user: 'player2', x: 13, y: 11, hits: 100, actionLog: {} },
        { _id: 'flag', type: 'flag', prototypeName: 'ScoreFlag', x: 5, y: 5, user: 'player1', scorePerTick: 3 },
    ] }));
    const log = { 1: [{ type: 'map-state', formatVersion: 1, tick: 1, phase: 'before-actions', buildId, map }], 2: [] };
    for (const tick of [1, 2]) {
        log[tick].push({ type: 'game-state', tick, phase: 'before-actions', buildId, selectedFlagId: 'flag',
            flags: [{ ...flag, owner: 'me' }], creeps: frames[tick].objects.slice(0, 2).map(c => ({
                id: c._id, x: c.x, y: c.y, hits: 100, hitsMax: 100, my: c._id === 'us',
                fatigue: 0, activeBodyParts: { ranged_attack: 1 },
            })) });
    }
    const base = { tick: 1, buildId, formatVersion: 1 };
    for (const [sequence, channel] of ['movement', 'healing', 'combat'].entries()) {
        log[1].push({ ...base, type: 'action-decision', sequence, recordId: '1:' + sequence,
            decisionId: '1:' + sequence, actorId: 'us', phase: sequence ? 'tactics' : 'movement',
            channel, outcome: 'no-action', reason: 'fixture', actions: [] });
    }
    log[1].push({ ...base, type: 'evidence-coverage', sequence: 3, recordId: '1:3', phase: 'after-actions',
        firstSequence: 0, lastSequence: 2, recordCount: 3, closed: true,
        coveredTypes: ['membership-baseline', 'membership-change', 'action-decision', 'action-attempt'],
        counts: { 'membership-baseline': 0, 'membership-change': 0, 'action-decision': 3,
            'action-attempt': 0, 'movement-decisions': 1, 'healing-decisions': 1, 'combat-decisions': 1 } });
    return { metadata, frames, log };
}

// Construct the wire format independently of the offline reader. Never open a session.
function fixture(t, { edit = () => {}, change = () => {}, encode = (_, body) => body } = {}) {
    const root = evidenceTemp(path.join(fs.realpathSync(os.tmpdir()), 'combat-http-'));
    t.after(() => disposeFixture(root, { recursive: true, force: true }));
    for (const name of ['bodies', 'receipts']) fs.mkdirSync(path.join(root, name));
    const data = inputs();
    edit(data);
    const { metadata, frames, log } = data;
    const authenticated = { id: accountId, username: 'local' };
    const expected = { matchId: replayId, account: 'local', codeId, codeVersion: 1 };
    const plan = requestPlan(metadata.game.game.meta.ticks), requests = {};
    for (const [index, spec] of plan.entries()) {
        const url = 'https://arena.screeps.com/api/game/' + replayId + spec.suffix;
        const first = spec.end ? Math.floor((spec.end - 1) / 100) * 100 + 1 : 0;
        const payload = spec.kind === 'metadata' ? metadata : spec.kind === 'replay' ?
            frames.slice(first, spec.end + 1) : Object.fromEntries(Object.entries(log)
                .filter(([k]) => Number(k) >= first && Number(k) <= spec.end)
                .map(([k, lines]) => [k, lines.map(x => typeof x === 'string' ? x : JSON.stringify(x)).join('\n')]));
        const body = Buffer.from(encode(spec.key, JSON.stringify(payload)));
        const bodySha256 = sha256(body), bodyFile = 'bodies/' + bodySha256 + '.response';
        const validation = validateResponse(spec, body, 200, expected, authenticated);
        const fingerprint = sha256(domain + '\0' + url + '\0' + bodySha256);
        const pendingReceipt = { formatVersion: 1, method: 'GET', url, startedAt: time, completedAt: time,
            httpStatus: 200, bytes: body.length, bodySha256, bodyFile, fingerprint, fingerprintDomain: domain,
            representation: 'exact decoded HTTP response bytes', validation };
        const attempt = { id: 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeee' + index, startedAt: time,
            state: 'retained', pendingReceipt };
        fs.writeFileSync(path.join(root, bodyFile), body);
        requests[spec.key] = { spec, attempts: [attempt], success: true, conflict: false,
            fingerprints: [fingerprint], coverage: validation };
    }
    const logs = plan.filter(s => s.kind === 'log').map(s => requests[s.key].coverage);
    const distinct = select => [...new Set(logs.flatMap(select))];
    const ledger = { version: 1, expected, createdAt: time, plan, requests, maxAttempts: 3,
        outcome: success, runs: [{ startedAt: time, completedAt: time, outcome: success, refresh: false, authenticated }],
        runtimeEmissionCompleteness: 'unknown', managedAdmission: 'not-attempted', analysisAlignment: 'unassessed',
        identity: requests.metadata.coverage.identity,
        coverage: { requiredRequests: plan.length, successfulRequests: plan.length, unresolvedRequests: [],
            buildIds: distinct(l => l.buildIds), mapChecksums: distinct(l => l.mapChecksums),
            runtimeLabels: distinct(l => l.runtimeLabels).sort((a, b) => a - b),
            closedRuntimeLabels: distinct(l => l.diagnosticCoverage?.completeTicks),
            replaySegments: plan.filter(s => s.kind === 'replay')
                .flatMap(s => requests[s.key].coverage.coverage?.localSegments ?? []) } };
    const attempt = requests[plan.at(-1).key].attempts[0];
    change(ledger, attempt.pendingReceipt, attempt);
    for (const item of Object.values(requests)) for (const a of item.attempts) {
        fs.writeFileSync(path.join(root, 'receipts', a.id + '.json'), JSON.stringify(a.pendingReceipt));
    }
    const bytes = JSON.stringify(ledger);
    const file = path.join(root, 'ledger.json');
    fs.writeFileSync(file, bytes);
    const options = { file, ledgerSha256: sha256(bytes), replayId, accountId, opponentId, buildId,
        firstTick: 1, lastTick: 1, frameEnds: [0, 3] };
    return { root, options, receipt: attempt.pendingReceipt, id: attempt.id,
        run: overrides => combat.correlateRetrievedCombat({ ...options, ...overrides }) };
}

// Four successful GETs at milliseconds 1–4, followed by a resume without GETs.
function history(t, edit) {
    const at = ms => new Date(Date.parse(time) + ms).toISOString();
    return fixture(t, { change(job) {
        const [first] = job.runs;
        first.completedAt = at(4);
        const resume = { ...first, startedAt: at(6), completedAt: at(8) };
        job.runs.push(resume);
        for (const [i, spec] of job.plan.entries()) {
            const [attempt] = job.requests[spec.key].attempts;
            attempt.startedAt = at(i + 1);
            Object.assign(attempt.pendingReceipt, { startedAt: at(i + 1), completedAt: at(i + 1) });
        }
        edit(first, resume, at, job);
    } }).run;
}

for (const [label, edit, reason] of [
    ['completed run missing its final GET', (first, resume, at) => {
        first.completedAt = at(3);
        resume.startedAt = at(4);
    }, /request-time/],
    ['explicit partial run followed by completion', (first, resume, at) => {
        first.completedAt = at(3);
        first.outcome = 'partial';
        resume.startedAt = at(4);
    }, /job-runs/],
    ['empty completed first run', (first, resume, at) => {
        first.completedAt = at(0);
        resume.startedAt = at(1);
    }, /request-time/],
    ['later refresh without new attempts', (_, resume) => { resume.refresh = true; }, /job-runs/],
    ['later refresh sharing the final GET timestamp', (first, resume) => {
        resume.startedAt = first.completedAt;
        resume.refresh = true;
    }, /job-runs/],
    ['refresh after an ordinary resume', (_, resume, at, job) => {
        job.runs.push({ ...resume, startedAt: at(8), completedAt: at(9), refresh: true });
    }, /job-runs/],
    ['overlapping resume', (_, resume, at) => { resume.startedAt = at(3); }, /job-runs/],
    ['attempt before authentication run starts', (first, _, at) => { first.startedAt = at(2); }, /request-time/],
]) test('run history rejects ' + label, t => {
    assert.throws(history(t, edit), reason);
});

for (const refresh of [false, true]) {
    test('run history accepts consecutive no-op resumes after initial refresh=' + refresh, t => {
        const run = history(t, (first, resume, at, job) => {
            first.refresh = refresh;
            first.startedAt = at(1);
            resume.startedAt = first.completedAt;
            job.runs.push({ ...resume, startedAt: at(9), completedAt: at(10) });
        });
        const result = run();
        assert.equal(result.status, 'correlated');
        assert.equal(result.provenance.verifiedRequests, 4);
        assert.equal(result.provenance.responses.length, 4);
    });
}

test('retained HTTP provenance, reversed players, zero offset and explicit zero combat', t => {
    const { run, receipt } = fixture(t);
    const result = run();
    assert.equal(result.status, 'correlated', JSON.stringify([result.segments, result.ticks[0].issues]));
    assert.equal(result.ours, 'player1');
    assert.equal(result.provenance.kind, 'authenticated-http');
    assert.equal(result.provenance.fingerprintDomain, domain);
    assert.deepEqual(result.segments.filter(s => s.offset !== null).map(s => s.offset), [0]);
    assert.equal(result.summary.friendlyAttempts, 0);
    assert.deepEqual(result.ticks[0].markers, []);
    assert.equal(result.ticks[0].frames[0][0].httpFingerprint, receipt.fingerprint);
    assert.doesNotMatch(JSON.stringify(result), /cacheEntryFingerprint|scoreFingerprint|replay_logs|local|other/);
    assert.equal(JSON.stringify(run({ frameEnds: [3, 0] })), JSON.stringify(result));
});

for (const [label, edit, reason] of [
    ['missing closure', d => d.log[1].pop(), 'missing-action-closure'],
    ['missing final observation', d => delete d.log[2], 'no-aligned-frame-pair'],
    ['ambiguous offset', d => {
        for (const f of d.frames) f.objects[0].x = 11;
        d.log[2][0].creeps[0].x = 11;
    }, 'multiple-frame-pairs'],
]) test(label + ' earns no summary credit', t => {
    const result = fixture(t, { edit }).run();
    assert.equal(result.status, 'unresolved');
    assert.equal(result.summary.correlatedTicks, 0);
    assert.equal(result.ticks[0].issues[0].reason, reason);
    if (reason === 'multiple-frame-pairs') assert(result.segments.some(s => s.blockedBy.includes('multiple-offsets')));
});

test('friendly attack requires the pre-action occupant, linked call and result marker', t => {
    function attack({ log, frames }) {
        const d = log[1][4], closure = log[1][5];
        d.outcome = 'selected';
        const action = { actionId: '1:2#0', method: 'rangedAttack',
            target: { kind: 'creep', id: 'them', x: 13, y: 11 } };
        d.actions.push(action);
        log[1].splice(5, 0, { ...action, buildId, type: 'action-attempt', tick: 1, formatVersion: 1,
            actorId: 'us', channel: 'combat', phase: 'tactics', sequence: 3, decisionId: '1:2',
            recordId: '1:3', returnCode: 0 });
        Object.assign(closure, { sequence: 4, recordId: '1:4', recordCount: 4, lastSequence: 3 });
        closure.counts['action-attempt'] = 1;
        frames[2].objects[0].actionLog.rangedAttack = { x: 13, y: 11 };
        frames[2].objects[1].actionLog.attacked = { x: 11, y: 10 };
    }
    const result = fixture(t, { edit: attack }).run();
    assert.equal(result.summary.friendlyMatched, 1);
    assert.equal(result.ticks[0].markers[0].targetId, 'them');
    assert.equal(result.ticks[0].recipients.length, 1);
    const missing = fixture(t, { edit(d) {
        attack(d);
        d.frames[2].objects[0].actionLog = {};
        d.frames[2].objects[1].actionLog = {};
    } }).run();
    assert.equal(missing.ticks[0].calls[0].execution, 'unobserved');
    assert.equal(missing.summary.friendlyMatched, 0);
});

test('explicit identity, replay, build and bounded selection are mandatory', t => {
    const { run } = fixture(t);
    for (const options of [{ accountId: opponentId, opponentId: accountId }, { opponentId: 'f'.repeat(24) },
        { replayId: 'f'.repeat(24) }, { buildId: 'f'.repeat(64) }, { ledgerSha256: buildId },
        { frameEnds: [1] }, { frameEnds: [] }, { frameEnds: [3, 3] }, { frameEnds: [1, 2, 3, 4] },
        { lastTick: 3 }, { lastTick: 33 }, { firstTick: 0 }, { file: 'ledger.json' }]) {
        assert.throws(() => run(options), /selection|identity|mismatch|pin|coverage|window|expectations|incompatible/);
    }
    assert.equal(run({ frameEnds: [0] }).status, 'unresolved');
});

for (const [label, change, reason] of [
    ['swapped URL with fresh HTTP fingerprint', (j, r) => {
        r.url = r.url.replace('replay/3', 'log/3');
        r.fingerprint = sha256(domain + '\0' + r.url + '\0' + r.bodySha256);
        j.requests['replay-3'].fingerprints = [r.fingerprint];
    }, /receipt-integrity/],
    ['cache fingerprint substitution', (_, r) => { r.fingerprintDomain = 'replay-score-source-v1'; }, /receipt-integrity/],
    ['different HTTP status', (_, r) => { r.httpStatus = 206; }, /receipt-integrity/],
    ['non-GET response', (_, r) => { r.method = 'POST'; }, /receipt-integrity/],
    ['body traversal', (_, r) => { r.bodyFile = '../ledger.json'; }, /receipt-integrity/],
    ['length mismatch', (_, r) => { r.bytes++; }, /body-length/],
    ['oversized body', (_, r) => { r.bytes = 8 * 1024 * 1024 + 1; }, /receipt-integrity/],
    ['invalid calendar day', (_, r) => { r.completedAt = '2026-02-31T00:00:00.000Z'; }, /request-time/],
    ['completion outside authenticated run', (_, r) => { r.completedAt = '2026-10-10T00:00:00.001Z'; }, /request-time/],
    ['attempt after response', (_, r, a) => { a.startedAt = '2026-10-10T00:00:00.001Z'; }, /request-time/],
    ['reused request ID', (j, r, a) => { j.requests.metadata.attempts[0].id = a.id; }, /receipt-integrity|request-attempt/],
    ['unretained attempt', (_, r, a) => { a.state = 'pending'; }, /request-attempt/],
    ['conflicting responses', j => { j.requests['log-3'].conflict = true; }, /request-association/],
    ['extra endpoint', j => { j.requests.extra = { attempts: [] }; }, /request-plan/],
    ['incomplete plan', j => { j.plan.pop(); }, /request-plan/],
    ['missing authenticated identity', j => { delete j.runs[0].authenticated; }, /job-runs/],
    ['foreign authenticated ID', j => { j.runs[0].authenticated.id = opponentId; }, /job-runs/],
    ['foreign code version', j => { j.expected.codeVersion = 2; }, /response-validation/],
    ['foreign opponent code', j => { j.identity.players[1].version++; }, /response-validation|metadata-identity/],
    ['contradictory closure summary', j => { j.coverage.closedRuntimeLabels = []; }, /job-coverage/],
    ['contradictory segment summary', j => { j.coverage.replaySegments = []; }, /job-coverage/],
    ['rewritten receipt validation', (_, r) => { r.validation.frameValidation = 'invalid'; }, /response-validation/],
]) test('rejects re-pinned ' + label, t => {
    assert.throws(fixture(t, { change }).run, reason);
});

for (const [label, edit, reason] of [
    ['conflicting replay alias', d => { d.metadata.game.id = opponentId; }, /unknown-player-identity/],
    ['conflicting ownership', d => { d.metadata.currentUser = opponentId; }, /unknown-player-identity/],
    ['foreign frame', d => { d.frames[2].replayId = opponentId; }, /frame-shape/],
    ['contradictory game time', d => { d.frames[2].tick = 1; }, /frame-shape/],
    ['missing frame', d => { d.frames.pop(); }, /response-validation/],
    ['foreign build', d => { d.log[1][1].buildId = 'a'.repeat(64); }, /response-validation/],
    ['unbound map', d => { d.log[1].shift(); }, /job-coverage|missing-registration/],
    ['foreign map', d => { d.log[1][0].replayId = opponentId; }, /invalid-console/],
    ['foreign snapshot', d => { d.log[1][1].replayId = opponentId; }, /invalid-console/],
    ['foreign diagnostic', d => { d.log[1][3].replayId = opponentId; }, /invalid-console/],
    ['duplicate snapshot', d => { d.log[1].push(d.log[1][1]); }, /incompatible-log/],
    ['contradictory closure count', d => { d.log[1].at(-1).recordCount++; }, /invalid-console|invalid-coverage-count/],
    ['conflicting sequence', d => { d.log[1][3].sequence = 0; }, /invalid-console|incompatible-log/],
    ['excessive console line count', d => { d.log[1].push('\n'.repeat(39000)); }, /log-response-limit/],
    ['excessive object count', d => { d.frames[1].objects = Array(65).fill({}); }, /frame-shape/],
]) test('rejects fresh receipt and body hashes with ' + label, t => {
    assert.throws(fixture(t, { edit }).run, reason);
});

test('unique-key checks apply to decoded metadata, logs and frames', t => {
    for (const [key, token, replacement] of [
        ['metadata', '"ok":1', '"ok":0,"\\u006fk":1'],
        ['log-3', '{"1":', '{"1":"","1":'],
        ['replay-3', '"gameTime":1', '"gameTime":2,"gameTime":1'],
    ]) {
        const { run } = fixture(t, { encode: (k, b) => k === key ? b.replace(token, replacement) : b });
        assert.throws(run, /invalid-retrieval-input/);
    }
});

test('a summary, a damaged response, or a replaced immutable receipt cannot stand in for retained evidence', t => {
    const { root, run, id, receipt } = fixture(t);
    const file = path.join(root, receipt.bodyFile);
    const body = fs.readFileSync(file);
    fs.writeFileSync(file, Buffer.alloc(body.length));
    assert.throws(run, /body-integrity/);
    fs.unlinkSync(file);
    assert.throws(run, /missing-unsafe/);
    fs.symlinkSync(path.join(root, 'ledger.json'), file);
    assert.throws(run, /missing-unsafe/);
    fs.unlinkSync(file);
    fs.writeFileSync(file, body);
    const immutable = path.join(root, 'receipts', id + '.json');
    fs.writeFileSync(immutable, JSON.stringify({ ...receipt, bytes: 42 }));
    assert.throws(run, /receipt-integrity/);
    fs.unlinkSync(immutable);
    assert.throws(run, /missing-unsafe/);
});

test('CLI output excludes account names, raw console, file paths and parser text', t => {
    const { options: o } = fixture(t, { edit(d) { d.log[1].push('private-console-example'); } });
    function cli(pin) {
        return spawnSync(process.execPath, ['tools/replay-combat.js', '--retrieval', o.file,
            pin, replayId, '1', '1', accountId, opponentId, buildId, '0,3'], { encoding: 'utf8' });
    }
    const result = cli(o.ledgerSha256);
    assert.equal(result.status, 0);
    assert.doesNotMatch(result.stdout, /private-console-example|local|other|ledger\.json/);
    const bad = '{"private-parser-example"';
    fs.writeFileSync(o.file, bad);
    const error = cli(sha256(bad));
    assert.equal(error.status, 1);
    assert.equal(error.stderr, '');
    assert.deepEqual(JSON.parse(error.stdout), { status: 'unresolved', error: 'invalid-retrieval-input' });
});

test('enforce the evidence volume reserve before reading a ledger', t => {
    const { run } = fixture(t);
    t.mock.method(fs, 'statfsSync', () => ({ bavail: 99_999_999_999n, bsize: 1n }));
    assert.throws(run, /storage-reserve/);
});

test('out-of-window damage still invalidates the retained transport plan', t => {
    const { root, run, options } = fixture(t);
    const job = JSON.parse(fs.readFileSync(options.file));
    const unused = job.requests['replay-0'].attempts[0].pendingReceipt;
    fs.unlinkSync(path.join(root, unused.bodyFile));
    assert.throws(() => run({ frameEnds: [3] }), /missing-unsafe/);
});

test('escaped diagnostic names cannot hide malformed evidence, plain prose stays compatible', t => {
    const text = '{"\\u0074ype":"action-attempt",';
    const bad = fixture(t, { edit: d => d.log[1].push(text) });
    assert.throws(bad.run, /invalid-console/);
    const good = fixture(t, { edit: d => d.log[1].push('example ' + text, { type: 'future-format' }) });
    assert.equal(good.run().status, 'correlated');
});

test('command 100 requires observation 101 in the final short log chunk, independent of frame time', t => {
    const { run } = fixture(t, { edit(d) {
        d.metadata.game.game.meta.ticks = 101;
        const [map, state, ...actions] = d.log[1];
        const retime = item => ({ ...item, tick: 100, recordId: item.recordId.replace('1:', '100:'),
            decisionId: item.decisionId?.replace('1:', '100:') });
        d.log = { 1: [map], 100: [{ ...state, tick: 100 }, ...actions.map(retime)],
            101: [{ ...d.log[2][0], tick: 101 }] };
        const originals = d.frames;
        d.frames = Array.from({ length: 102 }, (_, gameTime) => ({
            ...originals[gameTime >= 99 ? gameTime - 98 : 0], gameTime,
        }));
    } });
    const result = run({ firstTick: 100, lastTick: 100, frameEnds: [100] });
    assert.equal(result.status, 'correlated');
    assert.deepEqual(result.provenance.responses.map(r => r.key), ['metadata', 'log-100', 'replay-100', 'log-101']);
    assert.deepEqual(result.ticks[0].frames.map(copies => copies[0].gameTime), [99, 100]);
    assert.equal(run({ firstTick: 100, lastTick: 100, frameEnds: [101] }).status, 'unresolved');
});
