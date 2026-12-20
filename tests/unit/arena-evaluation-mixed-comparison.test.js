import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { diagnosticLogSpecs, diagnosticReviewWindows } from '../../tools/arena-evaluation-adapter.js';
import { compareRetainedMixedExercise } from '../../tools/arena-evaluation-mixed-comparison.js';

const auditor = '9'.repeat(64);
const opponentBinding = { username: 'Generated opponent', codeId: '2'.repeat(24), version: 1 };
const duration = 251;
const reportNames = { opening: 'metrics.json', middle: 'middle-metrics.json', tail: 'tail-metrics.json' };

function writeJson(dir, filename, value) {
    const bytes = JSON.stringify(value);
    fs.writeFileSync(path.join(dir, filename), bytes);
    return createHash('sha256').update(bytes).digest('hex');
}

function writeArm(root, marker, edit = () => {}) {
    const directory = path.join(root, marker);
    const slot = path.join(directory, 'execution/slot01');
    fs.mkdirSync(slot, { recursive: true });
    const build = marker.repeat(64);
    const matchId = marker.repeat(24);
    const windows = diagnosticReviewWindows(duration);
    const bindings = {};
    for (const [name, selectedTicks] of Object.entries(windows)) {
        const [first, last] = selectedTicks;
        const rows = Array.from({ length: last - first + 1 }, (_, index) => {
            const tick = first + index;
            return { tick, ...(marker === 'b' && tick >= 151 && tick <= 210 ?
                { contest: { localMixed: true, phase: 'travel' } } : {}) };
        });
        const active = rows.filter(row => row.contest).map(row => row.tick);
        const metrics = { matchId, auditCompleted: true, observableAcceptance: true, issues: [],
            localMixedBuild: build, localMixedAuditSha256: auditor, selectedTicks, rows,
            diagnosticTicks: rows.length, ordinaryCpuMaxMs: 1,
            localMixedActiveTicks: active.length, localMixedActiveTickIds: active,
            assemblyAdmissionRows: [], safeRecruitmentAdmissionRows: [], threePointAdmissionRows: [],
            stageAdmissionRows: [], ...(name === 'middle' ? { contextTick: 150 } : {}) };
        edit(name, metrics);
        const file = reportNames[name];
        bindings[file] = writeJson(slot, file, metrics);
    }
    const transport = { synthetic: true, matchId, opponentBinding, reviewWindows: windows, retries: 0,
        terminalMetadata: { identity: { duration } },
        shutdown: 'ticket-release-acknowledged-and-child-exit-confirmed',
        requests: [{ suffix: '', end: null }, ...diagnosticLogSpecs(duration)].map(row => ({ ...row, bytes: 1 })) };
    bindings['transport.json'] = writeJson(slot, 'transport.json', transport);
    const reviewSha256 = writeJson(directory, 'result.json', {
        matchId, build, mode: 'diagnostic', valid: true, issues: [], metadataResult: 'Defeat',
        opponentBinding, cpuMaxMs: 1, bindings,
        middle: { status: 'audited', selectedTicks: windows.middle, contextTick: 150 },
    });
    return { directory, matchId, build, auditor, reviewSha256 };
}

function comparison(t, edit) {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'mixed-comparison-'));
    t.after(() => fs.rmSync(root, { recursive: true, force: true }));
    return { baseline: writeArm(root, 'a'), candidate: writeArm(root, 'b', edit) };
}

test('offline comparison counts the 60 unique middle exercise ticks and requires the middle report', t => {
    const inputs = comparison(t);
    const result = compareRetainedMixedExercise(inputs);
    assert.equal(result.baseline.mixedActiveTicks, 0);
    assert.equal(result.candidate.mixedActiveTicks, 60);
    assert.deepEqual(result.candidate.windows, { opening: 0, tail: 10, middle: 60 });
    assert.deepEqual(result.candidate.tickIds, Array.from({ length: 60 }, (_, index) => 151 + index));
    assert.equal(result.exercise, 'observed');
    assert.equal(result.candidate.synthetic, true);

    fs.unlinkSync(path.join(inputs.candidate.directory, 'execution/slot01/middle-metrics.json'));
    assert.throws(() => compareRetainedMixedExercise(inputs), /missing comparison evidence: middle-metrics/);
});

test('conflicting audited overlap cannot be counted as one observation', t => {
    const inputs = comparison(t, (name, metrics) => {
        if (name === 'tail') metrics.rows[0].contest.phase = 'guard';
    });
    assert.throws(() => compareRetainedMixedExercise(inputs), /overlapping evidence conflicts/);
});

test('middle CPU safety applies even if the collector summary is below the limit', t => {
    const inputs = comparison(t, (name, metrics) => {
        if (name === 'middle') metrics.ordinaryCpuMaxMs = 80;
    });
    assert.throws(() => compareRetainedMixedExercise(inputs), /mixed window CPU invalid/);
});

test('changed retained metrics fail the result binding', t => {
    const inputs = comparison(t);
    const file = path.join(inputs.candidate.directory, 'execution/slot01/middle-metrics.json');
    fs.appendFileSync(file, '\n');
    assert.throws(() => compareRetainedMixedExercise(inputs), /comparison binding changed: middle-metrics/);
});
