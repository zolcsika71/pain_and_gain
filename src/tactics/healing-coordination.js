import { selectHealingDecision } from './healing.js';
import { closingHealModifier } from './healer-closing.js';

// One invocation, one observed tick. These are scheduled capacities, never HP.
export const healingCoordinationLimits = Object.freeze({
    healers: 3, targets: 14, eligibilityProbes: 42, exposureChecks: 196,
    solves: 3, assignments: 87, searches: 0,
});
const directPower = 12, rangedPower = 4;
const count = (c, type) => c.body.filter(p => p.type === type && p.hits > 0).length;
const capacity = (actor, method) => count(actor, 'heal') * (method === 'heal' ? directPower : rangedPower);
const range = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
const dense = (a, max) => Array.isArray(a) && a.length <= max && Array.from(a).every(x => x != null);
const types = new Set(['move', 'tough', 'heal', 'attack', 'ranged_attack', 'work', 'carry']);
const known = (c, my) => c && typeof c.id === 'string' && c.id.length > 0 && c.id.length <= 128 &&
    c.my === my && c.exists === true && Number.isInteger(c.x) && Number.isInteger(c.y) &&
    c.x >= 0 && c.x < 100 && c.y >= 0 && c.y < 100 &&
    Number.isFinite(c.hitsMax) && c.hitsMax > 0 && Number.isFinite(c.hits) && c.hits >= 0 && c.hits <= c.hitsMax &&
    Number.isFinite(c.fatigue) && c.fatigue >= 0 && dense(c.body, 50) &&
    c.body.every(p => types.has(p.type) && Number.isFinite(p.hits) && p.hits >= 0 && p.hits <= 100) &&
    typeof c.getRangeTo === 'function' && (c.effects == null || Array.isArray(c.effects) && c.effects.length === 0);
const pure = c => c.hits > 0 && count(c, 'heal') > 0 && !c.body.some(p => ['attack', 'ranged_attack'].includes(p.type));
const none = actorId => ({ actorId, targetId: null, method: null, planned: 0 });
const same = (a, b) => a.targetId === b.targetId && a.method === b.method;
const byId = (a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
const permutation = (a, b) => dense(a, b.length) && a.length === b.length &&
    new Set(a).size === a.length && a.every(c => b.includes(c));

function incomingWeaponBound(flags, enemies) {
    const enemyModifier = (type, loss) => 1 - loss * flags.filter(f => f.my === false && f.effectType === type).length;
    const attack = enemyModifier('eff_attack_modifier', .2), rangedAttack = enemyModifier('eff_ranged_attack_modifier', .2);
    const vulnerability = 1 + .1 * flags.filter(f => f.my === true && f.effectType === 'eff_damage_taken_modifier').length;
    const threats = enemies.filter(e => e.hits > 0).map(e => ({ enemy: e, step: count(e, 'move') ? 1 : 0,
        melee: count(e, 'attack') * 30 * attack * vulnerability,
        ranged: count(e, 'ranged_attack') * 10 * rangedAttack * vulnerability }));
    return target => {
        let incoming = 0;
        for (const { enemy, step, melee, ranged } of threats) {
            const distance = range(target, enemy);
            if (distance <= 1 + step) incoming += melee;
            if (distance <= 3 + step) incoming += ranged;
        }
        return incoming;
    };
}

export function createHealingCoordination(observation, friends, enemies, injured) {
    if (!observation || !Number.isInteger(observation.tick) || observation.tick < 1 || observation.tick > 2000 ||
        !dense(friends, 14) || !dense(enemies, 14) || !dense(observation.creeps, 28) || !dense(observation.flags, 7) ||
        !friends.every(c => known(c, true)) || !enemies.every(c => known(c, false)) ||
        !permutation(observation.myCreeps, friends) || !permutation(observation.enemies, enemies) ||
        !permutation(observation.creeps, [...friends, ...enemies]) ||
        new Set(observation.creeps.map(c => c.id)).size !== observation.creeps.length ||
        new Set(observation.creeps.filter(c => c.hits > 0).map(c => `${c.x},${c.y}`)).size !== observation.creeps.filter(c => c.hits > 0).length ||
        !permutation(injured, friends.filter(c => c.hits > 0 && c.hits < c.hitsMax)) ||
        friends.some(c => count(c, 'heal') && (typeof c.heal !== 'function' || typeof c.rangedHeal !== 'function'))) return null;
    const modifier = closingHealModifier(observation.flags);
    const healers = friends.filter(pure).sort(byId);
    if (modifier === null || healers.length > 3 || !healers.length) return null;
    const work = { baselineSelections: 0, eligibilityProbes: 0, exposureChecks: 0, solves: 0, assignments: 0, searches: 0 };
    const targets = [...friends].sort(byId), actors = new Map(friends.map(c => [c.id, c]));
    const describe = (actor, action) => {
        if (!action) return none(actor.id);
        const t = action.target, distance = range(actor, t);
        if (!friends.includes(t) || actor.getRangeTo(t) !== distance || t.hits <= 0 || t.hits >= t.hitsMax ||
            !(action.method === 'heal' && distance <= 1 || action.method === 'rangedHeal' && distance > 1 && distance <= 3))
            throw Error('Unsupported healing observation');
        // Same documented nominal powers as the ordinary selector, with observed flags.
        return { actorId: actor.id, targetId: t.id, method: action.method,
            planned: capacity(actor, action.method) * modifier };
    };
    let ordinary, baseline, options;
    try {
        ordinary = friends.map(c => { work.baselineSelections++; return selectHealingDecision(c, injured); });
        baseline = friends.map((c, i) => describe(c, ordinary[i].action));
        options = new Map(healers.map(h => [h.id, [none(h.id), ...targets.filter(c => c.hits > 0 && c.hits < c.hitsMax).flatMap(t => {
            work.eligibilityProbes++;
            // Arena fields can be prototype getters. Copy the selector's explicit
            // ranking inputs, never spread an engine object or alter observed HP.
            const view = t === h ? h : { id: h.id, my: h.my, hits: h.hits, hitsMax: h.hits,
                body: h.body, getRangeTo: target => h.getRangeTo(target) };
            const action = selectHealingDecision(view, t === h ? [] : [t]).action;
            if (!action) return [];
            if (action.target !== t) throw Error('Unexpected healing probe');
            return [describe(h, action)];
        })]]));
    } catch { return null; }
    const baseByActor = new Map(baseline.map(a => [a.actorId, a]));
    const evaluate = actions => {
        const totals = new Map(targets.map(t => [t.id, 0]));
        for (const a of actions) if (a.targetId !== null) totals.set(a.targetId, totals.get(a.targetId) + a.planned);
        const rows = targets.map(t => ({ targetId: t.id, planned: totals.get(t.id),
            useful: Math.min(t.hitsMax - t.hits, totals.get(t.id)) }));
        return { actions, rows, total: rows.reduce((n, r) => n + r.useful, 0) };
    };
    const base = evaluate(baseline);
    const incoming = incomingWeaponBound(observation.flags, enemies);
    const floors = base.rows.map(r => {
        const t = actors.get(r.targetId);
        work.exposureChecks += enemies.length;
        return { useful: r.useful, planned: Math.min(r.planned, Math.max(t.hitsMax - t.hits, incoming(t))) };
    });
    const protectedActions = baseline.filter(a => a.targetId !== null && count(actors.get(a.targetId), 'heal'));
    const completed = new Map(), selected = new Map(), recorded = new Set();
    let dirty = true, plan = null, fallbacks = 0, next = 0;
    function solve() {
        work.solves++;
        const unchanged = baseline.map(a => completed.get(a.actorId) ?? a);
        const feasible = p => protectedActions.every(a => completed.has(a.actorId) || same(a, p.actions.find(b => b.actorId === a.actorId))) &&
            p.rows.every((r, i) => r.useful >= floors[i].useful && r.planned >= floors[i].planned);
        const changes = p => p.actions.filter(a => !same(a, baseByActor.get(a.actorId))).length;
        const key = p => JSON.stringify([...p.actions].sort((a, b) => a.actorId < b.actorId ? -1 : 1)
            .map(a => [a.actorId, a.targetId, a.method]));
        const fallback = evaluate(unchanged);
        work.assignments++;
        let best = feasible(fallback) ? fallback : null, bestChanges = best ? changes(best) : Infinity, bestKey = '';
        for (const h of healers) if (!completed.has(h.id)) for (const option of options.get(h.id)) {
            if (same(option, baseByActor.get(h.id))) continue;
            const p = evaluate(unchanged.map(a => a.actorId === h.id ? option : a));
            work.assignments++;
            if (!feasible(p)) continue;
            const changed = changes(p), canonical = key(p);
            if (!best || p.total > best.total || p.total === best.total &&
                (changed < bestChanges || changed === bestChanges && canonical < bestKey)) {
                best = p; bestChanges = changed; bestKey = canonical;
            }
        }
        // Initial equal-value plans preserve the exact independent decisions.
        if (!completed.size && best?.total === base.total) best = base;
        plan = best; dirty = false;
        if (!best) fallbacks++;
    }
    return {
        get work() { return { ...work, fallbacks }; },
        select(actor) {
            if (actor !== friends[next] || completed.has(actor.id)) throw Error('Unexpected healing execution order');
            const i = next++;
            if (options.has(actor.id) && dirty) solve();
            const chosen = options.has(actor.id) && plan ? plan.actions[i] : baseline[i];
            selected.set(actor.id, chosen);
            completed.set(actor.id, none(actor.id));
            if (same(chosen, baseline[i])) return ordinary[i];
            return { outcome: chosen.method ? 'selected' : 'no-action', reason: 'healing-redistribution',
                action: chosen.method ? { method: chosen.method, target: actors.get(chosen.targetId) } : null };
        },
        record(actorId, method, targetId, returnCode) {
            const chosen = selected.get(actorId);
            if (!chosen || !method || chosen.method !== method || chosen.targetId !== targetId || recorded.has(actorId))
                throw Error('Unexpected healing result');
            recorded.add(actorId);
            if (typeof returnCode === 'number' && returnCode === 0) completed.set(actorId, chosen);
            else dirty = true;
        },
    };
}

// Ordinary tactics can defer one pure healer until its partners' returns are
// known. Use only stationary participants so their current healing band and
// the donor recipient's incoming bound do not depend on resolving our moves.
export function prepareOrdinaryHealingAllocation(observation, friends, enemies, injured, movers) {
    if (!(movers instanceof Set) || injured.length < 2) return null;
    const healers = friends.filter(pure);
    if (healers.length < 2 || healers.length > healingCoordinationLimits.healers) return null;
    if (!injured.every(c => friends.includes(c) && c.hits > 0 && c.hits < c.hitsMax)) return null;
    const modifier = closingHealModifier(observation.flags);
    if (modifier === null || [...friends, ...enemies].some(c => c.effects != null &&
        (!Array.isArray(c.effects) || c.effects.length))) return null;
    const ordinary = new Map(friends.map(c => [c, selectHealingDecision(c, injured)]));
    // The existing covered-self rule depends on original action order and credit.
    if (healers.some(h => ordinary.get(h).action?.target === h)) return { ordinary };

    const stationaryNonHealer = c => !movers.has(c.id) && !c.body.some(p => p.type === 'heal');
    const targets = new Set(), supported = new Map();
    for (const [actor, { action }] of ordinary) {
        if (!action) continue;
        const target = action.target;
        targets.add(target);
        if (movers.has(actor.id) || !stationaryNonHealer(target)) continue;
        supported.set(target, (supported.get(target) ?? 0) + capacity(actor, action.method) * modifier);
    }
    const alternatives = injured.filter(c => !targets.has(c) && stationaryNonHealer(c));
    if (!alternatives.length) return { ordinary };

    let proposal = null, damageAt = null;
    const demand = new Map();
    for (const actor of healers.sort(byId)) {
        const action = ordinary.get(actor).action;
        if (!action || movers.has(actor.id)) continue;
        const target = action.target;
        const deficit = target.hitsMax - target.hits;
        const remaining = (supported.get(target) ?? 0) - capacity(actor, action.method) * modifier;
        if (remaining < deficit) continue;
        if (!demand.has(target)) {
            damageAt ??= incomingWeaponBound(observation.flags, enemies);
            demand.set(target, Math.ceil(damageAt(target)));
        }
        const incoming = demand.get(target), floor = deficit + incoming;
        if (target.hits <= incoming || remaining < floor) continue;
        for (const recipient of alternatives) {
            const distance = range(actor, recipient);
            if (distance > 3 || distance !== actor.getRangeTo(recipient)) continue;
            const method = distance <= 1 ? 'heal' : 'rangedHeal';
            const gain = Math.min(recipient.hitsMax - recipient.hits, capacity(actor, method) * modifier);
            if (gain <= 0) continue;
            if (!proposal || gain > proposal.gain || gain === proposal.gain && (distance < proposal.distance ||
                distance === proposal.distance && recipient.id < proposal.alternative.target.id)) {
                proposal = { actor, target, floor, gain, distance, alternative: { method, target: recipient } };
            }
        }
    }
    if (!proposal) return { ordinary };
    let accepted = 0;
    return {
        ordinary, deferred: proposal.actor,
        select(actor, plan) {
            return actor === proposal.actor && accepted >= proposal.floor
                ? { action: proposal.alternative, outcome: 'selected', reason: 'healing-redistribution' } : plan;
        },
        record(actor, action, result) {
            if (result === 0 && action.target === proposal.target && !movers.has(actor.id)) {
                accepted += capacity(actor, action.method) * modifier;
            }
        },
    };
}

// One tick of accepted nominal capacity, separate from observed HP.
export function createCoveredSelfHeal() {
    const scheduled = new Map();
    let redirected = false;
    const remaining = target => Math.max(0, target.hitsMax - target.hits - (scheduled.get(target)?.total ?? 0));

    return {
        select(actor, injured, ordinary) {
            if (redirected || ordinary.action?.method !== 'heal' || ordinary.action.target !== actor ||
                actor.hits * 10 < actor.hitsMax * 9 || actor.body.some(p => p.type === 'attack' || p.type === 'ranged_attack') ||
                !scheduled.get(actor)?.direct || remaining(actor) > directPower) return ordinary;
            const power = capacity(actor, 'heal');
            let target = null;
            let best = Math.min(remaining(actor), power);
            for (const ally of injured) {
                if (ally === actor || ally.my !== true || ally.hits <= 0 || actor.getRangeTo(ally) !== 1 ||
                    !ally.body.some(p => (p.type === 'attack' || p.type === 'ranged_attack') && p.hits > 0)) continue;
                const useful = Math.min(remaining(ally), power);
                if (useful > best || (target && useful === best && ally.id < target.id)) {
                    target = ally;
                    best = useful;
                }
            }
            if (!target) return ordinary;
            redirected = true;
            return { action: { method: 'heal', target }, outcome: 'selected', reason: 'injured-ally-in-range' };
        },
        record(actor, action, returnCode) {
            if (returnCode !== 0) return;
            const entry = scheduled.get(action.target) ?? { total: 0, direct: 0 };
            const power = capacity(actor, action.method);
            entry.total += power;
            if (action.method === 'heal') entry.direct += power;
            scheduled.set(action.target, entry);
        },
    };
}
