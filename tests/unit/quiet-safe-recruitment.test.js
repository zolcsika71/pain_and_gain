// Invented full-roster geometry and supplied observations, not a replay/engine.
import test from 'node:test';
import assert from 'node:assert/strict';
import {validFlagContestState} from '../../src/strategy/flag-raid-contest.js';
import {adoptionFlow} from '../fixtures/opening-adoption-flow-world.js';
import {quietRecoveryWorld as world, planQuietRecovery as plan, range} from '../fixtures/quiet-safe-recruitment-world.js';

for (let symmetry = 0; symmetry < 8; symmetry++) {
    test(`quiet deficit recruits a safe reserve, symmetry=${symmetry}`, () => {
        const w = world(symmetry), p = plan(w);
        assert.equal(range(w.actor('guardR2'), w.actor('medic')), 20);
        assert.equal(range(w.actor('guardR0'), w.actor('medic')), 22);
        assert.equal(p.state?.phase, 'active');
        assert.equal(p.state.mode, 'travel');
        assert.deepEqual(p.state.ids, w.expected);
        assert.equal(p.state.started, 2);
        assert.equal(p.diagnostic.phase, 'assemble');
        assert.equal(p.diagnostic.deadline, 50);
        assert.equal(p.diagnostic.work.assessments, 1);
        assert(!p.moves.has('guardR2'), 'pressured actor remains available to independent escape');
        assert(p.moves.has('guardR0'));
    });
}
test('same recruitment correction applies without the optional detour', () => {
    const w = world(), p = plan(w, null, null, false);
    assert.deepEqual(p.state?.ids, w.expected);
    assert.equal(p.diagnostic.detour, undefined);
});
test('reserve radius24 is inclusive and25 is excluded without relaxing the clock', () => {
    for (const distance of [24,25]) {
        const w = world(); w.actor('guardR0').y = 40 + distance;
        const p = plan(w);
        assert.equal(p.state?.phase === 'active', distance === 24);
        if (distance === 24) assert.equal(p.diagnostic.deadline, 50);
        else assert.equal(p.moves.size, 0);
    }
});
test('margin8 keeps the nearer gun, margin7 uses the safe reserve', () => {
    for (const x of [61,62]) {
        const w = world(); w.o.enemies.find(c => c.id === 'foe1').x = x;
        const p = plan(w);
        assert.equal(p.state?.phase, 'active');
        assert.equal(p.state.ids.includes('guardR2'), x === 62);
        assert.equal(p.state.ids.includes('guardR0'), x === 61);
    }
});
test('unhealthy, immobile or disarmed reserve cannot replace a pressured recruit', () => {
    for (const fault of ['health','move','ranged_attack']) {
        const w = world(), reserve = w.actor('guardR0');
        if (fault === 'health') reserve.hits = Math.floor(reserve.hitsMax * 0.79);
        else reserve.body.filter(p => p.type === fault).forEach(p => { p.hits = 0; });
        assert.equal(plan(w).state, null, fault);
    }
});
test('safe selection still rejects a group beyond the sequential travel budget', () => {
    const w = world();
    w.actor('guardR0').y = 64; // Assembly21 + healer travel28 exceeds48.
    w.goal.y = 71;
    const p = plan(w);
    assert.equal(p.state, null);
    assert.equal(p.moves.size, 0);
    assert.equal(p.diagnostic.work.assessments, 0);
});
test('safe recruits do not bypass healer pressure or unfavourable actual group strength', () => {
    const pressured = world();
    Object.assign(pressured.o.enemies.find(c => c.id === 'foe1'), {x:41,y:40});
    assert.equal(plan(pressured).state, null);
    const weak = world();
    for (const [i,id] of ['foe0','foe10','foe11'].entries())
        Object.assign(weak.o.enemies.find(c => c.id === id), {x:30+i,y:70});
    const p = plan(weak);
    assert.equal(p.state, null);
    assert.equal(p.moves.size, 0);
    assert.equal(p.diagnostic.work.assessments, 1);
});
test('withheld moves release the same group on the original three-stall limit', () => {
    const w = world(); let p = plan(w);
    const frame = w.o.creeps.map(c => ({id:c.id,x:c.x,y:c.y}));
    for (const tick of [3,4,5]) {
        w.o.tick = tick; p = plan(w, p.state, frame);
        if (tick < 5) {
            assert.deepEqual(p.state.ids, w.expected);
            assert.equal(p.state.started, 2);
            assert.equal(p.diagnostic.deadline, 50);
        } else {
            assert.equal(p.diagnostic.reason, 'stalled');
            assert.equal(p.state.until, 10);
            assert.equal(p.moves.size, 0);
        }
    }
});
test('new quiet recovery scope excludes opening and a nondeficit', () => {
    const w = world(); w.o.tick = 1;
    assert.equal(plan(w).state, null);
    w.o.tick = 2;
    w.o.flags.find(f => f.id === 'near').my = true;
    assert.equal(plan(w).state, null);
});
test('active membership stays pinned and fresh pressure releases rather than substitutes', () => {
    const w = world(); let p = plan(w);
    assert.deepEqual(p.state?.ids, w.expected);
    const previous = p.state;
    assert(validFlagContestState(previous, 2, w.o.myCreeps.map(c => c.id), w.o.flags));
    const frame = w.o.creeps.map(c => ({id:c.id,x:c.x,y:c.y}));
    w.o.tick = 3;
    w.o.enemies.find(c => c.id === 'foe1').x = 62; // Original nearer gun is now safe.
    p = plan(w, previous, frame);
    assert.deepEqual(p.state.ids, w.expected);
    assert.equal(p.state.started, 2);
    const next = p.state; w.o.tick = 4;
    Object.assign(w.o.enemies.find(c => c.id === 'foe1'), {x:41,y:62});
    p = plan(w, next, frame);
    assert.equal(p.diagnostic.reason, 'travel-pressure');
    assert.equal(p.state.phase, 'cooldown');
    assert.equal(p.moves.size, 0);
});
test('actor permutation and renaming preserve geometric recruitment', () => {
    const w = world();
    for (const c of w.o.creeps) c.id = `unit-${c.id}`;
    w.o.myCreeps.reverse(); w.o.enemies.reverse(); w.o.flags.reverse();
    const p = plan(w);
    assert.deepEqual(new Set(p.state?.ids), new Set(w.expected.map(id => `unit-${id}`)));
});
test('actual tick loop recruits the reserve while the pressured gun retains independent movement', async t => {
    const scene = world();
    const w = await adoptionFlow(t, {opening:false, probe:false, adoption:false,
        configurationOverrides:{flagRaidExperiment:true, raidGroupTravelDetourExperiment:true},
        configure(w) {
            for (const c of w.spacing.creeps) {
                const source = scene.o.creeps.find(p => p.id === c.id);
                Object.assign(c, {x:source.x,y:source.y});
            }
            for (const f of w.flags) {
                const source = scene.o.flags.find(p => p.id === f.id);
                Object.assign(f, {x:source.x,y:source.y,my:source.my});
            }
            w.spacing.terrainAt = () => 0; w.distinct();
        }});
    w.searchPath = () => ({path:[], incomplete:true, ops:0});
    w.step(1); w.step(2); // Deliberately withhold all displacement.
    const d = w.game.flagRaid.contest;
    assert.equal(d.phase, 'assemble');
    assert.equal(d.deadline, 50);
    assert.deepEqual(new Set(d.members.map(i => w.spacing.creeps[i].id)), new Set(scene.expected));
    assert(w.calls.some(c => c.method === 'move' && c.id === 'guardR0'));
    assert(w.calls.some(c => c.method === 'move' && c.id === 'guardR2'));
});
