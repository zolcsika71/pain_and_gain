# Opening centre support movement — test-only (2026-10-17)

Current status: **integrated, inactive**. The dated title and evaluations below
are retained history; the [current integration](#current-inactive-runtime-integration)
supersedes their test-only recommendation, not their recorded evidence limits.
No switch is enabled and no trial is prepared.

Original decision: **retain test-only**, not runtime integration or trial preparation.
The original evaluation below predates shared support-scope and occupancy routing;
the [current generated reevaluation](#occupancy-provider-reevaluation-2026-10-18)
uses both corrections without changing this candidate. At that evaluation it remained test-only;
the [shared support contract](objective-travel-support-scope-integration-2026-10-18.md)
and [opening occupancy contract](opening-occupancy-routes-integration-2026-10-18.md)
remain authoritative for production.
Only generated tests/helpers are published. The bounded retained-window extract
and its separate reader entry point remain local evidence; they are not fetched,
hydrated or executed by publication or generated-only validation.
The original evaluation pinned inactive build
`55bf14a37328b727ede0f65d51c75f558f79b51251217bb68627364895958553`.
No runtime, package, switch, build or index changes. Existing preservation
exceptions remain disclosed and untouched; no PNG/managed manifest access.

## Scope and production reuse

The [candidate](../../tests/fixtures/opening-centre-support-candidate.js) intervenes
only during an already active [opening mission](opening-deployment-integration-2026-10-17.md).
It uses the two unchanged retained four-member birth squads; it neither chooses
a healthier force nor changes the departing squad. The two scouts keep ordinary
movement. Centre identity remains the original vulnerability flag, not the
secondary destination. No force is claimed already defending centre.

Reuse production `selectMovementPlan`, `localRetreatStep`,
`secondaryStepSupport`, `selectSecondaryTravelSteps`, `moveCreeps` and
`executeTactics`. The [test transport](../../tests/fixtures/opening-centre-support-world.js)
merges admitted centre steps/owned holds and the already prepared secondary
steps into **one** existing executor pass. There is no second movement pass,
copied combat/healing selector, path search, formation, staging quorum,
persistent pacing state, retry or additional waiting allowance.

Before proposals, evaluate actual ordinary movement and escort/pair ownership.
Any combat, retreat, injury support, melee recovery, escort or pair conflict
hands off before commands and ends the test opening through its existing cancel
seam. Emergency movement/tactics then execute unchanged. This boundary does
**not** promise retained support after ownership is released. Inactive/finished
missions bypass evaluation. The prototype adds no deployed switch.

## Local steps, reservations and safety

For each of the eight centre squad actors, scan at most eight neighbours through
the existing local evaluator. Require known plain terrain, functioning MOVE,
zero fatigue, current vacancy, no existing reservation, no melee reach or newly
entered ranged envelope. Unknown/throwing terrain gives an owned hold. Require
strictly smaller Chebyshev distance to centre; among those cells prefer smaller
Chebyshev then Manhattan distance. Equal-best cells hold rather than introducing
an ID, input-order or reflection-dependent winner. No detour is invented.

Use the existing tick-local reservation `Set` representation, seeded with
external reservations and prepared secondary destinations. This is a local
projection, not persistent arbitration. Cross-centre-squad equal destinations
hold all contenders, before subset admission; no first squad wins. Ordinary
scout `moveTo` next steps remain opaque and can still contend with a destination.
Current occupancy never assumes vacating, swapping or successful engine moves.

Keep each unchanged birth squad's functioning weapon/healer support within3.
In addition to the shared weapon-to-healer check, retain the opening contract's
existing healer-to-at-least-two-weapons quorum for all independent move/stay
outcomes. This is conservative: a weapon keeps one healer covering every
current/next pair; a healer keeps two weapons covering every pair. It is not a
new staging threshold or summed damage/healing prediction. It preserves range3
access, not full adjacent-healing capacity for every healthy unit.

The complete proposed group must pass this support preflight. Otherwise hold
that group, rather than call the selector's support-unchecked fast path. Reuse
the shared maximum-size/common-move subset rule for within-squad convergence,
at most16 unique subsets per four-member squad. Removing moves preserves the
checked success/failure safety; held actors stay owned, not unchecked fallbacks.
At most64 neighbour terrain observations and two bounded subset selections are
added per tick. Existing selector/ordinary movement work remains separate.

The original centre-support cancellation, 24/4 objective query caps,1000 query
ops,40-cell routes,five-tick cache age,60-tick deadline and four unchanged
observations are unmodified. Accepted calls do not advance state; only the next
supplied positions can show progress. Persistent blocking still spends the
opening; there is no rearm/chaining or extra allowance.

## Retained reproduction and explicit evidence gaps

The separate local bounded extract `tests/fixtures/opening-centre-retained-window.json`
contains existing extracted ticks1–4 from replay `6ad3b318abefcb0465c90ae7`, build
`a0a80a0da58b334dd225fc92f35a23af0369241c6e113a1650a46b5dfe6b8f31`.
Its source path/SHA and original membership are recorded in the fixture. No
original cache/replay response, further match, map or terrain was read.
All actors are full health here; functioning counts sum to hitsMax/100 and
suffice for capability/nominal roles. Body-part order is not recovered.

Production reproduces all retained centre `moveTo(centre)` calls at ticks1–3.
At tick4 melee3/4 are (13,15)/(12,15), versus retained healers (12,10)/(15,9):
both weapons are ranges5/6 from them. The unchanged production opening controller
reproduces `centre-mission-unavailable` before a route query. Terrain, ordinary
`moveTo` adjacent paths, collision arbitration and intended centre steps are
missing; **no historical legal alternative or prevented separation is proven**.

The exact start can initialize production membership. All later candidate
terrain/routes/positions are explicitly generated. Supplying unknown terrain
produces no centre steps, not evidence that an alternative was legal.

## Comparisons and retained adverse outcomes

Generated successful positions are supplied only into prior admitted adjacent,
currently empty, distinct destinations. Return stubs do not mutate observations.
These are not a movement simulator or Arena arbitration.

| Case | Result |
| --- | --- |
| Role-separated full roster | Five observations progress both retained squads and the departing squad; initial routing only, unchanged start/deadline |
| Centre healers never displace | Ordinary generated weapons separate; candidate weapons advance within support then hold at its boundary while other useful progress remains |
| Centre/secondary crossing | A centre actor could reach a secondary-reserved (12,12) cell at the next observation; it does not issue that conflicting step. A retained healer's supplied failure remains support-safe |
| Within/cross-squad convergence | Shared bounded common-move subset selection or both cross-squad contenders hold; unrelated safe moves continue |
| All centre proposals blocked/unknown | Owned holds; no invented route. Mission still ends at the original stall/deadline bounds |
| Lost support or higher-priority owner | Cancellation before candidate commands; emergency/healing/attack traces match ordinary execution |
| Rejected/unknown/accepted-without-displacement | No inferred progress or new time; next observation rechecks |

Starting from the retained layout with generated plain terrain/diagonal reports,
centre move counts are **8,2,8,7,4,4** at ticks1–6, while secondary counts are
**3,1,0,0,0,0**. Centre support does not cancel, but secondary congestion still
terminates `no-displacement` at7. This adverse result is retained, not tuned away.
It demonstrates neither a historical alternative trajectory nor useful Arena
arrival/capture. The retained-layout continuation itself has no adjacent
secondary-destination reservation conflict; the separate generated crossing case
establishes that boundary, not this historical start.

## Validation and recommendation

Pure generated checks, with no retained reader in the import graph:

```sh
node --test tests/unit/opening-centre-support.test.js
```

Historical, separately authorized **local-only** retained-extract checks plus
generated continuation (reader and payload intentionally not published):

```sh
node --test tests/unit/opening-centre-support-retained.test.js
```

Combined focused result:24 checks pass (21 generated,3 bounded retained-extract),
no skips. Unaffected accepted production validation is reused. Tests verify all
16 independent movement outcomes per squad, ownership handoffs, real tactical
actions, one-command bounds, determinism under pinned-member renaming/input
order/reflection, malformed fencing, non-displacement and unchanged mission
bounds. No other historical-fixture entry points or existing gameplay suites
are run. The three explicitly selected retained checks read only the bounded
extract above, not an original response.

Development failures were fixture/harness errors: a duplicate observation,
consumed engagement state in a comparison, a convergence fixture with an
unrecognised equal-best tie, and an assumed diagonal rather than the fixture's
supplied horizontal-first route. Receipts retain those failures. No production
defect is claimed or hidden by a runtime change.

Retain this bounded test-only mechanism: it demonstrates useful centre progress,
not just universal holds, while preserving specified support/priority rules.
Do not promote or prepare a match. Unknown terrain, greedy one-step ties,
inability to detour, birth-squad conservatism and opaque ordinary scout/priority
movement remain limitations. The exact-start continuation still stalls the
departing squad. No Arena CPU cost, capture, safe arrival, prevented damage,
survival or strategic benefit is established.

Evidence, outputs and protection hashes:
`/Users/zoltanka/.local/share/pain-and-gain-evidence/opening-centre-support-test-only-20261017-C8eWOD/report.json`.

## Occupancy-provider reevaluation (2026-10-18)

Decision: **retain test-only**. Current inactive runtime is
`af6918502ec81ae1f4f9ebc6f65bf0e2cbfe800ba8a925c03ce4ff7c144fb0ae`.
The centre candidate and its executor transport are byte-unchanged. The new
[generated comparison](../../tests/unit/opening-centre-occupancy.test.js) calls
the existing [occupancy API transport](../../tests/fixtures/opening-occupancy-api-world.js),
production opening controller/cache, group preflight/subset helpers and single
movement/tactics pass. No independent route provider, controller, ID arbitration,
centre threshold, membership, timer or waiting allowance is introduced.

The task's RickStallion review is motivation, not an input: no replay, original
response, extracted observation or historical fixture is read here. Plain terrain,
fixed Arena-shaped corridor responses and next positions are explicitly generated.
The storage CostMatrix double does not find paths. Positive corridor responses
are checked against occupied-cell255 requests, with only the searching origin0.

### Comparison and observation semantics

Centre-only, ordinary split and supported split receive identical complete
observations, production membership and response families for eight ticks.
Only supported split supplies the reference next observations, through its prior
admitted adjacent, empty, distinct steps. Those same positions are then supplied
to the other two modes for a **decision comparison**. This does not predict the
ordinary modes' movement or claim they would produce that trajectory. Unused
legacy report tables are excluded from equality: the current provider reads the
fixed corridor family, not those tables. Return0 alone never changes positions.

| Mode/case | Generated result |
| --- | --- |
| Centre-only on the common observations | Fourteen ordinary centre `moveTo` calls per tick; no opening route requests or objective ownership |
| Ordinary split on the common observations | Same secondary assignment/cache decisions; ten ordinary centre fallbacks, without candidate centre ownership |
| Supported split, successful supplied steps | Centre commands7,8,8,8,8,8,8,8; secondary4,4,1,4,4,4,4,4. Across the seven observed transitions,55 centre and25 secondary admitted steps are supplied as displaced. Every retained weapon/healer and departing member finishes closer to its mission target |
| Centre healers never displace | Ordinary generated advancing weapons trigger `defence-unavailable` at4. Candidate centre-weapon commands6,6,3,1,0,0,0,0; secondary still progresses. Two repeated healer commands at5–8 are **not observed centre progress** |
| Mixed partial execution | Non-displacing retained healers, then departing healer, plus blocked centre actors retain support across seven observations; original start remains1 |
| Unchanged generated congestion | Secondary3,1,0,0,0,0,0; centre8,2,8,7,4,4,0; `no-displacement` at7,28 total queries. This adverse outcome is preserved |
| Escort or new centre injury | Ownership ends before candidate commands; ordinary tactical/priority trace is unchanged. Range-two injury uses the production `rangedHeal`, not prospective adjacent healing |

The positive case pays16 acquisition queries and4 age-five refresh queries at6,
with four cache hits on each other active tick. It demonstrates useful supported
progress, not just assignment or universal holds. An indefinitely stationary
centre healer still limits its weapons' progress; this mechanism cannot promise
sustained whole-army progress under arbitrary failures.

The congestion test imports only the existing **generated** `congestedWorld`,
not the similarly shaped retained payload. Its diagonal response tables and
intersection ties are unchanged. These deliberately convergent responses may
include occupied cells; they test conservative preflight/termination, not what a
real occupancy-aware pathfinder would return. Earlier congestion query counts
changed8→28 when occupancy refresh was integrated, not in this reevaluation.
The earlier generated ordinary support-loss cancellation at4 remains covered;
its first rejection is `defence-unavailable`, not the later stronger centre gate.
No historical alternative to the live tick-eight cancellation is established.

### Validation and limits of this reevaluation

Explicit generated-only entry points (no name filtering):

```sh
node --test --test-reporter=spec tests/unit/opening-centre-occupancy.test.js tests/unit/opening-centre-support.test.js tests/unit/opening-occupancy-routes.test.js
```

The60 checks pass. The21 existing centre checks and30 occupancy checks retain
cross-group reservations/traffic, all move/stay support outcomes, within/cross-squad
convergence, unknown terrain, no-safe-progress holds, current-support loss,
priority/emergency/rejoin/pair boundaries, malformed routes, blocked-cache refresh,
cache expiry/off-path changes and determinism. Nine new comparisons add the
common-observation three-mode chain, longer progress, partial execution, realistic
injury/escort cancellation, all three return classes and unchanged congestion.
Current-tick tactical calls remain production-selected and unchanged; the positive
healthy/distant-enemy chain itself exercises no healing or attacks.

Bounds stay eight centre actors/eight neighbours each,16 subsets per retained
four-member squad, shared reservations, one movement command per actor,24/4
objective queries,maxOps1000,40-cell routes,age5, start1/deadline61 and four
unchanged observations. All-stationary execution ends at5 for accepted, rejected
and unknown return values; absolute timeout still spends no queries at61.
No reservation for opaque ordinary scout steps, detours for centre ties, pacing
state, stronger post-priority-handoff guarantee or extra time is added.

Initial failures were comparison/expectation errors, retained in the receipt:
unused report-table differences; the earlier defence rejection; expecting direct
instead of range-two healing; counting repeated healer commands as progress.
No policy or supplied route was tuned in response. The first run's very large
assertion output was tool-truncated; its available output is retained, not claimed
complete. Subsequent results are compact and retained in full.

Keep this a bounded test-only candidate. Sustained support-safe progress is
demonstrated on supplied geometry, while original congestion and stationary-healer
limits remain. Runtime integration, Arena routing quality/displacement, arrival,
capture, CPU cost and strategic or survival benefit are **not established**.
Evidence and preservation receipt:
`/Users/zoltanka/.local/share/pain-and-gain-evidence/centre-support-occupancy-reevaluation-20261018-12TYsL/report.json`.

## Current inactive runtime integration

Starting build:
`af6918502ec81ae1f4f9ebc6f65bf0e2cbfe800ba8a925c03ce4ff7c144fb0ae`.
New inactive build:
`3aa8a15f0e2923f8df93cbb56ba0f1f23350eb1f8cba25874b17139bd9d67782`.
All config bytes remain unchanged: opening deployment, secondary objectives,
engagement and closing are off; existing healer escort remains on.

### One policy and the single movement pass

[opening-centre-support.js](../../src/strategy/opening-centre-support.js) promotes
the tested policy, without changing its predicates, scoring or bounds. The old
[fixture](../../tests/fixtures/opening-centre-support-candidate.js) re-exports
that implementation and retains only test transport. No parallel planner remains.

[runTick](../../src/loop.js) calls it only after the departing squad has passed
`prepareSecondaryMovement`, while the opening state is active. Inputs are the
same complete pre-action observation, production birth membership, original
`centreId`, prepared four-member secondary move map, Arena terrain lookup and
existing engagement/escort/pair contexts. There are no predicted positions or
fabricated centre ownership. The two retained birth squads contribute eight
actors; the two scouts remain ordinary. No member or route-cache set is enlarged.

Reserve admitted secondary destinations first. Reject cross-centre-squad
convergence, then apply the unchanged stronger full-proposal support quorum and
shared intersection subset selector separately to each retained squad. Null
entries are owned holds. All admitted move/stay combinations retain weapon/healer
access and the two-weapons-per-retained-healer quorum. Current occupancy forbids
vacating-cell entry, swaps and assumed command success. Opaque scout movement
still has no known next-cell reservation.

Only the ephemeral executor map is merged. Centre membership, positions and steps
never enter secondary route caches, progress counters or deadline state. Centre
preparation adds at most eight neighbour checks per eight actors and two selections
of at most16 subsets; it adds no path query. Original24/4 queries, maxOps1000,
40-cell/cache-age5 bounds, start/deadline and four unchanged observations remain.
Centre-only movement cannot replenish a stalled departing mission.

Combat, emergency escape, escort, injury support, melee recovery and explicit
owners are checked before centre proposals. Any failure cancels the existing
mission and **discards the entire prepared map**, including departing steps,
before state persistence, logging or commands. Ordinary priority actions then
execute in the existing pass. No stronger support guarantee applies after release.
Capture and other terminal states release both groups on that tick. Duplicate
ticks spend the attempt; strict new-match rewind resets it. Disabled, rejected,
captured and otherwise inactive missions bypass centre evaluation and its terrain
scans. Post-centre processing is unchanged.

### Per-actor diagnostic provenance

Use existing movement `action-decision.reason` values `opening-centre-step` and
`opening-centre-hold` for retained actors. Departing travel retains
`capture-route-step`/`capture-route-hold`; ordinary/priority reasons remain unchanged.
`actorId`, action coordinates and matching attempts/return codes already identify
the actor and command. No extra records, paths, centre ID arrays or diagnostic
stream are added. Reasons are fixed labels; maximum-length escaped IDs still pass
the existing action validators and complete opening snapshot limit2700.
The four-member snapshot indices continue to refer **only** to the departing
squad, resolved against that same tick's roster; they are not eight centre slots.
Final steps/holds do not explain every internal proposal tie: generated tests
inspect the pure policy result for that finer detail.

### Generated verification and limitations

Before promotion, the new real-tick provenance regression fails `0 !== 8` retained
owned actors; the original23 flow cases pass. After promotion31 flow cases and
372 total explicitly selected generated checks pass. The complete command list
and results are retained in the receipt below. No historical reader is run.

New real-loop coverage includes eight supported observations, partial execution,
cross-centre holds and departing-first reservations, permanent retained-healer
non-displacement, priority cancellation after departing preparation, missing
members, current-support loss, capture plus five released observations, other
termination, duplicate ticks and strict match reset. Every admitted move/stay
outcome is checked per squad, with unchanged current-tick tactical traces and
at most one movement command. The late ownership-conflict case supplies an
explicit generated escort context at the preparation seam; a separate real
escort-selector case retains earlier admission fencing. Neither is a live event.

With supplied horizontal-first responses, centre commands are7,8,8,8,8,8,8,8 and
secondary4 each tick. Only previously admitted empty/distinct adjacent steps are
supplied as subsequent positions. Queries remain16 at1 and4 at6. The earlier
occupancy corridor comparison retains its different secondary sequence4,4,1,4,
4,4,4,4: different supplied response families, not a changed policy threshold.
Ordinary baseline support loss remains covered by the unchanged comparison.
The real-loop congestion still has secondary3,1,0,0,0,0,0, terminating at7 with28
queries. Stationary retained healers eventually stop their weapons, not indefinite
whole-army progress. An all-stationary secondary attempt ends at5 even while
centre actors advance. Terminal diagnostics retain the preceding active counter.

Generated steps, captures and subsequent ownership are supplied observations,
not Arena arbitration or effects. No historical alternative, Arena routing
quality, coordinated arrival, capture, CPU, survival or strategic benefit is
established. Ties, blocked terrain, opaque scouts, congestion and support loss
after priority release remain concrete limitations. No trial is prepared.

### Generated stall analogues — 2026-10-26

[`opening-stall-generated.test.js`](../../tests/unit/opening-stall-generated.test.js)
adds six cases through the existing generated Arena transport and actual
`runTick`, opening controller, centre planner and departing preflight. Only
test-local configuration enables opening; joint proposals, hold-aware proposals,
probe and adoption stay off. Runtime/config/build files and escort are unchanged.

The retained Arm A summary motivated the cases: squad B was stationary over
observations10–26, with64 centre-hold decisions at10–25; departing convergence
accounted for43 actor-ticks. These are observations, not an identified live cause.
The test copies only B's summary positions into an otherwise generated plain
world: all four actors receive safe steps. Summary geometry alone therefore
does not reproduce the live hold.

A separate, explicitly invented support-leash layout blocks only three forward
healer cells. Weapon progress neighbours remain plain and empty but fail support
when the healer stays. Production selects four `no-safe-progress` owned holds.
Opening one healer cell admits a healer-only step, then four steps after its
supplied displacement, without changing support or route reports. Sixteen active
frames with supplied departing progress retain64 B holds; age-five refreshes at
6/11/16 use four queries each. This matches a symptom count, not the live trace.

The departing analogue supplies two converging reports. The unchanged selector
examines16 subsets: two tied size-three maxima retain only their two common
moves. Changing only one supplied actor/target report admits all four through
the existing fast path, with no added queries. Every active frame checks all
move/stay outcomes per squad, healer quorum, occupancy, distinct destinations,
owned holds and one movement command per actor. Unchanged observations terminate
at5; an elapsed-time jump terminates at61, releasing both groups without rearming.

On Node24.19.0, **6/6 new checks** and **68/68 existing centre-support,
centre-occupancy and opening-deployment-flow checks** passed in separate runs.
Syntax, task whitespace and affected links passed. The unchanged runtime build
is `dc0eead71deb40cf2456a15eed3e0f06df39d6a4c53cb9417632569a019eccee`;
no build regeneration or repeated full qualification was needed. Commands,
bindings, an initial test-authoring phase-name error and preservation checks are
retained in
`/Users/zoltanka/.local/share/pain-and-gain-evidence/opening-stall-generated-20261026-97kjcsce/record.json`.

Exact live causation remains unestablished: the allowed summary lacks relevant
terrain, complete current occupancy/reservations, prepared proposal maps and
route/cache reports. Neither the invented walls nor the supplied alternative
route is a proposed gameplay fix or an engine-provided live alternative. Only
summary evidence was read; no replay payload or new match was accessed. The
comparison remains stopped, and these checks establish no Arena CPU, arrival,
survival or strategic benefit.

### Inactive centre first-gate trace — 2026-10-26

`openingCentreTraceExperiment` is separately **off**. This diagnostic requires
opening deployment, supports existing probe/adoption and both joint modes, and
changes no policy. Unknown trace configuration rejects before opening route work;
opening-off behavior ignores it. Existing escort and every gameplay switch retain
their values. Starting composite build was
`dc0eead71deb40cf2456a15eed3e0f06df39d6a4c53cb9417632569a019eccee`;
the new inactive composite build is
`b8c805049557c82d66cf9ad87658b64c6c302c07c9b795b8abb2fb48a2f08c52`.
Both include the previously qualified unpublished retreat correction. Its parked
hunk and immutable publication candidate are preserved; this is a separate delta.

The existing snapshot optionally contains `secondaryObjective.centreTrace`:
`{version:1,status,owned,actors}`. `status` is the actual centre preparation
result; `owned` says whether the centre group remains owned after final preflight
and adoption. Cancellation clears actor rows; later inactive ticks omit the field.
This describes preparation, never a command return or observed displacement.

Each of at most eight rows is
`[rosterSlot,finalStatus,proposedOffset,admittedOffset,gates]`. Resolve `rosterSlot`
against the **same snapshot's full creep roster**, not the departing four-member
slots. Offsets1–8 visit top-left, top, top-right, left, right, bottom-left, bottom,
bottom-right; offset0 means null. `finalStatus` codes are0 no-safe-progress,
1 equal-best-hold,2 cross-squad-convergence,3 group-support-hold,4 subset-hold,
5 admitted. `gates` is an eight-digit string in that same neighbour order:

| Code | First evaluated gate / evidence |
| --- | --- |
| 0 | Not inspected, including whole-actor scan guards; not a terrain failure |
| 1 | Outside board bounds |
| 2 | Terrain was non-plain or unknown, including a caught terrain lookup failure |
| 3 | Existing or departing destination reservation |
| 4 | Currently occupied cell; no assumed vacating |
| 5 | Melee reach exclusion |
| 6 | New ranged exposure exclusion |
| 7 | Does not strictly reduce centre range |
| 8 | Fails the existing all-outcome support/quorum proof with this actor alone |
| 9 | Locally eligible; scoring, ties and group admission can still withhold it |

Later gates for a rejected neighbour remain unknown. Code2 does not establish
wall versus swamp versus unavailable terrain. An all-zero actor row is not eight
rejections; current fatigue/body evidence can explain an unentered scan. No
complete route, hypothetical safe alternative or exact replay reconstruction is
claimed. Existing departing `travel` and action records already supply convergence,
proposed/admitted cells, ownership and command provenance; they are not duplicated.

The optional observer labels the original scan and caller predicates. It adds
zero terrain reads, route queries, cache writes, support proofs, subset searches
or persistent state. Bounds remain64 centre neighbours, two16-subset selections,
24/4 route queries,1000 ops/query,40-cell routes, cache age5, original stall and
deadline, and the single movement pass. The trace is at most320 JSON characters;
the widest conservative snapshot plus the existing900-character probe reservation
is2420, below2700. No new log type or evidence-coverage counter is introduced.

[`opening-centre-trace.test.js`](../../tests/unit/opening-centre-trace.test.js)
passes12 generated cases, including real-loop off/on equality of decisions,
commands, route/cache state and terrain reads; first-gate precedence; unobserved
cells; support/terrain distinction; partial observations, refresh, release,
configuration rejection, late cancellation, supported experiment combinations,
size bounds and byte-preserving generated console extraction. Another349 affected
generated checks across17 caller files pass, including both joint policies and
the4096 support outcomes. Build generation/check, `npm run check`, changed-file
syntax, task whitespace and affected links pass. Runtime/build validation is bound
in the compact record under
`/Users/zoltanka/.local/share/pain-and-gain-evidence/opening-centre-trace-20261026-9iiph986/`.
No historical payload, activation, match, publication or gameplay benefit is
established. The original stopped comparison remains stopped. This diagnostic
can identify gates in a future bounded capture; it cannot fill absent old records.

### Separate one-match diagnostic capture and generated convergence case

After generated qualification, the user's broader foreground authority permitted
one fresh diagnostic test against the pinned zGeneral v37, separate from the
stopped comparison. Match `6adfcd5691848c7c0bea8b76` finished at71 (Arena: defeat),
emitting trace build
`d2db6c0626bde5c5d7a944b74c2e1a45f4e8c475860f65a157ac257734bd1e2e`.
One metadata and one `/log/71` request returned200; no retries or other matches.
The authentication helper released its ticket and exited. The reader extracted
all70 requested ticks with matching build, complete closures and no coverage or
correlation gaps. Independent review validated all observed neighbour-gate codes
against this match's map and snapshots, plus commands, holds, support, query caps
and release. This accepts the diagnostic evidence, not gameplay performance.

In this match, B stayed stationary over observations12–22 (40 holds at12–21).
Its three weapons all proposed(22,15), leaving no common mover across maximal
safe subsets. The healer's forward candidates failed support. From recorded
candidate9 cells, an offline24-assignment proof found one supported three-move
batch: healer(22,17) holds, melee→(21,15), ranged1→(22,15), ranged2→(20,15).
No runtime planner selected or executed this alternative. The mission ended at22
with `no-displacement`, then released both groups with no stale trace. All109
owned steps were observed at their commanded targets next tick. Reported totals:
24 queries,2541 ops,60 cache hits. Ordinary CPU maximum23.37ms/100ms across69
samples; first tick28.89ms/1000ms. No sample reached80%. Own side was player1,
unlike the previous player2 capture; these are not matched comparison or isolated
trace-overhead measurements. The old match's exact cause remains unestablished.

[`opening-centre-convergence.test.js`](../../tests/unit/opening-centre-convergence.test.js)
adds three generated cases: translated geometry, its mirror, and occupied-cell
rejection. Actual production proposals still hold; offline enumeration proves the
unique supported alternative and the existing selector admits it when explicitly
supplied. No proposal policy is replaced. Translation keeps canonical generated
birth clusters disjoint; the initial exact-coordinate setup correctly failed
admission after overlapping a different birth cluster. No runtime fix follows
merely from that fixture correction. The three checks, syntax, whitespace and
affected link pass; unchanged runtime/caller results above are reused.

The disposable source was restored to inactive build `b8c8050…`, and Arena again
selects the original combat source directory. Original Git and parked work are
preserved. Review, metrics, request pins, restoration and the small generated
follow-on delta are retained under the trace evidence root's
`capture-preparation/`. There was no publication, permanent activation, old
payload access or automatic follow-up match. The concrete development target is
general centre proposal coordination with the existing support/tie/occupancy
safeguards; the current policy remains unchanged.

### Inactive centre proposal coordination — 2026-10-26

`openingCentreCoordinationExperiment` is separately **off**. It takes effect only
with active opening deployment through the existing loop/preflight context.
Unknown values reject before opening route work; opening-off ignores the flag.
Existing trace, probe/adoption and both departing joint modes remain supported;
escort and every other switch retain their values. Starting composite build:
`b8c805049557c82d66cf9ad87658b64c6c302c07c9b795b8abb2fb48a2f08c52`.
New inactive composite build:
`165e2752a62020da72cac26b7e540bcb0bbffa8347543c90a86dddf60ff998dc`.
Both include the unpublished retreat and trace prerequisites. Their existing
hunks are preserved; the new integration has a separate before-state and patch.

The same private centre policy collects gameplay-owned candidate cells during
its original neighbour callback, after terrain, reservations, current occupancy,
threat exclusions, strict centre progress and single-actor all-outcome support.
It never reads trace packets or gate codes. Disabled operation keeps the original
proposals, details, work shape, decisions and smaller allocation path.

Only a retained birth squad's original within-squad convergence triggers a
certificate. The objective is maximum **moving actor count**, with no distance,
actor-ID, role or traversal-order tie-break. Actors with no eligible cell hold.
For every other actor, remove already forced destinations and collect singleton
choices simultaneously. Duplicate forced cells, no remaining choices or an
unresolved graph fail the certificate without choosing a winner. At most four
rounds can assign the four members. Completion proves a unique full matching of
all progress-capable actors: its count is an upper bound on any admitted batch,
and each forced choice is necessary in every full matching. The complete batch
must also pass the existing stronger support/healer-quorum proof before use.

This is a conservative certificate, **not a complete supported-assignment
optimizer**. An ambiguous graph can contain only one support-safe assignment,
or support can permit a unique smaller maximum. Neither is claimed solved:
uncertified or support-rejected cases retain the exact original proposals and
their original subset admission. No alternate assignments are enumerated to
manufacture uniqueness. The demonstrated three-move case is certified.

Original cross-squad proposal conflicts bypass coordination for both groups.
After independent certificates, any new cross-group destination conflict restores
both original batches. No squad wins by processing order. Departing destinations
remain reserved before the scan; holds, current occupancy/no vacating, priority
cancellation, membership, ownership/release, current-position tactics, caches,
stall/deadline state and the single movement pass are unchanged.

**Retained ceilings:** 64 centre-neighbour evaluations, two shared selections of
at most16 subsets, zero extra terrain reads or route queries, original24/4 query
limits,1000 ops/query,40-cell routes and cache age5. **Additional bounded local
work:** at most64 cached candidate references, four propagation rounds and128
cached-cell filter visits per squad (256 total), one candidate full-support proof
per squad, and at most32 cross-group cell-pair comparisons. Successful proofs
replace the existing final group proof through a tick-local certificate keyed
by the squad object, so duplicate labels cannot share validation. A
rejected or rolled-back candidate may need its original fallback proof as well:
at most four final full-batch proofs total, instead of the original two. No extra
subset selection, assignment enumeration, search or persistent state is added.
Optional `work.coordination` has at most two internal test-visible work rows;
it is absent when disabled and is not emitted in snapshots. Trace remains
observational and retains its original schema and size bound.

[`opening-centre-coordination.test.js`](../../tests/unit/opening-centre-coordination.test.js)
passes24 generated real-loop/controller cases. Forcing the switch off makes the
three-move regression fail `0 !== 3`; enabling it admits the unique supported
batch. Coverage includes mirrors/renaming/order, ambiguous and duplicate singleton
choices, occupied/reserved cells, a unique matching that fails joint support,
original/new cross-group conflicts, both full16-subset budgets, four propagation
rounds on all eight centre actors, all move/stay outcomes per squad, tracing
on/off equivalence, refresh, partial/non-displacement, cancellation/release,
duplicates/rewind, API-count/tactical equivalence, duplicate squad labels and
supported experiment combinations. All277 selected checks
across12 generated files pass, including unchanged4096 support-outcome coverage.
Build generation/check, `npm run check`, changed-file syntax, task whitespace and
affected links pass. Unchanged shared movement/closing/engagement coverage is
reused; no historical entry point or `npm test` is run.

Commands, exact dependency/runtime bindings, preservation and the task-only patch
are retained at
`/Users/zoltanka/.local/share/pain-and-gain-evidence/opening-centre-coordination-20261026-h856okfg/`.
No activation, match, retrieval, old payload read, worker, storage operation or
publication occurred. Generated admission establishes no Arena displacement,
CPU or strategic benefit. The earlier stopped comparison and failed evidence
remain unchanged. Promotion or a broader optimizer is outside this integration.

### Inactive rotating centre batches — 2026-10-27

`openingCentreRotationExperiment` is separately **off**. It requires active opening
and excludes simultaneous `openingCentreCoordinationExperiment`; both true or an
unknown active-opening value reject before route work. Opening-off ignores these
flags. Existing trace, probe/adoption and both departing joint modes remain
supported. Escort and every other switch keep their values. Starting composite
build: `165e2752a62020da72cac26b7e540bcb0bbffa8347543c90a86dddf60ff998dc`.
New inactive composite build:
`e4736875ff782a431ebad54eeedb6e874af19b172ac31afa95b547cc2bf431f7`.
Unpublished retreat, trace and conservative-coordinator prerequisites are retained
as before-state work, with a separate task-only patch for this integration.

The existing centre core retains its original preflight, gameplay-owned eligible
cells, stronger support proof, conservative certificate and shared final selector.
The rotating mode caches cells during the same scan; diagnostic gate codes never
drive it. Strict Chebyshev centre progress permits at most three neighbours per
actor. Four members therefore contribute at most four choices each including
current-cell hold. Nothing assumes vacating or successful movement.

For each retained squad without an original cross-group conflict, enumerate
complete assignments and require distinct destinations plus the existing
all-independent-move/stay weapon/healer access and two-weapons-per-healer quorum.
Rank safe assignments lexicographically by maximum moving actor count, minimum
sum of the six pairwise Chebyshev distances of final positions, then minimum
total Manhattan distance to centre. A planned final position is only a scoring
input; healing and combat still use actual current positions.

A unique ranked batch needs no tie arbitration. For a residual tie, derive axis
signs from centre minus the squad's mean current position. Canonically order actors
in that physical frame, then order best assignments by their JSON target tuples
in the same frame (null for hold). Select
`(observation.tick - mission.state.selection.startedAt) % tieCount`.
This intentionally **resolves equal optima**, rather than claiming uniqueness.
No actor name, role preference, input order or opponent identity chooses a winner.
Duplicate physical origins, a zero frame axis in a residual tie, invalid/absent
original start or elapsed time60 fall back to the original proposals. No clock
is synthesized and no allowance is replenished. On static inputs a stable tied
set cycles; changing inputs or a shorter stall/deadline have no fairness guarantee.

Original cross-squad conflicts bypass both enumerations. New combined conflicts
restore both original batches, without group priority. Departing/current-cell
reservations, priority cancellation, ownership and holds, membership, caches,
observed-progress timers, original stall/deadline and the single movement pass
are unchanged. A selected support proof is tick-local and keyed by the squad
object; duplicate labels cannot share it. The original final selector still runs
at most once per retained squad. A batch-withheld actor with eligible cells uses
the existing subset-hold diagnostic status; no trace schema or stream is added.
Opaque scout moveTo destinations retain their original reservation limitation.

**Retained bounds:**64 centre neighbours, two selections of at most16 subsets,
zero additional terrain reads/searches, original24/4 route queries,1000 requested
ops/query,40-cell routes and cache age5. Disabled/conservative calls allocate no
rotation enumeration or work rows and retain their original smaller ceilings.

**New local work per retained squad:** at most341 enumeration nodes,256 complete
assignments and256 strong support proofs; at most1536 pair-distance score terms;
at most256 retained winner snapshots of four Map entries each, with at most256
such snapshots allocated during enumeration. Canonical ordering uses at most six
actor comparisons and256 cached keys of at most41 characters. Explicit merge
passes use at most eight passes/2048 key comparisons and two working reference
arrays of at most256 entries each, alongside the winner/keyed-row arrays. The
four-slot traversal and mutable proof Map are reused. All support/scoring
temporaries are bounded by these calls and the existing actor/body limits; their
engine object overhead and GC cost are not a portable byte or CPU guarantee.
Across both squads, enumeration adds at most512 strong support proofs; accepted
winner proofs replace the original final group proof. Fallback/rollback can still
need the original two final group proofs. Existing current-support, per-neighbour
proofs and shared subset checks retain their own bounds. Cross-group checking
adds at most32 destination-pair comparisons. Internal `work.rotation` has at most
two test-visible rows and is not emitted in snapshots.

[`opening-centre-rotation.test.js`](../../tests/unit/opening-centre-rotation.test.js)
passes31 generated real-loop/controller cases. The transport alters only declared
observations, API tables and configuration and calls the real proposal policy.
Forcing rotation off makes the three-step regression fail `1 !== 3`. A separate
duplicate-origin regression initially selected a batch; the physical-frame guard
now falls back before ordering. Coverage includes mirrors/renaming/order, static
rotation/duplicate ticks, independent complete-assignment ranking, unsupported
clocks/ambiguous frames, both full256/341 enumerations, both16-subset budgets,
combined support rejection, held-actor diagnostic masks, occupancy/reservations,
original/new cross-group conflicts, duplicate squad labels, API/tactical/trace
equivalence, refresh, partial/no displacement, error returns, cancellation,
release and supported experiment combinations.

All308 selected checks pass across13 explicit generated files: rotation,
coordination, convergence, trace, generated stall, centre support/occupancy,
opening deployment/adoption flow, joint integration, hold-aware joint, joint
proposals and ordinary tick flow. Unchanged4096 support outcomes remain covered.
Build generation/check, `npm run check`, changed-file syntax, task whitespace and
affected links pass. Unchanged movement/closing/engagement results are reused;
no historical entry point or `npm test` was run. Exact commands, dependency and
runtime bindings, before-state scope and preservation are retained at
`/Users/zoltanka/.local/share/pain-and-gain-evidence/opening-centre-rotation-20261027-__wr8ddu/`.

The earlier offline one-step comparison remains evidence only for its pinned
states, and the short-window trial remains unaccepted with its treatment stopped.
This integration performs no payload reads, activation, match, retrieval, worker,
storage operation or publication. Generated admission establishes no Arena
displacement, CPU or strategic benefit. No live trial or promotion is included.

### Inactive army concentration guard — 2026-10-27

`openingArmyConcentrationExperiment` is separately **off**. The real loop invokes
[opening-army-concentration.js](../../src/strategy/opening-army-concentration.js)
only after successful departing and centre preparation. With active opening,
rotation, conservative coordination, probe and adoption must all be explicitly
false. Unknown concentration values and incompatible combinations reject before
route work. Opening-off ignores the flag and keeps ordinary behavior. Trace and
both departing joint modes remain supported; escort is unchanged. No switch is
activated by this integration.

**Observable criteria:** acquisition pins `D`, the maximum of the66 pairwise
Chebyshev distances among the12 original squad members. Every independently
successful/failed combination of admitted moves must keep their maximum distance
at most `D`. Subsequent observed diameter, departing displacement and unchanged
mission counters distinguish catch-up, resumed route progress and a stall. Scouts
are excluded from this combat/support metric. It measures spatial span, not
combat effectiveness, threat balance or time to contact.

The loop keeps one nullable scalar for the mission; it is set only at tick1 with
the original start1 and cleared on release, disabled mode or strict match rewind.
It never tightens as the rear catches up: available room can subsequently fund
leading movement. It also never expands or resets on refresh, commands, holds or
partial observations. An observed diameter outside the pinned limit cancels all
opening ownership. The unchanged controller handles duplicate/spent attempts,
capture, priorities and time limits before this filter can run again.

For every actor pair, inspect the two move/stay cases and the move/move case
against `D`. If a single move would exceed it, withhold that move. If two moves
together would exceed it, withhold both. Compare original prepared proposals
once; never reconsider vetoes after another veto or choose a winner by ID/order.
No new destination is introduced. Since the input already proves support for
every independent move/stay outcome, replacing any steps with current-cell holds
preserves that proof, retained healer quorum, occupancy and distinct destinations.
Departing reservations are not rescanned after filtering; this can conservatively
retain unnecessary centre holds. No vacating or successful command is assumed.

An ordinary scout within one Chebyshev step of any remaining admitted army
destination gets an owned current-cell hold for that tick, after existing
escort/pair/movement-priority preflight. A scout priority failure discards **all**
prepared moves before state persistence/logging/commands. More distant scouts
remain ordinary. Current scout cells were already occupied during original
preparation; no step into a scout cell or inferred future vacancy is permitted.
This removes our own adjacent scout movement as a potential destination conflict
while ownership applies. It cannot promise displacement against enemy movement
or engine arbitration. Release immediately restores all ordinary priorities.

**Bounds:**66 current distance evaluations, at most198 proposed pair-outcome
evaluations and24 scout/destination distance checks, plus at most two existing
ordinary scout priority selections. At most12 army veto IDs, two scout IDs and
one14-entry output Map; no assignment enumeration, terrain scan, route query or
additional support/subset pass. Original64 centre neighbours, two retained
16-subset ceilings and departing16-subset ceiling remain. Optional joint modes
retain their own ceilings. Original24/4 queries,1000 ops/query,40-cell paths,
cache age5,60-tick deadline and four unchanged observations remain unchanged.
The scalar separation limit grants no additional waiting. Disabled mode invokes
none of this work. These operation counts are not Arena CPU or heap guarantees.

**Diagnostics:** optional `secondaryObjective.concentration` is
`[acquisitionLimit, observedDiameter, armyVetoRosterMask, scoutHoldRosterMask]`.
Bits reference the same tick's complete creep roster, at most28 slots. No IDs,
paths or persistent diagnostic state are added. Withheld actors use
`opening-concentration-hold` in the existing action stream. Original departing
proposals and subset examined/best/tie counts still describe departing preflight;
their final admitted cells become null and hold reason `group-hold` for a veto.
Centre trace preserves the scan gates/proposed offset, but a veto sets final
admitted offset0 and existing status4 (`subset-hold`). The masks distinguish
the later concentration gate. Cancellation emits no concentration tuple and
clears trace ownership. Complete diagnostics retain the2700-character bound.

**Generated qualification:**26 new [real-loop/pair-arithmetic cases](../../tests/unit/opening-army-concentration.test.js)
and444 existing affected checks pass across20 explicitly selected files. The full
selection passed469 checks; final review added unexpected-envelope cancellation
and strengthened two-scout coverage, then all26 new cases passed. Unchanged
caller results were reused. The
transport changes only generated observations, API tables and configuration;
its capture wrappers invoke the actual policies. Forcing only the new switch
off makes the leading-squad regression fail `4 !== 0`. In the generated case,
two catch-up observations reduce diameter15 to14; departure resumes at tick3,
and observed departing progress resets the original counter at tick4. Eight
active supplied frames retain the original age-five refresh and envelope15.
Blocked rear and departing convergence cases preserve holds and release, rather
than inventing routes or extending the mission. Each of three selected frames
enumerates all4096 independent army outcomes; per-squad support/quorum checks,
maximum arithmetic work, scout interference, trace/masks, partial/rejected calls,
capture/cancellation, duplicate/rewind, disabled compatibility and supported
joint configurations also pass. Earlier4096 joint-support outcomes remain covered.

The explicit selection is `tests/unit/{name}.test.js` for:
`opening-army-concentration`, `opening-centre-coordination`,
`opening-centre-convergence`, `opening-centre-trace`, `opening-stall-generated`,
`opening-centre-support`, `opening-centre-occupancy`, `opening-deployment-flow`,
`opening-route-adoption-flow`, `opening-joint-integration`, `opening-hold-joint`,
`opening-joint-proposals`, `tick-flow`, `opening-centre-rotation`, `movement`,
`healer-escort`, `healer-escort-flow`, `healer-escort-disabled-flow`,
`secondary-objective-flow`, `support-locked-engagement`. Use these explicit files,
not `npm test`; entry/import boundaries were checked before execution. Existing
tool imports are used only for in-memory generated parsing/validation, not their
historical-reader commands. Build generation/check and `npm run check` pass.
Runtime and changed-test syntax, task whitespace and affected links pass.

Starting composite build:
`e4736875ff782a431ebad54eeedb6e874af19b172ac31afa95b547cc2bf431f7`.
Inactive resulting build:
`66531fb6cbb1238a6f464fc50e52268d6d2c7e7580e84c9150d91b4d00870c7d`.
Task-only before/after bindings, patch, logs and preservation record:
`/Users/zoltanka/.local/share/pain-and-gain-evidence/opening-army-concentration-20261027-jx4e4gan/`.
Previous retreat/trace/coordination/rotation work remains a prerequisite, not part
of this task's delta. Historical trial failures and differing-terrain comparison
limits remain intact. No payloads, matches, workers or publication are included.

**Limits:** this guard can hold a useful diversion and does not repair blocked
routes or centre proposal ties. A widely spread initial army still has a wide
envelope. Stalls release at the original limit, after which this guarantee no
longer applies. The generated mechanisms do not reconstruct a live cause or
establish Arena CPU, better engagement concentration, survival, capture or
strategic benefit. The completed control/rotation trials establish none of those
benefits for this new policy. Keep it inactive pending separate qualification.

### Exact rollback — separately authorized only

Evidence root:
`/Users/zoltanka/.local/share/pain-and-gain-evidence/opening-centre-support-integration-20261018-SmTnzn/`.

1. Compare current runtime/config hashes with final `report.json`; stop on drift.
   Preserve later work and existing index/PNG/oracle metadata exceptions.
2. Restore only saved `before/src/loop.js`, `before/src/arena/execute.js` and
   `before/src/debug/build-id.js`. Config requires no change; its exact copy is
   retained as a verification pin, not authority to overwrite unrelated drift.
3. Move this task's new `src/strategy/opening-centre-support.js` outside `src/`,
   retaining it in evidence. Leaving an unused module there changes the build.
4. Check, do not regenerate, and require the starting build above. All other
   runtime/package bytes must match their original pins. Do not reset Git.
5. Revert only task-specific test/docs hunks from saved copies/diff after checking
   for later edits; restore the original test-side policy before removing the
   runtime module if those generated comparisons must remain runnable.

This candidate is already inactive. Rollback is not a switch activation or trial
instruction. No package changes, staging, commits or publication occur here.
