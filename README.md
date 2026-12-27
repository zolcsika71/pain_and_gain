# Pain and Gain

Current status and next gameplay task: [project status](docs/project-status.md).

Foreground Codex development and real Test evaluation use the
[autonomous evaluation workflow](docs/architecture/arena-evaluation-workflow.md).
Create a canonical session directory, then run
`npm run arena:evaluate -- init /absolute/session /absolute/plan.json`;
resume with `npm run arena:evaluate -- status /absolute/session` and reconcile
the recorded operation before any client action. The finite controller retains
budgets, build/evidence bindings, client ownership and restoration; the active
Codex session supplies supported UI operation and engineering decisions.

Latest [inactive staged integration and rated review](docs/architecture/flag-raid-2026-10-28.md#safe-staged-approach--inactive-integration-and-rated-review-2026-10-30):
942 generated checks passed; one rated victory against Geodafence v5 at1624.
Live acceptance failed on eight ordinary-detour travel-buffer violations; staging
was unexercised in selected windows. Source restored, experiments remain off.
The subsequent [inactive threat-coordinate fix](docs/architecture/flag-raid-2026-10-28.md#enemy-threat-coordinates--inactive-correction-2026-10-30)
reads prototype-backed enemy positions explicitly:19 regressions fail before/pass
after and961 generated checks pass. Fresh live qualification remains outstanding.
Local reference material under `docs/examples/` is excluded from Git.

Synthetic storage-authority selection and bounded post-write v2 rollback are
documented in [the explicit authority contract](docs/architecture/replay-synthetic-authority.md).
These fixture-only commands do not activate production SQLite storage.

Screeps Arena code for the Pain and Gain arena. Armed creeps approach nearby enemies to reach weapon range; other movement falls back to the first ScoreFlag returned by the game API. Creeps use available attacks or healing against targets in range at the start of the tick.

## Layout

- `src/main.mjs` exports Arena's `loop()` entry point.
- `src/loop.js` orchestrates each tick.
- `src/arena/observe.js` reads flags, owned creeps, enemies, and damaged allies from the game API.
- `src/strategy/objectives.js` selects the first flag in the live loop; its [secondary-objective selector](docs/architecture/general-strategy-secondary-objectives-2026-10-16.md) is implemented but not activated.
- `src/strategy/secondary-objective-plan.js` connects existing squads and bounded route reports behind `secondaryObjectiveExperiment = false`; capture preserves ordinary movement priorities, while both capture and the [inactive supported-contest candidate](docs/architecture/supported-contest-objective-2026-10-16.md) use validated adjacent travel after whole-group priority/support checks. Centre safety references and shared24/4 query caps are retained.
- `src/strategy/opening-deployment.js` owns one initial neutral-flag mission behind `openingDeploymentExperiment = false`, using shared capture ranking/routes/cache and travel preflight. Its [integration contract](docs/architecture/opening-deployment-integration-2026-10-17.md) records limited earlier live partial departure and centre-support cancellation, not capture. The later [subset-scoped support correction](docs/architecture/objective-travel-support-scope-integration-2026-10-18.md) has generated validation only; all experiments remain off.
- `src/strategy/opening-centre-support.js` prepares supported local steps/owned holds for the two retained birth squads only during an active opening mission, after departing preflight and before the same movement pass. Its [inactive integration](docs/architecture/opening-centre-support-test-only-2026-10-17.md#current-inactive-runtime-integration) adds no switch, route budget or waiting allowance. Generated progress is verified; congestion, stationary healers and priority-release support limits remain. No live coordination benefit is established.
- `src/strategy/early-flag-priority.js` owns the separately disabled flag-raid ranking and cached-route pressure checks; `flag-raid.js` applies it only after existing admission and before the original route path.
- `src/strategy/opening-melee-cohort.js` owns the separately disabled birth support handoff: twelve army actors retain independent melee/ranged support before observed separation permits original assault admission. Its [neutral capture extension](docs/architecture/neutral-cohort-capture-contract-2026-11-17.md#scarcity-first-disabled-runtime-integration--2026-11-17) remains off and adds one bounded supported target with scarcity-first follower allocation.
- `src/strategy/supported-contest.js` checks isolated unarmed occupants, range3/range4 approach routes and one-step functioning heal access; capture handoff passes the unchanged selector in the original assignment lifecycle.
- `src/squads/membership.js` maintains stable match-local squad membership; the optional `src/squads/pair.js` planner uses it for one leader–follower pair.
- `src/debug/replay-evidence.js` emits versioned membership, action, and CPU evidence with per-tick coverage without feeding diagnostics back into gameplay.
- `src/arena/execute.js` issues movement and tactical actions for each owned creep.
- `src/tactics/` checks functioning body parts, chooses deterministic targets, selects movement, and selects compatible healing and combat actions.
- `src/tactics/healer-closing.js` promotes the tested useful-healing close behind `healerUsefulClosingExperiment = false`; ordinary holds alone may use a checked direct adjacent step, without changing healing selection or adding path searches.
- `src/debug/game-state.js` writes one JSON game-state snapshot per tick and one map snapshot per match before actions.
- `tools/replay-logs.js` manages map-linked console evidence and exact replay-score source retention with separate lifecycles.
- `tools/replay-analysis.js` reads explicitly selected managed log and scoring evidence and emits a deterministic read-only JSON report without changing review lifecycle state.
- [Native combat-frame correlation](docs/architecture/replay-analysis.md#native-combat-frame-correlation) uses `tools/replay-combat.js` offline to join attack and healing markers to pre-action occupants and subsequent observations.
- [Retained authenticated HTTP evidence](docs/architecture/replay-analysis.md#retained-authenticated-http-evidence) uses the same report with `--retrieval` to verify a pinned job, its immutable receipts and decoded bodies offline.
- `tools/historical-index.js` indexes up to eight explicitly selected replays using compact analysis and an ignored, input-fingerprinted cache.
- `tests/unit/` contains local decision and action regression tests;
  `tests/benchmarks/` contains bounded synthetic tooling benchmarks.
- `docs/architecture/`, `docs/decisions/`, and `docs/diagrams/` hold architecture notes, ADRs, and PlantUML diagrams.

Additional strategy, squad, state, and config modules can be added when they have behavior to own.

## Development

The [local consolidation record](docs/architecture/worktree-consolidation-2026-12-19.md)
describes the integrated qualified runtime, excluded private artifacts and the
pending migration to this directory. No publication or retirement is implied.

The matched generated pair first observed ownership of flag `n` at tick 15
with the feature enabled and tick 55 with it disabled. Birth and observations matched
through tick 11. Both owned all seven flags at tick 200. Each adapter completed
nine stages and resumed with zero stage dispatches.

Retain the private quiet-fixture result. The next local task is a matched
post-capture contact case for the attack-reduction tradeoff. Arena CPU and
competitive win rate remain unmeasured.
Results (local record) · Independent review (local record) · Checkpoint (local record).
Enabled adapter qualification (local record).
Retained window audits (local record).
Opening audit (local record).
Original audit refusal (local record).
Previous ordered qualification (local record).

Use one [local qualification batch](docs/architecture/arena-evaluation-workflow.md#local-development-cadence)
for the current candidate:

```sh
npm run qualify:cohort -- /absolute/new-output-directory
npm run qualify:cohort -- /absolute/another-new-directory --reuse /absolute/prior-output/receipt.json
npm run qualify:cohort -- /absolute/passing-output --record-review /absolute/review.json
```

The output parent must already exist at its canonical path, outside this repository.
The batch runs the two generated cohort test files and the build/syntax command
list from `npm run check` directly through Node (without npm lifecycle hooks), stops at
the first failure, and writes command logs, source/environment bindings, elapsed
times, `receipt.json` and `CHECKPOINT.md`. An intact passing receipt can skip child
commands when bindings match; source/environment changes run fresh checks, while
failed or tampered evidence is refused. Existing outputs are never overwritten.
Fresh execution puts child temporary files in the run's private `scratch/`.
Before any child runs, the launcher requires **100,176,160,768 available bytes**
on the output filesystem. This covers the 100 GB reserve, concurrent scratch,
both stages' logs and closeout. The fixed batch supplies its own estimates.
There is no command-line or environment override. A failed preflight records
the available, required and missing bytes in `receipt.json`. Check the output
volume and other writers before a new attempt. See the
[storage calculation and limits](docs/architecture/arena-evaluation-workflow.md#qualification-storage-admission)
and the [M2h reviewed estimates](docs/architecture/replay-storage-v3-m2h-readiness-design-2026-10-07.md#current-implementation-operation-and-blockers).
Use one output parent for related batches so the retention cap applies across
attempts. After recorded results have been independently reviewed, pass a
review JSON containing `approved: true`, `receiptSha256` (the SHA-256 of the
passing `receipt.json`), `reviewer`, and `summary`. Recording the review
disposes of owned scratch and keeps the receipt, logs and checkpoint for reuse.
This does not run matches, regenerate builds or activate a strategy. Test the batch
itself with `node --test tests/unit/qualify-opening-cohort.test.js`.

Run `node --test tests/unit/neutral-cohort-body-work.test.js` for the 36 generated work-observability checks. The pure [proof component](docs/architecture/neutral-cohort-capture-contract-2026-11-17.md#outsider-body-work-observability--generated-component-2026-11-17) requires original body-count key order and bound nominal parts; it rejects ambiguity and does not qualify a native match.

Run `node --test tests/unit/neutral-cohort-capture.test.js` under Node 24 for the 43 generated neutral lifecycle/scarcity and actual-loop configuration checks. This does not enable `neutralCohortCaptureExperiment`; native qualification remains separate.

Run `npm run test:cohort` for only the two gameplay test files
for the [observed birth handoff](docs/architecture/flag-raid-2026-10-28.md#observed-birth-support-handoff--inactive-local-integration-2026-11-13).
`raidOpeningCohortExperiment = false` requires raid/local-group/detour/assault.
It can assemble one remote melee through held donor support before fresh territory
allocation, then preserve the supported five-member force while two retained healers
cover the ranged army. The existing bounded fields and single movement pass remain.
Node24 qualification on a native-derived birth observes receiver coverage at4 and
cohort separation at6; eight older generated orientations retain contact coverage.
The [current amendment](docs/architecture/flag-raid-2026-10-28.md#single-remote-birth-assembly--inactive-local-correction-2026-11-14)
records the early territory cost and test receipts. For earlier enabled28baf4f3,
the retained normal125 stream and a derived initial refusal pass the isolated full
source reviewer. The [current refusal qualification](docs/architecture/flag-raid-2026-10-28.md#current665-initial-refusal--local-source-qualification-2026-11-15) qualifies exact665
only for neutral quiet initial refusal. [Current normal-cohort qualification](docs/architecture/flag-raid-2026-10-28.md#current665-normal-cohort--local-source-qualification-2026-11-15)
now verifies coverage4, clearance6 and48 bound observations, with healthy no-arrival
rejection. Other branch positives, native CPU, combat resolution and competitive
benefit remain pending.
The refusal trace exposes [ordinary fallback support loss](docs/architecture/replay-evidence-contract.md#initial-refusal-and-ordinary-support-boundary--local-evidence-2026-11-15)
among quiet, unowned actors. A [standalone quiet ranged revision](docs/architecture/flag-raid-2026-10-28.md#fallback-ranged-guard--rejected-local-revision-2026-11-15)
fixes that loss in the normal local trace, but is rejected: two partial-arrival
controls reveal a separate fresh-contest ownership boundary, while physical flag
occupancy falls 46.1%. The [eligible-first correction](docs/architecture/flag-raid-2026-10-28.md#eligible-first-support-proofs--inactive-integration-2026-11-15)
now admits the valid melee case at100/192. All18focused controls and92root cohort
tests plus build/syntax checks pass. The successor is integrated experimentally
with configuration unchanged and all raid switches off. Current initial-refusal125
now passes the full collector, twelve early commands/arrivals and five remaining
fault controls after a reviewed control-reachability correction; its original
failed wrapper is preserved. Normal-cohort qualification now also passes locally;
the [private health-abort amendment](docs/architecture/flag-raid-2026-10-28.md#health-abort-recovery-and-support-gap--local-evidence-2026-11-15)
now validates source-proved release progress without changing the old rule. A new
read-only diagnosis reproduces support loss after health retirement and normal
expiry. The [ownership-response comparison](docs/architecture/flag-raid-2026-10-28.md#ownership-response--local-pass-persistent-health-cost-2026-11-15)
passes four matched worlds and 16 new controls, reusing the unchanged 29 checks.
Normal ownership proxies tie; health reaches five flags versus seven despite zero
candidate support loss. The candidate remains private and root source stays off.
The [certified mixed-healer hold](docs/architecture/flag-raid-2026-10-28.md#certified-mixed-healer-hold--private-local-pass-2026-11-16) now passes both cycle phases,
five frozen commands and26 affected controls. Normal ownership proxies are unchanged;
health improves283→362 area,1055→1292 weighted rate-time and5→6 flags with zero
support failures. Its [supported full-source qualification](docs/architecture/flag-raid-2026-10-28.md#certified-hold-source-collector--supported-local-qualification-2026-11-16)
now passes both retained125 paths and five rejection controls across reviewed
scopes, preserving two earlier evaluator failures. The [portable primary](docs/architecture/flag-raid-2026-10-28.md#portable-hold-primary--useful-continuation-failed-2026-11-16)
exercises a safe hold but fails continuation under fixed-neutral flag occupancy.
The [all-actor ownership successor](docs/architecture/flag-raid-2026-10-28.md#owned-portable-hold--useful-continuation-failed-2026-11-16)
now releases that pin but still FAILS useful continuation: bow1 targets far on49
steps but never improves range36 by65. A separately reviewed audit-only correction
fixes our no-pair diagnostic/owner classification error; the failed primary and
exact128 calls remain preserved, with no planner rerun. Next is captured25/26
field/rank attribution before any new policy. No root port; rootEC7/off and native
authority exhausted. Native CPU/competitive benefit remain unknown.

Run `node --test tests/unit/quiet-healer-recovery.test.js` with Node24 for
[disabled quiet healer recovery](docs/architecture/flag-raid-2026-10-28.md#quiet-disarmed-healer-recovery--inactive-experiment-2026-11-11).
`raidQuietHealerRecoveryExperiment` defaults to false and requires the raid,
local-group, detour and assault options. An idle, healthy healer with no dependants
may use the existing bounded route to reach an injured teammate with no active
HEAL parts. Local healing access is not resolved recovery or competitive benefit.

Run `node --test tests/unit/concurrent-rendezvous.test.js` with Node24 for the
[disabled concurrent recruitment integration](docs/architecture/flag-raid-2026-10-28.md#concurrent-remote-recruitment--inactive-local-qualification-2026-11-10).
Generated tests cover optional route refusal, shared budgets, independent support,
observed coverage and ordinary-escape preemption. No native benefit is implied.

Run `node --test tests/unit/buffered-healer-support.test.js` with Node24 for the
[disabled buffered healer escape correction](docs/architecture/flag-raid-2026-10-28.md#buffered-healer-escape-support--inactive-correction-2026-11-10).
Invented cases check original escape separation, final ally proposals, independent
support, reservations, urgent fallback and pair ownership. Local support is not
resolved healing, native CPU or competitive benefit.

Run `node --test tests/unit/relief-preparation.test.js` with Node24 for the disabled
[observed-support relief handoff](docs/architecture/flag-raid-2026-10-28.md#mixed-support-relief-handoff--inactive-preparation-2026-11-08).
The21 generated checks cover approach/peel support, actor loss, malformed scout
bindings, disabled behavior and bounded public work. Local contact is not native combat.
Run `node --test tests/unit/relief-clearance.test.js` for23 additional clearance
scenarios covering observed progress, partial/failed arrivals, assembly priority,
guard/escort eligibility and bounded work. The correction remains disabled;
these local checks do not establish native combat performance.

Run `node --test tests/unit/assault-staging-dependencies.test.js` with Node24 for
[dependency-aware five-member staging](docs/architecture/flag-raid-2026-10-28.md#dependency-aware-five-member-staging--inactive-correction-2026-11-08).
It covers outside support bands, partial/failed arrivals, board edges and bounded
preprocessing. The feature remains disabled; local contact is not native combat.

Run `node --test tests/unit/supported-rendezvous.test.js` with Node24 for the disabled
[supported subgroup rendezvous](docs/architecture/flag-raid-2026-10-28.md#supported-subgroup-rendezvous--inactive-preparation-2026-11-08):
observed healer handoff, independent failed moves, dependency/health/flag exclusions,
state binding and actual tick-loop ownership. Supplied arrivals and contact
opportunities do not establish native combat or score benefit.

Run `node --test tests/unit/assault-travel-coordination.test.js` for the disabled
[assault travel guard](docs/architecture/flag-raid-2026-10-28.md#assault-support-during-ordinary-travel--inactive-correction-2026-11-08).
Generated movement and attack-call opportunities do not establish native combat
or scoring benefit.

Run `node --test tests/unit/assault-record-audit.test.js` with Node24 for the
[partial five-member public-record checks](docs/architecture/replay-evidence-contract.md#assault-public-record-checks).
This offline library has no native acceptance or source registration authority.

Run `node --test tests/unit/concentrated-assault.test.js tests/unit/concentrated-assault-flow.test.js`
with Node24 for the [disabled five-member assault integration](docs/architecture/flag-raid-2026-10-28.md#concentrated-assault--inactive-raid-integration-2026-11-06).
The policy lives in `src/strategy/concentrated-assault.js`; its separate option,
raid, local-group and detour switches remain false. Generated checks exercise
assembly ownership, supported contact/withdrawal, focused melee calls and explicit
raid fallback through the real tick loop. Supplied HP, arrivals and ownership are
not resolved combat or evidence of a win.
Run `node --test tests/unit/concentrated-assault-dependents.test.js` for the
injured-outside-ally admission/withdrawal regressions and negative controls.
Run `node --test tests/unit/assault-regroup.test.js` for the
[four-melee preparation](docs/architecture/flag-raid-2026-10-28.md#four-melee-assault-preparation--inactive-correction-2026-11-06)
regressions: bounded quiet gathering, original assault admission, failed arrivals,
support exclusions, spent attempts and quartet fallback. All raid options stay off.
Run `node --test tests/unit/assembly-connectivity.test.js tests/unit/assault-regroup.test.js`
for [remote melee gathering](docs/architecture/flag-raid-2026-10-28.md#remote-melee-assembly-route--inactive-correction-2026-11-08):
out-of-window safe detours, cell budgets, independent BFS route checks and real-loop
movement outcomes. These generated checks do not establish match performance.
Run `node --test tests/unit/assault-approach-gather.test.js` for
[quiet assault gathering](docs/architecture/flag-raid-2026-10-28.md#quiet-assault-approach-gathering--inactive-correction-2026-11-08):
support-preserving compaction, observed healer handoff, partial arrivals, state
binding and unchanged deadlines. The current repository partial audit still rejects it. The isolated
[b97eb610 full-review qualification](docs/architecture/flag-raid-2026-10-28.md#prepared-assault--exact-source-collector-qualification-2026-11-08)
covers the exact combined Test profile; its live request remains unapproved.
Run `node --test tests/unit/assault-contact-alignment.test.js` for
[diagonal contact alignment](docs/architecture/flag-raid-2026-10-28.md#diagonal-assault-contact-alignment--inactive-correction-2026-11-08):
same-range healer steps, four-melee contact opportunities, partial arrivals,
injured healing access and unchanged work/deadline limits. These are generated
movement checks; the policy remains disabled and match benefit is unproven.
Run `node --test tests/unit/assault-preparation.test.js` for
[quiet preparation before distant assault](docs/architecture/flag-raid-2026-10-28.md#quiet-preparation-before-distant-assault--inactive-correction-2026-11-08):
five-member staging, observed range24 admission, support/ownership exclusions,
nearby assembly compatibility and unchanged attack/withdrawal clocks. No gate is enabled.

Run `node --test tests/unit/contest-capacity-report.test.js` with Node24 for the
[offline contest capacity screen](docs/architecture/replay-analysis.md#contest-capacity-screen).
`node tools/contest-capacity-report.js <reviewed-snapshot.json>` prints a necessary
strength-condition report for one explicitly supplied, already reviewed intact
`game-state` snapshot. It neither retrieves evidence nor grants replay-read
authority. A reported force is not a safe attack or a predicted win.

Run `node --test tests/unit/quiet-ranged-defense.test.js tests/unit/flag-raid.test.js`
with Node24 for [quiet ranged defense](docs/architecture/flag-raid-2026-10-28.md#quiet-ranged-defense--inactive-correction-2026-11-05).
It checks safe hold-only continuation, fixed expiry and release before unfavorable
contact. Generated results do not establish retained score or a win.

Run `node --test tests/unit/melee-flag-retention.test.js tests/unit/flag-arrival-report.test.js`
with Node24 for [income-critical melee flag retention](docs/architecture/flag-raid-2026-10-28.md#income-critical-melee-flag-retention--inactive-correction-2026-11-05).
It checks occupied, supported holds after defense expiry and immediate release
when retention conditions fail. Generated holds do not establish match benefit.

Run `node --test tests/unit/melee-staging-reachability.test.js` with Node24 for
[reachable melee staging waypoints](docs/architecture/flag-raid-2026-10-28.md#reachable-staging-waypoint--inactive-correction-2026-11-05).
It checks disconnected field components, support, fixed clocks and occupied
progress boundaries. Supplied journeys are not proof of capture or match benefit.

Run `node --test tests/unit/melee-guard-departure.test.js` with Node24 for
[vacated-flag continuation](docs/architecture/flag-raid-2026-10-28.md#departing-melee-guard--inactive-correction-2026-11-05).
An admitted contest keeps its objective when its sole melee guard leaves the
guard area. Supplied movement/ownership checks arrival, not real capture or wins.

Run `node --test tests/unit/melee-staging-passage.test.js` with Node24 for
[melee staging passage](docs/architecture/flag-raid-2026-10-28.md#melee-staging-passage--inactive-correction-2026-11-05).
Invented narrow passages check support, vacancies, clocks and current attack calls.
Supplied movement and frozen opponents do not establish damage, capture or wins.

Run `node --test tests/unit/local-melee-staging.test.js` with Node24 for
[distant melee staging](docs/architecture/flag-raid-2026-10-28.md#distant-melee-staging--inactive-correction-2026-11-05).
It checks safe travel before combat admission and unchanged clocks. Its original
passage stall motivates the correction above; neither is a demonstrated match gain.

Run `node --test tests/unit/melee-guard-approach.test.js` with Node24 for
[supported melee approach](docs/architecture/flag-raid-2026-10-28.md#supported-melee-approach--inactive-correction-2026-11-05).
Wall/traffic journeys must reach current attack range; supplied movement and
scheduled attack calls are not proof of damage, capture or victory.

Run `node --test tests/unit/quiet-melee-regroup.test.js` with Node24 for
[quiet melee regrouping](docs/architecture/flag-raid-2026-10-28.md#quiet-melee-regrouping--inactive-correction-2026-11-05).
It checks assembly from idle raid ownership and existing contest handoff;
supplied movement does not establish contact, capture or competitive benefit.

Run `node --test tests/unit/local-melee-recovery.test.js` with Node24 for the
[inactive local melee recovery](docs/architecture/flag-raid-2026-10-28.md#local-melee-recovery--inactive-integration-2026-11-04).
After existing choices fail, an already-supported healer/three-melee quartet may
approach one isolated melee flag guard. Supplied movement checks attack access;
damage, capture, survival and wins require live evaluation. Gates remain off.
Run `node --test tests/unit/local-melee-disarm.test.js` for the
[disarmed-blocker continuation](docs/architecture/flag-raid-2026-10-28.md#disarmed-guard-continuation--inactive-correction-2026-11-04),
including configured-loop attacks and explicitly supplied death/capture observations.
Run `node --test tests/unit/local-melee-three-point.test.js` for the
[guarded three-point recovery tier](docs/architecture/flag-raid-2026-10-28.md#guarded-three-point-melee-recovery--inactive-correction-2026-11-05).
Higher-value melee choices retain priority; the same support, isolation,
projected strength and fixed clocks apply. Match benefit remains unproven.

Run `node tools/flag-arrival-report.js /absolute/normalized-input.json` for the
[read-only arrival report](docs/architecture/replay-analysis.md#flag-arrival-report-for-reviewed-frames).
It measures reviewed group episodes, stalls, arrival and ownership intervals;
input reduction must preserve coverage and source identity. Its generated checks
are `node --test tests/unit/flag-arrival-report.test.js`.

Run `node --test tests/unit/owned-arrival.test.js` with Node24 for the
[quiet owned-target arrival correction](docs/architecture/flag-raid-2026-10-28.md#quiet-owned-target-arrival--inactive-correction-2026-11-04).
It checks supplied movement, support, clocks and configured-loop progress;
experimental gates remain off and competitive improvement is unproven.

Run `node --test tests/unit/group-detour-index-barrier.test.js` with Node24 for
the [indexed detour barrier](docs/architecture/flag-raid-2026-10-28.md#indexed-occupied-member-barrier--inactive-optimization-2026-11-04).
It checks generated field equivalence and construction counts, not Arena CPU.

The [local mixed-group fallback](docs/architecture/flag-raid-2026-10-28.md#local-supported-mixed-quartet--inactive-integration-2026-11-01)
keeps a healer, two ranged units and their supported melee ally together when no
original three-ranged group qualifies. `raidLocalGroupExperiment` remains false.
Run `node --test tests/unit/local-flag-group.test.js tests/unit/local-flag-group-runtime.test.js tests/unit/local-flag-group-public.test.js`
with Node24 for its controller, configured-loop and generated public-evidence
regressions. The [public checks](docs/architecture/flag-raid-2026-10-28.md#mixed-group-public-evidence--generated-qualification-2026-11-01)
read emitted snapshots/actions without private planner state. Full live audit,
Arena CPU and competitive benefit are not yet qualified.

Run `node --test tests/unit/mixed-clock-middle.test.js` for the generated late
mixed-clock fixture and tick-150/151 boundary regression. Its supplied ownership
and displacement are not an engine; see the [full middle qualification](docs/architecture/flag-raid-2026-10-28.md#mixed-clock-late-middle-boundary--generated-qualification-2026-11-04).

Run `npm run test:arena-evaluation` for the evaluation controller, adapter and
optional CPU-comparison gates, including bounded diagnostic middle-window tests.
It also includes public opening-cohort marker/liveness checks and fail-closed exercise
counter bindings. These libraries do not register a source or grant native acceptance;
see the [current qualification boundary](docs/architecture/arena-evaluation-workflow.md#opening-cohort-qualification-boundary--2026-11-13).
Run `node --test --test-reporter=tap tests/unit/opening-assembly-audit.test.js`
for the new exact28b public assembly schema/liveness vectors. These are partial
checks; [source/common collector qualification and remaining branches](docs/architecture/replay-evidence-contract.md#single-remote-full-reviewer--supported-local-qualification-2026-11-15)
remain separate and no native authority follows.
Python audit commands and generated-frame checks
are listed in the [workflow verification](docs/architecture/arena-evaluation-workflow.md#verification).

The [shared melee passage](docs/architecture/flag-raid-2026-10-28.md#shared-melee-passage--inactive-integration-2026-10-30)
resolves the generated formation pocket at tick39 in all eight orientations and
the real loop.774 generated checks pass with bounded work and independent support.
It remains behind the existing default-off raid/group-detour gates. No new live
match or Arena CPU benefit is established; see the contract for trial preparation.

The [same-goal pocket assessment](docs/architecture/flag-raid-2026-10-28.md#same-goal-pocket-assessment--generated-only-2026-10-30)
adds nine generated safety/transport checks and a repeatable formation stall.
Three local candidates failed arrival; runtime remains unchanged. The next
correction must route the supported formation through a shared obstacle passage.

The [supported travel alignment correction](docs/architecture/flag-raid-2026-10-28.md#supported-travel-alignment--inactive-correction-2026-10-30)
breaks equal-route ties toward the selected flag for supported travellers.522
generated checks pass; searches, support proofs and default-off settings remain
unchanged. It improves declared capture journeys, not arbitrary formation routing.
A fresh Test won at1787;200 selected ticks passed safety/coverage checks and all14
friends stayed healthy through150. Same-goal reversals and late losses remain;
the different map/side prevent a causal comparison. Original source restored.

The [quiet melee travel correction](docs/architecture/flag-raid-2026-10-28.md#quiet-melee-travel-support--inactive-integration-2026-10-30)
preserves existing range-three healing access during safe flag travel.657 generated
checks and33 independent audit checks pass. Its fresh Test won against Geodafence
v5 at1754; all14 units remained healthy through150, and200 selected ticks passed
observable checks. The experiment remains off; later losses and backtracking
remain, and the different map/side prevent a causal comparison with the prior win.

The [paired-retreat integration](docs/architecture/flag-raid-2026-10-28.md#paired-retreat--inactive-runtime-integration-2026-10-30)
reuses ordinary raid escape candidates to preserve one supported fighter/healer
pair across independent move/stay outcomes. It remains behind the default-off
flag raid profile.615 generated checks and40 synthetic audit checks pass. One
[fresh Test-mode match](docs/architecture/flag-raid-2026-10-28.md#paired-retreat--client-review-2026-10-30)
won against Geodafence v5 at1713;200 selected ticks pass observable checks.
This establishes exercised behavior, not causal benefit or Advanced readiness.

The [scout-route claim correction](docs/architecture/flag-raid-2026-10-28.md#scout-route-claims--inactive-correction-2026-10-29)
keeps failed scout routes from excluding reachable army objectives.480 focused
checks are accepted, including19 new cases and fresh/cached route controls.
Distance-only delayed recruitment remains test-only; it worsens a pressure case.
The correction remains inactive. A user-approved [Rozzel v19 client test](docs/architecture/flag-raid-2026-10-28.md#scout-route-client-review--rozzel-victory-2026-10-29)
won at1087;200 selected ticks pass observable checks, CPU64.17/100ms, final income25/0.
Original source/inactive trial files are restored and the one-start budget is closed.
The specific fallback benefit and performance against zGeneral remain unproved.
A [generated arrival-clearance assessment](docs/architecture/flag-raid-2026-10-28.md#arrival-clearance-assessment--generated-only-2026-10-29)
adds16 passing checks and rejects blanket healer-first/front-first reordering.
The four-tick corner queue remains a targeted movement problem; runtime is unchanged.
A [test-only shared-exit reservation](docs/architecture/flag-raid-2026-10-28.md#shared-exit-reservation--rejected-generated-candidate-2026-10-29)
also worsens whole-group deadline progress despite freeing the healer first.
All26 focused checks pass; the candidate is rejected and runtime stays unchanged.
The subsequent [inactive rear-waypoint correction](docs/architecture/flag-raid-2026-10-28.md#whole-group-rear-waypoint--inactive-correction-2026-10-29)
anchors the shared route to the member farthest from the goal on its distance field.
All574 generated checks pass, including32 new cases; the corner reaches defense
inside its original deadline. A subsequent [Rozzel v19 test](docs/architecture/flag-raid-2026-10-28.md#rear-waypoint-client-review--one-start-completed-2026-10-29)
won at1286; all200 selected ticks pass observable checks, CPU52.64/100ms, final
income20/5 with all14 friends alive. Source restored inactive; budget closed.
The [inactive assembly passage correction](docs/architecture/flag-raid-2026-10-28.md#quiet-assembly-passage--inactive-correction-2026-10-29)
routes outside guns around a declared wall to vacant healer-support cells while
holding the healer and supported members.615 generated runtime checks and97
synthetic audit checks pass; the configured loop assembles at5. Fixed clocks,
safety and work limits remain. This new build has not been tested in Arena.
No causal waypoint benefit or zGeneral result is established.
A subsequent [assembly client test](docs/architecture/flag-raid-2026-10-28.md#quiet-assembly-client-review--one-start-completed-2026-10-29)
wins1109 versus Rozzel v19. All200 selected ticks pass; CPU69.78/100ms. Four
assembly steps arrive and travel begins52, but none requires a wall-escape step.
Final income25/0; three friendly losses occur in the unreviewed middle. Original
source restored inactive; budget closed. A subsequent [generated window-fit assessment](docs/architecture/flag-raid-2026-10-28.md#bounded-travel-window--rejected-generated-candidates-2026-10-29)
passes 37 checks but rejects runtime promotion: fitting within 1,600 cells delays
some arrivals, and stall-gated fitting does not clear the declared blockage.
Runtime and build remain unchanged; this is no new live qualification.
The [exhaustive step assessment](docs/architecture/flag-raid-2026-10-28.md#supported-step-feasibility--generated-assessment-2026-10-29)
passes 25 new checks: 44 safe moving assignments exist at the declared blockage,
but none advances toward the flag. One supplied clearance step permits progress
then stalls again; mover ordering or a one-off nudge is not a complete fix.
The [inactive preparatory-route integration](docs/architecture/flag-raid-2026-10-28.md#preparatory-route--inactive-runtime-integration-2026-10-29)
now handles oversized quiet travel within the existing limits. 740 generated
checks and 109 audit checks pass; actual configured loops capture/defend at42
and release90. The retained episode reaches defense82 before83 in eight
orientations. Another wall still fails earlier; no Arena CPU/gameplay benefit
is established. All experiments remain off, with existing escort unchanged.
Its separate [client qualification](docs/architecture/flag-raid-2026-10-28.md#preparatory-route-client-review--one-start-completed-2026-10-29)
wins1034 against Rozzel v19:200 selected ticks pass,17 fitted-window ticks produce
63 observed arrivals, and all seven flags are owned by84. All14 friendly units
are healthy in both reviewed windows; CPU60.52/100ms. Original source restored,
trial inactive, budget closed. No causal improvement or zGeneral claim.
A subsequent [generated wall witness](docs/architecture/flag-raid-2026-10-28.md#adverse-wall-feasibility--generated-witness-2026-10-29)
proves a supported41-step route can reach defense82 before deadline83;11 new
checks pass across eight orientations. Runtime still stalls on that wall and is
unchanged. The next target is bounded coordinated clearance, not a longer timer.
The subsequent [test-only clearance candidate](docs/architecture/flag-raid-2026-10-28.md#coordinated-clearance--test-only-candidate-2026-10-29)
selects a successful wall route in all eight orientations: capture82/defense83.
54 distinct checks are accepted; baffle/plain timing and moving assembly are
preserved. Two fitted-field traversals stay within overall caps but require new
branch accounting/auditor qualification before runtime integration. No activation.
The subsequent [inactive clearance integration](docs/architecture/flag-raid-2026-10-28.md#coordinated-clearance--inactive-runtime-integration-2026-10-29)
now passes824 generated checks and116 audit checks. Configured wall cases defend43
and release91 in all eight orientations, with unchanged clocks and safety caps.
The former one-field sub-limit is versioned to two fields/eight waypoint checks;
all switches remain off. Earlier qualifications stay historical. No new client
match or Arena CPU/gameplay benefit is claimed.

The [inactive strict-goal fallback](docs/architecture/flag-raid-2026-10-28.md#strict-goal-progress-fallback--inactive-integration-2026-10-30)
now permits bounded goal-field progress only when no ordinary waypoint step is
legal. The generated north mission defends83/releases131 without extending its
clock;869 focused checks and build/check pass. Safety/support/work limits remain,
all switches stay off. Its [completed Rozzel v19 client test](docs/architecture/flag-raid-2026-10-28.md#strict-goal-progress-client-qualification--2026-10-30)
won at1213; all200 selected ticks passed observable checks, ordinary CPU41.58/100ms.
The group entered defense82 before deadline84. Private fallback benefit and zGeneral
performance remain unproved. The subsequent [scout escape assessment](docs/architecture/flag-raid-2026-10-28.md#scout-border-escape--rejected-generated-alternatives-2026-10-30)
rejects two test-only ranking/buffer alternatives:28 generated checks pass, but
neither delays exposure in the declared pursuit controls. Runtime stays unchanged.
A [pre-capture return-gate comparison](docs/architecture/flag-raid-2026-10-28.md#pre-capture-escape-admission--rejected-generated-gate-2026-10-30)
also rejects the proposed gate:35 unique generated checks show lost territory
without delayed exposure in the declared controls. The current capture policy remains.

The [quiet-objective arrival correction](docs/architecture/flag-raid-2026-10-28.md#quiet-objective-arrival-budget--inactive-correction-2026-10-29)
rejects new quiet groups that cannot reach their flag's local area within the
existing48-tick budget.461 focused checks are accepted, including23 new cases;
ordinary army movement remains available. Blind outer-first ranking is rejected.
The correction remains inactive and has no new live-performance evidence.


The [army-field optimization and client review](docs/architecture/flag-raid-2026-10-28.md#army-field--numeric-expansion-and-rejected-cell-reuse-2026-10-29)
pass438 focused checks and261 exact generated comparisons. One fresh test loses
at1659 but all200 selected ticks pass observable checks, with ordinary CPU
59.13/100ms below80%. Late income still loses12/13. Sources restored inactive;
no causal CPU or gameplay benefit is inferred from one different-map game.


The [plateau-clearance correction and client test](docs/architecture/flag-raid-2026-10-28.md#goal-directed-plateau-clearance--correction-and-client-review-2026-10-29)
pass154 focused generated checks but fail live CPU acceptance: defeat1910,
81.77/100ms at tick50 exceeds the80% stop. The group travels until its deadline;
late income still loses12/13. Source restored, experiments inactive, budget closed.


The [optimized-detour client test](docs/architecture/flag-raid-2026-10-28.md#numeric-detour--client-cpu-review-2026-10-29)
finished in defeat1953. All200 selected ticks pass observable checks; ordinary CPU
peaks67.08/100ms, below the80% stop. Detours run58 ticks with204 observed arrivals,
but late income remains12/13. Original source restored, experiment inactive and
one-start budget closed; no causal CPU or gameplay benefit established.

The [inactive numeric detour expansion](docs/architecture/flag-raid-2026-10-28.md#group-detour--numeric-field-expansion-inactive-2026-10-29)
removes per-node/edge coordinate objects while preserving exact decisions and
work counters across517 generated comparisons.120 focused checks and build/check
pass. Local Node maximum-field median falls18.7%; this is not Arena CPU proof.
The prior live CPU rejection remains retained. No activation or new match occurred.

The [group-detour client-test preparation](docs/architecture/flag-raid-2026-10-28.md#group-detour--audit-and-client-test-preparation-2026-10-29)
passes 76 focused audit checks and 12 package checks. It pins one new game against
zGeneral v37, with the new work diagnostics added to the existing safety auditor.
The separately completed [client review](docs/architecture/flag-raid-2026-10-28.md#group-detour--client-review-and-cpu-stop-2026-10-29)
ended in defeat at1931. Detours ran on61 opening ticks with235 observed group
arrivals, but ordinary CPU breached the80% stop at10/17 (peak86.74/100ms).
Both selected windows are complete; overall acceptance fails the CPU gate.
Late income remains12/13 with no movement. Original source restored, experiment
inactive and one-start budget closed; no retry or live benefit established.

The [inactive group-detour integration](docs/architecture/flag-raid-2026-10-28.md#bounded-group-detour--inactive-runtime-integration-2026-10-29)
adds `raidGroupTravelDetourExperiment = false`, requiring compatible flag raid.
The shared runtime policy preserves support, priority cancellation and lifecycle
limits, with explicit local-field accounting and no extra native searches.
484 generated checks across nine files pass, including 68 integration
checks; build/check passes. No activation, match or live benefit is established.

The [test-only group detour candidate](docs/architecture/flag-raid-2026-10-28.md#bounded-group-detour--test-only-candidate-2026-10-29)
passes 32 generated checks. A bounded local field and shared waypoint take the
generated group around finite walls and occupancy barriers, reaching the flag at
tick 35 under supplied arrivals. Support, pressure and original lifecycle gates
remain enforced. This is not runtime integration or live benefit; the experiment
and build remain unchanged.

The [generated group-stall assessment](docs/architecture/flag-raid-2026-10-28.md#group-travel-stall--generated-discrimination-2026-10-29)
passes16 mirrored real-loop cases. Terrain, occupancy and travel pressure can each
produce the observed zero-pair-check signature; support-constrained gun steps differ.
A safe generated detour exposes the documented monotonic-routing limitation,
without establishing the live cause. Runtime and safeguards remain unchanged;
no new match or activation occurred.

The [inactive scout retention correction](docs/architecture/flag-raid-2026-10-28.md#occupied-scout-flag-retention--inactive-correction-2026-10-29)
keeps a scout on an owned flag against an adjacent mobile unarmed challenger only
with the wider armed-threat buffer. Escape stays first; capture travel resumes
when the condition clears. 16 new and296 caller checks pass after10 reproduced
failures; build/check passes. No activation, matches or live benefit is established.
Its separate [client test](docs/architecture/flag-raid-2026-10-28.md#occupied-scout-flag-retention--client-review-2026-10-29)
ended in defeat at1930. All200 reviewed ticks pass observable checks, but the new
retention condition occurs zero times. Late income remains12 versus13 with no
movement. Source restored, experiment inactive, one-start budget closed; no benefit established.

The [bounded healing runtime integration](docs/architecture/flag-raid-2026-10-28.md#bounded-healing--inactive-runtime-integration-2026-10-28)
is behind `raidHealingRedistributionExperiment = false`, requiring compatible
active flag raid. It redistributes only pure healers, uses actual return codes,
and preserves baseline protection floors and mixed-body combat. 36 new generated
checks and 327 caller checks pass; maximum work is 87 assignments/3 solves,
42 eligibility probes/196 exposure checks once, and zero searches. Build/check
passes. This remains inactive. Its [independent replay-audit preparation](docs/architecture/flag-raid-2026-10-28.md#bounded-healing--replay-audit-preparation-2026-10-28)
passes 46 focused cases on seven generated real-loop transports. The separate
[one-start client review](docs/architecture/flag-raid-2026-10-28.md#bounded-healing--client-review-2026-10-28)
ended in defeat at1728 against zGeneral v37. All200 selected ticks passed observable
checks; redistribution changed zero choices, so no benefit is established. Peak
ordinary CPU was52.59/100ms; late income remained12 versus13 with all14 friends
alive. Original source and inactive trial files restored; the budget is closed.
Earlier generated results retain their original scope.

The [inactive early-flag runtime integration](docs/architecture/flag-raid-2026-10-28.md#early-flag-priority--inactive-runtime-integration-2026-10-29)
is behind `raidEarlyFlagPriorityExperiment = false`, requiring compatible flag raid.
It preserves the qualified ranking and cached-pressure guard in one runtime module.
784 generated checks across18 files pass, including40 real-configuration checks;
disconnected wiring fails nine controls. Build/check passes. All experimental
switches remain off except existing escort; no client match or live benefit is claimed.

The [two-arm client comparison preparation](docs/architecture/flag-raid-2026-10-28.md#early-flag-priority--two-arm-client-comparison-preparation-2026-10-29)
pins baseline and early-flag-policy builds with identical movement, healing and escort.
At most two new matches are specified, A then B; no activation or match occurred.
26 offline preparation checks pass; qualified runtime/auditor suites are reused.
Existing logs cannot prove private ranking causes, and one game per arm cannot establish superiority.

The [two-arm client review](docs/architecture/flag-raid-2026-10-28.md#early-flag-priority--two-arm-client-review-2026-10-29)
completed both starts: baseline defeat at1874, early-flag policy defeat at1587.
All400 selected ticks pass observable safety checks; both move12 army units by10.
Maps/player sides differ, so this does not establish a causal policy regression
or benefit. Territory income remains inadequate. Original source restored;
experiment inactive and the two-match budget closed.

The [cached-route pressure correction](docs/architecture/flag-raid-2026-10-28.md#early-flag-priority--cached-route-pressure-correction-2026-10-29)
passes67 generated checks after six reproduced failures. An eligible cached flag
can switch to the nearest eligible alternative only when its pressure bounds
improve without worsening another target. Quiet/value-only changes retain the
cache; refresh, three-stall release and two-query limits remain. Earlier recovery
270/252 and recapture252/252 scores persist. Candidate stays test-only; runtime unchanged.

The [test-only pressure guard](docs/architecture/flag-raid-2026-10-28.md#early-flag-priority--test-only-pressure-guard-2026-10-29)
passes55 affected checks, with seven failures reproduced before correction. New
flag detours fall back to nearest-safe ranking when they worsen a local healing
shortfall; shared-healer capacity is handled conservatively. Pressure cases now
match baseline, while supplied quiet recovery scores remain270 versus252 and
recapture scores252 versus252. Runtime remains unchanged; no live benefit is claimed.

The [combat-pressure assessment](docs/architecture/flag-raid-2026-10-28.md#early-flag-priority--combat-pressure-assessment-2026-10-29)
passes11 generated checks but rejects promotion of the current ranking candidate.
Its extra1 point/tick trades three healers' accepted capacity216 for162. Against
declared180 ranged damage, baseline covers each target while the candidate leaves
18 uncovered; concentrated pressure leaves78 versus48. These are tactical capacity
bounds, not engine damage or casualties. Runtime and the test-only policy are unchanged.

The [group-stall recovery evaluation](docs/architecture/flag-raid-2026-10-28.md#early-flag-priority--group-stall-recovery-evaluation-2026-10-29)
passes18 full-army checks. Eight new paired cases cover both scouts, complete or
partial group non-arrival, mirrored positions and enemy recapture. Supplied32-tick
scores improve270 versus252 without recapture, and match252 versus252 with it.
The gain also lowers nominal healing capacity162 versus216; no resolved-combat
safety benefit is established. The candidate remains test-only; runtime unchanged.

The [team-aware test-only correction](docs/architecture/flag-raid-2026-10-28.md#early-flag-priority--team-aware-test-only-correction-2026-10-29)
passes27 checks, with five reproduced failures before correction. It declines a
value-based scout detour toward a moving, unstalled group objective without reserving
or excluding that flag. Failed/partial arrival and release preserve scout access.
All six full-army comparisons now match baseline scores/capture timing; isolated
benefit remains. Runtime unchanged; full-army benefit and live qualification remain
unproven.

The [full-army early-priority comparison](docs/architecture/flag-raid-2026-10-28.md#early-flag-priority--full-army-loop-comparison-2026-10-29)
passed eight checks but **rejected the earlier candidate for integration**.
With both scouts and the full army active, duplicated group objectives delay other
captures: supplied30-tick scores241 versus250 with a distant army, and262/271
versus274 with a nearby army. Support/retreat/work checks pass; earlier healing
penalties are nominal capacity observations, not resolved damage. Runtime unchanged.

The [test-only early flag priority](docs/architecture/flag-raid-2026-10-28.md#early-flag-priority--generated-comparison-2026-10-29)
passes15 generated checks. A bounded detour for penalty-adjusted income yields
118 versus63 supplied points over24 ticks in mirrored scenarios. A noncombat
recapture discount avoids the initial candidate's50-versus63 adverse result.
No runtime integration or live benefit is established; army/second-scout movement
is isolated in these score comparisons. Existing safety and route gates remain.

The [generated territorial-stalemate regression](docs/architecture/flag-raid-2026-10-28.md#territorial-stalemate--full-roster-generated-regression-2026-10-29)
passes eight new checks, including two 50-observation production-loop holds with
14 healthy allies and 13 preset enemies. All90 legal healer/three-gun combinations
fail the declared garrisons' strength gate; a weaker supplied defender permits
supported progress and unchanged release. No narrow recruitment/ranking correction
is supported by this fixture. Runtime and inactive build are unchanged; this does
not identify the live match's private rejection cause.

The [test-only single-change healing alternative](docs/architecture/flag-raid-2026-10-28.md#single-change-healing--bounded-test-only-alternative-2026-10-28)
passes46 affected checks. It retains all25 guarded-front results with43 initial
assignments and87 maximum across failures, versus3375/3615 exhaustive. A declared
three-wound case yields8 instead of the exhaustive12; protection floors remain.
Runtime stayed unchanged at that stage; work counts establish no Arena CPU or gameplay benefit.

The [test-only return-aware healing executor](docs/architecture/flag-raid-2026-10-28.md#return-aware-guarded-healing--test-only-execution-2026-10-28)
passes111 focused checks, including18 new cases. It reassigns only unacted healers
after failed/unknown calls, retains original floors and never retries or reorders
actors. Early failure can recover10 capacity; late failure still yields4 versus
baseline10. Runtime stayed unchanged at that stage; Arena CPU and gameplay benefit are unproven.

The [test-only guarded healing candidate](docs/architecture/flag-raid-2026-10-28.md#guarded-healing-redistribution--test-only-candidate-2026-10-28)
passes16 generated checks and improves all six concentrated-front allocation
shortfalls. It retains exposure/useful-healing floors and healer-protection choices;
23/25 supplied cases cover120 HP, two84. A failed-call counterexample remains worse
than baseline; that test-only result alone did not qualify runtime. No activation or live benefit.

The [generated concentrated-front assessment](docs/architecture/flag-raid-2026-10-28.md#concentrated-ranged-front--generated-assessment-2026-10-28)
accepts nine new cases. Five guns can provide198 nominal fire in a supplied
posture, but only6/32 partial arrivals give the same nominal advantage. Current
healers leave up to60 HP uncovered in6/25 supplied damage allocations despite
sufficient legal capacity. This identifies a healing-allocation opportunity;
no assault, runtime health budget or live benefit is qualified.

The latest [generated two-front assessment](docs/architecture/flag-raid-2026-10-28.md#two-front-pressure--generated-assessment-2026-10-28)
accepts nine cases. Existing scouts exploit a supplied committed chase; split
stationary or mobile guards prevent recapture. Two standard territory groups need
six ranged units but the roster has five. Runtime remains unchanged and inactive;
no forced enemy departure, breakthrough or live benefit is established.

Latest [inactive shared ranged focus](docs/architecture/flag-raid-2026-10-28.md#shared-ranged-focus--inactive-integration-2026-10-28)
adds `raidRangedFocusExperiment = false`, requiring the active compatible raid
profile. It concentrates already available ranged shots without changing movement,
healing or retreat; existing spillover redirection takes precedence.289 generated
checks are accepted, including20 new focus checks. Its [one client review](docs/architecture/flag-raid-2026-10-28.md#shared-ranged-focus-client-review--2026-10-28)
ended in defeat1822. All200 selected ticks passed after a retained CLI-entry
correction; zero ranged shots were observed, so focus was not exercised. Late
income12/13 remains; CPU peaked53.64/100ms. Original source restored, slot closed;
no victory benefit and experiments remain off.

The preceding [generated scoring-access assessment](docs/architecture/flag-raid-2026-10-28.md#scoring-access--generated-assessment-2026-10-28)
accepts six new cases and reuses245 unchanged checks. The current scouts can take
an exposed healer flag around a declared wall while other objectives remain
guarded, shifting supplied income12/13 to16/9. Sealed routes and fresh pursuit
remain blocked. Runtime is unchanged; this establishes neither a live opening
in the enemy defense nor sustained scoring or victory.

Latest [inactive local-defense re-admission](docs/architecture/flag-raid-2026-10-28.md#local-defense-readmission--inactive-correction-2026-10-28)
lets a completed defense start a fresh episode after its full cooldown, only with
local support, quiet safety and no income deficit or eligible capture/contest
alternative.245 generated checks pass. Its [one client review](docs/architecture/flag-raid-2026-10-28.md#local-defense-readmission-client-review--2026-10-28)
ended in defeat1911; all200 selected ticks passed observable checks. No defense
expiry/re-admission was observed. Late income remains12 versus13 with14 healthy
survivors; no gameplay benefit is established. Original source restored, slot closed.

The preceding inactive raid correction: after a stalled group episode and its full
five-tick cooldown, [prefer an eligible alternative flag](docs/architecture/flag-raid-2026-10-28.md#stalled-objective-rotation--inactive-correction-2026-10-28).
If none qualifies, retain the original choice. All 237 focused generated checks
pass. Its [one client review](docs/architecture/flag-raid-2026-10-28.md#stalled-objective-client-review--2026-10-28)
ended in defeat1708 with all200 selected observable checks passing; no stalled
release was observed, so rotation benefit remains unproven.

The [inactive flag-capture/evasion alternative](docs/architecture/flag-raid-2026-10-28.md)
uses `flagRaidExperiment = false`: two scouts chain safe flag targets while the
army actively routes to safe uncaptured flags. A bounded three-ranged/one-healer
group may now contest or defend valuable flags with a current nominal advantage;
other units retain pressure evasion. The [selective-contest correction](docs/architecture/flag-raid-2026-10-28.md#selective-territory-contests--inactive-correction-2026-10-28)
passes87 focused generated checks (21 new), including withdrawal and independent
move/stay support cases. The subsequent [preformed-group correction](docs/architecture/flag-raid-2026-10-28.md#preformed-territory-group--inactive-correction-2026-10-28)
now recruits during quiet opening travel, preserving the group before pressure
arrives.101 focused checks are accepted (14 new). Its [first client test](docs/architecture/flag-raid-2026-10-28.md#preformed-group-live-review--one-start-completed-2026-10-28)
lost at1796: supported travel worked, but the second group expired on arrival
and dispersed before retaining the captured healer flag. Both selected-window
audits pass; original source restored, budget closed. No victory benefit.
The subsequent [capture-to-defense correction](docs/architecture/flag-raid-2026-10-28.md#capture-to-defense-handoff--inactive-correction-2026-10-28)
keeps 48 travel ticks, permits one capture-confirmation hold on actual deadline
arrival, and grants a separate fixed 48-tick defense budget only after observed
ownership and local supported arrival. 114 focused generated checks pass (13 new).
Strength, support, health and work limits remain. Its [one client test](docs/architecture/flag-raid-2026-10-28.md#capture-to-defense-live-review--one-start-completed-2026-10-28)
lost at1939: the defense budget began92, but travel-pressure release occurred98,
before either deadline. All200 selected ticks passed observable checks; late
income remained12 versus13. Original source restored, budget closed; no victory benefit.
The [generated defense-handoff assessment](docs/architecture/flag-raid-2026-10-28.md#defense-handoff-boundary--generated-assessment-2026-10-28)
confirms release before guard admission and a mismatch with the strength-screen
radius. Six new cases pass;114 unchanged checks are reused. Runtime is unchanged:
any earlier defensive admission must first account for the approaching threats.
The subsequent [inactive defense-contact correction](docs/architecture/flag-raid-2026-10-28.md#defense-contact-handoff--inactive-correction-2026-10-28)
assesses enemies and nearby support within15 cells of an established defense,
then allows a supported local group to retain the flag under favourable approaching
pressure. Ordinary travel separation and fixed defense deadlines remain;127 focused
generated checks pass. Its [one client test](docs/architecture/flag-raid-2026-10-28.md#defense-contact-live-review--one-start-completed-2026-10-28)
lost at1786: defense held82–121 beyond old travel expiry84, then released122
for approaching disadvantage. Earlier pressure handoff was not exercised. All200
selected ticks passed; late income12 vs13 remains the strategic limitation.
Original source restored, budget closed; no victory or causal benefit.
The [generated recapture assessment](docs/architecture/flag-raid-2026-10-28.md#recapture-opportunities--generated-assessment-2026-10-28)
confirms that recapture already works after sufficient departure, but the arrival
race gate can prevent safe prepositioning. Seven new cases pass; runtime unchanged.
The [inactive prepositioning correction](docs/architecture/flag-raid-2026-10-28.md#safe-scout-prepositioning--inactive-correction-2026-10-28)
now permits a margin8 approach when no capture passes the arrival screen. The
capture gate stays intact; fresh pressure cancels unsafe cached steps.141 generated
checks are accepted (140 plus one later stop-mask check). The independent
[prepositioning auditor](docs/architecture/flag-raid-2026-10-28.md#prepositioning-client-preparation--2026-10-28)
passes169 synthetic checks. Its [one client test](docs/architecture/flag-raid-2026-10-28.md#prepositioning-client-test--retrieval-blocked-2026-10-28)
reached a completed row at1914, but retrieval authentication failed before match-data
GETs. A separate [bounded recovery](docs/architecture/flag-raid-2026-10-28.md#prepositioning-recovery-and-live-review--2026-10-28)
confirmed defeat1914 and accepted200 selected ticks. Scouts made77 observed
approach arrivals; healer flags were lost102/111 and late income remained12 vs13.
Original source and inactive trial are restored; both budgets closed, no new match.
The latest [inactive quiet staging correction](docs/architecture/flag-raid-2026-10-28.md#quiet-staging--inactive-correction-2026-10-28)
lets a safe four-member group assemble and approach guarded territory during an
income deficit, before contact admission.196 generated checks pass; support,
pressure, strength, clocks and work limits remain. Its [one client test](docs/architecture/flag-raid-2026-10-28.md#quiet-staging-client-review--2026-10-28)
lost1870. All200 selected ticks pass; CPU54.39/100ms. Late13 survivors include
only two functioning ranged units, preventing three-gun recovery. No staging
admission observed; no live benefit established. Original source restored, budget closed.
A [generated withdrawal comparison](docs/architecture/flag-raid-2026-10-28.md#withdrawal-support--generated-comparison-2026-10-28)
finds partial-movement support loss after independent escape; staged retreat can
preserve support but can obstruct an urgent healer escape. Seven new checks pass,
196 unchanged checks reused. Runtime unchanged; no casualty-prevention proof.
The subsequent [inactive supported-withdrawal correction](docs/architecture/flag-raid-2026-10-28.md#supported-withdrawal--inactive-correction-2026-10-28)
filters existing buffered escape steps to retain healer access during the original
five-tick cooldown. Urgent danger or failed support releases independent escape;
no added searches or neighbour scans.215 generated checks pass; no live benefit proven.
Its [one client test](docs/architecture/flag-raid-2026-10-28.md#supported-withdrawal-client-review--2026-10-28)
lost1786;200 selected ticks pass, CPU53.12/100ms. Supported withdrawal was not
eligible in witnessed releases. Late14 survivors include five healthy ranged
units, yet all hold at income12 vs13. Original source restored; budget closed.
The subsequent [inactive safe-recruit correction](docs/architecture/flag-raid-2026-10-28.md#safe-recovery-recruits--inactive-correction-2026-10-28)
lets quiet recovery choose a safe reserve when a nearer pressured gun would reject
assembly. Radius, strength and support gates stay unchanged.224 generated checks
pass; this fixes a generated selection gap, not a proven cause of the live stall.
Its [one client test](docs/architecture/flag-raid-2026-10-28.md#safe-recruits-client-review--2026-10-28)
lost1922;200 selected ticks pass, CPU60.24/100ms. Safe alternatives are visible
at139–142 but no group is admitted; late income remains12 vs13. Original source
restored, budget closed; safe-recruit gameplay benefit remains unproven.
A [generated strength assessment](docs/architecture/flag-raid-2026-10-28.md#recovery-strength--generated-assessment-2026-10-28)
adds seven passing controls: safe assembly does not overcome intact garrisons;
weakened opposition permits admission and restored strength releases it. Runtime
unchanged. Next evaluate mixed-force concentration, not a blanket threshold relaxation.
The [mixed-force assessment](docs/architecture/flag-raid-2026-10-28.md#mixed-force-contact--generated-assessment-2026-10-28)
passes eight generated cases. Three melee/two ranged/one healer have nominal
advantage, but partial approach outcomes expose the group before melee can
contribute. Range3 healing access alone does not qualify an assault; no runtime change.
The [staged-contact assessment](docs/architecture/flag-raid-2026-10-28.md#contact-sequence--generated-assessment-2026-10-28)
adds eight passing cases: a legal three-stage approach still leaves a partial
front with only24 healing capacity. Two healers help only when their actual
selection covers that unit. Contact remains unqualified; runtime is unchanged.
A [test-only per-member contact screen](docs/architecture/flag-raid-2026-10-28.md#per-member-contact-screen--test-only-2026-10-28)
now rejects uncovered current exposure and possible increases after an enemy
step. It uses selected healing targets, grants no future healing credit and
passes nine generated cases. It is an additional veto, not runtime admission.
The [inactive quiet regrouping correction](docs/architecture/flag-raid-2026-10-28.md#quiet-regrouping--inactive-correction-2026-10-28)
lets safe post-opening recruits assemble from within24 cells; opening/contact
recruitment stays8.150 generated checks pass; no live benefit established yet.
The preceding selective-contest build’s [one-start live review](docs/architecture/flag-raid-2026-10-28.md#selective-contest-live-review--one-start-completed-2026-10-28)
lost at1909: no contest group was admitted in either selected window; early
movement worked, but late income remained12/tick versus13. Original source and
inactive trial are restored; no victory benefit is established. All seven flags
are eligible; defensive fire/healing remain, while raid-only movement replaces
formation/rejoin/escort acquisition.572 generated checks pass across19 files;
an uncontested supplied-observation fixture reaches seven captures by146. No
comparative gameplay benefit is established by that fixture. A separate live
trial against zGeneral v37 lost at1131: two flags by141 and both scouts alive
at150, but only7/14 friendly units remained. The reviewed1–150 window passed
observable movement/bounds checks; ordinary CPU peaked at5.08/100ms. Original
source and inactive trial files restored; the one-start budget is closed. See
the contract for evidence and late-game limitations. Run
`node --test tests/unit/flag-raid.test.js` on Node24; no activation is implied.
The subsequent inactive correction starts army evasion below margin8 while scouts
retain3. Six before/after regressions and52 focused checks pass; the wider buffer
is a hypothesis, not an established gameplay improvement. Its one live trial lost
at300: army escape began68, but no flags were owned in reviewed1–150, both scouts
were absent by117 and5/14 friends remained150.17/18 scout routes were unavailable.
Observable controls passed; different map/side prevents causal comparison. Source
restored, budget closed, experiment stays off.
A generated follow-up fixes blocked exact scout waypoints using bounded progress
goals, retaining exact final flag arrival and the same search/safety limits.
Two regressions fail before/pass after;57 focused checks pass. This latest
correction was generated-only. The latest active-army correction removes the
deliberately idle opening:12 army steps at tick1 in the generated fixture,66
focused checks pass. One shared terrain-aware field adds explicitly bounded graph
work (10,000 cells/80,000 edges), retaining the two native queries. Latest build
remains default-off. Its separate live trial verified12 army steps at1 and12
observed arrivals by10; all14 units alive without observed injury through150, up
to5 flags owned and CPU max43.32/100ms. Ownership fell to2 flags by150; native
defeat1933. Original source restored after system restart, budget closed. Early
idling is corrected; sustained territory control and victory remain unresolved.
The unchanged-build retest also lost at1981:12 early army moves/arrivals,5 flags
by104 and all14 healthy through150. In1931–1980 we held4 flags worth12/tick versus
the opponent’s3 worth13/tick, with13 units alive and no admitted movement. The
remaining issue is profitable territory control, not opening inactivity. Original
source and inactive trial restored; result and UI failure retained.
A further unchanged test lost at1926: six flags at96 fell to one by150; late
four flags again earned12/tick versus enemy three earning13/tick. Early movement
and both selected-window audits pass. Trial files are inactive; source selection
restoration is deferred while the user reviews the replay.

A [generated two-wing prototype](docs/architecture/two-wing-test-only-2026-10-27.md)
compares two supported six-unit groups with a concentrated approach. Its29 checks
include4,096 independent first-batch outcomes, arrival/stall limits and enemy
concentration. Run `node --test tests/unit/two-wing-generated.test.js`.
Its historical supplied observations establish no gameplay benefit. The later
[inactive runtime integration](docs/architecture/two-wing-test-only-2026-10-27.md#inactive-runtime-integration--2026-10-27)
adds birth-derived formation assembly, bounded Arena `CostMatrix`/`searchPath`
routing and release to ordinary recovery behind `twoWingExperiment = false`.
`twoWingMode = 'pincer'` or `'concentrated'` selects a future comparison mode;
all other movement experiments must be off and escort stays unchanged. At most4
queries/tick (`maxOps:1000`), no extra movement pass and no activation or match.
Use `node --test tests/unit/two-wing-runtime.test.js` for real-loop generated
coverage. Qualification passed527 checks across33 generated files, including33
new runtime checks; this is not an Arena CPU or combat qualification.

The later [inactive compact mode](docs/architecture/two-wing-test-only-2026-10-27.md#compact-contact-mode--inactive-integration-2026-10-27),
`twoWingMode = 'compact'`, keeps gapped travel, then reforms one supported actor
at a time into the tested contact posture. It shares the existing disabled switch,
ownership and64-interval lifetime; reform has a fixed32-interval cap and consumes
at most10 support proofs, compared with the original modes' five.187 generated
checks across11 files are accepted (57 controller,130 caller). One invented
birth-to-contact case hands off at55 with7/9 weapons firing; a farther case releases
at the original deadline65. No activation, Arena CPU or victory benefit is established.
Two subsequent bounded live slots lost at65/69 and both released during shared
approach routing, before compact reform. All132 selected ticks had complete
diagnostics; observable command/support/limit checks passed, ordinary CPU max10.90ms
against100ms, and sources were restored inactive. Different maps/sides and zero
reform coverage establish no compact-mode benefit; see the contract's live review.

A later [shared route correction](docs/architecture/two-wing-test-only-2026-10-27.md#bounded-route-boundary-correction--inactive-2026-10-27)
uses a uniquely clear component of a blocked adjacent approach waypoint in the
same query; ambiguity and malformed native reports still release. Matrix
preparations are capped at four even when no query is spent, with bounded route
outcome diagnostics.204 generated checks pass (74 controller,130 caller), including
4,096 new move/stay outcomes. This repairs generated cases; the old live causes
remain unknown. No match, activation, increased limits or victory claim follows.

A separate [one-start live review](docs/architecture/two-wing-test-only-2026-10-27.md#route-correction-live-review--one-start-completed)
lost at70 against zGeneral v37. All69 selected ticks were complete; the new
component branch produced one observed arrival before joint admission released
at14. A unique geometric reconstruction gives three converging destinations;
private wing membership remains unobserved. Compact reform was not reached.
Ordinary CPU max17.574075ms/100ms; no differential CPU or victory claim. The
inactive build and original Arena source are restored; this budget is closed.

The later [inactive joint approach correction](docs/architecture/two-wing-test-only-2026-10-27.md#joint-adjacent-approach--inactive-correction-2026-10-27)
coordinates compact-mode adjacent waypoints before the same native queries.
At most16 physical goal pairs, a unique geometric optimum and actual one-step
reports retain collision/support/hold safeguards and all route/timer caps.
217 generated checks are accepted (87 controller,130 callers); no new live,
Arena CPU or victory evidence. Pincer/concentrated and default-off settings stay
unchanged.

A separate [joint-approach live review](docs/architecture/two-wing-test-only-2026-10-27.md#joint-approach-live-review--one-start-completed)
lost at69 against zGeneral v37. All68 selected ticks were complete; six owned
holds and six peer steps at23 reached their observed hold/target cells, then the
planner released at24. Derived geometry gives a terrain-blocked wing and two tied
peer components. CPU max22.24ms/100ms; no reform or victory benefit. Sources are
restored inactive and the single-start budget is closed.

The later [inactive obstacle detour](docs/architecture/two-wing-test-only-2026-10-27.md#bounded-obstacle-detour--inactive-correction-2026-10-27)
uses pinned bounded native goals when one compact wing has no local step and
joint selection cannot progress uniquely. Peer destination reservations and up to
three native-step/hold assignments retain support, collision and original timers.
231 generated checks pass (101 controller,130 callers); no live benefit is implied.

A separate [live review](docs/architecture/two-wing-test-only-2026-10-27.md#obstacle-detour-live-review--one-start-completed)
lost at76 against zGeneral v37. All75 selected ticks were complete; approach
continued until44, when a scout disappeared and the14-friendly-unit gate released
both healthy combat wings. Detour/reform were not exercised. CPU max16.92ms/100ms;
sources restored inactive, budget closed, no victory or detour benefit established.

The later [inactive known-scout continuation](docs/architecture/two-wing-test-only-2026-10-27.md#known-scout-continuation--inactive-correction-2026-10-27)
keeps strict14-unit birth admission while allowing an existing compact attempt to
retain its12 assigned combat actors when known scouts are absent. Initial scout
IDs, current membership, combat/priority checks and timers remain bound; unknown
replacements reject.245 generated checks accepted, no new live benefit implied.

A separate [live review](docs/architecture/two-wing-test-only-2026-10-27.md#known-scout-continuation-live-review--one-start-completed)
lost at73;72 selected ticks complete. Known-scout continuation was observed42–44,
then escort priority released both wings45 before compact reform. Observable safety
passed; CPU max17.31ms/100ms. Sources restored inactive, budget closed; no victory,
detour/reform or differential CPU benefit established.

[Four generated timing cases](docs/architecture/two-wing-test-only-2026-10-27.md#reform-timing-boundary-reproduction--generated-only-2026-10-27)
isolate lateral alignment delaying reform and real escort taking priority. Runtime
is unchanged;249 checks accepted with245 reused. Earlier safe staging is the next
policy hypothesis, not an established fix or a reason to weaken owner guards.

The [inactive staged alternative](docs/architecture/two-wing-test-only-2026-10-27.md#staged-contact-preparation--inactive-alternative-2026-10-27)
(`twoWingMode = 'staged'`, same default-off switch) aligns before advancing and
prepares contact geometry with up to4 compatible reform moves under existing
query/support caps.266 generated checks pass. Static handoff52 versus compact55;
an advancing-enemy case still releases on its blocked route. No live benefit.

The separate [staged live review](docs/architecture/two-wing-test-only-2026-10-27.md#staged-live-review--one-start-completed)
lost76 and released18 on a blocked lateral footprint before reform.75 selected
ticks passed observable checks; CPU max8.41ms/100ms. Sources restored inactive,
budget closed. A disclosed pre-HTTP directory setup failure was corrected; no
failed request or match was retried. Reform/victory benefit remains unproven.

The [inactive lateral obstacle correction](docs/architecture/two-wing-test-only-2026-10-27.md#staged-lateral-obstacle-step--inactive-correction-2026-10-27)
uses one clear backward-and-side native goal when staged lateral travel is blocked,
without extra queries or forward staging.275 generated checks pass; code21 records
the exact redirect. No subsequent match or live reform/victory benefit.

A separate [lateral-correction live review](docs/architecture/two-wing-test-only-2026-10-27.md#lateral-correction-live-review--one-start-completed-2026-10-28)
lost77 and released25 with both lateral/backward footprints blocked.76 complete
ticks passed observable checks; no code21/reform observed. CPU max10.48ms/100ms,
sources restored inactive and budget closed. No victory or matched CPU benefit.

[Two generated diagonal cases](docs/architecture/two-wing-test-only-2026-10-27.md#diagonal-travel-feasibility--generated-only-assessment-2026-10-28)
expose lateral-first latency and native first steps conflicting with the compact
wing's occupied cells. Guards correctly decline;277 checks accepted with275
reused. Runtime unchanged; no timer/occupancy relaxation or further live test.

The [inactive staged first-step correction](docs/architecture/two-wing-test-only-2026-10-27.md#staged-formed-route-first-step-occupancy--inactive-correction-2026-10-28)
now puts immediate own-footprint conflicts into the route matrix, preserving the
origin, farther guidance and final guards.283 generated checks pass. Both diagonal
cases can progress but still expire65; no new match or live benefit is claimed.

[Two generated steering cases](docs/architecture/two-wing-test-only-2026-10-27.md#compact-steering-geometry--generated-only-assessment-2026-10-28)
show that own occupancy alone leaves the first compact wing no lateral rigid
step; common directions are forward/backward.285 checks accepted with283 reused.
The next geometry experiment needs lateral clearance, not just a longer timer.

The [inactive lateral-clearance staged layout](docs/architecture/two-wing-test-only-2026-10-27.md#lateral-clearance-contact-layout--inactive-staged-integration-2026-10-28)
now shifts only the rear ranged slot, leaving four cardinal current-empty
translations.348 generated checks pass, including16,384 independent outcomes.
A contact fixture loses one attack opportunity; diagonal scheduling and some
native-route collisions remain adverse. Old compact stays unchanged; no match.

The [inactive staged current-front correction](docs/architecture/two-wing-test-only-2026-10-27.md#current-front-contact-goals--inactive-staged-correction-2026-10-28)
refreshes forward contact goals within the original enemy frame, preserving
lateral lanes, stalls and deadline.354 generated checks pass. Moving cases now
reach the existing frame/deadline limits; no match or victory benefit claimed.

The [inactive overlapped staging correction](docs/architecture/two-wing-test-only-2026-10-27.md#overlapped-staging-travel--inactive-correction-2026-10-28)
combines distant lateral alignment with one forward cell, retaining a14-cell
preparation gap and all existing support, ownership and timing limits.361 generated
checks pass. Nearer invented contact improves51 to45; the longest diagonal still
expires65. Default remains off; no match or gameplay-benefit claim.

The [generated scheduling assessment](docs/architecture/two-wing-test-only-2026-10-27.md#formation-scheduling-lower-bound--generated-assessment-2026-10-28)
shows that the longest static diagonal cannot hand off before65 even with ideal
query scheduling under its pinned geometry/phase order. The existing no-reform
control also rejects a route at60.365 checks accepted (175 run,190 reused);
runtime/build unchanged. A geometry or phase alternative needs feasibility work.

The [inactive lane-preserving contact alternative](docs/architecture/two-wing-test-only-2026-10-27.md#lane-preserving-contact--inactive-alternative-2026-10-28),
`twoWingMode = 'lanes'`, acquires a wider travel shape with an inward forward
ranged unit per wing and keeps it through contact. Strict cardinal contact steps
retain lanes and all existing guards/budgets; no reform or extra movement pass.
395 generated checks pass. Static diagonal contact61/62 clears the deadline, but
only2/9 weapons fire initially with range-three healing. Advancing inputs still
release45/46 for unsynchronized contact. Default pincer/off and escort unchanged;
no activation, match, Arena CPU or victory benefit established.

The later [inactive observed-motion coordination](docs/architecture/two-wing-test-only-2026-10-27.md#observed-motion-contact-coordination--inactive-correction-2026-10-28)
holds a leading lane before contact using forward weapon reach and short-lived
coherent armed-enemy motion guidance.415 generated checks pass; the advancing
comparison now synchronizes at46/47 with two attacks, while static contact stays
61/62. Actual one-sided contact, under-fire holds and all existing guards still
release. No activation or Arena CPU/gameplay benefit; pincer/off and escort unchanged.

The [one-start lane live review](docs/architecture/two-wing-test-only-2026-10-27.md#lane-coordination-live-review--one-start-completed-2026-10-28)
ended defeat71. All70 selected ticks passed observable checks, but escort priority
released48 during approach, before the new contact coordination. CPU max14.36ms/
100ms; no benefit claim. Sources restored inactive and budget closed. A later
[generated ranged-first assessment](docs/architecture/group-engagement-readiness-2026-10-27.md#ranged-first-frontage--generated-only-assessment-2026-10-28)
permits four current-tick ranged attacks at the unchanged escort boundary versus
zero for the declared lanes control. It needs26 local serial steps and still faces
five enemy ranged weapons; no runtime promotion or further match follows from it.
The [birth-acquisition follow-up](docs/architecture/group-engagement-readiness-2026-10-27.md#birth-acquisition-feasibility--generated-only-2026-10-28)
adds13 checks and rejects this local serial integration path: geometric goals
exceed its range/time bounds, weapon rematching still stalls, and ordinary scout
departure violates its continuation contract. Direct initial assembly is the next
shape hypothesis; runtime stays unchanged.

The separate default-off [outer army rally](docs/architecture/outer-rally-2026-10-27.md)
selects one early flag from the observed whole-army arrival advantage, then pins
it through capture. It changes only the ordinary fallback objective, adds no
searches/ownership/pass and preserves escort and tactical priorities. It excludes
other movement experiments except the separately disabled contact and
owned-rally healer and ranged-screen options below.
Run `node --test tests/unit/outer-rally.test.js`.
The537 affected generated checks pass. The first outer-rally trial is an independently
confirmed defeat at104. A separate user-resumed session recovery validated all103
predeclared diagnostic ticks after the retained original authentication failure;
no victory or general gameplay benefit is established.

`firstContactApproachExperiment = false` adds a separate
[supported local approach option](docs/architecture/first-contact-approach-2026-10-27.md)
for pure melee/ranged actors. It chooses a vacant adjacent step only when one
prepared healer witnesses every stay/move outcome, retaining the original
two-pause allowance and one movement pass. Healer movement, healing, attacks and
escort stay unchanged; no path searches are added. Its28 new generated checks
and648 affected checks pass, plus build/check. No live formation or win benefit
is established. Run `node --test tests/unit/first-contact-approach.test.js`.
Its first bounded live trial independently confirmed defeat at120, with all119
requested diagnostic ticks complete: nine supported steps, eight observed target
arrivals, and ten holds. Sources were restored inactive; no sustained-formation
or victory benefit was demonstrated. See the contract's live-trial section.

`rallyHealerSupportExperiment = false` adds separately gated
[healthy-healer staging at an owned rally](docs/architecture/rally-healer-support-2026-10-27.md).
It requires outer rally plus supported contact, replaces eligible ordinary
fallbacks with proven holds or one safe adjacent step, and runs before the
unchanged contact proof. Any injury or existing escort/pair/objective owner
bypasses it. Healing priorities, escort, two-pause allowance and one movement
pass stay unchanged; no searches are added. All24 new checks and676 affected
generated checks across39 files pass, plus build/check. Run
`node --test tests/unit/rally-healer-support.test.js`.
One bounded live trial confirms defeat132 with all131 requested diagnostic ticks
complete. It emitted one healer step/two holds; the step reached its target.
Observed support checks pass and ordinary CPU max21.96ms/100ms stayed below80%.
The option and trial source were restored inactive. No sustained formation,
differential CPU or victory benefit is established; see the contract's live review.

`rangedScreenExperiment = false` adds separately gated
[ranged screening](docs/architecture/ranged-screen-2026-10-27.md), requiring supported
contact. It uses the original two-pause budget for isolated multi-shooter entries
and permits a unique supported adjacent withdrawal from an outgunned ranged
position. Healing, attacks, owners, escort and existing retreats retain priority;
no searches or extra movement pass. All30 new checks pass;706 generated checks
across40 files are accepted, reusing676 unchanged caller results after correcting
one continuation guard. Run `node --test tests/unit/ranged-screen.test.js`.
Opportunity counts are not damage-capacity or survival proof. Its first bounded
live test confirms defeat102 with101 complete diagnostic ticks. Eight withdrawals
and12 contact steps reached their targets; no entry-screen hold occurred, so that
branch remains generated-only qualified. Ordinary CPU max19.67ms/100ms, no80%
sample. Original source selection and disposable inactive pins were restored.
No sustained formation, differential CPU or victory benefit is established.

The separate [inactive ranged-first initial assembly](docs/architecture/two-wing-test-only-2026-10-27.md#ranged-first-initial-assembly--inactive-alternative-2026-10-28)
uses `twoWingMode = 'ranged'` to put all five ranged units ahead of melee from
initial assembly, without a later reform.465 generated checks pass across13 files;
static diagonal handoff59 has three attacks, advancing handoff45 has five.
Ordinary scouts, escort, ownership/support and all work/lifetime limits remain.
Default pincer/off is unchanged; generated results establish no live benefit.

A generated-only [group-readiness comparison](docs/architecture/group-engagement-readiness-2026-10-27.md)
evaluates functioning fire/heal opportunities and a bounded pre-contact serial
reform. On invented equal-body contact geometry, a compact posture increases
firing participation from6/9 to9/9; original-loop comparisons retain the individual
policies. Its40 checks include4,096 move/stay outcomes, blocked travel, partial
healing, priority release and fixed deadlines. Run
`node --test tests/unit/group-engagement-generated.test.js` on Node24. It has no
runtime caller or flag; healthy far-enemy reform is not live acquisition, resolved
damage, Arena CPU or victory evidence. The compact mode above integrates its
contact geometry; this evaluator and fixture planner remain outside runtime.

A generated-only [enemy tracking/threat-matrix prototype](docs/architecture/enemy-threat-matrix-test-only-2026-10-27.md)
tracks consecutive observed movement and builds role-specific navigation costs.
It has no runtime caller or switch. Run `node --test tests/unit/enemy-threat-matrix.test.js`
for its23 generated checks; bounded construction work is recorded, but Arena CPU,
path quality and gameplay benefit are unproven. Existing runtime/build stay unchanged.
The [generated route evaluation](docs/architecture/enemy-threat-matrix-test-only-2026-10-27.md#generated-route-evaluation--2026-10-27)
adds11 checks via `node --test tests/unit/enemy-threat-routes.test.js`: static
exposure can fall at a longer-route cost, but independent weapon/healer detours
can lose support. Direct runtime integration is withheld; no Arena pathfinder or
match was used.

`openingArmyConcentrationExperiment` is separately **off**. Its
[inactive concentration guard](docs/architecture/opening-centre-support-test-only-2026-10-17.md#inactive-army-concentration-guard--2026-10-27)
filters the already-safe departing and retained moves against a separation limit
pinned at mission acquisition. Ordinary scouts that could enter an admitted army
destination hold for that tick. Support, original stall/deadline and route budgets
remain unchanged; no route or additional subset search is added. Rotation and
coordination must be off, as must probe/adoption. Escort is unchanged.
All470 selected generated checks across20 files pass, including26 new cases.
Catch-up and resumed departure are demonstrated only on supplied observations;
this establishes no Arena CPU, combat concentration or gameplay benefit.

`openingCentreRotationExperiment` is separately **off** and requires opening
deployment with the conservative centre coordinator off. It ranks supported
batches by movement, compactness and centre progress, then rotates residual ties
using the original opening clock. It adds no terrain reads or searches; its
bounded enumeration/proof costs and original-map fallback are explicit in the
[inactive rotating-batch contract](docs/architecture/opening-centre-support-test-only-2026-10-17.md#inactive-rotating-centre-batches--2026-10-27).
All308 affected generated checks pass, including31 new real-loop/controller
cases. This establishes no Arena displacement, CPU or gameplay benefit.

`openingCentreCoordinationExperiment` is separately **off**. During active opening
it can certify a unique maximum-movement centre batch from the existing scan,
with complete original-map fallback when uniqueness/support is unproved. It
adds no terrain reads or route queries and keeps both16-subset bounds. See the
[inactive coordinator contract](docs/architecture/opening-centre-support-test-only-2026-10-17.md#inactive-centre-proposal-coordination--2026-10-26)
for its conservative certificate, explicit local-work ceilings and generated
verification. Diagnostics remain observational; no activation or match is implied.

`openingCentreTraceExperiment` is separately **off**. With opening deployment it
labels the existing centre scan's first rejection gates, using at most eight
roster-slot rows in the existing snapshot. It adds no terrain reads or route
queries and does not change movement. See the [trace contract](docs/architecture/opening-centre-support-test-only-2026-10-17.md#inactive-centre-first-gate-trace--2026-10-26)
for decoding, limits and generated verification. No activation or match is implied.

`openingJointProposalsExperiment` is **off**. The
[inactive joint-proposal contract](docs/architecture/opening-joint-proposals-test-only-2026-10-19.md#current-inactive-runtime-integration)
adds bounded route-backed proposal coordination only to active opening travel.
It requires opening deployment and explicit probe/adoption-off configuration;
existing escort stays supported. It changes no cache timestamps or search budget.
Generated capture/release and adverse cases are not Arena progress/benefit evidence.
Use the contract's explicit generated-only checks; no activation is implied.

`openingHoldJointProposalsExperiment` is separately **off**. It requires opening
and joint proposals, selects the hold-aware entry of the same private runtime
core, and retains current-cell ownership and actual cache reports. Its local
ceilings are 32 neighbours, 4 choices/member, 256 assignments, 48 pair proofs,
341 nodes and 1 private admission; it adds zero searches and keeps 16 subsets.
Unknown/incompatible opening configurations reject before route work; opening-off
behavior is unchanged. Generated hold/joint/integration and caller coverage passes
721 checks across 29 files; it establishes no Arena CPU or gameplay benefit.

The separate `openingRouteProbeExperiment` is **off**. It requires a compatible
active opening deployment and records one actor-level paired route request only,
without supplying gameplay routes. Its [contract](docs/architecture/opening-route-probe-2026-10-18.md)
defines eligibility, existing-cap accounting, generated checks, evidence limits
and rollback. Implementation is not authority to activate it or prepare a trial.

The separate `openingRouteAdoptionExperiment` is also **off**. Only when opening,
probe and this authority are all enabled can the same one-shot pair supply a
single sampled cache report. Adoption requires strictly more admitted departing
steps than both live and fresh-baseline controls, with the already-prepared centre
batch unchanged. See the [inactive adoption contract](docs/architecture/opening-route-adoption-2026-10-19.md)
for bounds, diagnostics, generated checks, limitations and exact rollback. No
additional search allowance or match preparation is implied.

With Node.js available, run `npm run check` to verify the runtime build ID and parse the game modules, and `npm test` to run the local tests. There are no package dependencies or compilation step. The `package.json` ES module setting applies to local Node.js tooling; Arena loads the source files directly.

Secondary-objective validation has separate, explicit file-based commands:

```sh
npm run test:secondary:generated
# Historical fixtures only; run only when historical payload reads are authorized:
npm run test:secondary:historical
```

The generated command selects selector, real tick-flow, safe-subset travel and
scoped-readiness files without name filters. Its fixtures are generated; source
checks may read runtime JavaScript, not historical payloads. The two historical
counterexamples live only in `tests/unit/secondary-objective-historical.test.js`.
`npm test` remains the full suite, including historical cases; it is **not** a
generated-only command. See the [validation boundary](docs/architecture/general-strategy-secondary-objectives-2026-10-16.md#generated-versus-historical-validation-entry-points).

In the Screeps Arena client, set this arena's code directory to the project's `src/` directory, which contains `main.mjs`. Keep all local imports within `src/`. The current project checks do not execute an Arena match, so confirm module loading and movement in the client after selecting the directory.

Game rules are in `docs/pain_and_gain_rules.md`. The API and squad references are in `docs/architecture/`; code examples are in `docs/examples/`.

For local storage accounting, run `node tools/storage-inventory.js --dry-run`.
It reads only filesystem metadata in evidence and temporary trees, counts shared
Git storage once, and never deletes or archives anything. See the
[storage maintenance procedure](docs/architecture/local-storage-maintenance.md)
for exclusions, retention, restoration and the focused validation command.

An armed creep considers the nearest living enemy within five tiles, breaking equal-distance ties by ID. It approaches until that enemy is within range 1 for ATTACK or range 3 for RANGED_ATTACK, then holds position. A creep with both functioning weapon types closes to range 1. Without a nearby enemy or functioning weapon, it moves toward the first ScoreFlag. Each creep receives at most one movement command per tick. Attack and healing eligibility still uses the observed positions before movement.

The local healing candidate ranks living injured allies and self by capped nominal healing capacity, then range and ID; self has no unconditional priority. It leaves movement and heal/attack scheduling unchanged. See the [capacity-aware healing policy and offline fixture](docs/architecture/healing-capacity-selection-2026-10-10.md). This is an offline-validated source change, not a deployment or live-benefit claim; historical baseline tags and traces remain unchanged.

The separate `healerUsefulClosingExperiment` is **off by default**. Its [inactive integration contract](docs/architecture/healer-useful-closing-test-only-2026-10-17.md#current-inactive-runtime-integration) permits an eligible pure healer to close range two to one only with known safe terrain, no weapon exposure, preserved healing bands/armed support and increased capped potential healing. Escort, pair, objective ownership and pressure retreat retain priority. Closing uses `move(direction)` once, not `moveTo`; an intended step never changes the current tick's healing. Convergence can leave baseline healing intact without progress, with bounded work per tick but no duration guarantee. No activation or new match is authorized by this integration.

The optional one-scout flag-allocation experiment is **off by default** (`oneScoutFlagExperiment = false` in `src/config.js`). To test it, set that constant to `true`, run `npm run build-id:generate` and `npm run build-id:check`, then verify Arena selects this project's `src/` before starting a match. The changed build ID distinguishes this configuration from the baseline. Only one full-health MOVE-only scout can make one bounded attempt: an opening neutral attack-reduction target, or a [post-opening enemy-owned target](docs/architecture/combat-positioning-validation.md#post-opening-contest-candidate--2026-10-15) while no armed enemy remains. The first flag must stay owned and defended; enemy scouts still block occupied targets and compete on arrival. Combat and healer movement keep priority. The [experiment policy](docs/architecture/combat-positioning-validation.md#one-scout-flag-allocation-experiment--2026-09-28) defines safety gates and measurement. Return the switch to `false` and regenerate/check the build ID for baseline runs. Captured flags continue to score and impose their army-wide penalty after the scout leaves; a second capture is not automatically beneficial.

The separate one-healer escort experiment is enabled (`oneHealerEscortExperiment = true` in `src/config.js`); scout allocation remains disabled in the deployment configuration. One healthy pure healer can stay near one healthy pure melee creep already engaging an enemy. An injury to either partner, or to another friendly within five tiles of the healer, returns it to normal movement; a more distant unrelated injury alone no longer releases an existing pair, although any injury still blocks a new assignment. It does not change healing actions or mixed-role combat movement. The original policy's live execution was validated, but this narrower release rule has only synthetic coverage; healing effectiveness and strategic benefit remain unverified. Its [policy and evidence limits](docs/architecture/combat-positioning-validation.md#one-healer-pre-injury-escort-experiment--2026-09-28) distinguish the current configuration from earlier builds.

The separate `scoutHoldExperiment` is **disabled** in the deployment configuration. The [one-match hold trial](docs/architecture/scout-hold-experiment-2026-10-02.md)
temporarily enabled it alongside scout allocation and healer escort; neither scout
experiment was promoted. When enabled, eligible unassigned MOVE-only scouts
hold within two tiles of our first flag while healthy, unfatigued, and free of
nearby enemies. Allocation and escort movement retain priority. Existing action
diagnostics record `hold` / `scout-owned-flag-hold` with no movement attempt;
no diagnostic schema or instrumentation is added. The charcock v78 screening
verified live holding and allocation priority, while hold-to-release remains
unexercised. See the [session handoff](docs/handoffs/2026-10-02-scout-hold.md)
for the final switches and evidence locations.

The `squadPairExperiment` switch is **off by default**. Its [bounded pairing
policy](docs/architecture/squad-pair-experiment-2026-10-02.md) selects one combat
leader and pure healer from an existing squad for early first-flag movement.
Escort, combat, injured-ally support, and explicit objective overrides take
priority. Separation, fatigue, and blocked movement receive at most three
unsuccessful recovery ticks; one assignment lasts at most 24 ticks, with no
replacement that match. Tactical actions continue. Pair context extends the
existing movement decisions without adding record types or changing closures.
Local checks do not establish live displacement or benefit. A separate enabled,
build-verified trial subsequently demonstrated opening following and lifetime
release in one match; recovery and priority handoffs remain unexercised live.
The linked record distinguishes original capture from later recovered coverage.
Deployment pairing remains off; no promotion or automatic retry follows.

The separate `combatApproachSupportExperiment = false` adds an inactive
[prepared-approach support gate](docs/architecture/opening-frontline-support-2026-10-15.md#inactive-prepared-approach-support-gate--2026-10-27).
It can defer an ordinary pure-melee approach using the existing two-pause budget
when holding can certify heal access across the healer's actual prepared movement.
Opaque `moveTo` steps are conservatively bounded, never predicted. Healer commands,
retreat priority, ownership, tactics and the single movement pass remain unchanged.
No live benefit or Arena CPU qualification is established; escort stays enabled.

Pure melee combat approaches pause at most twice per continuous engagement for [nearby healing support](docs/architecture/opening-frontline-support-2026-10-15.md) when no functioning healer is within three but a healthy mobile pure healer is within five. The same two-pause budget also covers an isolated range-two armed-melee contact under ranged fire when only ranged healing is available; adjacent healing or another combat unit reaching that target releases the contact wait. Target changes do not refill the budget. After exhaustion, observed non-closing pursuit of a retreating ranged-only enemy without heal access can trigger one fixed-healer rejoin, bounded to five observations. Arrival/loss/timeout returns to flag fallback; the abandoned enemy is not chased again during continuous contact, but adjacent attacks remain available. Healer/attack selection, mixed-role/ranged movement, scout allocation and deployment switches are unchanged. Original pauses have live observations; isolated-contact waiting and rejoin are synthetic-tested only, with no demonstrated survival improvement.

## Per-tick console output

The `supportLockedEngagementExperiment` is also **off by default**. Its
[inactive integration](docs/architecture/support-locked-engagement-integration-2026-10-17.md)
coordinates ordinary movement for one existing three-pure-ranged/healer squad,
with fixed bounded episodes and priority handoffs. A bounded live review verified
priority yielding, recovery timeout and attacks during spent holds; coordinated
advance and rearming remain unexercised. Support after yielding is not guaranteed;
no survival or victory benefit is established.
It adds no command or diagnostic field while disabled.

Every tick emits one compact JSON line with `type: "game-state"` and the Arena tick number. It includes the selected flag ID, all observed creeps (ID, ownership, position, health, fatigue, and functioning body-part counts), and flags (ID, position, ownership, effect, and score per tick). Flag ownership is `me`, `enemy`, or `neutral`. Flag scoring rates are not accumulated match scores.

Snapshots are logged before movement and combat commands. Compare consecutive ticks by creep ID to inspect health changes; those changes alone do not establish which attack or heal caused them. Logging is enabled every tick without sampling. In the Arena console, use the current-tick filter to inspect one snapshot or disable it to see the tick history. Live log observations are recorded in the verification checkpoint below.

New snapshots also include the generated `buildId` at the top level; a matching emitted ID and pre-launch check identify the logged runtime source bytes. Observing the selected code directory separately provides supplementary launch evidence.

On the first successful tick, the logger also emits one `map-state` JSON entry with its capture tick before the game-state entry. It samples the documented 100×100 terrain grid and all objects returned by `getObjects()` except creeps, including their available serializable data and public flag fields. This is a starting-map snapshot, not a later ownership history; per-tick flag ownership remains in `game-state`. A terminal tick is not a reliable capture point because matches can end early. A failed map read is reported to the console and retried on at most two subsequent ticks without stopping game actions.

The replay-evidence stream emits one version-1 `membership-baseline` for each loaded membership epoch, then change-only membership records. Existing movement, healing, and combat execution paths also emit an `action-decision` for every owned actor/channel, including explicit holds and no-actions, followed by an `action-attempt` immediately after each selected production call returns. Attempts record the actual method, target coordinates, and numeric return value or `null` when the call returned no number. After all gameplay commands and existing diagnostics, the loop samples `getCpuTime()` with the documented first- or ordinary-tick limit, emits one version-1 `runtime-cpu` record, then emits a version-2 `evidence-coverage` closure. The sample excludes its own formatting/emission and the closure; derived headroom is sampling-point headroom, not final CPU or differential logging overhead. Membership-only M2 and action-only M3 closures remain valid and distinguishable through `coveredTypes`; missing samples, closures, attempts, or ticks remain unknown. Diagnostics do not drive gameplay, and even an `OK` return does not prove an engine effect.

## Verification checkpoint

ADR 0004 M5 is complete for its bounded live-validation criteria. User-launched
replay `replay-ref-001` produced current-build snapshots and complete
version-2 diagnostics for ticks 1–138; the UI reported final tick 139, which is
not present in the capture. Two explicit-fingerprint analyzer runs were
byte-identical with no failures. The retained
[M5 checkpoint](docs/architecture/replay-validation-2026-09-30.md) records the
implementation commit, fingerprints, map checksum, report hash, diagnostic
volume, elapsed CPU/headroom, exercised actions and state observations, exact
lifecycle operations, and remaining unknowns. The captures are claimed and
examined but intentionally not completed. This evidence does not measure
differential diagnostic CPU overhead or establish terminal execution, command
causality, reset behavior, or strategic benefit.

The local combat-positioning candidate is reviewed in [combat-positioning validation](docs/architecture/combat-positioning-validation.md), including same-snapshot comparisons on two explicitly map-linked replays. Their movement is consistent with the candidate, but exact code provenance and a new live-match check remain outstanding. Snapshot comparisons do not establish improved match outcomes.

Replay `replay-ref-002` adds four map-linked chunks covering observed ticks 1–400. Across all four, the controlled army stays at least 35 tiles from an enemy, so the candidate selects the same first-flag objective as the committed baseline for every owned creep snapshot. This confirms no combat-positioning decision in the available range; the live movement gate and complete-match coverage remain unverified. The [validation note](docs/architecture/combat-positioning-validation.md) records the four filenames, linked map, limits, and completed managed cleanup.

The two remaining imported replays, `replay-ref-003` (observed ticks 1–58) and `replay-ref-004` (1–137), do show combat-range approaches and holds. In the latter, owned ranged creeps move away from the first flag toward enemies at range 4–5 and then stay within weapon range. This is strong candidate-like behavior, but the snapshots do not establish which source revision Arena loaded or cover the entire console; the movement commit gate remains inconclusive. The [validation note](docs/architecture/combat-positioning-validation.md#remaining-imported-combat-replays) preserves the map links, positions, distances, and limits.

Four map-linked chunks from replays `replay-ref-005` and `replay-ref-006` were analyzed in the [replay review](docs/architecture/replay-review-2026-09-27.md), with proposed improvements recorded in [ADR 0003](docs/decisions/0003-replay-informed-strategy-proposals.md). Both review tasks completed, so their managed JSONL and manifest records were cleaned up; the maps and retired fingerprints remain. This review completion does not satisfy the separate live movement gate.

In a live Fame match against OoPaul壞神oO v44, the Arena UI reported a defeat at tick 106 for replay `replay-ref-005`. Two cached log responses contained game-state ticks 1–100 and 101–105 and exactly one `map-state` entry. The imported map `pain_and_gain_map_2026-09-27T00-50-14-071Z.json` contains all 10,000 terrain cells and seven ScoreFlags, with no creeps; all seven flags match the tick-1 state by ID, position, effect, and scoring rate. Both response manifest records linked to that map, including the response imported before the map arrived. Reimporting both unchanged responses created no additional map or manifest records. The reviewing task then explicitly completed both captures, so the utility removed their managed JSONL files while retaining the map. The cached responses do not establish whether the terminal tick produced a log.

The previous local `npm run check` and `npm test` runs passed (12 tests); these checks do not prove live Arena behavior. Earlier replays: Idle `replay-ref-007` was reported as a victory at tick 1674 (8,180–0), and Katterton v1 `replay-ref-008` as a defeat at tick 70 (displayed 160–87). Movement and scoring were observed against Katterton; neither earlier replay had console entries.

In replay `replay-ref-009` against あぶらむし v3, the replay reported victory at tick 64 (130–0). Separately, its inspected full-match console contained consecutive pre-action `game-state` snapshots for ticks 1–63, enemy health loss, and no runtime-error entries. All 14 owned creeps stayed at full health in those snapshots, so that match offered no friendly-healing opportunity.

In replay `replay-ref-010` against AlbaVika v1, the replay UI reported defeat at tick 72. With “Show current tick only” off, the console showed pre-action `game-state` entries for ticks 1–71 and no separate runtime-error entries. Owned `pg_player1_melee_1` rose from 990/1600 hits at tick 52 to 1134/1600 at tick 53. Owned `pg_player1_ranged_2` rose from 177/1200 at tick 64 to 249/1200 at tick 65 and 321/1200 at tick 66. At tick 66, owned `pg_player1_healer_3` was at (48,48), one tile from `ranged_2` at (47,48), with four functioning HEAL parts; the healer itself was damaged (936/1200), so self-healing was also possible. These health increases are observed recovery and consistent with healing, but the snapshots do not record issued heal actions, and the console view did not expose the complete tick 64–65 healer records. A specific heal action and its target therefore remain unconfirmed. The selected code-directory path was not independently visible in the replay view.

## Explicit finished-match retrieval

See the [consolidation checkpoint](docs/architecture/replay-progress-2026-10-11.md)
for verified collection/alignment and backup milestones, deferred storage work,
qualification limits, and the reference-repository review guideline. Publication
does not activate automatic collection or production SQLite storage.

`tools/retrieve-match.js` retrieves one explicitly named finished match through
the installed Steamworks library and Arena authentication, without replay
playback. It neither discovers nor starts matches, imports managed evidence,
changes review claims, nor runs continuously.

On the qualified macOS/Node 24 setup, keep Steam signed in to the intended
account. Arena was running during qualification; operation with it closed,
Steam restart recovery and session-expiry renewal remain unqualified. Supply an
empty/new job directory under an existing resident parent, outside Chromium
cache and managed `replay_logs/`:

```sh
node tools/retrieve-match.js <match-id> <absolute-job-directory> \
  --account <username> --code-id <own-code-id> --code-version <version>
```

Rerun the identical command to resume: retained bytes and receipts are verified
before reuse, without repeating successful evidence requests. Credentials stay
in memory in an isolated authentication process. All decoded response bodies,
including HTTP errors, remain with a resumable `ledger.json`; changed successful
responses and corruption block success rather than overwrite evidence.

See [the worker contract](docs/architecture/explicit-match-retrieval.md) for
prerequisites, retry limits, interruption recovery, explicit `--refresh`,
coverage semantics and verification receipts. Shutdown now waits for child exit,
escalates to SIGKILL within a bounded grace period, and reports unconfirmed
ticket cancellation separately from the original operation error. Focused offline checks:
`node --test tests/unit/retrieve-match.test.js tests/unit/retrieval-lifecycle.test.js`. This is not automatic post-match
collection, managed admission, or proof of runtime-emission completeness.
Authentication diagnostics now distinguish fixed startup/ticket/response failure
codes without exposing native messages or credentials. The additional focused
`tests/unit/retrieval-auth-stages.test.js` brings the selected offline checks to56;
no automatic retry, session renewal or restart-recovery qualification is implied.

## One-shot discovery and retrieval intents

The [bounded recurring coordinator](docs/architecture/bounded-collection-coordinator.md)
is an offline-tested candidate, **not activated**. It requires explicit persisted
scope initialization, excludes initially observed IDs, and delegates finite serial
cycles to discovery and handoff. Its unseen-history tradeoff needs explicit acceptance;
it never defaults to retrieving the historical backlog or starts matches.
Focused tests: `node --test tests/unit/collect-matches.test.js`.

The separate [explicit single-intent handoff](docs/architecture/explicit-intent-handoff.md)
is available as `node tools/retrieve-intent.js <spool> <account-id> <game-id>`.
It revalidates one selected inactive intent and delegates to the resumable worker
under the discovery lock. One selected match and verified resume were live-qualified;
this does not qualify unattended operation. No automatic consumer is active.
Focused tests: `node --test tests/unit/retrieve-intent.test.js`.

`tools/discover-matches.js` performs one bounded account/arena history reconciliation
and retains unique account + `game._id` retrieval intents. It does **not** execute
the retrieval worker, watch for matches, operate playback, or start matches.

```sh
node tools/discover-matches.js /absolute/resident/discovery-spool \
  --account "$ARENA_ACCOUNT" \
  --account-id f0000000000000000000000b \
  --arena-id f0000000000000000000000c
```

Reuse the same dedicated spool outside the repository/cache. Each invocation starts
at the history head, verifies retained evidence and reconciles duplicate/crash-retried
handoffs. Default limits are 100 GETs, three sweeps and ten minutes. Retention,
mode coverage and pagination guarantees remain unqualified: even CLI success means
only `enumerated-with-coverage-gaps`, never lossless catch-up. Unknown/unavailable
pages, unfinished matches and exhausted budgets remain explicit.

See [the discovery contract](docs/architecture/one-shot-discovery.md) for handoff
format, publication ordering, resume rules and authentication prerequisites.
Focused tests: `node --test tests/unit/discover-matches.test.js`.
Implementation validation uses retained responses and mocks. Separate bounded
live qualifications are summarized in the consolidation checkpoint; no automatic
processing has been activated.

## Local replay-log importer

Before manually launching a match, run `npm run build-id:generate` after the last runtime-source edit, then `npm run build-id:check` immediately before launch. The latter only verifies: it fails if the generated module is missing, edited, or stale and never regenerates it. Confirm Arena selects this project's `src/` directory and leave its runtime files unchanged during the match. These commands do **not** control or attest to a manual Arena launch. The generated `src/debug/build-id.js` is imported by the loggers, so map, game-state, membership, action, CPU, and coverage records emit the running build ID.

The build ID is lowercase SHA-256 over all regular `.js` and `.mjs` files recursively under `src/`, sorted by project-relative POSIX path. For each file, hash its UTF-8 path, one NUL byte, its exact file bytes, and one NUL byte. `src/debug/build-id.js` itself is excluded to avoid circular hashing; `src/typings/` and non-JavaScript files are excluded, and source symlinks are rejected. The ID describes these source bytes, not Arena configuration or a match result. It is distinct from the map checksum and does not alter map deduplication.

The importer preserves each original tagged game-state JSONL line, stores its verified `buildId` on the response record, and associates it with the replay in `manifest.json`. Later tagged responses must agree; conflicting or internally mixed IDs are rejected and reported. Untagged legacy records remain usable with unknown provenance (`buildId` absent or null), even if a later tagged chunk identifies the replay. Never assign the current local ID to an older log. The manifest ID identifies only the tagged responses, not untagged historical chunks.

Run `node tools/replay-logs.js watch` from the project root, then manually open or start a replay in Arena. The standalone Node.js process scans the existing Arena cache at startup and polls it every two seconds for new or rewritten entries; stop it with Ctrl-C. `node tools/replay-logs.js scan` makes one pass. Both commands accept an optional cache-directory argument; the default is `~/Library/Application Support/screeps_arena/Cache/Cache_Data`. The tool does not control replay playback, run in Arena, or modify the cache.

`watch` first prints `Starting replay-log watch: <cache-dir>` before its initial
reconciliation and scan complete. It reports imports and actionable errors as
cache files are processed, then prints `Watching <cache-dir> (initial scan complete: ...)`
when polling is ready. An idle poll or an unchanged/already imported response
is intentionally silent; incomplete/error entries are retried up to five times
per unchanged file state, and a changed file is eligible again. Wait for the
initial-scan-complete line before judging whether the watcher reached polling.
Within a scan, the importer reuses a parsed manifest only while its file identity
is unchanged. Each parsed log response still acquires the manifest lock; map
and managed-output validation remain in place where applicable. A different
writer's atomic replacement makes the next response reload it. The
[startup measurement](docs/architecture/replay-import-performance-2026-10-02.md)
records the bounded before/after timings and their limits.
Manifest writes use compact JSON plus a trailing newline; readers accept both
older indented and compact files. This reduces whole-manifest string size without
changing metadata or publication/lifecycle rules. It is bounded capacity relief,
not unlimited storage: serialization and reading still materialize the manifest.
The same [importer record](docs/architecture/replay-import-performance-2026-10-02.md)
documents the diagnosed string-limit failure and targeted recovery.
For a suspected missing capture, compare the exact replay ID and build tags in
`replay_logs/manifest.json` with the Arena cache request keys; a local
`build-id:check` does not prove what Arena ran. Preserve any error message and
its source path. The earlier silent sessions cannot be reconstructed: their
responses were later recovered from the default cache and imported explicitly,
but no watcher-completion timestamp or terminal output was retained. Previously
the startup line and import reports were both delayed until the entire first
scan finished, so silence alone did not distinguish an in-progress scan from
an absent response.

The supported cache entry has Chromium simple-cache version 5 framing, a request key of `https://arena.screeps.com/api/game/<replay-id>/log/<tick>`, a gzip body, and trailing `content-length` and `content-encoding` metadata. The decompressed body is an object whose values are original console strings; Arena can join multiple console calls from one tick with a newline. The importer separates those calls, then saves valid `game-state`/`before-actions` strings unchanged, one per line, under project-relative `replay_logs/`. The usual filename is `<replay-id>.jsonl`; if that name is already occupied or reserved, a content-hash suffix prevents overwriting it. Unregistered reference captures remain user-owned. Non-game-state entries are kept separately in `replay_logs/manifest.json` and can be viewed with `other` below. Versioned membership, action, CPU, and coverage evidence is strictly validated and retained there as typed `otherEntries`; manifest `diagnosticCoverage` reports complete ticks, missing closures, sequence/count gaps, decision/attempt correlation issues, canonical duplicates, and conflicting record IDs. A response containing validated typed diagnostics but no game state is retained as an evidence-only manifest record with no JSONL; its zero game-state coverage does not imply an empty observed state, and its diagnostic gaps or missing closures remain unknown. Canonical comparison recursively sorts object keys while preserving array order and every value. Legacy captures remain readable with unknown diagnostic coverage, and M2/M3 closures retain their narrower meaning. Incomplete cache entries are retried up to five times per unchanged file state; malformed or unsupported replay-log responses are reported. A complete cached response is not proof of complete replay coverage, and a missing terminal-tick log is not automatically a defect.

When a response contains `map-state`, the importer validates its 100×100 terrain, arena metadata, and non-creep objects, then writes the map payload and a top-level `checksum` to `replay_logs/pain_and_gain_map_YYYY-MM-DDTHH-mm-ss-SSSZ.json` (UTC import time, milliseconds). The map ID and checksum are SHA-256 of the payload's canonical JSON plus a newline: recursively sorted object keys, unchanged array order, and only the top-level `checksum` excluded. The saved file must pass schema checks, and its embedded checksum, manifest checksum, and recalculated payload checksum must agree. If the name is occupied by different content, a hash suffix prevents overwrite; an identical validated map is reused across replays. `manifest.json` explicitly associates each replay with its own active map; no global active map is assumed. A game-state or typed-diagnostic response without a validated active map for its replay is deferred, then retried when that map arrives. Earlier chunks can therefore import after a later map-bearing chunk. Every created record carries `mapId`, `mapChecksum`, and `mapFile`; use `list` and `maps` to resolve its saved map. Do not infer a map for older unlinked captures. JSONL lines remain original game-state strings.

For existing registered maps without an embedded checksum, run `node tools/replay-logs.js upgrade-map-checksums` before importing. Under the manifest lock, it verifies each payload against its existing registration before atomically adding the field. It reports `updated`, `verified`, or `error` per map and exits unsuccessfully if any map fails; mismatched payloads or existing checksum fields are not repaired or overwritten. The command is safe to retry after interruption and does not change map identities, filenames, manifest contents, review state, or fingerprints, and does not import or clean up logs. Maps missing the field are rejected by normal validation until upgraded. The checksum detects content inconsistency, not authenticity against an attacker who can change both files and registrations.

Manifest version 2 has `maps` (validated registrations), `replays` (active associations and retired fingerprints), and `records`. File-backed imports use a transient `pending` state before JSONL publication and then `claim` while analysis is pending. Evidence-only records are atomically published directly as `claim`, with both `outputPath` and `outputFingerprint` set to `null`; existing file-backed records keep string values for both fields. `claim` is a record status, separate from the `claim` command that assigns review ownership to a task. Records retain source entry, replay ID, response fingerprint, map/build provenance, import time, game-state coverage, diagnostic coverage, other console entries, and review checkpoints. Pure map-only responses establish an association without creating a record. Completed records are removed; replay associations retain their fingerprints to prevent unchanged content from reimporting. `list` shows a null output path for evidence-only records, and `other` reads their retained entries normally. `migrate-status` converts existing `waiting` records to `claim` under the manifest lock without changing ownership, checkpoints, map links, or fingerprints. Normal importing, listing, and review commands also perform this migration. Empty version-1 manifests migrate automatically, but a nonempty version-1 manifest needs deliberate migration before using this importer. Captures, maps, and the manifest are ignored by Git. Use the replay ID and full fingerprint printed on import or by `list`:

```sh
node tools/replay-logs.js list
node tools/replay-logs.js maps
node tools/replay-logs.js upgrade-map-checksums
node tools/replay-logs.js migrate-status
node tools/replay-logs.js register-local <replay-id> <jsonl-filename>
node tools/replay-logs.js other <replay-id> <fingerprint>
node tools/replay-logs.js claim <replay-id> <fingerprint> <codex-task-id>
node tools/replay-logs.js examined <replay-id> <fingerprint> <codex-task-id>
node tools/replay-logs.js done <replay-id> <fingerprint> <codex-task-id>
```

`other` preserves native per-entry JSON serialization and occurrence order, awaits
stdout writes, and reports output failures. It remains a v2 command with no
lifecycle updates or SQLite requirement. The shared consumer also supports an
explicit temporary-fixture-only v3 API; see the
[M2a qualification](docs/architecture/replay-storage-v3-m2a-2026-10-04.md).
This does not enable production v3 dispatch or bound the legacy manifest loader.

The separate [fixture-only legacy member reader](docs/architecture/replay-legacy-members.md)
streams bounded record/review/link metadata using the existing scanner, without
opening SQLite or a production manifest. Oversized members fail explicitly;
it is not a production converter or storage activation.

The opt-in [synthetic conversion slice](docs/architecture/replay-conversion-slice.md)
uses the existing SQLite core for one selected synthetic log and score record,
links and active reviews. It requires resident Node 24.19+ within major 24 and
marked temporary roots; it does not read or migrate production evidence.

An independent fixture-only `writeFixtureV2Other` adapter now exercises bounded
legacy manifest selection through that same consumer. It is not connected to
the CLI: deployed commands still use their existing loaders. See the
[M2b qualification](docs/architecture/replay-storage-v3-m2b-2026-10-04.md) for
synthetic compatibility, full-file scanning costs and resource limits.

`tools/replay-analysis-fixture.js` adds M2c's explicit asynchronous
`analyzeFixtureReplay({root, schemaVersion, replayId, fingerprints, reportMode})`
for marked temporary v3 fixtures only. It pins the selected metadata, map, logs
and diagnostic dependencies before invoking the shared analyzer. The synchronous
ordinary v2 analyzer/CLI and scoring path remain unchanged and SQLite-free. See the
[M2c qualification record](docs/architecture/replay-storage-v3-m2c-2026-10-05.md)
for measured results, transport-error boundaries and exclusions; this is not
production dispatch or completion of M2.

`tools/replay-score-analysis-fixture.js` provides M2d's separate asynchronous
`analyzeFixtureScoreReplay({root, schemaVersion, replayId, scoreFingerprints, reportMode})`.
Only explicit score selections in marked temporary schema-1/2 fixtures are
accepted. It never selects logs or reads optional maps, changes lifecycle state,
or enables production v3 CLI dispatch. See the [M2d qualification record](docs/architecture/replay-storage-v3-m2d-2026-10-05.md)
for exact scope, independent score-only oracles and retained limitations.

`tools/replay-combined-analysis-fixture.js` provides M2e's asynchronous
`analyzeFixtureCombinedReplay({root, schemaVersion, replayId, fingerprints, scoreFingerprints, reportMode})`.
Both selections must be explicit and nonempty. One combined snapshot applies
log-map and score-presence policies separately before shared analysis; it does
not compose two adapter calls or enable production dispatch. See the
[M2e qualification record](docs/architecture/replay-storage-v3-m2e-2026-10-06.md)
for measured status, independent oracles and bounded synthetic limitations.

`tools/replay-review-fixture.js` provides M2f's asynchronous
`updateFixtureReviewCheckpoint({root, schemaVersion, collection, replayId, fingerprint, taskId, action})`.
The only actions are `claim` and `examined`, for one exact log/score record in a
marked temporary fixture. The writer lock protects validation and the atomic
checkpoint update; repeated checkpoints are generation-neutral. A claim does
not verify artifacts, and examination is an explicit caller assertion. See the
[M2f qualification record](docs/architecture/replay-storage-v3-m2f-2026-10-06.md)
for results, retained failures and the post-commit cleanup boundary.

### Managed replay-score sources

ADR 0005 Milestone 1 adds optional manifest-version-2 `scoreRecords` and
map-independent `retiredScoreSources`. These collections are separate from log
`records`: score sources do not imply game-state, diagnostic, map, or runtime
build evidence. Existing log writers round-trip the optional collections, while
log `list`, `scan`, `watch`, reconciliation, and cleanup neither display nor
manage them.

Import one explicitly identified Chromium cache file with `score-import`. The
only supported request keys are the exact Arena game-metadata URL and
`/replay/<game-time>` URL. Complete version-5 gzip transport is required; the
reader verifies the framed streams, EOF records, CRC-32 values, key hash when
present, one coherent HTTP status/header block, and any present HTTP content
length. The managed artifact is the exact
decompressed response body under the ignored
`replay_logs/replay-score-source-*.response` pattern. The record separately
stores the complete-cache-file hash, exact-response hash, and request-qualified
source fingerprint. Complete transport with malformed JSON, unsupported UI, or
partial frames is still retained with layered validation and nullable or partial
coverage. Retention alone never establishes valid scores or full replay
coverage.

Per-source coverage represents missing `gameTime` values as compact inclusive
ranges, keeping calculation and storage bounded by observed frames. Existing
numeric gap arrays remain readable through comparison-time normalization and
are not rewritten. Older score-aware tooling must be upgraded before managing
new records with nonempty compact ranges; log-only tooling continues to preserve
the optional collections without interpreting them.

Score publication uses `pending` then `claim`. Review ownership is explicit and
score-specific. `score-done` records completion but does not remove evidence;
only the separately invoked exact-record `score-cleanup` can persist
`retiring`, verify/delete the managed response, publish a top-level tombstone,
and remove the record. Retry the same exact import for pending publication or
the same exact cleanup after interruption. Do not use log reconciliation for
score recovery.

```sh
node tools/replay-logs.js score-import <cache-file>
node tools/replay-logs.js score-claim <replay-id> <fingerprint> <codex-task-id>
node tools/replay-logs.js score-verify <replay-id> <fingerprint>
node tools/replay-logs.js score-examined <replay-id> <fingerprint> <codex-task-id>
node tools/replay-logs.js score-done <replay-id> <fingerprint> <codex-task-id>
node tools/replay-logs.js score-cleanup <replay-id> <fingerprint>
```

Milestone 1 does not itself interpret retained score sources. ADR 0005
Milestone 2 adds explicit-fingerprint, read-only analysis without changing the
retention or review lifecycle.

For replay `replay-ref-013`, Milestone 1 retained and hash-verified
the inventoried metadata source and all 17 inventoried replay-frame sources
through `gameTime` 1536. They remain claimed and examined with review
completion unset; no score cleanup has run. The frame-zero source has complete
frame structure but missing scoring items, so this retention result does not
claim valid scoring observations for that source or complete analysis coverage.

### Read-only deterministic analysis

For the scoped scout hold-to-release review, claim each managed log fingerprint
with a unique review task ID, then run:

```sh
npm run scout-hold:screen -- <replay-id> <codex/task-id> <expected-build-id>
node --test tests/unit/scout-hold.test.js tests/unit/scout-hold-flow.test.js tests/unit/scout-hold-screen.test.js
```

The screen requires every selected log record to carry the expected build and a
claim for that task. It runs the existing compact analyzer before interpreting
runtime decisions and snapshots. Its ignored cache at
`replay_logs/analysis_cache/scout-hold-<replay-id>-<key>.json` is keyed by selected
response fingerprints and bytes, diagnostic wrappers/content/coverage, validated
record fields, the current replay associations and resolved map registration,
linked map bytes, analyzer/tool code, local build identity, and configuration.
Claims, expected build, manifest shape, and safe file availability are checked
before reuse. Changed validation inputs recompute through the existing analyzer;
invalid or missing associations/evidence cannot reuse an earlier successful report.
Unrelated replay metadata, review checkpoints, and unused annotations do not
invalidate the selection. Legacy replay-only cache files are retained but never
reused; key-addressed reports retain prior cache history without cleanup. This
does not add a transactional snapshot against concurrent external file changes.
It records hold decisions, off-flag holds, guard
violations, and consecutive-tick releases with their exact log fingerprints;
command returns and later positions remain separate observations. The aggregate
release verdict is `fail` before `unknown` before `pass` before `unexercised`;
candidate counts expose incomplete cases even alongside passing ones. A missing
transition remains unexercised only when no relevant candidate is established.
The optional following position is reported only from a sourced, consecutive,
same-build snapshot, with an explicit availability status. Mark records
`examined` after reading the report; leave claims active while the experiment
remains open.

After using the external review workflow to claim every managed response in the
intended scope, analyze all current records for a replay with:

```sh
npm run replay:analyze -- <replay-id>
```

For durable, resumable extraction of already-authorized retained cache frames or
explicitly declared decoded console JSON, use `node tools/replay-analysis.js --review <request.json> <output-directory>`.
The [request/authority contract](docs/architecture/replay-review-entry-point.md)
requires explicit identity or bounded metadata keys, source hashes and limits;
there is no discovery or provider access. Successful extraction is not human
review or a claim of gameplay benefit. Generated qualification and separately
authorized retained-copy extraction/resume are recorded in the contract; neither
qualifies automatic live-cache access or unblocks an unidentified trial by itself.

For storage-constrained extraction, the same reader supports optional descriptor
`maxBytes`, `limits.artifactBytes` and `limits.outputBytes`. Its exported
`estimateReviewStorage(request)` reserves all partials and the final artifact
before source reads; underestimated size ceilings reject without truncating
evidence. See [output reservation and resume limits](docs/architecture/replay-review-entry-point.md#optional-retained-output-reservation).
Run `node --test tests/unit/replay-review.test.js` for the generated regressions.

Set `limits.compactArtifacts: true` to omit formatting whitespace in partial and
final extraction JSON. All fields and original raw strings remain intact;
omission or `false` preserves pretty output. Requests, reports, receipts and
raw responses keep their existing encoding. The option is request-bound: use
fresh output directories when changing it or reader code. Storage reservations
remain conservative; compact output does not qualify full-match or gameplay evidence.

Generated schema-1 SQLite fixtures have a separate
[explicit synthetic analysis route](docs/architecture/replay-analysis.md#explicit-synthetic-sqlite-route).
It requires named fingerprints, preserves existing bounded selected arrays and
never changes reviews or production authority. It is not end-to-end streaming.

[Production authority wiring](docs/architecture/replay-production-authority.md)
now connects the existing SQLite consumers to an explicitly approved v3 descriptor
and administrative cutover/current-state recovery path. It is tested with
generated fixtures only. V2 remains deployed/default; no production transition,
write enablement or renewed M2h qualification is authorized by this implementation.

Selected, newly generated Chromium-cache fixtures also have a separate
[synthetic SQLite import route](docs/architecture/replay-synthetic-imports.md).
It reuses the existing transport parsers and publication contracts under explicit
fixture guards. It does not admit raw HTTP downloads or activate production storage.

`node tools/replay-logs.js --synthetic-sqlite <fixture-root> list` provides
[bounded synthetic listing and reconciliation](docs/architecture/replay-log-checkpoint-integration.md#bounded-synthetic-list-and-reconciliation).
It can migrate waiting statuses and delete eligible done-log payloads; it is not
read-only. It rejects exceeded bounds instead of truncating results. Production
dispatch, repair and authority selection remain unchanged or fenced.

Generated cache fixtures also support
[bounded synthetic scan/watch](docs/architecture/replay-synthetic-imports.md#bounded-synthetic-scan-and-watch):
`node tools/replay-logs.js --synthetic-sqlite <fixture-root> scan <cache-fixture-root>`
(or `watch`). Watch is finite and cancellable; it does not activate automatic
collection or permit real Arena-cache access.

Generated stores also support [bounded map/output and local maintenance commands](docs/architecture/replay-synthetic-maintenance.md):
`maps`, selected `other`, `migrate-status`, and `register-local` through the same
explicit `--synthetic-sqlite <fixture-root>` route. `upgrade-map-checksums` repairs
valid missing checksums through a map-owned journal in newly created capable
synthetic stores, retaining exact originals and recovery state. Older stores
reject that capability without automatic migration. Production authority and
routing remain unchanged.

Append one or more full response fingerprints to restrict the report to those
log records. To analyze scoring evidence, append `--score` and one or more full
score-source fingerprints:

```sh
npm run replay:analyze -- <replay-id> [log-fingerprint...] --score <score-fingerprint...>
```

The CLI emits a compact report by default. Append `--full-detail` anywhere after
the replay ID to reproduce the exhaustive finding/evidence contract:

```sh
npm run replay:analyze -- <replay-id> [log-fingerprint...] \
  --score <score-fingerprint...> --full-detail
```

Score selection is always explicit; omitting `--score` preserves log-only
analysis. Compact output retains exact selection, coverage, finding totals,
status/provenance summaries, every scoring measurement and difference, and
event eligibility. It replaces repeated finding evidence and ambiguous
alignment contributor chains with exact counts, ranges, stable references, and
labeled representative samples. Use the same explicit selection with
`--full-detail` whenever every finding, candidate, observation provenance chain,
or event record is required. Programmatic callers remain compatible:
`analyzeReplay()` defaults to `reportMode: "full"` and may explicitly request
`"compact"`.

The analyzer verifies exact managed response bytes and stored
Milestone 1 summaries, constructs source-qualified local segments, and groups
only complete exact-overlap components without same-source boundaries or
ordering cycles. Ambiguous bridges, unrelated repeated times, conflicts, gaps,
and decreases remain explicit and suppress only dependent conclusions.

Direct `cumulativeScore` and `displayedGain` remain distinct. A
`derivedScoreChange` is emitted only for consecutive compatible observations;
its status explains initial, gap, missing-score, conflict, decrease, or derived
continuity. Ours/opponent labels require stable replay-object identities whose
`user: "player1"`/`"player2"` slots agree with selected runtime snapshots or
with the separately validated production metadata reference chain. The analyzer
accepts `_id` only on the documented typed production object/`ScoreFlag` shapes;
simultaneous identity or flag representations must agree, including explicit
empty collections, while malformed present representations keep dependent
results unknown or conflicting. Nested metadata uses
current-user, user, code, and `usersCode` references, never usernames or raw
array position, and applies only to groups that independently contain both slot
labels. This analyzer compatibility result does not rewrite the retained source
or its stored validation summary.
Tick alignment independently requires exactly one offset supported by at least
two matching frame/snapshot pairs without a structural gap or conflicting frame
across the supporting interval. Build association comes only from the snapshots
that actually support that offset; legacy or mixed-build contributors cannot
borrow provenance from unrelated selected records. Objective and escort-decision
associations require mapping, alignment, and compatible tagged evidence and make
no causal or strategic-benefit claim. Selected frames never establish terminal
match state by themselves.

The analyzer reads `manifest.json` directly; it does not call `list`,
reconcile cleanup, change claims/checkpoints, or write a report file. It supports
file-backed and evidence-only records, revalidates raw evidence rather than
trusting stored summaries, merges canonical overlaps, and emits stable JSON to
stdout. Its incremental writer awaits each submitted write, rejects output
errors or premature closure, and never ends a caller-owned stream. The analysis
still materializes parsed evidence, timelines, score progression, comparisons,
and event analysis. Compact mode avoids retaining exhaustive findings and all
ambiguous-candidate contributor chains; streaming avoids an additional
process-sized JSON string in both modes. Save or redirect output separately if
the review requires a report artifact, then use `examined` and `done` only
through the documented lifecycle.

Every finding identifies its evidence and build provenance and uses `pass`,
`fail`, or `unknown`. M2 closures support membership only; legacy evidence keeps
unknown provenance; missing/incomplete/conflicting evidence stays unknown for
dependent conclusions. Complete current coverage reports raw elapsed tick CPU,
the applicable limit, and derived sampling-point headroom; older closures leave
CPU availability unknown. Complete M3 action coverage also requires the expected
movement/healing/combat decision for every owned same-tick actor; covered zero
actions require a known empty owned roster. Attempts distinguish accepted
scheduling (`0`), rejected scheduling (nonzero), and unavailable numeric results
(`null`). Movement and health comparisons use consecutive compatible-build
snapshots only. `OK` is scheduling evidence, stationary movement is an
observation rather than an engine failure, and health changes are not attributed
to attacks or healing. See [deterministic replay analysis](docs/architecture/replay-analysis.md).

### Bounded historical index

After claiming each current selected fingerprint with the selection's unique
review task ID (and before marking it examined), reproduce the local escort
injury comparison with:

```sh
npm run evidence:index -- tools/selections/escort-injury-2026-10-02.json
```

The version-1 selection names 1–8 replay IDs, explicit log and optional
score-source fingerprint lists, the opponent, documented configuration and
expected runtime build, and optional metadata-reported final tick. The command
requires a claim for each current source, but neither claims nor changes review
checkpoints. After reading newly analyzed evidence, mark only the selected
current records `examined`; leave `done` to the review's explicit conclusion.
Retired and missing selected sources remain visible as unavailable, not zero
events. A clone without the ignored local captures cannot reproduce the live
findings.

Each row retains its own build, configuration, opponent, map checksum, selected
source availability, captured/closed tick coverage, generic analyzer finding
groups with representative source references, and unknowns. Rows are not
pooled into a match-rate or strategy verdict. Configuration labels and reported
final ticks come from the cited experiment records; the tool checks the
expected build against selected log records, but does not independently infer
the opponent, switch values, or terminal state. A `pass` count can include many
checks from one match and is not a count of independent trials. Use the cited
experiment record and bounded full-detail analysis for behavior-specific
claims; this index does not invent a new escort-policy analyzer.

Rows selecting score fingerprints also have `scoreSummary`. Its `status` says
whether at least one direct score value was observed; it does **not** mean the
selection is complete. Compare `selectedSourceCount` with `currentSourceCount`,
`sourceIntegrity`, the row's `unavailable` list, and `coverage` separately.
`sourceValidFrames` counts structurally valid frames in sources with coverage,
not unique match frames or valid score items; `frameSourcesWithCoverage` shows
how many sources contributed to that count. Slot observation, cumulative-score,
displayed-gain, and consecutive derived-change counts are separate. Null or
absent measurements stay unknown, never zero. `lastObservedGameTime` may have
missing score items; `lastScoredGameTime` identifies the latest direct value.
`latestObservation` reports values only if that time belongs to one compatible
group with distinct slots. Its at most three fingerprints identify the
*group's sources*, not exact frame references; `groupSourceCount` and
`groupSourcesAbbreviated` disclose truncation. Use the compact report or full
detail for every source and exact frame reference.
Multiple incompatible latest groups are `ambiguous`, without synthesized
match-wide values. Mapping, runtime alignment, score-to-build association, and
terminal status are reported separately under `uncertainty`. An available last
observation is not a final result, and score/command correlation is not proof
of strategic benefit. The exact production selection and bounded validation
are recorded in the [score validation record](docs/architecture/replay-score-production-validation-2026-10-02.md).

The ignored `replay_logs/analysis_cache/historical-*.json` entries contain
compact derived reports. A hit requires the exact selection, selected source
metadata and bytes, linked map bytes, replay association, analyzer/tool bytes,
and configuration/build inputs. Review timestamps are excluded, so examination
alone does not rerun analysis. An invalidated row is reanalyzed independently;
old retained full reports without these validity keys remain historical
references, not cache hits. The index and cache never rewrite captures or
review lifecycle state. See the [bounded cycle record](docs/architecture/historical-evidence-cycle-2026-10-02.md).

When the optional scout experiment is enabled, relevant planning ticks emit a compact
`flag-allocation` JSON console entry with the runtime `buildId`. It records the
allocator event (`assign`, `reject`, `retain`, `cancel`, or `complete`), reason,
scout/flag IDs where applicable, resulting state and fallback objective, plus
evaluated route lengths/costs/completeness and enemy-arrival comparisons. These
are planning diagnostics, not issued commands or proof of movement/capture. The
eligibility rule requires enemy arrival to exceed scout route steps plus five;
equality rejects the target. The importer retains them as typed `otherEntries`
in the manifest; retrieve them with `other` after claiming the managed capture.
JSONL remains game-state only.
Older captures without this entry have unknown allocator decisions and route
results. Consecutive identical route-free rejections are collapsed; game-state
snapshots still cover those ticks. Missing diagnostics in disabled-mode captures
are expected.

When the healer escort experiment is enabled, `healer-escort` JSON console
entries record the build-tagged assignment or release and an assigned-healer
`hold`, `fatigue-pause`, or `move-attempt`. A move attempt includes the actual
`moveTo` target and return code; `OK` does not prove displacement. The importer
keeps these as typed manifest `otherEntries`, accessible with `other` after a
review claim, while JSONL remains game-state only. Older captures cannot
establish unlogged escort decisions. Live escort behavior has not yet been
verified.

Before examining a managed response, use `claim` with a task identifier unique to that review. Its public record status remains `claim`; `examinedAt` is an internal checkpoint, not another public status. Save evidence and recommendations in Markdown, then use `examined` after reading and `done` only when that task's analysis is complete (`complete` remains an alias). All ownership claims must have both checkpoints before the record becomes `done`. Cleanup verifies and deletes the managed JSONL when one exists, removes the manifest record, and retains the map, replay association, and retired fingerprint. Evidence-only cleanup has no file to verify or delete. The separate live gate for a proposed game-code change does not delay completion of an otherwise finished review. No time limit or process exit implies completion. The importer refuses to delete changed content, a symlink, an unmanaged capture, or a path outside `replay_logs/`. Interrupted completed reviews are reconciled on the next `scan`, `watch`, or `list`. Pending file-backed imports require the source response to remain in the cache for recovery.

For manually supplied JSONL already inside project-relative `replay_logs/`, `register-local` explicitly adopts a safe `<replay-id>.jsonl` or `<replay-id>-<hex>.jsonl` filename for managed review and later cleanup. Use it only when the replay identity has been independently established: JSONL itself contains no replay ID. The command requires that replay's existing active association to a checksum-validated map, checks every game's static flag IDs, positions, effects, and rates against that map, validates each game-state line, and records a content fingerprint and `claim` status. A filename or nearby map is not sufficient provenance. Unknown replay/map associations or unsupported manual map registration remain blocked until verified source evidence is available. Manual JSONL cannot establish whether other console entries or missing terminal ticks existed. An unchanged manual capture that was completed is not registered again, even if a copy reappears; that new copy remains unmanaged. Only explicitly registered local files become eligible for managed cleanup.

In an earlier live monitoring check, opening replay `replay-ref-014` produced three cached responses reporting ticks 1–100, 101–200, and 201–235. The first response's 100 imported JSONL records exactly matched its cache payload and the manifest output hash. A watcher restart retained its review claim and deduplicated unchanged content; after explicit examination and completion, the utility deleted only that managed capture and did not reimport it on another restart. The later two captures were not independently examined. These response ranges do not prove complete replay coverage. The later [M5 checkpoint](docs/architecture/replay-validation-2026-09-30.md) verifies a scoped two-response version-2 map-linked import and retained review; it did not exercise watcher reconciliation or cleanup.

The [quiet-regrouping client review](docs/architecture/flag-raid-2026-10-28.md#quiet-regrouping-client-review--2026-10-28)
ended in defeat1952: group reformed35, defended80–117, then withdrew under stronger
opposition; late income12 vs13.200 selected ticks accepted, CPU62.60/100ms.
Wider assembly was not exercised; original source restored, experiment inactive.

The [inactive bounded edge-escape correction](docs/architecture/flag-raid-2026-10-28.md#bounded-edge-escape--inactive-correction-2026-10-28)
prefers inward room for buffered army evasion near map edges without worsening
current threat margin.163 generated checks accepted; scouts, immediate danger,
active-group support and work caps retained. No new client test or victory claim.

The [edge-escape client review](docs/architecture/flag-raid-2026-10-28.md#bounded-edge-escape-client-review--2026-10-28)
ended in defeat1891: edge conditions exercised, but a two-cell oscillation remains;
late income12 vs13. All200 selected ticks accepted, CPU44.79/100ms. Original source
restored, experiment inactive; no comparative benefit established.

The [inactive edge-progress correction](docs/architecture/flag-raid-2026-10-28.md#edge-progress--inactive-correction-2026-10-28)
holds instead of reversing at equal threat margin without inward progress.
175 generated checks pass, including12 new; movement resumes on fresh pressure
or an opened route. No new match or income/survival benefit is established.

The [edge-progress client review](docs/architecture/flag-raid-2026-10-28.md#edge-progress-client-review--2026-10-28)
ended in defeat1932:12 inward arrivals and one hold/resumption observed, but late
income12 vs13 with12 stationary survivors and no admitted regroup/recapture.
All200 selected ticks accepted; CPU47.69/100ms. Original source restored, inactive.

The [generated recovery-admission assessment](docs/architecture/flag-raid-2026-10-28.md#recovery-admission--generated-assessment-2026-10-28)
reproduces stationary12-vs13 income through separate distance/recruitment gates.
Eight new cases accepted;175 unchanged checks reused. Supported static staging is
feasible with observed vacancies, but no runtime correction or live benefit follows.
