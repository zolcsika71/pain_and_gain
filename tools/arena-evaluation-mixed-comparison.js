// Offline comparison of two explicitly selected, previously audited jobs.
import path from 'node:path';
import { createHash } from 'node:crypto';
import { isDeepStrictEqual } from 'node:util';
import { validateDiagnosticTransport } from './arena-evaluation-adapter.js';
import { readResident } from './retrieval-files.js';

const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const isDigest = value => typeof value === 'string' && /^[a-f0-9]{64}$/.test(value);
const activePhases = new Set(['travel', 'guard', 'capture-pending']);
const ordinaryCounters = ['assemblyAdmissionRows', 'safeRecruitmentAdmissionRows',
    'threePointAdmissionRows', 'stageAdmissionRows'];

function requireEvidence(condition, reason) {
    if (!condition) throw new Error(reason);
}

function readBoundJson(directory, name, sha256) {
    requireEvidence(isDigest(sha256), 'missing comparison binding: ' + name);
    const file = path.join(directory, name);
    let bytes;
    try {
        bytes = readResident(file);
    } catch (error) {
        if (error.code === 'ENOENT') throw new Error('missing comparison evidence: ' + name, { cause: error });
        throw error;
    }
    requireEvidence(digest(bytes) === sha256, 'comparison binding changed: ' + name);
    return JSON.parse(bytes);
}

function checkedWindow(metrics, bounds, { build, auditor, matchId, cpuStopMs }) {
    requireEvidence(metrics.auditCompleted === true && metrics.observableAcceptance === true &&
        Array.isArray(metrics.issues) && metrics.issues.length === 0, 'mixed window not accepted');
    requireEvidence(metrics.matchId === matchId && metrics.localMixedBuild === build &&
        metrics.localMixedAuditSha256 === auditor, 'mixed window source mismatch');
    requireEvidence(isDeepStrictEqual(metrics.selectedTicks, bounds), 'mixed window bounds mismatch');
    requireEvidence(Number.isFinite(metrics.ordinaryCpuMaxMs) && metrics.ordinaryCpuMaxMs > 0 &&
        metrics.ordinaryCpuMaxMs < cpuStopMs, 'mixed window CPU invalid');

    const [first, last] = bounds;
    const { rows } = metrics;
    requireEvidence(Array.isArray(rows) && rows.length === last - first + 1 &&
        metrics.diagnosticTicks === rows.length && rows.every((row, i) => row?.tick === first + i),
    'mixed window coverage incomplete');

    const active = rows.filter(row => row.contest?.localMixed === true && activePhases.has(row.contest.phase));
    const ids = active.map(row => row.tick);
    requireEvidence(metrics.localMixedActiveTicks === ids.length &&
        isDeepStrictEqual(metrics.localMixedActiveTickIds, ids), 'mixed exercise counter mismatch');
    for (const name of ordinaryCounters) {
        const admissions = metrics[name];
        requireEvidence(Array.isArray(admissions) && admissions.every(row =>
            rows[row.tick - first]?.contest?.localMixed !== true), 'mixed credit in ordinary mechanism');
    }
    return ids;
}

function readArm({ directory, reviewSha256, matchId, build, auditor }, cpuStopMs) {
    requireEvidence(typeof directory === 'string' && path.isAbsolute(directory) &&
        typeof matchId === 'string' && /^[a-f0-9]{24}$/.test(matchId) &&
        isDigest(build) && isDigest(auditor), 'mixed comparison scope invalid');

    const review = readBoundJson(directory, 'result.json', reviewSha256);
    requireEvidence(review.mode === 'diagnostic' && review.matchId === matchId && review.build === build &&
        review.valid === true && Array.isArray(review.issues) && review.issues.length === 0 &&
        Number.isFinite(review.cpuMaxMs) && review.cpuMaxMs > 0 && review.cpuMaxMs < cpuStopMs &&
        ['Victory', 'Defeat', 'Draw'].includes(review.metadataResult), 'mixed collector result not accepted');

    const slot = path.join(directory, 'execution/slot01');
    const transport = readBoundJson(slot, 'transport.json', review.bindings?.['transport.json']);
    requireEvidence(transport.matchId === matchId &&
        transport.shutdown === 'ticket-release-acknowledged-and-child-exit-confirmed' &&
        isDeepStrictEqual(transport.opponentBinding, review.opponentBinding) &&
        typeof transport.opponentBinding?.codeId === 'string' && transport.opponentBinding.codeId.length > 0 &&
        Number.isSafeInteger(transport.opponentBinding.version) && transport.opponentBinding.version >= 1,
    'mixed transport identity mismatch');
    const windows = validateDiagnosticTransport(transport);
    const reports = { opening: 'metrics.json', middle: 'middle-metrics.json', tail: 'tail-metrics.json' };
    const counts = {};
    const contestByTick = new Map();
    const activeTickIds = new Set();

    for (const [name, bounds] of Object.entries(windows)) {
        const file = reports[name];
        const metrics = readBoundJson(slot, file, review.bindings[file]);
        if (name === 'middle') {
            requireEvidence(review.middle?.status === 'audited' && metrics.contextTick === 150 &&
                review.middle.contextTick === 150 && isDeepStrictEqual(review.middle.selectedTicks, bounds),
            'mixed middle context mismatch');
        }
        const ids = checkedWindow(metrics, bounds, { build, auditor, matchId, cpuStopMs });
        counts[name] = ids.length;
        for (const row of metrics.rows) {
            if (contestByTick.has(row.tick)) {
                requireEvidence(isDeepStrictEqual(contestByTick.get(row.tick), row.contest),
                    'mixed overlapping evidence conflicts');
            } else {
                contestByTick.set(row.tick, row.contest);
            }
        }
        for (const tick of ids) activeTickIds.add(tick);
    }

    if (!windows.middle) {
        requireEvidence(review.middle?.status === 'not-applicable' &&
            !Object.hasOwn(review.bindings, reports.middle), 'unexpected mixed middle report');
    }
    return { matchId, build, outcome: review.metadataResult, opponent: review.opponentBinding,
        duration: transport.terminalMetadata.identity.duration, synthetic: transport.synthetic === true,
        windows: counts, mixedActiveTicks: activeTickIds.size, tickIds: [...activeTickIds].sort((a, b) => a - b) };
}

export function compareRetainedMixedExercise({ baseline, candidate, cpuStopMs = 80 }) {
    requireEvidence(Number.isFinite(cpuStopMs) && cpuStopMs > 0 && cpuStopMs <= 80,
        'mixed comparison CPU threshold invalid');
    requireEvidence(baseline.matchId !== candidate.matchId && baseline.build !== candidate.build &&
        baseline.auditor === candidate.auditor, 'mixed comparison arms mismatch');
    const parent = readArm(baseline, cpuStopMs);
    const trial = readArm(candidate, cpuStopMs);
    requireEvidence(parent.synthetic === trial.synthetic, 'mixed comparison evidence kinds differ');
    requireEvidence(isDeepStrictEqual(parent.opponent, trial.opponent), 'mixed comparison opponents differ');
    requireEvidence(parent.mixedActiveTicks === 0, 'mixed baseline unexpectedly exercised');
    return { baseline: parent, candidate: trial, exercise: trial.mixedActiveTicks > 0 ? 'observed' : 'unexercised' };
}
