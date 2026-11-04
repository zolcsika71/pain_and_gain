// Generated/supplied observations only. No engine, opponent AI or payload reads.
import assert from 'node:assert/strict';
import {presetFixture} from './secondary-generated-world.js';
import {flagContestLimits, validFlagContestState} from '../../src/strategy/flag-raid-contest.js';
import {groupDetourLimits} from '../../src/strategy/group-travel-detour.js';

export const ids = ['medic', 'bow1', 'bow2', 'guardR2'];
export const cell = p => `${p.x},${p.y}`;
export const range = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
const parts = (c, type) => c.body.filter(p => p.type === type && p.hits > 0).length;

export function generatedWideWorld({spread = 29, symmetry = 0, wall = false, ownedGoal = false} = {}) {
    const o = presetFixture(); o.tick = 2;
    o.myCreeps.forEach((c, i) => Object.assign(c, {x: 5 + i % 4, y: 80 + Math.floor(i / 4)}));
    o.enemies.forEach((c, i) => Object.assign(c, {x: 90 + i % 4, y: 90 + Math.floor(i / 4)}));
    const group = ids.map(id => o.myCreeps.find(c => c.id === id));
    [[30,40], [28,40], [32,40], [30 + spread,40]].forEach(([x, y], i) => Object.assign(group[i], {x, y}));
    o.flags.forEach(f => { f.my = false; });
    o.flags.find(f => f.id === 'east').my = true;
    const goal = o.flags.find(f => f.id === 'north'); Object.assign(goal, {x: 20, y: 50, my: ownedGoal ? true : undefined});
    Object.assign(o.flags.find(f => f.id === 'centre'), {x: 95, y: 5});
    Object.assign(o.flags.find(f => f.id === 'south'), {x: 95, y: 10});
    const project = p => {
        let {x, y} = p;
        if (symmetry & 1) [x, y] = [y, x];
        if (symmetry & 2) x = 99 - x;
        if (symmetry & 4) y = 99 - y;
        return {x, y};
    };
    const walls = new Set(wall ? Array.from({length: wall === 'narrow' ? 9 : 11},
        (_, i) => cell(project({x: 45, y: (wall === 'narrow' ? 36 : 35) + i}))) : []);
    o.creeps = [...o.myCreeps, ...o.enemies];
    for (const c of [...o.creeps, ...o.flags]) Object.assign(c, project(c));
    assert.equal(new Set(o.creeps.map(cell)).size, o.creeps.length);
    return {o, goal, read: p => walls.has(cell(p)) ? 1 : 0, project};
}

// All nonmembers and enemies stay at their declared positions. Only a subset of
// issued group steps is supplied as the next observation. Ownership is supplied
// after actual observed friendly occupancy, not inferred from an accepted call.
export function runRecruitment(w, policy, {arrivals = 'all', firstMask = 15, stateValidator = validFlagContestState} = {}) {
    const {o, read} = w, firstTick = o.tick, rows = [];
    assert(o.myCreeps.every(c => o.creeps.includes(c)) && o.enemies.every(c => o.creeps.includes(c)),
        'roster arrays must share the same observation objects');
    assert(o.flags.includes(w.goal), 'objective must share its observation object');
    let previous = null, frame = null, pinned = null, started = null, localArrival = null;
    for (; o.tick <= firstTick + 49; o.tick++) {
        const context = {read, occupied: new Set(o.creeps.map(cell)), groupTravelDetour: true};
        const before = JSON.stringify([o, previous, frame]);
        const p = policy(o, previous, frame, context);
        assert.equal(JSON.stringify([o, previous, frame]), before);
        const group = p.state?.phase === 'active' ? p.state.ids.map(id => o.myCreeps.find(c => c.id === id)) : [];
        if (group.length) {
            if (pinned === null) { pinned = p.state.ids.slice(); started = p.state.started; }
            assert.deepEqual(p.state.ids, pinned); assert.equal(p.state.started, started);
            assert(stateValidator(p.state, o.tick, o.myCreeps.map(c => c.id), o.flags));
            assert.equal(p.diagnostic.deadline, (p.state.defenseStarted ?? started) + 48);
            if (group.every(c => range(c, w.goal) <= 3)) localArrival ??= o.tick;
            const healer = group[0];
            if (group.slice(1).some(c => range(c, healer) > 3)) assert.equal(p.moves.get(healer.id), null);
            for (const gun of group.slice(1).filter(c => range(c, healer) <= 3))
                for (const g of [gun, p.moves.get(gun.id) ?? gun])
                    for (const h of [healer, p.moves.get(healer.id) ?? healer]) assert(range(g, h) <= 3);
        }
        const moving = [...p.moves].filter(([, next]) => next);
        assert.equal(new Set(moving.map(([, next]) => cell(next))).size, moving.length);
        for (const [id, next] of moving) {
            const c = o.myCreeps.find(c => c.id === id);
            assert.equal(range(c, next), 1); assert.equal(c.fatigue, 0); assert(parts(c, 'move') > 0);
            assert.equal(read(next), 0); assert(!o.creeps.some(c => c.hits > 0 && cell(c) === cell(next)));
            if (p.state.mode !== 'contest') for (const e of o.enemies.filter(e => parts(e, 'attack') || parts(e, 'ranged_attack')))
                assert(range(next, e) - (parts(e, 'ranged_attack') ? 3 : 1) - (parts(e, 'move') ? 1 : 0) >= 8);
        }
        for (const [k, n] of Object.entries(p.diagnostic?.work ?? {})) assert(n <= flagContestLimits[k], k);
        for (const [k, n] of Object.entries(p.diagnostic?.detour?.work ?? {})) assert(n <= groupDetourLimits[k], k);
        rows.push({tick: o.tick, phase: p.diagnostic?.phase, reason: p.diagnostic?.reason,
            mode: p.state?.mode, started: p.state?.started, deadline: p.diagnostic?.deadline,
            ids: p.state?.ids?.slice(), wideRecruitment: p.state?.wideRecruitment,
            positions: group.map(c => ({id: c.id, x: c.x, y: c.y})), moves: moving,
            detour: p.diagnostic?.detour, work: p.diagnostic?.work});
        if (!p.state || p.diagnostic?.phase === 'withdraw' || p.state.defenseStarted != null)
            return {localArrival, defense: p.state?.defenseStarted ?? null, goalOwner: w.goal.my,
                finalPositions: (pinned ?? []).map(id => {
                    const c = o.myCreeps.find(c => c.id === id); return {id, x: c.x, y: c.y};
                }), rows};
        frame = o.creeps.map(c => ({id: c.id, x: c.x, y: c.y})); previous = p.state;
        for (const [id, next] of moving) {
            if (arrivals === 'none' || arrivals === 'alternate' && (o.tick - firstTick) % 2 === 1 ||
                o.tick === firstTick && !(firstMask & (1 << pinned.indexOf(id)))) continue;
            Object.assign(o.myCreeps.find(c => c.id === id), next);
        }
        if (o.myCreeps.some(c => cell(c) === cell(w.goal))) w.goal.my = true;
    }
    assert.fail('episode exceeded its unchanged travel/capture-confirmation bounds');
}
