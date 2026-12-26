import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import * as evidence from '../fixtures/qualification-evidence.js';
import { correlateReview } from '../../tools/replay-combat.js';
import { sha256, validActionAttempt, validActionDecision } from '../../tools/replay-logs.js';

const replayId = 'c'.repeat(24), buildId = 'd'.repeat(64);

function fixture(t) {
    const root = evidence.evidenceTemp(path.join(fs.realpathSync(os.tmpdir()), 'pain-combat-'));
    t.after(() => evidence.disposeFixture(root, { recursive: true, force: true }));
    const file = path.join(root, 'review.json');
    const unit = (id, x, hits) => ({ id, x, y: 1, hits, hitsMax: 200, fatigue: 0,
        my: id === 'us', activeBodyParts: { ranged_attack: hits < 100 ? 0 : 1, heal: 1, attack: 1 } });
    const selectedStates = [11, 12].map((tick, i) => ({ tick, buildId, phase: 'before-actions',
        type: 'game-state', selectedFlagId: null, flags: [],
        creeps: [unit('us', 1 + i, 101 - 5 * i), unit('them', 2 - i, 200)] }));
    const selectedFrames = selectedStates.map((s, i) => ({ gameTime: 5 + i, flags: [],
        creeps: s.creeps.map(({ id, x, y, hits, hitsMax, my }) => ({ id, x, y, hits, hitsMax,
            user: my ? 'player1' : 'player2', actionLog: {} })) }));
    selectedFrames[1].creeps[0].actionLog = { rangedAttack: { x: 2, y: 1 }, attacked: { x: 2, y: 1 } };
    selectedFrames[1].creeps[1].actionLog = { attack: { x: 1, y: 1 }, attacked: { x: 1, y: 1 } };
    const envelope = { buildId, tick: 11, actorId: 'us', formatVersion: 1 };
    const selectedActions = ['movement', 'healing', 'combat'].map((channel, i) => ({
        ...envelope, type: 'action-decision', sequence: i, recordId: '11:' + i, decisionId: '11:' + i,
        phase: i ? 'tactics' : 'movement', channel, reason: 'fixture', outcome: i === 2 ? 'selected' : 'no-action',
        actions: i === 2 ? [{ method: 'rangedAttack', actionId: '11:2#0',
            target: { kind: 'creep', id: 'them', x: 2, y: 1 } }] : [],
    }));
    selectedActions.push({ ...envelope, ...selectedActions[2].actions[0], type: 'action-attempt',
        sequence: 3, recordId: '11:3', decisionId: '11:2', phase: 'tactics', channel: 'combat', returnCode: 0 });
    const review = { replayId, buildId, metadata: { ours: 'player1', opponent: 'player2', gameScalars: { _id: replayId } },
        selectedFrames, selectedActions, selectedStates, coverage: { completeDiagnosticTicks: 2, issues: [] },
        inventory: ['', '/log/14', '/replay/6'].map(suffix => ({ suffix, fingerprint: sha256(suffix),
            key: '1/0/https://arena.screeps.com/api/game/' + replayId + suffix })) };
    function run(input = review, first = 11, last = first) {
        const bytes = JSON.stringify(input);
        fs.writeFileSync(file, bytes);
        return correlateReview(file, sha256(bytes), replayId, first, last);
    }
    return { file, review, run, selectedActions, selectedStates, selectedFrames };
}

function massFixture(t) {
    const f = fixture(t);
    const [, , decision, attempt] = f.selectedActions;
    for (const a of [decision.actions[0], attempt]) {
        a.method = 'rangedMassAttack';
        a.target = { kind: 'position', id: null, x: 1, y: 1 };
    }
    f.selectedFrames[1].creeps[0].actionLog = { rangedMassAttack: {} };
    return f;
}

test('independent non-unit offset, pre-swap targeting, recipient markers and net changes', t => {
    const { run } = fixture(t);
    const r = run();
    assert.deepEqual(run(), r);
    assert.equal(r.status, 'correlated');
    assert.equal(r.segments[0].offset, 6);
    assert.equal(r.summary.changedOccupants, 2);
    const tick = r.ticks[0];
    assert.equal(tick.calls[0].execution, 'matched');
    assert.equal(tick.markers[0].targetId, 'them');
    assert.deepEqual(tick.markers[0].postOccupants, ['us']);
    assert.equal(tick.recipients[0].possibleSourceId, 'them');
    assert.equal(tick.changes[0].hpDelta, -5);
    assert.equal(tick.changes[0].subsequentParts.ranged_attack, 0);
    assert.deepEqual(tick.changes[0].displacement, { dx: 1, dy: 0 });
});

test('mass is targetless, distinguishes potential recipients, rejects argument and wrong channel', t => {
    const { run, selectedActions, selectedFrames } = massFixture(t);
    const tick = run().ticks[0];
    assert.equal(tick.calls[0].execution, 'matched');
    assert.equal(tick.markers[0].targetId, null);
    assert.deepEqual(tick.markers[0].potentialRecipientIds, ['them']);
    const [, , d, a] = selectedActions;
    for (const target of [null, { kind: 'creep', id: 'them', x: 2, y: 1 },
        { ...a.target, x: 100 }, { ...a.target, y: -1 }, { ...a.target, id: 'us' }]) {
        assert(!validActionDecision({ ...d, actions: [{ ...d.actions[0], target }] }));
        assert(!validActionAttempt({ ...a, target }));
    }
    assert(!validActionAttempt({ ...a, channel: 'healing' }));
    assert(!validActionAttempt({ ...a, args: ['them'] }));
    assert(!validActionDecision({ ...d, actions: [{ ...d.actions[0], arguments: [a.target] }] }));
    selectedFrames[1].creeps[0].actionLog.rangedMassAttack = { x: 1, y: 1 };
    assert.equal(run().status, 'unresolved');
    a.target.x = d.actions[0].target.x = 2;
    assert.equal(run().ticks[0].issues[0].reason, 'mass-origin-mismatch');
});

test('healing markers remain separate from HP and mass accounting', t => {
    const { selectedFrames, run } = massFixture(t);
    const [, b] = selectedFrames[1].creeps;
    b.actionLog = { rangedHeal: { x: 2, y: 1 }, healed: { x: 2, y: 1 } };
    assert.equal(run().summary.enemy.rangedHeal, 1);
    assert.equal(run().ticks[0].recipients[0].possibleSourceId, 'them');
    b.actionLog = { heal: { x: 2, y: 1 } };
    assert.equal(run().summary.enemy.heal, 1);
    assert.equal(run().ticks[0].changes[1].hpDelta, 0);
});

for (const mode of ['unarmed', 'no-heal-part', 'absent-shot', 'wrong-victim']) {
    test(`recipient cannot claim an impossible source: ${mode}`, t => {
        const { run, selectedStates: states, selectedFrames: frames } = fixture(t);
        const [us, them] = frames[1].creeps;
        if (mode === 'no-heal-part') {
            states[0].creeps[0].activeBodyParts.heal = 0;
            us.actionLog.healed = { x: 1, y: 1 };
        } else {
            delete them.actionLog.attack;
            if (mode === 'unarmed') states[0].creeps[1].activeBodyParts = { move: 1 };
            if (mode === 'wrong-victim') {
                for (const s of [...states, ...frames]) s.creeps.push({ ...s.creeps[1],
                    id: 'enemy2', x: 3, actionLog: {} });
                them.actionLog.heal = { x: 3, y: 1 };
                them.actionLog.healed = { x: 2, y: 1 };
                delete us.actionLog.attacked;
            }
        }
        const r = run();
        assert.equal(r.status, 'unresolved');
        assert.equal(r.summary.friendlyMatched, 0);
        assert(r.ticks[0].recipients.some(item => item.possibleSourceId === null));
    });
}

for (const mode of ['dead-friendly', 'dead-enemy', 'occupied-result']) {
    test(`invalid combat roster: ${mode}`, t => {
        const { run, selectedStates: states, selectedFrames: frames } = fixture(t);
        if (mode === 'occupied-result') states[1].creeps[1].x = frames[1].creeps[1].x = 2;
        else {
            const i = mode === 'dead-friendly' ? 0 : 1;
            states[0].creeps[i].hits = frames[0].creeps[i].hits = 0;
        }
        const result = run();
        assert.equal(result.status, 'unresolved');
        assert.equal(result.summary.friendlyMatched, 0);
    });
}

test('projection slots must agree with the current user, both users and unique codes', t => {
    const { run, review } = fixture(t);
    const m = review.metadata;
    m.currentUser = 'a';
    m.users = [{ id: 'a' }, { id: 'b' }];
    m.slotCodes = [{ slot: 'player2', user: 'b', codeId: 'two' },
        { slot: 'player1', user: 'a', codeId: 'one' }];
    assert.equal(run().status, 'correlated');
    m.currentUser = 'b';
    assert.throws(() => run(), /player-identity/);
    m.currentUser = 'a';
    m.users[1].id = 'foreign';
    assert.throws(() => run(), /player-identity/);
    m.users[1].id = 'b';
    m.slotCodes[0].codeId = 'one';
    assert.throws(() => run(), /player-identity/);
});

test('a later isolated observation cannot select between repeated frame pairs', t => {
    const { run, review, selectedFrames: frames, selectedStates: states } = fixture(t);
    frames.push(...frames.map(f => ({ ...f, gameTime: f.gameTime + 2 })));
    const chunk = review.inventory[2];
    chunk.key = chunk.key.replace(/6$/, '8');
    chunk.suffix = '/replay/8';
    assert.equal(run().status, 'unresolved');
    states.push({ ...states[0], tick: 14 });
    review.coverage.completeDiagnosticTicks++;
    assert.equal(run().status, 'unresolved');
    assert.equal(run().summary.friendlyMatched, 0);
});

test('one frame transition cannot be used by two disjoint observation spans', t => {
    const { run, selectedStates: states, review } = fixture(t);
    states.unshift(...states.map(s => ({ ...s, tick: s.tick - 4 })));
    review.coverage.completeDiagnosticTicks = states.length;
    const result = run();
    assert.equal(result.status, 'unresolved');
    assert.equal(result.ticks[0].issues[0].reason, 'multiple-frame-pairs');
});

test('an unrelated observation span cannot veto a unique pair across a recording gap', t => {
    const { run, selectedStates: states, selectedFrames: frames, review } = fixture(t);
    const outlier = structuredClone(states[1]);
    outlier.tick = 14;
    outlier.creeps[0].hits--;
    states.push(outlier);
    review.coverage.completeDiagnosticTicks++;
    frames.push({ ...frames[1], gameTime: 7 }, { ...frames[1], gameTime: 8 });
    review.inventory[2].key = review.inventory[2].key.replace(/6$/, '8');
    review.inventory[2].suffix = '/replay/8';
    const result = run();
    assert.equal(result.status, 'correlated');
    assert.equal(result.segments[0].offset, 6);
});

test('a disappeared source leaves the recipient unresolved without a fabricated pairing', t => {
    const { run, selectedFrames, selectedStates } = fixture(t);
    selectedFrames[1].creeps.pop();
    selectedStates[1].creeps.pop();
    const tick = run().ticks[0];
    assert.equal(tick.status, 'unresolved');
    assert.equal(tick.recipients[0].possibleSourceId, null);
    assert(tick.issues.some(i => i.reason === 'unobserved-source'));
});

test('a competing ambiguous segment blocks an otherwise established frame pair', t => {
    const { run, review, selectedFrames: frames, selectedStates: states } = fixture(t);
    const earlier = structuredClone(states[0]);
    earlier.creeps[0].hits = 120;
    const frame = structuredClone(frames[0]);
    frame.creeps[0].hits = 120;
    states.unshift({ ...earlier, tick: 7, creeps: earlier.creeps.map(c => ({ ...c, hits: 150 })) },
        { ...states[0], tick: 8 }, { ...states[1], tick: 9 }, { ...earlier, tick: 10 });
    review.coverage.completeDiagnosticTicks = states.length;
    frames.unshift({ ...frame, gameTime: 4 });
    assert.equal(run().status, 'correlated');
    frames.unshift({ ...frames[1], gameTime: 1 }, { ...frames[2], gameTime: 2 });
    const result = run();
    assert.equal(result.status, 'unresolved');
    assert.equal(result.ticks[0].issues[0].reason, 'multiple-frame-pairs');
});

test('projection reconciles every listed creep even without a type or action log', t => {
    const { run, selectedFrames } = fixture(t);
    selectedFrames[1].creeps.push({ id: 'extra', x: 8, y: 8, hits: 100, user: 'player2' });
    const report = run();
    assert.equal(report.status, 'unresolved');
    assert.equal(report.summary.friendlyMatched, 0);
});

for (const gap of ['observations', 'frames']) {
    test(`one endpoint cannot have two assignments across a gap in ${gap}`, t => {
        const { run, review, selectedFrames: frames, selectedStates: states, selectedActions: actions } = fixture(t);
        const separateObservations = gap === 'observations';
        const earlierTick = separateObservations ? 8 : 10;
        const earlierState = structuredClone(states[0]);
        earlierState.tick = earlierTick;
        earlierState.creeps[0].hits = 110;
        const earlierFrame = structuredClone(frames[0]);
        earlierFrame.gameTime = separateObservations ? 4 : 1;
        earlierFrame.creeps[0].hits = 110;
        states.unshift(earlierState);
        if (separateObservations) states.splice(1, 0, { ...states[1], tick: 9 });
        else frames.unshift({ ...frames[0], gameTime: 2 });
        frames.unshift(earlierFrame);
        actions.push(...actions.slice(0, 3).map(d => ({ ...d, tick: earlierTick,
            recordId: `${earlierTick}:${d.sequence}`, decisionId: `${earlierTick}:${d.sequence}`,
            actions: [], outcome: 'no-action' })));
        review.coverage.completeDiagnosticTicks = states.length;
        const report = run(review, earlierTick, 11);
        assert.deepEqual(report.segments.map(s => s.offset), [separateObservations ? 4 : 9, 6]);
        assert.equal(report.ticks[0].status, 'unresolved');
        assert.equal(report.ticks.at(-1).status, 'unresolved');
        assert.equal(report.summary.friendlyMatched, 0);
    });
}

test('adjacent commands can share the same frame and observation endpoint', t => {
    const { run, review, selectedFrames: frames, selectedStates: states, selectedActions: actions } = fixture(t);
    frames.push({ ...frames[1], gameTime: 7, creeps: frames[1].creeps.map(c => ({ ...c, actionLog: {} })) });
    states.push({ ...states[1], tick: 13 });
    review.coverage.completeDiagnosticTicks++;
    review.inventory[2].key = review.inventory[2].key.replace(/6$/, '7');
    review.inventory[2].suffix = '/replay/7';
    actions.push(...actions.slice(0, 3).map(d => ({ ...d, tick: 12, recordId: `12:${d.sequence}`,
        decisionId: `12:${d.sequence}`, actions: [], outcome: 'no-action' })));
    const r = run(review, 11, 12);
    assert.equal(r.summary.correlatedTicks, 2);
    assert.equal(r.summary.friendlyMatched, 1);
    assert.deepEqual(r.ticks[0].frames[1], r.ticks[1].frames[0]);
});

test('projection action totals and snapshot coverage must match the selected records', t => {
    const { run, review } = fixture(t);
    review.coverage.types = { 'action-decision': 3, 'action-attempt': 1 };
    review.coverage.states = { count: 2, first: 11, last: 12, gaps: [] };
    review.coverage.frames = { count: 2, first: 5, last: 6, gaps: [] };
    assert.equal(run().status, 'correlated');
    for (const type of ['action-decision', 'action-attempt']) {
        const count = review.coverage.types[type];
        review.coverage.types[type] = 0;
        assert.throws(() => run(), /projection-coverage/);
        review.coverage.types[type] = count;
    }
    review.coverage.states.count = 0;
    assert.throws(() => run(), /projection-coverage/);
    review.coverage.states.count = 2;
    review.coverage.frames.gaps = [6];
    assert.throws(() => run(), /projection-coverage/);
});

for (const owned of [true, false]) {
    for (const defect of ['zero-closures', 'inflated-complete', 'issues-shape', 'log-total', 'log-fingerprint',
        'frame-total', 'frame-segment', 'duplicate-actions']) {
        test(`projection reconciles declared coverage with distinct evidence: ${defect}, owned=${owned}`, t => {
            const { run, review: v } = fixture(t);
            if (!owned) {
                v.selectedActions = [];
                for (const s of v.selectedStates) s.creeps.shift();
                for (const f of v.selectedFrames) {
                    f.creeps.shift();
                    f.creeps[0].actionLog = {};
                }
            }
            v.coverage.types = { 'evidence-coverage': 2, 'action-decision': owned ? 3 : 0,
                'action-attempt': owned ? 1 : 0 };
            v.inventory[1].coverage = { count: 2, firstTick: 11, lastTick: 12, duplicates: [], gaps: [] };
            v.inventory[1].bodyFingerprint = v.inventory[1].fingerprint;
            v.inventory[2].coverage = { status: 'complete', totalFrames: 2, validFrames: 2, invalidFrames: 0,
                localSegments: [{ firstFrameIndex: 0, lastFrameIndex: 1, firstGameTime: 5, lastGameTime: 6,
                    duplicates: [], gaps: [] }], uiVersions: [1] };
            assert.equal(run().status, 'correlated');
            if (defect === 'zero-closures') v.coverage.types['evidence-coverage'] = 0;
            if (defect === 'inflated-complete') {
                v.selectedStates.push(structuredClone(v.selectedStates[1]));
                v.coverage.completeDiagnosticTicks++;
                v.coverage.types['evidence-coverage']++;
                Object.assign(v.inventory[1].coverage, { count: 3, duplicates: [12] });
            }
            if (defect === 'issues-shape') v.coverage.issues = '';
            if (defect === 'log-total') Object.assign(v.inventory[1].coverage,
                { count: 0, firstTick: null, lastTick: null });
            if (defect === 'log-fingerprint') v.inventory[1].bodyFingerprint = 'a'.repeat(64);
            if (defect === 'frame-total') v.inventory[2].coverage.totalFrames = 0;
            if (defect === 'frame-segment') v.inventory[2].coverage.localSegments[0].lastGameTime++;
            if (defect === 'duplicate-actions') {
                if (owned) {
                    v.selectedActions.push(structuredClone(v.selectedActions[3]));
                    v.coverage.types['action-attempt']++;
                } else v.coverage.types['action-attempt'] = 1;
            }
            assert.throws(() => run(), /coverage|review|source-identity/);
        });
    }
}

test('equal snapshot copies cannot inflate complete ticks and remain valid with honest counts', t => {
    const { run, review: v } = fixture(t);
    v.selectedStates.push(structuredClone(v.selectedStates[1]));
    assert.equal(run().status, 'correlated');
    v.coverage.completeDiagnosticTicks++;
    assert.throws(() => run(), /coverage|review/);
});

for (const identity of [{ type: 'flag' }, { prototypeName: 'ScoreFlag' }, { _id: 'foreign' }]) {
    test(`snapshot rejects contradictory creep identity ${JSON.stringify(identity)}`, t => {
        const { run, selectedStates } = fixture(t);
        assert.equal(run().status, 'correlated');
        Object.assign(selectedStates[0].creeps[0], identity);
        assert.throws(() => run(), /incompatible-state/);
    });
}

for (const owned of [true, false]) {
    test(`frame inventory uses gameTime even with a second time field, owned=${owned}`, t => {
        const { run, review: v } = fixture(t);
        if (!owned) {
            v.selectedActions = [];
            for (const s of v.selectedStates) s.creeps.shift();
            for (const f of v.selectedFrames) {
                f.creeps.shift();
                f.creeps[0].actionLog = {};
            }
        }
        for (const f of v.selectedFrames) f.tick = f.gameTime;
        assert.equal(run().status, 'correlated');
        for (const f of v.selectedFrames) f.tick = 101;
        v.inventory[2].coverage = { status: 'partial', totalFrames: 0, validFrames: 0, invalidFrames: 0,
            localSegments: [], uiVersions: [1] };
        assert.throws(() => run(), /frame-time|projection-coverage/);
        delete v.inventory[2].coverage;
        v.selectedFrames[0].tick = 6; // Still inside the chunk, but contradicts gameTime.
        delete v.selectedFrames[1].tick;
        assert.throws(() => run(), /frame-time/);
    });
}

for (const [prefix, gap] of [[99_997, 0], [100_001, 0], [0, 1]]) {
    test(`projected action sequences fit a complete closure, prefix=${prefix}, gap=${gap}`, t => {
        const { run, review, selectedActions } = fixture(t);
        function shift(start, skip) {
            const seq = n => start + Number(n) + (n >= 2 ? skip : 0);
            review.selectedActions = JSON.parse(JSON.stringify(selectedActions)
                .replace(/11:(\d+)/g, (_, n) => '11:' + seq(n)));
            for (const a of review.selectedActions) a.sequence = seq(a.sequence);
        }
        shift(99_996, 0); // Last action at 99,999, closure at 100,000.
        assert.equal(run().status, 'correlated');
        shift(prefix, gap);
        assert.throws(() => run(), /sequence|incompatible-action/);
    });
}

for (const [field, select] of [
    ['metadata', v => v.metadata], ['scalars', v => v.metadata.gameScalars],
    ['inventory', v => v.inventory[1]], ['snapshot', v => v.selectedStates[1]],
    ['decision', v => v.selectedActions[0]], ['attempt', v => v.selectedActions[3]],
    ['selected action', v => v.selectedActions[2].actions[0]],
    ['frame', v => v.selectedFrames[0]],
]) {
    test(`pinned projection verifies explicit replayId on ${field}`, t => {
        const { run, review } = fixture(t);
        select(review).replayId = replayId;
        assert.equal(run().status, 'correlated');
        select(review).replayId = 'a'.repeat(24);
        assert.throws(() => run(), /identity|incompatible/);
    });
}

for (const field of ['id', 'index', 'user', 'code']) {
    test(`projection checks metadata aliases and player index: ${field}`, t => {
        const { run, review: { metadata: m } } = fixture(t);
        Object.assign(m.gameScalars, { id: replayId, firstPlayerIndex: 1 });
        m.currentUser = 'a';
        m.users = [{ id: 'b', _id: 'b' }, { id: 'a', _id: 'a' }];
        m.slotCodes = [{ slot: 'player2', user: 'b', codeId: 'two', _id: 'two' },
            { slot: 'player1', user: 'a', codeId: 'one' }];
        assert.equal(run().status, 'correlated');
        if (field === 'id') m.gameScalars.id = 'b'.repeat(24);
        if (field === 'index') m.gameScalars.firstPlayerIndex = 3;
        if (field === 'user') m.users[0]._id = 'a';
        if (field === 'code') m.slotCodes[0]._id = 'one';
        assert.throws(() => run(), /identity|incompatible-review/);
    });
}

test('accepted calls lack execution without markers, rejected calls cannot confirm one', t => {
    const { run, selectedActions, selectedFrames } = fixture(t);
    selectedActions[3].returnCode = -9;
    assert.equal(run().ticks[0].calls[0].execution, 'contradictory');
    selectedActions[3].returnCode = null;
    assert.equal(run().ticks[0].calls[0].scheduling, 'unknown');
    selectedActions[3].returnCode = 0;
    delete selectedFrames[1].creeps[0].actionLog;
    assert.equal(run().ticks[0].calls[0].execution, 'unobserved');
    assert.equal(run().summary.friendlyMatched, 0);
    selectedActions.pop();
    assert(run().ticks[0].issues.some(i => i.reason === 'missing-attempt'));
});

test('a vanished target has unknown subsequent HP and a lost actor has no invented execution', t => {
    const { run, selectedFrames, selectedStates } = fixture(t);
    selectedFrames[1].creeps.pop();
    selectedStates[1].creeps.pop();
    const tick = run().ticks[0];
    assert.equal(tick.markers[0].targetId, 'them');
    assert.equal(tick.changes[1].hpDelta, null);
    assert.equal(tick.changes[1].status, 'disappeared-unresolved');
    assert.equal(tick.markers.length, 1);
});

test('equal copies deduplicate and contradictory overlap blocks correlation', t => {
    const { run, selectedFrames, selectedActions } = fixture(t);
    selectedFrames.push(structuredClone(selectedFrames[1]));
    selectedActions.push(structuredClone(selectedActions[3]));
    assert.equal(run().summary.friendlyMatched, 1);
    assert.equal(run().ticks[0].frames[1].length, 2);
    selectedFrames[2].creeps[1].actionLog = {};
    assert.deepEqual(run().segments[0].blockedBy, ['conflicting-overlap']);
    selectedActions[4].returnCode = -1;
    assert.throws(() => run(), /conflicting-action/);
});

test('missing frames and temporal holes do not borrow offsets', t => {
    const { run, selectedFrames } = fixture(t);
    selectedFrames[0].gameTime = 3;
    assert.equal(run().segments.length, 2);
    assert(run().segments.every(s => s.offset === null));
    selectedFrames.length = 0;
    assert.equal(run().ticks[0].issues[0].reason, 'no-aligned-frame-pair');
});

test('disjoint runs independently establish different offsets and never span the gap', t => {
    const { run, review, selectedFrames, selectedStates } = fixture(t);
    selectedStates.push(...selectedStates.map(s => {
        const copy = structuredClone(s);
        copy.tick += 2;
        copy.creeps[0].hits -= 1;
        return copy;
    }));
    selectedFrames.unshift(...selectedFrames.map(f => {
        const copy = structuredClone(f);
        copy.gameTime -= 4;
        copy.creeps[0].hits -= 1;
        return copy;
    }));
    review.coverage.completeDiagnosticTicks = 4;
    const result = run(review, 11, 12);
    assert.deepEqual(result.segments.map(s => s.offset), [12, 6]);
    assert.equal(result.ticks[0].status, 'correlated');
    assert.equal(result.ticks[1].issues[0].reason, 'no-aligned-frame-pair');
});

test('a disappeared actor with an accepted call has unknown execution', t => {
    const { run, selectedFrames, selectedStates } = fixture(t);
    selectedFrames[1].creeps.shift();
    selectedStates[1].creeps.shift();
    const tick = run().ticks[0];
    assert.equal(tick.status, 'unresolved');
    assert.equal(tick.calls[0].execution, 'unobserved');
    assert.equal(tick.changes[0].subsequentParts, null);
});

test('two matching offsets are ambiguous even with executions present', t => {
    const { run, selectedStates, review } = fixture(t);
    selectedStates.push(...selectedStates.map(s => ({ ...s, tick: s.tick - 2 })));
    review.coverage.completeDiagnosticTicks = 4;
    assert.deepEqual(run().segments[0].blockedBy, ['multiple-offsets']);
    assert.equal(run().status, 'unresolved');
});

test('ambiguous occupants and wrong sides cannot confirm marker targets', t => {
    const { run, selectedStates, selectedFrames } = fixture(t);
    selectedFrames[1].creeps[0].user = 'player2';
    assert.equal(run().ticks[0].issues[0].reason, 'frame-roster-mismatch');
    selectedFrames[1].creeps[0].user = 'player1';
    selectedStates[0].creeps.push({ ...selectedStates[0].creeps[1], id: 'third' });
    selectedFrames[0].creeps.push({ ...selectedFrames[0].creeps[1], id: 'third' });
    assert(run().ticks[0].issues.some(i => i.reason === 'ambiguous-cell'));
    assert.equal(run().summary.correlatedTicks, 0);
});

test('pins, limits, replay identity, build conflicts and malformed actions fail closed', t => {
    const { run, review, selectedActions, file } = fixture(t);
    assert.throws(() => run(review, 1, 33), /invalid-window/);
    assert.throws(() => correlateReview(file, 'f'.repeat(64), replayId, 11, 11), /hash/);
    selectedActions[3].buildId = 'b'.repeat(64);
    assert.throws(() => run(), /incompatible-action/);
    selectedActions[3].buildId = buildId;
    selectedActions[3].sequence = 8;
    assert.throws(() => run(), /incompatible-action/);
    review.inventory[0].key += 'x';
    assert.throws(() => run(), /source-identity/);
});
