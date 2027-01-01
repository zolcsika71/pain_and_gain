// Scout allocation and scout holding remain disabled after their screening runs.
export const oneScoutFlagExperiment = false;
export const oneHealerEscortExperiment = true;
export const scoutHoldExperiment = false;
export const squadPairExperiment = false;
export const secondaryObjectiveExperiment = false;
export const healerUsefulClosingExperiment = false;
export const supportLockedEngagementExperiment = false;
export const openingDeploymentExperiment = false;
// One actor-level request comparison only; never supplies gameplay routes.
export const openingRouteProbeExperiment = false;
// Separate gameplay authority; requires opening deployment AND the probe.
export const openingRouteAdoptionExperiment = false;
// Route-backed joint proposals; incompatible with probe/adoption authority.
export const openingJointProposalsExperiment = false;
// Owned current-cell holds; requires opening deployment AND joint proposals.
export const openingHoldJointProposalsExperiment = false;
// First-gate observations from the existing centre scan; never drives movement.
export const openingCentreTraceExperiment = false;
// Unique progress matching from the existing centre scan; requires opening.
export const openingCentreCoordinationExperiment = false;
// Geometry-ranked rotating batches; requires opening, excludes coordination.
export const openingCentreRotationExperiment = false;
// Filter the whole opening army; excludes centre alternatives and probe/adoption.
export const openingArmyConcentrationExperiment = false;
// Ordinary pure-melee approaches only; shares the existing two-pause budget.
export const combatApproachSupportExperiment = false;
// Ordinary ranged movement only. One verified post-escape approach may wait.
export const adaptiveCombatPositioningExperiment = false;
// Two supported tactical wings; all other movement experiments must be off.
export const twoWingExperiment = false;
// Compact reforms travel slots before a lane-preserving contact approach.
export const twoWingMode = 'pincer';

// One early outer objective for the whole ordinary army; exclusive of movement experiments.
export const outerRallyExperiment = false;

// Supported adjacent ordinary approaches; no routes or changed healer decisions.
export const firstContactApproachExperiment = false;

// Healthy healer staging at an owned rally; requires both rally/contact options.
export const rallyHealerSupportExperiment = false;

// Supported ranged screening; requires the local first-contact option.
export const rangedScreenExperiment = false;

// Scout routes, active flag travel and selective supported contests; exclusive profile.
export const flagRaidExperiment = false;
// Current-range shared fire only; requires the compatible flag-raid profile.
export const raidRangedFocusExperiment = false;
// Bounded, return-aware pure-healer redistribution; requires flag raid.
export const raidHealingRedistributionExperiment = false;
// Pressure-aware scout flag ranking and retained-route checks; requires flag raid.
export const raidEarlyFlagPriorityExperiment = false;
// Bounded obstacle-aware supported group travel; requires compatible flag raid.
export const raidGroupTravelDetourExperiment = false;
// Local mixed quiet recovery or three supported melee allies against an isolated guard.
export const raidLocalGroupExperiment = false;

// One five-member assault after quartet rejection; requires raid/local-group/detour.
export const raidConcentratedAssaultExperiment = false;

// Quiet healing access for a disarmed healer; requires raid/local/detour/assault.
export const raidQuietHealerRecoveryExperiment = false;

// Observed birth support transfer; requires raid/local/detour/assault.
export const raidOpeningCohortExperiment = false;

// Private neutral capture authority; requires the original opening raid.
export const neutralCohortCaptureExperiment = false;
