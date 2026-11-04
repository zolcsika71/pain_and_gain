#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { isDeepStrictEqual as equal } from 'node:util';
import { discoverMatches } from './discover-matches.js';
import { retrieveIntent } from './retrieve-intent.js';
import { resident, directoryChain, readResident, publish, syncDirectory, acquireWriter,
    RetrievalError, normalizedError, withCleanup, errorDetails } from './retrieval-files.js';

export const collectionLimits = Object.freeze({ cycles: 3, pollMs: 60000, jobsPerCycle: 1,
    concurrentWorkers: 1, runtimeMs: 1800000, jobDispatches: 3, runs: 100, matches: 2000,
    stateBytes: 4000000, discoveryRequests: 100, discoverySweeps: 3, discoveryRuntimeMs: 600000,
    reservedGetRequests: 600, reservedGetBytes: 3936000000 });
const id = value => typeof value === 'string' && /^[a-f0-9]{24}$/.test(value);
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const json = value => JSON.stringify(value, null, 2) + '\n';
const fail = reason => { throw new RetrievalError(reason); };
const readJson = (file, limit = collectionLimits.stateBytes) => {
    if (resident(file).size > limit) fail('collection-state-limit');
    return JSON.parse(readResident(file));
};
function scopeFor(value) {
    if (!value || !id(value.accountId) || !id(value.arenaId) || typeof value.account !== 'string' || !value.account ||
        value.startPolicy !== 'exclude-first-observed-ids' || value.acceptUnseenHistory !== true ||
        Object.keys(value).some(k => !['account', 'accountId', 'arenaId', 'startPolicy', 'acceptUnseenHistory'].includes(k))) fail('explicit-scope-required');
    return { version: 1, expected: { account: value.account, accountId: value.accountId, arenaId: value.arenaId },
        startPolicy: value.startPolicy, acceptUnseenHistory: true };
}
function sleep(ms, signal) {
    return new Promise((resolve, reject) => {
        const stop = () => { clearTimeout(timer); signal?.removeEventListener('abort', stop); reject(new RetrievalError('interrupted')); };
        const timer = setTimeout(() => { signal?.removeEventListener('abort', stop); resolve(); }, ms);
        signal?.addEventListener('abort', stop, { once: true });
        if (signal?.aborted) stop();
    });
}

// Only these existing, bounded interfaces perform discovery or retrieval. No transport here.
export async function collectMatches({ spool, initialize = null, cycles = collectionLimits.cycles,
    pollMs = collectionLimits.pollMs, signal, discover = discoverMatches, handoff = retrieveIntent,
    lock = acquireWriter, clock = Date.now, pause = sleep, checkpointHook = () => {} }) {
    if (!spool || !Number.isSafeInteger(cycles) || cycles < 1 || cycles > collectionLimits.cycles ||
        !Number.isSafeInteger(pollMs) || pollMs < collectionLimits.pollMs || pollMs > 300000) fail('invalid-options');
    const requestedScope = initialize === null ? null : scopeFor(initialize);
    directoryChain(path.resolve(spool)); resident(path.resolve(spool), true);
    const root = fs.realpathSync(spool), repository = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
    if (root === repository || root.startsWith(repository + path.sep) || root.split(path.sep).includes('Cache_Data')) fail('unsafe-spool');
    const directory = path.join(root, 'collection');
    if (!fs.existsSync(directory)) {
        if (!requestedScope) fail('collection-not-initialized');
        // Creating the control directory must not race discovery's output checks.
        const releaseRoot = await lock(root); let failure;
        try { if (!fs.existsSync(directory)) { fs.mkdirSync(directory, { mode: 0o700 }); syncDirectory(root); } }
        catch (error) { failure = normalizedError(error, 'collection-failed'); throw failure; }
        finally { try { await releaseRoot(); } catch (error) { const e = withCleanup(failure, error, 'collection-lock-cleanup-failed'); if (!failure) throw e; } }
    }
    resident(directory, true);
    const release = await lock(directory); // Held for the whole finite invocation, including cleanup.
    let failure, state, run;
    const controller = new AbortController(), started = clock();
    const abort = () => controller.abort();
    signal?.addEventListener('abort', abort, { once: true }); if (signal?.aborted) abort();
    const timer = setTimeout(abort, collectionLimits.runtimeMs);
    const guard = () => {
        release.assertHeld();
        if (clock() - started >= collectionLimits.runtimeMs) fail('collection-runtime-budget');
        if (controller.signal.aborted) fail('interrupted');
    };
    const stamp = () => new Date(clock()).toISOString();
    const stateFile = path.join(directory, 'state.json'), scopeFile = path.join(directory, 'scope.json'), baselineFile = path.join(directory, 'baseline.json');
    const save = () => {
        release.assertHeld(); const bytes = Buffer.from(json(state));
        if (bytes.length > collectionLimits.stateBytes) fail('collection-state-limit');
        publish(stateFile, bytes, true);
    };
    try {
        guard();
        let scope;
        if (fs.existsSync(scopeFile)) {
            scope = readJson(scopeFile);
            if (!equal(scope, scopeFor({ ...scope.expected, startPolicy: scope.startPolicy, acceptUnseenHistory: scope.acceptUnseenHistory })) ||
                (requestedScope && !equal(scope, requestedScope))) fail('collection-scope-conflict');
        } else {
            if (!requestedScope || fs.existsSync(stateFile) || fs.existsSync(baselineFile)) fail('collection-scope-missing');
            scope = requestedScope; publish(scopeFile, json(scope));
        }
        const scopeSha256 = sha(readResident(scopeFile));
        if (fs.existsSync(stateFile)) {
            state = readJson(stateFile);
            if (state.version !== 1 || state.scopeSha256 !== scopeSha256 || !Array.isArray(state.runs) ||
                !state.queue || typeof state.queue !== 'object' || Array.isArray(state.queue)) fail('collection-state-conflict');
        } else {
            if (fs.existsSync(baselineFile)) fail('collection-state-missing');
            state = { version: 1, scopeSha256, baselineSha256: null, baselineCommitment: null, queue: {}, progress: null, runs: [] }; save();
        }
        // Legacy state has no pre-publication commitment: never infer one from disk.
        if (!Object.hasOwn(state, 'baselineCommitment')) fail('collection-baseline-commitment-missing');
        if (state.runs.length >= collectionLimits.runs || Object.keys(state.queue).length > collectionLimits.matches) fail('collection-state-limit');
        for (const [key, job] of Object.entries(state.queue)) {
            if (!id(job?.matchId) || key !== scope.expected.accountId + '/' + job.matchId || job.key !== key ||
                job.identity?.matchId !== job.matchId || job.identity.accountId !== scope.expected.accountId ||
                job.identity.account !== scope.expected.account || job.identity.arenaId !== scope.expected.arenaId ||
                job.output !== path.join(root, 'retrieval', scope.expected.accountId, job.matchId) ||
                !Number.isSafeInteger(job.dispatches) || job.dispatches < 0 || job.dispatches > collectionLimits.jobDispatches ||
                !Number.isFinite(job.nextAt) ||
                !['unresolved', 'blocked', 'queued', 'dispatching', 'retry-wait', 'attention', 'partial', 'retrieved'].includes(job.state)) fail('collection-job-conflict');
        }
        let baseline;
        if (state.baselineCommitment !== null) {
            const commitment = state.baselineCommitment;
            if (typeof commitment?.bytes !== 'string' || !/^[a-f0-9]{64}$/.test(commitment.sha256) ||
                sha(commitment.bytes) !== commitment.sha256 ||
                (state.baselineSha256 !== null && state.baselineSha256 !== commitment.sha256)) fail('collection-baseline-commitment-conflict');
            try { baseline = JSON.parse(commitment.bytes); } catch { fail('collection-baseline-commitment-conflict'); }
            if (baseline?.version !== 1 || baseline.scopeSha256 !== scopeSha256 || !Array.isArray(baseline.excludedIds) ||
                baseline.excludedIds.length > collectionLimits.matches || baseline.excludedIds.some(k => !id(k)) ||
                !equal(baseline.excludedIds, [...new Set(baseline.excludedIds)].sort()) ||
                baseline.discovery?.enumeration !== 'available-history-enumerated' ||
                !state.runs.some(r => equal(r.initialDiscovery, baseline.discovery))) fail('collection-baseline-commitment-conflict');
            if (fs.existsSync(baselineFile)) {
                if (resident(baselineFile).size > collectionLimits.stateBytes ||
                    !readResident(baselineFile).equals(Buffer.from(commitment.bytes))) fail('collection-baseline-conflict');
            } else {
                if (state.baselineSha256 !== null) fail('collection-baseline-missing');
                // Finish only the previously committed publication, never rediscover exclusions.
                publish(baselineFile, commitment.bytes); checkpointHook('baseline-published');
            }
            if (state.baselineSha256 === null) {
                state.baselineSha256 = commitment.sha256; save(); checkpointHook('baseline-checkpointed');
            }
        } else {
            if (fs.existsSync(baselineFile) || state.baselineSha256 !== null) fail('collection-baseline-commitment-missing');
            if (!requestedScope) fail('collection-baseline-missing');
        }
        for (const prior of state.runs) if (!prior.completedAt) prior.outcome = 'interrupted';
        for (const job of Object.values(state.queue)) if (job.state === 'dispatching') {
            job.state = job.dispatches < collectionLimits.jobDispatches ? 'retry-wait' : 'attention';
            if (job.dispatches >= collectionLimits.jobDispatches) job.requiresAttention = true;
            job.nextAt = clock(); job.reason = 'interrupted-dispatch';
        }
        run = { startedAt: stamp(), initialize: !!requestedScope, outcome: 'running', reservedGetRequests: 0,
            reservedGetBytes: 0, cycles: [], runtimeEmissionCompleteness: 'unknown', managedAdmission: 'not-attempted', analysisAlignment: 'unassessed' };
        state.runs.push(run); save();
        const reserve = kind => {
            guard(); const bytes = kind === 'discovery' ? 800000000 : 512000000;
            if (run.reservedGetRequests + 100 > collectionLimits.reservedGetRequests ||
                run.reservedGetBytes + bytes > collectionLimits.reservedGetBytes) fail('collection-request-byte-budget');
            run.reservedGetRequests += 100; run.reservedGetBytes += bytes; save();
        };
        const snapshot = async result => {
            guard(); const releaseRoot = await lock(root); let operationFailure;
            try {
                const file = path.join(root, 'discovery.json');
                if (resident(file).size > 32000000) fail('discovery-ledger-limit');
                const bytes = readResident(file);
                const l = JSON.parse(bytes), latest = l.runs?.at(-1);
                if (l.version !== 1 || !equal(l.expected, scope.expected) || latest?.id !== result.id ||
                    !latest.completedAt || latest.inFlight || l.pendingResponse || l.pendingIntent || !l.observed || !l.intents) fail('discovery-snapshot-conflict');
                if (Object.keys(l.observed).length > collectionLimits.matches) fail('collection-match-limit');
                return { ledger: l, proof: { runId: latest.id, ledgerSha256: sha(bytes), enumeration: latest.enumeration,
                    gaps: latest.gaps, unresolved: latest.unresolved, completenessGaps: latest.completenessGaps,
                    losslessCatchUp: 'unqualified' } };
            } catch (error) { operationFailure = normalizedError(error, 'collection-snapshot-failed'); throw operationFailure; }
            finally { try { await releaseRoot(); } catch (error) { const e = withCleanup(operationFailure, error, 'collection-lock-cleanup-failed'); if (!operationFailure) throw e; } }
        };
        const discoverOnce = async () => {
            reserve('discovery');
            const result = await discover({ output: root, ...scope.expected, maxRequests: 100, maxSweeps: 3,
                maxRuntimeMs: Math.min(600000, collectionLimits.runtimeMs - (clock() - started)), signal: controller.signal });
            guard(); return snapshot(result);
        };
        if (requestedScope) {
            if (!baseline) {
                const current = await discoverOnce();
                run.initialDiscovery = current.proof; save();
                if (current.proof.enumeration !== 'available-history-enumerated') fail('baseline-enumeration-incomplete');
                if (Object.keys(current.ledger.observed).some(k => !id(k))) fail('discovery-match-invalid');
                baseline = { version: 1, scopeSha256, createdAt: stamp(), excludedIds: Object.keys(current.ledger.observed).sort(),
                    discovery: current.proof, coverage: 'observed-id-baseline-only; unknown history explicitly accepted' };
                checkpointHook('baseline-precommit');
                const bytes = json(baseline);
                state.baselineCommitment = { bytes, sha256: sha(bytes) }; save(); checkpointHook('baseline-committed');
                publish(baselineFile, bytes); checkpointHook('baseline-published');
                state.baselineSha256 = state.baselineCommitment.sha256; save(); checkpointHook('baseline-checkpointed');
            }
            run.outcome = 'scope-initialized-with-coverage-gaps';
        } else {
            const excluded = new Set(baseline.excludedIds);
            for (let cycle = 0; cycle < cycles; cycle++) {
                guard();
                const currentCycle = { index: cycle, startedAt: stamp(), phase: 'discovering' };
                run.cycles.push(currentCycle); save();
                const current = await discoverOnce(), l = current.ledger;
                currentCycle.discovery = current.proof;
                for (const matchId of Object.keys(l.observed).sort()) {
                    if (!id(matchId)) fail('discovery-match-invalid');
                    if (excluded.has(matchId)) continue;
                    const observed = l.observed[matchId], indexed = l.intents[matchId];
                    if (observed.identity?.matchId !== matchId || observed.identity.accountId !== scope.expected.accountId ||
                        observed.identity.account !== scope.expected.account || observed.identity.arenaId !== scope.expected.arenaId) fail('discovery-identity-mismatch');
                    const key = scope.expected.accountId + '/' + matchId;
                    let job = state.queue[key];
                    if (!job) job = state.queue[key] = { key, matchId, identity: observed.identity, intentSha256: indexed?.sha256 ?? null,
                        output: path.join(root, 'retrieval', scope.expected.accountId, matchId), state: 'unresolved', dispatches: 0, nextAt: 0 };
                    if (!equal(job.identity, observed.identity) || (job.intentSha256 && indexed?.sha256 !== job.intentSha256)) job.conflict = true;
                    if (job.conflict || indexed?.blocked || observed.conflict || l.identityFailures?.[matchId]?.length) job.state = 'blocked';
                    else if (job.requiresAttention) job.state = job.result?.outcome === 'partial' ? 'partial' : 'attention';
                    else if (!indexed || indexed.eligible !== true || observed.status !== 'finished' || observed.hasReplay !== true) job.state = 'unresolved';
                    else {
                        job.intentSha256 ??= indexed.sha256;
                        if (['unresolved', 'queued'].includes(job.state)) job.state = job.retrieved ? 'retrieved' : 'queued';
                    }
                }
                if (Object.keys(state.queue).length > collectionLimits.matches) fail('collection-match-limit');
                save(); checkpointHook('queue-published');
                state.progress = current.proof; currentCycle.phase = 'queued'; save(); checkpointHook('discovery-checkpointed');
                const eligible = Object.values(state.queue).filter(j => ['queued', 'retry-wait'].includes(j.state) && j.nextAt <= clock())
                    .sort((a, b) => a.key.localeCompare(b.key)).slice(0, collectionLimits.jobsPerCycle);
                for (const job of eligible) {
                    guard();
                    if (job.dispatches >= collectionLimits.jobDispatches) { job.state = 'attention'; job.reason = 'dispatch-budget-exhausted'; save(); continue; }
                    reserve('handoff'); job.dispatches++; job.state = 'dispatching'; job.lastStartedAt = stamp(); save();
                    checkpointHook('dispatch-checkpointed', job.key);
                    try {
                        // Handoff revalidates exact current evidence/eligibility while holding its spool lock.
                        const result = await handoff({ spool: root, accountId: scope.expected.accountId, matchId: job.matchId, signal: controller.signal });
                        checkpointHook('worker-returned', job.key); guard();
                        if (result.key !== job.key || result.output !== job.output ||
                            !['retrieved-all-planned-responses', 'partial'].includes(result.outcome)) fail('handoff-result-invalid');
                        job.state = result.outcome === 'partial' ? 'partial' : 'retrieved';
                        job.requiresAttention = result.outcome === 'partial';
                        job.retrieved = result.outcome === 'retrieved-all-planned-responses';
                        job.result = { outcome: result.outcome, requests: result.requests, decodedBytes: result.decodedBytes,
                            runtimeEmissionCompleteness: 'unknown', managedAdmission: 'not-attempted', analysisAlignment: 'unassessed' };
                        job.completedAt = stamp(); save();
                    } catch (error) {
                        const primary = normalizedError(error, 'collection-handoff-failed');
                        job.error = errorDetails(primary);
                        const busy = primary.code === 'job-locked' && !primary.cleanupFailures?.length;
                        const interrupted = primary.code === 'interrupted' && !primary.cleanupFailures?.length;
                        job.requiresAttention = (!busy && !interrupted) || job.dispatches >= collectionLimits.jobDispatches;
                        job.state = interrupted ? 'dispatching' : busy && job.dispatches < collectionLimits.jobDispatches ? 'retry-wait' : 'attention';
                        job.nextAt = clock() + 60000 * 2 ** (job.dispatches - 1);
                        try { save(); } catch (cleanup) { withCleanup(primary, cleanup, 'failure-checkpoint-failed'); throw primary; }
                        if (!busy) throw primary;
                    }
                }
                currentCycle.phase = 'finished'; currentCycle.completedAt = stamp(); save();
                if (cycle + 1 < cycles) { await pause(pollMs, controller.signal); guard(); }
            }
            run.outcome = Object.values(state.queue).some(j => j.state !== 'retrieved') ||
                run.cycles.some(c => c.discovery.enumeration !== 'available-history-enumerated' || c.discovery.gaps?.length || c.discovery.unresolved?.length)
                ? 'partial-with-gaps' : 'bounded-cycle-finished-with-coverage-gaps';
        }
        run.completedAt = stamp(); save();
        return { ...run, output: root, scopeSha256, baselineSha256: state.baselineSha256,
            queueStates: Object.fromEntries(Object.entries(state.queue).map(([k, j]) => [k, j.state])), losslessCatchUp: 'unqualified' };
    } catch (error) {
        failure = normalizedError(error, 'collection-failed');
        if (run) { run.outcome = 'partial-with-gaps'; run.error = errorDetails(failure); run.completedAt = stamp();
            try { save(); } catch (cleanup) { withCleanup(failure, cleanup, 'failure-checkpoint-failed'); } }
        throw failure;
    } finally {
        clearTimeout(timer); signal?.removeEventListener('abort', abort);
        try { await release(); } catch (cleanup) { const e = withCleanup(failure, cleanup, 'collection-lock-cleanup-failed'); if (!failure) throw e; }
    }
}

async function main() {
    const [command, spool, ...args] = process.argv.slice(2);
    const options = { spool };
    if (command === 'init' && args.length === 5 && args[3] === 'exclude-first-observed-ids' && args[4] === '--accept-unseen-history') {
        options.initialize = { account: args[0], accountId: args[1], arenaId: args[2], startPolicy: args[3], acceptUnseenHistory: true };
    } else if (command === 'run' && args.length <= 2) {
        if (args[0] !== undefined) options.cycles = Number(args[0]);
        if (args[1] !== undefined) options.pollMs = Number(args[1]);
    } else fail('invalid-options');
    const controller = new AbortController(), stop = () => controller.abort();
    process.once('SIGINT', stop); process.once('SIGTERM', stop);
    try { const result = await collectMatches({ ...options, signal: controller.signal }); console.log(JSON.stringify(result));
        if (result.outcome === 'partial-with-gaps') process.exitCode = 2;
    } finally { process.removeListener('SIGINT', stop); process.removeListener('SIGTERM', stop); }
}
if (process.argv[1] === fileURLToPath(import.meta.url)) main().catch(error => {
    console.error(JSON.stringify({ outcome: 'partial-with-gaps', ...errorDetails(error, 'collection-failed') })); process.exitCode = 2;
});
