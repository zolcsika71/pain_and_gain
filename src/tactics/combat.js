import { hasFunctioningPart } from './body.js';
import { nearestTarget } from './targets.js';
import { selectHealingDecision } from './healing.js';

export function selectCombatDecision(creep, enemies, healing) {
    const canRangedAttack = hasFunctioningPart(creep, 'ranged_attack');
    const canAttack = hasFunctioningPart(creep, 'attack');
    if (healing?.method === 'rangedHeal') return { actions: [], outcome: 'no-action',
        reason: canRangedAttack || canAttack ? 'healing-compatibility' : 'no-functioning-weapon' };

    const livingEnemies = enemies.filter(enemy => !enemy.my && enemy.hits > 0);
    const actions = [];

    if (canRangedAttack) {
        const target = nearestTarget(creep, livingEnemies, 3);
        if (target) actions.push({ method: 'rangedAttack', target });
    }
    if (!healing && canAttack) {
        const target = nearestTarget(creep, livingEnemies, 1);
        if (target) actions.push({ method: 'attack', target });
    }

    if (actions.length) return { actions, outcome: 'selected', reason: 'target-in-range' };
    if (!canAttack && !canRangedAttack) {
        return { actions, outcome: 'no-action', reason: 'no-functioning-weapon' };
    }
    if (healing && canAttack && !canRangedAttack) {
        return { actions, outcome: 'no-action', reason: 'healing-compatibility' };
    }
    return { actions, outcome: 'no-action', reason: 'no-target-in-range' };
}

export function selectCombatActions(creep, enemies, healing) {
    return selectCombatDecision(creep, enemies, healing).actions;
}

// Guarded trial candidate: accepted intents are nominal scheduling capacity,
// never guaranteed damage. Baseline selection above remains available unchanged.
const range = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
const count = (c, type) => c.body.filter(p => p.type === type && p.hits > 0).length;
const partTypes = new Set(['move', 'attack', 'ranged_attack', 'heal', 'tough', 'work', 'carry']);
const knownUnit = c => typeof c?.id === 'string' && c.id.length > 0 && typeof c.my === 'boolean' &&
    typeof c.getRangeTo === 'function' &&
    ['x', 'y', 'hits', 'hitsMax'].every(k => Number.isSafeInteger(c[k])) &&
    c.hits >= 0 && c.hitsMax > 0 && c.hits <= c.hitsMax && Array.isArray(c.body) && c.body.length <= 50 &&
    c.body.every(p => partTypes.has(p.type) && Number.isFinite(p.hits) && p.hits >= 0 && p.hits <= 100);

export const rangedFocusLimits = Object.freeze({ pairChecks: 196, healingSelections: 14 });

// One current-observation target, never a movement request or a damage forecast.
// All eligible shooters share the same flag modifiers, so functioning ranged
// parts rank their nominal participation without assuming neutral flag effects.
export function planRangedFocus(observation, friends, enemies, damagedFriends) {
    const work = { pairChecks: 0, healingSelections: 0 };
    const none = () => ({ target: null, participants: [], work });
    const same = (a, b) => Array.isArray(a) && a.length === b.length && Array.from(a).every((c, i) => c === b[i]);
    const all = observation?.creeps;
    if (!Number.isSafeInteger(observation?.tick) || observation.tick < 1 ||
        !Array.isArray(all) || all.length > 28 || !Array.isArray(friends) || friends.length > 14 ||
        !Array.isArray(enemies) || enemies.length > 14 ||
        !Array.from(all).every(c => Array.isArray(c?.body) && Array.from(c.body).every(p => p && typeof p === 'object') &&
            knownUnit(c) && c.exists === true && c.x >= 0 && c.x < 100 && c.y >= 0 && c.y < 100) ||
        new Set(all.map(c => c.id)).size !== all.length ||
        !same(friends, all.filter(c => c.my)) || !same(enemies, all.filter(c => !c.my && c.hits > 0)) ||
        !same(damagedFriends, friends.filter(c => c.hits > 0 && c.hits < c.hitsMax))) return none();
    const shooters = [];
    for (const c of friends) {
        const parts = count(c, 'ranged_attack');
        if (c.hits <= 0 || !parts) continue;
        work.healingSelections++;
        if (selectHealingDecision(c, damagedFriends).action?.method !== 'rangedHeal') shooters.push({ c, parts });
    }
    let best = null;
    for (const target of enemies) {
        const participants = []; let parts = 0;
        for (const shooter of shooters) {
            work.pairChecks++;
            if (range(shooter.c, target) <= 3) { participants.push(shooter.c); parts += shooter.parts; }
        }
        if (participants.length < 2) continue;
        const healingParts = count(target, 'heal');
        if (!best || parts > best.parts || parts === best.parts && (healingParts > best.healingParts ||
            healingParts === best.healingParts && (target.hits < best.target.hits ||
                target.hits === best.target.hits && target.id < best.target.id)))
            best = { target, participants, parts, healingParts };
    }
    return best ? { target: best.target, participants: best.participants, work } : none();
}

export function applyRangedFocus(baseline, creep, enemies, focus) {
    const shot = baseline.actions.find(a => a.method === 'rangedAttack');
    // Retain a qualified accepted-intent spillover instead of redirecting it
    // back to the nominally covered target. Neither path proves a kill.
    if (!shot || baseline.reason === 'ranged-spillover' || !focus?.participants?.includes(creep) || !enemies.includes(focus.target) ||
        focus.target.my || focus.target.hits <= 0 || range(creep, focus.target) > 3) return baseline;
    return { ...baseline, reason: 'ranged-focus',
        actions: baseline.actions.map(a => a === shot ? { ...a, target: focus.target } : a) };
}

// Explicit caller-owned melee cohort; never imports a ranged participant or
// grants movement/contact admission. Current range and ordinary compatibility
// must still permit the original melee action.
export function applyMeleeFocus(baseline, creep, enemies, focus) {
    const attack = baseline.actions.find(a => a.method === 'attack');
    if (!attack || !focus?.participants?.includes(creep) || !enemies.includes(focus.target) ||
        focus.target.my || focus.target.exists === false || !(focus.target.hits > 0) ||
        !count(creep, 'attack') || creep.body.some(p => ['heal','ranged_attack'].includes(p.type)) ||
        range(creep, focus.target) > 1) return baseline;
    return {...baseline, reason:'melee-focus',
        actions:baseline.actions.map(a => a === attack ? {...a,target:focus.target} : a)};
}

export function selectSpilloverDecision(creep, enemies, healing, context) {
    const baseline = selectCombatDecision(creep, enemies, healing);
    const ranged = baseline.actions.find(a => a.method === 'rangedAttack');
    if (!ranged || !context) return baseline;
    const fallback = { ...baseline, reason: 'ranged-spillover-fallback' };
    const { tick, sequence, earlierIntents, friends, enemyRosterComplete, damageModifiers,
        rangedRedirected, order, actorIndex, rangedFocus } = context;
    // Do not turn incomplete data or an unsupported flag state into damage credit.
    if (!Number.isSafeInteger(tick) || tick < 0 ||
        !Number.isSafeInteger(sequence) || sequence < 0 ||
        enemyRosterComplete !== true || !Array.isArray(friends) || friends.length > 14 || enemies.length > 14 ||
        !Array.isArray(earlierIntents) || earlierIntents.length === 0 || earlierIntents.length > 64 ||
        !['friendlyAttack', 'friendlyRanged', 'enemyDamageTaken', 'enemyHeal'].every(k => damageModifiers?.[k] === 1) ||
        ![...friends, ...enemies].every(knownUnit) || !friends.includes(creep) || !creep.my || creep.hits <= 0) return fallback;
    const byId = new Map([...friends, ...enemies].map(c => [c.id, c]));
    if (byId.size !== friends.length + enemies.length) return fallback;
    const primary = ranged.target;
    const accepted = acceptedAttacks(earlierIntents, byId, friends, enemies, creep, tick, sequence, primary);
    if (!accepted) return fallback;

    const earlier = accepted.primaryHits;
    const covered = earlier.reduce((n, hit) => n + hit.damage, 0);
    if (covered < primary.hits) return fallback;
    const meleeCovered = earlier.reduce((n, hit) => n + (hit.reach === 1 ? hit.damage : 0), 0);
    const rangedBacked = meleeCovered < primary.hits;
    const damage = count(creep, 'ranged_attack') * 10;
    // Only redirects that need accepted ranged damage spend the tick's
    // extra slot. Melee-covered redirects still compete for useful target HP.
    if (rangedBacked && (rangedRedirected || rangedFocus || healing || hasFunctioningPart(creep, 'attack') ||
        !retainsCoverageAfterStep(primary, earlier, creep))) return fallback;

    const healers = enemies.filter(e => !e.my && e.hits > 0 && count(e, 'heal') > 0);
    const healReach = rangedBacked ? 5 : 3;
    const canHeal = target => healers.some(e => range(e, target) <= healReach);
    if (canHeal(primary)) return fallback;

    // Future actors supply no proof of a kill. Reserve their maximum legal
    // contribution only to avoid moving this shot onto an already full target.
    if (order && (!Array.isArray(order) || order.length !== friends.length || order[actorIndex] !== creep ||
        new Set(order).size !== friends.length)) return fallback;
    const pending = order ? order.slice(actorIndex + 1) : friends.filter(c => c !== creep && !accepted.actors.has(c.id));
    if (!Array.isArray(pending) || pending.length > 13 ||
        !pending.every(c => c !== creep && byId.get(c.id) === c && c.my)) return fallback;
    const weapons = pending.filter(c => c.hits > 0).map(c => ({
        actor: c, melee: count(c, 'attack') * 30, ranged: count(c, 'ranged_attack') * 10,
    }));
    // A finisher must not spend the ranged slot or change reservations
    // ahead of a later weapon. Only finish damage already accepted this tick.
    const canFinish = !rangedFocus && !healing && !hasFunctioningPart(creep, 'attack') &&
        !weapons.some(w => w.melee || w.ranged);
    const distance = range(creep, primary);
    const whole = [], partial = [];
    let bestRemaining = 0;
    for (const target of enemies) {
        if (target.my || target.hits <= 0 || target === primary || range(creep, target) > 3 ||
            (!rangedBacked && range(creep, target) !== distance) ||
            accepted.uncertainTargets.has(target.id) || canHeal(target)) continue;
        let reserved = accepted.alternativeDamage.get(target) ?? 0;
        if (baseline.actions.some(a => a.method === 'attack' && a.target === target)) reserved += count(creep, 'attack') * 30;
        for (const w of weapons) {
            const distance = range(w.actor, target);
            if (distance <= 3) reserved += w.ranged;
            if (distance <= 1) reserved += w.melee;
        }
        const remaining = target.hits - reserved;
        if (remaining >= damage) whole.push(target);
        else if (canFinish && reserved > 0 && remaining > 0 && remaining >= bestRemaining) {
            if (remaining > bestRemaining) partial.length = 0;
            bestRemaining = remaining;
            partial.push(target);
        }
    }
    const alternative = nearestTarget(creep, whole.length ? whole : partial, 3);
    if (!alternative) return fallback;
    return { ...baseline, reason: 'ranged-spillover', spillover: rangedBacked ? 'ranged' : 'melee',
        actions: baseline.actions.map(a => a === ranged ? { ...a, target: alternative } : a) };
}

function acceptedAttacks(intents, byId, friends, enemies, creep, tick, sequence, primary) {
    const primaryHits = [], alternativeDamage = new Map(), actors = new Set(), seen = new Map();
    const melee = new Set(), shots = new Set(), uncertainTargets = new Set();
    let lastSequence = -1;
    let injured;
    for (const event of intents) {
        if (!event || !Number.isSafeInteger(event.tick) || event.tick > tick) return null;
        if (event.tick < tick) continue;
        if (typeof event.actionId !== 'string' || !event.actionId ||
            !Number.isSafeInteger(event.sequence) || event.sequence < 0 || event.sequence >= sequence) return null;
        const old = seen.get(event.actionId);
        if (old) {
            if (old.sequence !== event.sequence || old.actorId !== event.actorId || old.method !== event.method ||
                old.targetId !== event.targetId || old.returnCode !== event.returnCode) return null;
            continue;
        }
        if (event.sequence <= lastSequence) return null;
        seen.set(event.actionId, event);
        lastSequence = event.sequence;
        actors.add(event.actorId);
        const isMelee = event.method === 'attack';
        const isMass = event.method === 'rangedMassAttack';
        if (!isMelee && !isMass && event.method !== 'rangedAttack') return null;
        const slot = isMelee ? melee : shots;
        if (slot.has(event.actorId)) return null;
        slot.add(event.actorId);
        if (event.returnCode !== 0) {
            // An unknown return cannot fund coverage or establish spare HP.
            if (!Number.isSafeInteger(event.returnCode)) {
                if (isMass) return null;
                uncertainTargets.add(event.targetId);
            }
            continue;
        }
        if (isMass) return null; // No direct credit and uncertain collateral capacity.
        const actor = byId.get(event.actorId), target = byId.get(event.targetId);
        if (!actor?.my || actor === creep || actor.hits <= 0 || !target || target.my || target.hits <= 0) return null;
        const reach = isMelee ? 1 : 3;
        const parts = count(actor, isMelee ? 'attack' : 'ranged_attack');
        if (!parts || range(actor, target) > reach) return null;
        const damage = parts * (isMelee ? 30 : 10);
        // Reserve the actual accepted target, even when focus changed it.
        // Only proof for this shooter's primary requires ordinary melee selection.
        if (target !== primary) {
            alternativeDamage.set(target, (alternativeDamage.get(target) ?? 0) + damage);
            continue;
        }
        if (isMelee) {
            injured ??= friends.filter(c => c.hits > 0 && c.hits < c.hitsMax);
            if (selectHealingDecision(actor, injured).action ||
                selectCombatDecision(actor, enemies, null).actions.find(a => a.method === 'attack')?.target !== target) continue;
        }
        primaryHits.push({ actor, reach, damage });
    }
    return { primaryHits, alternativeDamage, actors, uncertainTargets };
}

function retainsCoverageAfterStep(target, earlier, shooter) {
    // Hold shooters fixed and require coverage at every one-step endpoint
    // inside the original shot's footprint. Future shots supply no proof.
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const cell = { x: target.x + dx, y: target.y + dy };
        if (cell.x < 0 || cell.x >= 100 || cell.y < 0 || cell.y >= 100 || range(shooter, cell) > 3) continue;
        const covered = earlier.reduce((n, hit) => n + (range(hit.actor, cell) <= hit.reach ? hit.damage : 0), 0);
        if (covered < target.hits) return false;
    }
    return true;
}

const flagContract = {
    eff_damage_taken_modifier: { count: 1, score: 5 },
    eff_heal_modifier: { count: 2, score: 4 },
    eff_attack_modifier: { count: 2, score: 3 },
    eff_ranged_attack_modifier: { count: 2, score: 3 },
};

// The loop supplies the getObjectsByPrototype observation, not a selected slice.
// Flag.my === undefined is documented neutral ownership, not assumed enemy data.
export function createSpilloverContext(observation, friends, enemies) {
    const unavailable = { tick: observation?.tick, friends, enemyRosterComplete: false };
    const creeps = observation?.creeps, flags = observation?.flags;
    if (!Array.isArray(creeps) || creeps.length > 28 || !Array.isArray(flags) || flags.length !== 7 ||
        !creeps.every(c => c?.exists === true && Array.isArray(c.body) && c.body.length <= 50 &&
            c.body.filter(p => p && typeof p === 'object').length === c.body.length &&
            knownUnit(c))) return unavailable;
    const same = (a, b) => Array.isArray(a) && a.length === b.length && a.every((c, i) => c === b[i]);
    if (!same(friends, creeps.filter(c => c.my)) ||
        !same(enemies, creeps.filter(c => !c.my && c.hits > 0))) return unavailable;
    const seen = new Set(), counts = {};
    for (const flag of flags) {
        if (flag?.exists !== true || typeof flag.id !== 'string' || !flag.id || seen.has(flag.id) ||
            !Number.isInteger(flag.x) || !Number.isInteger(flag.y) ||
            flag.x < 0 || flag.x > 99 || flag.y < 0 || flag.y > 99 ||
            ![true, false, undefined].includes(flag.my) ||
            !Object.prototype.hasOwnProperty.call(flagContract, flag.effectType) ||
            flag.scorePerTick !== flagContract[flag.effectType].score) return unavailable;
        seen.add(flag.id);
        counts[flag.effectType] = (counts[flag.effectType] ?? 0) + 1;
    }
    if (Object.entries(flagContract).some(([type, contract]) => counts[type] !== contract.count)) return unavailable;
    const ownedCount = (my, type) => flags.filter(f => f.my === my && f.effectType === type).length;
    return { tick: observation.tick, friends, enemyRosterComplete: true, damageModifiers: {
        friendlyAttack: 1 - 0.2 * ownedCount(true, 'eff_attack_modifier'),
        friendlyRanged: 1 - 0.2 * ownedCount(true, 'eff_ranged_attack_modifier'),
        enemyDamageTaken: 1 + 0.1 * ownedCount(false, 'eff_damage_taken_modifier'),
        enemyHeal: 1 - 0.25 * ownedCount(false, 'eff_heal_modifier'),
    } };
}
