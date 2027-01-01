import { selectHealingDecision } from '../tactics/healing.js';
import { createCoveredSelfHeal, createHealingCoordination, prepareOrdinaryHealingAllocation } from '../tactics/healing-coordination.js';
import { createSpilloverContext, selectSpilloverDecision, planRangedFocus, applyRangedFocus, applyMeleeFocus } from '../tactics/combat.js';
import { selectMovementPlan, adaptRangedApproach, localRetreatStep, mayNeedRetreatSupport, preserveRetreatHealing,
    observeHealerRecovery, rememberHealerRecovery, observeFlagRecovery, rememberFlagRecovery,
    hasFlagRecovery, neutralFlagApproach, recoverNeutralFlagSteps } from '../tactics/movement.js';
import { canPrepareCombatApproachSupport, gateCombatApproaches } from '../tactics/combat-approach-support.js';
import { quietOccupiedFlags, holdOccupiedFlagSupport } from '../tactics/friendly-flag-defense.js';
import { prepareFirstContactApproaches } from '../tactics/first-contact-approach.js';
import { prepareRallyHealerSupport } from '../tactics/rally-healer-support.js';
import { prepareRangedScreen } from '../tactics/ranged-screen.js';
import { improveHealerHold } from '../tactics/healer-closing.js';
import { secondaryStepSupport, selectSecondaryTravelSteps } from '../strategy/supported-contest.js';
import { proposeOpeningJoint, proposeHoldAwareJoint, jointProposalStatus } from '../strategy/opening-joint-proposals.js';

function reportDecision(reporter, decision) {
    return reporter?.decision(decision) ?? null;
}

function actionAtCall(action) {
    return { ...action, target: { id: action.target.id ?? null, x: action.target.x, y: action.target.y } };
}

function issueAction(creep, action, decision, index, reporter) {
    const attempted = actionAtCall(action);
    // Direct adjacent steps cannot invoke a second pathfinder or detour off
    // the planner's validated route. Direction constants are the API's1–8.
    const direction = action.method === 'move' ? [[8, 1, 2], [7, 0, 3], [6, 5, 4]]
        [action.target.y - creep.y + 1][action.target.x - creep.x + 1] : null;
    const returnValue = creep[action.method](action.method === 'move' ? direction : action.target);
    if (decision) reporter.attempt(decision, index, attempted, returnValue);
    return returnValue;
}

// Preflight the entire ownership group BEFORE logging/executing any movement.
// Capture keeps every higher-priority plan; contest may replace ordinary
// attack approach. A conflict releases the entire group before execution.
export function prepareSecondaryMovement(secondary, friends, enemies, flag, engagements,
    escort = null, pairPlan = null, spacing = null, openingJoint = null) {
    if (!secondary?.movement) return { secondary, moves: null };
    const { memberIds, kind = 'contest' } = secondary.movement;
    let { steps } = secondary.movement;
    const cancel = reason => ({ secondary: secondary.cancel(`${kind}-${reason}`), moves: null });
    if (!(steps instanceof Map) || memberIds.some(id => !steps.has(id))) return cancel('route-unavailable');
    for (const id of memberIds) {
        const actor = friends.find(c => c.id === id);
        if (!actor || typeof actor.move !== 'function' || escort && [escort.healerId, escort.allyId].includes(id) || pairPlan?.moves.has(id))
            return cancel('movement-priority');
        const plan = selectMovementPlan(actor, enemies, flag, engagements.get(id), friends, false,
            spacing ? { ...spacing, reserved: new Set() } : null);
        if (!(kind === 'capture' ? ['flag-fallback'] : ['flag-fallback', 'combat-approach', 'combat-in-range']).includes(plan.reason))
            return cancel('movement-priority');
        const next = steps.get(id);
        if (next && Math.max(Math.abs(next.x - actor.x), Math.abs(next.y - actor.y)) !== 1)
            return cancel('route-unavailable');
    }
    // All-stationary is a possible outcome of every admitted batch. Reject
    // lost CURRENT support first; proposed moves need not all be admissible.
    if (!secondaryStepSupport(friends, memberIds, new Map(memberIds.map(id => [id, null]))))
        return cancel('step-support-unavailable');
    const all = spacing?.creeps;
    if (!Array.isArray(all) || all.length > 28) return cancel('occupancy-unknown');
    let jointProposal;
    if (openingJoint && secondary.state.phase === 'active' && kind === 'capture') {
        const proposed = [...steps.values()].filter(Boolean);
        const converging = proposed.some((p,i) => proposed.some((q,j) => j<i && p.x===q.x && p.y===q.y));
        let status = jointProposalStatus['no-convergence'];
        if (converging) {
            const propose = openingJoint.holdAware === true ? proposeHoldAwareJoint : proposeOpeningJoint;
            const result = propose({ observation: openingJoint.observation,
                mission: secondary, steps, spacing, probe: openingJoint.probe, adoption: openingJoint.adoption });
            status = jointProposalStatus[result.reason];
            steps = result.steps;
        }
        // Original diagnostic member slots, not enumeration or actor-ID weights.
        const slots = secondary.state.selection.memberIds;
        const mask = slots.reduce((bits,id,i) => {
            const a=steps.get(id),b=secondary.movement.steps.get(id);
            return bits | (a?.x!==b?.x || a?.y!==b?.y ? 1<<i : 0);
        },0);
        jointProposal = [status,mask];
    }
    const destinations = [...steps.values()].filter(Boolean);
    const selected = selectSecondaryTravelSteps(friends, memberIds, steps, all);
    const point = p => p ? { x: p.x, y: p.y } : null;
    // Existing pre-action snapshot only. Fixed fields, <=4 actors, no paths or
    // persistent diagnostic state. An admitted step is not observed movement.
    const actors = memberIds.slice(0, 4).map(actorId => {
        const proposed = steps.get(actorId), admitted = selected.moves.get(actorId);
        const occupied = proposed && all.some(c => c.exists !== false && c.hits > 0 && c.x === proposed.x && c.y === proposed.y);
        const converging = proposed && destinations.filter(p => p.x === proposed.x && p.y === proposed.y).length > 1;
        return { actorId, proposed: point(proposed), admitted: point(admitted),
            holdReason: admitted ? null : !proposed ? 'no-step' : occupied ? 'occupied' : converging ? 'converging'
                : selected.examined ? 'subset-hold' : 'group-hold' };
    });
    const travel = { examined: selected.examined, bestSize: selected.bestSize, tied: selected.tied, actors };
    return { secondary: { ...secondary, diagnostic: { ...secondary.diagnostic, travel,
        ...(jointProposal ? {jointProposal} : {}) } }, moves: selected.moves };
}

export function moveCreeps(myCreeps, enemies, flag, engagements = new Map(), fallbackById = new Map(),
    escort = null, reportEscort = null, reporter = null, scoutHoldEnabled = false, pairPlan = null, spacingContext = null,
    ordinaryFallbackById = null, objectiveMoves = null, objectiveKind = 'contest', healerClosing = null,
    engagementMoves = null, openingCentreIds = null, concentrationHoldIds = null, combatApproachSupport = false, twoWingMoves = null,
    firstContactApproach = false, rallyHealerSupport = false, rangedScreen = false) {
    const spacing = spacingContext ? { ...spacingContext, reserved: new Set() } : null;
    const adaptive = Number.isSafeInteger(spacing?.adaptiveTick) && spacing.adaptiveTick > 0 &&
        !pairPlan && !objectiveMoves && !engagementMoves && !twoWingMoves;
    let validRoster;
    const healerRecovery = spacing?.healerRecovery;
    if (healerRecovery) spacing.healerRecoveryMisses = observeHealerRecovery(myCreeps, healerRecovery);
    const flagStalls = healerRecovery?.flagHistory ? observeFlagRecovery(myCreeps, healerRecovery, spacing.flags) : null;
    const flagRecovery = hasFlagRecovery(flagStalls);
    const defendedFlags = spacing?.flagDefense ? quietOccupiedFlags(myCreeps, enemies, spacing.flags) : null;
    const ownedIds = new Set(myCreeps.map(creep => creep.id));
    for (const id of engagements.keys()) if (!ownedIds.has(id)) engagements.delete(id);
    // Vacating leader is executed before its follower regardless of observation order.
    const leader = pairPlan?.moves.size ? myCreeps.find(creep => creep.id === pairPlan.context.leaderId) : null;
    const ordered = leader ? [leader, ...myCreeps.filter(creep => creep !== leader)] : myCreeps;
    const selectPlan = (creep, planningSpacing) => {
        const fallback = fallbackById.has(creep.id) ? fallbackById.get(creep.id) : flag;
        let plan = selectMovementPlan(creep, enemies, fallback, engagements.get(creep.id), myCreeps,
            scoutHoldEnabled && !fallbackById.has(creep.id), planningSpacing);
        // Do not pass the travel objective as the centre/rejoin safety anchor.
        // Only ordinary fallback is substitutable; recovery/escort/combat wins.
        if (plan.reason === 'flag-fallback' && ordinaryFallbackById?.has(creep.id)) {
            plan = { ...plan, target: ordinaryFallbackById.get(creep.id) };
        }
        const objectiveOwned = objectiveMoves?.has(creep.id);
        const engagementOwned = !objectiveOwned && engagementMoves?.has(creep.id);
        if (objectiveOwned) {
            const target = objectiveMoves.get(creep.id);
            plan = { ...plan, target, outcome: target ? 'selected' : 'hold', targetKind: 'position',
                reason: concentrationHoldIds?.has(creep.id) ? 'opening-concentration-hold' : openingCentreIds?.has(creep.id)
                    ? `opening-centre-${target ? 'step' : 'hold'}`
                    : `${objectiveKind}-route-${target ? 'step' : 'hold'}` };
        }
        if (engagementOwned) {
            const target = engagementMoves.get(creep.id);
            plan = { ...plan, target, outcome: target ? 'selected' : 'hold', targetKind: 'position',
                reason: `support-locked-${target ? 'step' : 'hold'}` };
        }
        const wingOwned = !objectiveOwned && !engagementOwned && twoWingMoves?.has(creep.id);
        if (wingOwned) {
            const target = twoWingMoves.get(creep.id);
            plan = { ...plan, target, outcome: target ? 'selected' : 'hold', targetKind: 'position',
                reason: `two-wing-${target ? 'step' : 'hold'}` };
        }
        // Closing owns only an ordinary hold. Existing owners and pressure
        // retreat keep priority; disabled calls never evaluate this policy.
        if (healerClosing && !objectiveOwned && !engagementOwned && !wingOwned && typeof creep.move === 'function') {
            plan = improveHealerHold({ creep, friends: myCreeps, enemies, spacing: planningSpacing,
                baseline: plan, owner: 'ordinary', healModifier: healerClosing.healModifier }, localRetreatStep);
        }
        return { plan, objectiveOwned, engagementOwned,
            method: plan.target ? objectiveOwned || engagementOwned || wingOwned || plan.reason === 'healer-useful-close'
                ? 'move' : 'moveTo' : null };
    };
    let prepared = null;
    const retreatSupport = spacing && typeof spacing.terrainAt === 'function' &&
        mayNeedRetreatSupport(myCreeps, enemies);
    if ((retreatSupport || flagRecovery || defendedFlags || combatApproachSupport === true || firstContactApproach === true ||
        rallyHealerSupport === true || rangedScreen === true) && canPrepareCombatApproachSupport(myCreeps, enemies)) {
        prepared = new Map();
        const planningSpacing = spacing ? { ...spacing, reserved: new Set(spacing.reserved) } : null;
        // Same selectors, order and retreat reservations as execution. No API
        // calls or engagement writes here; reuse these exact decisions below.
        for (const creep of ordered) {
            if (escort?.healerId === creep.id || pairPlan?.moves.get(creep.id)) continue;
            const record = selectPlan(creep, planningSpacing);
            prepared.set(creep.id, record);
            if (record.plan.target && ['ranged-melee-retreat', 'healer-pressure-retreat'].includes(record.plan.reason))
                planningSpacing.reserved.add(`${record.plan.target.x},${record.plan.target.y}`);
        }
        const excluded = new Set([escort?.healerId, escort?.allyId,
            pairPlan?.context?.leaderId, pairPlan?.context?.followerId]);
        if (rallyHealerSupport === true)
            prepared = prepareRallyHealerSupport(myCreeps, enemies, prepared, planningSpacing, flag, excluded).plans;
        if (retreatSupport) {
            // Do not feed revised healer commands back into ranged retreat selection.
            // Also leave all fixed destinations and pair/escort owners available to their plans.
            const supportSpacing = { ...planningSpacing, reserved: new Set(planningSpacing.reserved), fixedReserved: new Set() };
            for (const { plan, method } of prepared.values()) {
                if (method === 'move') {
                    supportSpacing.reserved.add(`${plan.target.x},${plan.target.y}`);
                    supportSpacing.fixedReserved.add(`${plan.target.x},${plan.target.y}`);
                }
            }
            for (const { target } of pairPlan?.moves.values() ?? []) {
                if (target) {
                    supportSpacing.reserved.add(`${target.x},${target.y}`);
                    supportSpacing.fixedReserved.add(`${target.x},${target.y}`);
                }
            }
            preserveRetreatHealing(myCreeps, enemies, prepared, supportSpacing, excluded);
        }
        if (combatApproachSupport === true) prepared = gateCombatApproaches(myCreeps, prepared, excluded).plans;
        if (firstContactApproach === true)
            prepared = prepareFirstContactApproaches(myCreeps, enemies, prepared, planningSpacing, excluded).plans;
        if (rangedScreen === true)
            prepared = prepareRangedScreen(myCreeps, enemies, prepared, planningSpacing, excluded).plans;
        if (flagRecovery) recoverNeutralFlagSteps(myCreeps, enemies, prepared, planningSpacing,
            flagStalls, excluded, pairPlan?.moves);
        if (defendedFlags) holdOccupiedFlagSupport(myCreeps, enemies, prepared, defendedFlags, excluded, pairPlan?.moves);
    }
    let leaderAccepted = false;
    for (const creep of ordered) {
        const pair = pairPlan?.context && ([pairPlan.context.leaderId, pairPlan.context.followerId].includes(creep.id) ||
            !pairPlan.context.leaderId && creep === myCreeps[0]) ? { pair: pairPlan.context } : {};
        if (escort && escort.healerId === creep.id) {
            const action = escort.mode === 'move-attempt'
                ? { method: 'moveTo', target: escort.ally, targetKind: 'creep' } : null;
            const outcome = escort.mode === 'move-attempt' ? 'selected'
                : escort.mode === 'hold' ? 'hold' : 'no-action';
            const decision = reportDecision(reporter, { phase: 'movement', channel: 'movement',
                actorId: creep.id, outcome,
                reason: escort.mode === 'move-attempt' ? 'escort-approach'
                    : escort.mode === 'hold' ? 'escort-in-range' : 'escort-fatigue-pause',
                actions: action ? [action] : [], ...pair });
            let returnCode = null;
            if (action) {
                spacing?.healingMoves?.add(creep.id);
                const attempted = actionAtCall(action);
                returnCode = creep[action.method](action.target) ?? null;
                if (decision) reporter.attempt(decision, 0, attempted, returnCode);
            }
            reportEscort?.({ event: escort.mode, healerId: creep.id, allyId: escort.allyId,
                range: escort.distance, targetId: escort.mode === 'move-attempt' ? escort.allyId : null,
                returnCode });
            continue;
        }
        const paired = pairPlan?.moves.get(creep.id);
        if (paired) {
            engagements.delete(creep.id);
            const rejected = paired.followsLeader && !leaderAccepted;
            const action = paired.target && !rejected
                ? { method: 'moveTo', target: paired.target, targetKind: 'position' } : null;
            const decision = reportDecision(reporter, { phase: 'movement', channel: 'movement',
                actorId: creep.id, outcome: action ? 'selected' : 'hold',
                reason: rejected ? 'pair-leader-command-rejected' : paired.reason,
                actions: action ? [action] : [], ...pair });
            if (action) {
                spacing?.healingMoves?.add(creep.id);
                const attempted = actionAtCall(action);
                const returnCode = paired.followsLeader
                    ? creep.moveTo(action.target, { ignore: [leader] }) : creep.moveTo(action.target);
                if (creep === leader) leaderAccepted = returnCode === 0;
                if (decision) reporter.attempt(decision, 0, attempted, returnCode);
            }
            continue;
        }
        const { plan: original, method, recoveryTarget, stalledFlag } = prepared?.get(creep.id) ?? selectPlan(creep, spacing);
        const eligible = adaptive && creep.id !== escort?.allyId;
        const escape = eligible && engagements.get(creep.id)?.escape;
        const plan = escape && (validRoster ??= canPrepareCombatApproachSupport(myCreeps, enemies))
            ? adaptRangedApproach(creep, original, escape, myCreeps, enemies, spacing)
            : original;
        if (plan.engagement) engagements.set(creep.id, plan.engagement);
        else engagements.delete(creep.id);
        const action = plan.target
            ? { method, target: plan.target, targetKind: plan.targetKind } : null;
        const decision = reportDecision(reporter, { phase: 'movement', channel: 'movement',
            actorId: creep.id, outcome: plan.outcome, reason: plan.reason,
            actions: action ? [action] : [], ...pair });
        if (action) {
            spacing?.healingMoves?.add(creep.id);
            // A failed/unknown call does not free the tile for another retreat
            // this tick; the next observation rebuilds these local reservations.
            if (['ranged-melee-retreat', 'healer-pressure-retreat'].includes(plan.reason))
                spacing.reserved.add(`${plan.target.x},${plan.target.y}`);
            const flagIntent = healerRecovery?.flagHistory
                ? stalledFlag ?? neutralFlagApproach(creep, plan, method, spacing.flags) : null;
            const trackEscape = eligible && plan.reason === 'ranged-melee-retreat';
            const origin = (healerRecovery && recoveryTarget) || flagIntent || trackEscape ? { x: creep.x, y: creep.y } : null;
            const returnCode = issueAction(creep, action, decision, 0, reporter);
            // Acceptance only arms a check. The next observation must verify arrival.
            if (trackEscape && returnCode === 0)
                engagements.set(creep.id, { ...plan.engagement, escape: { tick: spacing.adaptiveTick,
                    from: origin, to: { x: plan.target.x, y: plan.target.y } } });
            if (origin && recoveryTarget) rememberHealerRecovery(healerRecovery, creep.id, origin, action.target,
                recoveryTarget, spacing.healerRecoveryMisses?.get(creep.id), returnCode === 0);
            if (flagIntent) rememberFlagRecovery(healerRecovery, creep.id, origin, flagIntent,
                flagStalls?.get(creep.id), returnCode === 0, stalledFlag !== undefined);
        }
    }
}

export function executeTactics(myCreeps, enemies, damagedFriends, reporter = null, observation = null, rangedFocus = false,
    healingRedistribution = false, coveredSelfHeal = false, healingMoves = null, meleeFocus = null) {
    // Scoped to this invocation/tick. Logging never supplies policy accounting.
    const context = observation ? createSpilloverContext(observation, myCreeps, enemies) : null;
    const focus = rangedFocus === true ? planRangedFocus(observation, myCreeps, enemies, damagedFriends) : null;
    const coordination = healingRedistribution === true ? createHealingCoordination(observation, myCreeps, enemies, damagedFriends) : null;
    const coveredSelf = coveredSelfHeal === true && healingRedistribution === false && context?.enemyRosterComplete === true && damagedFriends.length <= 14 &&
        !observation.flags.some(f => f.my === true && f.effectType === 'eff_heal_modifier') ? createCoveredSelfHeal() : null;
    const allocation = coveredSelfHeal === true && healingRedistribution === false && context?.enemyRosterComplete === true &&
        damagedFriends.length <= 14 ? prepareOrdinaryHealingAllocation(observation, myCreeps, enemies, damagedFriends, healingMoves) : null;
    const deferred = allocation?.deferred;
    const order = deferred ? [...myCreeps.filter(c => c !== deferred), deferred] : myCreeps;
    const earlierIntents = [];
    let sequence = 0, rangedRedirected = false;
    for (const [actorIndex, creep] of order.entries()) {
        const ordinary = coordination ? coordination.select(creep) : allocation?.ordinary.get(creep) ?? selectHealingDecision(creep, damagedFriends);
        const protectedPlan = coveredSelf?.select(creep, damagedFriends, ordinary) ?? ordinary;
        const healingPlan = allocation?.select?.(creep, protectedPlan) ?? protectedPlan;
        const healing = healingPlan.action;
        const healingAction = healing ? { ...healing, targetKind: 'creep' } : null;
        const healingDecision = reportDecision(reporter, { phase: 'tactics', channel: 'healing',
            actorId: creep.id, outcome: healingPlan.outcome, reason: healingPlan.reason,
            actions: healingAction ? [healingAction] : [] });
        if (healingAction) {
            const result = issueAction(creep, healingAction, healingDecision, 0, reporter);
            coordination?.record(creep.id, healingAction.method, healingAction.target.id, result);
            coveredSelf?.record(creep, healingAction, result);
            allocation?.record?.(creep, healingAction, result);
        }

        const baseline = selectSpilloverDecision(creep, enemies, healing, context
            ? { ...context, sequence, earlierIntents, rangedRedirected, rangedFocus, order, actorIndex } : null);
        const rangedPlan = focus ? applyRangedFocus(baseline, creep, enemies, focus) : baseline;
        const combatPlan = meleeFocus ? applyMeleeFocus(rangedPlan, creep, enemies, meleeFocus) : rangedPlan;
        if (combatPlan.spillover === 'ranged') rangedRedirected = true;
        const combatActions = combatPlan.actions.map(action => ({ ...action, targetKind: 'creep' }));
        const combatDecision = reportDecision(reporter, { phase: 'tactics', channel: 'combat',
            actorId: creep.id, outcome: combatPlan.outcome, reason: combatPlan.reason,
            actions: combatActions });
        combatActions.forEach((action, index) => {
            const returnCode = issueAction(creep, action, combatDecision, index, reporter);
            if (context) {
                // Keep one overflow sentinel (65); never truncate to a valid64
                // budget. Normal14-actor execution has at most28 combat calls.
                if (earlierIntents.length <= 64) earlierIntents.push({
                    tick: context.tick, sequence, actionId: `${context.tick}:${sequence}`,
                    actorId: creep.id, method: action.method, targetId: action.target.id, returnCode,
                });
                sequence++;
            }
        });
    }
}
