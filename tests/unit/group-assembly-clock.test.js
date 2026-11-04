// Generated full-roster observations and supplied arrivals, not an Arena engine
// or a replay reconstruction. No retained payloads are read by these tests.
import test from 'node:test';
import assert from 'node:assert/strict';
import {planFlagContest, flagContestLimits, validFlagContestState} from '../../src/strategy/flag-raid-contest.js';
import {presetFixture} from '../fixtures/secondary-generated-world.js';
import {safety} from '../fixtures/group-arrival-world.js';
import {adoptionFlow} from '../fixtures/opening-adoption-flow-world.js';

const ids = ['medic', 'bow1', 'bow2', 'guardR2'];
const cell = p => `${p.x},${p.y}`;
const range = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
const project = i => p => {
    let {x, y} = p;
    if (i & 1) [x, y] = [y, x];
    if (i & 2) x = 99 - x;
    if (i & 4) y = 99 - y;
    return {x, y};
};

function world({spread = 15, symmetry = 0, assembled = false, alternativeHealer = false, contact = false} = {}) {
    const o = presetFixture(); o.tick = 2;
    o.myCreeps.forEach((c, i) => Object.assign(c, {x: 5 + i % 4, y: 80 + Math.floor(i / 4)}));
    o.enemies.forEach((c, i) => Object.assign(c, {x: 88 + i % 4, y: 88 + Math.floor(i / 4)}));
    const group = ids.map(id => o.myCreeps.find(c => c.id === id));
    const points = assembled ? [[30,40], [30,41], [31,40], [31,41]] :
        [[30,40], [30,40 + spread], [31,53], [32,52]];
    points.forEach(([x, y], i) => Object.assign(group[i], {x, y}));
    o.flags.forEach(f => { f.my = true; });
    const goal = o.flags.find(f => f.id === 'north');
    Object.assign(goal, {x: assembled ? 81 : 70, y: 40, my: undefined});
    if (alternativeHealer) Object.assign(o.myCreeps.find(c => c.id === 'guardH1'), {x: 35, y: 68});
    if (contact) {
        // A lone armed guard is nominally weaker than the three guns. It keeps
        // the original distant, quiet-recovery staging branch available.
        Object.assign(o.enemies.find(c => c.id === 'foe1'), {x: 71, y: 40});
        goal.my = false;
        for (const f of o.flags) if (f !== goal) f.my = f.scorePerTick >= 4 || f.id === 'east';
    }
    const transform = project(symmetry);
    for (const c of [...o.myCreeps, ...o.enemies, ...o.flags]) Object.assign(c, transform(c));
    o.creeps = [...o.myCreeps, ...o.enemies];
    assert.equal(new Set(o.creeps.map(cell)).size, o.creeps.length);
    return {o, group, goal};
}

function plan(w, previous = null, frame = null, detour = true) {
    const before = JSON.stringify([w.o, previous, frame]);
    const p = planFlagContest(w.o, previous, frame, {read: () => 0,
        occupied: new Set(w.o.creeps.map(cell)), groupTravelDetour: detour});
    assert.equal(JSON.stringify([w.o, previous, frame]), before, 'planner does not mutate inputs');
    const group = p.state?.phase === 'active' ? p.state.ids.map(id => w.o.myCreeps.find(c => c.id === id)) : w.group;
    safety(w.o, group, p.moves, () => 0, p.diagnostic);
    return p;
}

for (let symmetry = 0; symmetry < 8; symmetry++) {
    test(`quiet assembly cannot reserve a group needing at least49 ticks, symmetry=${symmetry}`, () => {
        const w = world({symmetry});
        // Every member is at most40 cells from the flag, so the old51-cell
        // screen passes. Even an ideal outsider needs12 ticks to reach support,
        // followed by at least37 healer steps: a disjoint49-tick schedule.
        assert.equal(Math.max(...w.group.map(c => range(c, w.goal))), 40);
        assert.equal(range(w.group[1], w.group[0]), 15);
        assert.equal(range(w.group[0], w.goal), 40);
        const p = plan(w);
        assert.equal(p.state, null);
        assert.equal(p.moves.size, 0, 'rejected group acquires no actor holds');
        assert.equal(p.diagnostic.reason, 'no-supported-advantage');
        assert.equal(p.diagnostic.work.assessments, 0);
    });

    test(`optimistic48-tick assembly boundary remains eligible, symmetry=${symmetry}`, () => {
        const w = world({spread: 14, symmetry}), p = plan(w);
        assert.equal(p.state.phase, 'active');
        assert.equal(p.state.mode, 'travel');
        assert.equal(p.state.flagId, w.goal.id);
        assert.deepEqual(new Set(p.state.ids), new Set(ids));
        assert.equal(p.diagnostic.phase, 'assemble');
        assert.equal(p.diagnostic.deadline, 50);
        assert.equal(p.moves.get('medic'), null);
        assert.equal(p.diagnostic.work.assessments, 1);
        assert.equal(p.diagnostic.detour.reason, 'bounded-assembly-field');
    });
}

test('impossible preferred group leaves a feasible lower-ranked healer eligible', () => {
    const w = world({alternativeHealer: true}), p = plan(w);
    assert.equal(p.state.ids[0], 'guardH1');
    assert.equal(p.state.flagId, 'north');
    assert.equal(p.state.mode, 'travel');
    assert.equal(p.diagnostic.phase, 'assemble');
    assert.equal(p.diagnostic.deadline, 50);
});

test('assembled group retains the original inclusive51-cell objective bound', () => {
    const w = world({assembled: true});
    assert.equal(plan(w).state.flagId, w.goal.id);
    w.goal.x++;
    assert.equal(plan(w).state, null, 'individual objective bound remains necessary');
});

test('distant quiet contact staging keeps its original admission and clock', () => {
    const w = world({contact: true}), p = plan(w);
    assert.equal(p.state.phase, 'active');
    assert.equal(p.state.mode, 'stage');
    assert.equal(p.state.started, 2);
    assert.equal(p.diagnostic.deadline, 50);
    assert.equal(p.moves.get('medic'), null);
});

test('deadline admission applies with detour disabled too', () => {
    assert.equal(plan(world(), null, null, false).state, null);
    const p = plan(world({spread: 14}), null, null, false);
    assert.equal(p.state.phase, 'active');
    assert.equal(p.diagnostic.detour, undefined);
    assert.equal(p.moves.get('medic'), null);
});

test('withheld arrivals retain the admitted episode until the original stall release', () => {
    const w = world({spread: 14});
    let p = plan(w);
    for (const tick of [3, 4, 5]) {
        w.o.tick = tick;
        const previous = p.state;
        const frame = w.o.creeps.map(c => ({id: c.id, x: c.x, y: c.y}));
        p = plan(w, previous, frame);
        if (tick < 5) {
            assert.equal(p.state.phase, 'active');
            assert.equal(p.state.started, 2);
            assert.equal(p.state.stalls, tick - 2);
            assert.equal(p.diagnostic.deadline, 50);
        } else {
            assert.equal(p.state.phase, 'cooldown');
            assert.equal(p.state.until, tick + flagContestLimits.cooldown);
            assert.equal(p.diagnostic.reason, 'stalled');
            assert.equal(p.moves.size, 0);
        }
    }
});

test('fresh admission filter does not cancel an already active overbudget group', () => {
    const w = world(); w.o.tick = 3;
    // A valid episode from before this admission correction. No new admission,
    // timer extension or alternative membership is inferred from these inputs.
    const previous = {phase: 'active', mode: 'travel', flagId: w.goal.id, ids: ids.slice(),
        started: 2, defenseStarted: null, arrivalWait: null, stalls: 0, enemyHits: 0, owner: 'neutral'};
    assert(validFlagContestState(previous, 2, w.o.myCreeps.map(c => c.id), w.o.flags));
    const frame = w.o.creeps.map(c => ({id: c.id, x: c.x, y: c.y}));
    const p = plan(w, previous, frame);
    assert.equal(p.state.phase, 'active');
    assert.equal(p.state.started, 2);
    assert.equal(p.state.stalls, 1);
    assert.deepEqual(p.state.ids, previous.ids);
    assert.equal(p.diagnostic.deadline, 50);
});

for (const spread of [14, 15]) test(`real tick loop applies sequential admission, spread=${spread}`, async t => {
    const scene = world({spread});
    const w = await adoptionFlow(t, {opening: false, probe: false, adoption: false,
        configurationOverrides: {flagRaidExperiment: true, raidGroupTravelDetourExperiment: true},
        configure(w) {
            for (const c of w.spacing.creeps) {
                const p = scene.o.creeps.find(p => p.id === c.id);
                Object.assign(c, {x: p.x, y: p.y});
            }
            for (const f of w.flags) {
                const p = scene.o.flags.find(p => p.id === f.id);
                Object.assign(f, {x: p.x, y: p.y, my: p.my});
            }
            w.spacing.terrainAt = () => 0;
            w.distinct();
        }});
    // Both arms receive declined scout reports and deliberately withheld moves.
    // These are observations supplied to the real loop, not engine outcomes.
    w.searchPath = () => ({path: [], incomplete: true, ops: 0});
    for (const tick of [1, 2, 3]) {
        w.step(tick);
        const d = w.game.flagRaid.contest, moves = w.calls.filter(c => c.method === 'move');
        assert.equal(new Set(moves.map(c => c.id)).size, moves.length);
        assert.equal(new Set(moves.map(cell)).size, moves.length);
        assert(!w.calls.some(c => c.method === 'moveTo'));
        for (const p of moves) {
            assert.equal(range(p, w.actor(p.id)), 1);
            assert(!w.spacing.creeps.some(c => cell(c) === cell(p)));
        }
        if (tick > 1 && spread === 14) {
            assert.equal(d.phase, 'assemble');
            assert.equal(d.deadline, 50);
            assert.equal(d.members.length, 4);
            assert(!moves.some(c => c.id === 'medic'));
        } else {
            assert.equal(d.reason, 'no-supported-advantage');
            assert.equal(d.work.assessments, 0);
            assert.equal(d.members, undefined);
        }
    }
});
