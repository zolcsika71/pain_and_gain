// Actual public console records from generated configured-loop calls only.
// No replay payloads, engine resolution, private raid hooks or enabled build.
import test from 'node:test';
import assert from 'node:assert/strict';
import {adoptionFlow} from '../fixtures/opening-adoption-flow-world.js';
import {localWorld, localIds, cell, range} from '../fixtures/local-flag-group-world.js';
import {checkLocalGroupPublicFrame as proof} from '../fixtures/local-flag-group-public-proof.js';
import {buildId as build} from '../../src/debug/build-id.js';

async function flow(t, {symmetry = 0, enabled = true, occupied = false, rename = false, reverse = false} = {}) {
    const scene = localWorld({symmetry});
    const w = await adoptionFlow(t, {opening: false, probe: false, adoption: false, rename,
        configurationOverrides: {flagRaidExperiment: true, raidGroupTravelDetourExperiment: true,
            raidLocalGroupExperiment: enabled},
        configure(w) {
            for (const c of w.spacing.creeps) {
                const p = scene.o.creeps.find(p => p.id === c.id); Object.assign(c, {x: p.x, y: p.y});
            }
            for (const f of w.flags) {
                const p = scene.o.flags.find(p => p.id === f.id); Object.assign(f, {x: p.x, y: p.y, my: p.my});
            }
            if (occupied) {
                const goal = w.flags.find(f => f.id === 'north'); goal.my = false;
                Object.assign(w.enemies.find(c => c.id === 'foe12'), {x: goal.x, y: goal.y});
            }
            if (reverse) { w.spacing.creeps.reverse(); w.flags.reverse(); }
            w.spacing.terrainAt = scene.read; w.distinct();
        }});
    w.searchPath = () => ({path: [], incomplete: true, ops: 0});
    return w;
}
const snapshot = rows => rows.find(r => r.type === 'game-state');
const contest = rows => snapshot(rows).flagRaid.contest;
const movement = (rows, id) => rows.find(r => r.type === 'action-decision' && r.channel === 'movement' && r.actorId === id);

for (let symmetry = 0; symmetry < 8; symmetry++) test(`public mixed-group journey, geometry ${symmetry}`, async t => {
    const w = await flow(t, {symmetry, rename: symmetry % 2 === 1, reverse: symmetry % 3 === 0});
    let birth, ids, admitted, defended, released, activeTicks = 0;
    for (let tick = 1; tick <= 85; tick++) {
        w.step(tick); birth ??= structuredClone(w.game);
        const result = proof(w.logs, {build, birth, read: w.spacing.terrainAt, enabled: true});
        if (tick === 1) assert.deepEqual(result, {kind: 'unmarked', exercise: 0});
        if (result.kind === 'active') {
            activeTicks++; ids ??= result.memberIds; admitted ??= tick;
            assert.deepEqual(result.memberIds, ids, 'public slots must bind stable IDs across the episode');
            assert.equal(result.effects, 'unknown');
            if (result.budget === 'defense') { defended ??= tick; assert.equal(result.deadline, defended + 48); }
            else assert.equal(result.deadline, admitted + 48);
        }
        if (result.kind === 'lifecycle' && defended) {
            released ??= tick; assert.equal(result.exercise, 0);
            if (contest(w.logs).phase === 'cooldown') break;
        }
        // Only issued quartet moves are supplied. Nonmembers stay frozen in
        // this declared lifecycle control; OK is not used as displacement proof.
        if (tick > 1) w.observe(w.calls.filter(c => c.method === 'move' && ids?.includes(c.id)));
        for (const f of w.flags) if (w.myCreeps.some(c => cell(c) === cell(f))) f.my = true;
    }
    assert.equal(admitted, 2); assert(defended && defended <= 30); assert(activeTicks > 1);
    assert.equal(released, defended + 48, 'observed public defense deadline must not renew');
    t.diagnostic(JSON.stringify({generated: true, symmetry, admitted, defended, released, activeTicks}));
});

test('public occupied-goal continuation retains occupation, then releases without exercise credit', async t => {
    const w = await flow(t, {occupied: true}); let birth, released = false, cooldown = false;
    for (let tick = 1; tick <= 55; tick++) {
        w.step(tick); birth ??= structuredClone(w.game);
        const result = proof(w.logs, {build, birth, read: w.spacing.terrainAt, enabled: true});
        if (result.kind === 'active') assert.equal(result.budget, 'travel');
        if (result.kind === 'lifecycle') {
            assert.equal(result.exercise, 0); released ||= contest(w.logs).phase === 'withdraw';
            cooldown ||= contest(w.logs).phase === 'cooldown';
            const corrupt = structuredClone(w.logs); contest(corrupt).members = [0, 1, 2, 3];
            assert.throws(() => proof(corrupt, {build, birth, read: w.spacing.terrainAt, enabled: true}), /lifecycle-members/);
        }
        assert.equal(w.flags.find(f => f.id === 'north').my, false);
        if (released && cooldown) break;
        if (tick > 1) w.observe(w.calls.filter(c => c.method === 'move'));
        for (const f of w.flags) if (w.myCreeps.some(c => cell(c) === cell(f))) f.my = true;
    }
    assert(released && cooldown);
});

test('disabled feature produces no public mixed-group exercise', async t => {
    const w = await flow(t, {enabled: false}); w.step(1); const birth = structuredClone(w.game);
    w.step(2); assert.deepEqual(proof(w.logs, {build, birth, read: w.spacing.terrainAt}), {kind: 'unmarked', exercise: 0});
});

test('an eligible legacy three-ranged group remains unmarked and gains no mixed exercise', async t => {
    const w = await flow(t); Object.assign(w.actor('guardR2'), {x: 33, y: 41}); w.distinct(); w.step(1);
    assert.equal(w.game.flagRaid.contest.members.length, 4);
    assert.equal(w.game.flagRaid.contest.localMixed, undefined);
    assert(w.game.creeps[w.game.flagRaid.contest.members[3]].activeBodyParts.ranged_attack > 0);
    assert.deepEqual(proof(w.logs, {build, birth: w.game, read: w.spacing.terrainAt, enabled: true}),
        {kind: 'unmarked', exercise: 0});
});

test('public proof rejects missing, forged or mismatched evidence', async t => {
    const w = await flow(t); w.step(1); const birth = structuredClone(w.game); w.step(2);
    const initial = structuredClone(w.logs), options = {build, birth, read: w.spacing.terrainAt, enabled: true};
    assert.equal(proof(initial, options).kind, 'active');
    const member = rows => snapshot(rows).creeps[contest(rows).members[0]];
    const blade = rows => snapshot(rows).creeps[contest(rows).members[3]];
    const changes = [
        ['missing marker', r => delete contest(r).localMixed, /missing-local-marker/],
        ['false marker', r => contest(r).localMixed = false, /marker-authority/],
        ['string marker', r => contest(r).localMixed = 'true', /marker-authority/],
        ['snapshot build', r => snapshot(r).buildId = 'e'.repeat(64), /snapshot-build/],
        ['duplicate snapshot', r => r.push(structuredClone(snapshot(r))), /snapshot-count/],
        ['missing snapshot', r => r.splice(r.findIndex(r => r.type === 'game-state'), 1), /snapshot-count/],
        ['snapshot phase', r => snapshot(r).phase = 'after-actions', /snapshot-envelope/],
        ['staging marker', r => contest(r).phase = 'stage', /active-phase/],
        ['contact marker', r => contest(r).phase = 'engage', /active-phase/],
        ['false defense', r => Object.assign(contest(r), {phase: 'guard', budget: 'defense'}), /defense-observation/],
        ['deadline exceeds public bound', r => contest(r).deadline = snapshot(r).tick + 49, /budget-bound/],
        ['fractional slot', r => contest(r).members[0] = 0.5, /member-slots/],
        ['boolean slot', r => contest(r).members[0] = true, /member-slots/],
        ['duplicate slot', r => contest(r).members[3] = contest(r).members[2], /member-slots/],
        ['missing slot', r => contest(r).members.pop(), /member-slots/],
        ['unbound slot', r => contest(r).members[3] = 99, /member-slots/],
        ['duplicate identity', r => snapshot(r).creeps[1].id = snapshot(r).creeps[0].id, /duplicate-identity/],
        ['foreign healer', r => member(r).my = false, /member-birth-health/],
        ['injured healer', r => member(r).hits = Math.floor(member(r).hitsMax * 0.7), /member-birth-health/],
        ['dead melee', r => blade(r).hits = 0, /member-birth-health/],
        ['current melee lost weapon', r => blade(r).activeBodyParts.attack = 0, /member-role/],
        ['current melee gains ranged', r => blade(r).activeBodyParts.ranged_attack = 1, /member-role/],
        ['no healer move', r => member(r).activeBodyParts.move = 0, /member-role/],
        ['negative part count', r => member(r).activeBodyParts.move = -1, /part-counts/],
        ['lost ownership', r => snapshot(r).flagRaid.ownedMask &= ~(1 << contest(r).members[3]), /member-ownership/],
        ['negative ownership mask', r => snapshot(r).flagRaid.ownedMask = -1, /ownership-mask-bound/],
        ['out-of-roster mask', r => snapshot(r).flagRaid.ownedMask += 2 ** snapshot(r).creeps.length, /ownership-mask-bound/],
        ['escape overlap', r => snapshot(r).flagRaid.evadingMask |= 1 << contest(r).members[3], /member-ownership/],
        ['pair overlap', r => snapshot(r).flagRaid.pairEscape.members = [contest(r).members[0]], /member-ownership/],
        ['melee stand-off credit', r => contest(r).strength[0] += 240, /ranged-only-strength/],
        ['missing objective', r => contest(r).flag = 99, /objective-slot/],
        ['work overflow', r => contest(r).work.assessments = 28, /work-bound/],
        ['missing work', r => delete contest(r).work.supportPairs, /work-bound/],
        ['missing closure', r => r.splice(r.findIndex(r => r.type === 'evidence-coverage'), 1), /incomplete-diagnostics/],
        ['missing move decision', r => r.splice(r.indexOf(movement(r, member(r).id)), 1), /incomplete-diagnostics/],
        ['missing attempt', r => r.splice(r.findIndex(r => r.type === 'action-attempt' && r.channel === 'movement'), 1), /incomplete-diagnostics/],
        ['record wrong build', r => movement(r, member(r).id).buildId = 'e'.repeat(64), /diagnostic-binding/],
        ['record wrong tick', r => {const a = r.find(r => r.type === 'runtime-cpu'); a.tick++; a.recordId = `${a.tick}:${a.sequence}`;}, /diagnostic-binding/],
        ['duplicate diagnostic', r => r.push(structuredClone(movement(r, member(r).id))), /duplicate-diagnostics/],
    ];
    for (const [name, change, reason] of changes) await t.test(name, () => {
        const rows = structuredClone(initial); change(rows); assert.throws(() => proof(rows, options), reason);
    });
    await t.test('explicit authority required', () => assert.throws(() => proof(initial, {...options, enabled: false}), /marker-authority/));
    await t.test('different birth build rejects', () => assert.throws(() => proof(initial,
        {...options, birth: {...birth, buildId: 'f'.repeat(64)}}), /birth-binding/));
    await t.test('later birth snapshot cannot invent nominal roles', () => assert.throws(() => proof(initial,
        {...options, birth: {...birth, tick: 2}}), /birth-binding/));
    await t.test('destroyed nominal ranged part still disqualifies pure melee', () => {
        const b = structuredClone(birth), nominal = b.creeps.find(c => c.id === blade(initial).id).activeBodyParts;
        nominal.ranged_attack = 1; nominal.move--;
        assert.throws(() => proof(initial, {...options, birth: b}), /member-role/);
    });
    await t.test('incomplete birth cannot attest nominal role purity', () => {
        const b = structuredClone(birth); b.creeps.find(c => c.id === blade(initial).id).activeBodyParts.move--;
        assert.throws(() => proof(initial, {...options, birth: b}), /birth-completeness/);
    });
    await t.test('plain terrain is checked independently', () => assert.throws(() => proof(initial, {...options, read: () => 1}), /public-step-support/));
    await t.test('safe active outside fighter is not silently stranded', () => {
        const rows = structuredClone(initial), z = snapshot(rows), h = member(rows);
        Object.assign(z.creeps.find(c => c.id === 'guardM0'), {x: h.x, y: h.y - 2});
        assert.throws(() => proof(rows, options), /outside-supported-weapon/);
    });
    await t.test('current threatened positions cannot borrow a safe move', () => {
        const rows = structuredClone(initial), z = snapshot(rows), h = member(rows);
        Object.assign(z.creeps.find(c => c.id === 'foe1'), {x: h.x, y: h.y - 2});
        assert.throws(() => proof(rows, options), /current-buffer/);
    });
    await t.test('a complete scheduled move is still not an observed effect', () => {
        const result = proof(initial, options); assert.equal(result.effects, 'unknown');
        assert.deepEqual(result.memberIds, localIds);
    });
    for (const code of [-11, null]) await t.test(`recorded return ${code} does not invent movement`, () => {
        const rows = structuredClone(initial);
        for (const r of rows.filter(r => r.type === 'action-attempt' && r.channel === 'movement')) r.returnCode = code;
        assert.equal(proof(rows, options).effects, 'unknown');
    });
    // Corrupt both the decision and its correlated attempt so the geometry
    // oracle, rather than generic diagnostic correlation, must find the fault.
    const editStep = (rows, point) => {
        const row = rows.find(r => r.type === 'action-decision' && r.channel === 'movement' &&
            localIds.includes(r.actorId) && r.actions.length);
        const target = point(snapshot(rows).creeps.find(c => c.id === row.actorId));
        Object.assign(row.actions[0].target, target);
        const attempt = rows.find(r => r.type === 'action-attempt' && r.actionId === row.actions[0].actionId);
        Object.assign(attempt.target, target);
    };
    for (const [name, change, reason] of [
        ['zero delta', c => ({x: c.x, y: c.y}), /owned-step/],
        ['nonadjacent', c => ({x: c.x + 2, y: c.y}), /owned-step/],
        ['fatigue', c => {c.fatigue = 1; return {x: c.x + 1, y: c.y};}, /public-step-support/],
        ['occupied destination', c => ({x: c.x + 1, y: c.y}), /public-step-support/],
    ]) await t.test('correlated bad move: ' + name, () => {
        const rows = structuredClone(initial);
        if (name === 'occupied destination') {
            const row = rows.find(r => r.type === 'action-decision' && r.channel === 'movement' &&
                localIds.includes(r.actorId) && r.actions.length);
            const c = snapshot(rows).creeps.find(c => c.id === row.actorId);
            Object.assign(snapshot(rows).creeps.find(c => c.id === 'scout1'), {x: c.x + 1, y: c.y});
        }
        editStep(rows, change); assert.throws(() => proof(rows, options), reason);
    });
    await t.test('compatible final positions cannot replace all independent support outcomes', () => {
        const rows = structuredClone(initial), z = snapshot(rows);
        Object.assign(z.creeps.find(c => c.id === 'bow1'), {x: 27, y: 40});
        for (const [id, p] of [['medic', {x: 31, y: 40}], ['bow1', {x: 28, y: 40}], ['blade', {x: 29, y: 41}]]) {
            const row = movement(rows, id); assert.equal(row.actions.length, 1);
            Object.assign(row.actions[0].target, p);
            Object.assign(rows.find(r => r.type === 'action-attempt' && r.actionId === row.actions[0].actionId).target, p);
        }
        const current = contest(rows).members.map(i => z.creeps[i]);
        const next = current.map(c => movement(rows, c.id).actions[0]?.target ?? c);
        assert(next.slice(1).every(c => range(c, next[0]) <= 3), 'jointly successful endpoints are supported');
        assert.equal(range(current[1], next[0]), 4, 'healer-only success strands the stationary gun');
        assert.throws(() => proof(rows, options), /public-step-support/);
    });
});
