import { nominalHealingAmount, selectHealingDecision } from './healing.js';
import { hasFunctioningPart } from './body.js';
import { nearestTarget } from './targets.js';

const engagementRange = 5;
const healerSupportRange = 5;
const rangedHealRange = 3;
// Give local support at most the nominal range-five to range-three gap.
// This bounds deliberate pauses, not pathfinding or engine movement success.
const maxSupportWaitTicks = healerSupportRange - rangedHealRange;
export { maxSupportWaitTicks };
// Recorded support separation was seven: four nominal steps back into heal
// range, with one spare observation. Never extend this for a blocked route.
const maxRejoinTicks = 5;
const scoutHoldRange = 2;

function canHoldScout(creep, firstFlag, enemies) {
    return firstFlag?.my === true && creep.my === true && creep.hits > 0 &&
        creep.hits === creep.hitsMax && creep.fatigue === 0 &&
        creep.body.length > 0 && creep.body.every(part => part.type === 'move') &&
        hasFunctioningPart(creep, 'move') && creep.getRangeTo(firstFlag) <= scoutHoldRange &&
        !enemies.some(enemy => !enemy.my && enemy.hits > 0 &&
            (creep.getRangeTo(enemy) <= engagementRange ||
                Math.max(Math.abs(firstFlag.x - enemy.x), Math.abs(firstFlag.y - enemy.y)) <= engagementRange));
}

function fallbackPlan(flag) {
    return flag ? { target: flag, engagement: null, outcome: 'selected',
        reason: 'flag-fallback', targetKind: 'score-flag' }
        : { target: null, engagement: null, outcome: 'no-action',
            reason: 'no-movement-objective', targetKind: null };
}

function shouldWaitForHealer(creep, friends) {
    // Only pure melee advances wait. Never take over mixed-role movement or
    // invent support when no nearby healthy, mobile pure healer can catch up.
    if (!creep.my || creep.hits <= 0 || creep.fatigue !== 0 ||
        !hasFunctioningPart(creep, 'move') ||
        creep.body.some(part => part.type === 'heal' || part.type === 'ranged_attack')) return false;
    let canCatchUp = false;
    for (const friend of friends) {
        if (!friend.my || friend.hits <= 0 || !hasFunctioningPart(friend, 'heal')) continue;
        const distance = creep.getRangeTo(friend);
        // Healing remains possible while fatigued, injured or unable to move.
        if (distance <= rangedHealRange) return false;
        if (distance <= healerSupportRange && friend.hits === friend.hitsMax &&
            friend.fatigue === 0 && hasFunctioningPart(friend, 'move') &&
            !friend.body.some(part => part.type === 'attack' || part.type === 'ranged_attack')) {
            canCatchUp = true;
        }
    }
    return canCatchUp;
}

function isPureMelee(creep) {
    return creep.my && creep.hits > 0 && hasFunctioningPart(creep, 'attack') &&
        hasFunctioningPart(creep, 'move') &&
        !creep.body.some(part => part.type === 'heal' || part.type === 'ranged_attack');
}

function shouldWaitForCloseCombatSupport(creep, target, enemies, friends) {
    // One contact step, not a damage prediction or a general retreat policy:
    // do not immediately solo a melee line under ranged fire with only distant
    // healing when local support can still close the gap. Share the two waits.
    if (!isPureMelee(creep) || creep.fatigue !== 0 || creep.getRangeTo(target) !== 2 ||
        !hasFunctioningPart(target, 'attack') ||
        !enemies.some(enemy => enemy.id !== target.id && hasFunctioningPart(enemy, 'ranged_attack') &&
            creep.getRangeTo(enemy) <= 3)) return false;
    let canClose = false;
    for (const friend of friends) {
        if (!friend.my || friend.hits <= 0 || friend.id === creep.id) continue;
        if (hasFunctioningPart(friend, 'heal')) {
            const distance = creep.getRangeTo(friend);
            if (distance <= 1) return false;
            if (distance <= rangedHealRange && friend.hits === friend.hitsMax &&
                friend.fatigue === 0 && hasFunctioningPart(friend, 'move') &&
                !friend.body.some(part => part.type === 'attack' || part.type === 'ranged_attack')) canClose = true;
        } else if ((hasFunctioningPart(friend, 'attack') && friend.getRangeTo(target) <= 1) ||
            (hasFunctioningPart(friend, 'ranged_attack') && friend.getRangeTo(target) <= 3)) {
            // Potential weapon access, not a promise of its selected command.
            return false;
        }
    }
    return canClose;
}

function rejoinPlan(creep, enemies, friends, flag, engagement) {
    const state = engagement.rejoin;
    const healer = friends.find(friend => friend.id === state.healerId && friend.my &&
        friend.hits > 0 && hasFunctioningPart(friend, 'heal'));
    const reason = !healer ? 'rejoin-support-lost' : creep.getRangeTo(healer) <= rangedHealRange
        ? 'rejoin-arrived' : state.ticks >= maxRejoinTicks ? 'rejoin-timeout' : null;
    const next = { ...engagement, rejoin: { ...state,
        ...(reason ? { done: true } : { ticks: state.ticks + 1 }) } };
    const adjacent = nearestTarget(creep, enemies, 1);
    if (adjacent) return { target: null, engagement: next, outcome: 'hold',
        reason: 'combat-in-range', targetKind: null };
    if (reason) return { ...fallbackPlan(flag), reason, engagement: next };
    return { target: healer, engagement: next, outcome: 'selected',
        reason: 'melee-rejoin-support', targetKind: 'creep' };
}

export function localRetreatStep(creep, enemies, spacing, accepts, inspect = null) {
    if (!spacing || typeof spacing.terrainAt !== 'function' || !Array.isArray(spacing.creeps) ||
        spacing.creeps.length > 28 || enemies.length > 14 ||
        !creep.my || creep.hits <= 0 || creep.fatigue !== 0 || !hasFunctioningPart(creep, 'move') ||
        [creep, ...enemies].some(c => c.body.length > 50)) return null;
    const melee = enemies.filter(e => hasFunctioningPart(e, 'attack'));
    const ranged = enemies.filter(e => hasFunctioningPart(e, 'ranged_attack'));
    const distance = (p, e) => Math.max(Math.abs(p.x - e.x), Math.abs(p.y - e.y));
    // Eight local observations, no path searches or extrapolated enemy orders.
    for (let y = creep.y - 1; y <= creep.y + 1; y++) for (let x = creep.x - 1; x <= creep.x + 1; x++) {
        if (x === creep.x && y === creep.y) continue;
        if (x < 0 || y < 0 || x >= 100 || y >= 100) {
            inspect?.({ x, y }, 1);
            continue;
        }
        const p = { x, y };
        // Plain only (Arena TERRAIN_PLAIN=0): avoid adding swamp fatigue.
        // Optional first-gate trace: 1 bounds, 2 terrain, 3 reservation,
        // 4 occupancy, 5 melee, 6 new ranged exposure, 9 caller predicate.
        // Reaching that predicate is not an accepted command.
        const gate = spacing.terrainAt(p) !== 0 ? 2 : spacing.reserved?.has(`${x},${y}`) ? 3 :
            spacing.creeps.some(c => c.id !== creep.id && c.exists !== false && c.hits > 0 && c.x === x && c.y === y) ? 4 :
            melee.some(e => distance(p, e) <= 1) ? 5 :
            ranged.some(e => distance(p, e) <= 3 && creep.getRangeTo(e) > 3) ? 6 : 9;
        inspect?.(p, gate);
        if (gate !== 9 || !accepts(p)) continue;
        return p;
    }
    return null;
}

function rangedRetreat(creep, target, enemies, spacing, friends) {
    if (enemies.length > 14 || [creep, ...enemies].some(c => c.body.length > 50) ||
        creep.body.some(p => p.type === 'attack' || p.type === 'heal') ||
        !enemies.some(e => hasFunctioningPart(e, 'attack') && creep.getRangeTo(e) <= 1)) return null;
    const distance = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
    const support = friends.length <= 14 ? friends.filter(friend => friend !== creep && friend.my &&
        friend.exists !== false && friend.hits > 0 && distance(creep, friend) <= rangedHealRange &&
        Array.isArray(friend.body) && friend.body.length <= 50 && friend.body.every(part => part && typeof part === 'object') &&
        hasFunctioningPart(friend, 'heal')) : [];
    const ranged = enemies.filter(enemy => hasFunctioningPart(enemy, 'ranged_attack'));
    let escape = null, preferred = null;
    localRetreatStep(creep, enemies, spacing, p => {
        if (distance(p, target) > 3) return false;
        // Preserve the original first legal escape as an emergency fallback.
        // Look for retained healing only within this SAME eight-cell scan.
        escape ??= p;
        if (!support.every(friend => distance(p, friend) <= (distance(creep, friend) <= 1 ? 1 : rangedHealRange))) return false;
        const prior = preferred ?? escape;
        // Never trade one escaped shooter for another. Replace a supported
        // escape only when its ranged-exposure set strictly shrinks; ties keep
        // the original stable order. No predicted damage or enemy movement.
        if (ranged.some(enemy => distance(p, enemy) <= 3 && distance(prior, enemy) > 3)) return false;
        if (!preferred || ranged.some(enemy => distance(prior, enemy) <= 3 && distance(p, enemy) > 3)) preferred = p;
        // With no remaining ranged exposure, later cells cannot improve it.
        return preferred === p && ranged.every(enemy => distance(p, enemy) > 3);
    });
    return preferred ?? escape;
}

function healerRetreat(creep, enemies, friends, spacing, accepts = null) {
    // Exclude hybrids even when their nominal weapon parts are now destroyed.
    if (friends.length > 14 || enemies.length > 14 ||
        [creep, ...friends, ...enemies].some(c => c.body.length > 50) ||
        creep.body.some(p => p.type === 'attack' || p.type === 'ranged_attack')) return null;
    const distance = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
    const meleePressure = enemies.some(e => hasFunctioningPart(e, 'attack') && distance(creep, e) <= 1);
    const ranged = enemies.filter(e => hasFunctioningPart(e, 'ranged_attack'));
    const currentRanged = ranged.filter(e => distance(creep, e) <= 3).length;
    if (!meleePressure && !currentRanged) return null;
    const allies = friends.filter(c => c.id !== creep.id && c.my && c.hits > 0 && c.exists !== false);
    const injured = allies.filter(c => c.hits < c.hitsMax && distance(creep, c) <= rangedHealRange);
    const supportedWeapons = allies.filter(c => distance(creep, c) <= rangedHealRange &&
        (hasFunctioningPart(c, 'attack') || hasFunctioningPart(c, 'ranged_attack')));
    return localRetreatStep(creep, enemies, spacing, p =>
        // Shared checks remove all melee reach and forbid every new ranged
        // envelope. Strict improvement does not sum nominal damage or predict orders.
        (meleePressure || ranged.filter(e => distance(p, e) <= 3).length < currentRanged) &&
        // Keep every currently available injured ally's healing band, not just
        // a new nominal target. Self-healing moves with the actor unchanged.
        injured.every(c => distance(p, c) <= (distance(creep, c) <= 1 ? 1 : rangedHealRange)) &&
        supportedWeapons.every(c => distance(p, c) <= rangedHealRange) &&
        allies.some(c => distance(p, c) <= rangedHealRange &&
            (c.hits < c.hitsMax || hasFunctioningPart(c, 'attack') || hasFunctioningPart(c, 'ranged_attack'))) &&
        (!accepts || accepts(p)));
}

const retreatSupportRange = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
const canSupportWithMovement = creep => creep.my && creep.exists !== false && creep.hits > 0 && creep.fatigue === 0 &&
    hasFunctioningPart(creep, 'heal') && hasFunctioningPart(creep, 'move') &&
    !creep.body.some(part => part.type === 'attack' || part.type === 'ranged_attack');
const injuredRanged = creep => creep.my && creep.exists !== false && creep.hits > 0 &&
    creep.hits < creep.hitsMax && hasFunctioningPart(creep, 'ranged_attack');
const restoresContact = (healer, step, allies) => allies.some(ally =>
    retreatSupportRange(healer, ally) > rangedHealRange && retreatSupportRange(step, ally) <= rangedHealRange);
const cellKey = ({ x, y }) => `${x},${y}`;

const recoveryMissLimit = 2;
const sameCell = (a, b) => a.x === b.x && a.y === b.y;

// Supplement an ordinary plan only after an accepted adjacent escape. Verify
// arrival, observe one in-range hold, then consume the opportunity unconditionally.
export function adaptRangedApproach(creep, plan, escape, friends, enemies, spacing) {
    const tick = spacing.adaptiveTick;
    const range = retreatSupportRange;
    if (tick !== escape.tick + 1 || !sameCell(creep, escape.to) || creep.fatigue !== 0 ||
        !injuredRanged(creep) || !hasFunctioningPart(creep, 'move') ||
        creep.body.some(p => p.type === 'attack' || p.type === 'heal') ||
        !Array.isArray(spacing.creeps) || spacing.creeps.length > 28 ||
        ![...friends, ...enemies].every(c => spacing.creeps.includes(c) && c.exists !== false &&
            Number.isFinite(c.fatigue) && c.fatigue >= 0) ||
        typeof spacing.terrainAt !== 'function') return plan;
    const mobile = e => e.fatigue === 0 && hasFunctioningPart(e, 'move');
    const closingMelee = e => e.hits > 0 && mobile(e) && hasFunctioningPart(e, 'attack');
    if (!escape.contacts && plan.reason === 'combat-in-range') {
        const contacts = enemies.filter(e => closingMelee(e) && range(creep, e) === 5)
            .map(({ id, x, y }) => ({ id, x, y }));
        return contacts.length ? { ...plan, engagement: { ...plan.engagement,
            escape: { ...escape, tick, contacts } } } : plan;
    }
    const target = plan.target;
    if (plan.reason !== 'combat-approach' || !closingMelee(target) || range(creep, target) !== 4 ||
        range(escape.from, target) !== 3 || spacing.flags?.some(f => sameCell(f, creep) || sameCell(f, escape.from)))
        return plan;
    const last = escape.contacts?.find(p => p.id === target.id);
    if (!last || range(last, target) !== 1) return plan;
    // A continuation is plausible, never guaranteed. Do not pause a pursuit
    // for a stationary, receding, blocked or exhausted target.
    const next = { x: 2 * target.x - last.x, y: 2 * target.y - last.y };
    if (next.x < 0 || next.y < 0 || next.x >= 100 || next.y >= 100 ||
        range(creep, next) !== 3 || spacing.terrainAt(next) !== 0 || spacing.reserved.has(cellKey(next)) ||
        spacing.creeps.some(c => c.hits > 0 && sameCell(c, next))) return plan;
    // At range two even a moving healer stays within three after a single step.
    if (!friends.some(h => h.my && h.hits > 0 && range(creep, h) <= 2 && hasFunctioningPart(h, 'heal'))) return plan;
    const shooters = enemies.filter(e => e.hits > 0 && hasFunctioningPart(e, 'ranged_attack'));
    const reaches = (e, p) => range(e, p) <= (mobile(e) ? 4 : 3);
    const current = shooters.filter(e => reaches(e, creep));
    const additional = shooters.filter(e => !reaches(e, creep));
    // Conservative one-step envelope, including vulnerability. Credit no heal.
    const incoming = current.reduce((sum, e) => sum + 11 * e.body.filter(p =>
        p.type === 'ranged_attack' && p.hits > 0).length, 0);
    if (incoming >= creep.hits || !additional.length || !current.some(e => range(e, escape.from) <= 3)) return plan;

    // moveTo is opaque. Require the old cell to be open, a spare safe exit,
    // and extra shooter pressure on EVERY open plain step into firing range.
    let reversal = false, exit = false, saferAdvance = false;
    localRetreatStep(creep, enemies, spacing, () => false, (p, gate) => {
        if (gate !== 9 && gate !== 6) return; // Open plain, including newly exposed cells.
        const extra = additional.some(e => reaches(e, p));
        if (range(p, target) <= 3) {
            if (sameCell(p, escape.from)) reversal = true;
            if (!extra || current.some(e => !reaches(e, p))) saferAdvance = true;
        } else if (gate === 9 && !extra) exit = true;
    });
    if (!reversal || !exit || saferAdvance) return plan;
    return { ...plan, target: null, targetKind: null, outcome: 'hold', reason: 'await-closing-melee' };
}

export function observeHealerRecovery(friends, { tick, history }) {
    if (!history.size) return null;
    const observed = new Map();
    if (Number.isSafeInteger(tick)) {
        const byId = new Map(friends.map(creep => [creep.id, creep]));
        for (const [id, attempt] of history) {
            const healer = byId.get(id);
            const ally = byId.get(attempt.ally.id);
            if (tick !== attempt.tick + 1 || !healer || !canSupportWithMovement(healer) ||
                !sameCell(healer, attempt.origin) || !ally?.my || ally.exists === false ||
                ally.hits <= 0 || ally.hits >= ally.hitsMax || !sameCell(ally, attempt.ally)) continue;
            if (attempt.cell !== null) {
                attempt.misses = Math.min(recoveryMissLimit, attempt.misses + 1);
                if (attempt.misses === recoveryMissLimit) attempt.stalledCells.add(attempt.cell);
            }
            observed.set(id, attempt);
        }
    }
    // Only qualifying commands from this invocation can seed the next one.
    history.clear();
    return observed;
}

export function rememberHealerRecovery({ tick, history }, id, origin, step, ally, previous, accepted) {
    if (!Number.isSafeInteger(tick)) return;
    const sameObjective = previous?.ally.id === ally.id && sameCell(previous.ally, ally);
    if (!accepted && !(sameObjective && previous.stalledCells.size)) return;
    const cell = accepted ? cellKey(step) : null;
    history.set(id, { tick, origin, cell, ally: { id: ally.id, x: ally.x, y: ally.y },
        misses: accepted && sameObjective && previous.cell === cell ? previous.misses : 0,
        stalledCells: sameObjective ? previous.stalledCells : new Set() });
}

const flagMissLimit = 3;
const canRecoverFlag = creep => creep.hits === creep.hitsMax &&
    canSupportWithMovement(creep) && typeof creep.move === 'function';
const isNeutralFlag = flag => typeof flag?.id === 'string' && flag.my === undefined && flag.exists !== false;
const sameFlag = (a, b) => a.id === b.id && sameCell(a, b);

export function neutralFlagApproach(healer, plan, method, flags) {
    const flag = plan.target;
    return method === 'moveTo' && plan.reason === 'flag-fallback' && plan.targetKind === 'score-flag' &&
        isNeutralFlag(flag) && flags?.includes(flag) && canRecoverFlag(healer) && !sameCell(healer, flag) ? flag : null;
}

export function observeFlagRecovery(friends, { tick, flagHistory }, flags) {
    if (!flagHistory?.size) return null;
    const observed = new Map();
    const byId = new Map(friends.map(creep => [creep.id, creep]));
    for (const [id, attempt] of flagHistory) {
        const healer = byId.get(id);
        if (tick !== attempt.tick + 1 || !healer || !canRecoverFlag(healer) ||
            !sameCell(healer, attempt.origin) || !flags?.some(flag =>
                isNeutralFlag(flag) && sameFlag(flag, attempt.flag))) continue;
        if (attempt.accepted && !attempt.probed) attempt.misses = Math.min(flagMissLimit, attempt.misses + 1);
        observed.set(id, attempt);
    }
    flagHistory.clear();
    return observed;
}

export function rememberFlagRecovery({ tick, flagHistory }, id, origin, flag, previous, accepted, probed) {
    if (!Number.isSafeInteger(tick)) return;
    const prior = previous && sameFlag(previous.flag, flag) ? previous : null;
    if (!accepted && !probed && !prior?.probed) return;
    flagHistory.set(id, { tick, origin, flag: { id: flag.id, x: flag.x, y: flag.y },
        accepted: accepted && !probed, misses: prior?.misses ?? 0, probed: probed || prior?.probed === true });
}

const readyForFlagProbe = attempt => attempt.misses === flagMissLimit && !attempt.probed;

export function hasFlagRecovery(observed) {
    return observed ? [...observed.values()].some(readyForFlagProbe) : false;
}

export function recoverNeutralFlagSteps(friends, enemies, plans, spacing, observed, excluded, pairedMoves) {
    if (!Array.isArray(spacing.creeps) || spacing.creeps.length > 28) return;
    const reserved = new Set(spacing.reserved);
    for (const { plan, method } of plans.values()) {
        if (plan.target && (method === 'move' ||
            ['ranged-melee-retreat', 'healer-pressure-retreat'].includes(plan.reason))) reserved.add(cellKey(plan.target));
    }
    for (const { target } of pairedMoves?.values() ?? []) {
        if (target) reserved.add(cellKey(target));
    }
    const probe = { ...spacing, reserved };
    const living = spacing.creeps.filter(creep => creep.exists !== false && creep.hits > 0);
    const foes = enemies.filter(creep => creep.exists !== false && creep.hits > 0 && !creep.my);
    const armed = creep => hasFunctioningPart(creep, 'attack') || hasFunctioningPart(creep, 'ranged_attack');
    const threatened = point => foes.some(enemy => {
        const distance = retreatSupportRange(point, enemy);
        return (distance <= 1 && hasFunctioningPart(enemy, 'attack')) ||
            (distance <= 3 && hasFunctioningPart(enemy, 'ranged_attack'));
    });
    const byId = new Map(friends.map(healer => [healer.id, healer]));
    for (const id of [...observed.keys()].sort()) {
        const history = observed.get(id);
        const record = plans.get(id);
        if (!readyForFlagProbe(history) || !record || excluded.has(id)) continue;
        const healer = byId.get(id);
        const flag = neutralFlagApproach(healer, record.plan, record.method, spacing.flags);
        if (!flag || !sameFlag(flag, history.flag) || threatened(healer) ||
            living.some(creep => sameCell(creep, flag))) continue;
        const supported = friends.filter(ally => ally !== healer && ally.hits > 0 && ally.exists !== false &&
            retreatSupportRange(healer, ally) <= rangedHealRange && (ally.hits < ally.hitsMax || armed(ally)));
        const distance = retreatSupportRange(healer, flag);
        let step = null, congestion = Infinity;
        localRetreatStep(healer, foes, probe, point => {
            if (retreatSupportRange(point, flag) >= distance || threatened(point) ||
                supported.some(ally => retreatSupportRange(point, ally) >
                    (ally.hits < ally.hitsMax && retreatSupportRange(healer, ally) <= 1 ? 1 : rangedHealRange))) return false;
            const neighbours = living.filter(creep => creep !== healer && retreatSupportRange(point, creep) <= 1).length;
            if (neighbours < congestion) {
                step = point;
                congestion = neighbours;
            }
            return false;
        });
        if (!step) continue;
        reserved.add(cellKey(step));
        plans.set(id, { ...record, method: 'move', stalledFlag: flag, plan: { ...record.plan, target: step,
            targetKind: 'position', reason: 'healer-neutral-flag-stall-step' } });
    }
}

const hasRecoverySquad = friends => friends.filter(creep => creep.my && creep.exists !== false && creep.hits > 0 &&
    creep.body.some(part => part.type === 'heal') &&
    !creep.body.some(part => part.type === 'attack' || part.type === 'ranged_attack')).length >= 3;

export function mayNeedRetreatSupport(friends, enemies) {
    if (hasRecoverySquad(friends) && friends.some(ally => ally.my && ally.hits > 0 && ally.hits < ally.hitsMax)) return true;
    // Two healers can also compete once a ranged retreat is observed, even
    // if no ranged actor will retreat again this tick.
    const recovering = friends.filter(healer => canSupportWithMovement(healer) &&
        friends.some(ally => retreatSupportRange(healer, ally) === rangedHealRange + 1 && injuredRanged(ally)));
    if (recovering.length > 1) return true;
    return enemies.some(enemy => !enemy.my && enemy.hits > 0 && hasFunctioningPart(enemy, 'attack') &&
        friends.some(ally => ally.my && ally.hits > 0 && ally.hits < ally.hitsMax &&
            retreatSupportRange(ally, enemy) <= 1 && hasFunctioningPart(ally, 'ranged_attack') &&
            friends.some(healer => retreatSupportRange(healer, ally) <= rangedHealRange && canSupportWithMovement(healer))));
}

// Unit-capacity flow assigns each healer one destination and credits each
// injured ally at most once. Residual paths can move several earlier choices;
// no roster permutation or cross-tick movement assumption is needed.
function assignRecovery(recoveries, injuries, escapes, covered, stationaryHealing) {
    const graph = [[], []], source = 0, sink = 1;
    const node = () => {
        graph.push([]);
        return graph.length - 1;
    };
    const edge = (from, to, cost = 0) => {
        const forward = { to, cost, capacity: 1, reverse: graph[to].length };
        graph[from].push(forward);
        graph[to].push({ to: from, cost: -cost, capacity: 0, reverse: graph[from].length - 1 });
        return forward;
    };
    const targets = new Map(injuries.map(ally => {
        const target = node();
        if (!stationaryHealing.has(ally.id)) edge(target, sink);
        return [ally.id, target];
    }));
    const cells = new Map();
    // Credit shared cells only when their prospective healers agree on the
    // ordinary healing target. Different capacities retain conservative fallbacks.
    const preferred = new Map();
    let avoidableStall = false;
    for (const { options, observed } of recoveries) {
        const freshCell = observed?.stalledCells.size && options.some(option =>
            option.recoveryTarget?.id === observed.ally.id && !observed.stalledCells.has(cellKey(option.point)));
        for (const option of options) {
            const key = cellKey(option.point);
            if (!preferred.has(key)) preferred.set(key, new Set());
            preferred.get(key).add(option.healing?.target.id);
            option.stalled = freshCell && option.recoveryTarget?.id === observed.ally.id && observed.stalledCells.has(key);
            avoidableStall ||= option.stalled;
        }
    }
    // Contacts and new recipients still outrank a stalled-cell preference,
    // which in turn outranks the cost of changing otherwise equivalent plans.
    const changeBound = 2 * recoveries.length;
    const stalledCost = avoidableStall ? changeBound + 1 : 0;
    const progressReward = recoveries.length * stalledCost + changeBound + 1;
    const reward = (injuries.length + 1) * progressReward;
    for (const recovery of recoveries) {
        const healer = node();
        edge(source, healer);
        // An opaque original moveTo remains available as an uncredited fallback.
        const fallback = edge(healer, sink);
        for (const option of recovery.options) {
            const key = cellKey(option.point);
            if (!cells.has(key)) {
                const input = node(), output = node();
                edge(input, output);
                edge(output, sink);
                for (const ally of injuries) {
                    const escape = escapes.get(ally.id) ?? ally;
                    if (preferred.get(key).size === 1 && preferred.get(key).has(ally.id) &&
                        retreatSupportRange(option.point, ally) <= rangedHealRange &&
                        retreatSupportRange(option.point, escape) <= rangedHealRange) {
                        edge(output, targets.get(ally.id), -reward - (covered.has(ally.id) ? 0 : progressReward));
                    }
                }
                cells.set(key, input);
            }
            option.edge = edge(healer, cells.get(key),
                (option.original ? 0 : option.hold ? 1 : 2) + (option.stalled ? stalledCost : 0));
        }
        // A known original destination must keep its capacity even when it
        // earns no support. This prevents a reassignment stealing its fallback.
        if (recovery.options.some(option => option.original)) fallback.capacity = 0;
    }
    for (let flow = 0; flow < recoveries.length; flow++) {
        const distance = Array(graph.length).fill(Infinity), previous = Array(graph.length);
        distance[source] = 0;
        // Bellman-Ford handles negative support rewards and reverse edges.
        // <=14 augmentations, <=282 nodes, and only eight local steps/healer.
        for (let pass = 1; pass < graph.length; pass++) {
            let changed = false;
            for (let from = 0; from < graph.length; from++) {
                for (const candidate of graph[from]) {
                    if (!candidate.capacity || distance[from] + candidate.cost >= distance[candidate.to]) continue;
                    distance[candidate.to] = distance[from] + candidate.cost;
                    previous[candidate.to] = { from, edge: candidate };
                    changed = true;
                }
            }
            if (!changed) break;
        }
        if (!previous[sink]) return false;
        for (let to = sink; to !== source;) {
            const selected = previous[to];
            selected.edge.capacity--;
            graph[to][selected.edge.reverse].capacity++;
            to = selected.from;
        }
    }
    return true;
}

function addStationaryHealing(totals, healer, action) {
    if (!action) return;
    const id = action.target.id;
    totals.set(id, (totals.get(id) ?? 0) + nominalHealingAmount(healer, action));
}

const assignedRecovery = options => options.find(option => option.edge.capacity === 0);

function uncoveredRecoveryHealing(recoveries, stationaryHealing) {
    const staying = new Map(stationaryHealing);
    for (const recovery of recoveries) {
        const option = assignedRecovery(recovery.options);
        if (option?.hold) addStationaryHealing(staying, recovery.healer, option.healing);
    }
    return recoveries.filter(recovery => {
        const option = assignedRecovery(recovery.options);
        const current = recovery.originalHealing;
        return option?.diverts && (staying.get(current.target.id) ?? 0) < nominalHealingAmount(recovery.healer, current);
    });
}

function coordinateSquadRecovery(friends, enemies, plans, spacing, excluded) {
    if (!hasRecoverySquad(friends)) return false;
    if (friends.length > 14 || enemies.length > 14 || !Array.isArray(spacing.creeps) || spacing.creeps.length > 28) return false;
    const injuries = friends.filter(ally => ally.my && ally.exists !== false && ally.hits > 0 && ally.hits < ally.hitsMax)
        .sort((a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
    const escapes = new Map(injuries.filter(ally => plans.get(ally.id)?.plan.reason === 'ranged-melee-retreat')
        .map(ally => [ally.id, plans.get(ally.id).plan.target]));
    const foes = enemies.filter(enemy => !enemy.my && enemy.exists !== false && enemy.hits > 0);
    const melee = foes.filter(enemy => hasFunctioningPart(enemy, 'attack'));
    const ranged = foes.filter(enemy => hasFunctioningPart(enemy, 'ranged_attack'));
    const ordinaryReasons = ['healer-pressure-retreat', 'injured-ally-approach', 'injured-ally-in-range',
        'flag-fallback', 'no-movement-objective', 'healer-useful-close'];
    const recoveries = friends.filter(healer => !excluded.has(healer.id) && canSupportWithMovement(healer) &&
        ordinaryReasons.includes(plans.get(healer.id)?.plan.reason) &&
        // Existing priority travel to other injured roles retains ownership.
        (plans.get(healer.id).plan.reason !== 'injured-ally-approach' ||
            injuredRanged(plans.get(healer.id).plan.target)) &&
        injuries.some(ally => ally !== healer && retreatSupportRange(healer, ally) <= rangedHealRange + 1))
        .sort((a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0)
        .map(healer => ({ healer, record: plans.get(healer.id), options: [],
            observed: spacing.healerRecoveryMisses?.get(healer.id) }));
    if (!recoveries.length) return false;
    const probe = { ...spacing, reserved: new Set(spacing.reserved) };
    for (const { record } of recoveries) {
        if (record.plan.reason === 'healer-pressure-retreat' && !spacing.fixedReserved?.has(cellKey(record.plan.target)))
            probe.reserved.delete(cellKey(record.plan.target));
    }
    for (const recovery of recoveries) {
        const { healer, record, options } = recovery;
        const pressure = record.plan.reason === 'healer-pressure-retreat';
        const original = !record.plan.target ? healer : pressure || record.method === 'move' ? record.plan.target : null;
        if (original) options.push({ point: original, original: true, hold: !record.plan.target });
        const nearbyRetreats = injuries.filter(ally => escapes.has(ally.id) && retreatSupportRange(healer, ally) <= rangedHealRange);
        const protectedFriends = friends.filter(ally => ally !== healer && ally.my && ally.exists !== false && ally.hits > 0 &&
            retreatSupportRange(healer, ally) <= rangedHealRange &&
            (ally.hits < ally.hitsMax || hasFunctioningPart(ally, 'attack') || hasFunctioningPart(ally, 'ranged_attack')));
        const accepts = point => protectedFriends.every(ally => retreatSupportRange(point, ally) <=
            (ally.hits < ally.hitsMax && retreatSupportRange(healer, ally) <= 1 ? 1 : rangedHealRange)) &&
            nearbyRetreats.every(ally => retreatSupportRange(point, escapes.get(ally.id)) <= rangedHealRange) &&
            !melee.some(enemy => retreatSupportRange(point, enemy) <= 1 && (!original || retreatSupportRange(original, enemy) > 1)) &&
            !ranged.some(enemy => retreatSupportRange(point, enemy) <= 3 && (!original || retreatSupportRange(original, enemy) > 3));
        if (!pressure && accepts(healer) && !options.some(option => option.hold)) options.push({ point: healer, hold: true });
        if (typeof healer.move === 'function') {
            const collect = point => {
                if (accepts(point) && !options.some(option => cellKey(option.point) === cellKey(point))) options.push({ point });
                return false;
            };
            if (pressure) healerRetreat(healer, foes, friends, probe, collect);
            else localRetreatStep(healer, foes, probe, collect);
        }
    }
    const observedHealing = new Map(friends.map(healer => [healer.id, selectHealingDecision(healer, injuries).action]));
    const covered = new Set([...observedHealing.values()].map(action => action?.target.id));
    for (const recovery of recoveries) {
        const { healer, record, options } = recovery;
        const current = observedHealing.get(healer.id);
        recovery.originalHealing = current;
        for (const option of options) {
            const { point } = option;
            const projected = { id: healer.id, my: healer.my, hits: healer.hits, hitsMax: healer.hitsMax,
                body: healer.body, x: point.x, y: point.y,
                getRangeTo(ally) { return retreatSupportRange(this, ally); } };
            const action = selectHealingDecision(projected, injuries).action;
            option.healing = action;
            // An ordinary hold may retain range yet redirect to a healthier
            // ally after a discretionary step. Compare relative health
            // without changing the existing action selector.
            option.diverts = !option.original && record.plan.reason === 'injured-ally-in-range' &&
                current && current.target !== healer && action &&
                action.target.hits * current.target.hitsMax > current.target.hits * action.target.hitsMax;
            if (spacing.healerRecovery && !option.original && !option.hold &&
                record.plan.reason !== 'healer-pressure-retreat' && action &&
                retreatSupportRange(healer, action.target) > rangedHealRange) option.recoveryTarget = action.target;
        }
    }
    const participating = new Set(recoveries.map(({ healer }) => healer.id));
    const stationaryHealing = new Map();
    for (const healer of friends) {
        if (participating.has(healer.id) ||
            !(healer.fatigue > 0 || !hasFunctioningPart(healer, 'move') || plans.get(healer.id)?.plan.target === null)) continue;
        addStationaryHealing(stationaryHealing, healer, observedHealing.get(healer.id));
    }
    if (!assignRecovery(recoveries, injuries, escapes, covered, stationaryHealing)) return false;
    const uncovered = uncoveredRecoveryHealing(recoveries, stationaryHealing);
    if (uncovered.length) {
        // Keep simultaneous handoffs only when the replacement already
        // reaches and selects the ally from a hold. Reuse the same legal cells
        // for one bounded replan. If it opens another gap, keep the originals.
        for (const recovery of uncovered) recovery.options = recovery.options.filter(option => !option.diverts);
        if (!assignRecovery(recoveries, injuries, escapes, covered, stationaryHealing) ||
            uncoveredRecoveryHealing(recoveries, stationaryHealing).length) return true;
    }
    for (const { healer, record, options } of recoveries) {
        const selected = assignedRecovery(options);
        if (!selected || selected.original) continue;
        const step = selected.hold ? null : selected.point;
        if (step) spacing.reserved.add(cellKey(step));
        const pressure = record.plan.reason === 'healer-pressure-retreat';
        const method = !step ? null : pressure ? record.method : 'move';
        const reason = pressure ? record.plan.reason : step ? 'healer-retreat-support-step' : 'healer-retreat-support-hold';
        plans.set(healer.id, { ...record, method, recoveryTarget: selected.recoveryTarget,
            plan: { ...record.plan, target: step, targetKind: step ? 'position' : null, outcome: step ? 'selected' : 'hold',
                reason } });
    }
    return true;
}

function yieldObservedRecovery(friends, foes, plans, spacing, excluded, ranged) {
    const allies = friends.filter(ally => injuredRanged(ally) && plans.get(ally.id)?.plan.reason !== 'ranged-melee-retreat');
    const healers = friends.filter(healer => !excluded.has(healer.id) && canSupportWithMovement(healer) &&
        allies.some(ally => retreatSupportRange(healer, ally) === rangedHealRange + 1));
    if (healers.length < 2) return;
    for (const healer of healers) {
        const owner = plans.get(healer.id);
        if (owner?.plan.reason !== 'healer-pressure-retreat') continue;
        const shared = owner.plan.target;
        if (!restoresContact(healer, shared, allies)) continue;
        const alternative = healerRetreat(healer, foes, friends, spacing, p => restoresContact(healer, p, allies) &&
            !ranged.some(enemy => retreatSupportRange(p, enemy) <= 3 && retreatSupportRange(shared, enemy) > 3));
        if (!alternative) continue;

        // The current reservation is released only for this check. On a
        // transfer it remains reserved for the new owner, alongside the alternate.
        const probe = { ...spacing, reserved: new Set(spacing.reserved) };
        probe.reserved.delete(cellKey(shared));
        for (const peer of healers) {
            const record = plans.get(peer.id);
            if (peer === healer || record?.plan.reason !== 'injured-ally-approach') continue;
            const steps = [];
            healerRetreat(peer, foes, friends, probe, p => {
                if (restoresContact(peer, p, allies) && ranged.every(enemy => retreatSupportRange(p, enemy) > 3)) steps.push(p);
                return false;
            });
            if (steps.length !== 1 || cellKey(steps[0]) !== cellKey(shared)) continue;
            spacing.reserved.add(cellKey(alternative));
            plans.set(healer.id, { ...owner, plan: { ...owner.plan, target: alternative } });
            plans.set(peer.id, { ...record, plan: { ...record.plan, target: shared,
                targetKind: 'position', reason: 'healer-pressure-retreat' } });
            break;
        }
    }
}

export function preserveRetreatHealing(friends, enemies, plans, spacing, excluded) {
    if (coordinateSquadRecovery(friends, enemies, plans, spacing, excluded)) return;
    const retreats = friends.filter(ally => ally.hits > 0 && ally.hits < ally.hitsMax &&
        plans.get(ally.id)?.plan.reason === 'ranged-melee-retreat');
    const foes = enemies.filter(enemy => !enemy.my && enemy.exists !== false && enemy.hits > 0);
    const ranged = foes.filter(enemy => hasFunctioningPart(enemy, 'ranged_attack'));
    yieldObservedRecovery(friends, foes, plans, spacing, excluded, ranged);
    if (!retreats.length) return;
    const melee = foes.filter(enemy => hasFunctioningPart(enemy, 'attack'));
    const ordinaryReasons = ['healer-pressure-retreat', 'injured-ally-approach', 'injured-ally-in-range',
        'flag-fallback', 'no-movement-objective', 'healer-useful-close'];
    const recoveries = [];
    for (const healer of friends) {
        const record = plans.get(healer.id);
        if (!record || excluded.has(healer.id) || !ordinaryReasons.includes(record.plan.reason) ||
            !canSupportWithMovement(healer)) continue;
        const allies = retreats.filter(ally => retreatSupportRange(healer, ally) <= rangedHealRange);
        if (!allies.length) continue;
        const escapes = allies.map(ally => plans.get(ally.id).plan.target);
        const { plan } = record;
        const keepsContact = p => escapes.every(escape => retreatSupportRange(p, escape) <= rangedHealRange);
        const pressure = plan.reason === 'healer-pressure-retreat';
        // A distant moveTo goal does not identify a safe first step. In that case
        // only a threat-free replacement is provably no worse than the unknown step.
        const original = !plan.target ? healer : pressure || record.method === 'move' ? plan.target : null;
        if (original ? keepsContact(original) : escapes.every(p => retreatSupportRange(healer, p) < rangedHealRange)) continue;
        const noWorse = p => !melee.some(enemy => retreatSupportRange(p, enemy) <= 1 &&
            (!original || retreatSupportRange(original, enemy) > 1)) &&
            !ranged.some(enemy => retreatSupportRange(p, enemy) <= 3 &&
                (!original || retreatSupportRange(original, enemy) > 3));
        // Pressure options already preserve these bands in healerRetreat.
        // An ordinary recovery step must also keep observed healing capacity.
        const injuries = pressure ? [] : friends.filter(ally => ally.id !== healer.id && ally.my &&
            ally.exists !== false && ally.hits > 0 && ally.hits < ally.hitsMax &&
            retreatSupportRange(healer, ally) <= rangedHealRange);
        const accepts = p => keepsContact(p) && allies.every(ally => retreatSupportRange(p, ally) <= rangedHealRange) &&
            injuries.every(ally => retreatSupportRange(p, ally) <=
                (retreatSupportRange(healer, ally) <= 1 ? 1 : rangedHealRange)) && noWorse(p);
        const hold = !pressure && accepts(healer);
        const steps = [];
        if (!hold && typeof healer.move === 'function') {
            // Keep the existing neighbour order while collecting every safe
            // option in one scan, before any healer claims a recovery square.
            const collect = p => {
                if (accepts(p)) steps.push(p);
                return false;
            };
            if (pressure) healerRetreat(healer, foes, friends, spacing, collect);
            else localRetreatStep(healer, foes, spacing, collect);
        }
        if (hold || steps.length) recoveries.push({ healer, record, hold, steps });
    }
    // A healer with only one qualifying step takes precedence over healers
    // that can keep contact through another square. Ties keep roster order.
    recoveries.sort((a, b) => Number(b.steps.length === 1) - Number(a.steps.length === 1));
    for (const { healer, record, hold, steps } of recoveries) {
        const step = steps.find(p => !spacing.reserved.has(`${p.x},${p.y}`)) ?? null;
        if (!hold && !step) continue;
        if (step) spacing.reserved.add(`${step.x},${step.y}`);
        plans.set(healer.id, { ...record, method: step ? 'move' : null, plan: { ...record.plan,
            target: step, targetKind: step ? 'position' : null, outcome: step ? 'selected' : 'hold',
            reason: step ? 'healer-retreat-support-step' : 'healer-retreat-support-hold' } });
    }
}

// The caller enables holding only for the unassigned first-flag fallback.
export function selectMovementPlan(creep, enemies, flag, previous = null, friends = [],
    holdUnassignedScout = false, spacing = null) {
    if (holdUnassignedScout && canHoldScout(creep, flag, enemies)) {
        return { target: null, engagement: null, outcome: 'hold',
            reason: 'scout-owned-flag-hold', targetKind: null };
    }
    const attackRange = hasFunctioningPart(creep, 'attack') ? 1
        : hasFunctioningPart(creep, 'ranged_attack') ? 3 : null;
    const livingEnemies = enemies.filter(enemy => !enemy.my && enemy.hits > 0);
    if (attackRange === null) {
        if (hasFunctioningPart(creep, 'heal')) {
            const retreat = healerRetreat(creep, livingEnemies, friends, spacing);
            if (retreat) return { target: retreat, engagement: null, outcome: 'selected',
                reason: 'healer-pressure-retreat', targetKind: 'position' };
            const injured = friends.filter(friend => friend.my && friend.id !== creep.id &&
                friend.hits > 0 && friend.hits < friend.hitsMax);
            const distant = nearestTarget(creep, injured.filter(ally => creep.getRangeTo(ally) > rangedHealRange),
                healerSupportRange);
            if (distant) return { target: distant, engagement: null, outcome: 'selected',
                reason: 'injured-ally-approach', targetKind: 'creep' };
            if (nearestTarget(creep, injured, rangedHealRange)) {
                return { target: null, engagement: null, outcome: 'hold',
                    reason: 'injured-ally-in-range', targetKind: null };
            }
        }
        return fallbackPlan(flag);
    }

    const pureMelee = isPureMelee(creep);
    if (previous?.rejoin && (!pureMelee || !flag)) {
        previous = { ...previous, rejoin: null };
    }
    if (previous?.rejoin && !previous.rejoin.done) {
        if (livingEnemies.some(enemy => enemy.id === previous.rejoin.targetId)) {
            return rejoinPlan(creep, livingEnemies, friends, flag, previous);
        }
        previous = { ...previous, rejoin: { ...previous.rejoin, done: true } };
    }
    let target = nearestTarget(creep, livingEnemies, engagementRange);
    let outsideTicks = 0;
    if (!target && previous?.id && previous.outsideTicks !== 1) {
        const retained = livingEnemies.find(enemy => enemy.id === previous.id);
        if (retained && creep.getRangeTo(retained) === engagementRange + 1) {
            target = retained;
            outsideTicks = 1;
        }
    }
    if (!target) return fallbackPlan(flag);
    const approach = creep.getRangeTo(target) > attackRange;
    // Carry the spent budget across retargets and temporary support arrival.
    // Existing disengagement/removal/match-reset paths clear the whole state.
    const supportWaitTicks = previous?.supportWaitTicks ?? 0;
    const waitForHealer = approach && attackRange === 1 && supportWaitTicks < maxSupportWaitTicks &&
        shouldWaitForHealer(creep, friends);
    const waitForCloseSupport = approach && supportWaitTicks < maxSupportWaitTicks && !waitForHealer &&
        shouldWaitForCloseCombatSupport(creep, target, livingEnemies, friends);
    const waitForSupport = waitForHealer || waitForCloseSupport;
    const engagement = { id: target.id, outsideTicks,
        ...(supportWaitTicks > 0 || waitForSupport
            ? { supportWaitTicks: Math.min(maxSupportWaitTicks, supportWaitTicks + Number(waitForSupport)) } : {}),
        ...(previous?.rejoin ? { rejoin: previous.rejoin } : {}) };
    // One abandoned target stays abandoned during this engagement: no immediate
    // chase/rejoin loop even if support arrives. Adjacent attacks still win.
    if (pureMelee && approach && engagement.rejoin?.targetId === target.id) {
        return { ...fallbackPlan(flag), reason: 'abandoned-ranged-pursuit', engagement };
    }
    if (pureMelee && creep.fatigue === 0 && approach && !waitForSupport &&
        supportWaitTicks >= maxSupportWaitTicks && hasFunctioningPart(target, 'ranged_attack') &&
        !hasFunctioningPart(target, 'attack') && !engagement.rejoin && flag &&
        !friends.some(friend => friend.my && friend.hits > 0 &&
            hasFunctioningPart(friend, 'heal') && creep.getRangeTo(friend) <= rangedHealRange)) {
        const prior = previous?.id === target.id ? previous.pursuit : null;
        const healer = nearestTarget(creep, friends.filter(friend => friend.my && friend.hits > 0 &&
            hasFunctioningPart(friend, 'heal') &&
            !friend.body.some(part => part.type === 'attack' || part.type === 'ranged_attack')), Infinity);
        if (prior && healer && creep.getRangeTo({ x: prior.targetX, y: prior.targetY }) < prior.range &&
            Math.max(Math.abs(prior.x - target.x), Math.abs(prior.y - target.y)) > prior.range &&
            creep.getRangeTo(target) >= prior.range) {
            engagement.rejoin = { targetId: target.id, healerId: healer.id, ticks: 0, done: false };
            return rejoinPlan(creep, livingEnemies, friends, flag, engagement);
        }
        engagement.pursuit = { x: creep.x, y: creep.y, targetX: target.x, targetY: target.y,
            range: creep.getRangeTo(target) };
    }
    const retreat = !approach && attackRange === 3 ? rangedRetreat(creep, target, livingEnemies, spacing, friends) : null;
    if (retreat) return { target: retreat, engagement, outcome: 'selected',
        reason: 'ranged-melee-retreat', targetKind: 'position' };
    return {
        target: approach && !waitForSupport ? target : null,
        engagement,
        outcome: approach && !waitForSupport ? 'selected' : 'hold',
        reason: waitForHealer ? 'await-local-healer' : waitForCloseSupport ? 'await-close-combat-support'
            : approach ? 'combat-approach' : 'combat-in-range',
        targetKind: approach && !waitForSupport ? 'creep' : null,
    };
}

// Shares the existing engagement budget; no second allowance or timer.
export function budgetedApproachSupportHold(creep, baseline) {
    const spent = baseline.engagement?.supportWaitTicks ?? 0;
    if (baseline.reason !== 'combat-approach' || !baseline.engagement ||
        baseline.engagement.rejoin || !isPureMelee(creep) || creep.fatigue !== 0 ||
        !Number.isInteger(spent) || spent < 0 || spent >= maxSupportWaitTicks) return baseline;
    return { ...baseline, target: null, outcome: 'hold', targetKind: null,
        reason: 'await-committed-healer',
        engagement: { ...baseline.engagement, supportWaitTicks: spent + 1 } };
}

export function selectMovementDecision(creep, enemies, flag, previous = null, friends = []) {
    const { target, engagement } = selectMovementPlan(creep, enemies, flag, previous, friends);
    return { target, engagement };
}

export function selectMovementTarget(creep, enemies, flag) {
    return selectMovementDecision(creep, enemies, flag).target;
}
