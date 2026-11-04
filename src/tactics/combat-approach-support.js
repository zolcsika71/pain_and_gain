import { hasFunctioningPart } from './body.js';
import { budgetedApproachSupportHold } from './movement.js';

const point = p => p && Number.isInteger(p.x) && Number.isInteger(p.y) &&
    p.x >= 0 && p.y >= 0 && p.x < 100 && p.y < 100;
const range = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));

export function canPrepareCombatApproachSupport(friends, enemies) {
    if (!Array.isArray(friends) || !Array.isArray(enemies) || friends.length > 14 || enemies.length > 14) return false;
    const all = [...friends, ...enemies];
    return new Set(all.map(c => c?.id)).size === all.length && all.every(c =>
        typeof c?.id === 'string' && point(c) && Number.isFinite(c.hits) &&
        Array.isArray(c.body) && c.body.length <= 50 && c.body.every(p => p &&
            typeof p.type === 'string' && Number.isFinite(p.hits) && p.hits >= 0));
}

export function preparedMovementOutcomes(creep, record) {
    const current = { x: creep.x, y: creep.y };
    if (!record.plan.target && record.method === null) return [current];
    if (record.method === 'move') {
        const target = record.plan.target;
        return point(target) && range(creep, target) === 1 ? [current, { x: target.x, y: target.y }] : null;
    }
    if (record.method !== 'moveTo' || !point(record.plan.target)) return null;
    // moveTo's first step is opaque. Include stay and EVERY adjacent cell,
    // even walls/occupied cells: overapproximation, never an invented route.
    const cells = [current];
    for (let y = creep.y - 1; y <= creep.y + 1; y++) for (let x = creep.x - 1; x <= creep.x + 1; x++)
        if ((x !== creep.x || y !== creep.y) && point({ x, y })) cells.push({ x, y });
    return cells;
}

export function gateCombatApproaches(friends, prepared, excluded = new Set()) {
    const plans = new Map(prepared);
    const work = { pairs: 0, distances: 0, points: 0 };
    if (!canPrepareCombatApproachSupport(friends, [])) return { plans, work };
    const healers = friends.filter(c => c.my && c.exists !== false && c.hits > 0 &&
        !excluded.has(c.id) && hasFunctioningPart(c, 'heal') &&
        !c.body.some(p => p.type === 'attack' || p.type === 'ranged_attack'))
        .flatMap(c => {
            const record = prepared.get(c.id);
            const cells = record && preparedMovementOutcomes(c, record);
            if (!cells) return [];
            work.points += cells.length;
            return [{ cells }];
        });
    for (const creep of friends) {
        const record = prepared.get(creep.id);
        if (!record || creep.exists === false || excluded.has(creep.id) || record.objectiveOwned || record.engagementOwned) continue;
        const hold = budgetedApproachSupportHold(creep, record.plan);
        if (hold === record.plan) continue;
        const weapon = preparedMovementOutcomes(creep, record);
        if (!weapon) continue;
        work.points += weapon.length;
        let canHold = false, canApproach = false;
        for (const { cells } of healers) {
            work.pairs++;
            // One SAME healer must witness the entire Cartesian product.
            const covers = p => cells.every(h => { work.distances++; return range(p, h) <= 3; });
            if (!covers(weapon[0])) continue;
            canHold = true;
            if (weapon.slice(1).every(covers)) { canApproach = true; break; }
        }
        if (canHold && !canApproach) plans.set(creep.id, { ...record, plan: hold, method: null });
    }
    // <=14 disjoint pure melee/healers: <=49 pairs, <=81 comparisons/pair,
    // <=126 points. No terrain, routes, subset search or extra movement pass.
    return { plans, work };
}
