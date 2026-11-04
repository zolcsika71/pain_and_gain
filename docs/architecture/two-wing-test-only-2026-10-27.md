# Two supported wings — generated-only prototype, 2026-10-27

Original status: **test-only admission/movement prototype**, outside `src/`. The
later [inactive runtime integration](#inactive-runtime-integration--2026-10-27)
is separately default-off; original prototype results below remain historical.
The prototype has no runtime caller or engine action. It evaluates a
conditional shallow pincer against a concentrated approach on invented geometry;
it does not establish a winning tactic. The [threat-route evaluation](enemy-threat-matrix-test-only-2026-10-27.md#generated-route-evaluation--2026-10-27)
showed why independently routing weapons and healers is insufficient.

## Contract and scope

[`two-wing-candidate.js`](../../tests/fixtures/two-wing-candidate.js) accepts
complete supplied observations, two pinned tactical overlays and caller-supplied
staging/contact/control goals. The overlays are six members each:

| Wing | Pure melee | Pure ranged | Pure healers |
| --- | ---: | ---: | ---: |
| A |2 |3 |1 |
| B |2 |2 |2 |

The14-member friendly observation includes two scouts outside the overlays.
Neither scouts nor production birth-squad membership are reassigned. The actual
membership module still produces its original three bookkeeping squads. Each
wing has a functioning-healer anchor and preserves its observed offsets, rather
than independently routing its members. Mixed nominal roles, lost action/MOVE,
missing/dead members, fatigue or an existing priority owner decline the proposal.
Bodies are bounded to50 known parts, enemies to14, IDs to128 characters and
owner IDs to14. Living enemy weapons define the approach frame; enemy healers
and scouts do not determine its axis. An equal-axis ambiguity declines rather
than choosing by ID. Waypoints are supplied, **not** automatically discovered.

A [generated CostMatrix double](../../tests/fixtures/arena-cost-matrix.js) marks
valid formation-anchor cells by checking every member's translated footprint.
Walls and observed foreign occupancy block an anchor; cost is the maximum
plain2/swamp10 footprint cost. This is a route-cost proxy, not a fatigue or damage
model. Own-group current cells are omitted only during hypothetical whole-shape
routing; first-step admission still forbids entering **any** currently occupied
cell. No assumed vacating, swap, second movement or partial-progress resolver is
installed. The [existing exact finite oracle](../../tests/fixtures/generated-route-oracle.js)
routes at most20×20 anchor cells, retaining all cheapest first steps and step-count
ranges. Every route leg is capped at20 nominal steps. This is not Arena's A* or
the bot's current movement selector.

The pincer uses opposite short staging points on the approach side of the enemy,
then distinct side-contact goals. The concentrated control uses the same twelve
combatants, observed shapes, terrain and occupancy, with direct contact goals in
adjacent lanes. Both staging-arrival and final-contact skew must be at most2
nominal graph steps across every cheapest-route length. At most4 extra steps per
wing are allowed relative to its control. Staging-to-contact lateral difference
is at most4 cells. These are explicit untuned prototype limits, not measured
optimal thresholds or promised arrival ticks. The original per-role threat costs
are unchanged and are not used as a substitute for this formation admission.

At most8×8 joint first translations are checked. Each six-member wing must pass
the unchanged production `secondaryStepSupport` proof across every independent
current/next weapon/healer outcome; duplicate destinations and current occupancy
reject. Safe joint choices minimize maximum remaining waypoint range, then total
range, then squared geometric distance. An equal best score declines instead
of using IDs/coordinates as a residual tie winner. Tests cover rotation, mirror,
renaming and observation/member/group reordering.

A conservative concentration screen counts armed enemies able to reach each
wing's proposed positions. If that count exceeds the wing's functioning armed
member count and the peer cannot currently hit any of those enemies, contact is
rejected. A waiting staging wing under current weapon reach cannot wait for an
unstaged peer. These are **source-count/geometry screens**, not combat-power,
healing-capacity, damage or survival proofs; body counts, health, flag modifiers,
enemy healing and future enemy movement can defeat such a heuristic.

## Lifecycle and bounds

The caller retains a bounded state with goal/member/bounds bindings, offsets,
last observations/proposals, pinned enemy frame, phase and progress counters.
Phases are staging → commit → contact, or concentrated fallback, regroup/released.
Initial route/geometry/timing rejection can select the checked concentrated
control. After pincer acquisition, a failed condition requests regroup with no
movement proposal. **Regroup is a terminal request, not an implemented recovery
path or an achieved formation.** Formation acquisition from actual birth positions,
waypoint selection and general recovery remain unimplemented.

Both wings must be observed at staging before commit. Subsequent positions must
be prior proposed adjacent cells or stays. Partial movement retains healing in
the positive fixture but breaks the pinned shape and requests regroup. Three
consecutive no-progress observations stop the attempt. A deadline pinned at
acquisition is the worst chosen nominal route length plus2, at most42 intervals;
progress, route recomputation and temporary stalls cannot extend it. Duplicates
emit no new proposal; conflicting duplicates, changed bindings, observation gaps,
rewind, malformed retained state, support loss or enemy-frame displacement beyond2
cannot silently restart it. Terminal states never rearm themselves.

Per assessment: at most2 footprint matrices,400 anchors ×6 members each =4,800
footprint checks; at most6 finite oracle calls;64 joint translations;130 shared
support proofs including current support. No shared four-member subset selector
or its16-subset ceiling is changed. Six oracle calls can perform up to12 distance
runs,4,800 settled nodes,1,920,000 selection scans,38,400 distance-edge checks and
19,200 metric-edge checks. These are **Node test operations**, not Arena queries,
CPU qualification or a proposed runtime budget. No production cache/timer changes.

## Generated results

[`two-wing-generated.test.js`](../../tests/unit/two-wing-generated.test.js) supplies
subsequent observations explicitly; proposal acceptance never moves a creep or
resolves an attack. The initial complete roster and gapped formations are invented,
not reconstructed from a replay. The test does not acquire these shapes from an
Arena birth layout. Supplied enemy movement in the dynamic concentration/frame
controls is at most one cell per consecutive observation.

| Observation | Concentrated control | Shallow pincer |
| --- | --- | --- |
| Nominal open-terrain travel to contact |14 steps per wing |14 steps per wing |
| Observations through supplied contact |15 including initial |15 including initial |
| Maximum anchor separation |6 cells |12 cells during staging |
| Anchor separation at contact |6 cells |8 cells |
| Selected outer melee attack directions |Both straight forward |Opposing diagonals toward the outer enemy front |
| Weapons with immediate enemy access at contact |2/5 and3/4 |2/5 and3/4 |

The pincer changes shallow attack angles without adding steps **in this fixture**.
It does not improve immediate weapon participation; four weapons remain outside
attack range at the supplied endpoint. This is not full encirclement, increased
DPS, synchronized engine arrival or evidence that splitting beats concentration.
Both first-batch wings retain healer access across all **4,096** independent
move/stay outcomes. Legal compact-enemy approach observations trigger the
concentration screen at contact. A blocked flank selects the checked control;
a single-cell passage fails the six-unit footprint; a wall away from the anchor
still blocks a goal. Late staging, a five-extra-step backtrack, unsafe range-three
support, assumed-vacating ambiguity, owner/capability loss, partial displacement,
stalls and a pinned deadline remain adverse controls.

**29 checks pass** after inspection of the generated/pure-source import closure.
Run the explicit entry point with Node supporting the existing ES modules:

```sh
node --test tests/unit/two-wing-generated.test.js
```

The initial18/19 run exposed an actual prototype defect: equal total path lengths
hid different staging arrival times. The staging-skew gate was added without
loosening limits. An intermediate26-case run passed; final review separated the
side/control endpoints and added weapon-access assertions, strict state/bounds
checks and legal dynamic observations. One wide-flank fixture landed exactly on
the allowed boundary and was moved beyond it; another advancing-enemy fixture
correctly invalidated a control goal before its intended frame guard, so a legal
retreat was supplied to isolate that guard. Those failures and prior results are
retained. The final29-case suite passes on the bound versions; no prior failure
is relabelled as success.

Syntax, affected links, task whitespace and preservation checks accompany the
record. Unchanged23 matrix,11 routing and482 runtime checks are reused; no repeated
full suite, `npm test` or build regeneration. Runtime build remains
`b50f605e008bef6e14b4f76238400f8ef904992d58f61d9c8260bf5d8ece409a`.
Exact task-only patch, commands, logs and before/after bindings:
`/Users/zoltanka/.local/share/pain-and-gain-evidence/two-wing-generated-20261027-pqth9352/record.json`.

Keep this prototype outside runtime. Formation acquisition/recovery, robust enemy
concentration assessment, full weapon participation, affordable Arena routing and
combat benefit remain unqualified. Runtime ownership, tactics, escort, switches,
Git state, parked work, immutable candidates and closed trial budgets are preserved.
No historical payload, credential, worker, publication or match is involved.

## Inactive runtime integration — 2026-10-27

The later authorized runtime task supersedes the earlier instruction to keep
all implementation outside runtime. The original29-case prototype and its Node
oracle remain unchanged reference evidence. They are **not** imported by Arena.
The sole runtime controller is [`src/strategy/two-wing.js`](../../src/strategy/two-wing.js),
behind `twoWingExperiment = false`; `twoWingMode = 'pincer'` selects an inactive
pincer candidate or `'concentrated'` selects its control. Both modes share the
same formation acquisition, planning latency and resource caps. No switch was
activated; escort remains enabled and its implementation unchanged.

### Mapping and runtime adaptations

The actual loop supplies complete current creep/flag observations, existing
membership, engagements and explicit owners. Admission requires the14-member
preset role composition, at most14 living hostiles/28 observed objects, bounded
IDs/positions/health/fatigue and bodies of at most50 parts. Confirmed dead hostile
objects are normalized out of the living occupancy set. Membership must be
initialized for this tick; late start, missing/bad actors or unavailable APIs
cannot start/restart the attempt. Scouts stay ordinary; birth membership is never
rewritten. The controller starts once at tick1 and retains no external data.

Unlike the prototype, runtime derives formation slots from the observed army.
It considers at most16 physical layouts around the combat centroid with cardinal
enemy-facing orientation, and up to2,400 bounded role permutations. Selection
minimizes maximum displacement, then total displacement and squared distance;
individual slot distances must be at most8. Residual **role matching** ties retain
physical lateral/forward actor order, not IDs. Equal best **layouts** decline.
This explicitly differs from the reference's supplied partition and pose; it is
not a claim of optimal army composition. The resulting six-member templates
retain the2M/3R/1H and2M/2R/2H composition and gapped offsets.

During assembly, four rotating actor slots at most can receive API requests per
tick. Currently supported weapons must retain a single functioning healer witness
across every independent move/stay outcome of the entire proposed12-actor batch.
Only actual adjacent path cells may be added; current occupancy, destination
uniqueness and support are rechecked after each tentative addition. Planning may
wait for an ordinary scout to leave a destination, but never assumes it vacates.
There is no automatic scout command or healer substitution. Every target/route
cell excludes neutral/enemy flags, avoiding incidental combat-unit captures;
existing ordinary scouts can still capture flags under their original policy.

Observed completed assembly enables compact approach. Its lateral alignment
uses adjacent shared goals so that a future goal cannot depend on the peer wing
vacating its current footprint. Forward lookahead is at most8. Both wings retain
their shapes and own healers; their compact separation limit is pinned from the
assembled formation plus2, never ratcheted upward. This is deliberately
conservative around obstacles. A broken shape or unsupported first step releases
instead of installing a new formation-repair policy.

Near the fighting force, runtime derives opposing shallow goals from the observed
armed front/lateral edges. Noncombat enemy creeps do not define those edges.
A two-observation planning phase obtains up to four stage/commit reports, then
up to two control reports. Stored stage/commit footprints are revalidated against
current occupancy/terrain before using their lengths for admission. Scouts and
opponents are allowed to change observations; a newly blocked cached footprint
cannot authorize the pincer. Skew remains at most2 nominal steps at staging and
contact, with at most4 additional steps versus control. Invalid pincer reports
select only a checked control; invalid control reports release. Active stages
obtain fresh actual API reports, never the Node oracle's optimum sets.

### API and work limits

Runtime uses `game/path-finder.searchPath` with actual `CostMatrix` instances,
`maxOps:1000` and at most4 requests per tick across all phases. Each report must
be complete, have valid reported operations, contain at most20 adjacent,
nonrepeated in-bounds cells inside its submitted matrix and end at the exact
goal. Unknown, incomplete, blocked or malformed reports authorize no step;
exceptions terminate the one attempt. Reports prove requested routes, not motion.

One invocation lazily fills a private blocked100×100 base matrix, cloning it for
at most4 bounded rectangles of at most400 anchor cells. Footprint costs use the
maximum plain2/swamp10 member cost; other living creeps and unowned flags block.
Own-group occupancy is ignored only for hypothetical whole-shape routing;
actual first translations still reject **every** current occupied destination.
There are at most11,600 matrix writes,4 clones,9,600 footprint checks and10,000
memoized terrain API reads per invocation; the terrain cap also bounds bad-data
handling. Initial layout work adds at most192 target-cell observations through
that same memo/cap. The diagnostic terrain counter covers that memo only. The
separate ordinary priority preflight can read at most96 local neighbour cells
(12 selectors ×8), making the controller total at most10,096 terrain calls before
existing logging/executor work. Current/tentative support uses at most5 shared
proof calls. The preflight adds at most12 ordinary selector evaluations; its
existing local retreat scan bounds stay unchanged. The original shared
16-subset selector is untouched. These explicit new caps are exclusive to the
new experiment, **not** permission to increase existing opening budgets.

All other movement experiments must be off. Active/unknown wing configuration
cannot coexist with opening route work; active incompatible combinations fail
before competing scout/pair/secondary/opening routes. Invalid modes fail before
wing queries. Strict `true` enables the feature; with opening off an unknown
enable value remains inactive. Disabled operation calls no wing planner, creates
no wing matrices, requests no wing paths and emits no `twoWing` snapshot field.

### Ownership, release and diagnostics

The controller yields before queries to escort/explicit owners, injury, fatigue,
lost capability, retreat, healing/rejoin and existing support-wait priorities.
It can replace only ordinary fallback/approach/in-range selection after that
preflight. Successful groups enter a distinct executor map; owned holds and direct
steps use `two-wing-hold`/`two-wing-step` through the original single movement
pass. Objective/engagement/escort/pair priority still wins. Healing, attacks,
per-actor engagement bookkeeping and original API-return logging are unchanged.
The existing enabled escort can therefore terminate a wing attempt before combat;
this operational limitation is preserved, not bypassed.

`assemble → approach → routes → stage → commit`, or concentrated control, ends
in a one-attempt finished state. Contact hands all actors to ordinary combat;
unsynchronized contact also releases. Loss of shape, unexpected displacement,
pressure while forming/planning/staging, blocked routes, peer concentration,
waiting under fire, unknown inputs or priority conflict release **the entire
owned map in that tick**. Ordinary movement/recovery and tactics then execute.
There is no claim of an achieved regroup: recovery is the existing policy,
not an experimental retreat route or an owned indefinite hold.

Assembly is bounded to20 intervals with6 global no-displacement observations;
formed wings stop after3 no-progress observations. The overall64-interval
acquisition deadline is pinned and never extended. Two explicit planning holds
are excluded from displacement-stall counts, but consume the overall deadline.
Subsequent wing-member positions must be prior proposed cells or stays; partial
assembly can continue, but a partial formed translation releases. API returns,
retargeting, progress and cached reports never replenish a deadline. Duplicate
ticks issue no new wing proposal/search, and only strict match rewind resets
the attempt; existing loop/membership reset semantics are unchanged.

The existing pre-action `game-state` optionally carries a bounded `twoWing`
object: phase/reason, acquisition/deadline, query/operation counts, route-length
tuples, work and a28-slot ownership mask. It contains no actor IDs/full paths.
Actual movement decisions/attempts and the unchanged coverage closure correlate
those slots to actors. Logging does not supply planner inputs or progress.
The generated worst-ID case stays under750 characters for this nested field.

### Runtime qualification and limits

The real-loop transport changes configuration and Arena observations/API reports
only. Its wrapper calls the actual production controller once and captures its
unchanged result; it does not substitute partitions, slots, proposals or policy.
A bounded plain-grid BFS supplies **generated API reports**, not Arena A* or an
engine movement resolver. Later positions are separately supplied adjacent
observations, never inferred from `OK` or opaque scout `moveTo` targets.

The positive generated case assembles the original unformed preset combat roster
by observation10, approaches compactly, plans at36–37, stages38–45, commits46–48
and hands off at49. The control uses the same assembly/approach/planning, then
releases on an unavailable route at47. This is an adverse control result, not
proof that pincer improves combat or that Arena produces either path. Both modes
are runnable; complete control combat engagement is not claimed from this case.
The fixture's ordinary scouts have explicitly declared adjacent observations;
a stationary scout obstruction remains a conservative release case.

Development found and corrected a compact-approach adaptation issue: lateral
misalignment first caused concentrated fallback, while a long lateral goal could
overlap the peer's current footprint. Aligning with adjacent goals preserves the
no-vacating rule; the real-loop regression now requires the actual pincer stage.
Dense healer geometry correctly offered no pressure escape; a separate generated
pure-ranged emergency exercises unchanged retreat priority. Duplicate-report
checks count per-invocation requests rather than all entries sharing a tick.
Original development results and failures remain in the task record.

Final qualification passed **527 checks across33 selected generated test files**,
including33 new runtime checks and4,096 independent move/stay outcomes. Build
generation/check, `npm run check`, changed-test/module syntax, task-patch whitespace
and affected local links passed. The old29 prototype,23 matrix and11 oracle checks
remain separately scoped and were reused without repetition. No gameplay or
Arena CPU benefit follows from these generated outcomes.

Qualified inactive build:
`402175a0ee8fe0ace4b84a7ec3faeaef705504d06581f4480411989072c6cbe0`.
The generated transport enables configuration in memory while retaining the
checked-in inactive build label; its logs are wiring evidence, not an attestation
to an enabled Arena variant. Any future active variant requires its own build
identity generation/check and fresh bounded execution scope.

The compact record, command logs, task-only patch and exact runtime copy are under
`/Users/zoltanka/.local/share/pain-and-gain-evidence/two-wing-runtime-20261027-69b2xlou/`.

`record.json` binds reviewed bytes and preservation; `candidate/src/` is an
inactive runtime-only copy checked against the same identity. Sparse omissions
are not proposed deletions. This composite includes retained unpublished retreat,
concentration and support-gate prerequisites; it is not a publication-isolated
commit tree. No activation, match, historical payload access, worker, staging,
commit, push, cleanup or old-trial-budget reuse was performed.


### Inherited API field correction and first live observations

A subsequent live Arm A test loaded the expected build and began assembly, then
released at11 with `planning-unavailable`; its exact requested terminal tick68
was absent, so the original comparison stopped with independent acceptance failed.
Its request, response, rejection and unspent stopped slots remain unchanged.

Generated inherited-property cases reproduced the same transition/proof count:
spreading an Arena creep into a hypothetical position can lose inherited `body`
and coordinates. Runtime now projects only explicit coordinates and the current
body reference. Both new cases fail before that correction and pass afterward;
**529 affected generated checks across33 files**, build/check and syntax pass.
This does not change query/support/occupancy/ownership limits or escort.

The corrected pincer build then loaded in a fresh authorized match. It assembled,
entered approach at11 and released at40 with `approach-route-unavailable`; it lost
at68. There was no planning exception, logged stage/commit or observed victory.
379 of381 selected assembly/approach steps reached their next observed targets;
reported caps and owned support/command checks showed no violation. Ordinary CPU
peaked15.11ms /100ms, excluding its own logging/closure. This is one bounded live
functional observation, not proof of pincer benefit or a general CPU bound.

The authorized follow-up tests an [outer army rally](outer-rally-2026-10-27.md)
as an alternative to forcing these formations through an unavailable approach.
That switch is separate/default-off and incompatible with wings. The later
combined537-check qualification preserves these529 results and adds eight rally
checks. The working composite identity and task evidence are in the follow-up
contract; original prototype and inactive integration identities above remain
historical bindings. No earlier failed attempt is relabelled.

## Compact contact mode — inactive integration, 2026-10-27

`twoWingMode = 'compact'` is a third mode under the existing
`twoWingExperiment = false`. Default mode remains `'pincer'`; all experimental
switches remain off, escort remains on. This integrates the **contact geometry**
from the [generated group evaluation](group-engagement-readiness-2026-10-27.md),
not its advisory capacity score or test-only planner. No Node/test import enters
runtime. The original pincer/concentrated modes and their historical results above
retain their gapped templates, acquisition, route planning and smaller work bounds.

### Acquisition, ownership and release

The actual loop admits compact mode through the same exclusive configuration
gate before competing route work. Unknown modes or incompatible experiments
decline. Disabled operation is unchanged. Birth-derived assignment, original
three-squad bookkeeping and scouts remain unchanged: the two six-unit overlays
are tactical ownership, not new production membership.

A direct attempt to acquire the contact template from birth failed its first
lateral travel admission in generated testing. Its current-occupancy check was
correct; do not relax it. The integrated mode therefore assembles and aligns in
the original gapped formation. At the existing near-front approach boundary
(forward gap<=14, lateral gap<=2), it pins the contact slots around the **observed
existing anchors**, preserving each wing's acquired members. Matching is by role
and physical lateral/forward order, never ID. Each anchor has two melee at
forward+1/lateral-1,+1, ranged at forward-1/lateral-1,+1 (and+2 for the three-ranged
wing); the second healer is at forward0/lateral+2.

Goals must be plain, distinct, in bounds and outside neutral/hostile flags. The
transition is one explicit planning hold consuming the same overall deadline.
`reform` then uses validated individual Arena path reports to propose at most
**one** adjacent current-empty mover per tick, with owned holds for the other11.
At most4 rotating requests may be attempted; there are no assumed swaps/vacating
or synthetic next positions. Both wings must separately retain one functioning
healer witness through every move/stay combination during reform. Assembly before
that point retains the existing whole-army support scope.

The reform deadline is `min(original deadline, selection tick+32)`, never renewed.
Three consecutive observations with **no group displacement** release; the idle
peer of a serial mover does not independently trip a formed-travel stall. Initial
assembly still has20 intervals/6 stalled observations, formed travel still has3
per-wing stalls, and the acquisition still ends at its original64-interval deadline.
No ordinary two-pause combat budget changes.

Combat-member injury, lost capability, fatigue, escort, movement/rejoin priority or explicit
ownership still releases the complete map before queries. Compact mode also
yields to **any** external map, including a foreign scout destination; it never
routes through an unconsumed external reservation. Other movement experiments,
including centre/opening reservations, are excluded by configuration. Enemy
observations during reform must retain IDs/counts and move at most one cell since
the previous observation. Enemy presence within range5 of any reforming member
releases before movement. Unexpected friendly displacement, observation gaps,
changed mode and newly unowned goal cells also release. A regression reproduced
the missing dynamic flag-cell check before it was corrected; that failure remains
in the task evidence. Ordinary movement/healing/attacks resume in the same tick.

Only observed completed reform admits contact approach. The two existing lanes
are retained and the control goals lie two forward cells short of the armed front,
matching the new melee/ranged offsets. This mode uses the existing concentrated
route/admission branch directly; it does **not** make the pincer stage/control
comparison or inherit its two planning observations. It is therefore not a
matched posture-only comparison with the historical modes. Current occupancy,
all move/stay support, arrival skew, enemy-frame and waiting-under-fire checks
still apply. A partial formed translation releases rather than repairing or
waiting for all weapons to fire. Any contact hands off to the original combat
policies; the new mode does not gate combat on a nominal strength estimate.

### Bounds and evidence

All query, matrix, terrain, footprint, initial matching and overall timing caps
above remain unchanged. Contact goal construction adds12 bounded cells through
the existing10,000-read memo/cap. Reform uses at most10 shared support proof calls
per invocation (two current plus two for each of at most four attempted reports),
versus the original modes' **five**. One emitted mover through the existing direct
action path; no additional movement pass, subset enumeration, cache or tactical selector. Diagnostics
keep the existing bounded phase/reason/work/ownership-mask schema and original
action/CPU closures; `reform` and its finite reasons contain no paths or IDs.

**187/187 generated checks across11 files pass on the final runtime:**57 controller
checks (22 additions) plus130 caller checks. Final review restored the original
old-mode reason expression and indented its unchanged branch, then rebound the
complete affected selection to the final source/build. Selected import/call boundaries were checked:
generated transports read configuration/source only; existing record-validator
imports invoke no storage or historical reader. Prior40 group-evaluation checks
and unrelated runtime coverage remain historical/reused, not new runs.

The nearer-enemy invented plain-grid case assembles by tick10, selects reform
at26, completes16 supplied arrival steps by43 and hands off at55. **7/9** weapons
can fire and all7 issue actual attempts; it does not reproduce the static
9/9 example or establish an improvement against a runtime control. With the
farther enemy, reform starts36, completes53 and the original deadline releases
at65 before contact. Both results are retained. The slow-observation case stops
at its fixed32-interval reform deadline. All4,096 independent formed move/stay
outcomes retain support; a subsequently observed partial translation releases.
Adverse checks cover malformed routes, priority/ownership, advancing pressure,
unknown terrain, dynamic flags, missing/jumping enemies, observation gaps,
non-displacement, masks, action closures and terminal non-rearming.

Build generation/check, `npm run check`, changed-module/test syntax, task-patch
whitespace and added links pass. Qualified **inactive** build:
`418163bf7c871f5d5542c4fb8c6a99ca5dce6034957863ed9b4d48fb413f7c38`.
In-memory enabled tests retain that inactive label: they establish wiring and
generated decisions, not an attested enabled Arena build. API reports are a
bounded generated BFS, later positions supplied observations, never an Arena
pathfinder/engine or HP resolver. No Arena CPU, survival or victory benefit follows.

Compact patch, logs and before/after bindings:
`/Users/zoltanka/.local/share/pain-and-gain-evidence/two-wing-compact-runtime-20261027-htcon5tu/record.json`.
Original HEAD/refs/index/worktrees, unrelated parked work and prior evidence remain
preserved. No activation, match, worker, Git write, payload read, storage work,
cleanup or publication occurred. Closed trial budgets remain closed.

### Prepared two-match policy comparison

A later preparation pins concentrated control then compact mode against exact
zGeneral v37, at most two serial starts with no replacement/retry or old-budget
reuse. Both variants are unapplied patches over one inactive34-file workspace;
23 offline preparation checks pass.187 gameplay checks are reused for unchanged
source/test bytes. Current Arena selection/opponent and configured admission
controls still require fresh live preflight; no activation or match occurred.
The selected window is1..min(150,T-1) plus terminal metadata. Different maps,
sides, lane goals and reform/planning latency prevent posture-only causal claims.
Existing diagnostics allow independent whole-army same-healer support checks,
not private tactical same-wing binding/per-wing-stall proof. Those remain unknown.
Preparation, exact builds, guarded rollback and bounded continuation are recorded in
`/Users/zoltanka/.local/share/pain-and-gain-evidence/two-wing-compact-runtime-20261027-htcon5tu/comparison-preparation-20261027/PLAN.md`.

### Two-slot live review — completed, reform not exercised

The prepared two-start budget was executed once per slot under the user's standing
iterative-testing authority, with no supervisor worker or manufactured approval.
Fresh preflight verified source selection, sole zGeneral v37 and all retained
controls. Five additional state directories were inspected for control metadata;
all were empty. No hold/lock was cleared or bypassed. The candidate11 resolution
remains administrative only, with `authorizesNextTask:false`.

| |Concentrated control |Compact mode |
| --- | --- | --- |
|New match |`6ae102b391848c1793eaaac6` |`6ae103ef91848c1d9eeaaaef` |
|Emitted build |`5b48c0cdb3075d793712bd4c5e10dfd7d06fe889bff3a036b90d1b0a9c65c3eb` |`ba8f0c5fbcacc6afe82a7dd205e8e92ea0e431a69ffa55be15821b1a6a37f9bc` |
|Terminal |Defeat65 |Defeat69 |
|Own side |player2 |player1 |
|Assembly/approach |Assembly1–10, approach11 |Assembly1–10, approach11 |
|Release |Tick17, approach-route-unavailable |Tick24, approach-route-unavailable |
|Observed reform |None |None |
|Selected complete diagnostic ticks |64 |68 |
|Owned steps reaching next observed target |102/103 (one stay) |187/189 (two stays) |
|Ordinary CPU maximum |10.88ms/100ms |10.90ms/100ms |

New finished metadata independently matched the exact zGeneral user/code/version
pins and both emitted build identities. All132 selected ticks were complete with
no interior coverage/correlation issue; terminal ticks65/69 remain boundary unknown.
Observable command count, current-empty/non-wall/unique destinations, ownership
masks/releases, whole-owned-army same-healer outcome witnesses and reported work
limits passed. Private tactical same-wing binding and per-wing stalls are not
emitted and remain independently unknown. These are observable functional results,
**not live qualification of compact reform/contact or a strategic success**.

Both policies stopped before their intended contact behavior. Maps and own sides
differ, so65 versus69 ticks is not an improvement measurement. Release reported
two native requests and only6/7 total operations; do not infer maxOps exhaustion.
The exact failed route/gate is not emitted. Shared approach-route admission is
now the concrete diagnostic boundary to resolve before further contact tuning.
No changes to search caps, ownership, timers or safeguards follow from this review.

In both games centre ownership was first seen at42, followed by two own scout
absences (A43/44; B49/54) without another observed capture. Functioning weapons
were lost before living-creep counts showed the collapse. Current healer proximity
and later healing did not preserve fighting capacity. Enemy concentration with
no observed flag ownership is consistent with combat-first play, not proof of intent.
No victory, reform benefit or differential/total Arena CPU claim is supported.

Only four selected GETs were made across the two new IDs, with no retry/fallback
or historical capture access. Both authentication helpers acknowledged ticket
release and confirmed child exit. After each independent terminal, all34 disposable
runtime pins and the inactive identity were restored, then the exact original
Arena source was visibly restored. Arena-created typing/jsconfig metadata in the
disposable workspace is preserved outside runtime identity. The original checkout,
Git state, unpublished prerequisites, previous failures and admission controls remain
unchanged. Both slots are consumed and the budget is closed; no third start.

Separate independent reviews and complete before/after bindings:
`/Users/zoltanka/.local/share/pain-and-gain-evidence/two-wing-compact-runtime-20261027-htcon5tu/comparison-preparation-20261027/COMPLETION.md`.

### Bounded route-boundary correction — inactive, 2026-10-27

A generated actual-loop reproduction now isolates a blocked **adjacent diagonal
approach waypoint** with a unique clear component. The original controller
released despite that possible progress. A second adverse reproduction exposes
that query-count-only admission can exceed the four matrix-preparation ceiling
when starts are blocked and no native query is spent. Both regressions fail on
the saved original source. These are demonstrated generated failures, **not a
reconstruction or established cause of the two retained live releases**. Their
native report/failed-goal detail was not emitted and cannot be recovered by this
change. No old capture or response was reopened for this task.

The same private route helper now bounds **all path preparations to four** per
invocation, including failed starts. Assembly/reform rotates its cursor when this
preparation budget is used, even with fewer than four native queries. Existing
four-query/maxOps1000, four-clone,11,600-write,9,600-footprint and10,000 memoized
terrain-read ceilings remain unchanged. There is no extra search, matrix, terrain
scan, waiting allowance or movement pass.

Only the approach branch may replace a known blocked adjacent diagonal waypoint:
inspect its horizontal and vertical components in the **already built footprint
matrix**. If exactly one is clear, request that adjacent component using the
original single native query. Both blocked, both clear (ambiguous), cardinal or
longer blocked goals decline. A clear original goal followed by an incomplete or
invalid native report is never retried as an alternative. Other phases retain
their existing endpoint and native-query behavior. At most six additional matrix
lookups per invocation (two approach calls × one goal plus two components) consume
no terrain/API query budget.

A redirected report must resolve to that **one direct step**, not a native detour.
It must still pass complete/report/operation/path checks. The unchanged joint
admission then rejects any current occupied or repeated destination, assumed
vacating, lost same-healer support, pressure or excessive separation. A valid
route outcome is not a committed command or observed displacement. No actor-ID
tie-break, global capacity gate, new option or policy activation is introduced.
All experiments remain off; default pincer and enabled escort are unchanged.

The existing optional `game-state.twoWing` adds at most four bounded `routes`
rows (no IDs, full paths or exception payloads):

`[scope, code, fromX, fromY, requestedX, requestedY, usedX, usedY, reportedOps, reportedLength, componentMask]`

Scope0 means individual assembly/reform;1/2 identify the tactical wing's route
slot, not its member IDs. Unknown/unreported operations/lengths are null; length21
means over the20-cell cap. Component mask is **null when not inspected**,0 for no
clear component,1 horizontal,2 vertical,3 both (unresolved tie). Requested and used
goals distinguish attempted adaptation from accepted commands. `routeBudgetStop`
marks refusal of further preparations before the native-query ceiling is spent.
The existing nested diagnostic remains below750 characters in generated maximum-ID
checks. Diagnostics do not feed planning inputs or extend progress timers.

| Code | First route outcome |
| --- | --- |
|0 |Accepted original-goal report |
|1 |Already at goal, no query |
|2 |Invalid coordinates |
|4 |Rectangle bound |
|5 |Blocked start |
|6 |Blocked approach goal without a unique permitted component |
|7 |Native incomplete report |
|8 |Unknown/malformed report, operations or path length |
|9 |Invalid, blocked, repeated or non-adjacent path cell |
|10 |Wrong endpoint |
|11 |Caught route-preparation/API exception |
|13 |Accepted single-component report |
|14 |Two clear components, unresolved choice |
|15 |Redirected report is not the single direct step |

Final **204/204 generated checks across11 files pass**:74 controller checks
(17 additions),130 caller checks. New coverage includes three modes, both component
directions, a mirrored approach, blocked/ambiguous alternatives, unowned flags,
4,096 independent component-batch move/stay support outcomes, malformed/incomplete
reports without retry, exception redaction, direct-step enforcement and bounded
zero-query preparation/cursor rotation. Existing ownership, all-or-nothing release,
partial displacement, fixed deadlines, support outcomes and diagnostic closures
remain covered. Imports/calls are generated-only; no historical reader executes.

Development evidence retains two fixture corrections: the blocked-start double
needed to preserve its override through clone, and the non-direct-report case
explicitly models an adversarial API matrix mutation. An initial integration
regression changed assembly scheduling by rejecting blocked goals before native
queries; limiting waypoint adaptation to **approach only** and stopping the actor
scan at four preparations restored the existing successful acquisition cases.
No failing result was discarded or described as a live observation.

Build generation/check, `npm run check`, changed-module/test syntax, task-patch
whitespace and affected added links pass. Qualified **inactive** build:
`1473320ede6e214f0e6138a6d34824e5e042bfdd3e8362cd96f79f59bbd55ea2`.
Generated API reports are supplied inputs; no Arena CPU, obstacle-route coverage,
compact live reform or victory benefit is established. The two-slot budget stays
closed, original runtime source selection stays restored, and prior failures and
source copies are unchanged. No matches, activation, workers, Git writes, storage,
cleanup or historical payload reads occurred in this correction task.

Exact task-only patch, before/after bindings, original failures and final logs:
`/Users/zoltanka/.local/share/pain-and-gain-evidence/two-wing-route-boundary-20261027-97utvvfn/record.json`.

### Route-correction live review — one start completed

A separate fresh one-start budget exercised compact mode against the pinned
zGeneral v37 user/code/version. Match `6ae112c991848c7c2beaaca4`, own side player1,
ended in **defeat at70**. Enabled build:
`d9708e709e019f027ceb323beb38b885003475e196029157e9bbba917f337843`.
Both metadata and `/log/70` returned HTTP200, using two GETs and1,834,177 decoded
bytes within the predeclared limits. Authentication ticket release and helper
exit were confirmed. No retry, replacement or follow-up match was started.

All selected ticks1–69 match the build and have complete diagnostic closures;
terminal tick70 remains boundary-unknown. Assembly finished at11. At13 the
component branch requested `(17,12)`, used `(16,12)` and emitted a valid one-step
report; the anchor command and next-observed arrival agree. At14 another valid
component route was accepted, but the combined batch released with
`approach-step-unavailable` before any wing command. Accepted route reports do
not imply committed movement. Five incomplete assembly reports were retained;
there were45 reported native queries/route rows, at most four rows in one tick.
The blocked-start preparation-budget branch and compact reform were not observed.

Private tactical wing membership is not emitted. Independently fitting the
unchanged published gapped templates to both route roots and observed roles and
positions at14 gives **one geometric fit**, forward `(0,1)`. Its proposed cells
converge at `(16,13)`, `(16,15)` and `(16,11)`, two actors per cell. None is a
current-occupancy conflict. This is a derived explanation of valid rejection,
not an attestation of private membership or the cause of earlier live failures.
The next offline case is joint coordination of the two wing translations while
preserving destination uniqueness, support, no assumed vacating and all caps.

The independent observable checks found no command, owned-hold, terrain,
destination, release or reported-cap violation:68 owned steps,67 next-observed
target arrivals, one stay and88 holds. One ordinary `moveTo` return was unknown
at61; it is not counted as a successful return. Same-functioning-healer proofs
use the whole owned army; private same-wing identity/stalls remain unqualified.
Ordinary CPU peaked at17.574075ms against100ms over68 ordinary samples, with no80%
sample. This establishes neither differential CPU benefit nor victory benefit.

Centre ownership appeared at42; scouts were first absent at44 and47, without an
observed secondary capture. At47 our two ready weapon units faced five enemy
ready units, despite healer access for all nine friendly weapons. By69 only one
friendly unit remained while all14 enemies were present. This supports examining
concentration and participation alongside objectives; missing observations are
not exact death/action timestamps or proof of an opponent's internal goal.

The repository runtime was never activated. Disposable runtime and Arena source
selection were restored to the inactive build `1473320e…` and original combat
source. All prior budgets remain closed and previous failures remain preserved.
The204 unchanged generated checks were reused, not rerun. No Git writes,
supervisor workers, storage changes or historical payload reads occurred.
Review, task-only documentation patch and preservation bindings:
`/Users/zoltanka/.local/share/pain-and-gain-evidence/two-wing-route-boundary-20261027-97utvvfn/live-trial-20261027/completion-record.json`.

### Joint adjacent approach — inactive correction, 2026-10-27

The compact controller now selects the two adjacent diagonal approach waypoints
**jointly before either native query**. A generated actual-loop case acquires its
own birth-derived formations, supplies an asymmetric clear-component arrival,
then reproduces the repeated destinations. Both original/mirrored regressions
fail against the saved original runtime. This isolates a mechanism; it is not a
reconstruction of the retained map or private live wing membership.

An initial whole-wing move/peer-hold fallback made immediate progress but blocked
both following routes. Its failing continuation checks remain retained; that
approach was replaced. In the final case both wings take compatible forward
components, and the next supplied observation admits another safe translation.
This is generated progress, not an Arena movement/HP resolver or combat benefit.

Only **compact adjacent diagonal approach** changes. Each of the two existing
prepared footprint matrices offers at most four anchor choices: its clear original
waypoint, each clear axis component and current-cell hold. Own/peer current cells
still block every proposed destination; no assumed vacating, actor-level repair,
extra search, new matrix, cache, priority, movement pass or switch is introduced.
Pincer/concentrated, longer/cardinal routes, assembly, reform and contact routes
retain their previous decisions and smaller ceilings. The earlier unique-local-
component rule remains their contract; compact's joint uniqueness supersedes it
only at this adjacent diagonal boundary, even when its original goal is clear.

At most **16 anchor pairs** are considered. Each builds at most12 destinations and
passes unchanged current-occupancy/uniqueness, move/stay anchor-separation and
future-pressure checks. Rank by greatest total reduction in squared distance to
the two originally requested waypoints, then greatest number of moving wings.
Nonpositive progress, no feasible pair or equal best scores release; actor IDs,
wing order and native report ordering do not arbitrate a tie. Support is **not**
a speculative ranking metric: only the unique geometry winner requests reports,
then passes the original whole-army and separate same-wing support/admission.
Failure releases without searching another pair or retrying a native report.

Every moving wing still requires an actual complete native report ending at the
chosen goal, with exactly **one** adjacent matrix-clear cell. A longer detour,
malformed/incomplete report or exception authorizes no movement. An owned whole-
wing hold spends no query and invents no operations/path report. The branch uses
at most two native requests, two preparations/clones, six matrix option lookups
and four support proofs (including the existing current-support proof), inside
the original four-query/preparation, maxOps1000,11,600-write,9,600-footprint and
10,000-terrain ceilings. No additional terrain reads are needed for pair ranking.
The16 candidate maps add at most5,376 occupancy predicates,1,056 destination-pair
comparisons,64 separation comparisons and2,688 enemy/member pressure predicates,
plus bounded12-member projections. These are code-work bounds, not Arena CPU.
The original shared16-subset selector and compact's10-proof overall cap are unchanged.

Whole-wing holds consume the original per-wing stall allowance. Coordinating is
not a planning exemption: no deadline or stall timer is replenished. Partial
observed formed displacement, stalled/deadline progress, injury, ownership or
priority change still releases the entire map to ordinary movement in that tick.
Scouts, escort, tactics, birth membership and experimental defaults are unchanged.

Diagnostics retain the bounded route tuple and add finite outcomes:

| Code | Outcome |
| --- | --- |
|16 |Accepted joint-selected component when the original waypoint was clear |
|17 |Joint-selected current-cell hold, no native query/report |
|18 |No unique progressing joint pair, no native queries; used goal unknown |

Code13 also covers a joint-selected component of a blocked original goal.
`componentMask` records components inspected for compact joint selection, including
clear original goals. `work.approachPairs` is present only during joint enumeration
and is capped at16; reason `approach-coordinating` identifies an altered goal/hold.
The nested diagnostic remains below750 characters in the escaped128-character-ID
case. Masks and original action/CPU closures still describe actual ownership.

**217 checks accepted across11 generated files:**87 controller checks (13 new),
130 callers. The affected run passed216 and failed only the new renamed-scout
fixture, whose helper compared original IDs with renamed action IDs. Moving those
scouts outside its separately supplied lines corrected the fixture; that one case
then passed. The whole-wing-hold check was also strengthened and rerun with
actual supplied peer progress, confirming that the stationary wing still releases
at its original stall limit. The215 other passing cases were reused. Both new
mirrored batches retain same-wing support through all4,096 independent move/stay
outcomes. Coverage also checks subsequent progress, ties before queries, native
failures/no retries, owned holds, partial/non-displacement release, priority,
maximum16 pairs, telemetry, masks and old-mode compatibility. Import boundaries
are generated-only; production policy is captured unchanged by the transport.

Build generation/check, `npm run check`, changed runtime/test syntax, task-patch
whitespace and introduced links pass. Qualified **inactive** build:
`1881d9a4da51a44b09d57e199ab735a9bb697967757087afb8952ceac34e1d76`.
No new match, activation, Arena CPU qualification, victory, publication, Git write,
worker, storage work or historical payload read occurred. Previous live failures
remain unchanged and their budgets closed. Task patch, logs and preservation:
`/Users/zoltanka/.local/share/pain-and-gain-evidence/two-wing-joint-step-20261027-kjgtivdr/record.json`.

### Joint-approach live review — one start completed

One separate bounded compact-mode test against pinned zGeneral v37 ended in
**defeat at69**: match `6ae119eb91848c6540eaad18`, own side player2. Emitted build:
`8c1dea98416b344015a4021aa5ea546fc8a515f171e602784fd5fd46cbbbc50e`.
All68 selected ticks match the build with complete closures; terminal69 remains
boundary-unknown. No retry, replacement or follow-up match was started.

Assembly ended at11. The joint hold branch executed at23: six owned holds, six
owned steps, all twelve next-observed at their hold/proposed cells. The held
anchor spent no query and invented no report; the peer used one complete native
one-step report with operations0. At24, code18 released both wings before queries.
There were62 reported native queries and65 route rows, at most four per tick;
reported joint enumeration reached16 pairs. No component code16 or reform was
observed, so those branches retain generated-only evidence.

One **derived** fit of the published gapped templates to the fresh map, roles and
route roots faces `(0,-1)`. Its first wing has walls blocking all three inward
choices. The peer diagonal enters current first-wing cells `(72,77)`/`(72,75)`;
its two clear components `(74,76)`/`(75,75)` tie at score `[1,1]`. The all-hold pair
makes no progress. The three reconstructed choices agree with the reported count
and explain a legitimate uniqueness rejection. Private wing membership and matrix
state remain unobserved; this is not an internal-state attestation or an older
match's explanation. The next offline case is bounded obstacle detouring for the
blocked wing, retaining peer occupancy, support and original stall/deadline limits.

Independent observable command, ownership/release, current-empty/unique/non-wall/
unowned-flag destination, whole-owned-army same-healer-product and reported-cap
checks passed.181 owned steps:180 arrivals, one stay;95 owned holds. Private
same-wing binding/per-wing stall state remain independently unknown. Ordinary CPU
peaked22.241213ms/100ms over67 ordinary samples, none at80%; no differential CPU,
compact-reform, survival or victory benefit follows. Different maps/sides are not
a matched comparison. Centre ownership appeared42; scouts first absent44/45,
without secondary capture. At47 firing opportunities were3 versus6; by68 one
friendly unit remained against14 enemies. These are observations, not exact
casualty timestamps or proof of internal opponent intent.

Both selected GETs succeeded, totaling1,824,067 decoded bytes. Ticket release and
helper exit were confirmed. Repository runtime stayed inactive; disposable34-file
runtime and original Arena source selection were restored. Existing217 generated
checks were reused, not rerun. All previous budgets/failures/controls and parked
work remain preserved; no Git write, worker, storage change or historical payload
read occurred. Review, exact documentation patch and preservation receipt:
`/Users/zoltanka/.local/share/pain-and-gain-evidence/two-wing-joint-step-20261027-kjgtivdr/live-trial-20261027/completion-record.json`.

### Bounded obstacle detour — inactive correction, 2026-10-27

Compact approach now has one bounded detour when its joint adjacent selector has
no unique progressing pair **and** one wing has no clear non-hold local choice.
This is not a native-failure retry: neither local prepared matrix has issued a
query yet. A farther goal needs at least two forward cells available under the
existing front-minus12 spacing calculation. Both goals use the same translation,
at most eight forward cells plus the original one lateral cell. Pincer and
concentrated modes, ordinary successful joint choices and near-front releases
keep their existing behavior. All experiments remain off; escort stays on.

The two goals are pinned privately until both anchors are observed there. Fresh
complete native reports are required each tick; no path cache, inferred arrival
or deadline extension is added. Each footprint matrix also reserves the peer's
six final footprint cells, avoiding occupation of its destination during transit.
Current living occupants and unowned flags still block; no assumed vacating.
Malformed/incomplete/exceptional reports still release the entire attempt without
trying another goal or substituting a step. Goal arrival clears the pins and
returns to the original local admission, which can independently decline.

Native first steps may themselves converge. At most three distinct whole-wing
assignments (both steps or one step/peer hold) use **only those reported first
cells**. Empty progress is excluded. Rank by smallest maximum remaining reported
path length, then smallest total; equal best outcomes release without ID/wing-order
arbitration. Only the winner passes the existing whole-army and separate same-wing
support/admission. Reported remaining-length skew above two releases. Planning
holds are not granted: held wings consume their original three-observation stall
limit, and partial displacement, injuries, fatigue, priorities, flags and the
original64-interval lifetime still terminate ownership before ordinary recovery.

Initial selection uses at most four preparations/clones (two local plus two
detour), but only two native queries. Continuing detours need at most two of each;
maxOps1000, report length20, rectangle400, matrix writes11,600, footprint9,600,
terrain10,000 and compact10-proof caps are unchanged. Selected detour batches use
at most four support proofs. `work.detourPairs` is capped at three; its three
12-member maps add at most1,008 current-occupancy predicates,198 destination-pair
comparisons,12 separation comparisons and504 enemy/member pressure predicates.
The peer-goal reservations add at most12 point insertions per tick, no terrain
calls or extra matrix. The existing shared16-subset selector remains untouched.

Route code19 means local matrices superseded before queries (used goal and report
fields remain unknown). Code20 means a complete native report was validated but
the whole wing owns a hold after detour coordination; its actual operations/path
length are retained. Other route codes keep their original meanings. Reason
`approach-detouring` and the existing mask/action closures identify the selected
batch; all four route rows remain below the750-character nested diagnostic bound.

**231/231 generated checks across11 files pass:**101 controller checks (14 new),
130 callers. Both generated obstacle cases fail on the saved original runtime.
With explicitly corresponding mirrored API report order, both variants select
at12 and reach both pinned goals at21, retaining deadline65. All4,096 independent
first-batch outcomes retain same-wing support. A different valid generated report
tie order instead releases on arrival skew; that adverse result remains covered.
The generated BFS supplies reports; later observations are supplied separately.
Neither is an Arena pathfinder, engine movement/HP resolver or reconstruction of
live membership/map.

Development evidence retains failed independent-first-step convergence and a
transient peer-goal blockage; joint native-step admission and peer-goal reservations
corrected those mechanisms. A stall fixture initially expected two further waits,
but two holds were already consumed; the corrected case verifies release on the
next stalled observation. No allowance was increased. Existing near-front/local,
owner, partial/non-displacement, bad report and terrain failures remain covered.

Build generation/check, `npm run check`, runtime/test syntax, task-patch whitespace
and affected links pass. Qualified **inactive** build:
`ce5702cf2e9c631e2aac9bb8b6a4c68b501f3d6b6d857ccbd9c2c5cb21016569`.
No Arena CPU, survival, compact-reform or victory benefit is established. This
correction ran no matches, worker, Git write, activation, storage operation or
historical raw-payload read. Prior budgets and failures remain unchanged. Exact
patch, source/test bindings, development failures and final logs:
`/Users/zoltanka/.local/share/pain-and-gain-evidence/two-wing-obstacle-detour-20261027-c57y_wnd/record.json`.

### Obstacle-detour live review — one start completed

One fresh test against pinned zGeneral v37 ended in **defeat at76**, match
`6ae11f9b91848c0097eaad75`, own runtime side player1. Emitted build:
`b0a61dd7781f7791e31a4506579e4c889bf4d0c04dc785b044222b1fe296f090`.
All75 selected ticks match the build with complete closures; terminal76 remains
boundary-unknown. Joint approach/coordination continued through43. The new detour
and compact reform were not exercised: no code19/20 or detouring snapshot. No
retry/replacement was started; detour benefit remains generated-only.

At44 the controller released with `observation-unavailable`. Compact roster facts
show13 friends after scout1 disappeared; all12 combat members were present, healthy
and unfatigued. The production14-friendly-unit continuation requirement therefore
fails independently of those combat checks. Private membership and later
counterfactual gates remain unverified. The next generated task separates initial
birth admission from ongoing assigned-combat eligibility after known scout loss.

Observable safety passed:411 owned steps,409 next-observed arrivals, two stays,
105 holds; no command, ownership/release, destination, whole-army same-healer-
product or reported-cap violation. Private same-wing binding/stalls remain unknown.
Ordinary CPU max16.920662ms/100ms over74 samples, none at80%; no differential CPU,
survival or victory claim. Centre ownership appeared42; scouts first absent44/45,
without secondary capture. At50 firing opportunities were1 versus5, and all14
enemies remained through75. Missing observations are not exact casualty timestamps.

Both GETs succeeded, totaling1,942,239 decoded bytes; authentication ticket release
and child exit confirmed. Disposable34-file runtime and original Arena source
selection were restored; repository runtime stayed inactive.231 generated checks
were reused. Prior failures, budgets, controls, Git state and parked work remain
preserved; no worker, publication, storage work or historical raw-payload read.
Review, roster summary, exact documentation patch and preservation:
`/Users/zoltanka/.local/share/pain-and-gain-evidence/two-wing-obstacle-detour-20261027-c57y_wnd/live-trial-20261027/completion-record.json`.

### Known-scout continuation — inactive correction, 2026-10-27

Compact mode now separates strict birth admission from continuation. Initial
membership/acquisition still requires14 distinct owned actors and the original
4 melee/5 ranged/3 healer/2 scout composition. Its private state pins the two
original scout IDs. Only an existing compact attempt may then contain12–14
observed friends, with exactly the same12 bound combat actors. Every remaining
scout must match a pinned original ID, whose unchanged membership record is an
initial (`late:false`) scout. Missing known scouts retain their membership slots;
a returned missing scout may resume them. Absence alone is **not death** and no
tombstone, production squad or late member is rewritten or filled.

The complete raw/my/enemy-reference checks and present-member records remain
required. Missing/replaced combat actors, injury, capability loss, fatigue,
priority/ownership, observation gaps and malformed data still reject before
queries or terminate the whole map. Scout absence never restarts acquisition,
reshuffles a wing, replenishes stalls/deadlines or authorizes a command for an
absent actor. Pincer/concentrated retain their original14-friendly continuation
requirement; disabled mode remains byte-compatible at its command boundary.
Scouts' own movement/flag decisions, escort and tactics are unchanged.

The change adds only two bounded private identity pins/checks; no search,
terrain/matrix operation, support proof, movement pass, timer or diagnostic field.
Actual-loop generated cases remove one/two scouts from both API collections,
verify continued12-member ownership/masks/action closures and original membership,
and cover assembly, approach, reform, missing-scout return, unknown late IDs,
combat loss/injury/fatigue, inconsistent collections, external ownership and stalls.
Both continuation regressions fail against the saved original source. No production
formation or policy is substituted by the generated API transport.

**245 checks accepted across11 generated files:**115 controller (14 new),130
callers. The complete affected selection passed243/243; two subsequently appended
assembly/reform cases passed2/2 on the unchanged runtime/build, reusing the243.
Existing4,096 support-outcome checks remain accepted. Build generation/check,
`npm run check`, syntax, task-patch whitespace and affected links pass. Qualified
**inactive** build:
`1dabe5ad9548cf7b1232b74339887cc64b4f160b47ad442fbc0442a1b0ff9369`.
No live counterfactual, compact-reform, Arena CPU, survival or victory benefit is
established. No match, activation, worker, Git write, storage operation or raw
historical-payload read occurred in this correction. The prior trial remains
closed/failed; its retained count/health summary, not raw responses, supplied the
motivation. Exact task patch, bindings, regression and qualification logs:
`/Users/zoltanka/.local/share/pain-and-gain-evidence/two-wing-scout-continuation-20261027-1z74fk1f/record.json`.

### Known-scout continuation live review — one start completed

One test against pinned zGeneral v37 ended in **defeat at73**, match
`6ae122990f32d7fc01bed60b`, own runtime side player1. Enabled build:
`33ce6432c054cb34953d51ceda6f99e098cebeb4b464d5b0bbc165906d39acac`.
All72 selected ticks1–72 have matching build and complete closures; terminal73
is boundary-unknown. Known-scout continuation was exercised42–44: scout1 was
absent42–43, both absent44, with12 observed owned combat actors. At45 the whole
map released `priority-owner` with zero queries. The separate escort event assigns
healer3 to melee1 for local engagement; all12 combat actors remained healthy and
unfatigued. This is an intended priority handoff, not a reason to weaken its guard.
The next offline task examines approach-to-reform timing against that priority.

Observable safety/work checks passed:435 steps,433 next-observed arrivals, two
stays,93 holds;105 reported native queries/106 route rows, approach-pair maximum16.
Joint coordination16–19/35–36 was observed. Detour and compact reform were not.
Private same-wing membership, full native paths, pinned goals and stalls remain
unobservable; whole-army same-healer products are a weaker independent witness.
Ordinary CPU max17.310331ms/100ms over71 samples, none at80%; no differential CPU
or gameplay benefit. Centre ownership appeared42; scouts absent42/44, no secondary
capture. At50 firing opportunities3 versus6; all14 enemies remain through72.

Two GETs succeeded, totaling1,870,214 decoded bytes; ticket release and child
exit confirmed. The prelaunch-pinned independent inspector passed13 preparation
cases; all five post-match checks exited0.245 generated checks were reused.
Disposable34-file runtime restored inactive, original Arena source visibly restored,
repository runtime/config unchanged. Budget closed after one start, no replacement.
Prior failures/controls and Git/parked work preserved; no workers, publication,
storage work or raw historical-payload access. Separate review and exact bindings:
`/Users/zoltanka/.local/share/pain-and-gain-evidence/two-wing-scout-continuation-20261027-1z74fk1f/live-trial-20261027/completion-record.json`.

### Reform-timing boundary reproduction — generated only, 2026-10-27

Four new real-loop cases isolate the policy timing without changing runtime.
On invented observations with forward gap12/lateral gap12, both orientations
continue gapped approach with two native queries. With the same forward gap and
lateral gap0, the controller instead selects its zero-query contact-reform hold,
retaining original members/deadlines. The separate production escort case places
a healthy melee within its engagement boundary after centre ownership; the real
escort assigns and the wing controller releases `priority-owner` before queries,
then remains terminal. No escort policy or wing proposal is substituted.

These establish the current gate/priority interaction, not the private geometry
or a legal trajectory of the live match. The new enemy boundary is an explicitly
supplied observation, not an engine-resolved movement, injury or match replay.
They do not establish that removing lateral alignment, beginning reform earlier
or disabling escort wins. The existing priority guard is working as specified.
The next policy experiment should prepare contact geometry in the safe staging
area, rather than delaying a serial17-step reform until alignment near combat.
Existing occupancy, support, escort and fixed overall deadline must still win.

**249 generated checks accepted across11 files:**245 unchanged qualification
checks reused plus four new cases. Initial execution passed three cases; the
fourth used an incorrect expected diagnostic prefix (`healer-escort` instead of
the existing `escort-`). Only that assertion was corrected and its case passed;
the initial failure is retained. Selected import boundaries, syntax, task-patch
whitespace and affected links pass. No runtime/config/build change or generation,
match, activation, worker, Git write, storage or historical-payload access.
Exact patch, test logs and bounded preservation:
`/Users/zoltanka/.local/share/pain-and-gain-evidence/two-wing-contact-timing-20261027-u1nwpm6k/record.json`.

## Staged contact preparation — inactive alternative, 2026-10-27

`twoWingMode = 'staged'` adds an alternative under the same default-off
`twoWingExperiment`. The actual loop/preflight accepts it exclusively with the
same compatible configuration. Default pincer/off, existing pincer/concentrated/
compact decisions, escort and scouts' own policies are unchanged. No new switch,
module, dependency, membership or movement pass is introduced.

The later [overlapped-travel amendment](#overlapped-staging-travel--inactive-correction-2026-10-28)
supersedes only the no-forward alignment rule below; the original qualification
and live results remain historical.

After observed gapped assembly, this mode aligns laterally with the armed enemy
centre while retaining its forward staging coordinate. Its waypoints have no
forward component. A validated native first step that nevertheless advances along
the original forward axis releases `staging-forward-step`; a detour is not an
exemption. Once lateral gap is at most2, it selects the existing observed-anchor
contact template without waiting for forward gap<=14. It retains the same one
planning hold, plain/distinct/non-flag goal checks and current-empty admission.

During reform, staged mode may admit up to4 compatible individual steps in one
batch, using the existing four rotating path preparations/queries. Every added
step rechecks current occupancy, destination uniqueness and both wings' complete
move/stay support product. No actor assumes another actor vacates. Current support
plus four candidate proofs still totals at most10 shared proof calls. The old
compact mode retains its single reform mover and old near-front selection gate.

After observed completion, staged mode keeps the prepared lanes rather than
chasing subsequent enemy-centre lateral alignment. Existing native approach
queries move toward the armed front, then use the same concentrated contact
branch within forward gap14. Native routes can still detour; endpoints are lane
goals, not engine first-step guarantees. Partial formed translation, pressure,
injury, fatigue, escort/explicit ownership, malformed observations/reports and
missing combat actors still terminate. Known missing scouts remain bound as in
compact mode. The original enemy-frame tolerance, stalled-progress/deadline gates,
64-interval lifetime,32 reform cap, four queries/maxOps1000, matrix/terrain limits
and diagnostic/action closures are unchanged.

### Staged generated qualification and limits

**266/266 checks pass across11 generated files:**136 controller (17 new),130
callers. Real-loop configuration invokes the production policy. Cases cover
mirrored corresponding report order, distant preparation without forward travel,
actual combat handoff, disabled/invalid configuration, real escort precedence,
external reservations, injury/fatigue, dynamic flags, enemy jumps, missing scouts,
stalls, forward-detour rejection, masks/closures and partial translation. Each
parallel reform batch checks all independent outcomes; formed advances also check
all4,096 outcomes. Import boundaries were checked before execution. Existing
modes'249 checks pass on the final source; no historical entry point or npm test.

On the invented static nearer-enemy input, staged selects reform16, observes its
completion24 and hands off52 with7 actual attack attempts. The corresponding
mirrored generated reports give the same trace. Existing compact on that same
static input retains26/43/55. These supplied observations are not Arena engine
outcomes, CPU or evidence of damage/survival/victory improvement.

An invented army advancing one cell every three ticks is an adverse comparison:
compact reforms39 and hands off44; staged reforms24 but releases39 with
`wing-route-unavailable` when its pinned contact route becomes unavailable.
Earlier preparation alone therefore does not solve moving-enemy contact. That
limitation is retained rather than changing the enemy/occupancy guards. The first
serial staged version completed33/handed off61 on the static case; the bounded
parallel batch reduces that latency without extra query/proof allowance. Failed
initial optimistic advancing-enemy expectations and original unsupported-mode
results remain in the development evidence.

Build generation/check, npm run check, changed runtime/test syntax, task-only
whitespace/reverse patch and affected links pass. Qualified **inactive** build:
`83d0befa2a407b74d0aee31c25a0514b00e52c0f6b6029118121133e12c54908`.
No match, activation, worker, Git write, storage work, cleanup or historical raw
payload access occurred during this correction. Prior budgets/failures remain
closed and preserved. Exact seven-file task patch and bounded before/after pins:
`/Users/zoltanka/.local/share/pain-and-gain-evidence/two-wing-staged-runtime-20261027-d00o0nax/record.json`.

### Staged live review — one start completed

Match `6ae127030f32d76d36bed648` against pinned zGeneral v37 ended in **defeat76**,
own runtime side player2. Enabled build:
`0904732bd40b73a64cddce8506db719e2ad98402ee9bf8e83419f51b56269fe8`.
All75 selected ticks1–75 match the build with complete closures; terminal76 is
boundary-unknown. Assembly reached approach11; lateral staging released18 with
`approach-route-unavailable` before commands. Scope1's requested adjacent endpoint
was blocked (code6, no native query); the peer queried, then the entire map released.
No reform or parallel batch observed; preparation/victory benefit remains unproven.

One unique public fit of the documented gapped travel templates to both observed
anchors/roles at18 gives forward(0,-1). Requested scope1 anchor76,89 has a footprint
wall74,89, without foreign occupants/unowned flags. This is derived geometry,
not emitted private identity/matrix data or proof of an alternative route. The
next offline task addresses blocked lateral goals without advancing staging.

Observable checks passed:115 steps,114 next-observed arrivals, one stay,89 holds;
52 reported native queries/53 rows. Same-wing identity/stalls remain unknown.
CPU max8.408564ms/100ms over74 ordinary samples, none at80%; no differential CPU
or strategic benefit. Centre ownership42; scouts first absent49/50, no secondary
capture; at50 firing opportunities0 versus5, all14 enemies remain through75.

The first retrieval helper failed before authentication/HTTP because slot01's
parent directory was missing. Original stderr/failed monitor remain. Under standing
routine-correction authority, only that local parent was created; this exception
to the self-imposed stop rule is explicit in the journal. The helper process was
rerun, with zero failed-HTTP retries and no extra match. Two GETs succeeded,
1,995,680 decoded bytes; ticket release/helper exit confirmed. The prelaunch
staged four-mover reviewer passed11 focused cases; unchanged13 schema cases and
266 generated gameplay checks reused. Five acceptance helpers plus the independent
geometry check exited0. Sources restored inactive, budget closed after one PLAY,
no replacement. Git/parked work, prior failures and controls remain preserved.
Exact separate review, setup failure, documentation patch and preservation:
`/Users/zoltanka/.local/share/pain-and-gain-evidence/two-wing-staged-runtime-20261027-d00o0nax/live-trial-20261027/completion-record.json`.

### Staged lateral obstacle step — inactive correction, 2026-10-27

When a staged, unreformed wing's adjacent lateral goal footprint is blocked,
its existing private matrix may select exactly one alternative: the requested
lateral cell minus one forward-axis cell. That is a backward-and-side step away
from combat, never a forward escape. Its whole footprint must be clear in the
same already-prepared matrix; out-of-bounds, foreign occupancy, unowned flags or
a blocked alternative still decline. No ID/direction arbitration or second goal
search is introduced. Initial birth matching and all older modes are unchanged.

The native query runs once for that selected goal. Existing complete-report,
maxOps1000, path/endpoint/matrix checks apply, with exactly one returned step
required. No incomplete/invalid report triggers another goal/query or substitute
command. The existing no-forward staging, whole-map current-cell/destination
checks, both wings' support product, partial-displacement release, escort and
original timers still apply. At most one additional matrix lookup per affected
wing stays within the existing six-lookup ceiling; two route preparations and
native queries suffice, versus the unchanged overall maximum4.

Route code**21** records this exact staged lateral-to-backward-diagonal redirect
in the existing11-value row: original requested endpoint, actual used endpoint,
actual ops and length1; component mask stays null. No path/member IDs or new
layout/diagnostic field. A future independent verifier must recognize this exact
code geometry before a new live test; the prior trial's pinned inspector remains
unchanged and is not claimed to support future code21 records.

**275/275 generated checks pass across11 files:**145 controller (nine new),130
callers. Two mirrored generated wall cases fail on the saved original controller;
the blocked-alternative case already passed and remains adverse. The correction
selects the native backward-and-side step11 and reaches reform21, retaining
original deadline65, on corresponding generated report orders. Each full formed
batch proves all4,096 independent move/stay outcomes. Other new cases cover both
blocked footprints, incomplete/missing-ops/wrong-endpoint/multiple-step reports,
partial displacement and an unowned flag. Actual production loop/controller and
configuration are used without policy substitution. Inputs are invented terrain/
observations, motivated by the retained compact wall witness; no old raw payload
was read or match reconstructed.

All266 previous cases pass on the final source. Selected import boundaries,
build generation/check, npm run check, runtime/test syntax, task-patch whitespace
and affected links pass. Qualified **inactive** build:
`69a9bc5bf8a86ff1122677a74b697576e589dc345b2705ec27368c6ffea77c92`.
The earlier defeat/setup failure remains closed and preserved. No further match,
activation, worker, Git write, storage work, cleanup or historical-payload access.
No Arena pathfinder, CPU, survival, completed live reform or victory benefit is
established. This narrow step does not establish global obstacle routing or solve
the moving-enemy contact-goal limitation recorded above. Exact six-file task patch,
regressions, final logs and bounded preservation:
`/Users/zoltanka/.local/share/pain-and-gain-evidence/two-wing-lateral-step-20261027-j3f7o_eg/record.json`.

### Lateral-correction live review — one start completed, 2026-10-28

Match `6ae132f20f32d7bc42bed6db` against pinned zGeneral v37 ended **defeat77**,
own runtime side player1. Enabled build:
`1eca1c929def1ef42c96e4c3dc9bf06ba68df2b4f8b0ff6b1f519c9a49b32273`.
All76 selected ticks1–76 match build with complete closures; terminal77 unknown.
Assembly reached approach11, released25 `approach-route-unavailable`. Scope1's
lateral requested goal29,9 is blocked (code6); the peer query succeeds but the
whole map releases before commands. A unique public gapped-template fit gives
forward(0,1), requested-footprint walls31,11/31,9 and backward-footprint wall31,10.
Both options are unavailable. This supports the intended decline, not a private
matrix/membership attestation or proof of another route. No code21 or reform
observed; no replacement match to obtain coverage. Next offline task measures
whether lateral-first travel is feasible before further local exceptions.

Observable checks pass:201 steps,199 next-observed arrivals, two stays,87 holds;
67 reported native queries/68 rows. Private same-wing identities/stalls unknown.
CPU max10.483279ms/100ms over75 samples, none at80%; no matched CPU or victory
benefit. Centre ownership42; scouts absent52/53; no secondary capture. At60 firing
opportunities1 versus5; all14 enemies remain through76. Two later ordinary moveTo
returns are nonnumeric/unknown, not successful calls or owned-move violations.

The prelaunch code21 inspector passed24 focused cases, reusing13 older schema
cases and11 unchanged reviewer cases;275 gameplay checks reused. Five post-match
checks plus the public wall-fit check exited0. Two GETs HTTP200,2,099,306 decoded
bytes; ticket release/helper exit confirmed. Parent evidence directory prepared
before dispatch; no setup or HTTP retry. Sources restored inactive, budget closed
after one PLAY, no workers/publication/storage work or raw historical reads.
Exact separate review, task-document patch and preservation:
`/Users/zoltanka/.local/share/pain-and-gain-evidence/two-wing-lateral-step-20261027-j3f7o_eg/live-trial-20261028/completion-record.json`.

### Diagonal travel feasibility — generated-only assessment, 2026-10-28

Two new actual-loop cases test large separation along both axes, with a static
army and an explicitly supplied one-cell diagonal advance every three ticks.
They do not reconstruct either live map or run an Arena movement/HP engine.
The initial expectation of a contact handoff was falsified; the failed hypothesis
is retained rather than presented as a repaired runtime regression.

On the static input, compact selects reform53 and expires at65 before completing;
staged selects53, completes61, then releases `approach-step-unavailable`. With
advancing observations, compact selects42 and releases48 under assembly pressure;
staged completes50, then releases on the same step-admission gate. Actual native
first-step reports in each staged case translate three actors into cells still
occupied by friendly members. The current-cell guard correctly rejects that map.
The report matrix excludes foreign occupants but not the group's own first-step
conflicts; this is a concrete query/admission mismatch to investigate next.
Filtering those candidates must preserve occupancy and support checks. It does
not by itself solve the lateral-first travel latency or imply a victory.

Both final cases pass, retain deadline65, release all ownership and never rearm.
**277 generated checks accepted:**275 previous unchanged cases reused plus these
two; no passing full suite repeated. The unchanged runtime/import dependencies
remain bound to inactive build
`69a9bc5bf8a86ff1122677a74b697576e589dc345b2705ec27368c6ffea77c92`.
Changed-test syntax, task-only whitespace/reverse patch and affected links pass.
No runtime/config/build change, generation, new match, activation, worker, Git
write, storage/cleanup or historical raw-payload read. Existing trial remains
closed and restored. Exact four-file test/document delta and bounded preservation:
`/Users/zoltanka/.local/share/pain-and-gain-evidence/two-wing-staging-schedule-20261028-2xjqbu86/record.json`.

### Staged formed-route first-step occupancy — inactive correction, 2026-10-28

Only staged mode after observed contact reform changes. Each group route builds
a private set of its six current member cells. For the eight anchor neighbours,
a translated footprint touching one of those cells is blocked in the existing
native CostMatrix, matching the unchanged command admission. The occupied origin
remains usable. Cells farther from the origin retain the previous guidance cost;
permanently reserving old own cells there would incorrectly constrain later
steps. Only the next validated command is acted on, and the matrix is rebuilt
from new observations each tick. Terrain, foreign occupancy, unowned flags and
all final destination/support/pressure/owner checks remain mandatory.

This adds no matrix write, clone, terrain read, native query, route preparation,
support proof, cache, timer or movement pass. At most six private set entries per
preparation (24 per tick), and eight neighbouring footprints of six cells per
preparation (192 bounded set lookups per tick). Pincer/concentrated/old compact,
assembly, unreformed staging, defaults and escort are unchanged. Existing report
validation rejects a native response that ignores the mask; it cannot bypass
current-cell admission or trigger a query retry. No new diagnostic/code/field.

**283/283 generated checks pass across11 files:**153 controller (six new),130
callers. Both direct matrix regressions fail on the saved original source. Cases
check all neighbouring own conflicts, origin preservation, farther guidance,
refresh after observed movement, unchanged old compact masks and malicious native
reports. Existing independent4,096 support outcomes, ownership/partial/release,
work/diagnostic and caller regressions pass on the final source. Actual runtime
configuration/production policy are used; selected import boundaries checked.

The two diagonal assessment cases now complete reform61/static or50/advancing and
can progress, rather than immediately rejecting their first native step. **Both
still release at the unchanged deadline65.** Their expectations were updated to
that observed behavior; the original failure and before-source remain retained.
This resolves a routing/admission mismatch but not lateral-first travel latency,
compact steering in every direction, global obstacle routing or combat strength.
Supplied reports/observations are not an Arena engine or evidence of benefit.

Build generation/check, npm run check, runtime/test syntax, task-only whitespace/
reverse patch and affected links pass. Qualified **inactive** build:
`8d07937377095dccc56a06aaf92237ea9d7166ebc9ebd2d7f91a613c3c9b26ee`.
No live test is justified by these deadline failures yet; none was started. No
activation, worker, Git write, historical raw read, storage or cleanup occurred.
Prior trials, controls and parked work remain preserved. Exact six-file delta,
original regressions, actual results and bounded before/after bindings:
`/Users/zoltanka/.local/share/pain-and-gain-evidence/two-wing-first-step-20261028-v7ku908h/record.json`.

### Compact steering geometry — generated-only assessment, 2026-10-28

Two actual-loop cases enumerate all eight rigid translations after observed
staged reform, in forward+x and forward+y orientations. Considering only each
wing's own current cells, the first six-unit contact shape has **no perpendicular
step**; the second shape has perpendicular options. Their common own-clear rigid
steps are exactly forward and backward. Terrain, foreign occupancy, flags and
support can only narrow that geometric set. This does not prove every multi-tick
manoeuvre impossible, nor simulate engine collisions or allow assumed vacating.

The new first-step mask therefore exposes a structural layout restriction rather
than merely a native tie-order problem. More lifetime alone does not provide a
missing direction. The next test-only geometry experiment should examine a
compact layout with lateral clearance and verify support/contact tradeoffs before
any runtime alteration or new live test. Existing occupancy/priority guards remain
requirements; the result grants no authority to waive them.

Both new cases pass. **285 checks accepted:**283 previous checked bodies reused
on unchanged runtime/import dependencies, plus these two new generated cases.
Inactive build remains
`8d07937377095dccc56a06aaf92237ea9d7166ebc9ebd2d7f91a613c3c9b26ee`.
Syntax, task-only whitespace/reverse patch and affected links pass. No gameplay
suite repetition, runtime/config/build edit, match, activation, worker, Git write,
storage/cleanup or historical-payload read. Prior evidence and parked work remain
preserved. Exact four-file test/document delta and bounded bindings:
`/Users/zoltanka/.local/share/pain-and-gain-evidence/two-wing-steering-20261028-afm2ho9c/record.json`.

### Lateral-clearance contact layout — inactive staged integration, 2026-10-28

The generated steering restriction above applies to the former staged layout.
Only staged mode now moves its three-ranged wing's final ranged slot from
forward-1/lateral+2 to forward-2/lateral0. The other11 slots, original compact,
pincer/concentrated, birth-derived groups, anchor/role matching, acquisition and
all default switches/escort remain unchanged. No new mode, switch or runtime
import. Contact selection uses the same shared private core and retains the
plain/distinct/non-flag, owner, pressure, current-cell, independent support and
fixed timer checks. The first-step occupancy mask remains mandatory.

The alternative was evaluated first through the existing generated slot helper
(`compactContactSlots(w,'lateral')`; default `'original'` unchanged). The advisory
readiness/reform planners remain test-only and never supply runtime proposals.
The actual loop's observed slot map is separately compared with the reference;
its generated transport omits flag existence, so the strict reference alone
receives explicit flag-exists declarations. No runtime observation is rewritten.

Across four rotations,4/6-cell anchor separation and both lateral arrangements,
the candidate admits exactly four cardinal common rigid directions without
entering any current occupied cell. It retains one same-wing functioning healer
through16,384 independently enumerated outcomes (4 directions ×4,096 assignments),
including uniqueness of resulting friendly positions. Diagonal steps remain
restricted; terrain, foreign occupancy and simultaneous destinations may further
restrict motion. This is neither an engine collision resolver nor global routing.

Tradeoffs are explicit. In one contact input, readiness/actual attack attempts
fall9→8, nominal current firing opportunity1260→1200, with aggregate direct-healing
opportunity216 unchanged. Opportunity is not allocated damage/healing or benefit.
The existing serial fixture reforms in14 supplied steps versus16 for the original;
its32-tick cap/work limits and scouts stay unchanged. The actual staged runtime's
static nearer-enemy case completes reform23 and hands off51 with7 actual attack
attempts in both corresponding mirrored report orders, versus prior24/52.

A generated peer-facing forward wall admits a native outward cardinal step with
2 queries and no assumed vacating; all4,096 partial outcomes retain support. The
opposite wall yields independently valid inward reports whose destinations
collide: the unchanged final map admission rejects them. An attempted two-wall
corridor had no complete route inside the existing rectangle and remains in
development evidence. Native report order/geometry is not a gameplay advantage.
The diagonal static case reforms60 but still expires65; the advancing case
reforms49 and releases60 `wing-route-unavailable`. These adverse limits remain;
no timer/ownership/occupancy gate was weakened to obtain progress.

**348/348 generated checks pass across12 files:**158 runtime-controller (3 new),
130 callers,60 group-evaluation checks (20 new). Four older staged expectations
were updated to the new shape/timing; original results remain preserved.16 rotated
geometry cases and the support case fail on the saved original slot helper.
Existing original-layout group tests and old-mode runtime regressions pass.
Initial reference comparison failed because the reference requires flag existence;
that fixture declaration was corrected without changing runtime input or guards.
Selected import boundaries were checked before the combined qualification.

Build generation/check, npm run check, all changed runtime/fixture/test syntax,
task-only whitespace/reverse patch and affected links pass. Qualified **inactive**
build:
`9b3d9558f26357b99a15bab26138d61381cd33109d06e76556343cd1588a85be`.
No match, activation, worker, Git write, historical raw read, storage or cleanup.
Earlier controls/trials/failures and parked work remain preserved. No Arena CPU,
survival, resolved damage or victory benefit is established. Exact nine-file delta,
before/after bindings, development evidence and actual qualification:
`/Users/zoltanka/.local/share/pain-and-gain-evidence/two-wing-clearance-layout-20261028-oxlrw_u5/record.json`.

### Current-front contact goals — inactive staged correction, 2026-10-28

Only staged mode in its concentrated contact phase now refreshes each forward
goal to two cells short of the **currently observed** armed front. It preserves
each goal's original lateral projection. The original enemy-centroid reference
is not reset: displacement beyond its existing two-cell tolerance still releases
before queries. Refresh occurs after that guard and uses the already-computed
front/axes. No velocity, future enemy position or capacity estimate drives it.
Old compact/concentrated/pincer goals and defaults remain unchanged.

The original goals could become occupied after a one-cell enemy advance that
was still inside the accepted frame. Horizontal and vertical regressions reproduce
that unavailable-route release on the saved original source. The correction moves
only the forward goal component; current/foreign footprint, neutral-flag, native
report, unique destinations, support, priority, pressure and movement checks still
win. It neither reacquires/rebinds wings nor resets progress, the enemy frame,
stalls or the original deadline. There are no additional searches, preparations,
matrix writes/reads/clones, support proofs, cache, timer or movement passes. New
goal coordinates may change the existing bounded rectangle's actual work count;
all original per-tick caps still apply. No new diagnostic field/code is emitted.

**354/354 generated checks pass across12 files:**164 runtime-controller (six new),
130 callers,60 unchanged group-evaluation cases. New actual-loop cases cover both
axes, fixed lateral lanes despite lateral enemy motion, original enemy reference/
third-cell release, no-displacement stalls, neutral-flag rejection and unchanged
old compact goals. Neutral flags retain the existing two-query/incomplete-report
path before releasing without commands; an initial new test incorrectly expected
a pre-query stop and was corrected without a production change. Both original
refresh regressions fail on the saved source. Import boundaries checked first.

Older staged expectations now reflect the next existing guard: the one-cell/
three-tick advancing case releases39 with `enemy-frame-changed`, not a blocked
stale goal. In the two-axis advancing case, reform49/contact phase59 continue to
the unchanged deadline65; the static case also expires65. These are still adverse
strategic outcomes, not successful combat or evidence to increase the limits.
The earlier348-check layout qualification and its failed cases remain preserved.

Build generation/check, npm run check, runtime/test syntax, task-only whitespace/
reverse patch and affected links pass. Qualified **inactive** build:
`fb7ac883042c079657335bd49f1e80ef3f003602ea66140e9199ae3d5a1719f4`.
No match, activation, worker, Git write, raw historical read, storage or cleanup.
No Arena CPU, resolved damage/healing, survival or victory benefit established.
Exact six-file delta, original failures, final logs and bounded preservation:
`/Users/zoltanka/.local/share/pain-and-gain-evidence/two-wing-contact-goal-refresh-20261028-0tinaici/record.json`.

### Overlapped staging travel — inactive correction, 2026-10-28

Staged mode now overlaps distant gapped alignment with at most one forward cell
per tick. The allowance is `min(1,max(0,floor(observed forward gap-14)))`, measured
from the two-anchor centre to the current armed front. A step cannot reduce that
observed gap below14; a closer input permits no forward step. Lateral alignment,
its at-most2-cell completion gate and subsequent contact reform remain required.
Prepared contact lanes and current-front contact refresh are unchanged. This is
an explicit amendment to the former staged no-forward rule, not a longer timer.

A diagonal waypoint uses the existing16-pair unique-optimum selector, submitted
footprint matrices and at most one native query per wing. Blocked goals may use
the existing supported components/holds; ambiguity or no progress releases.
Staged pre-reform failure cannot enter the older long forward-detour fallback.
The existing `staging-forward-step` diagnostic now rejects a native first step
exceeding the bounded allowance, including any forward step at gap14 or less.
Pure lateral/backward-side routing remains available at that boundary.

Current-cell occupancy, distinct destinations, all independent support outcomes,
pressure, separation, partial displacement, real escort priority, flags, native
report validation, ownership/release and one movement pass remain authoritative.
Birth membership and scout policies do not change. Old compact/pincer/
concentrated modes, default pincer/off and escort stay unchanged. There is no new
search allowance, preparation, cache, support-proof allowance or diagnostic field:
4 preparations/queries, maxOps1000,16 joint pairs,10 support proofs,20 assembly/
32 reform/64 lifetime and original stalls remain capped. Newly diagonal alignment
can spend up to16 existing pair evaluations where old lateral-only alignment
spent none; actual bounded matrix/report work depends on the new waypoint.

**361/361 generated checks pass across12 files:**171 runtime-controller (seven
new),130 callers,60 group-evaluation cases. New actual-loop cases cover both
forward signs, diagonal progress, all4,096 independent outcomes per orientation,
gap15-to14 stopping, absent/partial displacement and boxed-in rejection without
a long detour or query. Both forward-progress regressions fail on the saved
original runtime. An initial regression assertion checked pair work before forward
progress; the retained final regressions directly demonstrate the missing step.
Selected imports were checked before execution; no proposal policy is substituted.

Existing pure-lateral wall/report tests now declare the gap14 regime explicitly
and supply their prior emitted movement before it. This preserves their original
code21, malformed-report, flag and partial-translation coverage without silently
spending extra stall ticks. Two-axis matrix/steering tests accept the earlier
concentrated phase while retaining every occupancy/support assertion.

On the invented nearer static input, contact handoff moves51 to45 with7 actual
attack attempts in both corresponding report orientations; reform still completes
23. Its advancing control now hands off36 (old compact44), rather than reaching
the earlier staged frame stop39. These are supplied observations/calls, not Arena
engine results or proof of a successful strategy. The longest static diagonal
still reforms53/completes60 and expires65. The advancing two-axis case reforms42/
completes49, then yields53 to ordinary movement priority. Both remain adverse;
fixed timing, priority and release gates were preserved rather than relaxed.

Build generation/check, npm run check, runtime/test syntax, task-only whitespace/
reverse patch and affected links pass. Qualified **inactive** build:
`50db8922e7dbf7ce78cc70b9bd90433cd74b9cd81b48243df6edb2414898edfd`.
No new match, activation, worker, Git write, storage, cleanup or raw historical
payload access. Earlier failures, closed budgets, holds and receipts remain
preserved. Generated gains establish no Arena CPU, resolved damage/healing,
survival or victory benefit. Exact six-file delta, development failures, final
qualification and bounded preservation:
`/Users/zoltanka/.local/share/pain-and-gain-evidence/two-wing-overlapped-staging-20261028-oggq9cbr/record.json`.

### Formation scheduling lower bound — generated assessment, 2026-10-28

No runtime correction is proposed. Two real-loop cases trace the longest static
diagonal in corresponding report orientations. The acquired targets require at
least25 individual assembly steps and14 contact-reform steps by Chebyshev lower
bounds. With at most four useful individual moves per tick, those phases need at
least7 and4 movement ticks. The unchanged pinned-anchor lateral gate needs40
steps; forward travel is optimistically allowed to overlap all of them. The
existing staging floor leaves at least14 cells to the armed front before reform.
Each contact wing's greatest forward weapon reach is2 cells (including its slot
offset), so synchronized contact still requires at least12 translations.

Even assuming shortest routes, four useful queries/moves on every forming tick,
no occupancy/support delay and immediate observed phase transitions, the earliest
owned contact handoff is tick **65**:

`7 assembly + 40 alignment + 1 planning hold + 4 reform + 12 contact + 1 final observation`.

The existing deadline releases at65 before contact handoff. Reordering queries
alone therefore cannot meet the deadline for **these pinned targets, geometry,
phase order and gap14 rule**. This is not an impossibility claim for different
formations, phase plans, enemy movement or gameplay victory. Ordinary policy can
still act after release. No guard/timer should be weakened to manufacture a pass.

The actual static trace reaches approach13, selects reform53, observes completion
60 and releases65. Four forming queries target cells currently occupied by other
actors: three during assembly and one during reform. That waste is an observation,
not a required count or permission to assume occupants vacate. Eliminating it
alone cannot defeat the optimistic bound. Current occupancy/support/report,
pressure/priority, progress/release and native work limits remain authoritative.

Two additional real-loop cases test the existing concentrated mode, without
substituting the policy or adding a mode: approach13, planning53, concentrated54,
then release60 `wing-route-unavailable`. The second native report is incomplete
(code7), and no ownership survives or rearms. The initial hoped-for contact result
fails in both orientations and is retained; final tests preserve that adverse
control. Merely selecting the no-reform control is not a qualified correction.
A next geometry/phase alternative needs its own feasibility comparison before
another runtime change or live test; extending the deadline is not this remedy.

**365 generated checks accepted across12 files:**175 controller checks passed on
the final test bytes (four new);190 unchanged caller/group checks reused from the
bound361-check qualification. An earlier173-check run preceded the additional
no-reform control cases and is retained separately. Runtime and existing test
prefix/import dependencies are unchanged. Test syntax, task-only whitespace/
reverse patch and affected links pass. The prior build/check and npm run check
remain bound to unchanged inactive build
`50db8922e7dbf7ce78cc70b9bd90433cd74b9cd81b48243df6edb2414898edfd`;
no regeneration or passing gameplay-suite repeat beyond the changed controller
entry point was needed. All experimental switches remain off, escort unchanged.

No activation, match, worker, Git write, storage, cleanup or raw historical payload
read. Prior receipts/failures, closed budgets, controls and parked work remain
preserved. Supplied observations are not an Arena engine, CPU or victory result.
Exact four-file test/document delta, traces, failed hypothesis, validation reuse
and bounded preservation:
`/Users/zoltanka/.local/share/pain-and-gain-evidence/two-wing-forming-latency-20261028-25666qkt/record.json`.

### Lane-preserving contact — inactive alternative, 2026-10-28

The later [observed-motion correction](#observed-motion-contact-coordination--inactive-correction-2026-10-28)
supersedes this alternative's contact coordination; its original qualification
and adverse results below remain historical.

`twoWingMode = 'lanes'` is a separate alternative under the existing default-off
`twoWingExperiment`. The checked-in switch stays false and mode stays pincer;
config bytes and escort are unchanged. Loop compatibility admits the exact new
mode only with the existing competing movement experiments off. Unknown spelling
or incompatible configuration rejects before wing route work. No new switch,
module, dependency, membership policy, diagnostic schema or movement pass.

This alternative changes the acquired tactical geometry rather than scheduling
the old reform more aggressively. Its two anchors are six cells apart instead
of four. Each wing retains two-cell-spaced travel slots; one ranged actor moves
to forward+2/lateral+2 relative to the anchor, oriented toward the peer. The rest
of each template is mirrored along the lateral axis so that advanced ranged slot
is inward. Acquisition still evaluates at most16 layouts/2400 role matchings,
requires a unique geometry optimum, plain/distinct/non-flag targets and maximum
individual assembly distance8. Tactical roles remain2M/3R/1H and2M/2R/2H; birth
membership, scouts and owned combat IDs remain separately bound and unchanged.

It uses the existing assembly and bounded joint gapped approach. When the normal
near-front/alignment gate is reached, it retains its shape and observed lanes,
without the contact-reform selection hold or reform movements. A `lane-contact`
reason enters the existing concentrated phase. Goals are four cells short of the
current observed armed front and keep their original lateral projections. The
existing enemy-centroid reference/two-cell tolerance is never repinned; forward
goals refresh only inside that frame, with the original stalls/deadline.

Each contact query now requests only the next forward/backward cardinal cell on
the pinned lane. A successful report must be exactly one step to that endpoint;
longer native detours reject with existing code15. This matters: the initial
far-goal prototype drifted sideways and obstructed the peer's route at58. The
initial unmodified gapped geometry also reached healer-retreat priority at62
before both wings could fire. Those development failures are retained. The wider
advanced-ranged geometry permits firing from a safer healer distance in the static
fixture; it does not disable retreat, escort or any ordinary movement priority.

Remaining distance to the full contact goal is still checked for arrival skew2
before adjacent queries, so short reports cannot hide an unsynchronized approach.
Current-cell occupancy, unique destinations, complete move/stay support, same-wing
support, pressure/separation checks, malformed-report rejection, known-scout
continuation, fatigue/injury, flags, ownership and terminal release all remain
binding. Inward native routes/geometry can still be blocked; strict contact lanes
do not provide an obstacle-detour exemption. The new mode stays within the older
five-proof ceiling (compact/staged keep their existing ten), four preparations/
queries, maxOps1000, 20-cell paths/400-cell rectangles, terrain/matrix limits,
20 assembly and64 lifetime intervals, original stalls and one movement pass.
Its new geometry changes bounded work/assembly outcomes; no CPU reduction follows.

**395/395 generated checks pass across12 files:**205 runtime-controller (30 new),
130 caller and60 group-evaluation checks. New real-loop configuration reaches the
production implementation; the capture wrapper calls it once and returns its
result. No proposal policy is substituted. New import paths are absent; only the
existing test-only group evaluator is additionally named from an already-imported
fixture. It never controls runtime and still reports `runtimeAdmitted:false`.

Coverage includes both long-diagonal orientations, preserved slots/lanes/member
bindings, four rotated geometries, all eight current-empty grid translations and
16,384 explicitly enumerated geometry outcomes plus4,096 actual-batch outcomes
per long-diagonal orientation. Other cases cover default-off command compatibility,
every competing switch/unknown spelling, owned masks, stalls/partial displacement,
six native-report failures without retries, terrain/neutral-flag/foreign blockers,
injury/fatigue, actual escort and external owners, known missing scouts versus
incomplete birth admission, declared remaining-distance skew, original lifetime,
forward refresh and the unchanged third-cell enemy-frame release. Existing modes'
175 controller cases remain unchanged and pass; no npm test or historical entry.

On the invented static diagonal, assembly completes13/14, lane contact begins53/54
and **both wings have actual firing opportunities at handoff61/62**, before65.
The tradeoff is explicit: only **2/9 weapons** attempt attacks at first contact,
with no adjacent direct-heal opportunity and72 nominal ranged-heal opportunity
versus216 at direct range for these full bodies. Those are range/opportunity
metrics, not resolved HP changes or evidence of sufficient fighting strength.
The unchanged staged input still expires65 and old concentrated control rejects60.

The corresponding enemy army advancing one diagonal cell every three ticks is
still adverse: lane contact begins42/43 and releases45/46 with
`contact-unsynchronized`, one wing in firing range and one actual attack attempt.
The initial optimistic synchronized-contact assertions fail and remain logged;
final tests preserve the release instead of weakening coordination or priority.
Static deadline feasibility is established for these generated inputs; moving-army
coordination, sustained combat, Arena CPU, survival and victory remain unqualified.

Build generation/check, npm run check, controller/loop/test syntax, task-only
whitespace/reverse patch and affected links pass. Qualified **inactive working-tree**
build (includes the preserved unpublished prerequisites):
`c66dd1823b0568dd6078db5488e67312827576dcead495784759fd224b8b8586`.
Rollback requires keeping the experiment false; original mode pincer stays the
checked-in selection. This task did not alter Arena's source selection or any
prior closed trial budget. No activation, match, supervisor/model worker, Git
write, storage, cleanup or raw historical payload read. Earlier failures/controls,
refs/index/worktrees, source selection and parked work remain preserved.
Exact seven-file delta against the retained before-state, development failures,
final qualification/bindings and preservation:
`/Users/zoltanka/.local/share/pain-and-gain-evidence/two-wing-lane-contact-20261028-g0vqoncg/record.json`.

### Observed-motion contact coordination — inactive correction, 2026-10-28

Only the existing `lanes` alternative changes. Equal anchor progress did not
imply equal weapon reach: in the retained generated advancing case at44, the
nearest ranged distances to armed foes were5 and6. The original next observation
put only one wing in firing range and correctly released45/46. The current-contact
release is preserved; coordination must happen before that boundary.

The first attempted correction held the smaller raw range margin. It synchronized
the advancing case but broke static contact: an enemy outside the fixed lane's
lateral weapon reach made one wing appear closer without being reachable by
forward translation. That failed attempt and both original moving regressions
are retained. The final calculation measures forward distance to firing range,
excluding enemies beyond the weapon's lateral reach or already behind that reach.
A wing with the smaller forward margin holds while its peer advances; equal
margins retain both requests. No actor/target ID arbitrates a tie.

To account for an enemy entering lateral weapon reach, lanes mode retains the
last observed armed-roster positions (at most14 points) and a recent coherent
one-cell translation. All armed IDs must match, and every actor must exhibit the
same integer step with at most one cell per axis. A nonzero coherent step replaces
the guidance; it survives at most two following stationary observations and clears
on the third. Incoherent movement, changed armed roster or a larger step clears it
immediately. A changed coherent direction is recorded without repinning the
original enemy-centroid reference. No cadence or guaranteed future move is inferred.

The one-cell projection is coordination guidance only. It must stay in bounds;
otherwise current geometry is used. If the projection lacks a reachable armed
target in either fixed lane, current geometry is tried instead. If current geometry
also lacks one, the attempt releases `goals-unavailable`. Native endpoints still
come from the actual observed front/four-cell goal and each original pinned lane;
forecast points are never path goals, occupancy evidence, damage or command success.

This adds at most252 weapon/armed-foe reach evaluations per contact tick (two
passes of9×14, including fallback), at most14 retained observed points and one
step/timestamp. The freshness clock grants no movement wait or lifetime extension.
No extra native search, preparation, support proof, movement pass, diagnostic
field/code or record is introduced. Routing and its stored reports are unchanged. Existing four queries/
preparations, maxOps1000, five proof calls for lanes, matrix/terrain limits,
20 assembly/64 lifetime, stall limits and two-cell enemy frame remain unchanged.
Other modes/default pincer/off, config bytes, birth membership, scouts and escort
are unchanged. Held actors keep ordinary tick-local ownership; no native query
runs for a requested current-cell hold (existing code1).

Actual current contact, healer/escort/other priority, current occupancy, unique
destinations, all independent support outcomes, frame/formation checks, arrival
skew and report validation still win. A held wing under incoming fire releases
`waiting-under-fire`; an unavailable or malformed peer report cancels both wings,
including the prepared hold. Current one-sided contact still releases immediately
before queries. Motion updates never reset stalls, planning grace, the enemy
reference, or deadline. Final state remains terminal without rearming.

**415/415 generated checks pass across12 files:**225 controller (20 new),130
callers and60 group-evaluation cases. Two existing advancing assertions now require
actual synchronized contact; the prior395-check adverse results are preserved.
The other203 original controller bodies remain unchanged. Selected import paths/
helper bytes were checked first; actual-loop capture still invokes and returns
the production policy once, with no policy substitution or new dependency.

New cases prove owned six-member holds/one native query,4,096 independent outcomes
for each held batch orientation, equal-margin full progress, absent/partial
movement, three blocker types, three malformed peer reports, priority ownership,
held-under-fire and unchanged current-contact release. Motion cases cover expiry,
incoherence, armed-roster change, two-cell steps, projected-target fallback and
fresh direction updates that still hit the original enemy-frame limit. One initial
incoherence fixture moved an unarmed actor, which correctly did not invalidate
armed-roster tracking; that fixture was corrected without a production change.
An initial one-sided-contact fixture pointed toward the peer and touched both
wings; its outward direction was corrected, preserving the original contact guard.

On the same declared advancing observations, the leading wing holds42/43 for one
tick; both wings have actual firing opportunities and two attack attempts at
handoff46/47. The original release45/46 is replaced by synchronized contact one
tick later, not by relaxing its guard. Static handoff remains61/62 with its existing
2/9 firing and range-three-healing tradeoffs. These generated observations establish
this coordination case, not arbitrary enemy-motion prediction, stronger sustained
combat, resolved damage/healing, Arena CPU, survival or victory.

Build generation/check, npm run check, controller/test syntax, task-only whitespace/
reverse patch and affected links pass. Qualified **inactive working-tree** build:
`85be564003813599db2f8b32348cb22a1e87a3cbfec6dc4bd50c5154571c8df3`.
No activation, match, supervisor/model worker, Git write, storage, cleanup or raw
historical payload read. Earlier failures/controls, closed budgets, original Arena
source selection, refs/index/worktrees and parked work remain preserved. Exact
six-file delta against the retained before-state, traces, failed attempts, final
validation/bindings and preservation:
`/Users/zoltanka/.local/share/pain-and-gain-evidence/two-wing-contact-sync-20261028-ud9w4sa8/record.json`.

### Lane coordination live review — one start completed, 2026-10-28

One fresh test against pinned zGeneral v37 ended **defeat71**, match
`6ae14e7b0f32d7a9f3bed894`, own side player2. Enabled build:
`5ea8b2bb98c24677ad9af88e650f25803377f807ab68491be2afea62766b3e1b`.
All70 selected ticks1–70 match build and have complete diagnostic closures;
terminal71 is boundary-unknown. Approach begins12, whole-map release48 is
`priority-owner`, with actual escort healer3/melee1 assignment at range2 and
all14 friends healthy/unfatigued. Concentrated lane contact was never observed;
firing-margin/motion guidance remains generated-qualified, not live-qualified.
No escort or release guard was bypassed.

Observed checks pass:462 owned steps,460 arrivals/two stays,102 owned holds;
113 native queries/114 rows, approach-pair max16, no detour/reform. Masks,
current-empty/non-wall/non-flag/distinct destinations, reported caps and
whole-friendly-army same-healer products pass. Private wing identities/stalls/
goals/motion-cache internals remain unknown; the public product is weaker than
same-wing proof. Ordinary CPU max14.362081ms/100ms over69 samples, none at80%;
no differential CPU or gameplay benefit. Centre ownership42, no secondary capture;
scouts remain through65/missing66. Own firing readiness0 through48; at50 it is
0 versus4 and first friendly injury appears. At70 one friendly/all14 enemies
remain. Range-three healing access to all9 weapons at48 did not create firepower.

A unique public role/point fit with the pinned wider geometry yields forward
(0,-1): fitted forward/lateral gaps12/−15.11 at44 and8/−8.78 at48. It is a
geometric reconstruction, not private state or a policy rerun. The necessary
alignment gate is still unmet when the original range5 melee escort trigger
acquires; range3 weapons are not yet firing. Next offline comparison evaluates
ranged-first frontage/adjacent healing with melee behind, retaining escort and
all support/occupancy/timing limits rather than replacing the consumed match.

17 final lane-route/hold checker and13 reform-mode cases passed; unchanged generic
schema evidence and415 gameplay checks reused. Reader/map/reviewer/runtime audits
exit0. Two HTTP200 GETs,1,931,658 decoded bytes; ticket/child shutdown confirmed.
No guessed endpoint, retry, playback/history/cache scan or managed import. All34
disposable modules restored inactive build85be564…, original combat/src selection
visibly restored. Original repository runtime/config/Git/parked work and all prior
failures/controls preserved. One start consumed, budget closed; no follow-up start.
Separate review, exact bindings and preservation:
`/Users/zoltanka/.local/share/pain-and-gain-evidence/two-wing-contact-sync-20261028-ud9w4sa8/live-trial-20261028/completion-record.json`.


### Ranged-first initial assembly — inactive alternative, 2026-10-28

`twoWingMode = 'ranged'` acquires a ranged front directly through the existing
private formation selector and native assembly controller. It avoids promoting
the [local serial prototype](group-engagement-readiness-2026-10-27.md#birth-acquisition-feasibility--generated-only-2026-10-28),
which failed birth acquisition. This remains under `twoWingExperiment = false`;
checked-in mode stays pincer and escort stays enabled/unchanged. Unknown modes
and all competing movement experiments still reject before wing route work.
Original pincer/concentrated/compact/staged/lanes templates and behavior remain.

This uses gapped travel geometry, **not** the prior compact test-only screen.
In healer-relative forward/lateral coordinates before the existing inward mirror:

| Wing | Healers | Melee | Ranged |
| --- | --- | --- | --- |
|2M/3R/1H |(0,0) |(−2,−2),(0,−2) |(2,−2),(2,0),(2,2) |
|2M/2R/2H |(0,0),(−2,0) |(−2,−2),(0,−2) |(2,0),(2,2) |

The original source selector derives groups/anchors and role assignments from
birth observations, considers at most16 layouts/2400 role matchings, requires
unique best geometry and maximum individual displacement8, and pins anchors six
cells apart. Both melee slots are behind the ranged front; no role exchange or
second reform phase occurs later. Ordinary scout travel is allowed through the
existing observed occupancy and pinned-known-scout continuation; scouts and birth
membership never enter the owned overlay. No position vacating is assumed.

After observed assembly it reuses lane mode's joint approach, observed-motion
coordination, cardinal contact queries, arrival-skew2, same-wing/full independent
support proof, enemy frame, pressure/escort/other priority and terminal release.
No new owner, route cache, movement pass, diagnostics/schema/code, search or
work/timing allowance. Existing four queries/preparations, maxOps1000, five support
proofs,252 reach evaluations/14 retained armed points,20 assembly/64 lifetime,
original stalls and route/matrix/terrain ceilings remain.

**465/465 generated checks pass across13 selected files:**251 controller (26 new),
130 relevant callers,71 group-evaluation and13 birth-assessment checks. Import
boundaries were checked first; real-loop configuration calls the actual policy,
with API/config transport only and no proposal substitution. The original225
controller cases pass unchanged. Four rotations retain eight current-empty rigid
translation directions;16,384 independently enumerated move/stay outcomes keep
same-wing support and distinct friendly cells. Other new coverage includes
ordinary scout departure, known scout absence, masks/complete diagnostic closures,
actual escort ownership, invalid/competing configuration, malformed reports,
terrain/flags/foreign occupancy, injury/fatigue/frame changes, absent/partial
movement, fixed lifetime and terminal non-rearming.

On declared long-diagonal plain observations, assembly completes at11, contact
phase starts51 and handoff59 has three attack attempts in both orientations.
The prior unchanged lanes control hands off61/62 with two attempts. With declared
one-cell enemy advances every third observation, new handoff45 has five ranged
attack attempts, versus the retained lanes46/47 with two. At separately translated
melee-range5 escort boundaries after actual birth assembly, ranged mode has three
attacks while lanes has zero; both yield all wing ownership before route work.
These are distinct boundary observations, not matched-time live counterfactuals.
Healing is still range-three opportunity in this gapped shape; firing attempts
are not resolved damage, sustained formation, allocated healing or survival.
No victory, arbitrary motion prediction, Arena CPU or gameplay benefit claim.

Build generation/check, npm run check, syntax, exact task-patch whitespace/reverse
application and affected links pass. Qualified **inactive working-tree** build:
`bfd203f2eeb0a161a9db69023037efc9310999cf0b183dd85b8a916922e0a1c9`.
The first diagnostic test used the coverage reader with the wrong input shape;
it was corrected to the established game-line/record API without runtime changes.
An inventory preparation query suffix was normalized for its file binding. No
passing full qualification was repeated. Exact seven-file delta, logs, bindings,
prior failures and preservation:
`/Users/zoltanka/.local/share/pain-and-gain-evidence/ranged-initial-assembly-20261028-27sdbr20/record.json`.
At qualification no activation, new match, worker, Git write, publication,
historical raw payload access, cleanup or modification of closed budgets occurred.
