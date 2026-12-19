import { hasFunctioningPart } from './body.js';
import { preparedMovementOutcomes } from './combat-approach-support.js';

const range = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
const living = creep => creep.exists !== false && creep.hits > 0;
const healthyMobile = creep => living(creep) && creep.my && creep.hits === creep.hitsMax &&
    creep.fatigue === 0 && hasFunctioningPart(creep, 'move');
const healer = creep => healthyMobile(creep) && hasFunctioningPart(creep, 'heal') &&
    !creep.body.some(part => part.type === 'attack' || part.type === 'ranged_attack');
const weaponRange = creep => hasFunctioningPart(creep, 'ranged_attack') ? 3 :
    hasFunctioningPart(creep, 'attack') ? 1 : 0;

export function quietOccupiedFlags(friends, enemies, flags) {
    if (!Array.isArray(flags) || flags.length > 7 || friends.length > 14 || enemies.length > 14) return null;
    const supporters = friends.filter(healer);
    if (!supporters.length) return null;
    const occupants = new Map();
    for (const flag of flags) {
        if (flag.my !== true || flag.exists === false ||
            enemies.some(enemy => living(enemy) && range(enemy, flag) <= 5) ||
            !supporters.some(creep => range(creep, flag) === 1)) continue;
        // The observed redundant approaches were beside a ranged guard.
        const guard = friends.find(creep => healthyMobile(creep) && range(creep, flag) === 0 &&
            hasFunctioningPart(creep, 'ranged_attack'));
        if (guard) occupants.set(flag, guard);
    }
    return occupants.size ? occupants : null;
}

export function holdOccupiedFlagSupport(friends, enemies, plans, occupants, excluded, pairedMoves) {
    // Opaque movement can stay or take any adjacent step. Require both
    // supported weapons to cover the flag throughout that envelope.
    const weapons = friends.flatMap(creep => {
        const record = plans.get(creep.id), attack = weaponRange(creep);
        const outcomes = attack && living(creep) && creep.hits === creep.hitsMax &&
            !excluded.has(creep.id) && record && preparedMovementOutcomes(creep, record);
        return outcomes ? [{attack, outcomes}] : [];
    });
    const claimed = [];
    for (const { plan } of plans.values()) {
        if (plan.target && plan.targetKind === 'position') claimed.push(plan.target);
    }
    for (const { target } of pairedMoves?.values() ?? []) if (target) claimed.push(target);
    for (const creep of friends) {
        const current = plans.get(creep.id), flag = current?.plan.target;
        const guard = occupants.get(flag);
        if (!guard || guard === creep || excluded.has(creep.id) || excluded.has(guard.id) ||
            current.plan.reason !== 'flag-fallback' || current.method !== 'moveTo' ||
            range(creep, flag) !== 1 || !healer(creep) ||
            claimed.some(cell => range(cell, creep) === 0) ||
            enemies.some(enemy => living(enemy) && range(enemy, creep) <= 5)) continue;
        const guardPlan = plans.get(guard.id);
        const guardStays = guardPlan && (guardPlan.method === null && guardPlan.plan.outcome === 'hold' ||
            guardPlan.method === 'moveTo' && guardPlan.plan.reason === 'flag-fallback' && guardPlan.plan.target === flag);
        if (!guardStays || weapons.filter(({attack, outcomes}) =>
            outcomes.every(cell => range(cell, flag) <= attack && range(cell, creep) <= 3)).length < 2) continue;
        plans.set(creep.id, { ...current, method: null, plan: { ...current.plan, target: null, targetKind: null,
            outcome: 'hold', reason: 'occupied-friendly-flag-support-hold' } });
    }
}
