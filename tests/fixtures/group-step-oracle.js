// Generated-only exhaustive one-step oracle. Never imported by Arena runtime.
// Enumerates all 9^4 assignments independently of the production step proof.
import assert from 'node:assert/strict';
import {presetFixture} from './secondary-generated-world.js';

export const ids = ['medic', 'bow1', 'bow2', 'guardR2'];
export const cell = p => `${p.x},${p.y}`;
export const range = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
const manhattan = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
const inside = p => Number.isInteger(p.x) && Number.isInteger(p.y) && p.x >= 0 && p.x < 100 && p.y >= 0 && p.y < 100;
const living = c => c.exists !== false && c.hits > 0;
const count = (c, type) => c.body.filter(p => p.type === type && p.hits > 0).length;

export function blockedWorld(symmetry = 0, baffle = true) {
    const o = presetFixture(); o.creeps = [...o.myCreeps, ...o.enemies]; o.tick = 41;
    o.myCreeps.forEach((c, i) => Object.assign(c, {x: 5 + i % 4, y: 80 + Math.floor(i / 4)}));
    o.enemies.forEach((c, i) => Object.assign(c, {x: 3 + i % 4, y: 3 + Math.floor(i / 4)}));
    const group = ids.map(id => o.myCreeps.find(c => c.id === id));
    [[49,30],[52,33],[51,32],[50,31]].forEach(([x,y], i) => Object.assign(group[i], {x,y}));
    o.flags.forEach(f => { f.my = true; });
    const goal = o.flags.find(f => f.id === 'north'); Object.assign(goal, {x:90, y:8, my:undefined});
    const transform = p => {
        let {x,y} = p;
        if (symmetry & 1) [x,y] = [y,x];
        if (symmetry & 2) x = 99 - x;
        if (symmetry & 4) y = 99 - y;
        return {x,y};
    };
    const walls = new Set((baffle ? [[50,29],[50,30],[49,29],[52,31],[52,32],[51,31],[51,30]] : [])
        .map(([x,y]) => cell(transform({x,y}))));
    for (const c of [...o.creeps, ...o.flags]) Object.assign(c, transform(c));
    return {o, group, goal, read: p => walls.has(cell(p)) ? 1 : 0, transform,
        state: {phase:'active', mode:'travel', flagId:goal.id, ids:ids.slice(), started:35,
            defenseStarted:null, arrivalWait:null, stalls:0, enemyHits:0, owner:'neutral'},
        frame: group.map(c => ({id:c.id, x:c.x, y:c.y + 1}))};
}

export function geometricProgress(current, next, goal, healer = false) {
    const desired = healer ? 1 : 0;
    const a = Math.max(0, range(current, goal) - desired), b = Math.max(0, range(next, goal) - desired);
    return a > 0 && (b < a || b === a && manhattan(next, goal) < manhattan(current, goal));
}

export function assignmentReason(w, next, reserved = new Set()) {
    assert.equal(w.group.length, 4); assert.equal(next.length, 4);
    const occupied = new Set(w.o.creeps.filter(living).map(cell));
    for (let i = 0; i < 4; i++) {
        const c = w.group[i], p = next[i];
        if (!inside(p) || range(c, p) > 1) return 'step';
        if (cell(c) === cell(p)) continue;
        if (c.fatigue || count(c, 'move') === 0) return 'capability';
        if (w.read(p) !== 0) return 'terrain';
        if (occupied.has(cell(p))) return 'occupied';
        if (reserved.has(cell(p))) return 'reserved';
        for (const e of w.o.enemies.filter(living)) {
            const ranged = count(e, 'ranged_attack'), melee = count(e, 'attack');
            if ((ranged || melee) && range(p, e) - (ranged ? 3 : 1) - (count(e, 'move') ? 1 : 0) < 8)
                return 'pressure';
        }
    }
    if (new Set(next.map(cell)).size !== 4) return 'collision';
    // Check every supplied move/hold outcome directly, without production helpers.
    for (let mask = 0; mask < 16; mask++) {
        const positions = next.map((p, i) => mask & (1 << i) ? p : w.group[i]);
        if (positions.slice(1).some(p => range(p, positions[0]) > 3)) return 'support';
    }
    return null;
}

export function enumerateSteps(w, reserved = new Set()) {
    const choices = w.group.map(c => {
        const points = [{x:c.x, y:c.y}];
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++)
            if (dx || dy) points.push({x:c.x + dx, y:c.y + dy});
        return points;
    });
    const accepted = [], rejected = {}; let assignments = 0;
    for (const h of choices[0]) for (const a of choices[1]) for (const b of choices[2]) for (const c of choices[3]) {
        assignments++;
        const next = [h,a,b,c], reason = assignmentReason(w, next, reserved);
        if (reason) rejected[reason] = (rejected[reason] ?? 0) + 1;
        else accepted.push(next);
    }
    assert.equal(assignments, 6561);
    return {assignments, rejected, accepted};
}

export function suppliedWorld(w, next) {
    const o = structuredClone(w.o), group = ids.map(id => o.myCreeps.find(c => c.id === id));
    // structuredClone preserves shared creep references within this observation.
    group.forEach((c, i) => Object.assign(c, next[i]));
    return {...w, o, group, goal:o.flags.find(f => f.id === w.goal.id)};
}
