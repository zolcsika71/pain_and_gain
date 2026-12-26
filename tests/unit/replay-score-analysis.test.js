import * as evidence from '../fixtures/qualification-evidence.js';
import { correlateLoadedCombat, correlateReview } from '../../tools/replay-combat.js';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { Writable } from 'node:stream';
import test from 'node:test';
import { analyzeReplay, jsonReportChunks, parseReplayAnalysisArgs,
    writeJsonReport } from '../../tools/replay-analysis.js';
import {
    canonical,
    mapChecksum,
    parseDecodedConsoleJson,
    scoreSourceFingerprint,
    sha256,
    summarizeDiagnosticCoverage,
    validateScoreBody,
} from '../../tools/replay-logs.js';

const replayId = 'aaaaaaaaaaaaaaaaaaaaaaaa';
const buildId = 'b'.repeat(64);

function scoreItems(player1Score, player1Gain, player2Score, player2Gain) {
    return [
        { id: 'player1-score', name: 'Score', value: player1Score },
        { id: 'player1-gain', name: 'Gained this tick', value: player1Gain },
        { id: 'player2-score', name: 'Score', value: player2Score },
        { id: 'player2-gain', name: 'Gained this tick', value: player2Gain },
    ];
}

function replayObject(id, user, x, y = 10) {
    return { id, user, x, y, hits: 100, fatigue: 0 };
}

function scoreFrame(gameTime, values = [0, 0, 0, 0], options = {}) {
    return {
        gameTime,
        objects: options.objects ?? [replayObject('p1', 'player1', gameTime + 10),
            replayObject('p2', 'player2', gameTime + 20)],
        flags: options.flags ?? [{ id: 'flag', x: 5, y: 5, owner: 'me', scorePerTick: 3 }],
        ui: options.missingItems ? { version: 1, items: [] }
            : { version: options.uiVersion ?? 1, items: scoreItems(...values) },
        ...(options.marker === undefined ? {} : { marker: options.marker }),
    };
}

function productionFrame(gameTime, values = [0, 0, 0, 0], options = {}) {
    const objects = options.objects ?? [
        { _id: 'p1', prototypeName: 'Creep', type: 'creep', user: 'player1',
            x: gameTime + 10, y: 10, hits: 100, fatigue: 0 },
        { _id: 'p2', prototypeName: 'Creep', type: 'creep', user: 'player2',
            x: gameTime + 20, y: 10, hits: 100, fatigue: 0 },
        { _id: 'flag', prototypeName: 'ScoreFlag', type: 'flag', user: 'player1',
            x: 5, y: 5, scorePerTick: 3 },
    ];
    return { gameTime, objects,
        ...(options.flags === undefined ? {} : { flags: options.flags }),
        ui: { version: 1, items: scoreItems(...values) } };
}

function productionGameState(tick, frame, oursSlot = 'player1') {
    const creeps = new Map(frame.objects.filter(item => item.prototypeName === 'Creep')
        .map(object => [object._id, object]));
    const flags = new Map(frame.objects.filter(item => item.prototypeName === 'ScoreFlag')
        .map(flag => [flag._id, flag]));
    return { type: 'game-state', buildId, tick, phase: 'before-actions', selectedFlagId: 'flag',
        creeps: [...creeps.values()].map(object => ({
            id: object._id, my: object.user === oursSlot, x: object.x, y: object.y,
            hits: object.hits, hitsMax: 100, fatigue: object.fatigue, activeBodyParts: { move: 1 },
        })),
        flags: [...flags.values()].map(flag => ({
            id: flag._id, x: flag.x, y: flag.y, owner: 'me', scorePerTick: flag.scorePerTick,
            effectType: 'attack',
        })),
    };
}

function productionMetadata(ours = 'user-b') {
    return { game: { _id: replayId, user: ours,
        users: [{ _id: 'user-a', username: 'untrusted-a' },
            { _id: 'user-b', username: 'untrusted-b' }],
        codes: [{ _id: 'code-a', user: 'user-a', version: 1 },
            { _id: 'code-b', user: 'user-b', version: 1 }],
        game: { usersCode: ['code-a', 'code-b'], firstPlayerIndex: 0 },
    }, ok: 1 };
}

function gameState(tick, frame, oursSlot = 'player1', stateBuildId = buildId) {
    return {
        type: 'game-state', ...(stateBuildId === null ? {} : { buildId: stateBuildId }),
        tick, phase: 'before-actions', selectedFlagId: 'flag',
        creeps: frame.objects.map(object => ({ id: object.id, my: object.user === oursSlot,
            x: object.x, y: object.y, hits: object.hits, hitsMax: 100, fatigue: object.fatigue,
            activeBodyParts: { move: 1 } })),
        flags: frame.flags.map(flag => ({ ...flag, effectType: 'attack' })),
    };
}

function mapFixture() {
    return {
        arena: { name: 'Pain and Gain', season: '4', level: 1, ticksLimit: 2000 },
        terrain: { width: 100, height: 100,
            rows: Array.from({ length: 100 }, () => Array(100).fill(0)) },
        objects: [{ type: 'ScoreFlag', id: 'flag', x: 5, y: 5,
            effectType: 'attack', scorePerTick: 3 }],
    };
}

function actionDiagnostics(tick, actorId) {
    const target = { kind: 'creep', id: 'ally', x: 30, y: 10 };
    const movement = { type: 'action-decision', formatVersion: 1, buildId, tick, sequence: 0,
        recordId: `${tick}:0`, decisionId: `${tick}:0`, phase: 'movement', channel: 'movement',
        actorId, outcome: 'selected', reason: 'escort-approach',
        actions: [{ actionId: `${tick}:0#0`, method: 'moveTo', target }] };
    const attempt = { type: 'action-attempt', formatVersion: 1, buildId, tick, sequence: 1,
        recordId: `${tick}:1`, decisionId: `${tick}:0`, actionId: `${tick}:0#0`, phase: 'movement',
        channel: 'movement', actorId, method: 'moveTo', target, returnCode: 0 };
    const healing = { type: 'action-decision', formatVersion: 1, buildId, tick, sequence: 2,
        recordId: `${tick}:2`, decisionId: `${tick}:2`, phase: 'tactics', channel: 'healing',
        actorId, outcome: 'no-action', reason: 'no-injured-target-in-range', actions: [] };
    const combat = { type: 'action-decision', formatVersion: 1, buildId, tick, sequence: 3,
        recordId: `${tick}:3`, decisionId: `${tick}:3`, phase: 'tactics', channel: 'combat',
        actorId, outcome: 'no-action', reason: 'no-target-in-range', actions: [] };
    const coverage = { type: 'evidence-coverage', formatVersion: 1, buildId, tick, sequence: 4,
        recordId: `${tick}:4`, phase: 'after-actions', firstSequence: 0, lastSequence: 3,
        recordCount: 4, coveredTypes: ['membership-baseline', 'membership-change',
            'action-decision', 'action-attempt'],
        counts: { 'membership-baseline': 0, 'membership-change': 0, 'action-decision': 3,
            'action-attempt': 1, 'movement-decisions': 1, 'healing-decisions': 1,
            'combat-decisions': 1 }, closed: true };
    return [movement, attempt, healing, combat, coverage];
}

function rawCoverage(gameStates) {
    const ticks = gameStates.map(item => item.tick);
    const counts = new Map();
    for (const tick of ticks) counts.set(tick, (counts.get(tick) ?? 0) + 1);
    const firstTick = ticks.length ? Math.min(...ticks) : null;
    const lastTick = ticks.length ? Math.max(...ticks) : null;
    const gaps = [];
    if (firstTick !== null) for (let tick = firstTick; tick <= lastTick; tick++) {
        if (!counts.has(tick)) gaps.push(tick);
    }
    return { count: ticks.length, firstTick, lastTick,
        duplicates: [...counts].filter(([, count]) => count > 1).map(([tick]) => tick), gaps };
}

function workspace(t, { scoreSources = [], gameStates = [], diagnostics = [] } = {}) {
    const root = evidence.evidenceTemp(path.join(fs.realpathSync(os.tmpdir()), 'pain-gain-score-analysis-'));
    t.after(() => evidence.disposeFixture(root, { recursive: true, force: true }));
    const directory = path.join(root, 'replay_logs');
    fs.mkdirSync(directory);
    fs.mkdirSync(path.join(root, 'src/debug'), { recursive: true });
    fs.writeFileSync(path.join(root, 'src/debug/build-id.js'), `export const buildId = '${buildId}';\n`);
    const maps = [];
    const replays = [];
    const records = [];
    let mapId = null;
    if (gameStates.length || diagnostics.length) {
        const payload = mapFixture();
        mapId = mapChecksum(payload);
        const mapFile = 'pain_and_gain_map_2026-10-01T00-00-00-000Z.json';
        fs.writeFileSync(path.join(directory, mapFile), `${canonical({ ...payload, checksum: mapId })}\n`);
        maps.push({ id: mapId, checksum: mapId, file: mapFile, status: 'validated',
            registeredAt: '2026-10-01T00:00:00.000Z' });
        replays.push({ replayId, mapId, buildId, status: 'active',
            associatedAt: '2026-10-01T00:00:00.000Z', retiredFingerprints: [] });
        const lines = gameStates.map(item => JSON.stringify(item));
        const outputPath = `${replayId}.jsonl`;
        const content = `${lines.join('\n')}\n`;
        fs.writeFileSync(path.join(directory, outputPath), content);
        const fingerprint = sha256(`log:${content}:${diagnostics.map(canonical).join(':')}`);
        const wrappers = diagnostics.map((entry, index) => ({ key: `d:${index}`,
            raw: JSON.stringify(entry), type: entry.type, formatVersion: entry.formatVersion }));
        const diagnosticInputs = diagnostics.map((entry, index) => ({ entry, key: `d:${index}` }));
        records.push({ replayId, requestedTick: gameStates[0]?.tick ?? diagnostics[0]?.tick ?? null,
            sourceEntry: 'synthetic-log',
            sourceKey: `1/0/https://arena.screeps.com/api/game/${replayId}/log/1`, fingerprint,
            outputPath, outputFingerprint: sha256(content), mapId, mapChecksum: mapId, mapFile,
            buildId, importedAt: '2026-10-01T00:00:00.000Z', status: 'claim',
            coverage: rawCoverage(gameStates), diagnosticCoverage: summarizeDiagnosticCoverage(lines, diagnosticInputs),
            otherEntries: wrappers, reviews: {} });
    }
    const scoreRecords = scoreSources.map((input, index) => {
        const kind = input.kind ?? 'replay-frames';
        const body = Buffer.from(typeof input.body === 'string' ? input.body : JSON.stringify(input.body));
        const requestedGameTime = kind === 'game-metadata' ? null : input.requestedGameTime ?? index * 100;
        const requestUrl = kind === 'game-metadata' ? `https://arena.screeps.com/api/game/${replayId}` :
            `https://arena.screeps.com/api/game/${replayId}/replay/${requestedGameTime}`;
        const sourceKey = `1/0/${requestUrl}`;
        const responseFingerprint = sha256(body);
        const fingerprint = scoreSourceFingerprint(sourceKey, body);
        const outputPath = `replay-score-source-${replayId}-${fingerprint.slice(0, 12)}.response`;
        fs.writeFileSync(path.join(directory, outputPath), body);
        const summary = validateScoreBody(kind, body, responseFingerprint);
        return { formatVersion: 1, kind, replayId, requestedGameTime,
            sourceEntry: `synthetic-score-${index}`, sourceKey, requestUrl,
            cacheEntryFingerprint: sha256(`cache:${index}:${body.toString('hex')}`), responseFingerprint,
            fingerprint, outputPath, outputFingerprint: responseFingerprint, embeddedBuildId: null,
            mapId, coverage: summary.coverage, validation: summary.validation,
            importedAt: '2026-10-01T00:00:00.000Z', status: 'claim', reviews: {} };
    });
    const manifest = { version: 2, maps, replays, records, scoreRecords, retiredScoreSources: [] };
    fs.writeFileSync(path.join(directory, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`);
    return { root, directory, manifest, records, scoreRecords };
}

function combatInputs(t, requestedGameTime = 8) {
    const frames = [7, 8].map(time => productionFrame(time));
    for (const f of frames) for (const unit of f.objects.slice(0, 2)) unit.actionLog = {};
    for (const f of frames) f.objects[1].x = f.objects[0].x + 2;
    frames[1].objects[1].actionLog.rangedAttack = { x: 17, y: 10 };
    frames[1].objects[0].actionLog.attacked = { x: 19, y: 10 };
    const gameStates = frames.map((f, i) => productionGameState(i + 1, f));
    for (const s of gameStates) s.creeps[1].activeBodyParts.ranged_attack = 1;
    const fixture = workspace(t, { gameStates, diagnostics: actionDiagnostics(1, 'p1'),
        scoreSources: [{ kind: 'game-metadata', body: productionMetadata('user-a') },
            { body: frames, requestedGameTime }] });
    const load = name => ({ bytes: fs.readFileSync(path.join(fixture.directory, name)) });
    const [log] = fixture.records;
    const responseBytes = Buffer.from(JSON.stringify({
        1: [JSON.stringify(gameStates[0]), ...log.otherEntries.map(w => w.raw)].join('\n'),
        2: JSON.stringify(gameStates[1]),
    }));
    log.requestedTick = 2;
    log.sourceKey = log.sourceKey.replace(/1$/, '2');
    const parsed = parseDecodedConsoleJson(responseBytes, { key: log.sourceKey });
    assert.equal(parsed.kind, 'log');
    log.fingerprint = sha256(responseBytes);
    log.otherEntries = parsed.otherEntries;
    log.diagnosticCoverage = parsed.diagnosticCoverage;
    const options = { replayId, logicalManifest: fixture.manifest, firstTick: 1, lastTick: 1,
        fingerprints: [log.fingerprint], scoreFingerprints: fixture.scoreRecords.map(r => r.fingerprint),
        logEvidence: new Map([[log, { ...load(log.outputPath), responseBytes }]]),
        mapEvidence: { [log.mapFile]: load(log.mapFile) },
        sourceEvidence: new Map(fixture.scoreRecords.map(r => [r, load(r.outputPath)])) };
    return { options, log, fixture };
}

function replaceCombatScore(options, index, bytes) {
    const row = options.logicalManifest.scoreRecords[index];
    options.sourceEvidence.get(row).bytes = bytes;
    row.responseFingerprint = row.outputFingerprint = sha256(bytes);
    row.fingerprint = options.scoreFingerprints[index] = scoreSourceFingerprint(row.sourceKey, bytes);
    Object.assign(row, validateScoreBody(row.kind, bytes));
}

function replaceCombatConsole(options, log, bytes) {
    const parsed = parseDecodedConsoleJson(bytes, { key: log.sourceKey });
    assert.equal(parsed.kind, 'log', parsed.message);
    const jsonl = Buffer.from(parsed.gameState.join('\n') + '\n');
    log.fingerprint = options.fingerprints[0] = parsed.fingerprint;
    log.outputFingerprint = sha256(jsonl);
    log.otherEntries = parsed.otherEntries;
    log.diagnosticCoverage = parsed.diagnosticCoverage;
    log.coverage = parsed.coverage;
    options.logEvidence.set(log, { bytes: jsonl, responseBytes: bytes });
}

// Exercise the same selected observations through both adapters. Regenerate
// the source fingerprints so a stale digest cannot conceal the validation path.
for (const [name, mutate] of [
    ['frame time', (s, f) => { f.tick = 8; }],
    ['frame replay', (s, f) => { f.replayId = 'f'.repeat(24); }],
    ['frame creep replay', (s, f) => { f.creeps[0].replayId = 'f'.repeat(24); }],
    ['snapshot flag replay', s => { s.flags[0].replayId = 'f'.repeat(24); }],
    ['frame side', (s, f) => { f.creeps[0].my = false; }],
    ['snapshot side', s => { s.creeps[0].user = 'player2'; }],
    ['snapshot flag collision', s => { s.flags[0].id = 'p1'; }],
    ['snapshot flag alias', s => { s.flags[0]._id = 'other'; }],
    ['snapshot flag type', s => { s.flags[0].type = 'creep'; }],
    ['snapshot flag prototype', s => { s.flags[0].prototypeName = 'Creep'; }],
    ['snapshot flag with body', s => { s.flags[0].activeBodyParts = { move: 1 }; }],
    ['frame flag collision', (s, f) => { f.flags[0]._id = 'p1'; }],
    ['frame flag type', (s, f) => { f.flags[0].type = 'creep'; }],
    ['duplicate frame flag', (s, f) => f.flags.push({ ...f.flags[0] })],
    ['duplicate frame creep', (s, f) => f.creeps.push({ ...f.creeps[0] })],
]) {
    test(`loaded and projected observations reject ${name}`, t => {
        const { options, log, fixture } = combatInputs(t);
        const body = JSON.parse(options.logEvidence.get(log).responseBytes);
        const lines = body[1].split('\n');
        const states = [JSON.parse(lines[0]), JSON.parse(body[2])];
        const frames = JSON.parse(options.sourceEvidence.get(fixture.scoreRecords[1]).bytes)
            .map(({ gameTime, objects }) => ({ gameTime, tick: gameTime, replayId,
                creeps: objects.slice(0, 2).map(c => ({ ...c, id: c._id, my: c.user === 'player1' })),
                flags: objects.slice(2) }));
        const review = { replayId, buildId, selectedStates: states, selectedFrames: frames,
            selectedActions: lines.slice(1, -1).map(line => JSON.parse(line)),
            metadata: { ours: 'player1', opponent: 'player2', gameScalars: { _id: replayId } },
            inventory: ['', '/log/2', '/replay/8'].map(suffix => ({ suffix, fingerprint: sha256(suffix),
                key: '1/0/https://arena.screeps.com/api/game/' + replayId + suffix })),
            coverage: { completeDiagnosticTicks: 2, issues: [] } };
        function projected() {
            const file = path.join(fixture.root, 'review.json'), bytes = JSON.stringify(review);
            fs.writeFileSync(file, bytes);
            return correlateReview(file, sha256(bytes), replayId, 1, 1);
        }
        function loaded() {
            body[1] = [JSON.stringify(states[0]), ...lines.slice(1)].join('\n');
            replaceCombatConsole(options, log, Buffer.from(JSON.stringify(body)));
            replaceCombatScore(options, 1, Buffer.from(JSON.stringify(frames.map(({ creeps, flags, ...f }) =>
                ({ ...f, objects: [...creeps, ...flags] })))));
            return correlateLoadedCombat(options);
        }
        assert.equal(projected().status, 'correlated');
        assert.equal(loaded().status, 'correlated');
        mutate(states[0], frames[0]);
        for (const run of [projected, loaded]) {
            let report;
            try { report = run(); }
            catch (error) {
                assert.match(error.message, /incompatible-|invalid-frame|invalid-projection|frame-time|identity/);
                continue;
            }
            assert.equal(report.status, 'unresolved', run.name);
            assert.equal(report.summary.correlatedTicks, 0);
        }
    });
}

test('omitting the player on an unregistered body cannot disguise a missing roster entry', t => {
    const { options, fixture } = combatInputs(t);
    const frames = JSON.parse(options.sourceEvidence.get(fixture.scoreRecords[1]).bytes);
    frames[1].objects.push({ id: 'outside', x: 90, y: 90, body: [{ type: 'move', hits: 100 }] });
    replaceCombatScore(options, 1, Buffer.from(JSON.stringify(frames)));
    assert.equal(correlateLoadedCombat(options).status, 'unresolved');
});

test('consistent embedded and top-level flags can coexist, but cannot reuse a creep ID', t => {
    const { options, fixture } = combatInputs(t);
    const frames = JSON.parse(options.sourceEvidence.get(fixture.scoreRecords[1]).bytes);
    for (const f of frames) f.flags = [{ id: 'flag', x: 5, y: 5, scorePerTick: 3 }];
    replaceCombatScore(options, 1, Buffer.from(JSON.stringify(frames)));
    assert.equal(correlateLoadedCombat(options).status, 'correlated');
    frames[1].flags[0].id = frames[1].objects[2]._id = 'p1';
    replaceCombatScore(options, 1, Buffer.from(JSON.stringify(frames)));
    assert.equal(correlateLoadedCombat(options).status, 'unresolved');
});

for (const endpoint of [0, 1]) {
    test(`unregistered creep evidence without HP or action log at endpoint ${endpoint}`, t => {
        const { options, fixture } = combatInputs(t);
        const frames = JSON.parse(options.sourceEvidence.get(fixture.scoreRecords[1]).bytes);
        const extra = { id: 'outside', user: 'player2', x: 90, y: 90 };
        const objects = frames[endpoint].objects;
        for (const evidence of [{}, { hitsMax: 100 }, { fatigue: 0 }, { body: [{ type: 'move', hits: 100 }] },
            { activeBodyParts: { move: 1 } }]) {
            objects.push({ ...extra, ...evidence });
            replaceCombatScore(options, 1, Buffer.from(JSON.stringify(frames)));
            const report = correlateLoadedCombat(options);
            assert.equal(report.status, 'unresolved');
            assert.equal(report.summary.correlatedTicks, 0);
            objects.pop();
        }
    });
}

for (const where of ['envelope', 'wrapper', 'game']) {
    test(`loaded metadata checks explicit replayId on ${where}`, t => {
        const { options, fixture } = combatInputs(t);
        const meta = JSON.parse(options.sourceEvidence.get(fixture.scoreRecords[0]).bytes);
        const item = { envelope: meta, wrapper: meta.game, game: meta.game.game }[where];
        item.replayId = replayId;
        replaceCombatScore(options, 0, Buffer.from(JSON.stringify(meta)));
        assert.equal(correlateLoadedCombat(options).status, 'correlated');
        item.replayId = 'f'.repeat(24);
        replaceCombatScore(options, 0, Buffer.from(JSON.stringify(meta)));
        assert.throws(() => correlateLoadedCombat(options), /identity/);
    });
}

test('map-state replay identity is checked before extracting the map', t => {
    const { options, log } = combatInputs(t);
    const map = JSON.parse(options.mapEvidence[log.mapFile].bytes);
    delete map.checksum;
    const body = JSON.parse(options.logEvidence.get(log).responseBytes);
    const response = id => Buffer.from(JSON.stringify({ ...body, 1: body[1] + '\n' + JSON.stringify({
        type: 'map-state', formatVersion: 1, phase: 'before-actions', tick: 1, buildId, map, replayId: id }) }));
    replaceCombatConsole(options, log, response(replayId));
    assert.equal(correlateLoadedCombat(options).status, 'correlated');
    const bytes = response('f'.repeat(24));
    log.fingerprint = options.fingerprints[0] = sha256(bytes);
    options.logEvidence.get(log).responseBytes = bytes;
    assert.throws(() => correlateLoadedCombat(options), /log-response/);
    assert.equal(parseDecodedConsoleJson(bytes, { key: log.sourceKey }).kind, 'malformed');
});

for (const change of [{ status: 'invalid' }, { file: 'pain_and_gain_map_2026-10-02T00-00-00-000Z.json' }]) {
    test(`map registration checks every ${Object.keys(change)[0]} regardless of order`, t => {
        const { options, log } = combatInputs(t);
        const maps = options.logicalManifest.maps;
        if (change.file) options.mapEvidence[change.file] = options.mapEvidence[log.mapFile];
        maps.push({ ...maps[0] });
        assert.equal(correlateLoadedCombat(options).status, 'correlated');
        Object.assign(maps[1], change);
        for (let i = 0; i < 2; i++) {
            assert.throws(() => correlateLoadedCombat(options), /incompatible-log-evidence/);
            maps.reverse();
        }
    });
}

test('ordinary console prose can quote literal and escaped diagnostics', t => {
    const { options, log } = combatInputs(t);
    const body = JSON.parse(options.logEvidence.get(log).responseBytes);
    const examples = ['validation expected "type":"game-state" here',
        'trace: {"type":"action-attempt","tick":11}', 'trace: {"t\\u0079pe":"action-attempt","tick":11}'];
    body[1] += '\n' + examples.join('\n');
    replaceCombatConsole(options, log, Buffer.from(JSON.stringify(body)));
    assert.deepEqual(log.otherEntries.slice(-examples.length).map(w => w.raw), examples);
    assert.equal(correlateLoadedCombat(options).status, 'correlated');
});

test('malformed diagnostic recognition uses the outer object type', () => {
    const key = `1/0/https://arena.screeps.com/api/game/${replayId}/log/100`;
    const parse = line => parseDecodedConsoleJson(Buffer.from(JSON.stringify({ 1: line })), { key, uniqueKeys: true });
    assert.equal(parse('  {"detail":{"type":"future"},"t\\u0079pe":"game-state",').kind, 'malformed');
    for (const line of ['{trace} example {"type":"game-state"}',
        '{"type":"future","sample":{"type":"game-state"},']) {
        assert.equal(parse(line).kind, 'log');
    }
});

for (const reverse of [false, true]) {
    test(`conflicting registrations for one map reject in either order: reverse=${reverse}`, t => {
        const { options } = combatInputs(t);
        const maps = options.logicalManifest.maps;
        assert.equal(correlateLoadedCombat(options).status, 'correlated');
        maps.push({ ...maps[0] }); // Identical historical registrations are harmless.
        assert.equal(correlateLoadedCombat(options).status, 'correlated');
        maps[1] = { ...maps[0], file: 'other.json', checksum: 'a'.repeat(64) };
        if (reverse) maps.reverse();
        assert.throws(() => correlateLoadedCombat(options), /incompatible-log-evidence/);
    });
}

for (const endpoint of [0, 1]) {
    test(`untyped player-owned creep-like extras cannot escape the complete roster: endpoint=${endpoint}`, t => {
        const { options, fixture } = combatInputs(t);
        const frames = JSON.parse(options.sourceEvidence.get(fixture.scoreRecords[1]).bytes);
        for (const f of frames) for (const c of f.objects.slice(0, 2)) {
            c.id = c._id;
            delete c.type;
            delete c.prototypeName;
        }
        replaceCombatScore(options, 1, Buffer.from(JSON.stringify(frames)));
        assert.equal(correlateLoadedCombat(options).status, 'correlated');
        frames[endpoint].objects.push({ id: 'outside', user: 'player2', x: 90, y: 90, hits: 50, hitsMax: 100 });
        replaceCombatScore(options, 1, Buffer.from(JSON.stringify(frames)));
        const report = correlateLoadedCombat(options);
        assert.equal(report.status, 'unresolved');
        assert.equal(report.summary.correlatedTicks, 0);
    });
}

for (const identity of [{ type: 'flag' }, { prototypeName: 'ScoreFlag' }, { _id: 'foreign' }]) {
    test(`loaded snapshots reject contradictory creep identity ${JSON.stringify(identity)}`, t => {
        const { options, log } = combatInputs(t);
        const body = JSON.parse(options.logEvidence.get(log).responseBytes);
        const lines = body[1].split('\n');
        const state = JSON.parse(lines[0]);
        Object.assign(state.creeps[0], identity);
        lines[0] = JSON.stringify(state);
        body[1] = lines.join('\n');
        replaceCombatConsole(options, log, Buffer.from(JSON.stringify(body)));
        assert.throws(() => correlateLoadedCombat(options), /incompatible-log-evidence/);
    });
}

for (const type of ['map-state', 'flag-allocation']) {
    test(`every recognized retained ${type} obeys log chunk boundaries`, t => {
        const { options, log } = combatInputs(t);
        const map = JSON.parse(options.mapEvidence[log.mapFile].bytes);
        delete map.checksum;
        const entry = type === 'map-state' ? { type, formatVersion: 1, buildId, phase: 'before-actions', map }
            : { type, buildId, phase: 'before-actions', event: 'assign', reason: 'fixture', state: null };
        const key = log.sourceKey.replace(/\/log\/2$/, '/log/100');
        for (const [tick, end, valid] of [[1, 100, true], [100, 100, true], [101, 100, false],
            [0, 100, false], [101, 101, true], [100, 101, false]]) {
            const parsed = parseDecodedConsoleJson(Buffer.from(JSON.stringify({ [Math.max(1, tick)]:
                JSON.stringify({ ...entry, tick }) })), { key: key.replace(/100$/, String(end)) });
            assert.equal(parsed.kind, valid ? 'log' : 'malformed', `tick=${tick}, end=${end}`);
        }
        // A correctly bound response key cannot hide an out-of-chunk nested record.
        log.requestedTick = 100;
        log.sourceKey = key;
        const body = JSON.parse(options.logEvidence.get(log).responseBytes);
        body[1] += '\n' + JSON.stringify({ ...entry, tick: 101 });
        const bytes = Buffer.from(JSON.stringify(body));
        log.fingerprint = options.fingerprints[0] = sha256(bytes);
        options.logEvidence.get(log).responseBytes = bytes;
        assert.throws(() => correlateLoadedCombat(options), /log-request|log-response/);
    });
}

for (const type of ['game-state', 'map-state', 'flag-allocation', 'healer-escort', 'membership-baseline',
    'membership-change', 'action-decision', 'action-attempt', 'runtime-cpu', 'evidence-coverage']) {
    test(`malformed recognized ${type} cannot hide behind equivalent JSON escapes`, () => {
        const key = `1/0/https://arena.screeps.com/api/game/${replayId}/log/100`;
        const encode = s => [...s].map(c => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0')).join('');
        for (const [name, value] of [['type', type], ['t\\u0079pe', type], [encode('type'), encode(type)]]) {
            for (const uniqueKeys of [false, true]) {
                const bytes = Buffer.from(JSON.stringify({ 1: `{"${name}":"${value}",` }));
                assert.equal(parseDecodedConsoleJson(bytes, { key, uniqueKeys }).kind, 'malformed');
            }
        }
        for (const line of ['ordinary output', '{"t\\u0079pe":"future-record",',
            JSON.stringify('example: {"type":"action-attempt",')]) {
            const parsed = parseDecodedConsoleJson(Buffer.from(JSON.stringify({ 1: line })), { key });
            assert.equal(parsed.kind, 'log');
            assert.equal(parsed.otherEntries[0].raw, line);
        }
    });
}

test('equivalent escaped diagnostic names and values preserve validated loaded combat', t => {
    const { options, log } = combatInputs(t);
    const original = correlateLoadedCombat(options);
    const body = JSON.parse(options.logEvidence.get(log).responseBytes);
    for (const key of Object.keys(body)) body[key] = body[key].replaceAll('"type":', '"t\\u0079pe":')
        .replaceAll('"action-attempt"', '"action-\\u0061ttempt"');
    replaceCombatConsole(options, log, Buffer.from(JSON.stringify(body)));
    const encoded = correlateLoadedCombat(options);
    assert.equal(encoded.status, 'correlated');
    assert.equal(encoded.provenance.kind, 'verified-responses');
    assert.deepEqual(encoded.summary, original.summary);
});

test('all recognized diagnostic types use the same chunk gate; unknown records keep compatibility', t => {
    const { options, log } = combatInputs(t);
    const body = JSON.parse(options.logEvidence.get(log).responseBytes);
    const records = body[1].split('\n').map(line => JSON.parse(line));
    const key = log.sourceKey.replace(/2$/, '100');
    for (const entry of records) {
        for (const tick of [1, 100, 101]) {
            const raw = JSON.stringify({ ...entry, tick }).replaceAll('"1:', `"${tick}:`);
            const parsed = parseDecodedConsoleJson(Buffer.from(JSON.stringify({ 1: raw })), { key });
            if (tick === 101) {
                assert.equal(parsed.kind, 'malformed');
                assert.match(parsed.message, /Out-of-chunk/);
            } else assert.equal(parsed.kind, 'log', parsed.message);
        }
    }
    for (const type of ['future-record', undefined]) {
        const parsed = parseDecodedConsoleJson(Buffer.from(JSON.stringify({ 1: JSON.stringify({ type, tick: 101 }) })),
            { key });
        assert.equal(parsed.kind, 'log');
    }
});

for (const [objectIndex, role] of [[1, 'shooter'], [0, 'target']]) {
    test(`combat rejects an explicit non-creep ${role} with a matching snapshot ID`, t => {
        const { options, fixture } = combatInputs(t);
        const frames = JSON.parse(options.sourceEvidence.get(fixture.scoreRecords[1]).bytes);
        for (const f of frames) Object.assign(f.objects[objectIndex], { prototypeName: 'ScoreFlag', type: 'flag' });
        replaceCombatScore(options, 1, Buffer.from(JSON.stringify(frames)));
        const report = correlateLoadedCombat(options);
        assert.equal(report.status, 'unresolved');
        assert.equal(report.summary.enemy.rangedAttack, 0);
    });
}

test('registered map rejects invalid UTF-8 even when replacement decoding matches the checksum', t => {
    const { options, log } = combatInputs(t);
    const manifest = options.logicalManifest;
    const evidence = options.mapEvidence[log.mapFile];
    const map = JSON.parse(evidence.bytes);
    map.arena.season = '\uFFFD';
    const checksum = mapChecksum(map);
    map.checksum = log.mapId = log.mapChecksum = checksum;
    manifest.maps[0].id = manifest.maps[0].checksum = manifest.replays[0].mapId = checksum;
    for (const row of manifest.scoreRecords) row.mapId = checksum;
    const valid = Buffer.from(JSON.stringify(map));
    evidence.bytes = valid;
    assert.equal(correlateLoadedCombat(options).status, 'correlated');
    const i = valid.indexOf('\uFFFD');
    assert(i >= 0);
    evidence.bytes = Buffer.concat([valid.subarray(0, i), Buffer.from([255]), valid.subarray(i + 3)]);
    assert.throws(() => correlateLoadedCombat(options), /incompatible-log-evidence/);
});

test('combat rejects unsupported manifest versions', t => {
    const { options } = combatInputs(t);
    options.logicalManifest.version = 99;
    assert.throws(() => correlateLoadedCombat(options), /manifest-version/);
});

test('conflicting rangedAttack keys are rejected even when one uses a JSON escape', t => {
    const { options, fixture } = combatInputs(t);
    const raw = options.sourceEvidence.get(fixture.scoreRecords[1]).bytes.toString();
    const bad = raw.replace('"rangedAttack":', '"rangedAttac\\u006b":{"x":99,"y":99},"rangedAttack":');
    assert.deepEqual(JSON.parse(bad), JSON.parse(raw));
    assert.notEqual(bad, raw);
    replaceCombatScore(options, 1, Buffer.from(bad));
    assert.throws(() => correlateLoadedCombat(options), /duplicate-json-key/);
});

test('conflicting keys in a console attempt are rejected before closure reconstruction', t => {
    const { options, log } = combatInputs(t);
    const body = JSON.parse(options.logEvidence.get(log).responseBytes);
    body[1] = body[1].replace('"returnCode":0', '"returnCode":-9,"returnCode":0');
    replaceCombatConsole(options, log, Buffer.from(JSON.stringify(body)));
    assert.throws(() => correlateLoadedCombat(options), /duplicate-json-key/);
});

for (const type of ['strategy-note', 'future-diagnostic']) {
    test(`ordinary ${type} records do not change closure counts`, t => {
        const { options, log } = combatInputs(t);
        const body = JSON.parse(options.logEvidence.get(log).responseBytes);
        body[1] += '\n' + JSON.stringify({ type, tick: 1, recordId: 'note-1' });
        replaceCombatConsole(options, log, Buffer.from(JSON.stringify(body)));
        assert.equal(log.otherEntries.at(-1).type, undefined);
        const result = correlateLoadedCombat(options);
        assert.equal(result.status, 'correlated');
        assert.equal(result.provenance.kind, 'verified-responses');
    });
}

test('only a verified complete zero-action closure supports correlation with no owned actors', t => {
    const { options, log, fixture } = combatInputs(t);
    const frames = JSON.parse(options.sourceEvidence.get(fixture.scoreRecords[1]).bytes);
    for (const f of frames) {
        f.objects.shift();
        f.objects[0].actionLog = {};
    }
    replaceCombatScore(options, 1, Buffer.from(JSON.stringify(frames)));
    const body = JSON.parse(options.logEvidence.get(log).responseBytes);
    for (const k of ['1', '2']) {
        const state = JSON.parse(body[k].split('\n')[0]);
        state.creeps.shift();
        body[k] = JSON.stringify(state);
    }
    const closure = actionDiagnostics(1, 'p1').at(-1);
    const zero = { ...closure, sequence: 0, recordId: '1:0', recordCount: 0,
        firstSequence: null, lastSequence: null, counts: Object.fromEntries(Object.keys(closure.counts).map(k => [k, 0])) };
    const withClosure = { ...body, 1: body[1] + '\n' + JSON.stringify(zero) };
    replaceCombatConsole(options, log, Buffer.from(JSON.stringify(withClosure)));
    const ok = correlateLoadedCombat(options);
    assert.equal(ok.status, 'correlated');
    assert.equal(ok.provenance.kind, 'verified-responses');
    assert.deepEqual(ok.ticks[0].calls, []);
    replaceCombatConsole(options, log, Buffer.from(JSON.stringify(body)));
    const missing = correlateLoadedCombat(options);
    assert.equal(missing.provenance.kind, 'verified-responses');
    assert.equal(missing.status, 'unresolved');
    assert.deepEqual(missing.ticks[0].issues, [{ reason: 'missing-action-closure' }]);
});

test('combat uses validated raw source identities, nested metadata, log closures and native _id', t => {
    const { options, log, fixture } = combatInputs(t);
    const result = correlateLoadedCombat(options);
    assert.equal(result.status, 'correlated');
    assert.equal(result.provenance.kind, 'verified-responses');
    assert.equal(result.segments[0].offset, -6);
    assert.equal(result.ticks[0].calls[0].scheduling, 'accepted');
    assert.equal(result.summary.enemy.rangedAttack, 1);
    assert.equal(result.ticks[0].markers[0].targetId, 'p1');
    assert.equal(result.ticks[0].changes[0].hpDelta, 0);
    const unsafe = new Map([[log, { bytes: Buffer.from('{"tick":9999999999999}\n') }]]);
    assert.throws(() => correlateLoadedCombat({ ...options, logEvidence: unsafe }), /log-shape-limit/);
    const frameRecord = fixture.scoreRecords[1];
    options.sourceEvidence.get(frameRecord).bytes[0] ^= 1;
    assert.throws(() => correlateLoadedCombat(options), /invalid-score-source/);
    assert.throws(() => correlateLoadedCombat({ ...options, replayId: '4'.repeat(24) }), /nonunique-source/);
});

for (const end of [0, 7, 101, 99999]) {
    test(`combat rejects frames 7 and 8 under replay/${end}`, t => {
        const { options } = combatInputs(t, end);
        assert.throws(() => correlateLoadedCombat(options), /frame-request/);
    });
}

for (const index of [0, 1]) {
    test(`combat rejects malformed UTF-8 despite matching source hashes and summary ${index}`, t => {
        const { options, fixture } = combatInputs(t);
        const row = fixture.scoreRecords[index];
        const bytes = options.sourceEvidence.get(row).bytes;
        const at = bytes.indexOf(index ? 'Score' : 'untrusted-a');
        assert(at > 0);
        bytes[at] = 255;
        row.responseFingerprint = row.outputFingerprint = sha256(bytes);
        row.fingerprint = options.scoreFingerprints[index] = scoreSourceFingerprint(row.sourceKey, bytes);
        Object.assign(row, validateScoreBody(row.kind, bytes));
        assert.equal(row.validation.json, 'malformed');
        assert.throws(() => correlateLoadedCombat(options), /invalid-score-source/);
    });
}

test('combat binds each diagnostic and snapshot to the original console response', t => {
    const { options, log } = combatInputs(t);
    const attempt = log.otherEntries[1];
    const original = attempt.raw;
    attempt.raw = JSON.stringify({ ...JSON.parse(original), returnCode: -9 });
    assert.throws(() => correlateLoadedCombat(options), /log-response/);
    attempt.raw = original;
    const loaded = options.logEvidence.get(log);
    const jsonl = loaded.bytes;
    loaded.bytes = Buffer.from(jsonl.toString().replace('"fatigue":0', '"fatigue":1'));
    log.outputFingerprint = sha256(loaded.bytes);
    assert.throws(() => correlateLoadedCombat(options), /log-response/);
    loaded.bytes = jsonl;
    log.outputFingerprint = sha256(jsonl);
    loaded.responseBytes[0] ^= 1;
    assert.throws(() => correlateLoadedCombat(options), /log-response/);
});

test('detached diagnostics alone never receive verified response provenance', t => {
    const { options, log } = combatInputs(t);
    delete options.logEvidence.get(log).responseBytes;
    const r = correlateLoadedCombat(options);
    assert.equal(r.provenance.kind, 'unverified-diagnostics');
    assert.equal(r.status, 'unresolved');
    assert.equal(r.summary.correlatedTicks, 0);
});

test('combat checks the log request tick and chunk membership', t => {
    const { options, log } = combatInputs(t);
    log.requestedTick = 1;
    assert.throws(() => correlateLoadedCombat(options), /log-request/);
    log.sourceKey = log.sourceKey.replace(/2$/, '1');
    assert.throws(() => correlateLoadedCombat(options), /log-request/);
});

test('malformed UTF-8 cannot be hidden behind a matching raw console fingerprint', t => {
    const { options, log } = combatInputs(t);
    const bytes = options.logEvidence.get(log).responseBytes;
    const at = bytes.indexOf('escort-approach');
    assert(at > 0);
    bytes[at] = 255;
    log.fingerprint = options.fingerprints[0] = sha256(bytes);
    assert.throws(() => correlateLoadedCombat(options), /utf-8/i);
});

test('combat rejects a declared closure larger than its available evidence even when totals agree', t => {
    const { options, log } = combatInputs(t);
    const w = log.otherEntries.at(-1);
    const closure = JSON.parse(w.raw);
    closure.counts['membership-change'] = 1;
    w.raw = JSON.stringify({ ...closure, recordCount: 5, sequence: 5, recordId: '1:5', lastSequence: 4 });
    assert.throws(() => correlateLoadedCombat(options), /coverage-count/);
});

for (const n of [-1, 3.5, 5, 100001, 2 ** 32]) {
    test(`combat refuses an invalid coverage declaration before expansion: ${n}`, t => {
        const { options, log } = combatInputs(t);
        const w = log.otherEntries.at(-1);
        w.raw = JSON.stringify({ ...JSON.parse(w.raw), recordCount: n, sequence: n,
            recordId: '1:' + n, lastSequence: n - 1 });
        assert.throws(() => correlateLoadedCombat(options), /coverage-count/);
    });
}

test('shared coverage summarizer guards untrusted counts without allocating the declared span', () => {
    const closure = actionDiagnostics(1, 'p1').at(-1);
    closure.recordCount = 2 ** 32;
    assert.throws(() => summarizeDiagnosticCoverage([], [{ key: 'closure', entry: closure }]), /coverage-count/);
});

function snapshotBytes(directory) {
    return Object.fromEntries(fs.readdirSync(directory).sort().map(name => {
        const target = path.join(directory, name);
        return [name, fs.lstatSync(target).isSymbolicLink() ? `symlink:${fs.readlinkSync(target)}` :
            fs.readFileSync(target, 'hex')];
    }));
}

function findings(report, rule) {
    return report.findings.filter(item => item.rule === rule);
}

function appendLogRecord(fixture, { gameStates = [], recordBuildId = buildId,
    evidenceOnly = false, requestedTick = gameStates[0]?.tick ?? null } = {}) {
    const manifestPath = path.join(fixture.directory, 'manifest.json');
    const manifest = JSON.parse(fs.readFileSync(manifestPath));
    const fingerprint = sha256(`synthetic-log-${manifest.records.length}-${canonical(gameStates)}`);
    const raws = gameStates.map(item => JSON.stringify(item));
    const outputPath = evidenceOnly ? null : `${replayId}-${fingerprint.slice(0, 12)}.jsonl`;
    const content = evidenceOnly ? null : `${raws.join('\n')}\n`;
    if (content !== null) fs.writeFileSync(path.join(fixture.directory, outputPath), content);
    const active = manifest.replays[0];
    const registration = manifest.maps[0];
    const record = { replayId, requestedTick, sourceEntry: `synthetic-log-${manifest.records.length}`,
        sourceKey: `1/0/https://arena.screeps.com/api/game/${replayId}/log/${manifest.records.length + 1}`,
        fingerprint, outputPath, outputFingerprint: content === null ? null : sha256(content),
        mapId: active.mapId, mapChecksum: registration.checksum, mapFile: registration.file,
        buildId: recordBuildId, importedAt: '2026-10-01T00:00:00.000Z', status: 'claim',
        coverage: rawCoverage(gameStates), diagnosticCoverage: summarizeDiagnosticCoverage(raws, []),
        otherEntries: [], reviews: {} };
    manifest.records.push(record);
    fs.writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
    return record;
}

function makePrimaryLogLegacy(fixture) {
    const manifestPath = path.join(fixture.directory, 'manifest.json');
    const manifest = JSON.parse(fs.readFileSync(manifestPath));
    const record = manifest.records[0];
    const target = path.join(fixture.directory, record.outputPath);
    const entries = fs.readFileSync(target, 'utf8').trimEnd().split('\n').map(line => JSON.parse(line));
    for (const entry of entries) delete entry.buildId;
    const raws = entries.map(item => JSON.stringify(item));
    const content = `${raws.join('\n')}\n`;
    fs.writeFileSync(target, content);
    record.buildId = null;
    record.outputFingerprint = sha256(content);
    record.diagnosticCoverage = summarizeDiagnosticCoverage(raws, []);
    fs.writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
    return record;
}

test('requires explicit score selection and verifies provenance without changing log-only output', t => {
    const fixture = workspace(t, { scoreSources: [{ body: [scoreFrame(1, [10, 3, 4, 1])] }] });
    const fingerprint = fixture.scoreRecords[0].fingerprint;
    const withoutScores = analyzeReplay({ root: fixture.root, replayId });
    assert.equal(Object.hasOwn(withoutScores, 'scoring'), false);
    assert.throws(() => analyzeReplay({ root: fixture.root, replayId, scoreFingerprints: [] }),
        /nonempty array/);
    const before = snapshotBytes(fixture.directory);
    const report = analyzeReplay({ root: fixture.root, replayId, scoreFingerprints: [fingerprint] });
    assert.deepEqual(snapshotBytes(fixture.directory), before);
    assert.equal([...jsonReportChunks(report)].join(''), `${JSON.stringify(report, null, 2)}\n`);
    assert.deepEqual(report.selectedScoreFingerprints, [fingerprint]);
    assert.equal(report.scoring.sources[0].embeddedBuildId, null);
    assert.equal(report.scoring.sources[0].integrity, 'verified');
    assert.equal(report.scoring.sources[0].responseFingerprint,
        fixture.scoreRecords[0].responseFingerprint);
    assert.equal(report.scoring.mapping.status, 'unknown');
    assert.ok(report.scoring.comparisons.every(item => item.scoreDifference === null));
    assert.ok(findings(report, 'score.output-hash').some(item => item.verdict === 'pass'));
    assert.ok(findings(report, 'score.stored-summary').some(item => item.verdict === 'pass'));

    const legacy = workspace(t);
    const legacyManifestPath = path.join(legacy.directory, 'manifest.json');
    const legacyManifest = JSON.parse(fs.readFileSync(legacyManifestPath));
    delete legacyManifest.scoreRecords;
    fs.writeFileSync(legacyManifestPath, `${JSON.stringify(legacyManifest, null, 2)}\n`);
    const legacyReport = analyzeReplay({ root: legacy.root, replayId,
        scoreFingerprints: ['c'.repeat(64)] });
    assert.deepEqual(legacyReport.selectedScoreFingerprints, []);
    assert.equal(legacyReport.scoring.sources.length, 0);
    assert.ok(findings(legacyReport, 'score.record-selection').some(item => item.verdict === 'unknown'));
});

test('defaults the CLI to compact while preserving the full API contract explicitly', t => {
    assert.deepEqual(parseReplayAnalysisArgs([replayId]), {
        replayId, fingerprints: undefined, scoreFingerprints: undefined, reportMode: 'compact',
    });
    assert.deepEqual(parseReplayAnalysisArgs([replayId, 'a'.repeat(64), '--score', 'b'.repeat(64),
        '--full-detail']), {
        replayId, fingerprints: ['a'.repeat(64)], scoreFingerprints: ['b'.repeat(64)], reportMode: 'full',
    });
    assert.throws(() => parseReplayAnalysisArgs([replayId, '--full-detail', '--full-detail']),
        /at most once/);
    assert.throws(() => analyzeReplay({ root: workspace(t).root, replayId, reportMode: 'brief' }),
        /compact or full/);

    const fixture = workspace(t, { scoreSources: [{ body: [scoreFrame(1, [10, 3, 4, 1])] }] });
    const selection = { root: fixture.root, replayId,
        scoreFingerprints: [fixture.scoreRecords[0].fingerprint] };
    assert.deepEqual(analyzeReplay(selection), analyzeReplay({ ...selection, reportMode: 'full' }));

    const frame = scoreFrame(1, [10, 3, 4, 1]);
    const logOnly = workspace(t, { gameStates: [gameState(2, frame)] });
    const compactLog = analyzeReplay({ root: logOnly.root, replayId, reportMode: 'compact' });
    assert.equal(Object.hasOwn(compactLog, 'scoring'), false);
    assert.equal(compactLog.evidenceSummary.selectedLogRecords, 1);
    assert.deepEqual(compactLog.evidenceSummary.snapshots.tickRanges, [{ first: 2, last: 2 }]);
});

test('compact mode preserves outcomes while summarizing repeated evidence deterministically', t => {
    const frames = Array.from({ length: 60 }, (_, index) =>
        scoreFrame(index + 1, [index * 3, 3, index * 2, 2]));
    const snapshots = [
        ...frames.map(frame => gameState(frame.gameTime + 1, frame)),
        ...frames.map(frame => gameState(frame.gameTime + 101, frame)),
    ];
    const fixture = workspace(t, { scoreSources: [{ body: frames }], gameStates: snapshots });
    const selection = { root: fixture.root, replayId,
        fingerprints: [fixture.records[0].fingerprint],
        scoreFingerprints: [fixture.scoreRecords[0].fingerprint] };
    const before = snapshotBytes(fixture.directory);
    const full = analyzeReplay({ ...selection, reportMode: 'full' });
    const compact = analyzeReplay({ ...selection, reportMode: 'compact' });
    assert.deepEqual(analyzeReplay({ ...selection, reportMode: 'compact' }), compact);
    assert.deepEqual(snapshotBytes(fixture.directory), before);

    assert.equal(compact.reportMode, 'compact');
    assert.equal(Object.hasOwn(compact, 'findings'), false);
    assert.equal(compact.detail.exhaustive, false);
    assert.deepEqual(compact.summary, full.summary);
    assert.deepEqual(compact.scoring.mapping, full.scoring.mapping);
    assert.equal(compact.scoring.alignment.status, full.scoring.alignment.status);
    assert.equal(compact.scoring.alignment.offset, full.scoring.alignment.offset);
    assert.deepEqual(compact.scoring.alignment.groups.map(item => ({ groupId: item.groupId,
        status: item.status, offset: item.offset, blockedBy: item.blockedBy })),
    full.scoring.alignment.groups.map(item => ({ groupId: item.groupId,
        status: item.status, offset: item.offset, blockedBy: item.blockedBy })));
    assert.equal(compact.scoring.alignment.groups[0].candidateSummary.count,
        full.scoring.alignment.groups[0].candidates.length);
    assert.deepEqual(compact.scoring.buildAssociation, full.scoring.buildAssociation);
    assert.deepEqual(compact.scoring.terminal, full.scoring.terminal);
    assert.deepEqual(compact.scoring.sources[0].validation.items.counts,
        full.scoring.sources[0].validation.items.counts);
    assert.equal(compact.scoring.sources[0].validation.items.assessmentSummary.count,
        full.scoring.sources[0].validation.items.assessments.length);
    assert.equal(Object.hasOwn(compact.scoring.sources[0].validation.items, 'assessments'), false);
    assert.deepEqual(compact.scoring.scoreProgression,
        full.scoring.observations.map(({ segmentIds, sourceReferences, ...item }) => item));
    assert.deepEqual(compact.scoring.comparisons, full.scoring.comparisons);
    assert.equal(compact.scoring.events.count, full.scoring.events.length);
    assert.ok(compact.findingSummary.some(item => item.rule === 'score.tick-alignment' &&
        item.verdict === 'unknown'));

    const fullBytes = Buffer.byteLength([...jsonReportChunks(full)].join(''));
    const compactBytes = Buffer.byteLength([...jsonReportChunks(compact)].join(''));
    assert.ok(compactBytes < fullBytes / 4, `${compactBytes} should be less than 25% of ${fullBytes}`);
});

test('streams exact JSON with completed writes, backpressure, failures, and caller ownership', async () => {
    const report = { escaped: 'quote" slash\\ newline\n tab\t snowman ☃',
        omitted: undefined, sparse: [null, undefined, , false, -0, Number.NaN],
        rows: Array.from({ length: 5000 }, (_, index) => ({ index, value: `row-${index}` })) };
    const expected = `${JSON.stringify(report, null, 2)}\n`;
    const chunks = [];
    let completedBytes = 0;
    const slow = new Writable({ highWaterMark: 1024, write(chunk, ignored, callback) {
        chunks.push(Buffer.from(chunk));
        setTimeout(() => {
            completedBytes += chunk.length;
            callback();
        }, 1);
    } });
    const baselineListeners = { error: slow.listenerCount('error'), close: slow.listenerCount('close') };
    await writeJsonReport(report, slow);
    assert.equal(Buffer.concat(chunks).toString(), expected);
    assert.equal(completedBytes, Buffer.byteLength(expected));
    assert.equal(slow.writableEnded, false);
    assert.equal(slow.destroyed, false);
    assert.equal(slow.listenerCount('error'), baselineListeners.error);
    assert.equal(slow.listenerCount('close'), baselineListeners.close);

    for (const [highWaterMark, expectedReturn] of [[1024 * 1024, true], [1, false]]) {
        const returns = [];
        const failing = new Writable({ highWaterMark, write(chunk, ignored, callback) {
            setTimeout(() => callback(new Error(`delayed failure ${highWaterMark}`)), 1);
        } });
        const write = failing.write;
        failing.write = function (...args) {
            const result = write.apply(this, args);
            returns.push(result);
            return result;
        };
        await assert.rejects(writeJsonReport(report, failing), /delayed failure/);
        await new Promise(resolve => setImmediate(resolve));
        assert.equal(returns[0], expectedReturn);
        assert.equal(failing.listenerCount('error'), 0);
        assert.equal(failing.listenerCount('close'), 0);
    }

    const closed = new Writable({ write(chunk, ignored, callback) { callback(); } });
    closed.destroy();
    await assert.rejects(writeJsonReport({ ok: true }, closed), /not writable/);

    const premature = new Writable({ write() { setImmediate(() => this.destroy()); } });
    await assert.rejects(writeJsonReport({ ok: true }, premature), /closed before the write completed/);
    assert.equal(premature.listenerCount('error'), 0);
    assert.equal(premature.listenerCount('close'), 0);
});

test('reports reversed mapping, alignment, direct and derived measurements, terminal differences, and events', t => {
    const frames = [
        scoreFrame(0, [0, 0, 0, 0], { missingItems: true }),
        scoreFrame(1, [10, 5, 20, 4]),
        scoreFrame(2, [15, 5, 20, 0]),
        scoreFrame(3, [15, 5, 20, 4]),
    ];
    const snapshots = frames.slice(1).map((frame, index) => gameState(index + 2, frame, 'player2'));
    const diagnostics = actionDiagnostics(3, 'p2');
    const fixture = workspace(t, { scoreSources: [
        { kind: 'game-metadata', body: { players: ['p1', 'p2'] } },
        { body: frames, requestedGameTime: 3 },
    ], gameStates: snapshots, diagnostics });
    const before = snapshotBytes(fixture.directory);
    const report = analyzeReplay({ root: fixture.root, replayId,
        fingerprints: [fixture.records[0].fingerprint],
        scoreFingerprints: fixture.scoreRecords.map(item => item.fingerprint).reverse() });
    assert.deepEqual(snapshotBytes(fixture.directory), before);
    assert.equal(report.scoring.mapping.status, 'established');
    assert.equal(report.scoring.mapping.oursSlot, 'player2');
    assert.equal(report.scoring.metadataIdentity.status, 'unknown');
    assert.equal(report.scoring.alignment.status, 'established');
    assert.equal(report.scoring.alignment.offset, 1);
    assert.equal(report.scoring.buildAssociation.status, 'associated');
    const atZero = report.scoring.observations.filter(item => item.gameTime === 0);
    assert.ok(atZero.every(item => item.cumulativeScore === null && item.derivedScoreChange === null &&
        item.derivedStatus === 'initial'));
    const player1At2 = report.scoring.observations.find(item => item.gameTime === 2 && item.slot === 'player1');
    assert.equal(player1At2.derivedScoreChange, 5);
    assert.equal(player1At2.derivedStatus, 'derived');
    assert.equal(player1At2.gainComparison, 'equal');
    const player1At3 = report.scoring.observations.find(item => item.gameTime === 3 && item.slot === 'player1');
    assert.equal(player1At3.derivedScoreChange, 0);
    assert.equal(player1At3.displayedGain, 5);
    assert.equal(player1At3.gainComparison, 'different');
    assert.equal(report.scoring.terminal.status, 'unknown');
    const comparison = report.scoring.comparisons.find(item => item.gameTime === 2);
    assert.equal(comparison.oursSlot, 'player2');
    assert.equal(comparison.scoreDifference, 5);
    assert.equal(comparison.displayedGainDifference, -5);
    const event = report.scoring.events.find(item => item.gameTime === 2);
    assert.equal(event.runtimeTick, 3);
    assert.equal(event.escortDecisions[0].reason, 'escort-approach');
    assert.equal(event.objectiveFlags[0].owner, 'me');
    assert.ok(event.scoreEvidence.every(item => item.scoreFingerprint));
    assert.ok(event.logEvidence.every(item => item.fingerprint));
    assert.ok(findings(report, 'score.event-association').some(item =>
        item.verdict === 'pass' && item.observed.causalClaim === false));
    const compact = analyzeReplay({ root: fixture.root, replayId,
        fingerprints: [fixture.records[0].fingerprint],
        scoreFingerprints: fixture.scoreRecords.map(item => item.fingerprint).reverse(),
        reportMode: 'compact' });
    assert.deepEqual(snapshotBytes(fixture.directory), before);
    assert.equal(compact.scoring.events.count, report.scoring.events.length);
    assert.equal(compact.scoring.events.representatives.find(item => item.gameTime === 2).runtimeTick, 3);
    assert.equal(compact.scoring.events.representatives.find(item => item.gameTime === 2)
        .escortDecisions[0].reason, 'escort-approach');
    assert.ok(compact.findingSummary.some(item => item.rule === 'score.event-association' &&
        item.verdict === 'pass' && item.representativeObserved.length));

    const contradictorySnapshots = [gameState(2, frames[1], 'player1'),
        gameState(3, frames[2], 'player2')];
    const conflicting = workspace(t, { scoreSources: [{ body: frames.slice(1, 3) }],
        gameStates: contradictorySnapshots });
    const conflictReport = analyzeReplay({ root: conflicting.root, replayId,
        scoreFingerprints: [conflicting.scoreRecords[0].fingerprint] });
    assert.equal(conflictReport.scoring.mapping.status, 'conflicting');
    assert.ok(conflictReport.scoring.comparisons.every(item => item.scoreDifference === null));
    assert.deepEqual(conflictReport.scoring.events, []);
});

test('supports bounded production-shaped identity, embedded flags, and nested metadata references', t => {
    const frames = [productionFrame(1, [10, 2, 8, 1]), productionFrame(2, [12, 2, 9, 1])];
    const fixture = workspace(t, { scoreSources: [
        { kind: 'game-metadata', body: productionMetadata('user-b') },
        { body: frames, requestedGameTime: 2 },
    ], gameStates: frames.map((frame, index) => productionGameState(index + 2, frame, 'player2')) });
    const before = snapshotBytes(fixture.directory);
    const report = analyzeReplay({ root: fixture.root, replayId,
        fingerprints: [fixture.records[0].fingerprint],
        scoreFingerprints: fixture.scoreRecords.map(item => item.fingerprint) });
    assert.deepEqual(snapshotBytes(fixture.directory), before);
    assert.equal(report.scoring.sources.find(item => item.kind === 'game-metadata')
        .validation.metadata, 'partial');
    assert.equal(report.scoring.metadataIdentity.status, 'established');
    assert.equal(report.scoring.metadataIdentity.oursSlot, 'player2');
    assert.deepEqual(report.scoring.metadataIdentity.slotUsers, ['user-a', 'user-b']);
    assert.equal(report.scoring.mapping.status, 'established');
    assert.equal(report.scoring.mapping.oursSlot, 'player2');
    assert.equal(report.scoring.alignment.status, 'established');
    assert.equal(report.scoring.alignment.offset, 1);
    assert.equal(report.scoring.buildAssociation.status, 'associated');
    assert.ok(report.scoring.observations.filter(item => item.slot === 'player2')
        .every(item => item.player === 'ours'));
    assert.equal(report.scoring.comparisons.find(item => item.gameTime === 2).scoreDifference, -3);
    assert.ok(findings(report, 'score.metadata-identity').some(item => item.verdict === 'pass'));
});

test('checks every partial snapshot ownership observation against metadata mapping', t => {
    const frames = [productionFrame(1, [10, 2, 8, 1]), productionFrame(2, [12, 2, 9, 1])];
    const states = frames.map((frame, index) => {
        const state = productionGameState(index + 2, frame, 'player2');
        state.creeps = state.creeps.filter(creep => creep.id === 'p1');
        return state;
    });
    const contradictory = workspace(t, { scoreSources: [
        { kind: 'game-metadata', body: productionMetadata('user-a') }, { body: frames },
    ], gameStates: states, diagnostics: actionDiagnostics(2, 'p1') });
    const before = snapshotBytes(contradictory.directory);
    const report = analyzeReplay({ root: contradictory.root, replayId,
        fingerprints: [contradictory.records[0].fingerprint],
        scoreFingerprints: contradictory.scoreRecords.map(item => item.fingerprint) });
    assert.deepEqual(snapshotBytes(contradictory.directory), before);
    assert.equal(report.scoring.metadataIdentity.status, 'established');
    assert.equal(report.scoring.mapping.status, 'conflicting');
    assert.ok(report.scoring.comparisons.every(item => item.oursSlot === null &&
        item.scoreDifference === null));
    assert.deepEqual(report.scoring.events, []);
    assert.ok(findings(report, 'score.player-mapping').some(item => item.verdict === 'fail'));

    const agreeingStates = frames.map((frame, index) => {
        const state = productionGameState(index + 2, frame, 'player1');
        state.creeps = state.creeps.filter(creep => creep.id === 'p1');
        return state;
    });
    const agreeing = workspace(t, { scoreSources: [
        { kind: 'game-metadata', body: productionMetadata('user-a') }, { body: frames },
    ], gameStates: agreeingStates });
    const agreeingReport = analyzeReplay({ root: agreeing.root, replayId,
        scoreFingerprints: agreeing.scoreRecords.map(item => item.fingerprint) });
    assert.equal(agreeingReport.scoring.mapping.status, 'established');
    assert.equal(agreeingReport.scoring.mapping.oursSlot, 'player1');

    const metadataOnly = workspace(t, { scoreSources: [
        { kind: 'game-metadata', body: productionMetadata('user-a') }, { body: frames },
    ] });
    const metadataOnlyReport = analyzeReplay({ root: metadataOnly.root, replayId,
        scoreFingerprints: metadataOnly.scoreRecords.map(item => item.fingerprint) });
    assert.equal(metadataOnlyReport.scoring.mapping.status, 'established');
    assert.equal(metadataOnlyReport.scoring.mapping.oursSlot, 'player1');
});

test('keeps nested metadata absent, malformed, duplicate, and conflicting identity evidence explicit', t => {
    const frame = productionFrame(1);
    const unknownMetadata = productionMetadata();
    unknownMetadata.game.codes[1].user = 'user-a';
    const unknown = workspace(t, { scoreSources: [
        { kind: 'game-metadata', body: unknownMetadata }, { body: [frame] },
    ] });
    const unknownReport = analyzeReplay({ root: unknown.root, replayId,
        scoreFingerprints: unknown.scoreRecords.map(item => item.fingerprint) });
    assert.equal(unknownReport.scoring.metadataIdentity.status, 'unknown');
    assert.equal(unknownReport.scoring.mapping.status, 'unknown');

    const conflictingMetadata = { ...productionMetadata('user-a'), players: ['user-b', 'user-a'] };
    const conflicting = workspace(t, { scoreSources: [
        { kind: 'game-metadata', body: conflictingMetadata }, { body: [frame] },
    ] });
    const conflictReport = analyzeReplay({ root: conflicting.root, replayId,
        scoreFingerprints: conflicting.scoreRecords.map(item => item.fingerprint) });
    assert.equal(conflictReport.scoring.metadataIdentity.status, 'conflicting');
    assert.equal(conflictReport.scoring.mapping.status, 'conflicting');
    assert.ok(conflictReport.scoring.observations.every(item => item.player === 'unknown'));

    const dualIdentityMetadata = productionMetadata();
    dualIdentityMetadata.game.users[0].id = 'different-user';
    const dualIdentity = workspace(t, { scoreSources: [
        { kind: 'game-metadata', body: dualIdentityMetadata }, { body: [frame] },
    ] });
    const dualIdentityReport = analyzeReplay({ root: dualIdentity.root, replayId,
        scoreFingerprints: dualIdentity.scoreRecords.map(item => item.fingerprint) });
    assert.equal(dualIdentityReport.scoring.metadataIdentity.status, 'unknown');
    assert.equal(dualIdentityReport.scoring.mapping.status, 'unknown');

    const absent = workspace(t, { scoreSources: [{ kind: 'game-metadata', body: { ok: 1 } },
        { body: [frame] }] });
    const absentReport = analyzeReplay({ root: absent.root, replayId,
        scoreFingerprints: absent.scoreRecords.map(item => item.fingerprint) });
    assert.equal(absentReport.scoring.metadataIdentity.status, 'unknown');

    const malformedRepresentations = [
        value => { value.players = ['user-a']; },
        value => { value.users = { unexpected: true }; },
        value => { value.game.players = ['user-a', '']; },
    ];
    for (const mutate of malformedRepresentations) {
        const malformedMetadata = productionMetadata('user-a');
        mutate(malformedMetadata);
        const malformed = workspace(t, { scoreSources: [
            { kind: 'game-metadata', body: malformedMetadata }, { body: [frame] },
        ] });
        const before = snapshotBytes(malformed.directory);
        const malformedReport = analyzeReplay({ root: malformed.root, replayId,
            scoreFingerprints: malformed.scoreRecords.map(item => item.fingerprint) });
        assert.deepEqual(snapshotBytes(malformed.directory), before);
        assert.equal(malformedReport.scoring.metadataIdentity.status, 'unknown');
        assert.equal(malformedReport.scoring.mapping.status, 'unknown');
        assert.ok(malformedReport.scoring.comparisons.every(item => item.oursSlot === null &&
            item.scoreDifference === null));
    }

    const consistentMetadata = productionMetadata('user-a');
    consistentMetadata.players = ['user-a', 'user-b'];
    const consistent = workspace(t, { scoreSources: [
        { kind: 'game-metadata', body: consistentMetadata }, { body: [frame] },
    ] });
    const consistentReport = analyzeReplay({ root: consistent.root, replayId,
        scoreFingerprints: consistent.scoreRecords.map(item => item.fingerprint) });
    assert.equal(consistentReport.scoring.metadataIdentity.status, 'established');
    assert.equal(consistentReport.scoring.mapping.oursSlot, 'player1');
});

test('requires coherent object and flag identity representations before dependent conclusions', t => {
    const coherent = [productionFrame(1), productionFrame(2)];
    for (const frame of coherent) {
        for (const object of frame.objects) object.id = object._id;
        frame.objects.push({ ...frame.objects[0] });
        frame.flags = [{ id: 'flag', x: 5, y: 5, owner: 'me', scorePerTick: 3 },
            { id: 'flag', x: 5, y: 5, owner: 'me', scorePerTick: 3 }];
    }
    const accepted = workspace(t, { scoreSources: [{ body: coherent }],
        gameStates: coherent.map((frame, index) => productionGameState(index + 2, frame)) });
    const acceptedReport = analyzeReplay({ root: accepted.root, replayId,
        scoreFingerprints: [accepted.scoreRecords[0].fingerprint] });
    assert.equal(acceptedReport.scoring.alignment.status, 'established');

    const identityConflict = [productionFrame(1), productionFrame(2)];
    identityConflict[0].objects[0].id = 'different-id';
    const identityFixture = workspace(t, { scoreSources: [{ body: identityConflict }],
        gameStates: identityConflict.map((frame, index) => productionGameState(index + 2, frame)) });
    const identityReport = analyzeReplay({ root: identityFixture.root, replayId,
        scoreFingerprints: [identityFixture.scoreRecords[0].fingerprint] });
    assert.equal(identityReport.scoring.mapping.status, 'conflicting');
    assert.equal(identityReport.scoring.alignment.status, 'unknown');
    assert.deepEqual(identityReport.scoring.alignment.groups[0].blockedBy,
        ['conflicting-payload-representation']);

    const flagConflict = [productionFrame(1), productionFrame(2)];
    flagConflict[0].flags = [{ id: 'flag', x: 6, y: 5, owner: 'me', scorePerTick: 3 }];
    const flagFixture = workspace(t, { scoreSources: [{ body: flagConflict }],
        gameStates: flagConflict.map((frame, index) => productionGameState(index + 2, frame)) });
    const flagReport = analyzeReplay({ root: flagFixture.root, replayId,
        scoreFingerprints: [flagFixture.scoreRecords[0].fingerprint] });
    assert.equal(flagReport.scoring.alignment.status, 'unknown');
    assert.deepEqual(flagReport.scoring.alignment.groups[0].blockedBy,
        ['conflicting-payload-representation']);
    assert.deepEqual(flagReport.scoring.events, []);
});

test('distinguishes absent, empty, malformed, and populated flag representations', t => {
    const frames = [productionFrame(1, [10, 2, 8, 1]), productionFrame(2, [12, 2, 9, 1])];
    const states = frames.map((frame, index) => productionGameState(index + 2, frame));
    for (const flags of [[], { unexpected: true }]) {
        const simultaneous = frames.map(frame => ({ ...frame, objects: frame.objects.map(item => ({ ...item })),
            flags }));
        const fixture = workspace(t, { scoreSources: [
            { kind: 'game-metadata', body: productionMetadata('user-a') }, { body: simultaneous },
        ], gameStates: states, diagnostics: actionDiagnostics(2, 'p1') });
        const before = snapshotBytes(fixture.directory);
        const report = analyzeReplay({ root: fixture.root, replayId,
            fingerprints: [fixture.records[0].fingerprint],
            scoreFingerprints: fixture.scoreRecords.map(item => item.fingerprint) });
        assert.deepEqual(snapshotBytes(fixture.directory), before);
        assert.equal(report.scoring.alignment.status, 'unknown');
        assert.deepEqual(report.scoring.alignment.groups[0].blockedBy,
            ['conflicting-payload-representation']);
        assert.deepEqual(report.scoring.events, []);
        assert.ok(report.scoring.observations.some(item => item.cumulativeScore !== null));
    }

    const embeddedOnly = workspace(t, { scoreSources: [{ body: frames }], gameStates: states });
    const embeddedReport = analyzeReplay({ root: embeddedOnly.root, replayId,
        scoreFingerprints: [embeddedOnly.scoreRecords[0].fingerprint] });
    assert.equal(embeddedReport.scoring.alignment.status, 'established');

    const topFrames = [scoreFrame(1), scoreFrame(2)];
    const topOnly = workspace(t, { scoreSources: [{ body: topFrames }],
        gameStates: topFrames.map((frame, index) => gameState(index + 2, frame)) });
    const topReport = analyzeReplay({ root: topOnly.root, replayId,
        scoreFingerprints: [topOnly.scoreRecords[0].fingerprint] });
    assert.equal(topReport.scoring.alignment.status, 'established');
});

test('does not carry mapping across unrelated or ambiguous sequence groups', t => {
    const mapped = [scoreFrame(1, [10, 1, 8, 1]), scoreFrame(2, [11, 1, 9, 1])];
    const unmapped = [scoreFrame(10, [20, 1, 18, 1], { objects: [
        replayObject('q1', 'player1', 30), replayObject('q2', 'player2', 40),
    ] })];
    const fixture = workspace(t, { scoreSources: [
        { body: mapped, requestedGameTime: 2 },
        { body: unmapped, requestedGameTime: 10 },
    ], gameStates: mapped.map((frame, index) => gameState(index + 2, frame)) });
    const report = analyzeReplay({ root: fixture.root, replayId,
        scoreFingerprints: fixture.scoreRecords.map(item => item.fingerprint) });
    assert.equal(report.scoring.mapping.status, 'established');
    assert.ok(report.scoring.observations.filter(item => item.gameTime === 10)
        .every(item => item.player === 'unknown'));
    assert.ok(report.scoring.comparisons.filter(item => item.gameTime === 10)
        .every(item => item.oursSlot === null && item.scoreDifference === null));
});

test('withholds alignment and events when a structural frame gap crosses the supporting interval', t => {
    const frames = [scoreFrame(1, [10, 1, 8, 1]), scoreFrame(100, [20, 1, 18, 1])];
    const fixture = workspace(t, { scoreSources: [{ body: frames }],
        gameStates: [gameState(2, frames[0]), gameState(101, frames[1])] });
    const report = analyzeReplay({ root: fixture.root, replayId,
        fingerprints: [fixture.records[0].fingerprint],
        scoreFingerprints: [fixture.scoreRecords[0].fingerprint] });
    assert.equal(report.scoring.alignment.status, 'unknown');
    assert.ok(report.scoring.alignment.groups[0].blockedBy.includes('structural-gap'));
    assert.equal(report.scoring.buildAssociation.status, 'unknown');
    assert.deepEqual(report.scoring.events, []);
    assert.ok(report.scoring.observations.every(item => item.player !== 'unknown'));
    assert.ok(findings(report, 'score.tick-alignment').every(item => item.verdict === 'unknown'));
    assert.ok(findings(report, 'score.event-association').every(item => item.verdict === 'unknown'));
});

test('propagates an accepted-group frame conflict into alignment and event uncertainty', t => {
    const common = scoreFrame(1, [10, 1, 8, 1], { marker: 'common' });
    const last = scoreFrame(3, [12, 1, 10, 1], { marker: 'last' });
    const fixture = workspace(t, { scoreSources: [
        { body: [common, scoreFrame(2, [11, 1, 9, 1], { marker: 'a' }), last] },
        { body: [common, scoreFrame(2, [99, 9, 9, 1], { marker: 'b' }), last] },
    ], gameStates: [gameState(2, common), gameState(4, last)] });
    const report = analyzeReplay({ root: fixture.root, replayId,
        fingerprints: [fixture.records[0].fingerprint],
        scoreFingerprints: fixture.scoreRecords.map(item => item.fingerprint) });
    assert.ok(findings(report, 'score.conflicting-overlap').some(item => item.verdict === 'fail'));
    assert.equal(report.scoring.alignment.status, 'unknown');
    assert.deepEqual(report.scoring.alignment.groups[0].blockedBy, ['conflicting-overlap']);
    assert.equal(report.scoring.buildAssociation.status, 'unknown');
    assert.deepEqual(report.scoring.events, []);
    assert.ok(findings(report, 'score.tick-alignment').every(item => item.verdict === 'unknown'));
    assert.ok(findings(report, 'score.event-association').every(item => item.verdict === 'unknown'));
});

test('binds build association to the snapshots that actually support alignment', t => {
    const twoFrames = [scoreFrame(1, [10, 1, 8, 1]), scoreFrame(2, [11, 1, 9, 1])];
    const legacy = workspace(t, { scoreSources: [{ body: twoFrames }],
        gameStates: twoFrames.map((frame, index) => gameState(index + 2, frame)) });
    const legacyRecord = makePrimaryLogLegacy(legacy);
    const unrelatedTagged = appendLogRecord(legacy, { evidenceOnly: true, recordBuildId: buildId });
    const legacyReport = analyzeReplay({ root: legacy.root, replayId,
        fingerprints: [legacyRecord.fingerprint, unrelatedTagged.fingerprint],
        scoreFingerprints: [legacy.scoreRecords[0].fingerprint] });
    assert.equal(legacyReport.scoring.alignment.status, 'established');
    assert.ok(legacyReport.scoring.alignment.contributors.every(item => item.buildId === null));
    assert.equal(legacyReport.scoring.buildAssociation.status, 'unknown');
    assert.equal(legacyReport.scoring.buildAssociation.logBuildId, null);
    assert.equal(legacyReport.scoring.buildAssociation.hasUnknownBuild, true);
    assert.deepEqual(legacyReport.scoring.events, []);
    assert.ok(findings(legacyReport, 'score.build-association').every(item =>
        item.verdict === 'unknown' && item.provenance.status === 'legacy-unknown'));
    assert.ok(findings(legacyReport, 'score.event-association').every(item => item.verdict === 'unknown'));

    const tagged = workspace(t, { scoreSources: [{ body: twoFrames }],
        gameStates: twoFrames.map((frame, index) => gameState(index + 2, frame)) });
    const unrelatedLegacy = appendLogRecord(tagged, { evidenceOnly: true, recordBuildId: null });
    const taggedReport = analyzeReplay({ root: tagged.root, replayId,
        fingerprints: [tagged.records[0].fingerprint, unrelatedLegacy.fingerprint],
        scoreFingerprints: [tagged.scoreRecords[0].fingerprint] });
    assert.equal(taggedReport.scoring.buildAssociation.status, 'associated');
    assert.equal(taggedReport.scoring.events.length, 2);
    assert.ok(findings(taggedReport, 'score.event-association').some(item =>
        item.verdict === 'pass' && item.provenance.status === 'local-source-match'));

    const fourFrames = [1, 2, 3, 4].map(time => scoreFrame(time, [time * 10, 1, time * 9, 1]));
    const mixed = workspace(t, { scoreSources: [{ body: fourFrames }],
        gameStates: fourFrames.slice(0, 2).map((frame, index) => gameState(index + 2, frame)) });
    const mixedLegacy = appendLogRecord(mixed, { recordBuildId: null,
        gameStates: fourFrames.slice(2).map((frame, index) => gameState(index + 4, frame, 'player1', null)) });
    const mixedReport = analyzeReplay({ root: mixed.root, replayId,
        fingerprints: [mixed.records[0].fingerprint, mixedLegacy.fingerprint],
        scoreFingerprints: [mixed.scoreRecords[0].fingerprint] });
    assert.equal(mixedReport.scoring.alignment.status, 'established');
    assert.equal(mixedReport.scoring.buildAssociation.status, 'unknown');
    assert.deepEqual(mixedReport.scoring.buildAssociation.supportedBuildIds, [buildId]);
    assert.equal(mixedReport.scoring.buildAssociation.hasUnknownBuild, true);
    assert.deepEqual(mixedReport.scoring.events, []);

    const otherBuildId = 'c'.repeat(64);
    const conflicting = workspace(t, { scoreSources: [{ body: fourFrames }],
        gameStates: fourFrames.slice(0, 2).map((frame, index) => gameState(index + 2, frame)) });
    const otherRecord = appendLogRecord(conflicting, { recordBuildId: otherBuildId,
        gameStates: fourFrames.slice(2).map((frame, index) =>
            gameState(index + 4, frame, 'player1', otherBuildId)) });
    const conflictReport = analyzeReplay({ root: conflicting.root, replayId,
        fingerprints: [conflicting.records[0].fingerprint, otherRecord.fingerprint],
        scoreFingerprints: [conflicting.scoreRecords[0].fingerprint] });
    assert.equal(conflictReport.scoring.alignment.status, 'established');
    assert.equal(conflictReport.scoring.buildAssociation.status, 'conflicting');
    assert.deepEqual(conflictReport.scoring.buildAssociation.supportedBuildIds, [buildId, otherBuildId]);
    assert.deepEqual(conflictReport.scoring.events, []);
    assert.ok(findings(conflictReport, 'score.build-association').some(item =>
        item.verdict === 'fail' && item.provenance.status === 'conflicting'));
});

test('keeps gaps, source-order resets, decreases, and unrelated same-time frames explicit', t => {
    const decreasing = [scoreFrame(98, [10, 1, 10, 1]), scoreFrame(99, [12, 2, 11, 1]),
        scoreFrame(0, [3, 3, 2, 2]), scoreFrame(1, [2, 1, 4, 2])];
    const unrelated = [scoreFrame(0, [90, 9, 80, 8], { marker: 'other' }),
        scoreFrame(2, [95, 5, 82, 2], { marker: 'other-2' })];
    const wide = [scoreFrame(0, [1, 1, 1, 1], { marker: 'wide-start', objects: [] }),
        scoreFrame(Number.MAX_SAFE_INTEGER, [2, 1, 2, 1], { marker: 'wide-end', objects: [] })];
    const fixture = workspace(t, { scoreSources: [
        { body: decreasing, requestedGameTime: 100 },
        { body: unrelated, requestedGameTime: 200 },
        { body: wide, requestedGameTime: 300 },
    ] });
    const report = analyzeReplay({ root: fixture.root, replayId,
        scoreFingerprints: fixture.scoreRecords.map(item => item.fingerprint) });
    assert.equal(report.scoring.segments.filter(item =>
        item.sourceFingerprint === fixture.scoreRecords[0].fingerprint).length, 2);
    const resetInitial = report.scoring.observations.filter(item => item.gameTime === 0 &&
        item.sourceReferences.some(ref => ref.scoreFingerprint === fixture.scoreRecords[0].fingerprint));
    assert.ok(resetInitial.every(item => item.derivedScoreChange === null && item.derivedStatus === 'initial'));
    const gap = report.scoring.observations.filter(item => item.gameTime === 2 &&
        item.sourceReferences.some(ref => ref.scoreFingerprint === fixture.scoreRecords[1].fingerprint));
    assert.ok(gap.every(item => item.derivedScoreChange === null && item.derivedStatus === 'gap'));
    const wideGap = report.scoring.observations.filter(item => item.gameTime === Number.MAX_SAFE_INTEGER);
    assert.ok(wideGap.every(item => item.derivedScoreChange === null && item.derivedStatus === 'gap'));
    assert.ok(report.scoring.relationships.some(item => item.type === 'ambiguous-segment' &&
        item.gameTime === 0));
    assert.ok(findings(report, 'score.decrease-continuity').some(item => item.verdict === 'unknown'));
});

test('rejects a one-to-many overlap bridge invariantly under every selected-source permutation', t => {
    const shared = scoreFrame(5, [10, 1, 8, 1], { marker: 'shared' });
    const sourceA = [shared, scoreFrame(6, [11, 1, 9, 1]), shared,
        scoreFrame(7, [12, 1, 10, 1])];
    const sourceB = [shared];
    const fixture = workspace(t, { scoreSources: [
        { body: sourceA, requestedGameTime: 100 },
        { body: sourceB, requestedGameTime: 200 },
    ] });
    const [a, b] = fixture.scoreRecords.map(item => item.fingerprint);
    const first = analyzeReplay({ root: fixture.root, replayId, scoreFingerprints: [a, b] });
    const second = analyzeReplay({ root: fixture.root, replayId, scoreFingerprints: [b, a] });
    assert.deepEqual(second, first);
    const bridge = first.scoring.relationships.find(item => item.type === 'ambiguous-overlap-bridge');
    assert.deepEqual(bridge.reasons, ['same-source-boundary']);
    assert.equal(bridge.segmentIds.length, 3);
    assert.equal(first.scoring.groups.filter(item => item.rejectedComponent).length, 3);
    assert.equal(first.scoring.relationships.filter(item => item.type === 'accepted-overlap-group').length, 0);
});

test('rejects complete exact-overlap components with an ordering cycle', t => {
    const f = scoreFrame(1, [1, 1, 1, 1], { marker: 'f' });
    const g = scoreFrame(1, [2, 1, 2, 1], { marker: 'g' });
    const h = scoreFrame(1, [3, 1, 3, 1], { marker: 'h' });
    const fixture = workspace(t, { scoreSources: [
        { body: [f, g], requestedGameTime: 10 },
        { body: [g, h], requestedGameTime: 20 },
        { body: [h, f], requestedGameTime: 30 },
    ] });
    const report = analyzeReplay({ root: fixture.root, replayId,
        scoreFingerprints: fixture.scoreRecords.map(item => item.fingerprint) });
    const bridge = report.scoring.relationships.find(item => item.type === 'ambiguous-overlap-bridge');
    assert.ok(bridge.reasons.includes('ordering-cycle'));
    assert.equal(report.scoring.relationships.filter(item => item.type === 'accepted-overlap-group').length, 0);
});

test('withholds conflicting accepted overlaps and remains read-only when stored summaries fail', t => {
    const common = scoreFrame(1, [10, 1, 8, 1], { marker: 'common' });
    const fixture = workspace(t, { scoreSources: [
        { body: [common, scoreFrame(2, [12, 2, 9, 1], { marker: 'a' })], requestedGameTime: 10 },
        { body: [common, scoreFrame(2, [99, 9, 9, 1], { marker: 'b' })], requestedGameTime: 20 },
    ] });
    const report = analyzeReplay({ root: fixture.root, replayId,
        scoreFingerprints: fixture.scoreRecords.map(item => item.fingerprint) });
    assert.ok(findings(report, 'score.exact-overlap').some(item => item.verdict === 'pass'));
    assert.ok(report.scoring.observations.filter(item => item.gameTime === 1)
        .every(item => item.sourceReferences.length === 2));
    assert.ok(findings(report, 'score.conflicting-overlap').some(item => item.verdict === 'fail'));
    assert.equal(report.scoring.observations.filter(item => item.gameTime === 2).length, 0);

    const manifestPath = path.join(fixture.directory, 'manifest.json');
    const manifest = JSON.parse(fs.readFileSync(manifestPath));
    manifest.scoreRecords[0].validation.items.counts.valid++;
    fs.writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
    const before = snapshotBytes(fixture.directory);
    const failed = analyzeReplay({ root: fixture.root, replayId,
        scoreFingerprints: fixture.scoreRecords.map(item => item.fingerprint) });
    assert.deepEqual(snapshotBytes(fixture.directory), before);
    assert.ok(findings(failed, 'score.stored-summary').some(item => item.verdict === 'fail'));
    assert.equal(failed.scoring.sources.length, 2);
    assert.ok(failed.scoring.sources.some(item => item.integrity === 'invalid'));
    const compactFailed = analyzeReplay({ root: fixture.root, replayId,
        scoreFingerprints: fixture.scoreRecords.map(item => item.fingerprint), reportMode: 'compact' });
    assert.deepEqual(snapshotBytes(fixture.directory), before);
    assert.ok(compactFailed.findingSummary.some(item => item.rule === 'score.stored-summary' &&
        item.verdict === 'fail'));
    assert.ok(compactFailed.scoring.sources.some(item => item.integrity === 'invalid'));
});

test('rejects analyzer-specific file hazards and accepts only legacy gap normalization', t => {
    const make = () => workspace(t, { scoreSources: [{ body: [
        scoreFrame(1, [10, 1, 8, 1]), scoreFrame(3, [12, 1, 10, 1]),
    ] }] });
    const runUnchanged = fixture => {
        const before = snapshotBytes(fixture.directory);
        const report = analyzeReplay({ root: fixture.root, replayId,
            scoreFingerprints: [fixture.scoreRecords[0].fingerprint] });
        assert.deepEqual(snapshotBytes(fixture.directory), before);
        return report;
    };

    const symlinked = make();
    const symlinkRecord = symlinked.scoreRecords[0];
    const symlinkPath = path.join(symlinked.directory, symlinkRecord.outputPath);
    const outside = path.join(symlinked.root, 'outside.response');
    fs.writeFileSync(outside, fs.readFileSync(symlinkPath));
    fs.rmSync(symlinkPath);
    fs.symlinkSync(outside, symlinkPath);
    assert.ok(findings(runUnchanged(symlinked), 'score.output-file').some(item => item.verdict === 'fail'));

    const unsafe = make();
    const unsafeManifestPath = path.join(unsafe.directory, 'manifest.json');
    const unsafeManifest = JSON.parse(fs.readFileSync(unsafeManifestPath));
    unsafeManifest.scoreRecords[0].outputPath = '../outside.response';
    fs.writeFileSync(unsafeManifestPath, `${JSON.stringify(unsafeManifest, null, 2)}\n`);
    assert.ok(findings(runUnchanged(unsafe), 'score.output-file').some(item => item.verdict === 'fail'));

    const multiplyOwned = make();
    const ownedManifestPath = path.join(multiplyOwned.directory, 'manifest.json');
    const ownedManifest = JSON.parse(fs.readFileSync(ownedManifestPath));
    ownedManifest.scoreRecords.push({ ...ownedManifest.scoreRecords[0],
        fingerprint: 'd'.repeat(64), reviews: { nested: { preserved: true } } });
    fs.writeFileSync(ownedManifestPath, `${JSON.stringify(ownedManifest, null, 2)}\n`);
    assert.ok(findings(runUnchanged(multiplyOwned), 'score.output-file').some(item =>
        item.verdict === 'fail' && item.message.includes('unique')));

    const changed = make();
    fs.appendFileSync(path.join(changed.directory, changed.scoreRecords[0].outputPath), 'changed');
    assert.ok(findings(runUnchanged(changed), 'score.output-hash').some(item => item.verdict === 'fail'));

    const legacy = make();
    const legacyManifestPath = path.join(legacy.directory, 'manifest.json');
    const legacyManifest = JSON.parse(fs.readFileSync(legacyManifestPath));
    legacyManifest.scoreRecords[0].coverage.localSegments[0].gaps = [2];
    fs.writeFileSync(legacyManifestPath, `${JSON.stringify(legacyManifest, null, 2)}\n`);
    const legacyReport = runUnchanged(legacy);
    assert.equal(legacyReport.scoring.sources[0].integrity, 'verified');
    assert.ok(findings(legacyReport, 'score.stored-summary').some(item => item.verdict === 'pass'));
    assert.deepEqual(legacyReport.scoring.sources[0].coverage.localSegments[0].gaps,
        [{ firstGameTime: 2, lastGameTime: 2 }]);
});
