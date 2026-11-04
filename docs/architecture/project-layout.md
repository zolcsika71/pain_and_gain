# Project layout

`flag-raid-contest.js` owns the [inactive local mixed-group fallback](flag-raid-2026-10-28.md#local-supported-mixed-quartet--inactive-integration-2026-11-01).
The existing loop passes default-off `raidLocalGroupExperiment` through flag raid;
it requires the raid and group-detour options. Only after original group selection
fails may a quiet deficit admit an already-supported healer/two-ranged/melee
quartet. The same planner, detour, executor map, clocks and four-member support
proofs are reused. Marked roles/state and safe outside-support closure are
rechecked during continuation; ordinary movement after release is unchanged.
The [clock amendment](flag-raid-2026-10-28.md#mixed-recovery-when-the-third-gun-cannot-fit--inactive-correction-2026-11-04)
also permits a local quartet when even the nearest third gun within 24 cannot
assemble and reach the quiet objective under 48. Remote ownership keeps marked
quartets travelling until observed local arrival begins defense.
The option is false and public live evidence qualification remains incomplete.

`src/strategy/melee-travel-passage.js` owns the [inactive shared melee passage](flag-raid-2026-10-28.md#shared-melee-passage--inactive-integration-2026-10-30).
Flag raid admits at most one existing quiet healer/melee formation per observation
when group detour is enabled. A bounded clearance field guides the healer and
followers gather using the existing independent support proof from
`group-travel-detour.js`. Actual steps require current vacancies and reservations;
no persistent membership, route query, timer or movement pass is added. The local
check includes the helper; unsupported geometry retains ordinary selection.

`src/strategy/paired-retreat.js` owns the [inactive paired escape selector](flag-raid-2026-10-28.md#paired-retreat--inactive-runtime-integration-2026-10-30).
`flag-raid.js` collects already-admitted local choices and calls it before the
unchanged contest withdrawal/merge. One tick-local pair may replace its own
escape steps after four-outcome support proofs; no persistent membership,
route query, timer or movement pass is added. Pair diagnostics include reported
work and snapshot member slots. Default-off flag raid and escort remain unchanged.

`src/strategy/group-travel-detour.js` owns the [inactive group-detour integration](flag-raid-2026-10-28.md#bounded-group-detour--inactive-runtime-integration-2026-10-29).
`raidGroupTravelDetourExperiment = false` requires compatible flag raid; the loop
passes the validated option through raid to its existing contest helper. Only
admitted quiet travel, its assembly, or already assembled staging can use the bounded field. Assembly routes
outside guns to vacant support cells while the healer and supported guns hold;
assembled travel shares the ordinary independent support proof. Otherwise
oversized quiet travel shrinks padding to fit the original cell cap, builds goal
and shared-waypoint fields, and selects the healer first with a directional
exclusion for following guns. Current member cells cannot be traversed; no future
vacancy or support is assumed. Already-fitting travel retains its rear waypoint
and original ordering; assembly keeps its original window and single field. See
the [clearance amendment](flag-raid-2026-10-28.md#coordinated-clearance--inactive-runtime-integration-2026-10-29)
for versioned fitted-branch accounting. One selector runs per observation. See the
[assembly amendment](flag-raid-2026-10-28.md#quiet-assembly-passage--inactive-correction-2026-10-29).
Unavailable routes retain ordinary selection. Existing escape reservations may
cancel a certified step into an owned hold before the original single executor.
Group diagnostics expose the new field costs; no new route cache, owner or timer
is introduced. The [strict-goal fallback](flag-raid-2026-10-28.md#strict-goal-progress-fallback--inactive-integration-2026-10-30)
can reduce the existing goal field with at most one extra waypoint-distance cell
when no ordinary waypoint step is legal. Support and work ceilings stay unchanged. The old test fixture re-exports runtime, with no test/Node import
into Arena code. The local check command includes both group helpers. The [staged extension](flag-raid-2026-10-28.md#safe-staged-approach--inactive-integration-and-rated-review-2026-10-30)
uses a bounded safe local approach and the same clearance machinery; its first
rated review rejected ordinary travel-buffer steps, so live acceptance remains failed.

`src/strategy/early-flag-priority.js` owns the [inactive early flag integration](flag-raid-2026-10-28.md#early-flag-priority--inactive-runtime-integration-2026-10-29).
`raidEarlyFlagPriorityExperiment = false` requires compatible flag raid; the loop
passes the validated option into `flag-raid.js`. Only admitted new/retained scout
target ranking changes when enabled. Route/cache lifecycle and the single movement
pass remain shared. The legacy generated fixture delegates to runtime; no Node.js
or test dependency enters runtime. No active deployment or live benefit is implied.

`src/tactics/healing-coordination.js` owns the separate default-off
[bounded healing integration](flag-raid-2026-10-28.md#bounded-healing--inactive-runtime-integration-2026-10-28).
Only compatible active flag raid can enable it. The existing tactics executor
prepares one tick-local model, selects healing in original actor order and feeds
actual call returns directly back to it. Pure healers may redistribute; hybrids
retain ordinary selection and combat compatibility. No movement, route, persistent
state or extra action pass is added. Unsupported observations use ordinary healing.

`src/strategy/two-wing.js` owns the separate default-off
[two-wing runtime candidate](two-wing-test-only-2026-10-27.md#inactive-runtime-integration--2026-10-27).
It derives two six-member formations from observed birth geometry, assembles
through supported direct steps, approaches compactly and uses actual bounded
Arena CostMatrix/searchPath reports for shallow pincer or concentrated routes.
A dedicated executor map enters the original single movement pass; priority or
coordination failure releases all actors to existing ordinary movement/recovery.
Scouts, birth membership, escort, healing and combat remain unchanged. Other
movement experiments must be off; generated qualification is not live benefit.

Its later [compact mode](two-wing-test-only-2026-10-27.md#compact-contact-mode--inactive-integration-2026-10-27)
retains gapped acquisition/travel, then serially reforms through the same controller
before a lane-preserving contact approach. Default mode and switch stay unchanged;
nominal group-readiness evaluation remains outside runtime.

`src/strategy/opening-army-concentration.js` owns a separate default-off opening
filter after departing/centre preparation. It may replace already-safe army steps
with owned holds and own tick-local ordinary scout holds near remaining army
destinations. A loop-private acquisition separation limit follows the existing
mission lifecycle; it never enters route/cache or progress state. One movement
pass still handles every actor. The [concentration contract](opening-centre-support-test-only-2026-10-17.md#inactive-army-concentration-guard--2026-10-27)
defines compatibility, cancellation, bounds and evidence limits. Statements below
that scouts remain ordinary describe the baseline with this new switch off.

Opening's default-off `openingJointProposalsExperiment` and separate
`openingHoldJointProposalsExperiment` use one private shared core in
[`opening-joint-proposals.js`](../../src/strategy/opening-joint-proposals.js)
inside existing departing preflight, before unchanged subset selection and one
centre preparation/movement pass. It adds local route-backed certificates, not
cache writes or searches. See the [current contract](opening-joint-proposals-test-only-2026-10-19.md#current-inactive-runtime-integration)
for configuration dependencies, distinct move-only/hold-aware bounds, release
and generated-only evidence limits. Both switches remain off.

`src/debug/opening-route-probe.js` owns a separate default-off diagnostic switch,
`openingRouteProbeExperiment`. After both opening preparation passes and map
capture, one eligible cache-hit tick may spend one baseline/alternative pair for
the first otherwise-eligible conflicting member by pinned production birth slot,
independent of role/ID. Controlled first-stop eligibility telemetry distinguishes
missing inputs from failed conditions and leaves later gates unknown. In
probe-only mode, results only augment the existing snapshot; they never enter
live routes or commands. Separate adoption authority is described below.
Either switch off bypasses probe evaluation and telemetry work. See the
[bounded probe contract](opening-route-probe-2026-10-18.md).

`src/strategy/opening-route-adoption.js` owns separate default-off gameplay
authority, `openingRouteAdoptionExperiment`. Only with opening and probe enabled
does it capture a comparison before that same pair and compare live/fresh-baseline/
alternative departing admissions afterward. It reuses route validation and
preflight without rerunning the coordinator or centre neighbours. A strict
improvement can atomically replace one cache report and the prepared departing
map while retaining the centre batch; changed frozen inputs cancel both groups.
Probe-only remains observational. See the [inactive contract](opening-route-adoption-2026-10-19.md).

`src/strategy/opening-deployment.js` now owns the default-off
`openingDeploymentExperiment`. It shares capture validation/ranking and the
secondary coordinator's route/cache implementation, but uses distinct tick1
mission admission without pretending centre is already owned or defended.
Opening and post-centre processing occupy one exclusive objective slot before
the same group preflight/single movement pass. See the
[inactive opening integration contract](opening-deployment-integration-2026-10-17.md)
for supported configuration, snapshot-slot diagnostics, bounds and rollback.

During an active opening only, `src/strategy/opening-centre-support.js` prepares
ordinary movement for the two retained birth squads after departing preflight.
The original centre and four-member secondary route cache remain separate.
Secondary destinations reserve first; null holds and centre steps join the same
executor map. Centre failure discards all prepared moves before final logging
and the single movement pass. Capture/termination releases both groups that tick.
Disabled/inactive paths bypass this evaluation; scouts and post-centre movement
are unchanged. See the [current inactive contract](opening-centre-support-test-only-2026-10-17.md#current-inactive-runtime-integration).

`src/strategy/support-locked-engagement.js` now owns the default-off
`supportLockedEngagementExperiment`. It replaces ordinary movement only for
one existing three-pure-ranged/healer squad through the existing execution pass;
priority owners keep control. See its [integration contract](support-locked-engagement-integration-2026-10-17.md)
for input mapping, lifecycle, diagnostics, generated validation and rollback.
Secondary objectives and healer closing remain disabled.

The Screeps Arena client loads `src/main.mjs` from the selected `src/` code directory and calls its exported `loop()` once per tick. This entry point delegates to `runTick()` in `src/loop.js`.

The current tick flow is:

1. `src/arena/observe.js` reads the tick number with `getTicks()`, calls `getObjectsByPrototype` for ScoreFlags and Creeps, retains all observed creeps for logging, then separates owned creeps, living enemies, and damaged living allies.
2. `src/loop.js` updates match-local `src/squads/membership.js` bookkeeping from the owned pre-action creeps, resetting it when the tick counter restarts. `src/debug/replay-evidence.js` observes the resulting state and emits a full version-1 baseline per loaded epoch followed by change-only membership records. Diagnostics do not mutate membership or drive gameplay. The disabled `squadPairExperiment` optionally passes membership to the one-pair movement planner. `src/strategy/objectives.js` selects the first ScoreFlag in the returned order. The `src/config.js` switches independently control `src/strategy/flag-allocation.js` for one bounded scout attempt and `src/tactics/healer-escort.js` for one pre-injury healer/melee pair. The prepared activation enables healer escort while scout allocation remains disabled. Scout allocation changes only that scout's fallback objective, not the globally selected/logged first flag.
3. On the first successful tick, `src/arena/observe.js` samples the 100×100 terrain and all non-creep game objects; `src/debug/game-state.js` emits one `map-state` JSON line. It then emits one `game-state` line on every tick with the tick, selected flag ID, creep ownership/positions/health/fatigue/functioning body-part counts, and flag ownership/effects/scoring rates. With the optional scout experiment enabled, the planner additionally emits structured `flag-allocation` decisions, including the exact `searchPath` result fields used for evaluated routes; only consecutive identical route-free rejections are collapsed. The optional escort emits assignment/release decisions before actions and an assigned-healer movement result when executed. Existing movement and tactical paths emit versioned decisions before commands and attempts immediately after the original command returns. After actions, `src/loop.js` reads elapsed CPU with `getCpuTime()` and the applicable first/ordinary-tick Arena limit. The replay-evidence logger emits that sample, then closes the tick with exact sequence/count metadata. The map is an initial snapshot and does not retain later ownership changes.
4. `src/tactics/movement.js` chooses one movement objective per owned creep. An armed creep approaches the nearest living enemy within five tiles until within its weapon range; a mixed-weapon creep seeks melee range. If no enemy is within five tiles, a target selected on the preceding tick can be retained for one tick at range six. A second outside tick, range seven, lost target, or lost weapon releases it. An in-range combatant holds position. A pure healer with a functioning HEAL part approaches the nearest living damaged ally outside its heal range (four or five tiles away), holds when no such ally exists but one is within three tiles, and otherwise falls back to the first flag. Mixed-role healers keep combat movement. With the optional scout experiment enabled, only the assigned MOVE-only scout receives an alternate flag fallback; combat and healer decisions still take precedence. With the optional escort enabled, one assigned pure healer instead holds within range two of its engaging melee partner or attempts `moveTo(partner)` at range three to five. Any injury still blocks acquisition. An existing pair releases before movement selection when either partner is injured or another injured friendly is within five tiles of the assigned healer; a more distant unrelated injury alone does not release it. The disabled squad-pair experiment coordinates two members only while both select first-flag fallback, yielding to escort and other movement priorities. `src/arena/execute.js` issues at most one `moveTo` or direct `move` command per creep. `src/loop.js` retains per-creep combat targets and the one-attempt experimental states, resetting them when the tick counter restarts.
5. `src/tactics/healing.js` and `src/tactics/combat.js` select eligible actions, which `src/arena/execute.js` issues for each owned creep after movement.

The game-state log is an observation before this tick's actions, not a report of their results. Membership evidence describes the bookkeeping state after its production update; it is not formation or squad-behavior evidence. M2 membership-only, M3 action, and current version-2 CPU-covering closures remain distinguishable. M3 decisions include explicit holds and no-actions; attempts record the original method, argument coordinates, and direct numeric return or `null` when no numeric value was returned. `OK` proves scheduling, not displacement, damage, or healing, and a missing attempt remains unknown. A CPU sample is elapsed wall time through its call; its own emission and the closure follow it, so derived headroom is not guaranteed final headroom or differential logging overhead. The allocation diagnostic describes a planner decision and fallback objective, not an issued `moveTo`, successful movement, capture, or benefit. Escort assignment/release diagnostics describe planner transitions. Health changes across ticks do not by themselves prove action causality. Logging does not change action order.

`src/tactics/combat-approach-support.js` owns the separate default-off
[prepared-approach gate](opening-frontline-support-2026-10-15.md#inactive-prepared-approach-support-gate--2026-10-27).
When enabled, the executor prepares ordinary plans once in original order and
mirrors retreat reservations privately, then defers eligible melee approaches
only when the prepared healer outcomes certify that hold. It reuses the existing
two-pause engagement budget and exact healer commands. No searches, ownership,
tactical changes or second movement pass are added. Opaque first steps use a
conservative adjacent-cell envelope; generated progress is not a live benefit.

`src/tactics/body.js` checks for functioning body parts (`hits > 0`). `src/tactics/targets.js` chooses the nearest eligible target, breaking equal-range ties by ID and then observation order. Movement considers enemies within five tiles; this keeps combat positioning local while preserving the flag objective when enemies are farther away. The local healing candidate counts functioning HEAL parts and ranks living injured owned targets (including self once) within range 3 by `min(HP deficit, nominal capacity)`, then shortest range and lexicographic ID. Capacity is 12 per functioning HEAL at range 0–1 (`heal`) or 4 at range 2–3 (`rangedHeal`); self has no unconditional priority. This stateless selector does not reserve healing or predict engine effects. See the [policy and offline evidence](healing-capacity-selection-2026-10-10.md); the historical baseline instead used self-first/nearest-ally selection. Available healing takes priority over conflicting attacks: `heal` can accompany `rangedAttack`, but not `attack`; `rangedHeal` excludes both attacks. Without healing, adjacent creeps with both attack parts can use both attacks. Tactical actions are chosen after movement commands, using current observed positions rather than predicted positions.

The bot maintains per-creep combat-target IDs and a one-tick boundary-grace counter. Normal injured-ally support is recomputed from current positions each tick; the activated escort experiment can additionally retain one healer/melee pair for at most 12 ticks. The disabled `src/squads/pair.js` experiment uses stable membership to coordinate one combat leader and healer for at most 24 ticks, with a three-tick failed-progress limit. It does not change healing, attacks, or objectives, and does not implement formations, retreat, or overlays. See [pair eligibility, precedence, and recovery](squad-pair-experiment-2026-10-02.md). Further modules belong under the requested `src/` folders only when the corresponding behavior is introduced.

### Isolated squad-membership bookkeeping

The default-off `secondaryObjectiveExperiment` now connects existing membership
to `src/strategy/secondary-objective-plan.js`. It selects one eligible squad,
collects bounded terrain routes, and supplies a separate ordinary-fallback map
to the executor. It does not change the centre supplied to escort, rejoin or
defence. The [integration contract](general-strategy-secondary-objectives-2026-10-16.md)
defines cadence, cache revalidation, one-attempt termination and rollback.
When disabled, no secondary planning, route searches or snapshot fields occur.

`resetMembership()` creates empty match-local state; `updateMembership(previous, {tick, myCreeps})` returns a new state without Arena or Node.js imports. `runTick()` retains the state and supplies the observed owned creep objects, including their body/health/fatigue and any observed death evidence. Initialization requires tick 1 and exactly 14 distinct, living owned creeps with IDs and positions. A late start, incomplete roster, duplicate ID, or invalid tick remains uninitialized with a reason. A tick reset clears it, while a late module reload cannot reconstruct tick 1. `getMembershipState()` exposes the bookkeeping for inspection; the optional squad-pair planner also consumes the current membership without mutating it.

Initial body types classify pure melee, ranged, healer, scouts with MOVE but no action parts, mixed, and unclassifiable members; TOUGH is passive. Functioning parts are checked separately on updates. Eligible pure healers are sorted by ID; each greedily takes up to three nearest still-unassigned capable melee/ranged creeps by Chebyshev distance, then ID. Groups receive stable IDs; scouts, mixed/unclassifiable creeps, and excess combatants remain explicit unassigned members. This is a deterministic grouping rule, not a formation or a claim of optimal composition.

Membership and initial roles do not reshuffle on injury, fatigue, absence, or part loss. A missing member retains its slot; a returned member resumes it. Only an observed owned creep with `hits <= 0` or `exists === false` is tombstoned—absence alone is not death. Tombstones never reactivate within that match, and no slot is automatically filled. Functioning MOVE plus the original role's action part determines current capability; only capable assigned members are marked participating. Fatigue separately controls immediate mobility, and restored parts reactivate the original slot. Unexpected later IDs are explicitly unassigned. These rules are tested with the recorded 14-member starting composition from replay `6abad54f694bbd0e4ecb70df`. The separate enabled pair screen supports only opening following and lifetime release; sustained squad behavior and strategic benefit remain unverified.

Movement ranks targets by linear distance, not terrain route cost. `moveTo` performs navigation and can fail to make progress because of fatigue, missing MOVE parts, obstacles, or congestion. Mixed-weapon closing, competing injured allies, healer exposure, and approach/fallback switching after the one-tick grace are tradeoffs of this policy. The [combat-positioning validation](combat-positioning-validation.md) records map-linked evidence, local checks, and live-runtime limitations.

The opt-in allocation uses `searchPath` with a bounded operation count to require a complete terrain route and estimate steps for the scout and nearby competitors. A competitor must arrive strictly later than the scout estimate plus five steps; equality rejects the target. Terrain routes omit moving obstacles, fatigue, damage, and future enemy decisions; geometric range is used only as a lower bound when it already proves an enemy is farther away. A capture is not undone when the scout returns: the flag keeps scoring and imposing its army-wide penalty while owned. See the [experiment policy](combat-positioning-validation.md#one-scout-flag-allocation-experiment--2026-09-28).

Local Node.js tests import the pure selection and execution modules. Arena-specific imports stay at the observation and tick-orchestration boundaries (`observe.js` and the optional route search in `loop.js`); `package.json` and Node.js test APIs are for local tooling only. Relative imports remain inside `src/`, because Arena uses the directory containing `main.mjs` as the code root.

The default-off `healerUsefulClosingExperiment` passes a bounded, current flag-derived healing multiplier into the executor. After existing owners and pressure retreat, `src/tactics/healer-closing.js` may replace only an ordinary pure-healer hold with a validated range-two-to-one step. It reuses the exported neighbour evaluator and the existing adjacent `move(direction)` actuator. The retained test fixture re-exports this policy rather than maintaining another implementation. Closing never reserves a destination or creates persistent state; disabled mode evaluates neither the policy nor the flag adapter. See the [integration/rollback contract](healer-useful-closing-test-only-2026-10-17.md#current-inactive-runtime-integration).

`src/strategy/flag-raid.js` owns the separate default-off
[flag-capture/evasion profile](flag-raid-2026-10-28.md). Two scouts chain safe
territory targets; the army now actively follows a shared safe-flag field instead
of waiting at spawn. Its private `flag-raid-contest.js` helper can pin a bounded
three-ranged/one-healer group to a valuable flag, assemble with healing access and
selectively close when current nominal strength permits. Other units evade;
reinforcement, health/support failure, stalls or deadline return the group to raid
evasion/travel. It adds no native searches or graph field. Its loop-exclusive
map enters the existing objective-owner/single movement pass; tactical actions
remain unchanged, but raid-time escort acquisition/rejoin are bypassed. It uses
at most2 native queries/maxOps1000, bounded fresh matrices and observed scout-route
progress, plus one per-tick graph field bounded at10,000 cells/80,000 edges. Shared
terrain reads are at most10,000; no formation or survival guarantee. Other profiles/defaults are unchanged.

## Explicit transport and local replay imports

`tools/arena-evaluation.js` owns finite foreground evaluation state, session
budgets, cooperating-client ownership and baseline restoration.
`arena-evaluation-adapter.js` binds explicit new matches to the existing pinned
transport/readers; `arena-evaluation-audit.py` checks optional shared-passage
certificates alongside their existing safety audits. They stay outside `src/`.
Codex supplies actual UI observations and development decisions; no worker or
model API is launched. See [start/resume and evidence limits](arena-evaluation-workflow.md).

`tools/collect-matches.js` is the bounded, opt-in collection coordinator candidate.
Its explicit observed-ID scope, durable queue and finite serial cycles wrap existing
discovery/handoff, not another transport or storage system. The control files live
under the dedicated spool's `collection/` directory. It is not activated; see
[the contract](bounded-collection-coordinator.md) and its focused offline tests.

`tools/retrieve-intent.js` is the explicitly selected single-intent handoff.
It verifies discovery evidence/eligibility under the spool lock, retains a
separate durable association and delegates to the existing worker. It does not
enumerate a backlog or activate watching; see [its contract](explicit-intent-handoff.md).

`tools/discover-matches.js` is the bounded one-shot discovery and durable handoff
command. It reconciles account/arena history from the head, retains raw responses
and unique account/match intents, and explicitly reports coverage gaps. It never
invokes retrieval or starts matches; see [its contract](one-shot-discovery.md).
`tests/fixtures/discovery-qualified.json` retains the partial discovery probe's
exact response bodies; missing positions 40–46 are not synthesized.

`tools/retrieve-match.js` is the explicit finished-match retrieval worker.
`tools/arena-retrieval-session.js` isolates Steam ticket/cookie handling in a
short-lived child with suppressed native output; `tools/retrieval-files.js`
provides residency guards, atomic durable publication and a kernel-held writer
lock. Outputs are a separate per-match raw-response job, never the managed-v2
manifest. The worker reuses only pure validation helpers from `replay-logs.js`;
it invokes no import/review/cleanup entrypoint. See the
[transport/retention contract](explicit-match-retrieval.md).

The local `tools/build-id.js` command generates and verifies `src/debug/build-id.js`. It hashes sorted project-relative paths and exact bytes of runtime `.js`/`.mjs` files under `src/` with NUL separators, excluding the generated file itself and `src/typings/`. The runtime logger emits this ID with pre-action map and game-state entries. The importer records tagged response IDs and a replay association independently of map identity; conflicting tags are rejected, while legacy untagged response provenance stays unknown. See the README for the pre-launch commands and precise hash rule.

`tools/replay-logs.js` is a separate Node.js CLI outside the Arena code directory. It reads cached replay-log responses at startup and polls for changes while the user controls replay playback. Request metadata establishes replay identity; supported version-5 cache framing and gzip payloads yield the original console JSON strings. Arena may join multiple console calls from one tick with a newline; the importer separates and validates each before preserving game-state strings in JSONL. It strictly validates build-tagged membership, action, and CPU evidence alongside the existing allocation and escort diagnostics, retaining original diagnostic lines as typed manifest `otherEntries`, separate from warnings/errors and from game-state JSONL. Per-response `diagnosticCoverage` reports closure, sequence/count gaps, action correlation issues, canonical duplicates, and conflicting record IDs. Typed diagnostics are retained even when their response contains no game state; such evidence-only records do not create JSONL or imply game-state coverage. Missing closure, CPU sample, attempt, or tick remains unknown; legacy, membership-only M2, and M3 responses retain their narrower semantics. Distinct response contents receive separate records, with hash suffixes for JSONL when the replay's canonical filename is occupied. A response's observed tick range does not establish full replay coverage.

The importer extracts the creep-free `map-state` entry, saves its map content with a top-level `checksum` as JSON under `replay_logs/pain_and_gain_map_<UTC-date>.json`, and registers that checksum and map ID in manifest version 2. SHA-256 covers canonical payload JSON plus a newline, excluding only the top-level checksum field; recursive key sorting and array order remain unchanged. A map is validated only when its saved payload passes schema checks and its embedded, registered, and recalculated checksums agree. Identical content reuses a validated registration even across replays. Each replay has its own explicit active map association; there is no global active map. A game-state or typed-diagnostic response arriving before its replay's map is deferred and retried when the map arrives. Every imported record names its map ID, checksum, and file. The JSONL preserves only original game-state console strings. No map is inferred for older unlinked captures.

The explicit `upgrade-map-checksums` command locks the manifest, verifies legacy saved payloads against existing registrations, and atomically embeds missing checksums. It preserves registrations and all manifest bytes, reports failures per map without replacing mismatched values, and is safe to retry. Normal validation requires the embedded field. An orphaned map publication can be reused only after matching the verified incoming payload; a conflicting embedded checksum is rejected. Neither checksum embedding nor validation changes runtime console records.

`replay_logs/manifest.json` has `maps`, `replays`, and `records` collections. File-backed records move from transient import status `pending` to `claim` after JSONL publication; evidence-only records are atomically published directly as `claim`. Task ownership claims are stored separately in `reviews`. Existing `waiting` records migrate to `claim` under the manifest lock without losing checkpoints, map associations, or fingerprints. Records retain source fingerprint, map/build provenance, coverage, other console entries, and per-task review checkpoints. A file-backed record has string `outputPath` and `outputFingerprint` values; an evidence-only record has `null` for both and never creates an empty JSONL. Manifest updates and cleanup share a process lock. A local JSONL file can be explicitly registered only when its replay already has a validated active map association and its game-state flags match that map; JSONL alone cannot prove replay identity. Claims retain records until every claiming task explicitly records examination and completion after saving findings outside the manifest. Only then does the record become `done`; cleanup verifies and deletes a managed JSONL when present, removes the record, and retains map files and registrations. A replay association retains retired fingerprints to prevent unchanged data from reimporting, but not the deleted record's review history. Unregistered reference files are never adopted automatically. Empty version-1 manifests migrate automatically; nonempty version-1 manifests require deliberate migration before using this importer. CLI commands and format limitations are documented in `README.md`.

## Read-only replay analysis

`tools/replay-conversion-fixture.js` is a separate opt-in, synthetic-only
v2-to-schema-1 conversion slice. It reuses core record/review/payload APIs and
durable publication without adding production dispatch or a migration CLI.
See the [slice contract and limitations](replay-conversion-slice.md).

`tools/replay-other.js` supplies the legacy `other` command's native JSONL
serializer and a separately invoked synthetic v3 diagnostic reader. Only the
fixture entrypoint dynamically loads SQLite storage. Its pinned preflight,
bounded output and limitations are documented in the
[M2a record](replay-storage-v3-m2a-2026-10-04.md).

`tools/replay-legacy-reader.js` exposes the separate fixture-only M2b v2
adapter and the opt-in [bounded member stream](replay-legacy-members.md).
The latter exposes complete bounded metadata members, retains unknown values,
and rejects unsupported oversized members; it does not wire production conversion.
The original M2b adapter's private `tools/replay-legacy-json.js` scanner validates a pinned
manifest and selects one diagnostic array without materializing the corpus.
It feeds the same native serializer, imports no SQLite, and changes no existing
command or lifecycle behavior. See the
[M2b record](replay-storage-v3-m2b-2026-10-04.md).

`tools/replay-analysis-fixture.js` is the separate M2c asynchronous v3 input
adapter for explicitly selected logs in marked temporary schema-1/2 roots.
It borrows one coherent pinned snapshot and reconstructs bounded original input
before calling the shared synchronous analysis session. It neither writes
catalog findings nor changes lifecycle state. It is not used by existing
commands. See the [M2c record](replay-storage-v3-m2c-2026-10-05.md).

`tools/replay-score-analysis-fixture.js` is the separate M2d score-only v3
adapter. One score-selection snapshot resolves collection presence, readiness,
global output ownership and pinned original properties/raw responses. Detached
bounded inputs feed `analyzeLoadedScoreReplay` and `analyzeLoadedScoreEvidence`,
sharing the existing score/report algorithms with the synchronous v2 wrapper.
It does not require maps or add SQLite to the v2 dependency path. See the
[M2d record](replay-storage-v3-m2d-2026-10-05.md).

`tools/replay-combined-analysis-fixture.js` is the M2e combined-input adapter.
Its exclusive combined snapshot shares one acquisition and pinned lifetime,
with collection-specific readiness, map and missing-score policies. Shared
M2c/M2d loaders feed the storage-neutral `analyzeLoadedCombinedReplay` boundary;
existing analysis algorithms, CLI dispatch and lifecycle callers are unchanged.
See the [M2e record](replay-storage-v3-m2e-2026-10-06.md).

`tools/replay-review-fixture.js` is the fixture-only M2f claim/examined adapter.
It reads fixed checkpoint facts on the writer's locked connection, changes only
the selected review's authorized properties, and returns a bounded detached
receipt. It never opens evidence or invokes completion/cleanup policy. Repeated
checkpoints do not start a write transaction. See the
[M2f record](replay-storage-v3-m2f-2026-10-06.md) for qualification and limitations.

`tools/replay-analysis.js` implements the deterministic M4 analyzer outside the
Arena runtime. Its importable
`analyzeReplay({ root, replayId, fingerprints?, scoreFingerprints?, reportMode? })`
function and guarded CLI read manifest version 2 directly without invoking the
importer's migration, reconciliation, review, or cleanup paths. It validates the
selected record and source metadata, optional JSONL bytes, raw diagnostics,
replay/map linkage, and both canonical map payload and saved-file hashes.

The analyzer merges selected response chunks across file-backed and
evidence-only records. Exact canonical overlaps are deduplicated with all source
references retained; conflicting variants remain visible and make dependent
conclusions unknown. Complete M2, M3, and CPU-covering coverage remain distinct. Membership is
reconstructed only across uninterrupted complete evidence. Recorded attempts
are checked against pre-action positions and functioning parts without rerunning
selectors. Movement displacement and health deltas use only tick-adjacent
snapshots and are reported without engine-effect causality. The stable JSON
report also derives sampling-point CPU headroom without treating it as final
tick CPU or diagnostic overhead, and is written to stdout only. The CLI defaults
to a compact deterministic summary and accepts `--full-detail` for the original
exhaustive contract; the importable API defaults to full mode for compatibility.
Details and report semantics are in
[deterministic replay analysis](replay-analysis.md).

`tools/replay-production-scope.js`, `tools/replay-production-authority.js` and
`tools/replay-sqlite-consumers.js` provide descriptor-selected leases and shared
SQLite dispatch; `tools/replay-store-migrate.js` connects explicit administrative
preparation, cutover, write enablement and current-state recovery. See the
[production authority contract](replay-production-authority.md). These paths are
validated on generated fixtures only; ordinary deployed storage remains v2.

`tools/historical-index.js` is a bounded, local orchestration layer over that
compact analyzer. Its version-1 selection file names exact managed sources and
documented match context; current sources require a task-specific review claim.
It reads the manifest without lifecycle mutations, validates expected runtime
build IDs, and stores ignored per-replay compact reports keyed to relevant
source/map bytes, selected metadata, analyzer/tool code, and configuration.
Rows keep different opponents, maps, builds, partial coverage, and unavailable
retired sources separate. It does not add gameplay logic, runtime logging, or
counterfactual/strategic conclusions. Commands and limitations are in the
[README](../../README.md#bounded-historical-index); the first bounded decision
is recorded [here](historical-evidence-cycle-2026-10-02.md).


### Inactive outer rally

`src/strategy/outer-rally.js` owns one tick1 whole-army fallback objective behind
`outerRallyExperiment = false`. It ranks flags from current geometry and nominal
penalties, pins one target through capture and releases on invalid binding. It
adds no searches or movement ownership; the loop retains the same ordinary
movement/tactics pass. Other movement experiments except the separate supported
contact, owned-rally healer and ranged-screen options must be off; escort stays
unchanged. See [contract and validation](outer-rally-2026-10-27.md).

### Inactive supported contact approaches

`src/tactics/first-contact-approach.js` owns the separately default-off
`firstContactApproachExperiment`. The existing executor preparation pass supplies
unchanged healer orders and ordinary approach plans. Only eligible pure melee/
ranged approaches may become proven adjacent direct steps or bounded holds,
using the original engagement pause count. Shared outcome projection remains in
`combat-approach-support.js`; its original melee-only option is unchanged and
cannot be combined. One original movement pass executes the plans; healing,
combat, escort, membership and route/cache state are unchanged. This can compose
with the outer objective but is not a whole-army formation controller. See the
[contract and evidence limits](first-contact-approach-2026-10-27.md).

### Inactive proactive rally healer support

`src/tactics/rally-healer-support.js` owns `rallyHealerSupportExperiment = false`.
It requires outer rally plus supported contact and currently owned holding state.
Before the unchanged contact proof, it replaces healthy ordinary healer fallbacks
near that flag with proven holds or unique safe adjacent steps. Injury or any
escort/pair/objective/engagement owner bypasses the whole correction. It preserves
current covered weapons across healer move/stay outcomes; the contact proof then
checks weapon outcomes. At most24 extra cells/terrain reads,25 group proofs and
7,425 support comparisons; no searches, new timers or extra movement pass.
Healing, attacks, ownership and the original two-pause limit remain unchanged.
See [contract and generated-only evidence](rally-healer-support-2026-10-27.md).

### Inactive ranged screening

`src/tactics/ranged-screen.js` owns `rangedScreenExperiment = false`, requiring
supported contact. It postprocesses the same prepared map after unchanged healer/
contact preparation: an isolated multi-shooter entry can spend the original
pause allowance, while an outgunned in-range pure ranged actor can take a unique
supported exposure-reducing adjacent step. Readiness uses conservative prepared
peer envelopes; support uses one same actual healer through every stay/step.
Healer orders, attacks/healing, owners, escort and existing retreats remain intact.
No new timer, query or movement pass; explicit added work and the adverse
strength mismatch are in the [contract](ranged-screen-2026-10-27.md).
