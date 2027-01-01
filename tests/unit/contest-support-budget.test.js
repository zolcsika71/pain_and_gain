import test from 'node:test';
import assert from 'node:assert/strict';
import {planFlagContest, flagContestLimits} from '../../src/strategy/flag-raid-contest.js';
import {planFlagRaid} from '../../src/strategy/flag-raid.js';
import {cohortWorld, range} from '../fixtures/opening-melee-cohort-world.js';
import {presetFixture} from '../fixtures/secondary-generated-world.js';

const cell = p => p.x + ',' + p.y;
function scene(x = 28, y = 31) {
    const o = presetFixture();
    o.flags.forEach(f => { f.my = true; });
    Object.assign(o.flags[0], {x, y, my: false});
    o.creeps = [...o.myCreeps, ...o.enemies];
    return o;
}
function plan(o, overrides = {}, previous = null) {
    return planFlagContest(o, previous, null, {read: () => 0, occupied: new Set(o.creeps.map(cell)),
        partitionSupport: true, groupTravelDetour: true, ...overrides});
}

for (const [groupTravelDetour, pairs] of [[true, 20], [false, 36]]) {
    test(`contest: competing partitions leave room for the ranked quartet (detour=${groupTravelDetour})`, () => {
        const o = scene();
        const reference = plan(o, {groupTravelDetour, partitionSupport: false});
        assert.deepEqual(reference.state.ids, ['guardH2', 'guardR1', 'guardR2', 'guardR0']);
        assert.equal(reference.diagnostic.work.supportPairs, pairs);
        for (const reversed of [false, true]) {
            if (reversed) {
                o.myCreeps.reverse();
                o.enemies.reverse();
                o.flags.reverse();
                o.creeps = [...o.myCreeps, ...o.enemies];
            }
            const result = plan(o, {groupTravelDetour});
            const work = result.diagnostic.work;
            assert.equal(work.assessments, 3);
            // Three candidate partitions cost 60 each. Only the winner needs
            // 12 checks for its own links and 48 for the retained army.
            assert.equal(work.supportPairs, 60 + pairs);
            assert.deepEqual(result.state, reference.state);
            assert.deepEqual(result.moves, reference.moves);
            if (groupTravelDetour) assert.equal(result.diagnostic.detour.work.supportPairs, pairs);
        }
    });
}

// Both higher-ranked healers are indispensable to the retained army. Only
// medic can leave, after three complete selected/retained checks (180 pairs).
function lastPartition(x, y) {
    const o = scene(x, y);
    Object.assign(o.myCreeps.find(c => c.id === 'blade'), {x: 35, y: 41});
    Object.assign(o.myCreeps.find(c => c.id === 'guardM0'), {x: 36, y: 45});
    return o;
}

test('contest: exact 192 permits the last detour proof and its validated step', () => {
    const result = plan(lastPartition(40, 41));
    assert.equal(result.diagnostic.detour.work.supportPairs, 12);
    assert.equal(result.diagnostic.work.supportPairs, 192);
    assert.deepEqual(result.state.ids, ['medic', 'bow1', 'bow2', 'guardR0']);
    assert.deepEqual(result.moves.get('medic'), {x: 40, y: 42});
});

test('contest: exact direct budget remains available even after a blocked field', () => {
    const o = lastPartition(40, 41);
    for (const c of o.myCreeps) if (c.id !== 'medic') c.fatigue = 1;
    const read = p => cell(p) === '40,42' ? 0 : 1;
    for (const groupTravelDetour of [false, true]) {
        const result = plan(o, {groupTravelDetour, read});
        if (groupTravelDetour) assert.equal(result.diagnostic.detour.status, 'unchanged');
        assert.equal(result.diagnostic.work.supportPairs, 192);
        assert.equal(result.state.phase, 'active');
        assert.deepEqual(result.moves.get('medic'), {x: 40, y: 42});
    }
});

for (const groupTravelDetour of [false, true]) {
    test(`contest: an incomplete proof discards all moves and preserves cooldown (detour=${groupTravelDetour})`, () => {
        const o = lastPartition(39, 40);
        const failed = plan(o, {groupTravelDetour});
        assert.equal(failed.diagnostic.work.supportPairs, flagContestLimits.supportPairs);
        assert.equal(failed.diagnostic.reason, 'work-limit');
        assert.equal(failed.moves.size, 0);
        assert.deepEqual(failed.state, {phase: 'cooldown', until: o.tick + 5});
        o.tick++;
        const waiting = plan(o, {read: () => assert.fail('cooldown did terrain work')}, failed.state);
        assert.equal(waiting.diagnostic.reason, 'recovery');
        assert.equal(waiting.diagnostic.work.supportPairs, 0);
        assert.deepEqual(waiting.state, failed.state);
        o.tick = failed.state.until;
        Object.assign(o.flags[0], {x: 40, y: 41});
        assert.equal(plan(o, {}, failed.state).state.phase, 'active');
    });
}

test('contest: no partition may leave a weapon unsupported, even with ample movement budget', () => {
    const o = scene();
    Object.assign(o.myCreeps.find(c => c.id === 'blade'), {x: 8, y: 8});
    const result = plan(o, {read: () => assert.fail('unproved ownership bought a field')});
    assert.equal(result.state, null);
    assert.equal(result.diagnostic.ordinaryRejections['partition-support'], 3);
    assert.equal(result.diagnostic.work.supportPairs, 180);
    assert.equal(result.moves.size, 0);
});

test('contest: a blocked field and unsafe ordinary cells leave the quartet holding', () => {
    const result = plan(scene(), {read: () => 1});
    assert.equal(result.diagnostic.detour.status, 'unchanged');
    assert.equal(result.diagnostic.work.supportPairs, 60);
    assert.equal(result.state.phase, 'active');
    assert.deepEqual([...result.moves.values()], [null, null, null, null]);
});

test('contest: a stalled objective yields to a supported alternative before partition proofs', () => {
    const o = scene();
    const other = o.flags.find(f => f.id === 'north');
    other.my = false;
    assert.equal(plan(o).state.flagId, 'centre');
    const fresh = plan(o, {}, {phase: 'cooldown', until: o.tick, stalledFlagId: 'centre'});
    assert.equal(fresh.state.flagId, 'north');
    assert.equal(fresh.diagnostic.work.supportPairs, 60 + fresh.diagnostic.detour.work.supportPairs);
});

test('raid: actual cohort refusal leaves a supported quartet and its complete detour', () => {
    const w = cohortWorld();
    // Two pairs of melee depend on different healers. No opening receiver
    // can cover three, but guardH2 can take the three nearby ranged units.
    Object.assign(w.actor('blade'), {x: 24, y: 43});
    Object.assign(w.actor('guardM0'), {x: 24, y: 44});
    Object.assign(w.actor('guardM1'), {x: 16, y: 45});
    Object.assign(w.actor('guardM2'), {x: 17, y: 45});
    Object.assign(w.o.flags.find(f => f.id === 'centre'), {x: 6, y: 28});
    const result = planFlagRaid(w.o, null, w.options);
    assert.equal(result.state.openingCohort.reason, 'cohort-partition-unavailable');
    const {contest} = result.diagnostic;
    assert.equal(contest.work.supportPairs, 80);
    assert.equal(contest.detour.work.supportPairs, 20);
    assert.deepEqual(result.state.contest.ids, ['guardH2', 'guardR1', 'guardR2', 'guardR0']);
    const [healer, ...guns] = result.state.contest.ids.map(w.actor);
    assert.deepEqual(result.moves.get(healer.id), {x: 17, y: 40});
    for (const gun of guns) {
        for (const a of [gun, result.moves.get(gun.id) ?? gun]) {
            for (const h of [healer, result.moves.get(healer.id)]) assert.ok(range(a, h) <= 3);
        }
    }
});
