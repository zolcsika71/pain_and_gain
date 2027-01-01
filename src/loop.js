import { observeArena, observeMap } from './arena/observe.js';
import { moveCreeps, executeTactics, prepareSecondaryMovement } from './arena/execute.js';
import { selectFlag } from './strategy/objectives.js';
import { planOuterRally } from './strategy/outer-rally.js';
import { planFlagRaid } from './strategy/flag-raid.js';
import { logFlagAllocationDiagnostic, logGameState, logHealerEscortDiagnostic, logMapOnce } from './debug/game-state.js';
import * as pathFinder from 'game/path-finder';
import { getCpuTime, getTerrainAt } from 'game/utils';
import { arenaInfo } from 'game';
import { EFF_ATTACK_MODIFIER } from 'game/constants';
import * as configuration from './config.js';
import { planSecondaryObjective } from './strategy/secondary-objective-plan.js';
import { planOpeningDeployment, openingDeploymentDiagnostic } from './strategy/opening-deployment.js';
import { planCentreSupport } from './strategy/opening-centre-support.js';
import { concentrateOpeningArmy } from './strategy/opening-army-concentration.js';
import { planSupportLockedTick, engagementDiagnostic } from './strategy/support-locked-engagement.js';
import { planScoutFlagAllocation } from './strategy/flag-allocation.js';
import { planHealerEscort } from './tactics/healer-escort.js';
import { closingHealModifier } from './tactics/healer-closing.js';
import { probeOpeningRoute, resetOpeningRouteProbe } from './debug/opening-route-probe.js';
import { captureOpeningRouteAdoption } from './strategy/opening-route-adoption.js';
import { resetMembership, updateMembership } from './squads/membership.js';
import { planTwoWings } from './strategy/two-wing.js';
import { planSquadPair, resetPair } from './squads/pair.js';
import { beginEvidenceTick, closeEvidenceTick, logActionAttempt,
    logActionDecision, logCpuEvidence, logMembershipEvidence } from './debug/replay-evidence.js';

const engagements = new Map();
const healerRecoveryHistory = new Map();
const healerFlagRecoveryHistory = new Map();
const { oneHealerEscortExperiment, oneScoutFlagExperiment, scoutHoldExperiment, squadPairExperiment } = configuration;
const adaptivePositioning = configuration.adaptiveCombatPositioningExperiment === true &&
    Object.entries(configuration).every(([name, value]) => !name.endsWith('Experiment') ||
        name === 'adaptiveCombatPositioningExperiment' || name === 'oneHealerEscortExperiment' || value === false);
let secondaryObjective = null;
let openingConcentrationLimit = null;
let supportLockedEngagement = null;
let twoWingState = null;
let outerRallyState = null;
let flagRaidState = null;
let flagAllocation = null;
let healerEscort = null;
let lastTick = 0;
let lastIdleDiagnostic = null;
let membership = resetMembership();
let openingRouteProbe = resetOpeningRouteProbe();
let squadPair = resetPair();
const actionReporter = { decision: logActionDecision, attempt: logActionAttempt };

export function getMembershipState() {
    return membership;
}

function reportFlagAllocation(diagnostic) {
    // Repeated route-free rejections add no new decision evidence. Game-state
    // snapshots still cover every tick, and any changed reason is emitted.
    const idleKey = diagnostic.event === 'reject' && !diagnostic.evaluations?.length
        ? JSON.stringify({ ...diagnostic, tick: null }) : null;
    if (idleKey && idleKey === lastIdleDiagnostic) return;
    lastIdleDiagnostic = idleKey;
    logFlagAllocationDiagnostic(diagnostic);
}

function routeSteps(from, to, report) {
    const result = pathFinder.searchPath(from, { pos: to, range: 0 }, { maxOps: 5000 });
    report?.({ incomplete: result.incomplete, length: result.path?.length ?? null,
        cost: result.cost ?? null, ops: result.ops ?? null });
    return result.incomplete ? null : result.path.length;
}

export function runTick() {
    const state = observeArena();
    const previousTick = lastTick;
    const matchReset = state.tick <= lastTick;
    if (matchReset) {
        engagements.clear();
        healerRecoveryHistory.clear();
        healerFlagRecoveryHistory.clear();
        flagAllocation = null;
        healerEscort = null;
        lastIdleDiagnostic = null;
        membership = resetMembership();
        squadPair = resetPair();
    }
    lastTick = state.tick;
    // The selector's one-attempt state cannot be replenished by duplicate ticks.
    if (Number.isInteger(state.tick) && state.tick < previousTick) {
        secondaryObjective = null;
        openingConcentrationLimit = null;
        supportLockedEngagement = null;
        twoWingState = null;
        outerRallyState = null;
        flagRaidState = null;
        if (state.tick === 1) openingRouteProbe = resetOpeningRouteProbe();
    }
    beginEvidenceTick(state.tick, matchReset
        ? { previousTick, reason: 'tick-not-increasing' } : null);
    const { flags, myCreeps, enemies, damagedFriends } = state;
    const focusKnown = typeof configuration.raidRangedFocusExperiment === 'boolean';
    const healingKnown = typeof configuration.raidHealingRedistributionExperiment === 'boolean';
    const priorityKnown = typeof configuration.raidEarlyFlagPriorityExperiment === 'boolean';
    const detourKnown = typeof configuration.raidGroupTravelDetourExperiment === 'boolean';
    const localKnown = !Object.hasOwn(configuration, 'raidLocalGroupExperiment') || typeof configuration.raidLocalGroupExperiment === 'boolean';
    const assaultKnown = !Object.hasOwn(configuration, 'raidConcentratedAssaultExperiment') || typeof configuration.raidConcentratedAssaultExperiment === 'boolean';
    const cohortKnown = !Object.hasOwn(configuration, 'raidOpeningCohortExperiment') || typeof configuration.raidOpeningCohortExperiment === 'boolean';
    const neutralKnown = !Object.hasOwn(configuration, 'neutralCohortCaptureExperiment') || typeof configuration.neutralCohortCaptureExperiment === 'boolean';
    const recoveryKnown = !Object.hasOwn(configuration, 'raidQuietHealerRecoveryExperiment') || typeof configuration.raidQuietHealerRecoveryExperiment === 'boolean';
    const raidRequested = configuration.neutralCohortCaptureExperiment === true || !neutralKnown || configuration.flagRaidExperiment === true || configuration.raidRangedFocusExperiment === true ||
        configuration.raidHealingRedistributionExperiment === true || configuration.raidEarlyFlagPriorityExperiment === true ||
        configuration.raidGroupTravelDetourExperiment === true || configuration.raidLocalGroupExperiment === true ||
        configuration.raidConcentratedAssaultExperiment === true || configuration.raidQuietHealerRecoveryExperiment === true || configuration.raidOpeningCohortExperiment === true || !assaultKnown || !recoveryKnown || !cohortKnown ||
        !focusKnown || !healingKnown || !priorityKnown || !detourKnown || !localKnown;
    const raidCompatible = configuration.flagRaidExperiment === true && focusKnown && healingKnown && priorityKnown && detourKnown && localKnown && assaultKnown && recoveryKnown && cohortKnown && neutralKnown &&
        (configuration.neutralCohortCaptureExperiment !== true || configuration.raidOpeningCohortExperiment === true) &&
        (configuration.raidOpeningCohortExperiment !== true || configuration.raidConcentratedAssaultExperiment === true && configuration.raidLocalGroupExperiment === true && configuration.raidGroupTravelDetourExperiment === true) &&
        (configuration.raidQuietHealerRecoveryExperiment !== true || configuration.raidConcentratedAssaultExperiment === true && configuration.raidLocalGroupExperiment === true && configuration.raidGroupTravelDetourExperiment === true) &&
        (configuration.raidConcentratedAssaultExperiment !== true || configuration.raidLocalGroupExperiment === true) &&
        (configuration.raidLocalGroupExperiment !== true || configuration.raidGroupTravelDetourExperiment === true) && Object.entries(configuration)
        .filter(([name]) => name.endsWith('Experiment'))
        .every(([name,value]) => ['neutralCohortCaptureExperiment','flagRaidExperiment','raidRangedFocusExperiment','raidHealingRedistributionExperiment','raidEarlyFlagPriorityExperiment','raidGroupTravelDetourExperiment','raidLocalGroupExperiment','raidConcentratedAssaultExperiment','raidQuietHealerRecoveryExperiment','raidOpeningCohortExperiment','oneHealerEscortExperiment'].includes(name)
            ? typeof value === 'boolean' : value === false);
    const rallyHealers = configuration.rallyHealerSupportExperiment;
    const rangedScreen = configuration.rangedScreenExperiment;
    const contactRequested = configuration.firstContactApproachExperiment === true;
    const contactCompatible = contactRequested && Object.entries(configuration)
        .filter(([name]) => name.endsWith('Experiment'))
        .every(([name,value]) => ['firstContactApproachExperiment','outerRallyExperiment','oneHealerEscortExperiment','rallyHealerSupportExperiment','rangedScreenExperiment'].includes(name)
            ? typeof value === 'boolean' : value === false) &&
        (rallyHealers === false || configuration.outerRallyExperiment === true);
    const rallyRequested = configuration.outerRallyExperiment === true;
    const rallyCompatible = rallyRequested && Object.entries(configuration)
        .filter(([name]) => name.endsWith('Experiment') && !['outerRallyExperiment', 'oneHealerEscortExperiment', 'firstContactApproachExperiment', 'rallyHealerSupportExperiment', 'rangedScreenExperiment'].includes(name))
        .every(([,value]) => value === false) && typeof configuration.firstContactApproachExperiment === 'boolean' &&
        typeof rallyHealers === 'boolean' && (rallyHealers === false || contactCompatible) &&
        typeof rangedScreen === 'boolean' && (rangedScreen === false || contactCompatible);
    const wingsRequested = configuration.twoWingExperiment === true;
    const wingsCompatible = wingsRequested && !raidRequested && [configuration.oneScoutFlagExperiment, configuration.scoutHoldExperiment,
        configuration.squadPairExperiment, configuration.secondaryObjectiveExperiment, configuration.adaptiveCombatPositioningExperiment,
        configuration.healerUsefulClosingExperiment, configuration.supportLockedEngagementExperiment,
        configuration.openingDeploymentExperiment, configuration.openingRouteProbeExperiment,
        configuration.openingRouteAdoptionExperiment, configuration.openingJointProposalsExperiment,
        configuration.openingHoldJointProposalsExperiment, configuration.openingCentreTraceExperiment,
        configuration.openingCentreCoordinationExperiment, configuration.openingCentreRotationExperiment,
        configuration.openingArmyConcentrationExperiment, configuration.combatApproachSupportExperiment, configuration.outerRallyExperiment,
        configuration.firstContactApproachExperiment, configuration.flagRaidExperiment, rallyHealers, rangedScreen]
        .every(value => value === false) && typeof oneHealerEscortExperiment === 'boolean' &&
        ['pincer', 'concentrated', 'compact', 'staged', 'lanes', 'ranged'].includes(configuration.twoWingMode);
    const openingRequested = configuration.openingDeploymentExperiment === true;
    const holdJoint = configuration.openingHoldJointProposalsExperiment;
    const joint = configuration.openingJointProposalsExperiment;
    const centreTraceRequested = configuration.openingCentreTraceExperiment;
    const centreCoordination = configuration.openingCentreCoordinationExperiment;
    const centreRotation = configuration.openingCentreRotationExperiment;
    const armyConcentration = configuration.openingArmyConcentrationExperiment;
    const openingCompatible = !openingRequested || !raidRequested && configuration.flagRaidExperiment === false && configuration.twoWingExperiment === false && configuration.outerRallyExperiment === false &&
        configuration.firstContactApproachExperiment === false && rallyHealers === false && rangedScreen === false && [oneScoutFlagExperiment, scoutHoldExperiment,
        squadPairExperiment, configuration.secondaryObjectiveExperiment,
        configuration.healerUsefulClosingExperiment, configuration.supportLockedEngagementExperiment]
        .every(value => value === false) &&
        [holdJoint,joint,centreTraceRequested,centreCoordination,centreRotation,armyConcentration,
            configuration.combatApproachSupportExperiment].every(value => value === false || value === true) &&
        (armyConcentration !== true || [centreCoordination,centreRotation,
            configuration.openingRouteProbeExperiment,configuration.openingRouteAdoptionExperiment].every(value => value === false)) &&
        !(centreCoordination === true && centreRotation === true) &&
        (holdJoint === false || joint === true) && (joint !== true ||
            [configuration.openingRouteProbeExperiment,configuration.openingRouteAdoptionExperiment]
                .every(value => value === false));
    membership = updateMembership(membership, { tick: state.tick, myCreeps });
    logMembershipEvidence(membership);
    const rally = rallyRequested ? planOuterRally(state, outerRallyState, rallyCompatible) : null;
    if (rally) outerRallyState = rally.state;
    const flag = rally?.flag ?? selectFlag(flags);
    const fallbackById = oneScoutFlagExperiment && !raidRequested && !openingRequested && !wingsRequested && !rallyRequested
        ? planScoutFlagAllocation(state, flagAllocation, routeSteps, EFF_ATTACK_MODIFIER,
            reportFlagAllocation) : null;
    if (fallbackById) flagAllocation = fallbackById.state;
    // An avoid-contact strategy must not acquire a pair that closes to fight.
    // The checked-in escort setting and all non-raid behavior are unchanged.
    const escortPlan = oneHealerEscortExperiment && !raidRequested
        ? planHealerEscort(state, flag, healerEscort) : null;
    if (escortPlan) healerEscort = escortPlan.state;
    const pairPlan = squadPairExperiment && !raidRequested && !openingRequested && !wingsRequested && !rallyRequested ? planSquadPair(state, membership, flag, squadPair, {
        engagements, fallbackById: fallbackById?.fallbackById, escort: escortPlan?.escort,
        nextStep: (creep, target, ignore) => creep.findPathTo(target, { maxOps: 1000, ignore })[0],
    }) : null;
    if (pairPlan) squadPair = pairPlan.state;
    const unavailableIds = openingRequested || configuration.secondaryObjectiveExperiment === true ? [...new Set([
        ...(fallbackById?.fallbackById.keys() ?? []), ...(pairPlan?.moves.keys() ?? []),
        ...[escortPlan?.escort?.healerId, escortPlan?.escort?.allyId].filter(Boolean),
    ])] : null;
    // Exactly one objective slot and one search budget. Unsupported opening
    // combinations spend the opening without invoking competing experiments.
    let secondary = openingRequested
        ? planOpeningDeployment(state, membership, flag, secondaryObjective, {
            search: pathFinder.searchPath, CostMatrix: pathFinder.CostMatrix,
            unavailableIds, terrainAt: getTerrainAt, compatible: openingCompatible })
        : !raidRequested && !wingsRequested && !rallyRequested && configuration.secondaryObjectiveExperiment === true
        ? planSecondaryObjective(state, membership, flag, secondaryObjective, { search: pathFinder.searchPath, unavailableIds }) : null;
    let prepared = secondary?.movement ? prepareSecondaryMovement(secondary, myCreeps, enemies, flag,
        engagements, escortPlan?.escort, pairPlan, { creeps: state.creeps, terrainAt: getTerrainAt },
        openingRequested && configuration.openingJointProposalsExperiment === true && openingCompatible
            ? { observation:state, probe:configuration.openingRouteProbeExperiment,
                adoption:configuration.openingRouteAdoptionExperiment, holdAware:holdJoint === true } : null) : null;
    if (prepared) secondary = prepared.secondary;
    let openingCentreIds = null;
    let concentrationHoldIds = null;
    let concentrationDiagnostic = null;
    let centreTrace = null;
    if (openingRequested && secondary?.state?.phase === 'active' && prepared?.moves) {
        const centre = planCentreSupport({ observation: state, membership,
            mission: { ...secondary, moves: prepared.moves },
            spacing: { creeps: state.creeps, terrainAt: getTerrainAt },
            engagements, escort: escortPlan?.escort, pair: pairPlan,
            trace: centreTraceRequested === true, coordinate: centreCoordination === true,
            rotate: centreRotation === true });
        centreTrace = centre.trace ?? null;
        if (centre.moves) {
            openingCentreIds = new Set(centre.moves.keys());
            prepared = { ...prepared, moves: new Map([...prepared.moves, ...centre.moves]) };
        } else {
            // Release both groups before logging or executing ordinary priorities.
            secondary = secondary.cancel(`centre-${centre.reason}`);
            prepared = { secondary, moves: null };
        }
    }
    if (openingRequested && armyConcentration === true && prepared?.moves) {
        const concentrated = concentrateOpeningArmy({observation:state,membership,moves:prepared.moves,flag,
            limit:openingConcentrationLimit,startedAt:secondary.state.selection.startedAt,
            engagements,escort:escortPlan?.escort,pair:pairPlan,spacing:{creeps:state.creeps,terrainAt:getTerrainAt}});
        if (concentrated.moves) {
            openingConcentrationLimit=concentrated.limit;
            const mask=ids=>state.creeps.reduce((bits,c,i)=>bits|(ids.has(c.id)?1<<i:0),0);
            concentrationDiagnostic=[concentrated.limit,concentrated.diameter,mask(concentrated.held),mask(concentrated.scoutIds)];
            concentrationHoldIds=new Set([...concentrated.held,...concentrated.scoutIds]);
            // Counts and proposals retain their original preflight meaning;
            // admitted cells describe the final map after this additional gate.
            secondary={...secondary,diagnostic:{...secondary.diagnostic,travel:{...secondary.diagnostic.travel,
                actors:secondary.diagnostic.travel.actors.map(a=>concentrated.held.has(a.actorId)
                    ? {...a,admitted:null,holdReason:'group-hold'} : a)}}};
            if(centreTrace)centreTrace={...centreTrace,actors:centreTrace.actors.map(row=>
                concentrated.held.has(state.creeps[row[0]].id)?[row[0],4,row[2],0,row[4]]:row)};
            prepared={secondary,moves:concentrated.moves};
        } else {
            secondary=secondary.cancel(`concentration-${concentrated.reason}`);
            prepared={secondary,moves:null};openingCentreIds=null;
        }
    }
    if(!openingRequested || armyConcentration !== true || !prepared?.moves)openingConcentrationLimit=null;
    const locked = !raidRequested && !openingRequested && !wingsRequested && !rallyRequested && configuration.supportLockedEngagementExperiment === true
        ? planSupportLockedTick(state, membership, flag, supportLockedEngagement, {
            terrainAt: getTerrainAt, engagements, escort: escortPlan?.escort, pair: pairPlan,
            externalMoves: new Map([...(fallbackById?.fallbackById ?? []), ...(prepared?.moves ?? [])]),
        }) : null;
    if (locked) supportLockedEngagement = locked.state;
    const wings = wingsRequested ? planTwoWings(state, membership, twoWingState, {
        compatible: wingsCompatible, mode: configuration.twoWingMode, flag, engagements,
        search: pathFinder.searchPath, CostMatrix: pathFinder.CostMatrix, terrainAt: getTerrainAt,
        escort: escortPlan?.escort, pair: pairPlan,
        externalMoves: new Map([...(fallbackById?.fallbackById ?? []), ...(prepared?.moves ?? []), ...(locked?.moves ?? [])]),
    }) : null;
    if (wings) twoWingState = wings.state;
    const raid = raidRequested ? planFlagRaid(state, flagRaidState, {
        compatible: raidCompatible, earlyFlagPriority: configuration.raidEarlyFlagPriorityExperiment === true,
        groupTravelDetour: configuration.raidGroupTravelDetourExperiment === true,
        localGroup: configuration.raidLocalGroupExperiment === true,
        concentratedAssault: configuration.raidConcentratedAssaultExperiment === true,
        quietHealerRecovery: configuration.raidQuietHealerRecoveryExperiment === true,
        openingCohort: configuration.raidOpeningCohortExperiment === true,
        neutralCohortCaptureExperiment: configuration.neutralCohortCaptureExperiment === true,
        search: pathFinder.searchPath,
        CostMatrix: pathFinder.CostMatrix, terrainAt: getTerrainAt,
    }) : null;
    if (raid) flagRaidState = raid.state;
    const mapTick = logMapOnce(state.tick, observeMap);
    let objectiveDiagnostic = openingRequested ? openingDeploymentDiagnostic(secondary, state, membership) : secondary?.diagnostic;
    if(concentrationDiagnostic)objectiveDiagnostic={...objectiveDiagnostic,concentration:concentrationDiagnostic};
    if (openingRequested && configuration.openingJointProposalsExperiment === true)
        objectiveDiagnostic = {...objectiveDiagnostic,jointProposal:secondary.diagnostic.jointProposal ??
            [prepared && !prepared.moves ? 14 : 0,null]};
    if (configuration.openingRouteProbeExperiment === true && openingRequested) {
        const probe = probeOpeningRoute({state:openingRouteProbe,observation:state,membership,
            mission:secondary,moves:prepared?.moves,centreIds:openingCentreIds,
            diagnostic:objectiveDiagnostic,mapTick,compatible:openingCompatible,
            search:pathFinder.searchPath,CostMatrix:pathFinder.CostMatrix,
            prepareComparison:configuration.openingRouteAdoptionExperiment === true
                ? sample=>captureOpeningRouteAdoption({observation:state,membership,mission:secondary,
                    moves:prepared.moves,centreIds:openingCentreIds,diagnostic:objectiveDiagnostic,...sample,
                    spacing:{creeps:state.creeps,terrainAt:getTerrainAt},engagements,
                    escort:escortPlan?.escort,pair:pairPlan,unavailableIds}) : null});
        openingRouteProbe = probe.state;
        let adoptionTelemetry;
        if (configuration.openingRouteAdoptionExperiment === true) {
            const adopted=probe.comparison?.finish(probe.diagnostic);
            adoptionTelemetry=adopted?.telemetry??[0,null,null,null];
            if(adopted){
                secondary=adopted.mission;prepared={secondary,moves:adopted.moves};openingCentreIds=adopted.centreIds;
                objectiveDiagnostic=openingDeploymentDiagnostic(secondary,state,membership);
            }
        }
        objectiveDiagnostic = {...objectiveDiagnostic,probeEligibility:probe.eligibility};
        if (probe.diagnostic) objectiveDiagnostic = {...objectiveDiagnostic,routeProbe:probe.diagnostic};
        if (adoptionTelemetry) objectiveDiagnostic = {...objectiveDiagnostic,routeAdoption:adoptionTelemetry};
    }
    if (centreTrace) objectiveDiagnostic = {...objectiveDiagnostic,
        centreTrace: {...centreTrace,owned:openingCentreIds !== null,
            actors:openingCentreIds !== null?centreTrace.actors:[]}};
    if (secondary) secondaryObjective = secondary.state;
    logGameState(state, flag, objectiveDiagnostic, locked ? engagementDiagnostic(locked) : null, wings?.diagnostic, raid?.diagnostic);
    if (escortPlan?.transition) logHealerEscortDiagnostic({ tick: state.tick,
        phase: 'before-actions', ...escortPlan.transition, range: escortPlan.escort?.distance ?? null,
        targetId: null, returnCode: null });
    const ordinaryFlagTravel = !openingRequested && !raidRequested && !wingsRequested && !rallyRequested &&
        configuration.secondaryObjectiveExperiment !== true;
    const healingMoves = !raidRequested && damagedFriends.length > 1 ? new Set() : null;
    moveCreeps(myCreeps, enemies, flag, engagements, fallbackById?.fallbackById,
        escortPlan?.escort, escortPlan?.escort ? diagnostic => logHealerEscortDiagnostic({ tick: state.tick,
            phase: 'movement', reason: null, ...diagnostic }) : null, actionReporter, !openingRequested && scoutHoldExperiment,
        pairPlan, { creeps: state.creeps, terrainAt: getTerrainAt, flags, flagDefense: ordinaryFlagTravel, healingMoves,
            adaptiveTick: adaptivePositioning ? state.tick : null,
            healerRecovery: { tick: state.tick, history: healerRecoveryHistory,
                flagHistory: ordinaryFlagTravel ? healerFlagRecoveryHistory : undefined }
        }, secondary?.fallbackById, raid?.moves ?? prepared?.moves,
        raid ? 'flag-raid' : secondary?.movement?.kind, !raidRequested && !openingRequested && configuration.healerUsefulClosingExperiment === true
            ? { healModifier: closingHealModifier(flags) } : null, locked?.moves, openingCentreIds, concentrationHoldIds,
        configuration.combatApproachSupportExperiment === true, wings?.moves, contactCompatible,
        rallyHealers === true && contactCompatible && rally?.state.phase === 'holding' && rally.flag?.my === true,
        rangedScreen === true && contactCompatible);
    executeTactics(myCreeps, enemies, damagedFriends, actionReporter, state,
        raidCompatible && raid?.state.phase === 'active' && configuration.raidRangedFocusExperiment === true,
        raidCompatible && raid?.state.phase === 'active' && configuration.raidHealingRedistributionExperiment === true,
        !raidRequested, healingMoves, raidCompatible ? raid?.meleeFocus ?? null : null);
    const limitKind = state.tick === 1 ? 'first-tick' : 'ordinary-tick';
    const limitNs = state.tick === 1 ? arenaInfo.cpuTimeLimitFirstTick : arenaInfo.cpuTimeLimit;
    const elapsedNs = getCpuTime();
    logCpuEvidence({ elapsedNs, limitNs, limitKind });
    closeEvidenceTick();
}
