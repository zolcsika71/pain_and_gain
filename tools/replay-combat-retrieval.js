// Offline only. Import the worker's pure validators, never its session or job runner.
import fs from 'node:fs';
import path from 'node:path';
import { isDeepStrictEqual as same } from 'node:util';
import { origin } from './arena-retrieval-session.js';
import { fingerprint, fingerprintDomain, requestPlan, retrievalSummary, validateResponse } from './retrieve-match.js';
import { readReviewFile, reviewLimits } from './replay-review.js';
import { logImportRecord, logOutputNames, mapChecksum, matchesReplayId, parseDecodedConsoleJson,
    parseUniqueJson, replayChunkContains as inChunk, savedMapContent, sha256, validBuildId,
    validateScoreBody } from './replay-logs.js';

const complete = 'retrieved-all-planned-responses';
const id = value => typeof value === 'string' && /^[a-f0-9]{24}$/.test(value);
const utc = value => typeof value === 'string' && /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(value) &&
    Number.isFinite(Date.parse(value)) && new Date(value).toISOString() === value;
const object = value => value && typeof value === 'object' && !Array.isArray(value);
const decode = bytes => parseUniqueJson(new TextDecoder('utf-8', { fatal: true }).decode(bytes));

class EvidenceError extends Error {}
function need(ok, reason) {
    if (!ok) throw new EvidenceError(reason);
}

// Both decoded-response paths must bound the split before console extraction.
export function checkConsoleEnvelope(body, end) {
    need(object(body), 'log-response-shape');
    let lines = 0;
    for (const [key, raw] of Object.entries(body)) {
        need(/^[1-9]\d*$/.test(key) && inChunk(Number(key), end) && typeof raw === 'string', 'log-request');
        lines++;
        for (const ch of raw) if (ch === '\n') lines++;
        need(lines <= 300 * 128 + 300 + 1, 'log-response-limit');
    }
}

function read(file, limit) {
    try { return readReviewFile(file, limit); }
    catch { throw new EvidenceError('missing-unsafe-or-oversized-input'); }
}

function verifyJob(job, options) {
    const { replayId, accountId, opponentId, firstTick, lastTick, frameEnds } = options;
    const { identity, expected, runs } = job;
    need(job.version === 1 && job.outcome === complete && object(job.requests) &&
        job.runtimeEmissionCompleteness === 'unknown' && job.managedAdmission === 'not-attempted' &&
        job.analysisAlignment === 'unassessed' && Number.isInteger(job.maxAttempts) &&
        job.maxAttempts >= 1 && job.maxAttempts <= 5, 'unsupported-job');
    need(expected?.matchId === replayId && typeof expected.account === 'string' && expected.account &&
        (expected.accountId === undefined || expected.accountId === accountId) &&
        (expected.arenaId === undefined || id(expected.arenaId)) &&
        (expected.codeId === null || id(expected.codeId)) && (expected.codeVersion === null ||
            Number.isSafeInteger(expected.codeVersion) && expected.codeVersion >= 0), 'job-expectations');
    need(identity?.matchId === replayId && identity.hasReplay === true && identity.status === 'finished' &&
        Array.isArray(identity.players) && identity.players.length === 2 &&
        identity.players.every(p => id(p.userId) && id(p.codeId) && typeof p.username === 'string' &&
            p.username && Number.isSafeInteger(p.version) && p.version >= 0) &&
        ['player1', 'player2'].includes(identity.ownSlot), 'job-identity');
    const own = identity.ownSlot === 'player1' ? 0 : 1;
    need(identity.players[own].userId === accountId && identity.players[1 - own].userId === opponentId &&
        identity.players[own].username === expected.account, 'player-mismatch');
    need(utc(job.createdAt) && Array.isArray(runs) && runs.length, 'job-runs');
    let previous = job.createdAt;
    // With one attempt per endpoint a later successful run can only reuse
    // the first run's receipts. A refresh would require additional attempts.
    for (const [index, run] of runs.entries()) {
        need(run.outcome === complete && typeof run.refresh === 'boolean' && (index === 0 || !run.refresh) &&
            run.authenticated?.id === accountId && run.authenticated.username === expected.account &&
            utc(run.startedAt) && utc(run.completedAt) && previous <= run.startedAt &&
            run.startedAt <= run.completedAt, 'job-runs');
        previous = run.completedAt;
    }
    const { duration } = identity;
    need(Number.isSafeInteger(duration) && duration <= 2000 && lastTick < duration, 'observation-window');
    const plan = requestPlan(duration);
    need(same(plan, job.plan) && Object.keys(job.requests).length === plan.length &&
        plan.every(s => Object.hasOwn(job.requests, s.key)), 'request-plan');
    const frames = plan.filter(s => s.kind === 'replay' && frameEnds.includes(s.end));
    need(frames.length === frameEnds.length, 'frame-selection');
    // Include the registration and both boundary observations, also across log chunks.
    const logs = plan.filter(s => s.kind === 'log' && (inChunk(1, s.end) ||
        inChunk(firstTick, s.end) || inChunk(lastTick + 1, s.end)));
    return new Set([plan[0], ...logs, ...frames].map(spec => spec.key));
}

function verifyReceipt(root, job, spec, seen, previous) {
    const item = job.requests[spec.key];
    // This first reader accepts clean retained jobs only. Never choose between retries.
    need(same(item.spec, spec) && item.success === true && item.conflict === false &&
        Array.isArray(item.attempts) && item.attempts.length === 1, 'request-association');
    const [attempt] = item.attempts;
    need(attempt.state === 'retained' && typeof attempt.id === 'string' &&
        /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(attempt.id) &&
        !seen.has(attempt.id), 'request-attempt');
    seen.add(attempt.id);
    const bytes = read(path.join(root, 'receipts', attempt.id + '.json'), reviewLimits.metadataBytes);
    const r = decode(bytes);
    const url = origin + '/api/game/' + job.identity.matchId + spec.suffix;
    need(same(r, attempt.pendingReceipt) && r.formatVersion === 1 && r.method === 'GET' &&
        r.url === url && r.httpStatus === 200 && r.representation === 'exact decoded HTTP response bytes' &&
        validBuildId(r.bodySha256) && r.bodyFile === 'bodies/' + r.bodySha256 + '.response' &&
        Number.isSafeInteger(r.bytes) && r.bytes > 0 && r.bytes <= (spec.kind === 'metadata' ?
            reviewLimits.metadataBytes : reviewLimits.rawBytes) && r.fingerprintDomain === fingerprintDomain &&
        r.fingerprint === fingerprint(url, r.bodySha256) && same(item.fingerprints, [r.fingerprint]), 'receipt-integrity');
    need(utc(attempt.startedAt) && utc(r.startedAt) && utc(r.completedAt) &&
        previous <= attempt.startedAt && attempt.startedAt <= r.startedAt && r.startedAt <= r.completedAt &&
        r.completedAt <= job.runs[0].completedAt, 'request-time');
    return { receipt: r, attemptId: attempt.id, receiptSha256: sha256(bytes) };
}

function inspectBody(spec, r, bytes, job, buildId) {
    need(sha256(bytes) === r.bodySha256, 'body-integrity');
    const value = decode(bytes);
    if (spec.kind === 'log') checkConsoleEnvelope(value, spec.end);
    else if (spec.kind === 'replay') {
        need(Array.isArray(value) && value.length <= 100 && value.every(f =>
            object(f) && matchesReplayId(f, job.identity.matchId) &&
            (f.buildId === undefined || f.buildId === buildId) &&
            (f.tick === undefined || f.tick === f.gameTime) &&
            Array.isArray(f.objects) && f.objects.length <= 64 &&
            (f.flags === undefined || Array.isArray(f.flags) && f.flags.length <= 7)), 'frame-shape');
    } else {
        need([value, value?.game, value?.game?.game].every(layer =>
            object(layer) && (layer.buildId === undefined || layer.buildId === buildId)), 'metadata-build');
    }
    const validation = validateResponse(spec, bytes, r.httpStatus, job.expected, job.runs[0].authenticated);
    need(validation.status === 'valid' && same(validation, r.validation) &&
        same(validation, job.requests[spec.key].coverage), 'response-validation');
    if (spec.kind === 'metadata') need(same(validation.identity, job.identity), 'metadata-identity');
    return value;
}

function assembleLogs(logs, replayId, buildId, mapId) {
    const { parsed, receipt } = logs[0];
    need(parsed.map && mapChecksum(parsed.map) === mapId, 'missing-registration');
    const time = receipt.completedAt;
    // Logical names for the in-memory analyzer only. Never create or open managed files.
    const file = 'pain_and_gain_map_' + time.replace(/[:.]/g, '-') + '.json';
    const registration = { id: mapId, checksum: mapId, file, registeredAt: time, status: 'validated' };
    const logEvidence = new Map();
    const records = logs.map(({ parsed: log, bytes, receipt: r }) => {
        need(log.buildId === buildId && log.fingerprint === r.bodySha256 &&
            (!log.map || mapChecksum(log.map) === mapId) && !log.coverage.duplicates.length, 'incompatible-log');
        const name = log.gameState.length ? logOutputNames(replayId, log.fingerprint)[2] : null;
        const record = logImportRecord(log, r.url, name, registration, r.completedAt);
        logEvidence.set(record, { responseBytes: bytes,
            bytes: name ? Buffer.from(log.gameState.join('\n') + '\n') : undefined });
        return record;
    });
    const association = { replayId, mapId, buildId, status: 'active', associatedAt: time, retiredFingerprints: [] };
    return { logicalManifest: { version: 2, records, maps: [registration], replays: [association] },
        fingerprints: records.map(r => r.fingerprint), logEvidence,
        mapEvidence: { [file]: { bytes: Buffer.from(savedMapContent(parsed.map)) } } };
}

function load(options) {
    const { file, ledgerSha256, replayId, accountId, opponentId, buildId, firstTick, lastTick, frameEnds } = options;
    need(typeof file === 'string' && path.isAbsolute(file) && path.resolve(file) === file &&
        path.basename(file) === 'ledger.json' && validBuildId(ledgerSha256) && validBuildId(buildId) &&
        [replayId, accountId, opponentId].every(id) && accountId !== opponentId &&
        Number.isSafeInteger(firstTick) && Number.isSafeInteger(lastTick) && firstTick >= 1 &&
        firstTick <= lastTick && lastTick - firstTick < 32 && Array.isArray(frameEnds) &&
        frameEnds.length >= 1 && frameEnds.length <= 3 && frameEnds.every(Number.isSafeInteger), 'invalid-selection');
    const root = path.dirname(file);
    const { bavail, bsize } = fs.statfsSync(root, { bigint: true });
    need(bavail * bsize >= 100_000_000_000n, 'storage-reserve');
    const ledger = read(file, reviewLimits.rawBytes);
    need(sha256(ledger) === ledgerSha256, 'ledger-pin');
    const job = decode(ledger);
    const selection = verifyJob(job, options);
    const seen = new Set(), logs = [], sources = [], responses = [];
    // The entire ordered plan must fit in the first run, including its endpoints.
    let previous = job.runs[0].startedAt, selectedBytes = 0;
    // Validate the entire bounded plan in order, retaining only the selected inputs.
    for (const spec of job.plan) {
        const { receipt: r, attemptId, receiptSha256 } = verifyReceipt(root, job, spec, seen, previous);
        previous = r.completedAt;
        const selected = selection.has(spec.key);
        if (selected) need((selectedBytes += r.bytes) <= reviewLimits.rawTotalBytes, 'selection-byte-limit');
        const bytes = read(path.join(root, r.bodyFile), r.bytes);
        need(bytes.length === r.bytes, 'body-length');
        const value = inspectBody(spec, r, bytes, job, buildId);
        if (!selected) continue;
        responses.push({ key: spec.key, attemptId, receiptSha256, url: r.url, startedAt: r.startedAt,
            completedAt: r.completedAt, bytes: r.bytes, bodySha256: r.bodySha256, fingerprint: r.fingerprint });
        if (spec.kind === 'log') {
            // The console parser uses a logical request key and SHA-256 of decoded bytes.
            const parsed = parseDecodedConsoleJson(bytes, { key: '1/0/' + r.url, uniqueKeys: true, maxTickSpan: 99 });
            need(parsed.kind === 'log', 'invalid-console');
            logs.push({ parsed, bytes, receipt: r });
        } else {
            const kind = spec.kind === 'metadata' ? 'game-metadata' : 'replay-frames';
            sources.push({ record: { replayId, kind, fingerprint: r.fingerprint }, value,
                recomputed: validateScoreBody(kind, bytes), httpFingerprint: r.fingerprint });
        }
    }
    const { coverage, outcome } = retrievalSummary(job);
    need(outcome === complete && same(job.coverage, coverage) && same(coverage.buildIds, [buildId]) &&
        coverage.mapChecksums.length === 1, 'job-coverage');
    const [mapId] = coverage.mapChecksums;
    const provenance = { kind: 'authenticated-http', ledgerSha256, fingerprintDomain, mapId,
        verifiedRequests: job.plan.length, responses };
    return { ...assembleLogs(logs, replayId, buildId, mapId), replayId, firstTick, lastTick,
        sources, provenance, ownSlot: job.identity.ownSlot };
}

export function loadCombatRetrieval(options) {
    try { return load(options); }
    catch (error) {
        // JSON errors can contain response text. System errors can contain private paths.
        if (error instanceof EvidenceError) throw error;
        throw new EvidenceError('invalid-retrieval-input');
    }
}
