import test from 'node:test';
import assert from 'node:assert/strict';
import { moveCreeps, executeTactics } from '../../src/arena/execute.js';
import { adaptRangedApproach, localRetreatStep, selectMovementPlan } from '../../src/tactics/movement.js';
import { adaptiveCombatPositioningExperiment } from '../../src/config.js';
import { range, unit, world, add } from '../fixtures/ranged-generated-world.js';
import { adoptionFlow } from '../fixtures/opening-adoption-flow-world.js';
import { validActionDecision } from '../../tools/replay-logs.js';

const wait = 'await-closing-melee', pursue = 'combat-approach', retreat = 'ranged-melee-retreat';
const at = (c, x, y) => Object.assign(c, { x, y });

// Generated observations only. Commands do not update positions.
function scenario(enabled = true, result = 0, arrival = true, previousY = 5) {
    const w = world(), { r, h, e } = w;
    const foe = (id, x, y, part) => add(w, unit(id, x, y, [part, 'move'], { my: false }));
    const closing = foe('a', previousY === 6 ? 11 : 10, previousY, 'attack');
    const shooter = foe('s', 13, 6, 'ranged_attack');
    const extra = foe('z', 12, 5, 'ranged_attack');
    at(r, 10, 9);
    at(h, 8, 10);
    at(e, 10, 8);
    const engagements = new Map(), walls = new Set(['9,10']);
    const move = r.moveTo;
    r.moveTo = p => { move(p); return result; };
    function tick(n, objectives = null) {
        const records = [];
        let reads = 0;
        for (const c of w.friends) c.calls = [];
        const spacing = { ...w.spacing, flags: [w.flag], adaptiveTick: enabled ? n : null,
            terrainAt(p) { reads++; return walls.has(p.x + ',' + p.y) ? 1 : 0; } };
        moveCreeps(w.friends, w.enemies, w.flag, engagements, new Map(), null, null,
            { decision(d) { records.push(d); } }, false, null, spacing, null, objectives);
        executeTactics(w.friends, w.enemies, [r]);
        const record = records.find(d => d.actorId === r.id);
        const moves = r.calls.filter(a => a.method === 'moveTo' || a.method === 'move');
        assert.equal(moves.length, record.actions.length);
        assert(moves.length <= 1);
        return { reason: record.reason, reads, moves, tactics: w.friends.flatMap(c =>
            c.calls.filter(a => !a.method.startsWith('move'))) };
    }
    const first = tick(1);
    assert.equal(first.reason, retreat);
    assert.deepEqual(first.moves.map(p => [p.x, p.y]), [[10, 10]]);
    if (arrival) at(r, 10, 10);
    at(e, 10, 7);
    const second = tick(2);
    at(r, 10, 10);
    at(e, 9, 6);
    at(closing, 11, 6);
    walls.clear();
    return { ...w, first, second, closing, shooter, extra, walls, engagements, tick };
}

test('disabled parity and one verified pause, retaining independent healing and fire', () => {
    assert.equal(adaptiveCombatPositioningExperiment, false);
    const a = scenario(false), b = scenario();
    assert.deepEqual(b.first, a.first);
    assert.deepEqual(b.second, a.second);
    assert(b.first.tactics.some(c => c.method === 'rangedAttack'));
    const old = a.tick(3), held = b.tick(3);
    assert.equal(old.reason, pursue);
    assert.equal(held.reason, wait);
    assert.equal(held.moves.length, 0);
    assert.deepEqual(held.tactics, old.tactics);
    assert(held.tactics.some(c => c.method === 'rangedHeal'));
    assert.equal(held.reads - old.reads, 9);
    assert(!b.engagements.get(b.r.id).escape);
    for (const w of [a, b]) {
        at(w.closing, 11, 7);
        const contact = w.tick(4);
        assert.equal(contact.reason, 'combat-in-range');
        assert(contact.tactics.some(c => c.method === 'rangedAttack'));
        at(w.closing, 11, 6);
        assert.equal(w.tick(5).reason, pursue);
    }
});

test('a closing foe can stop unexpectedly, costing one firing opportunity before automatic pursuit', () => {
    const a = scenario(false), b = scenario();
    assert.equal(a.tick(3).reason, pursue);
    assert.equal(b.tick(3).reason, wait);
    at(a.r, 10, 9); // supplied successful approach, enemy now stationary
    assert(a.tick(4).tactics.some(c => c.method === 'rangedAttack'));
    const next = b.tick(4);
    assert.equal(next.reason, pursue);
    assert(!next.tactics.some(c => c.method === 'rangedAttack'));
});

test('supplied continued pressure removes a return and second escape without losing fire or heal access', () => {
    function observe(enabled) {
        const w = scenario(enabled);
        const orders = [w.first.reason, w.tick(3).reason];
        // Both traces receive identical enemy and healer positions. Supply the
        // successful return only for the trace that actually requested it.
        if (orders[1] === pursue) at(w.r, 10, 9);
        at(w.closing, 12, 7);
        let melee = 0, ranged = 0, shots = 0, heals = 0;
        for (const tick of [4, 5]) {
            at(w.e, 10, tick + 3);
            melee += Number(range(w.r, w.e) <= 1);
            ranged += Number(range(w.r, w.shooter) <= 3);
            const record = w.tick(tick);
            if (record.moves.length) orders.push(record.reason);
            shots += Number(record.tactics.some(c => c.method === 'rangedAttack'));
            heals += Number(record.tactics.some(c => c.method === 'rangedHeal' && c.id === w.r.id));
        }
        return { orders, melee, ranged, shots, heals };
    }
    assert.deepEqual(observe(false), { orders: [retreat, pursue, retreat], melee: 1, ranged: 2, shots: 2, heals: 2 });
    assert.deepEqual(observe(true), { orders: [retreat, wait], melee: 0, ranged: 0, shots: 2, heals: 2 });
});

test('missing displacement, unsuccessful commands, stale ticks and stationary targets never arm a pause', () => {
    for (const w of [scenario(true, -2), scenario(true, null), scenario(true, 0, false),
        scenario(true, 0, true, 6)]) assert.equal(w.tick(3).reason, pursue);
    for (const tick of [2, 4]) assert.equal(scenario().tick(tick).reason, pursue);
});

for (const [label, change] of [
    ['fatigued shooter cannot extend its envelope', w => w.extra.fatigue = 2],
    ['target cannot close', w => w.closing.fatigue = 2],
    ['actor cannot move', w => w.r.body[1].hits = 0],
    ['actor fatigued', w => w.r.fatigue = 2],
    ['unsupported', w => w.h.body[0].hits = 0],
    ['lethal reachable fire', w => w.r.hits = 11],
    ['blocked continuation', w => w.walls.add('12,7')],
    ['no spare exit', w => { for (let x = 9; x <= 11; x++) for (const y of [10, 11]) w.walls.add(x + ',' + y); }],
    ['occupied return cell', w => add(w, unit('friend', 10, 9, ['move']))],
    ['flag on the return tile', w => at(w.flag, 10, 9)],
    ['fresh threat no longer present', w => at(w.extra, 20, 20)],
    ['safer forward step', w => at(w.extra, 14, 5)],
    ['movement of the actor since arrival', w => at(w.r, 11, 10)],
    ['nominal hybrid', w => w.r.body.push({ type: 'heal', hits: 0 })],
]) test(label + ' retains ordinary pursuit', () => {
    const w = scenario();
    change(w);
    assert.equal(w.tick(3).reason, pursue);
});

test('reserved cells and higher-priority ownership are respected', () => {
    const w = scenario();
    const plan = selectMovementPlan(w.r, w.enemies, w.flag, null, w.friends, false, w.spacing);
    const history = w.engagements.get(w.r.id).escape;
    const probe = () => adaptRangedApproach(w.r, plan, history, w.friends, w.enemies,
        { ...w.spacing, adaptiveTick: 3 });
    assert.equal(probe().reason, wait);
    w.spacing.reserved.add('10,9');
    assert.equal(probe(), plan);
    assert.deepEqual([...w.spacing.reserved], ['10,9']);
    assert.equal(w.tick(3, new Map([[w.r.id, null]])).reason, 'contest-route-hold');
});

test('renewed contact overrides history and healer fatigue does not disable healing', () => {
    const contact = scenario();
    at(contact.e, 10, 9);
    assert.equal(contact.tick(3).reason, retreat);
    const w = scenario();
    w.h.fatigue = 5;
    assert.equal(w.tick(3).reason, wait);
    at(w.e, 10, 9);
    const next = w.tick(4);
    assert.equal(next.reason, retreat);
    assert(next.tactics.some(c => c.method === 'rangedAttack'));
});

test('enemy ordering, repeat runs and a required withdrawal pursuit', () => {
    const a = scenario(), b = scenario();
    b.enemies.reverse();
    assert.deepEqual(a.tick(3), b.tick(3));
    const movingAway = scenario();
    at(movingAway.closing, 10, 4);
    assert.equal(movingAway.tick(3).reason, pursue);
});

test('actual loop routes the opt-in only on the ordinary profile and clears history on reset', async t => {
    for (const [enabled, conflict, reset] of [[false,false,false],[true,false,false],[true,true,false],[true,false,true]]) {
        const w = await adoptionFlow(t, { opening: false, probe: false, adoption: false,
            approachSupport: conflict, configurationOverrides: { adaptiveCombatPositioningExperiment: enabled } });
        w.myCreeps.forEach((c, i) => at(c, 60 + i % 4, 60 + Math.floor(i / 4)));
        const r = at(w.actor('bow1'), 10, 9);
        r.hits--;
        at(w.actor('medic'), 8, 10);
        const [e, closing] = w.enemies.filter(c => c.body.some(p => p.type === 'attack'));
        const [s, z] = w.enemies.filter(c => c.body.some(p => p.type === 'ranged_attack'));
        closing.id = 'approaching';
        at(e, 10, 8); at(closing, 11, 5); at(s, 13, 6); at(z, 12, 5);
        w.spacing.terrainAt = p => Number(p.x === 9 && p.y === 10);
        w.distinct();
        w.step(10);
        assert(w.calls.some(c => c.id === r.id && c.method === 'moveTo' && c.x === 10 && c.y === 10));
        at(r, 10, 10); at(e, 10, 7);
        w.step(11);
        at(e, 9, 6); at(closing, 11, 6);
        w.step(reset ? 11 : 12);
        const decision = w.logs.find(c => c.type === 'action-decision' && c.channel === 'movement' && c.actorId === r.id);
        assert(validActionDecision(decision));
        assert.equal(decision.reason, enabled && !conflict && !reset ? wait : pursue);
        t.mock.restoreAll();
    }
});

// All branches share the escape, arrival, and closing observation through tick 3.
// Only the two enemy melee units move in the supplied continuations (closing, other).
const responses = {
    pressure: [[12, 7, 10, 7], [12, 7, 10, 8]],
    stop: [[11, 6, 9, 6], [11, 6, 9, 6]],
    withdrawal: [[10, 5, 9, 5], [10, 5, 9, 5]],
    lateral: [[12, 6, 9, 6], [11, 6, 9, 6]],
    renewed: [[11, 6, 9, 6], [12, 7, 10, 7]],
};

function endpoints(w) {
    const cells = [{ x: w.r.x, y: w.r.y }];
    localRetreatStep(w.r, w.enemies, w.spacing, () => false, (p, gate) => {
        // Include new ranged exposure for comparison only. These are possible
        // pursuit endpoints, not permission to override an emergency retreat.
        if (gate === 9 || gate === 6) cells.push(p);
    });
    return cells;
}

const back = { x: 10, y: 9 };

// Every attacker and healer here has a single functioning action part.
// Sum nominal power on the supplied observations without resolving HP.
function score(w, p, observations) {
    at(w.r, p.x, p.y);
    let fire = '', melee = 0, ranged = 0, healing = 0, retreats = 0;
    let returned = false;
    for (const [i, [ax, ay, ex, ey]] of observations.entries()) {
        for (const [actor, x, y] of [[w.closing, ax, ay], [w.e, ex, ey]]) {
            assert(range(actor, { x, y }) <= 1);
            at(actor, x, y);
        }
        assert.equal(new Set(w.spacing.creeps.map(c => c.x + ',' + c.y)).size, w.spacing.creeps.length);
        if (range(w.r, back) === 0) returned = true;
        const record = w.tick(4 + i);
        const fired = record.tactics.some(a => a.method === 'rangedAttack');
        assert.equal(fired, w.enemies.some(e => range(e, w.r) <= 3));
        fire += fired ? '1' : '0';
        melee += 30 * [w.e, w.closing].filter(e => range(e, w.r) <= 1).length;
        ranged += 10 * [w.shooter, w.extra].filter(s => range(s, w.r) <= 3).length;
        const heal = record.tactics.find(a => a.id === w.r.id && ['heal', 'rangedHeal'].includes(a.method));
        assert(heal);
        healing += heal.method === 'heal' ? 12 : 4;
        retreats += Number(record.reason === retreat);
        if (i === 0 && record.moves.length) {
            // One supplied success toward the current target. Never
            // consult the next enemy observation to choose this step.
            assert.equal(record.reason, pursue);
            const target = record.moves[0];
            const step = endpoints(w).filter(q => range(q, target) < range(w.r, target))
                .sort((a, b) => Math.abs(a.x - w.r.x) - Math.abs(b.x - w.r.x))[0];
            assert(step);
            at(w.r, step.x, step.y);
        }
    }
    return { fire, melee, ranged, healing, returned, retreats };
}

test('no common step retains the hold exposure bound and fires if the enemy stops', () => {
    const stay = { x: 10, y: 10 };
    const reference = scenario();
    const prefix = [reference.first, reference.second, reference.tick(3)];
    assert.equal(prefix[2].reason, wait);
    const cells = endpoints(reference);
    assert.equal(cells.length, 9);
    const summaries = cells.map(p => {
        const reach = 10 * [reference.shooter, reference.extra].filter(s => range(p, s) <= 4).length;
        const results = {};
        for (const [name, observations] of Object.entries(responses)) {
            const w = scenario();
            assert.deepEqual([w.first, w.second, w.tick(3)], prefix);
            assert(!w.engagements.get(w.r.id).escape);
            results[name] = score(w, p, observations);
        }
        return { ...p, reach, results };
    });

    const hold = summaries.find(p => !range(p, stay));
    const pursuit = summaries.find(p => !range(p, back));
    assert.deepEqual(Object.values(hold.results).map(r => r.fire), ['11', '01', '01', '01', '01']);
    assert.deepEqual(Object.values(pursuit.results).map(r => r.fire), Array(5).fill('11'));
    assert.deepEqual(hold.results.pressure, { fire: '11', melee: 0, ranged: 0, healing: 8, returned: false, retreats: 0 });
    assert.deepEqual(pursuit.results.pressure, { fire: '11', melee: 30, ranged: 20, healing: 8, returned: true, retreats: 1 });
    for (const name of ['stop', 'withdrawal', 'lateral', 'renewed']) {
        assert.deepEqual(hold.results[name], { fire: '01', melee: 0, ranged: 10, healing: 8, returned: true, retreats: 0 });
        assert.deepEqual(pursuit.results[name], { fire: '11', melee: 0, ranged: 20, healing: 8, returned: true, retreats: 0 });
    }
    assert.equal(hold.reach, 10);
    const stopShots = summaries.filter(p => p.results.stop.fire.startsWith('1'));
    assert.deepEqual(stopShots.map(p => [p.x, p.y]), [[9, 9], [10, 9], [11, 9]]);
    assert(stopShots.every(p => p.reach === 20 && p.results.pressure.melee === 30));
    assert(!summaries.some(p => p.reach <= hold.reach &&
        Object.values(p.results).every(r => r.fire === '11')));
    const diagonal = summaries.find(p => p.x === 9 && p.y === 9);
    assert.equal(diagonal.results.pressure.ranged, 0);
    assert.equal(diagonal.results.withdrawal.fire, '01');
    for (const [name, observations] of Object.entries(responses)) {
        const ordinary = scenario(false);
        assert.equal(ordinary.tick(3).reason, pursue);
        assert.deepEqual(score(ordinary, back, observations), pursuit.results[name]);
    }
});

test('the offline endpoint set excludes occupied, reserved and non-plain cells', () => {
    const w = scenario();
    w.spacing.reserved.add('10,9');
    add(w, unit('blocker', 9, 9, ['move']));
    w.spacing.terrainAt = p => p.x === 11 && p.y === 9 ? 2 : 0;
    assert.equal(endpoints(w).length, 6);
    assert(endpoints(w).every(p => p.y !== 9));
});

// Rotate the same diagonal approach through each map edge. A wall at a legal
// projection still takes the ordinary blocked-pursuit path.
for (const [edge, point] of Object.entries({
    left: (x, y) => ({ x, y }),
    right: (x, y) => ({ x: 99 - x, y }),
    top: (x, y) => ({ x: y, y: x }),
    bottom: (x, y) => ({ x: y, y: 99 - x }),
})) {
    for (const x of [-1, 0]) {
        test(`adaptive projection at ${edge} edge ${x < 0 ? 'outside' : 'on the boundary'}`, () => {
            const { r, e, friends, enemies, spacing } = world();
            Object.assign(r, point(x + 3, 10));
            Object.assign(e, point(x + 1, 6));
            const escape = { tick: 2, from: point(x + 3, 9), to: point(x + 3, 10),
                contacts: [{ id: e.id, ...point(x + 2, 5) }] };
            const plan = { reason: pursue, target: e };
            const reads = [];
            const result = adaptRangedApproach(r, plan, escape, friends, enemies, {
                ...spacing, adaptiveTick: 3, terrainAt(p) { reads.push(p); return 1; },
            });
            assert.equal(result, plan);
            assert.deepEqual(reads, x < 0 ? [] : [point(x, 7)]);
        });
    }
}
