// Generated qualification oracle only. No runtime/private planner inputs, live
// auditor registration, retained payload reads or competitive exercise credit.
import assert from 'node:assert/strict';
import {assignmentReason, cell, range} from './group-step-oracle.js';
import {validBaseline, validChange, validActionDecision, validActionAttempt,
    validCpuSample, validCoverage, summarizeDiagnosticCoverage} from '../../tools/replay-logs.js';

const validators = {'membership-baseline': validBaseline, 'membership-change': validChange,
    'action-decision': validActionDecision, 'action-attempt': validActionAttempt,
    'runtime-cpu': validCpuSample, 'evidence-coverage': validCoverage};
const weapons = c => c.activeBodyParts.attack || c.activeBodyParts.ranged_attack;
const roles = ['heal', 'ranged_attack', 'ranged_attack', 'attack'];
const living = c => c.hits > 0;
const point = p => p && Number.isSafeInteger(p.x) && Number.isSafeInteger(p.y) &&
    p.x >= 0 && p.x < 100 && p.y >= 0 && p.y < 100;
const parts = c => Object.entries(c.activeBodyParts).flatMap(([type, n]) =>
    Array.from({length: n}, () => ({type, hits: 100})));

function roster(z) {
    assert(Array.isArray(z.creeps) && z.creeps.length <= 28, 'roster-bound');
    assert.equal(new Set(z.creeps.map(c => c.id)).size, z.creeps.length, 'duplicate-identity');
    for (const c of z.creeps) {
        assert(typeof c.id === 'string' && c.id && typeof c.my === 'boolean' && point(c), 'creep-identity');
        assert(Number.isSafeInteger(c.hits) && Number.isSafeInteger(c.hitsMax) &&
            c.hits >= 0 && c.hits <= c.hitsMax && c.hitsMax > 0 &&
            Number.isSafeInteger(c.fatigue) && c.fatigue >= 0, 'creep-health');
        assert(c.activeBodyParts && Object.entries(c.activeBodyParts).every(([k, n]) =>
            ['move', 'attack', 'ranged_attack', 'heal', 'tough'].includes(k) &&
            Number.isSafeInteger(n) && n >= 0) &&
            Object.values(c.activeBodyParts).reduce((n, v) => n + v, 0) <= 50, 'part-counts');
    }
    assert.equal(new Set(z.creeps.filter(living).map(cell)).size, z.creeps.filter(living).length, 'current-occupancy');
}

// A successful result concerns only the public conditions checked here. It is
// not a full raid audit, source/config attestation, private clock proof or load.
export function checkLocalGroupPublicFrame(records, {build, birth, read, enabled = false}) {
    assert(/^[a-f0-9]{64}$/.test(build), 'expected-build');
    const snapshots = records.filter(r => r.type === 'game-state');
    assert.equal(snapshots.length, 1, 'snapshot-count');
    const z = snapshots[0];
    assert.equal(z.buildId, build, 'snapshot-build');
    assert(z.phase === 'before-actions' && Number.isSafeInteger(z.tick) && z.tick >= 1 && z.tick <= 2000, 'snapshot-envelope');
    const diagnostics = records.filter(r => Object.hasOwn(validators, r.type));
    for (const r of diagnostics) {
        assert(validators[r.type](r), 'diagnostic-shape');
        assert(r.buildId === build && r.tick === z.tick, 'diagnostic-binding');
    }
    const coverage = summarizeDiagnosticCoverage([JSON.stringify(z)],
        diagnostics.map((entry, i) => ({entry, key: String(i)})));
    assert.deepEqual(coverage.completeTicks, [z.tick], 'incomplete-diagnostics');
    assert.deepEqual(coverage.duplicateRecordIds, [], 'duplicate-diagnostics');
    const d = z.flagRaid?.contest;
    if (!d || !Object.hasOwn(d, 'localMixed')) {
        // An absent marker cannot turn a visibly mixed active group into legacy.
        if (Array.isArray(d?.members)) {
            const tail = z.creeps[d.members[3]];
            assert(!tail?.activeBodyParts.attack, 'missing-local-marker');
        }
        return {kind: 'unmarked', exercise: 0};
    }
    assert(d.localMixed === true && enabled === true, 'marker-authority');
    if (['withdraw', 'cooldown'].includes(d.phase)) {
        assert(!Object.hasOwn(d, 'members'), 'lifecycle-members');
        return {kind: 'lifecycle', exercise: 0};
    }
    assert(z.flagRaid.phase === 'active' && ['travel', 'guard', 'capture-pending'].includes(d.phase), 'active-phase');
    assert(d.budget === ({travel: 'travel', guard: 'defense', 'capture-pending': 'capture-confirmation'})[d.phase] &&
        Number.isSafeInteger(d.deadline) && d.deadline >= z.tick && d.deadline <= z.tick + 48, 'budget-bound');
    assert(Array.isArray(d.members) && d.members.length === 4 && new Set(d.members).size === 4 &&
        d.members.every(i => Number.isSafeInteger(i) && i >= 0 && i < z.creeps.length), 'member-slots');
    roster(z); roster(birth);
    assert(birth.tick === 1 && birth.buildId === build && birth.phase === 'before-actions', 'birth-binding');
    for (const key of ['ownedMask', 'evadingMask']) assert(Number.isSafeInteger(z.flagRaid[key]) &&
        z.flagRaid[key] >= 0 && z.flagRaid[key] < 2 ** z.creeps.length, 'ownership-mask-bound');
    const group = d.members.map(i => z.creeps[i]), friends = z.creeps.filter(c => c.my && living(c));
    const foes = z.creeps.filter(c => !c.my && living(c) && weapons(c));
    const margin = p => Math.min(Infinity, ...foes.map(e => range(p, e) -
        (e.activeBodyParts.ranged_attack ? 3 : 1) - (e.activeBodyParts.move ? 1 : 0)));
    for (const [i, c] of group.entries()) {
        const b = birth.creeps.find(p => p.id === c.id);
        assert(b?.my === true && c.my === true && c.hits > 0 && c.hits * 5 >= c.hitsMax * 4 &&
            c.hitsMax === b.hitsMax, 'member-birth-health');
        assert(b.hits === b.hitsMax && Object.values(b.activeBodyParts).reduce((n, v) => n + v, 0) * 100 === b.hitsMax,
            'birth-completeness');
        assert(b.activeBodyParts[roles[i]] > 0 && c.activeBodyParts[roles[i]] > 0 && c.activeBodyParts.move > 0 &&
            ['attack', 'ranged_attack', 'heal'].every(k => k === roles[i] || !b.activeBodyParts[k] && !c.activeBodyParts[k]) &&
            Object.entries(c.activeBodyParts).every(([k, n]) => n <= (b.activeBodyParts[k] ?? 0)), 'member-role');
        assert(z.flagRaid.ownedMask & (1 << d.members[i]) && !(z.flagRaid.evadingMask & (1 << d.members[i])) &&
            !(z.flagRaid.pairEscape?.members ?? []).includes(d.members[i]), 'member-ownership');
        assert(margin(c) >= 8, 'current-buffer');
    }
    assert(friends.every(c => !weapons(c) || range(c, group[0]) > 3 || group.includes(c)), 'outside-supported-weapon');
    assert(Array.isArray(z.flags) && Number.isSafeInteger(d.flag) && z.flags[d.flag], 'objective-slot');
    const flag = z.flags[d.flag];
    assert(point(flag) && ['me', 'enemy', 'neutral'].includes(flag.owner), 'objective-shape');
    if (d.budget === 'defense') assert(flag.owner === 'me' && group.every(c => range(c, flag) <= 3), 'defense-observation');
    else assert(d.phase !== 'guard', 'guard-budget');
    if (d.budget === 'capture-confirmation') assert(d.phase === 'capture-pending' && flag.owner !== 'me', 'capture-budget');
    const modifier = (owner, effect, base) => base * z.flags.filter(f => f.owner === owner && f.effectType === effect).length;
    const enemyDamage = 1 + modifier('enemy', 'eff_damage_taken_modifier', 0.1);
    const ranged = 1 - modifier('me', 'eff_ranged_attack_modifier', 0.2);
    const outgoing = group.reduce((n, c) => n + (c.activeBodyParts.ranged_attack ?? 0) * 10 * ranged * enemyDamage, 0);
    assert(Array.isArray(d.strength) && d.strength.length === 3 && d.strength.every(Number.isFinite) &&
        Math.abs(d.strength[0] - outgoing) < 1e-9, 'ranged-only-strength');
    for (const [key, cap] of Object.entries({assessments: 27, neighbours: 32, supportPairs: 192, withdrawalSubsets: 16}))
        assert(Number.isSafeInteger(d.work?.[key]) && d.work[key] >= 0 && d.work[key] <= cap, 'work-bound');
    const movement = diagnostics.filter(r => r.type === 'action-decision' && r.channel === 'movement');
    const next = group.map(c => {
        const rows = movement.filter(r => r.actorId === c.id);
        assert.equal(rows.length, 1, 'movement-count');
        const row = rows[0];
        assert(row.actions.length <= 1, 'one-move');
        if (!row.actions.length) {
            assert(row.outcome === 'hold' && row.reason === 'flag-raid-route-hold', 'owned-hold');
            return c;
        }
        const action = row.actions[0];
        assert(row.reason === 'flag-raid-route-step' && action.method === 'move' && range(c, action.target) === 1 &&
            action.target.kind === 'position' && action.target.id === null && point(action.target), 'owned-step');
        return action.target;
    });
    const reserved = new Set();
    for (const row of movement.filter(r => !group.some(c => c.id === r.actorId))) for (const action of row.actions) {
        assert(action.method === 'move' && point(action.target), 'unknown-other-destination');
        reserved.add(cell(action.target));
    }
    const creeps = z.creeps.map(c => ({...c, body: parts(c)}));
    const world = {group: group.map(c => creeps.find(p => p.id === c.id)),
        o: {creeps, enemies: creeps.filter(c => !c.my)}, read};
    assert.equal(assignmentReason(world, next, reserved), null, 'public-step-support');
    return {kind: 'active', exercise: 1, tick: z.tick, memberIds: group.map(c => c.id),
        budget: d.budget, deadline: d.deadline, proposed: next.map(p => ({x: p.x, y: p.y})),
        effects: 'unknown'};
}
