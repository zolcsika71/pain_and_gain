// Local hypothesis qualification. No live/replay payloads or Arena engine.
import test from 'node:test';
import assert from 'node:assert/strict';
import {planFlagContest} from '../../src/strategy/flag-raid-contest.js';
import {planWideRecruitment, planWideAssemblyRecruitment} from '../fixtures/wide-recruitment-candidate.js';
import {generatedWideWorld, runRecruitment, ids, cell, range} from '../fixtures/wide-recruitment-world.js';

const policies = {radius: planWideRecruitment, padded: planWideAssemblyRecruitment};
function plan(w, policy, previous = null, frame = null) {
    return policy(w.o, previous, frame, {read: w.read,
        occupied: new Set(w.o.creeps.map(cell)), groupTravelDetour: true});
}
const actor = (w, id) => w.o.myCreeps.find(c => c.id === id);

for (let symmetry = 0; symmetry < 8; symmetry++) {
    test(`wider trio assembles and arrives under the original clock, symmetry=${symmetry}`, () => {
        assert.equal(plan(generatedWideWorld({symmetry}), planFlagContest).state, null);
        for (const policy of Object.values(policies)) {
            const r = runRecruitment(generatedWideWorld({symmetry}), policy);
            assert.equal(r.rows[0].phase, 'assemble');
            assert.deepEqual(r.rows[0].ids, ids);
            assert.equal(r.rows[0].work.assessments, 1);
            assert(r.rows.some(row => row.phase === 'travel'));
            assert.equal(r.defense, 38); assert.equal(r.localArrival, 38);
            assert(r.rows.every(row => row.started === 2));
        }
    });

    test(`one extra bounded padding cell resolves a declared wall, symmetry=${symmetry}`, () => {
        const old = runRecruitment(generatedWideWorld({symmetry, wall: 'narrow'}), planWideRecruitment);
        assert.equal(old.defense, null); assert.equal(old.rows.at(-1).reason, 'stalled');
        const r = runRecruitment(generatedWideWorld({symmetry, wall: 'narrow'}), planWideAssemblyRecruitment);
        assert(r.defense !== null && r.defense <= 50);
        const assemblies = r.rows.filter(row => row.phase === 'assemble');
        assert(assemblies.every(row => row.wideRecruitment === true));
        assert(assemblies.some(row => {
            const h = row.positions[0];
            return Math.max(...row.positions.slice(1).map(c => range(c, h))) <= 24;
        }), 'field policy remains pinned after the outsider enters radius24');
    });
}

for (let firstMask = 0; firstMask < 16; firstMask++) test(`partial first arrivals remain safe and bounded, mask=${firstMask}`, () => {
    for (const policy of Object.values(policies)) {
        const r = runRecruitment(generatedWideWorld(), policy, {firstMask});
        assert(r.defense !== null && r.defense <= 50);
        assert.equal(r.rows[0].deadline, 50);
    }
});

for (const [name, policy] of Object.entries(policies)) {
    test(`${name}: radius29 is inclusive; radius30 remains unavailable`, () => {
        for (const spread of [28, 29]) assert.equal(plan(generatedWideWorld({spread}), policy).state.phase, 'active');
        assert.deepEqual(plan(generatedWideWorld({spread: 30}), policy), plan(generatedWideWorld({spread: 30}), planFlagContest));
    });
    test(`${name}: already eligible choices, active episodes and cooldown retain exact baseline behavior`, () => {
        const w = generatedWideWorld({spread: 20});
        const original = plan(w, planFlagContest);
        assert.deepEqual(plan(w, policy), original);
        w.o.tick++;
        const frame = w.o.creeps.map(c => ({id: c.id, x: c.x, y: c.y}));
        assert.deepEqual(plan(w, policy, original.state, frame), plan(w, planFlagContest, original.state, frame));
        const cooldown = {phase: 'cooldown', until: w.o.tick + 2};
        assert.deepEqual(plan(w, policy, cooldown, frame), plan(w, planFlagContest, cooldown, frame));
    });
    test(`${name}: opening, nondeficit and guarded objectives do not expand recruitment`, () => {
        for (const kind of ['opening', 'nondeficit', 'guarded']) {
            const w = generatedWideWorld();
            if (kind === 'opening') w.o.tick = 1;
            if (kind === 'nondeficit') for (const f of w.o.flags) if (f !== w.goal) f.my = true;
            if (kind === 'guarded') Object.assign(w.o.enemies.find(c => c.id === 'foe1'), {x: w.goal.x, y: w.goal.y});
            assert.deepEqual(plan(w, policy), plan(w, planFlagContest));
        }
    });
    test(`${name}: an unsafe existing trio cannot be replaced with a wider group`, () => {
        const w = generatedWideWorld({spread: 24});
        Object.assign(w.o.enemies.find(c => c.id === 'foe1'), {x: 62, y: 40});
        const original = plan(w, planFlagContest);
        assert.equal(original.state, null); assert(original.diagnostic.work.assessments > 0);
        assert.deepEqual(plan(w, policy), original);
    });
    test(`${name}: health, functioning MOVE and nominal role guards remain`, () => {
        for (const kind of ['injured', 'no-move', 'hybrid']) {
            const w = generatedWideWorld(), gun = actor(w, 'guardR2');
            if (kind === 'injured') gun.hits = gun.hitsMax * 0.79;
            if (kind === 'no-move') for (const part of gun.body) if (part.type === 'move') part.hits = 0;
            if (kind === 'hybrid') { gun.body.push({type: 'heal', hits: 0}); gun.hitsMax += 100; }
            assert.deepEqual(plan(w, policy), plan(w, planFlagContest));
        }
    });
    test(`${name}: withheld, slow and fatigued arrivals never renew the clock`, () => {
        const withheld = runRecruitment(generatedWideWorld(), policy, {arrivals: 'none'});
        assert.equal(withheld.rows.at(-1).reason, 'stalled'); assert.equal(withheld.rows.at(-1).tick, 5);
        const slow = runRecruitment(generatedWideWorld(), policy, {arrivals: 'alternate'});
        assert.equal(slow.rows.at(-1).reason, 'deadline'); assert.equal(slow.rows.at(-1).tick, 50);
        const w = generatedWideWorld(); actor(w, 'guardR2').fatigue = 1;
        const tired = runRecruitment(w, policy);
        assert.equal(tired.rows[0].phase, 'assemble');
        assert.equal(tired.rows.at(-1).reason, 'stalled');
    });
    test(`${name}: a larger obstruction still releases safely`, () => {
        const r = runRecruitment(generatedWideWorld({wall: true}), policy);
        assert.equal(r.defense, null); assert.equal(r.rows.at(-1).reason, 'stalled');
        assert.equal(r.rows.at(-1).wideRecruitment, undefined, 'marker drops at withdrawal');
    });
    test(`${name}: an occupied objective cannot be treated as a capture`, () => {
        const w = generatedWideWorld(); w.goal.my = false;
        Object.assign(w.o.enemies.find(c => c.id === 'foe12'), {x: w.goal.x, y: w.goal.y});
        const r = runRecruitment(w, policy);
        assert.equal(r.defense, null); assert.equal(r.goalOwner, false);
        assert(['stalled', 'deadline'].includes(r.rows.at(-1).reason));
        assert(r.rows.every(row => row.moves.every(([, p]) => cell(p) !== cell(w.goal))));
    });
}

test('expanded rectangle falls back arithmetically to the original field cap', () => {
    const w = generatedWideWorld(); Object.assign(actor(w, 'guardR2'), {x: 59, y: 69});
    const old = plan(w, planWideRecruitment), padded = plan(w, planWideAssemblyRecruitment);
    assert.equal(old.diagnostic.detour.work.cells, 1520);
    assert.equal(padded.diagnostic.detour.work.cells, 1520);
    actor(w, 'bow1').y = 37;
    const oversized = plan(w, planWideAssemblyRecruitment);
    assert.equal(oversized.diagnostic.detour.reason, 'window-limit');
    assert.equal(oversized.diagnostic.detour.work.terrainReads, 0);
});

test('marked continuation executes only one field and preserves episode identity', () => {
    const w = generatedWideWorld(), read = w.read; let calls = 0;
    w.read = p => { calls++; return read(p); };
    let p = plan(w, planWideAssemblyRecruitment);
    assert.equal(calls, p.diagnostic.detour.work.terrainReads); assert.equal(calls, 462);
    assert.equal(p.state.wideRecruitment, true);
    const frame = w.o.creeps.map(c => ({id: c.id, x: c.x, y: c.y}));
    w.o.tick++; calls = 0;
    p = plan(w, planWideAssemblyRecruitment, p.state, frame);
    assert.equal(calls, p.diagnostic.detour.work.terrainReads);
    assert.equal(p.state.started, 2); assert.equal(p.state.wideRecruitment, true);
});

test('deserialized duplicate rosters fail before stale occupancy can enter a continuation', () => {
    const w = generatedWideWorld();
    w.o = JSON.parse(JSON.stringify(w.o));
    w.goal = w.o.flags.find(f => f.id === 'north');
    assert.throws(() => runRecruitment(w, planWideRecruitment), /roster arrays must share/);
});
