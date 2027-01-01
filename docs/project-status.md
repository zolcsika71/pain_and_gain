# Development baseline · 1 January 2027

The isolated corrective [runtime](../src/debug/build-id.js) is
`5e806d0945af2310d19007f33b35bf36008a19ec5edf1f43a8adcbde395c2e8e`.
The qualified permanent baseline remains
`451ae1694e49a0344ac59ab0e1fdb616fe0e90cae9f1c5feba147dbff4722ffb`.
Only the disabled adaptive projection guard changes gameplay code.

## What is active

[Configuration](../src/config.js) enables only `oneHealerEscortExperiment`.
The other 32 switches are false. Ordinary ranged allocation accounts for
accepted melee focus damage and can finish a partially covered target when
no whole shot remains. Raid support budgeting and assault continuity across
flag reordering are retained behind disabled gates. Two-wing movement requires
the adaptive switch to be explicitly false.

[Adaptive positioning](architecture/adaptive-combat-positioning.md)
stays disabled. Holding reduced exposure under continued pressure but cost
a shot in four of five modeled responses. Anticipatory ranged healing remains
on HOLD outside the baseline. **Healer Approach Safety Cycle 1 is closed and
rejected** for retention and native calibration. Two local p95 gates failed,
and one favorable exposure observation established no survival or healing
benefit. The isolated candidate and its 10,558 tests are archived separately.

## Qualification and limits

The 30 December permanent-checkout integration passed **10,549 JavaScript
tests** with zero failures, cancellations, skips or todos. All ordered cases
matched the retained qualification after accounting for two directory-dependent
test titles. Reuse rests on the identical baseline files and permissions.
The 696 focused passes are separate coverage and must not be added to the
suite count. The published diagnostic suite covered **64 Python checks**,
including the 47 original checks.
Full reproduction used Node 24.22.1, npm 11.19.1, a verified copy of six
historical Git inputs and an external release-candidate-11 with its own
Node 24.19.0. No result here establishes Arena CPU, native compatibility
or competitive benefit.

Synchronization, publication and native calibration remain **HOLD**.
The baseline includes the local storage safeguards. The dated
[M2h readiness design](architecture/replay-storage-v3-m2h-readiness-design-2026-10-07.md)
is a hashed qualification input. Its staging notes describe October.
M2h execution remains unqualified. The integration keeps the upstream
storage checks and adds regressions for worker readiness. Publication
requires separate approval and a review of inherited privacy risks.
The supervised Test attempt remains unspent.

## Next decision

The [ordinary auditor](architecture/arena-evaluation-workflow.md#ordinary-diagnostic-build-binding)
supports both the current and historical builds offline. Generated reviews
and observations from older recordings provide no measurement of current
native CPU or competitive benefit.

No gameplay candidate is open. The next gameplay decision is to select
one hypothesis and a test that can rule it out. Native calibration and
further calibration tooling remain parked. See the [roadmap](competitive-milestones.md).

The [December migration record](architecture/worktree-consolidation-2026-12-19.md)
and all checkpoints below describe earlier states. Their proposed actions,
test counts and build identities apply only to those states.

---

# Project status — 2026-11-23

## Current checkpoint — disabled-healer retreat failed the paired support gate

The local decision-56 experiment on lost AlbaVika v1 match
`replay-ref-010` compared baseline `902f5658` with private
candidate `a7915084`. A disabled `healer_2` requested northwest to
`(48,47)`, preserving the same 72 HP incoming direct heal and all six
other ordinary calls. On the paired observation 57, proposed exposure fell
from three attackers to zero.

Reject under the frozen support criterion. Recorded `ranged_1` at
`(47,51)` moved from range three to four of the proposed healer tile.
The healer had zero functioning HEAL, so this was formation separation
rather than a lost available heal. Both offline decision-57 arms retained
72 HP direct healing and 180 nominal attack capacity. The candidate also
resumed `moveTo(49,49)`, leaving renewed exposure unresolved.

Only native observations and four native tactical calls were reproduced.
The candidate endpoint and equal-damage 28 HP state were offline assumptions.
Historical ranged movement differs from the current build's hold, limiting
the paired continuation. The primary failed, so trailing controls and broad
tests were skipped. Root build-ID and private syntax checks passed.
Gameplay files and switches were preserved. The heal-redirect rule remains
closed.

**Next** Compare this exact retreat under a supported matched current-build
movement continuation, checking renewed exposure and useful healing after
ordinary movement resumes. Actual arrival, survival and score need that
continuation.
Results (local record) ·
Primary receipt (local record).


## Current checkpoint — ZB1 northeast route keeps room through observation 78

The sealed observation-70 continuation for match
`replay-ref-111` and build `b23f099d` reproduced the
eight control holds at `(63,19)`. The northeast arm had five fresh
legal onward steps on all nine paired observations and ended at
`(64,10)` with margin seven. The control had zero fresh legal steps
throughout and ended at margin minus two. All eight continuation moves
matched ordinary ordering from the northeast arm's carried position.

Persistence passes in the supplied archive. Neither arm observed
margin above eight, so the earlier early-exit failure stands. No
state or occupancy issue made a tick inconclusive. Native survival,
score and CPU remain unresolved.
Results (local record) · Receipt (local record).

## Previous checkpoint — advancing ZB1 frames fail the early-exit test

The offline control for archived match `replay-ref-111`,
build `b23f099d`, reproduced north, north, northwest and hold at
decisions 66–69. The tie preference started northeast at the same
margin seven and six open neighbors. It reached the former static exit
`(67,19)` at observation 69 with observed margin six. At observation 70
it retained five fresh legal steps from `(68,18)` at margin six, while
the control remained at `(63,19)` at margin five with none.

Both arms missed the required observed margin above eight. The
comparison had sufficient occupancy and reservation evidence.
The early-exit hypothesis fails on this window, and the preference
stays offline. Gameplay source and switches were untouched. Native
survival, score, and CPU remain unresolved.
Results (local record) · Receipt (local record).

## Previous checkpoint — bounded escape tie passes on the archived decision

The private static search for archived ZB1 decision 66 reproduces the
`b23f099d` north step and prefers northeast at the same full score
`[7,6,21]`. A shared rule set before execution requires margin above
eight and a legal onward exit, within four moves. Northeast reaches
the first qualifying exit `(67,19)` in three moves versus four via
north. Both branches have the same onward exits. Immediately after
the first step, the margin-increasing north option becomes northeast,
while northwest remains available.

Disabling the preference preserves the recorded move. With synthetic
reservations that close the east opening, neither tied step qualifies
and ordinary order still wins. The routing hypothesis passes on the
fixed snapshot, with gameplay source and switches untouched. Native
survival and score remain unresolved.
Results (local record) · Receipt (local record).

## Previous checkpoint — zGeneral defeat exposes an escape tie at decision 66

Archived Test `replay-ref-111` lost to zGeneral v45 at tick
1925 with `b23f099d`. The first friendly combat-role casualty was
`pg_player2_healer_3`, absent at observation 79. The accepted moves at
66–68 led from `(64,22)` into the `(63,19)` terrain pocket.
The healer held 69–78, attempted a self-heal at 77, and had zero
functioning HEAL at 78. The archive binds native observations and
friendly actions. Hostile actions and damage resolution remain unknown.

At decision 66, `(65,21)` ties the recorded north step `(64,21)` on
margin 7, six open neighbors and edge score 21. The archived selector
keeps the first tied cell. On the fixed snapshot the northeast choice
reaches the east flank at `(67,19)` in three legal steps, versus four
for the recorded choice. Its strictly improving path retains onward
exits. This identifies an offline escape tie to test with the same
initial safety and an explicit directional tradeoff. Native survival
and score benefit remain unverified. Audit (local record) · Receipt (local record).

## Previous checkpoint — one healer reservation delays the route loss

The existing rejected `73813293` trace on
`eastern-flag-offset-pressured-pair` has one qualifying alternative at
decision 2. Moving `h0` to `(38,43)` frees `m4`'s southeast exit
without changing flag-field distance or margin. It covers both of
`m4`'s endpoints with `m4`'s proposal fixed at `(38,40)`.

The single offline continuation preserves coverage through observation 7
and matches both recorded runs on flag progress and margins. It fails
the original route criterion at decision 4, when the candidate reserves
`(40,41)` for `h0` and again blocks `m4`'s southeast exit.
It loses 12 usable directions across seven unit observations and
returns to the rejected trace's spacing and exits by observation 6.
No local reservation retuning or gameplay integration follows.
Results (local record) · Receipt (local record).

## Previous checkpoint — equal-field reconnect failed escape-route safety

The isolated `73813293` candidate chose `(37,41)` in the sealed
`eastern-flag-offset-pressured-pair` fixture. Baseline `902f5658`
chose `(37,39)` and matched the sealed baseline byte for byte.
Candidate coverage held at observations 2–7. Unsupported observations
fell from seven to one with equal flag progress and proposed margin.

The escape gate rejects the trial. At decision 2, `h0` reserved
`m4`'s southeast exit `(38,42)`, although open-neighbor counts
still matched. Later occupied and reserved tiles took further exits
from both actors. The screen found 17 lost usable directions across
10 actor observations. Ordinary proposed room fell from seven to six
at decisions 5–7.

All 30 sealed earlier decisions preserved all proposals. Root and private
`npm run check` passed under Node 24.19.0. Keep the candidate private
and rejected. Future work needs evidence that a supported formation
can keep its escape routes; matching immediate room alone is insufficient.
Native CPU and match performance are unmeasured.
Results (local record) · Receipt (local record).

## Previous checkpoint — safe reconnect found on a different generated layout

The predeclared `eastern-flag-offset-pressured-pair` used root planner
`902f5658` in an offline fixture. At decision 1, unsupported `m4` was at
the ordinary threat boundary. Coordinate order sent it to `(37,39)`.
The free `(37,41)` step tied on field cost 28, threat margin 9, and
seven open neighbors, and kept the worst range to `h0` at three
across the healer's move-or-hold outcomes. The prior bounded screen
selected it from decision-time information.

With that one supplied first step changed, healer coverage began at
observation 2. Unsupported observations fell from 7 to 1 through 7.
Flag distance tracked 29 to 23 and minimum proposed margin was 9 in both
arms. Later room fell from seven to six as `m4` approached the healer.
Root build and syntax checks passed. Arena CPU and match performance
remain unmeasured.

**Next** A narrowly scoped offline equal-field tie-break experiment is
justified. Preserve immediate flag rank, margin, room, ownership and
reservation checks. Measure later room and sustained support in the
positive fixture and a normal-layout control before retention.
Results (local record) · Receipt (local record).

## Previous checkpoint — ordinary melee handoff traced

The sealed baseline `4b974ee3` incidentally linked `m4` to `h1` after both
tick-39 moves arrived. The rejected `8af3a5e0` missed at observation 40.
With the recorded healer destinations and reservations, no legal single
step could restore its coverage on decisions 35–44. At tick 39, the free
`(33,32)` step keeps margin 22 and seven open adjacent cells while
improving the worst `h2` gap from six to five. Field distance is 38
versus 37 for the selected step. Ordinary travel ranks the field before
any healer approach and anchors only currently supported melee.

The authorized generated control `12406d22` repeats the field-priority
tradeoff under different ownership and movement on the same map. The
counterfactual fixed-trajectory screen finds a three-step `h2` path in
each unlinked arm. Both paths spend flag progress and give up margin or
room on at least one step. Preserving the recorded margin and room
throughout produces no reconnect through observation 45. Keep the
escape change rejected. A new movement experiment needs a separately
authorized witness that exercises a viable reconnect with explicit
territory, threat margin, room and sustained support checks.

Thirty decision frames matched the reconstructed field. Root build and
syntax checks passed for `902f5658`. Arena CPU and match outcomes remain
unmeasured. Results and evidence (local record).

## Previous checkpoint — buffered melee escape rejected

Private build `8af3a5e0` moved `m4` to an equally safe tile at tick 19 and
preserved its healer link at observations 20–21. The baseline `4b974ee3` later
rejoined `h1` at 40. The candidate missed that handoff and remained unsupported
through 48. Unsupported selected-melee observations increased from 49 to 56.
The primary stopped there. The disabled control and this candidate's trailing
check were skipped. Root build `902f5658` and inactive configuration are preserved.

**Next** Trace ordinary movement for the already-unlinked `m4` over observations
35–44 in the existing generated pair. Check whether a bounded vacant route
can regain healer support under the current field, priority, and reservation rules.
At 39 the direct catch-up step toward `h1` is occupied. A free step shortens
the worst-case gap to `h2` without changing the threat margin, while giving
up objective progress. Corroborate a reconnection gap in an independent
authorized witness before proposing a new policy. Results (local record) · Next task (local record) · Timing (local record).

## Previous checkpoint — neutral capture under generated pressure

A common staged enemy approached the three-point flag. The enabled build
first owned it at 15 and the disabled build stayed neutral through 48.
Neither arm reached weapon range. An isolated exact-planner check found that
owning the flag reduced nominal melee strength from 960 to 768 against a
threshold of 900, changing admission to refusal. The original strict
pre-contact diagnostic parity check rejected flood counters affected by the
staged enemy. Read-only recovery confirmed the opening calls, actor and flag
observations apart from that enemy, and bounded the work differences. Retain
the generated result as experimental. Root build and syntax checks passed.
Arena CPU and competitive win rate are unmeasured. The prior native budget
is closed. Results (local record).

## Previous checkpoint — matched generated nonclosed pair passed

The matched generated pair first observed ownership of flag `n` at tick 15
with the feature enabled and tick 55 with it disabled. Birth and observations matched
through tick 11. Both owned all seven flags at tick 200. Each adapter completed
nine stages and resumed with zero stage dispatches.

This historical quiet fixture left the post-capture attack-reduction
tradeoff open. Arena CPU and competitive win rate remain unmeasured.
Results (local record) · Independent review (local record) · Checkpoint (local record).
Enabled adapter qualification (local record).

## Previous checkpoint — retained tail and healing audits passed

The retained enabled trace passed opening, tail, and healing audits. The
tail accepted ticks 151–200 with the same source proof as opening. Healing
accepted all 200 quiet observations, with zero attack or heal attempts.

Results (local record) · Independent review (local record) · Checkpoint (local record).

## Previous checkpoint — retained ordinary contest audit passed

The corrected private opening audit accepted all 200 retained ordinary source
observations from the generated enabled nonclosed birth. It verified exact
`partition-support` refusals on ticks 15–94 and legal contest record absence
on ticks 95–200. Both tick 15 fault controls rejected at their intended checks.

Arena CPU and competitive win rate remained unmeasured.
Results (local record) · Independent review (local record) · Checkpoint (local record).

## Previous checkpoint — nonclosed birth primary stopped at full audit

The generated MOVE-first nonclosed birth primary verified receiver coverage at
tick 2, clearance across all 35 cross-pairs at tick 11, and supplied neutral
capture and retirement at tick 15. Full qualification stopped in the ordinary
contest audit on an unrecognized `partition-support` reason and on legal
absence of the contest work record when no eligible objective remained.
The disabled comparison, omission control, and resumes were unrun.

The previous initially closed ordered fixtures remain qualified locally.
Arena CPU and competitive win rate remain unmeasured.
Results (local record) · Independent review (local record) · Checkpoint (local record).

## Previous checkpoint — private ordered body collector qualified

The private cohort collector now qualifies ordered body observations on both
diagnostic builds, neutral capture enabled `4b974ee3` and disabled `12406d22`.
Each generated fixture supplied 200 original observations. The enabled build
proved 51 body inspections and 343 band writes on ticks 2–5, where compact
observations left the count ambiguous. The collector rejected a missing
observation version at tick 200 and a changed counter at tick 2. Both positive
results resumed with zero subprocesses.

This covers generated, initially closed histories. Arena CPU and competitive
outcomes remain unmeasured.
Results (local record) · Independent review (local record) · Checkpoint (local record).

## Previous checkpoint — private context qualification

The private generated260 collector qualified259 source rows with200 selected/59
context observations and eight fault controls. ROOT/installed tooling stayed
unchanged; full native and competitive benefit remained unqualified.
Sealed continuation (local record).

## Previous checkpoint — private neutral capture rejected

The private default-off neutral-capture prototype is **rejected for local
qualification**. One normal125 input was generated under the independently
reviewed freeze. Its primary1–49 passed through call/ownership, parser/coverage
and exact source reconstruction, then failed `no-qualified-capture-by48`.
The cohort admitted the three-point flag at(13,49) at tick6, traveled through48
and expired at49 without pending/capture. At48 its nearest member remained
three cells away. The healer moved33 of43 active observations; recurring rear
support holds explain lost travel time. Work remained within declared caps;
these local counts are not native CPU or competitive evidence.

No tail qualification, disabled runtime parity, focused behavioral tests,
rejection controls or matches ran after that failure. The eight planned doc
updates preserve root runtime/configuration and the existing dirty work.
**Next: source-only diagnosis of shared staging follower/gather ordering and
rear lag on this exact1–49 prefix.** Determine whether delay is unavoidable
under the existing complete support certificate or exposes a helper defect.
Do not change/retry this frozen candidate, extend tick49, select another target
or inspect tail50–125. A distinct policy needs new evidence and its own scope.
Native authorization remains exhausted; no root port, activation, dependencies,
commit or push is authorized.

results (local record), independent result review (local record), prefix analysis (local record), continuation (local record).

## Previous checkpoint — neutral cohort requires new capture authority

Independent source review closes the unchanged-helper neutral-cohort hypothesis
as **no-go**. Concentration and staging accept enemy-owned four-point targets;
preparation blocks all flag cells and retires on flag occupancy. Existing neutral
capture uses a different quartet and lifecycle. Coordinate progress cannot supply
the missing admission, flag-entry or capture authority.

**Next: define one explicit new neutral admission/capture contract.** Specify
actual target binding, selected-five/retained-seven ownership, observed capture
and termination, while preserving priority, separation/support, tick49 expiry
and work limits. Review that concrete contract before preparing a prototype;
do not repeat the unchanged-helper question or tune the rejected seven-unit release.
No runtime changes, tests, models, raw witness reads or matches ran. Competitive
benefit and native CPU remain unmeasured. Gathering9068 stays parked and the
combined eb3 port remains blocked; dirty code and prior evidence are preserved.
Design (local record), independent review (local record), results (local record), next-task card (local record), continuation (local record).

## Previous checkpoint — early ready release rejected on separation

The fixed first-ready observation6 admits no actual ordinary army travel: all12
actors remain owned through48, with516 hold decisions and neutral income0:0.
One conditional release of exactly retained7 makes seven useful ordinary steps,
but **120/128 independent outcomes violate selected/retained separation**. All128
preserve healer coverage and avoid collisions. Close this exact release hypothesis;
no subset, guard, target or deadline tuning follows.

The original data command stopped before loading evidence on a Python path alias.
A separately reviewed canonical-path repair completed once in0.1517s. Modeled work
stays within bounds; neither this duration nor the counts establish Arena CPU.
The bounded schema-read deviation is disclosed in the packet and excluded from
findings. No runtime change, gameplay, native action or competitive benefit.

**Next: source-only design gate for an intact-cohort neutral objective**, using
existing opening/concentration helpers while preserving12ownership, selected and
retained identities, separation/support, priority,49expiry and work bounds. This
is a distinct purpose hypothesis, not permission to tune the rejected release.
Stop if the existing helpers cannot support it within those contracts. No model
or implementation is authorized by this checkpoint. Gathering9068 stays parked;
combined eb3 port remains blocked by failed portable usefulness; dirty work stays
preserved.
Results (local record), independent review (local record), source interpretation (local record), next-task card (local record), continuation (local record).

## Previous checkpoint — early ready-cohort opportunity attribution selected

Independent strategy, source and review work selects the opening cohort's ready
holds6–48 as the next distinct lead. Current source intentionally owns all twelve
army actors, suppresses fresh territory allocation and waits for original assault
admission or49 expiry. This is tested behavior, not a proven bug. Reported292/74
fixed-neutral occupancy is an opportunity proxy, not lost captures or score.

**Next: bounded source/retained-data attribution, not a new policy yet.** Use the
qualified eb3 normal history, observations1–49 and its first ready/separated row.
Determine whether an existing neutral-objective mechanism offers a legal, useful
opportunity while preserving the selected four-melee/healer force and retained
support. Keep original priority,49expiry and work bounds; a negative result stops
without tuning or another witness. Gathering9068 stays parked; the combined hold
port remains blocked by failed portable usefulness; closed scout investigations
are not reopened. Runtime and dirty work are preserved; no tests/gameplay/native
actions ran and no competitive benefit is claimed.
Decision (local record), independent review (local record), next-task card (local record), continuation (local record).

## Previous checkpoint — rotated gathering primary unexercised; candidate parked

The one independently reviewed180-degree from-birth comparison completed125
observations per arm, then failed its primary: **no gathering admission**. Both
arms have identical physical/flag observations and API calls. Candidate diagnostics
show69 no-better-blocked-lane, one outside-support and seven priority-or-members
declines; ownership summaries tie109/405/4. No competitive improvement follows.

**Park unchanged9068; close this experiment.** Ownership-floor comparison, both
complete collectors and independent move/stay support were unrun after failure.
The2.5069s local batch is not native CPU evidence. Qualified collector machinery
remains reusable, but these new streams are not fully collector-qualified.
Next: source/data-only prioritization of a different verified weakness from existing
evidence, without repeating completed investigations or seeking another gathering
witness. Reopening9068 needs independent new natural eligible evidence and its own
reviewed scope. Root runtime and dirty work are preserved; native authority is
exhausted. No activation, dependencies, staging, commit or push.
Results (local record), independent review (local record), continuation (local record).

## Previous checkpoint — gathering collector machinery qualified

Extended the existing private collector with an independent rangedGather source
model. The original primary exposed a stale eb3 liveness path and stopped; a
separately reviewed one-expression repair passed all five checks in79.9348s.
Both frozen scopes remain preserved. The full common collector accepts250 retained
observations with201 decline diagnostics and zero planned gathering rows. The
independent model matches32 conditional proposals, including four planned rows;
ten malformed-record and six helper controls pass, with intended marker/build
rejection predicates reached.

**Collector machinery qualified within its modeled envelope;9068 remains experimental.**
Positive full-record gathering, native CPU and competitive benefit remain unknown.
Next: integrate this complete collector with the prepared single rotated pair,
bind all actual rotated rows and freeze/review the execution scope before its
bounded local primary. Do not add a witness hunt or rerun accepted checks. Root
runtime and dirty work remain preserved; native authority is exhausted.
Results (local record), independent review (local record), continuation (local record).

## Previous checkpoint — rotation tooling prepared, source qualification blocked

Prepared the one-rotation adapter, paired 125-observation runner and evaluator
for unchanged private 9068 versus eb3. One reviewed ten-command data-only batch
passed: 15 comparator tests and seven transform rejection controls. The generated
birth preserves all geometry, identities and body order; captured private history
is excluded. No gameplay or competitive evaluation ran.

**Preparation retained; gameplay blocked by missing full source qualification.**
The accepted eb3 collector rejects 9068 and has no rangedGather model. Next:
extend and qualify that existing collector using retained evidence and focused
rejection controls, then freeze/review the complete one-rotation execution scope.
An allowlist-only change or stripping the marker is insufficient. Root runtime
and dirty work remain preserved; native authority is exhausted.
Results (local record), actual-results review (local record), continuation (local record).

## Previous checkpoint — one rotation design ready

One independently reviewed design will test unchanged private 9068 against eb3
from null history: rotate the complete existing normal birth by 180°, preserving
geometry, identities and support while exercising coordinate-based tie-breaks.
Eligibility is unknown. Fix 125 observations, the first gather by 109 and one
16-transition progress window; retain global safety and paired ownership floors.
No exercise or failed checks parks the candidate without another variant.

**Design GO for preparation only; no gameplay execution or competitive claim.**
Next: prepare the minimal rotation adapter and paired evaluator, then independently
freeze/review the complete execution scope. Root runtime and dirty work remain
preserved; native authority is exhausted.
Design (local record), results (local record), independent review (local record), continuation (local record).

## Previous checkpoint — portable witness is ineligible for gathering

A source/data-only audit of the one selected portable-owned-hold witness finds
no eligible gathering group in its64 recorded eb3 observations. Opening assembly
excludes observation1. At2–64, guardH1 always supports four melee plus two ranged;
when guardH2 appears in the quiet links at52–56, it supports three ranged. None
meets the unchanged requirement of exactly two ranged followers and no melee.
Independent source equality and a second raw-data review verify the finding.

**Reject this witness for the unchanged prototype; keep9068 private/experimental.**
No planner, helper, fixture, loop, field, test or native execution was repeated.
Remaining-count, field/goal, budget and outside-closure conditions were not
examined because the earlier necessary gate fails. No prediction beyond64,
competitive gain or new CPU evidence follows. Root runtime and dirty work remain
unchanged; native authority remains exhausted.

Next is one bounded from-birth witness-design go/no-go review with predeclared
credible source-generated history and metrics. Do not stage the known trap,
fabricate state, search inputs or loosen the policy. If no credible independent
witness is justified, park the candidate pending new eligible evidence.
Results (local record), independent review (local record), continuation (local record).

## Previous checkpoint — ranged gathering passes local progress

One private default-off held-healer gather prototype passes both captured cycle
phases from identical genuine predecessor states: total trio range gain3→13 and
4→16 versus eb3; all three actors improve, with no repeated moving configuration
or current/certificate/possible support failure. It preserves ordinary ranking,
prior passage ownership and aggregate budgets, using observed follower arrival,
one eight-tick episode and three-stall retirement. Defaultfalse5001d1ba and enabled
9068f4a8 remain private; the rejected broad60c guidance is absent.

Focused helper/source controls and16-call default-off parity pass. Actual-loop
normal125 and health125 match eb3 calls, positions and ownership94/360/3 and
362/1292/6, but neither world activates gathering. The original final audit failed
an inherited build allowlist; auditV1 then failed an interpreter-alias assertion
before subprocesses. Separately reviewed auditV2 completes unchanged remaining
support/floor checks on the same250 observations, with zero target reruns and an
unknown-build rejection control. Both failures remain preserved; this is not a
clean original seven-command pass or full common/source qualification.

**Retain privately as experimental; no root port or competitive acceptance.**
Native CPU and win-rate benefit remain unknown. Next: source/data-only admission
review of the single existing portable-owned-hold from-birth witness, checking
exact trio eligibility before any separately frozen unchanged-candidate run.
No geometry/actor/metric search or repeated accepted tests. Root69 runtime files
remain disabledEC7; dirty work and prior evidence are preserved. Native authority
is exhausted; no activation, dependencies, staging, commit, push or matches.
Results (local record), independent review (local record), continuation (local record).

## Previous checkpoint — ranged clearance locally feasible

Existing full-passage helpers cannot admit the trapped ranged trio unchanged:
caller/role restrictions and H1's prior passage ownership apply, the exact route
windows exceed the 1600-node cap, and the healer's clearance footprint hits a wall.
The reusable pieces are the role-independent endpoint support proof and bounded
49-cell support gathering, with all original caller/global support checks.

A separately frozen mathematical certificate passes four hand-authored conditional
transitions and 32 move/stay mask checks. At 105, R1 can step to (12,37) while H2/R2
hold; only after observed arrival can H2 step to (9,39). At 106 the corresponding
cells are (12,36) and (9,38). Premature healer departure fails range four. Fixed
terrain, occupancy, prior reservations, threats, global endpoint support and
outside-dependency closure pass. These are geometric possibilities, not bot
proposals, new trajectories or proof of a complete escape/capture.

**Accept local feasibility only.** Next: one private default-off held-healer
follower-gather prototype, with exact admission/progress/release behavior and
aggregate work bounds reviewed before execution. Its primary must demonstrate
continuation beyond the cycle before original normal/health ownership comparisons.
No runtime candidate or source/config/test change was made here. Broad ranged
guidance remains rejected and its 12 controls remain unrun. Dirty work and prior
evidence are preserved; native authority remains exhausted.
Results (local record), design requirements (local record), independent review (local record), continuation (local record).

## Previous checkpoint — ranged cycle attributed to walls and support

The exact normal observations 49/105/106 from both retained arms reconstruct all
18 ordinary movement choices and six field/support counter sets. Independent
review checks all 144 neighbor score/support rows. At 105 the ranged-only healer
has one legal northward step: walls, current occupancy and its ranged follower's
support exclude the rest. At 106 field distance sends all three actors south
again. Attack-B stays the target; alignment only resolves one ranged northward
tie. At identical input 49, alignment does explain the first ranged divergence,
but the intervening route and a correction remain unproved.

**Accept attribution only; broad ranged guidance remains rejected.** No planner,
fixture or runtime calls, new trajectories, policy edits or qualification reruns.
The previous normal ownership loss and 12 unrun controls stand. Root source,
config and tests stay unchanged and inactive. Next: bounded source/design review
of existing passage/clearance helpers for a support-safe ranged-trio escape,
including temporary higher-field-distance repositioning. Preserve independent
move/stay support and existing budgets; do not simply remove the melee passage's
ranged-healer exclusion. Any new execution or policy needs its own reviewed scope.
Native authorization remains exhausted; no activation, dependency or Git writes.
Results (local record), independent review (local record), continuation (local record).

## Previous checkpoint — ranged guidance fails normal-world regression

The unchanged60c14 candidate fails its frozen normal/health125 no-regression
qualification against retained eb3. Both configured-loop worlds complete125;
normal owned area94→90 and weighted owner rate360→348, flags3tie. Attack-B ownership
is delayed110→114. Health improves362→380/1292→1348/6→7flags, but does not waive
the normal floor. Both support analyses show current/certificate/possible loss0.
Original owner/body/provenance/clock/work checks complete; primary stops at normal
area. All12 prepared controls remain UNRUN. No retry, retune or integration.

**Reject broad ranged guidance for promotion.** Preserve its prior64 local pass
and current negative125 evidence. Next source/data-only attribution: normal first
movement divergence49 and the later ranged2 Attack-B cycle at105/106, comparing
exact recorded field/goal/support/prior-reservation decisions with baseline.
Baseline ranged2 captures109; candidate healer1 arrives113. The ranking cause of
that delay is not yet proved; no new policy or threshold change follows.
Root69 source/config stay EC7/off; unrelated dirty work preserved. Native authority
exhausted; no activation, dependency, staging, commit, push or match. Local batch
2.784s; native CPU and competitive benefit unknown.
Results (local record), independent review (local record), continuation (local record).

## Previous checkpoint — ranged guidance passes private local primary

Four captured-row reconstructions match original fields and choices, proving
that supported ranged neighbors lose equal-field ties by coordinate order.
One private candidate adds ranged anchors to the existing goal-alignment guided
set; field/goal priority, safety, ownership and budgets stay intact. Build60c14c4d
passes one64-call primary against exact retained eb3 baseline (zero reruns).
First divergence2 improves west alignment; fixed bow1 far progress16→17 is34→33,
final range29 vs36. All support0/0/0, original owner/body/retirement/work/clocks pass.

**Retain privately as experimental.** Ownership proxies tie, far remains unreached
and a later cycle remains. This proves local movement progress, not competitive
gain; early divergence means the gain is not solely attributed to25/26. Root69
runtime files/config remain disabled EC7. Next: independently freeze focused
field-priority/support/owner/disabled-path regressions and existing normal/health125
comparisons for unchanged60c against eb3, reusing unchanged accepted coverage.
No new policy/fixture tuning or root port before qualification. Native authority
is exhausted; no activation, dependency, staging, commit or push. Native CPU and
competitive benefit remain unknown.
Results (local record), independent actual review (local record), continuation (local record).

## Previous checkpoint — ownership releases flag pin; ranged cycle still fails

The unchanged private eb3/pre-hold2018 pair completed64 genuine proposals each
plus observation65 with a general all-actor prior-current-occupancy next-owner
response. Enemy flags are included at2; own near4/west6 release the neutral pin.
Original primary failed an evaluator/review defect: non-owning pairEscape no-pair
was mistaken for ownership. A separately reviewed audit-only correction passed
six semantic controls and all arm/controller/work/clock/global0/0/0 support checks
on the same immutable128 calls, with ZERO new planner/fixture calls. The original
failed freeze/receipt remains; this is not a clean primary pass.

The unchanged usefulness gate STILL FAILS. First same-input divergence16: H1 holds
(32,39), parent steps(31,39). Lex bow1 makes49 far-targeted steps per arm but never
beats witness range36 by65 (final36/37). Candidate cycles vertically from25 while
H1 holds(35,39). Vacant supported forward cells rule out occupancy alone; missing
ranged anchors in guided are a plausible rank cause, not yet proved.

**Keep private; no root port.** Next source/data-only task: reconstruct existing
field distances/labels, actor order, prior reservations and eight-neighbor scores
at captured25/26 and the same parent rows. No rerun, new actor/goal/owner/geometry/
horizon/metric search or policy until attribution. All69 root files/config/modes
remain disabled EC7; dirty work preserved. Native authority is exhausted; no
activation, dependencies, staging, commit or push. Local batches1.913s; hypothesis
to local negative decision16.21min, exclusive overlapping phases unknown.
Competitive benefit and native CPU remain unknown.
Results (local record), independent actual review (local record), cycle attribution (local record), continuation (local record).

## Previous checkpoint — portable hold exercises; continuation fails

The fixed repository-only primary completed64 genuine proposals per unchanged
source plus observation65. It exercises the hold at tick9 from identical input
and predecessor: candidate guardH2 holds(23,40), parent steps(23,39). All legal,
state, work, clock and global support checks pass. The declared usefulness gate
FAILS: chosen ranged bow1 never moves; reference far range stays44 in both arms.

Bow1 already occupies permanently neutral west(24,42) from observation5; blade
occupies near(20,40) from3. The ordinary-traveller filter excludes non-owned flag
occupants before field selection. This pre-divergence fixture pin blocks the
selected follower; other actors move. H2's removed reversals are not a substitute
for the failed progress criterion. One command exits1 after complete raw/receipt
preservation; batch1.159s. No retry, actor/owner/metric/horizon retune or root port.

**Keep candidate private under prior H/Q evidence; this portable qualification
failed.** All69 root source/config/modes stay disabledEC7. Next is STATIC review of
a distinct general ownership-response contract for the same generated geometry.
It would release friendly captors but also observe enemy flags at2. Source
inspection now distinguishes physical army flag occupancy from flag ownership:
health remains the retirement cause, while deficit-contest/owner-priority context
changes. Persistent injury also blocks fresh four-full-HP assault. Review that
context before any new scope. Do not skip enemy captures, select another follower or repeat this neutral
primary. Existing ownership studies are reused, not rerun. Native authorization
remains exhausted; no activation, dependencies, staging, commit or push. Native
CPU/competitive benefit remain unknown.
Results (local record), actual review (local record), next contract task (local record).

## Previous checkpoint — certified hold source qualifies locally

The unchanged private `eb3fb0c0` candidate now qualifies both retained normal125
and health125 paths through the existing full common/source collector. Normal
exercise is 48 with IDs1–48, assembly4/separation6/expiry49; health is 0/[] with
true retirement2 and 12 correlated release calls reaching the same targets3.
Both opening/tail/healing audits are issue-free, all125 source rows per world
are reconstructed, and resume runs zero subprocesses. Nine health holds over
legal steps are independently recognized; no new game or planner ran.

Two evaluator failures remain preserved: V1 rejected a valid272-file provenance
map before collection; V2 passed both positives, then an unknown-build control
rejected earlier than its intended predicate. Final reviewed V3 reused those
exact positives and passed direct unknown-source plus stamp/hold/work/reviewer
faults. Hold-fault closure bookkeeping was corrected before execution. This is
assembled local qualification, not a clean seven-command V2 pass. Receipt sum
129.902s; exclusive phases/native CPU/competitive benefit remain unknown. V2's
collector Python path was bound; its binary hash was first captured for V3.

**Retain privately; no root port.** All69 root source files/modes and config
remain disabled `ec7a5aa0`. Next prepare one frozen repository-only hold regression
using the existing alternate-receiver generated birth and genuine health2 history,
with at most64 proposals against the unchanged candidate/pre-hold source. Require
a differing source-selected hold, useful continuation and zero support failures.
No executed portable history yet discriminates that policy. If unexercised/failing,
stop and record the gap; do not forge state, grow a search or retune the fixture.
Only a pass permits a separately reviewed combined default-off two-file port and
existing cohort/build checks. No native authority, activation, dependencies,
staging, commit or push. Other source branches remain unqualified.
Results (local record), actual review (local record), next task (local record).

## Previous checkpoint — certified mixed-healer hold passes locally

One private default-off `eb3fb0c0` successor to safe `2018db05` uses the existing
field scan and mixed support links to rank a healer hold against meaningful step
progress after genuine cohort retirement. Both exact cycle phases escape safely:
R1 reaches (54,30) in three/two planner steps from observations 56/57. All five
frozen commands and 26 controls pass (21 unchanged affected + five new); 24
unchanged admission/owner controls are reused through exact accepted bindings.

The matched normal125 world is unchanged at owner area/rate-time/flags/movement
94/360/3/767. Health125 improves 283→362 / 1055→1292 / 5→6, with movement
1279→1267 and current/certificate/possible support failures zero throughout.
Attack-A ownership advances 106→63. Health first diverges at 39; the whole gain
cannot be attributed only to the later wall hold. Local work/clock bounds pass;
receipt 4.388s, runner 4.508s. Supplied arrivals/owners, fixed foes, unapplied
healing/persistent injury and stub CPU still limit interpretation.

**Retain privately as locally promising; no root port or competitive acceptance.**
All 69 root source files/modes remain disabled `ec7a5aa0`. The combined retirement
extension/new hold has not qualified through the full common source collector.
Next: freeze and independently review qualification of the unchanged `eb3fb0c0`
normal/health125 streams through the existing full collector, with exact build,
source, ownership and retirement bindings. Reuse accepted current coverage; no
policy retune, broad rare-branch positives or evaluation-infrastructure rebuild.
Consider a separately reviewed combined default-off root port only after that
qualification. Native authority remains exhausted; no activation, dependency,
staging, commit, push or native proposal. Competitive benefit/native CPU unknown.
Results (local record), independent review (local record), continuation (local record).

## Previous checkpoint — ownership response passes; wall cycle isolated

The same private `2018db05` candidate passes four matched actual-loop worlds with
ownership supplied one observation after witnessed flag occupancy. All six commands
and 16 new controls pass; 29 unchanged controls are exactly reused. Candidate
current/certificate/possible support losses stay zero. Normal owner area/weighted rate-time/flags/
movement tie the parent at 94/360/3/767. Health still worsens: area 396→283,
weighted observed rate-time 1407→1055, flags 7→5, despite movement 1229→1279.
These are supplied-observation proxies; native CPU and competitive benefit are unknown.

**Keep private; no root port.** H1 now departs after ownership (normal 87→88;
health 41→42), resolving the earlier fixed-neutral dwell locally. Completed source/
trace analysis instead finds a mixed-band wall cycle at 56/57: healer H2 alternates
(56,33)/(56,34), blocking ranged R1's north escape while the band targets Attack-A.
A northern healer hold permits a two-step supported escape geometrically; it has
not been executed as a policy. Full-HP regroup gates are unreachable during this
moving cycle, so permanent injury is a limitation rather than the demonstrated cause.

Next: one small default-off certified-healer-hold hypothesis using existing field,
neighbour and support helpers. Freeze the exact cycle first, both phases, wrong-end
holds and progressing-step controls; preserve zero support, owners/emergencies and
all original fields, clocks and caps. Occupied-cell distance is -2 and cannot rank
a hold naively. Reuse completed owner/HP/terrain attribution; no new fixture model,
rare-branch qualification or native proposal first. All 69 root source files/modes
remain disabled `ec7a5aa0`; native authority is exhausted. No activation, dependency,
staging, commit or push. Receipt 5.637s; runner 5.769s are local validation timings.
Results (local record), independent review (local record), next task (local record).

## Previous checkpoint — retirement support passes locally; candidate stays private

One private 2018db05 successor reuses existing quiet ranged and fresh partition
support guards after source-proved admitted health/expiry retirement. Both actual
125-observation worlds pass zero current/certificate/possible support failures:
normal 147/152/152→0/0/0; health 253/257/257→0/0/0. Original normal prefix 48,
coverage at 4, clearance at 6 and expiry at 49 remain. Health retirement at 2 retains
12 release commands with the same 12 targets observed at 3. All 10 frozen commands
and 18 + 11 focused tests pass; receipt 4.372s, runner 4.498s. Separate independent
source/evaluator and actual-result reviews accept this local mechanism evidence.

**No root integration:** normal flag opportunities 4→3 (flag-unit observations 74
unchanged); health 5→4 and 289→164. Attack-B is unreached within 125 in both worlds.
More displacement does not establish stronger play. Completed trace attribution
finds supported bands waiting around actors on fixed-neutral flags; ownership never
changes in this fixture. That may amplify the cost but does not dismiss it. New
source/full collector, native CPU and competitive benefit remain unknown. All 69
root source files/modes remain disabled ec7a5aa0; dirty work and Git state preserved.

Next: use the same private candidate/parent and existing API-only helpers in one
new frozen reviewed observation-sensitivity scope. Supply legal observed ownership
after actual flag occupancy, then test supported departure/redistribution with
zero support loss and original progress/ownership/work guards. Reuse completed
dwell attribution and exact receipts; no policy retune, simulator rebuild or rare-
branch qualification first. Native authority remains exhausted; no activation,
dependency, staging, commit, push or native proposal.
Results (local record), independent review (local record), next task (local record).

## Previous checkpoint — health-abort gate repaired locally; support gap reproduced

Exact665 now passes an explicit PRIVATE LOCAL health-abort2 progress amendment.
The same actual125trace rejects only birthcommands1 under the unchanged inherited
rule, then accepts opening/tail/healing under the new source-proved release2 rule:
12 correlated army commands at2, same12 observed targets at3, bound cohort0/[] and
resume0. All11 frozen commands pass; failed arrivals, false health, five successful
commands and wrong reviewer binding reject exactly. Ordinary6/6, old frozen/public/
native rules and all69 root source files/modes remain unchanged; experiments off.

A separately reviewed read-only diagnostic exposes ordinary support loss after
retirement. Over1125 weapon-observations per world, normal has147 current losses/
152 possible independent-outcome losses; health abort has253/257. First health
possible loss is R2at4, observed loss5; normal starts52/55. At health4, H2's step
with R2/H1/H3 held leaves all healer gaps4. Existing ranged-support/fresh-partition
admission guards apply only after partition refusal, so neither expiry nor health retirement uses them.
These are geometry observations, not damage, probabilities or competitive evidence.

Next: minimize the two retained handoff witnesses, then evaluate at most one small
DEFAULT-OFF extension of existing quiet support and fresh selected/retained
admission helpers after genuine admitted health/expiry retirement. Preserve admitted
provenance, current owners/emergency priority, original clocks/fields/caps, source
and recovery6/arrival guards. Run exact witnesses first in a new frozen reviewed
scope; reuse unchanged controls. Do not promote this candidate or spend time on
rare branch qualification ahead of the reproduced support weakness. Root remains
disabled ec7a5aa0; native authority exhausted. No native action, activation,
dependency, staging, commit or push. Competitive benefit/native CPU remain unknown.
Results (local record), support diagnosis (local record),
continuation (local record).

## Previous checkpoint — current665 normal cohort qualifies locally

Fresh current665 actual-API streams now pass normal125 full qualification and
reject healthy no-arrival125 as stalled. Receiver coverage4,35-pair clearance6,
48 source-bound cohort observations1–48 and expiry49 are verified. Opening/tail/
healing accept, tail exercise0 and resume0 subprocesses. All10 frozen commands
pass in53.187s receipt wall (53.363s including final verification); three focused
work/metric corruptions reject exactly. Independent source/evaluator and actual
result reviews accept this supported local path only.

All69 root source files/modes remain at disabled ec7a5aa0; experiments stay off.
Private normal proof derives both refusal-only guards false from the independent
lifecycle. Accepted refusal coverage retains its original exact audit bindings
without rerun. Public checker/registries and other dirty work stay unchanged.
No native action, activation, dependency, staging, commit or push. Native CPU,
competitive benefit and support during ordinary continuation remain unknown.

Next: resolve the admitted-cohort abort/progress contract before an abort positive.
The inherited aborted outcome requires6command actors at1; an admitted cohort
holds retained7 and can move at most selected5. Actual normal birth moves1, then
all5arrive by10. This is a static feasibility conflict, not an executed abort
failure. Prepare a bounded contract/source review and concrete resolution while
preserving ordinary6/6 and healthy-stall rejection; do not weaken a frozen guard
or run a predictably impossible abort batch. Classic/already-closed and assault
positives also remain unqualified. Keep one WIP; native authority stays exhausted.
Results (local record), actual-result review (local record),
continuation (local record).

## Previous checkpoint — current665 initial refusal qualifies locally

Exact enabled6655848a passes the existing full collector on the retained genuine
initial-refusal125 stream: opening, tail and healing accept; twelve ordinary
command actors at1 and twelve correlated arrivals by10 retain the literal6/6
minimum. Zero cohort count/IDs retain exact source and reviewer bindings; resume
runs zero subprocesses. Disabled root ec7a5aa0 is implementation-equivalent only.

The first batch passes primary then stops: wrong expected build is correctly
rejected by the earlier emitted-build guard, before the wrapper's declared
source-dispatch predicate. Preserve that failed wrapper. Reviewed V2 binds the
actual early rejection, checks unknown-source dispatch separately, reuses primary
and passes all eleven continuation commands (five other negatives/five syntax).
Independent source/evaluator and actual-result reviews accept this local slice.
F1 receipt38.123s plus V2 receipt95.230s; exclusive phase times remain unknown.

All69 root source files/modes and other dirty work are preserved. Public28b
checker and registries are unchanged. No gameplay rerun, activation, native action,
dependency, staging, commit or push. Fixed-world support/work is qualified only
for neutral quiet initial refusal; native CPU and competitive benefit are unknown.

Next: qualify the exact current665 normal-cohort path with the existing actual-API
generator and full collector. Generate current-source records under the original
normal birth, then independently extend only the required source-proof branch;
do not relabel old28b records. Run normal positive first and retain healthy
no-arrival rejection, source/reviewer/work guards and unchanged literal progress
requirements. Reuse this accepted refusal slice by exact bindings. Priority/health
abort, classic/already-closed, assault and other contest branches remain unqualified.
Keep one WIP; no native proposal and old native authority remains exhausted.
Results (local record), independent review (local record),
continuation (local record).

## Previous checkpoint — eligible-first proofs integrated, experiments off

The exact valid melee budget case now admits at **100/192**, down from reported
220, with its original group, target and 48-tick clock. Partition proofs run only
after existing strength eligibility, before fresh ownership/field planning. Both
selected and retained support proofs, cache, caps and owner/emergency priority stay.
Enabled6655848a and repository disabled ec7a5aa0 have identical implementations.

All 18 private controls pass unchanged; normal125 and both13-observation partial
paths retain support. Fresh root qualification passes **92/92 tests** and all
**56 build/syntax commands**. The first batch's missing-snapshot loader failure is
preserved; reviewed V2 copied the exact old input, reused four passing commands,
and ran the remaining14. Separate source/check and actual-result reviews accept
**experimental default-off integration only**. No competitive acceptance follows.

Exactly two strategy files plus generated build ID changed. Configuration and
other66 source files/modes are preserved: all nine raid switches remain false,
escort true. No native action, activation, dependency, staging, commit or push.
Normal opportunity remains159 flag-unit observations/4 flags versus parent295/5,
with zero four-melee readiness; native CPU and competitive benefit are unknown.

Next: qualify exact665/ec7 source using existing full collector/source gates,
beginning with retained refusal125 and normal cohort controls. Reuse unchanged
contracts/helpers/receipts by exact bindings; do not relabel old-build records.
Remaining required branch positives stay unqualified. Keep this sole WIP; no
native proposal before qualification, and old native authority is exhausted.
Results (local record), integration review (local record),
continuation (local record).

## Previous checkpoint — support cases pass; melee budget blocks qualification

Private combined successor79fee281 requires selected and remaining independent
current support before fresh contest ownership after partition refusal. Composite
normal125 plus both13-observation partial paths pass with zero unsupported weapons;
all10original controls now pass unchanged. New admission controls pass7/8, then
stop: the valid melee positive reports220supportPairs against the original192cap.
Overall qualification fails; no retry, weakened test, higher budget or port.

Normal behavior remains identical to rejected a375:1,297 displacements,159physical
flag-unit observations/4flags versus parent28b295/5, and zero four-melee readiness.
The guard fixes the prior partial-arrival exposures locally; it does not establish
stronger play. At12 both partial paths reject fresh ownership with adequate proof
budget, so independent current-support refusal is actually exercised. The valid
melee failure exposes admission/movement budget composition; exact cost split was
not retained and is unknown. Four of16commands ran in2.436s;12laterchecks are unrun.

All69repository source files/modes remain at disabled1f0f10f6; dirty work and Git
state are preserved. No native action, activation, dependency, staging, commit or
push. Native CPU, full new-build source/collector and competitive benefit remain
unknown. Old native grant is exhausted; no native proposal. Exclusive phase times
and hypothesis-to-competitive-decision time remain unknown.

Next: use this exact valid-melee220counterexample as the next primary. Inspect
whether existing strength eligibility can precede costly partition proofs, and
how admission can reserve/forward the remaining movement allowance. Choose one
small successor in a new frozen scope; preserve192, source/input witnesses,
existing owners/emergency priority and all passing/failing receipts. Reuse exact
unchanged coverage; do not repeat prior normal/refusal investigation without changed
source/evidence. Results (local record),
independent review (local record),
next task (local record).

## Previous checkpoint — fallback guard rejected; fresh ownership strands dependants

One private default-off successor a375513d extends existing quiet support to ranged
weapons after cohort partition refusal. The frozen125-observation primary passes:
current unsupported instances196→0, endpoint failures210→0, unsafe birth subsets
512→0/4096. Observed displacement1153→1297, but physical flag-unit observations
295→159 (46.1% fewer), distinct flag opportunities5→4 and four-melee readiness0→0.
These are fixed-world proxies, not captures, income or competitive benefit.

Focused controls fail2/10; qualification stops after3/9 commands. Approved52-state
partial-arrival diagnosis finds fresh ordinary three-ranged contest ownership at12
acquiring outside weapons' sole healer. Candidate newly exposes M4 or M1/M3 at13.
All75 tagged ranged certificates pass, but those outside dependencies cross the
helper's ownership boundary. Both independent actual-result reviews support
**rejection for repository integration**. No control weakening/V2, source retune,
port or remaining checks. Candidate stays private as rejected evidence.

Root69 source files/modes remain at disabled1f0f10f6, preserving dirty work. No
activation, native action, dependency, staging, commit or push. Native CPU and
competitive benefit remain unknown; prior native grant is exhausted. Exclusive
phase times/hypothesis-to-competitive-decision time are unknown; measured local
batch2.226s and diagnostic0.446s are not development latency. A preparation-only
scope error hashing40 unrelated JSON files is disclosed in the packet; subsequent
preservation is narrowed to743 source/docs/package paths.

Next: inspect fresh ordinary contest admission after refusal and reuse existing
current/assembled independent support helpers to keep selected and retained forces
supported before ownership. Evaluate at most one combined small default-off
successor in a new frozen scope. Preserve existing owners/emergency priority,
original fields, clocks/work bounds and failed actor-specific controls. Do not
repeat passing parent normal/refusal checks without changed evidence or prepare
a native proposal. Results (local record),
independent review (local record),
continuation checkpoint (local record).

## Previous checkpoint — initial refusal qualifies; ordinary support loss observed

Exact28baf4f3 now passes a genuine initial-refusal full positive. A single derived
birth change (R1 to10,8) makes the only3+1 receiver indispensable to ranged support;
actual runTick recomputes membership, including B's R2/R1 slot order. All125 normal
observations pass opening/tail/healing with12 ordinary command actors at1,12
correlated arrival actors by10, zero source/reviewer-bound cohort exercise and
zero-subprocess resume. The same125 healthy no-arrival world has12 commands but
rejects with the sole literal arrival issue. False cause and altered zero-window
reviewer digest also reject. All9 frozen commands pass in41.7seconds locally.

Independent result review exposed a separate limit: unchanged ordinary fallback
does not preserve all-army healing coverage. Normal R2 is range4 from every healer
at5 after the actual4→5 calls; there are196 unsupported weapon-observations across
95 ticks.210 instances lack a same-healer current/proposed certificate. At1,
512/4096 independent army arrival subsets lose support (not a probability).
These measurements do not establish damage or a competitive regression. The
collector's scoped source/quiet/progress acceptance is not blanket support safety.

Retain the refusal qualification locally, with that limitation. All69 source
files/modes remain unchanged at disabled1f0f10f6; all source auditors/helpers and
prior receipts are unchanged. No activation, native action, dependency, staging,
commit or push. Native CPU/competitive benefit remain unknown; old authority is
exhausted. Full priority/health abort, classic/already-closed and assault-transition
exact28b positives remain unqualified.

Next: minimize the observed fallback4→5 support-loss reproduction and inspect
fresh contest ownership versus ordinary healer/weapon proposals. Determine its
effect on later admission before choosing at most one small default-off revision,
reusing established support helpers and independent outcome checks. Do not retune
the passing reviewer or call the new trace army-wide safe. Keep one WIP; no native
proposal yet. Results and counterexamples (local record),
continuation checkpoint (local record).

## Previous checkpoint — single-remote full reviewer passes supported local path

Exact enabled28baf4f3 now passes the copied full collector on the retained125-frame
actual API-loop stream: receiver coverage4, separation6,48 source/reviewer-bound
preparation ticks1..48, issue-free opening/tail/healing and zero-subprocess resume.
All12 declared faults reject at their specified stage/predicate, including healthy
accepted-OK/no-arrival as `stalled`, not a zero-credit refusal exception.44 new
public-checker tests pass without skips; four JS syntax checks and40 Python source
compilations pass. The19-command batch takes97.1seconds locally.

The new offline `tools/opening-assembly-audit.js` is exact28b-only and always reports
`nativeAcceptance:false`. The private Python model independently proves selection,
masked assembly/support/work/ownership/observed displacement. Older dispatch and
literal six-command/six-arrival predicates remain unchanged. Generic parser/schema
is unchanged; marker-specific checks are additive. Independent source/evaluator
and actual-result review support experimental local retention only.

All69 repository runtime files/modes remain unchanged at disabled1f0f10f6; dirty
work and Git state are preserved. No gameplay rerun, native action, activation,
dependency, staging, commit or push occurred. The stopped native grant remains
exhausted. Generated transport/CPU, fixed HP/enemies/owners and ready holds6–48
prove no competitive or native CPU improvement.

Next: one bounded actual-API generated initial-refusal positive for this exact
source, through the same full collector and literal six-actor progress guards.
Preserve this passing batch and reuse unchanged bindings. Full exact28b positives
for genuine priority/health abort, four-covered/already-closed birth and assault
transition also remain unqualified; do not claim them from partial tests or prepare
a native proposal yet. Keep this policy as the sole WIP and disabled.
Results and review (local record),
continuation checkpoint (local record).

## Previous checkpoint — single-remote birth assembly integrated, disabled

One local successor addresses the actual stopped-trial birth. Enabled parentadcbf173
forms no cohort in125 fixed observations; candidate28baf4f3 uses the unchanged remote
assembly helper to obtain observed four-melee receiver coverage at4 and35-pair
separation at6. The12 army actors reserve before fresh territory allocation; held
donors preserve the remote melee and retained healers cover all five ranged. Existing
owners/emergency movement retain priority, with original49 expiry/3 failed-attempt
bound. Interior anchor construction keeps the original range8 requirement.

Independent source, evaluator and actual-result reviews accepted experimental
retention only. Repository build1f0f10f6091ea46a9137aaaa0a0a8305fd3f291b7c7ce222285252f918a5c8bb
has the exact qualified implementation; all raid options remain off and the
existing escort setting stays on. No
production activation, new native action, dependency, commit or push occurred.

Twelve new controls pass; the accepted-OK/no-arrival125 case earns no progress and
retires at4. Current affected coverage is480 cases:402 unchanged cases reused plus
the corrected78-case file. All56 build/syntax checks pass. Preserve V2's reporter
wrapper66 and V3's478/479 result: its old negative permitted a valid new receiver.
The corrected tests prove that alternative and a truly impossible retained-support
partition. Source/primary metrics were never retuned; passing coverage was reused.

This establishes local support acquisition, not stronger play. All-neutral fixed
owners cause ready holds6–48, with a real early territory opportunity cost. Native
CPU, combat/capture resolution, wins and successor full collector/schema acceptance
remain unknown. The previous native comparison remains stopped and its6 unused
starts forfeited; no match authority carries forward.

Next: qualify exact28baf4f3 source and its new assemble/refusal/ownership paths in
the existing copied full reviewer and schema, keeping older source rules unchanged.
Use the retained actual-birth positive, arrival failures and dependency negatives.
No new policy branch or native proposal until that qualification passes.
Results, commands and reviews (local record),
continuation checkpoint (local record).

## Previous checkpoint — approved comparison stopped; birth priority blocks cohort

The approved8-Test/2-hour comparison stopped after2starts,0retries/replacements.
Baselineb23f099d lost1925 against zGeneral45 and passed full selected-window audits
plus independent review (sampled ordinary CPU37.574589ms). Candidateadcbf173 lost1644,
but its opening audit failed at tick1: missing cohort marker, then cascading
missing-birth issues. Its observed loss remains recorded outside qualified win
statistics; tail/healing audits and qualified cohort exercise remain unknown.

Actual tick1 territory-contest ownership takes movement priority before cohort
planning. Separately, no birth healer covers all four melee at range3. Moving the
priority seam alone would not establish a feasible supported partition. This is
new native evidence; no runtime/evaluator tuning or performance acceptance follows.

An independently reviewed exact-capture negative-only callback preserved all301
issues and the failed stage/log, recorded valid:false, then canonical inconclusive
decision and close succeeded. Original client source is visibly restored; all260
original/repository/two inactive workspace files and modes match. Client ownership
is released. Six unused attempts are forfeited; no more starts under this grant.
The fixed deadline remains2026-11-14T00:09:55.992Z. No activation or Git publication.

Next: reproduce this exact birth contest-priority and uncovered-melee geometry in
one minimal generated full-loop case. Establish whether existing opening and
concentration helpers can acquire supported four-melee/healer ownership before
independent territory allocation while preserving ranged dependencies. Keep one
WIP; qualify source refusal paths before any future native proposal.
Actual results and receipts (local record),
stopped continuation checkpoint (local record).

## Previous checkpoint — eight-Test comparison prepared; approval pending

A concrete bounded native proposal is prepared for the sole birth-handoff WIP.
Controlb23f099d and candidateadcbf173 contain identical69-file source sets; only
`raidOpeningCohortExperiment` and generated build ID differ. Repository857cea42 and
both trial workspaces remain inactive. The exact53-file original client source is
separate and unchanged; current UI selection/versions await post-grant verification.

The control's actual125-loop full collector passes with literal legacy liveness:
9 army commands at1,12 arrivals by10, zero cohort rows. Both arms execute2000 actual
local loop observations; exact125 prefixes match,700 frames/whole fetched chunks
are retained perarm, and all2000 observations have zero unsupported markers.
Six full-reader positives pass: eacharm diagnostic550 (7GET shape), diagnostic2000
(max elapsed/tailgap,6GET) and comparison2000 (4GET). Middle151..400 plus150context
and disjoint tails500..549/1950..1999 qualify. All positive resumes run0 subprocesses.
Four baseline and four middle/tail/map/source corruptions reject as declared.
25 proposal/state/budget/restoration/identity checks pass; build/private syntax pass.
The one frozen30-command batch passes in133.193s locally; no retries/retunes.

The proposed allowance is **8 ordinary unranked Tests, one canonical2-hour session,
zero retries/replacements**, in order ZB,ZC,GEC,GEB,ZC,ZB,GEB,GEC (Z=zGeneral45;
GE=Golden Eagle247). Eacharm has2samples per fixedopponentversion. Firstpair also
serves as native identity/CPU/exercise gate and counts in the8; losses never cause
early stopping. No candidate per-opponent win-rate regression plus strictly more
wins overall is promising only, not activation or robust superiority. Actual maps/
sides remain uncontrolled. Native comparison reads opening150+tail50 only; middle
and unsampled CPU remain unknown despite local diagnostic qualification.

All native authority remains absent; prior allowance is exhausted. No native
session/lease/approval receipt, Test/upload/auth/HTTP or source activation occurred.
All766 initial repository paths,69 runtime files,53 original client files, dirty
work and Git HEAD/staged state are preserved. No dependencies, commits or pushes.

Next consequential step: request fresh approval for the exact proposal, then seal
once and verify live guards, expected original source path and offered versions
before any start. Unavailable/drifted identities or a failed gate stop, without
substitution, retries, resets or extra games. Continue no competing policy branch.
Reviewable proposal (local record),
qualification, commands and checkpoint (local record).

## Previous checkpoint — copied full opening reviewer qualified locally

The cohort-specific liveness rule and copied full reviewer now pass the supported
exactadcbf173 opening/assault qualification. Legacy sources retain their original
six-actor opening predicates. A genuine shared-support peel requires a legal call
at1, all five selected actors' correlated target arrivals by10 and observed35-pair
clearance before49. Marker presence or later ordinary movement grants no credit.
Already-closed neutral preparation has valid zero peel credit; exact source and
full safety checks remain mandatory.

Final batch:3 full positive collectors accept,11 declared faults reject at their
specified predicate/tick,4 literal legacy-rule witnesses pass,48 focused tests pass
with zero skips, and build/syntax checks pass. Normal125 retains separation19,
assault36, attack57, four attackers64 and terminal89 with35 audited cohort rows.
Shared-neutral51 closes19, expires49 and credits48 rows; already-closed neutral51
has zero peel credit and the same bounded expiry/release. Each positive resume
launches zero subprocesses. Final72-command batch took96.445s locally on Node24.

Two failed preparation versions remain preserved: V1's numeric map season failed
schema before source audit; V2's already-closed full audit accepted but a harness
assertion misread intentionally omitted optional aggregate zero bindings. V3 fixes
that assertion and explicitly tests required bound window metrics, preserving the
canonical diagnostic plan. Source/reviewer/liveness thresholds stayed unchanged;
three corrected generated inputs were reused byte-for-byte in V3.

This is **local copied-reviewer qualification**, not native/competitive acceptance.
Priority abortion, relief, healer recovery and rendezvous remain unqualified and
fail closed. Canonical diagnostic gates were not widened. The full reviewer stays
private; no installed registry/helper or runtime was activated. Repository857cea42
remains disabled and all69 source files match the initial disabled profile. Dirty
work and Git HEAD/staged state are preserved. No native match/client/auth/HTTP,
dependency, activation, commit or push occurred; prior match authority is exhausted.

Next: prepare a bounded comparison proposal with exact baseline/candidate profiles,
opponent/conditions, outcome/exercise metrics, source/CPU/unsupported-path handling,
finite allocation and restoration. Qualify any baseline/reader path still missing
before requesting fresh native authorization. Keep the birth handoff as one WIP.
Commands, all versions, results, reviews and continuation (local record).

## Previous checkpoint — partial marker checks pass; full collector blocked

The birth handoff remains the sole strategic candidate, experimental and disabled.
Enabled privateadcbf173 and repository857cea42 are unchanged. One API-only actual-loop
fixture now retains all125 observations, map/flags, membership, actions, CPU doubles
and coverage. It reproduces separation19, original assault36, legal attack57 and
four attackers64; all35 preparation ticks pass the new partial marker checker.
Ten generated record faults reject. These are supplied arrivals/ownership and fixed
HP/enemies/plain terrain, not competitive or native CPU evidence.

The controller/adapter now support a distinct `openingCohortTicks` gate, requiring
audited tick IDs1..48, the exact build and copied reviewer digest. Existing collectors
emit none of these qualified metrics, so required exercise fails closed. The partial
checker always reports `nativeAcceptance:false`; uncertain priority retirement also
prevents its passing result. No old source allowlist or guard was relaxed.

**Full qualification is blocked by an inherited liveness contract:** ordinary army
commands at tick1 and observed arrivals by10 each require six distinct actors. This
policy permits only five movers during preparation. The generated stream has three
commands at1 and at most five arrivals by10. Static predicate comparison preserves
the original gate; no full historical reviewer or native payload was executed.
Older accepted staging-mask qualification cannot by itself register this newer source.

One consolidated batch passed310 evaluation tests, zero skipped, and build/syntax
checks on explicit Node24.19.0 (108.105s local wall time). Independent pre-run and
post-results review cover the bounded work. All original762 paths remain; runtime
JavaScript, configuration, Git HEAD and unrelated dirty work are preserved.
No match/client/auth/HTTP, activation, dependencies, commits or pushes occurred.

Next: define and independently review a cohort-specific early-progress/liveness
contract in the copied full reviewer while retaining the six-actor rule for older
sources; qualify current source, full map/birth/tactics/CPU and adversarial controls.
Do not mint full exercise metrics from partial checks. Only after full qualification
prepare the concrete native comparison request; previous match authority is exhausted.
Results, pins and continuation (local record).

## Previous checkpoint — enabled artifact checked; collector qualification next

**A source-admitted melee attack is now demonstrated from mixed neutral birth;
competitive benefit remains unknown.** Two new experiments used unchanged parent83870ff1,
the same generated125-observation scene and the original contact metric. First
handoffef94d0f8 is rejected: a blocked leader caused follower oscillation until49.
Second857cea42 fixes current-vacancy leadership only in the new peel mode and
retains the original field, support, strength and clock bounds.

Observed separation19, unchanged assault admission36, legal attack57 and all-four
focused attacks64; the pinned parent reaches none. All143360 opening and1696 assault
movement outcomes preserve support. Eight actual-loop orientations retain1000
observations and reach attacks53–57, with four-attacker exercise in each.
The original-source regression fails exactly as expected.78 private controls,
14 loop checks and570 affected existing checks pass without skips. After exact
runtime port,91 portable checks and build/check pass on local Node26.13.0.

The actual repository now contains the implementation behind
`raidOpeningCohortExperiment = false`, requiring raid/local/detour/assault.
It allocates only at1 from current independent5/7 support, owns the twelve army
actors through bounded preparation, and expires at49 without rearming. Feasible
leadership or supported healer clearance replaces the demonstrated blocked-leader
cycle. Generic helper callers and existing disabled behavior remain unchanged.
The full dirty tree was pinned before editing; the qualified runtime was ported
byte-for-byte, and prior edits are preserved around the focused change.

**Keep experimental and disabled.** The primary reserves all twelve for35
observations and has0 unowned-flag occupancy observations versus parent35.
Supplied ownership/arrivals, fixed enemy HP/positions and plain terrain do not
resolve combat, captures, score or native CPU. No win-rate improvement is claimed.
Latest native439d61e5 evidence remains one zGeneral45 loss with900 selected ticks;
no comparable native candidate arm exists. Earlier radius/reservation rejections
remain unchanged. No matches/auth/HTTP/client actions, activation, dependencies,
commits or pushes occurred; the previous native allowance is still exhausted.

The development cadence now keeps one strategic candidate in progress and uses
two consolidated independent reviews. `npm run qualify:cohort` batches the explicit
cohort tests and build/syntax list, records timing/logs/checkpoint, and reuses only
matching passing receipts.15 batch safeguards pass. Actual batches passed91 tests
on Node24.19.0 and26.13.0; a matching reuse launched zero child commands (110ms
local wall time). An earlier reuse correctly ran fresh checks for a different Node
binary. These observations do not measure whole-cycle development speed.

The current candidate's exact enabled artifact is now materialized privately as
adcbf1732608f8db703b95c9b7b06f7af2bd04f38d6b296ea244d794c0364e9c.
Eight positive actual-loop cases pass on both Node versions, importing the real
enabled config. Repository857cea42 remains disabled. Bundled Node24.19.0 was located
at the local evidence location;
use explicit binary/source bindings rather than assuming PATH selects it.

Next executable task: qualify adcbf173's opening marker and source bindings with
the existing collector/guard tests, then prepare a controlled comparison plan for
fresh native authorization. Existing pipeline bounds and source/CPU/evidence gates
remain requirements. Start no competing strategy branch while this is pending.

Process batch, timings and enabled artifact (local record).

Results, both experiments and commands (local record),
continuation checkpoint (local record),
[current contract](architecture/flag-raid-2026-10-28.md#observed-birth-support-handoff--inactive-local-integration-2026-11-13).

## Previous checkpoint — early closed-cohort reservation rejected

**One private default-off candidate failed its frozen local contact primary.**
It moved reservation of an already closed four-melee/healer preparation force
before independent territory allocation, reusing unchanged assault selection and
quiet staging. Parent83870ff1 and private candidateffa9ea93 each completed125
observations from a generated compact mixed-support, all-neutral start. Identical
supplied ownership became12:13 at20; enemies/HP/terrain stayed fixed. This is not
native birth/private-history reconstruction or combat/capture simulation.

Both full traces are byte-identical: zero closed cohorts, early reservations,
assault admissions or legal assault contact;190 move calls and16 fixture searches
each. At0:0, source selection refuses `no-deficit`. Initially one healer covers all
four melee but also five ranged dependants. Reservation alone cannot release that
mixed support, and no closed force emerges within the fixed125 observations.
This rejects the reserve-only policy on this scene, not every early allocation.
The previous wider-rendezvous candidate and its original metric remain rejected.

Independent pre-run and actual-result reviews cover the single comparison.
Reached ownership, movement and work assertions pass; private build/check passes
on installed Node26.13.0. No new policy branch exercised, so its support/expiry,
default-off equivalence and adverse controls remain unqualified. Exit1 records the
completed primary miss. No retune, retry, broad suite or native trial followed.
All283 frozen pins and756 repository pins matched before documentation updates;
runtime/tools/tests/config and prior dirty work stay unchanged. No match, client
operation, dependency, activation, commit or push; previous native authority is spent.

Next design question: an observed early support handoff that leaves five ranged
actors covered by two retained healers before closing the designated melee cohort.
Reuse opening support certificates and assembly/staging helpers, preserving defense,
independent arrivals, strength and existing time/work limits. Do not rerun this
reservation or revive a late radius exception.

Results and limitations (local record),
continuation checkpoint (local record),
[architecture assessment](architecture/flag-raid-2026-10-28.md#early-closed-cohort-reservation--rejected-local-screen-2026-11-13).

## Previous checkpoint — healthy hold reproduced; no candidate justified

**Baseline reproduction passed; competitive improvement remains INCONCLUSIVE.**
One frozen local probe of selected native199 geometry, exact tested439d61e5… source
and validated7b396849… terrain completed200 observations: healthy14vs14, stationary
army, income12–13, no rendezvous/assault/closed cohort/contact. Diagnostic contacts
by125 were0, first contact **not reached**; all200 total observations were retained.
Existing planner and movement/tactics executors ran with fresh private state.
Fixed enemies/HP/flags are not native private history or combat resolution; scouts
were allowed to move, but also held in this local scene. Native scout movement
remains separate evidence. No native CPU or competitive delta was measured.

Independent source reviews identify several necessary barriers: occupied enemy
goals, melee split across distant healers, and ranged dependants on the nearby
healer pair. Scout movement blocks some idle opportunities, but387 reviewed native
observations are fully idle fresh refusals. A wider ordinary regroup could collect
only three melee, still insufficient for unchanged garrison admission. Another
radius/scout-only exception was screened out before implementation.

The sole probe exited0 with safety/work checks passing and0searches/APIcalls.
Independent evaluator and actual-result reviews completed; all1394 frozen SHA/
mode/path pins, including592 repository source/tool/testfiles, stayed unchanged.
Candidate count0; no runtime or existing tooling was modified. The earlier local
wider-rendezvous candidate remains **REJECTED**. This cycle used0matches/auth/GETs.

Stop: declared baseline probe spent; no small coherent late mechanism qualified.
Next task is an earlier closed four-melee/healer allocation hypothesis using the
existing opening/concentration helpers, preserving support and objective defense.
Its local primary must reach source-admitted legal contact within a fixed total
elapsed horizon. No speculative native trial is requested for a nonexistent candidate.

Pre-run card (local record),
results and source diagnosis (local record),
exact command and monitor (local record),
preservation (local record),
continuation checkpoint (local record).

## Previous checkpoint — approved native combat diagnostic inconclusive

**The one-Test allocation is complete; no competitive improvement is established.**
Build439d61e5… lost to zGeneral45 at1938ticks, score22,423–24,014, income12–13.
Match replay-ref-128 used map7b396849…/player1. This was the approved
single-source diagnostic, with no parent arm or matched-condition comparison.
The earlier wider-rendezvous local candidate remains **REJECTED**; this diagnostic
does not change its original metric or rejection. Production remains unchanged.

The frozen ten-reader union covered900 observations:1–800 and1838–1937.
Both independent gameplay reviewers found zero rendezvous/assault records there,
so no qualifying25–28-gap exercise, firstT, goal or200-tick episode can be scored.
The primary is **INCONCLUSIVE for missing exercise**, not a fully observed failed
episode. All28 units were fullHP; all2308 selected action attempts were moves.
The army remained stationary while income trailed12–13 in selected ticks>=199.
Unselected801–1837 remains unknown; no adaptive extra review was performed.

One permitted private operator adaptation passed its sole frozen77/77 guard probe
in27.528s, with no failures/cancellations/skips/todos. It reused the unchanged
controller, transport, parser and supervisor. The preceding13-case private wiring
qualification remains separate local correctness evidence. No new gameplay policy
was added in this execution. Selected nativeCPU passed: first54.078917ms<1000ms,
899 ordinary samples max61.773010ms<80ms. Full-match CPU and competitive delta
remain unknown; passing guards does not establish strategic benefit.

The fresh90-minute grant consumed1Test/1auth/21GETs,0retries/replacements/failedstarts.
Capture retained45,413,431raw bytes in22.333s with acknowledged ticket release and
confirmed SDK child exit. Independent testing review verified transport, all50
derived artifact hashes, exact selected coverage, CPU and normal canonical closure.
Session reviewed-invalid/current:null/sourceRestored:true; client owner released.
Original client source and Test-list view restored; private workspace inactive54ac.
All1311 frozen SHA/mode/path pins,592 repository source/tool/testfiles,53 original
client files and68 inactive workspace files were verified. No activation/publication.

Next task: reproduce the admission cause of the already selected healthy stationary
hold before another policy. The native allowance is spent; no replacement, retuning
or further tooling cycle follows from missing exercise.

Execution results and comparison limits (local record),
exact commands (local record),
preservation (local record),
continuation checkpoint (local record).

## Previous checkpoint — native combat diagnostic prepared

**Private artifact correctness passed; gameplay benefit remains inconclusive.**
Independent combat/movement review found that four simultaneous attackers are not
required for a kill, while the old frozen-HP scene could never open occupied cells.
The prior wider-rendezvous candidate remains rejected under its original metric.
No new contact/alignment mechanism or damage simulator was introduced.

Prepared private default-off loop/config wiring (build54ac43e0…) and sealed enabled
Test source439d61e5…. The rejected policy module itself is unchanged. One frozen
generated correctness probe passed 13/13, with zero failures/cancellations/skips/todos;
all 812 source/mode/path pins remained unchanged. It exercises private runTick with
native feature booleans and separately verifies enabled-source/build parity.
Short generated controls do not convert the old seven unrun 200-observation cases
or the old strategic primary into passes. No native CPU or competitive gain is known.

A reviewed final one-Test plan (local record)
(SHA5e3379822d808d512d151a364f349e461f28c38ff2a3d89f422c33c651dcfc3f)
requests fresh 90-minute authority for one rating-neutral zGeneral45 diagnostic,
one auth session, at most21 evidenceGETs, zero retries/replacements. Any valid map
and side are recorded; this is not a paired comparison or win-rate trial. Fixed
1–800 plus last100 preterminal coverage tests observed combat and a4-point goal
held25 consecutive covered ticks with income lead; missing exercise/context is
inconclusive, while complete observed failure is not achieved.

The paired operator is hardcoded to the spent two-arm allowance. Its one-arm
binding/materializer/authority/window adaptation and one frozen guard probe are
specified for approval, **not implemented or qualified**. No controller/parser/
transport/auditor/supervisor change is proposed. The private profile is ready for
this authorization request, not execution. Future operator-run workspace and
receipts must remain separate from the sealed source and current qualification.

This cycle started zero matches/auth/HTTP/UI/SDK operations. Repository runtime,
tools/tests, unpublished work and prior evidence are preserved; no activation or
publication occurred. The previous live allowance is exhausted.

Preparation results (local record),
exact local command (local record),
correctness receipt (local record),
continuation checkpoint (local record).

## Previous checkpoint — wider rendezvous candidate rejected

**Rejected on its frozen local objective; competitive benefit remains unknown.**
The parent reproduced 200 active, stationary holds while trailing 12–13 income.
One isolated default-off candidate widened quiet rendezvous admission from 24 to
28 tiles, leaving support, strength, ownership, field budgets and clocks unchanged.
Parent build83870ff1… and candidate4cdb1684… were evaluated under the same frozen
native-derived geometry, terrain, fixed HP/enemies/flags and fresh private state.

The candidate formed closed five-member support at observation 25 and admitted
the original assault at 44. It ran 48 active observations, reached two legal
attackers at the fixed garrison, then expired at its original deadline 92 and
withdrawal expiry 97. Required four-melee contact was never reached: parent
0 versus candidate 0 qualifying contact observations by 125, with all 200 total
observations retained. Assembly or two attackers cannot replace the declared
objective. Seven candidate adverse/off cases were **not reached** after rejection;
no retuning, extra variant, broader suite or native trial followed.

Independent combat diagnosis, source/evaluator review and result reviews were
completed. The parent finished all eight frozen cases; candidate exit1 records
the expected primary-objective miss, not a crash or timeout. Completed primary
ownership, vacancy, independent-support and work checks passed. Local work stayed
within existing caps; native CPU, resolved combat and competitive benefit remain
unknown. Fixed enemy HP/occupancy cannot show whether two attackers would kill a
defender and open the contact cells.

The candidate source and negative result remain isolated in the evidence packet.
No policy was integrated or activated. All 592 repository source/tool/test files,
740 frozen pins/modes/paths and 74 prior native certificate artifacts were verified
unchanged. This cycle used zero matches/authentication/HTTP calls and changed no
evaluation tooling. Both local probes stayed below their five-minute caps.

Next task: investigate the recorded contact-cell blockage and existing healer
alignment rules before proposing another policy. Account for actual combat
resolution; do not loosen this completed evaluator or extend its deadline to keep
the rejected variant.

Pre-result card (local record),
results and commands (local record),
frozen comparison (local record),
preservation (local record).

## Previous checkpoint — native comparison inconclusive

**The two-Test batch is complete. Healer recovery remains default-off; no competitive
improvement is established.** Parent build 878ad856… lost at 1869 ticks, 20,884–24,207;
candidate 418f6335… lost at 1872 ticks, 20,993–24,225. Both terminal incomes were 12–13.
These outcomes are unpaired: the validated parent full map was fec922eb…/player1,
while the candidate received 2400c64b…/player1. The frozen map gate refused further
retrieval after the first candidate log. No replacement, evaluator change or
candidate selected-reader run followed. Zero eligible pairs cannot establish win rate.

The approved 12:17:29–14:17:29UTC allocation used both allowed starts, 2 auth sessions
and 22 response-bearing evidence GETs (23 recorded intents, including refused log200),
with 0 retries/replacements/failed starts. Parent capture retained 44,383,500B in 17.628s;
candidate retained 3,005,163B in 10.913s. Both confirmed ticket release and SDK child exit.
All nativeAcceptance/fullHistoryQualified/valid fields remain false under the approved
diagnostic-only exception.

One frozen 67-case preparation guard probe passed 67/67 with 0 fail/skip/cancel; full
output and exact commands are retained. This validates isolated condition binding
and the demonstrated same-owner reservation correction. The existing 859 policy
regression receipt remains local correctness evidence; unit passes prove no native gain.
No additional gameplay policy was implemented during this native batch.

Parent analysis passed 768 selected observations across 8 frozen/clipped windows:
767 ordinary ArenaCPU samples max 53.384679ms; first tick 49.670802ms. Selected map,
build and context checks passed; 1100 unselected runtime labels remain unknown.
No recovery/assault records or healing/weapon attempts appeared in those windows;
all 28 creeps were full HP. Candidate CPU, recovery exercise and competitive benefit
remain unknown because its comparison gate failed.

Independent testing and movement reviews confirmed the mandatory stop, source
restoration and normal canonical closure. Both sessions are reviewed-invalid with
current:null/sourceRestored:true; client owner released. Original client source/view,
both 68-file inactive workspaces, 609 frozen pins/modes/paths, 137 protected files,
592 repository source/tool/test files and 74 parent certificate artifacts were verified.
No production activation, dependency, Git publication or protected-data deletion occurred.

Next gameplay task: investigate healthy units holding objectives while income trails
12–13, using existing qualified parent windows and admission/route decisions. Define
one reproducible local failure before a new policy; do not start another tooling
cycle or infer healer gains from the unpaired scores. This allocation is finished.

Experiment card (local record),
results and next task (local record),
exact commands and outcomes (local record),
preservation receipt (local record).

## Previous checkpoint — native condition feasibility established

**Candidate competitive benefit remains INCONCLUSIVE; policy remains default-off.**
Three independent source reviews and root inspection verified the actual installed
Arena1.0.14 normalTest path: /test/start sends onlyarena, uploadedcode and opponent
codeId. No supported map/seed/physical-side selector was found. RESTART retires a
completedseries; freshPLAY reloads selectedsources and creates a newTest. Server
condition assignment/randomness remains unknown; no matching guarantee is claimed.

A concrete prospective trial plan (local record)
uses2freshTests atmost, parent878ad856… then candidate418f6335…. Either valid parent
side is admitted prospectively; the parent's validated FULLmapchecksum/ownSlot
defines the required candidate tuple. Candidate mismatch means unpaired/inconclusive,
with no replacement; parentVictory stops as futile. Exactopponent/build/CPU/context/
source/lease/restoration/byte/time guards and diagnostic-only invalid closure remain.
The completedplayer1pilot is not reclassified or reused as its baseline.

Design reviewed; **NOT EXECUTION READY**. The existing isolated binding hardcodes
player2/mapeb9…, so one narrow prospective condition rebind and one newlyfrozen
guardprobe must pass independently beforePLAY. Prior54guard outcome cannotqualify
changedcode; applicablecases maybereused, with focusedtuplecases. No broader
tooling cycle, new policy, parser, semantic-auditor relaxation or activation.

This bounded source-only preparation ran0tests/probes/UI/SDK/auth/GET/matches,
changed no runtime/tool/test code and preserved the closedpilot/owner/source state.
Next requires **new exact native authority** for2freshordinaryTests/120min,
2auth/42evidenceGET,49MiBraw/match,512MiB/job/1GiBpair,0retries/replacements,
conditional on the fixed preflight. The prior mandatorySTOP's unusedstart cannot
be spent under changedconditions. Findings, source hashes, reviews and checkpoint (local record).

## Previous checkpoint — native pilot stopped on side mismatch

**Candidate competitive benefit INCONCLUSIVE; experimental policy remains default-off.**
One approved parent normal Test against exact zGeneral45, match replay-ref-129,
ended Defeat1936: native UI score22,498–24,140 and income12–13. Authenticated metadata
placed our account onplayer1, violating the frozenplayer2 requirement. The wrapper
refused the first log before forwarding. Candidate and selected readers were **not
reached**; map/emitted-build qualification/nativeCPU/healing/casualties remain unknown.
No replacement or evaluator change followed the mandatorySTOP.

One frozen54-case operational guard probe plus reader syntax check passed54/54,
0fail/cancel/skip; all601source/mode/path pins remained unchanged. Earlier per-case
stdout was discarded by the monitor below its full-log threshold; retained summary
and exit0 were independently reviewed, with no rerun. This proves local guard
correctness, not gameplay benefit. Existing859policy regressions are reused receipts.

Actual native usage:1PLAY/1auth/1forwarded metadataGET/10,904raw bytes,10.177scapture;
transport has2intents because log100 was reserved but never sent. A conservative21GET
reservation remains recorded. Fresh grant11:19:01→13:19:01UTC was not extended;
mandatorySTOP leaves1unused start but0usable remaining starts. Normal canonical
reviewed-invalid close succeeded, currentnull/sourceRestoredtrue/clientownerreleased.
Original client source/view,137protected files and both68-file inactive workspaces
were restored/verified. No runtime change, production activation, dependency or
publication occurred in this pilot. Source/fullhistory/native acceptance remainfalse.

Card, exact commands/outcomes, source identities, refusal, independent reviews and
closing checkpoint (local record).

Next: resolve whether the native Test interface can control map/side, then freeze a
feasible comparison under new exact authority. Do not change this completed
comparison's conditions or start another tooling cycle to evade the refusal.

## Local policy checkpoint — disabled healer-recovery experiment

**Experimental local keeper; competitive benefit INCONCLUSIVE.** Analysis of818
fixed native observations identified first persistent idle episode237–277 and an
injured healer with no activeHEAL. Scout starvation was not the sustained cause;
a sparse army-bootstrap idea failed its source feasibility screen and was not
implemented. One separate policy now lets an otherwise idle, healthy healer with
no dependants approach that patient through the existing complete bounded route.
`raidQuietHealerRecoveryExperiment` remains **false**, behind all four raid gates.

Frozen200-observation controlled case: parent0legalheal opportunities; candidate
first23 and178/200. Offmode matches parent; failed arrivals0; three reflections
23/178. HP/foes/others stayfixed: no resolved healing, contact, income or win gain.
Independent source/evaluator/result reviews passed.35new generated cases plus
824affected existing checks give859/859; documentedcheck/build and diffcheck pass.
Peakroutework122cells/873threatchecks/32nodes/248edges/246selectionchecks stays
bounded. At this local checkpoint the candidate had not played. The completed native
batch above leaves its ArenaCPU and competitive benefit unknown after map refusal.

Tested exact source integrated with generated build83870ff1…; previous unpublished
runtime/features and protected evidence preserved. Card, exact commands, traces,
all attempts, hashes and reviews (local record).

The two-Test prospective plan (local record) seals parent
878ad856… and candidate418f6335… against zGeneral45/mapeb9e…/player2. It is explicitly
NOT EXECUTION READY: existing canonical source/fullcollector/newbranch bindings
must pass beforePLAY, or an explicitly authorized diagnostic-only exception must
retain invalid closure without bypassing operational guards. Proposedscope:
onefixedprep+atmost2normalTests/120min/0retries,2auth/42GET,512MiBjob/1GiBpair.
That earlier checkpoint had0 native allowance and no upload/activation/publication.
The fresh conditional pilot above supersedes only its allowance; qualification/native benefit must not be inferred
from unit tests or mock healing calls.

## Previous checkpoint — runner fixed; existing defeat captured

**Accepted local correctness and capture-only evidence acquisition. Gameplay
benefit INCONCLUSIVE; production behavior unchanged.** The minimal runner fix
preserves exclusive0600 outputs and honest no-subprocess failure classification.
The unchanged35-case wrapper matrix passed35/35,0fail/skip in10.321s with confirmed
process exit. Independent runner/source/evaluator and actual-result reviews passed.

One approved native capture of existing Defeat1919 match replay-ref-112
completed in13.998s: oneauth,21exactGETs,0retries/newgames;45,148,611raw bytes under
49MiB. Innerjob45,286,848B under96MiB; all responseSHA/size/cap/identity/build receipts
verified and ticket release/child exit confirmed. Terminal receive cap6,640,395B
was enforced, body408,782B. Prior failed attempt and closed native controls preserved.
Capture remains valid:false/nativeAcceptance:false/fullHistoryQualified:false.
No full replay coverage, native ArenaCPU or stronger competitive performance is
claimed. The prior full collector remains unqualified. No policy activation,
dependency, registry change, Git publication or payload analysis occurred.

Renewed window09:58:23→10:28:23UTC on2026-11-11 did not reopen the old attempt.
Current capture allowance is consumed/closed. Exact frozen commands, source
identities, outcomes, reviews and closing preservation (local record).

Next: a bounded analysis card on this exact retained loss to find the first
persistent gameplay failure, then at most one default-off policy candidate.
Reuse existing readers; change tooling only for a demonstrated blocker. New
native trials require a concrete qualified comparison and exact authorization.

## Previous checkpoint — capture preparation stopped; no native access

**Preparation FAILED; capture/wrapper correctness INCONCLUSIVE.** Approved
capture-only window09:37:41→10:07:41UTC on2026-11-11 stopped before Node tests:
root-authored run.py used unsupported pathlib.Path.open(opener=...), then repeated
the error while publishing its receipt. The35frozen guards were NOT REACHED;
no test pass/fail count, native factory/auth/GET/game or gameplay gain exists.
Independent source diagnosis confirms failure occurs before solePopen. No retry,
repair, SDK call, source activation or budget reset followed the mandatory STOP.

The unchanged wrapper/test matrix was independently reviewed and frozen with225
file/mode/path pins (45literal import-closure files). Setup899.056s; grant-to-recorded
STOP961.662s. Functionalcommand elapsed unknown; capture bytes not reached. Earlier
metadata-only import-scanner failure/correction is preserved separately. Source
review success did not prove runner correctness. Prior full collector remains
unqualified; experimental strategies remain default-off. Repository change this
cycle onlythisstatus; old protected sources/closed controls preserved.
Exact commands, failure, hashes, reviews and final preservation (local record).

Next is ONLY the demonstrated runner API/error-path correction, then the SAME35
guards and exact existing-defeat capture under fresh finite authority. This stopped
attempt does not authorize a repair/retry; no new storage or gameplay cycle started.

## Previous checkpoint — accounting progress; qualification inconclusive

**INCONCLUSIVE; isolated/default-off, no competitive gain demonstrated.**
The single OTHER4→8MiB+64KiB accounting correction lets the exact previously
failing parent rendezvous collector complete within the unchanged512MiB job.
Four of seven required full positive traces pass. Child rendezvous G4then fails
review-gap2 at the frozen10MiB serialized-artifact limit; exact failed size is
unknown. Its21generated GETs/all raw inputs are retained; no child global audit
or final collector result exists. G5–G12not reached; STOP/noRetry honored.

G1/G2/G3/G4:186.223/91.153/101.085/29.431s, each<300s; setup571.163s,
amendment-to-stop1159.728s. Evaluation ended2026-11-10T23:38:26.727540UTC,
before unchanged00:08:06deadline. Later reporting does not renew that authority.
27component tests reused by exact closure/environment proof; zero new component
tests. Independent source/evaluator/positive-result/failure reviews retain the
limits. Generated1msCPU/supplied movement do not measure native CPU or combat.
No native auth/HTTP/game, strategy activation, dependency or publication occurred.
Commands, frozen identities, failures, reviews and closing preservation (local record).

Next is a concrete **capture-only** proposal for existing native defeat
replay-ref-112, not another storage cycle or new match. Fresh permission
would cover30min preparation+offline guards+independent review and ONE conditional
capture: one login,21specified evidenceGETs,49MiBraw/96MiBjob,300scapture including
shutdown, zero retries. Exact identity and metadata refusal gates are specified;
wrapper/tests/SDKremain unrun pending that grant. Full collector stays unqualified;
eight-Test draft stays NOT READY. Exact requested scope (local record).

## Previous checkpoint — bounded receive works locally; accounting blocks qualification

**Full qualification INCONCLUSIVE; experimental/default-off.** One bounded GET
candidate passed27component checks (including actualreceiver+productionusedchild
dispatcher with fakeinputs), oldget/attempt-ID compatibility and unsupported
capability refusal. G1passed originalH1918+parent1999healer; G2passed child1999healer.
Three of seven required full positives pass; this proves no competitive gain.

Exact-input G3rendezvous nowcapturesall21fakeGETs,45,986,638Bunder49MiB; final
body2,218,717Bfitsenforced7,612,303Bceiling. All20chunkidentities matchpriorinput.
All9readers/maps and1999globalframes havezeroissues. Then post-middle resource
check correctlyfails: OTHER4,331,674B>4MiB+64KiB by71,834B. Wholejob299,540,399B
isbelow512MiB; legitimate map/audit artifacts exceed the separatefrozenallowance.
Middleoutput exists but stageintent remainsincomplete; no finalcollectorresult.
No cap wasraised, filesdeleted or outcomeassertionchanged. STOP/noRetry honored;
G4–G12notreached. Original/secondaryerrors retained.

G1/G2/G3elapsed187.818/91.462/90.526s<300s; setup930.7s, total
2350.3s<90min. Unequal-workload Node timings and fixture1msCPU are not native
performance. About1.339GBretained<10GiB; all12ownedleafgroups exited. Independent
reviews confirm1332frozenhash/mode/pathpins,137protectedprofiles,3closednative
controls and GitHEAD/index unchanged. Onlythisstatusfile changed inrepository.
No nativeprovider/auth/HTTP/game, registration, activation, dependency or publication.
Exact card, patch/source identities, commands, results and independent reviews (local record).

Next proposed accounting amendment: ONLY full-mode OTHER4→8MiB+64KiB, total
512MiBjob/raw49MiB/response8MiB unchanged. Existingconditionalcertificate gives
500,744,191Bbound,36,126,721Bheadroom; actualremainingcases stillmustpass. No new
transport/serializer/storageformat/policy. Onecorrectedcomparison requestsup to12
additionalgroups(15total) under the SAMEharddeadline2026-11-11T00:08:06UTC and
SAME10GiBsharedcurrent+newretention, witholdpacket finalized/measured/deducted.
No time/storage reset, codechange or newprobe isauthorizedyet; currentSTOPstands.
Reviewed prospective amendment (local record).

## Previous checkpoint — full parent/child healer pass; rendezvous blocked

**Full qualification INCONCLUSIVE; no competitive improvement demonstrated.**
Fresh one-candidate/no-retry offline run stopped atG3, preserving original source,
evaluator, inputs and thresholds. G1reproduced old1919 refusal, then passed full
parent1918 and parent1999 healer audits; G2passed child1999 healer. Each complete
trace retains450selected ticks, zero context credit and zero findings. This is
generated correctness, not resolved combat or native CPU. Three of seven required
full positives passed; adverse gates remain unrun.

G3parent rendezvous generation/source verification passed, but full transport
refused its final/log2000GET. After43,767,921Bretained, the49MiB cap leaves7,612,303B,
below the fixed8MiB reservation by776,305B. All20retained responses are valid;
no finalGET/readers/maps/global rendezvous audit occurred. Its generated final
chunk metadata2,218,717Bwould fit actual aggregate, but cannot justify bypassing
unknown-response headroom. Publicvalidate/log1900-failed is a stale prior phase;
original collector failure remains alongside secondary absent-plan error.

G1/G2/G3 took186.966/91.074/14.670s, each<300s; setup841.4s, total
1972.4s<90min. These unequal paths are not performance comparisons. Batch
about1.082GB<4GiB; all11owned leaf groups exited. STOP/noRetry honored; G4–G12
not reached. Independent reviews confirm1275file/path/mode pins,137protected
profile modes,3closed native controls and GitHEAD/index unchanged. Only this status
document changed in the repository. No auth/HTTP/game, dependency, registration,
activation or publication.
Exact frozen commands, results, diagnosis and independent reviews (local record).

Next is a separate admission-contract decision: enforced bounded GET in the
existing session helper/IPC, preserving legacy get's attempt-ID argument and
49MiB aggregate/8MiB maximum/512MiB job caps. An actual candidate-helper/child
dispatcher fake-stream proof must precede new full comparisons inside one frozen
G1clock. Requested fresh90min/12groups/onecandidate/no retries/10GiB evidence
ceiling covers original conservative reservations plus setup; zero native.
This proposal is reviewed but unapproved; current stopped grant cannot repair or
retry. No ready native trial exists until full qualification passes.
Concrete prospective scope and budget (local record).

## Previous checkpoint — collector interface correctness accepted locally

**Accepted isolated correctness fix; gameplay INCONCLUSIVE.** One candidate
corrects the two demonstrated E3 setup defects: full-mode templates now explicitly
carry diagnosticMiddle/evaluationMode, and caught collectorError is saved before
harness assertions. Actual adapter/helpers/auditors/executors and bot source are
unchanged; the correction remains in an unregistered copy.

Independent source/evaluator/result reviews approved the frozen comparison. Parent
reproduced exactly5/8 checks with3 declared failures; candidate passed8/8 once.
Both full profiles reach a deliberately rejecting executor, without fetching. The
error fixture retains original scope refusal plus later0!==1 and remains failed.
Old omitted/false prepare manifests and invalid-mode/flag/cap guards pass. Original
E3 lost exception remains unknown; this new reproduction does not recover it.

Commands and833 source/evaluator/input pins are frozen; all hashes,752 repository
file modes and GitHEAD/index remain unchanged. Parent42.304s/candidate55.267s are
observed unequal metadata workloads, not a performance ranking. Both processes
exited, packet about4.2MB<16MiB, total card elapsed829.9s<30min. No replay
payload, full pipeline, auth/GET/game, dependency, registration or activation ran.
Actual sync-old/async-new collector fixture integration was not retested; no full
resource fit, long-history qualification, native CPU or win-rate gain is claimed.
Exact card, patch, commands, receipts and independent reviews (local record).

Next requires a fresh **execution-only** allowance:90min from approval/setup
included, at most12 frozen groups/300s total each including existing5s shutdown
margin, one fixed candidate/no retries or tuning,512MiB/job and4GiB aggregate new
retention. The old90min/threecomparison batch stays stopped; its architecture
approval persists. First reproduce full parent baseline, then child/adverse cases.
No native allowance is included.
Concrete finite execution request (local record).

## Previous checkpoint — full-match collector unqualified; batch stopped

**Qualification INCONCLUSIVE; no competitive improvement demonstrated.** The
approved opt-in extension was implemented only in isolated successor copies.
All three permitted comparisons were consumed by fixture/profile-contract
failures; the new full pipeline was not reached. No fourth comparison is allowed
under this batch despite unused wall time or group slots.

| Comparison/group | Actual outcome |
| --- | --- |
| E1/G1 | Pre-fetch plan-adapter refusal: fixture supplied12 dispatch helpers to exact6 interface |
| E2/G2 | Preserved synchronous legacy executor received Promise from async fixture |
| E3/G3 | Old1919 duration refusal reproduced; new-mode case failed pre-fetch, then evaluator fetch-count assertion masked original error |

The original full-mode exception is unretained/UNKNOWN. Separate static
inspection confirms the full template lacks diagnosticMiddle required by the
adapter before legacy preparation injects it. This predicts a scope refusal;
it is not a recovered runtime exception. The new full-mode case was attempted
but stopped before fetch; no full positive completed. New generation,
retained-reader/global audits and adverse groups4–12 remain not reached.

Three frozen source snapshots and all failures/STOPs are preserved. Independent
final reviews verify1231 current file/hash/mode/path pins, including1136/1184
earlier sets,565 repository files,137 protected modes, original closed controls
and GitHEAD/index unchanged. Every owned process group exited. Retained batch
27354975B<4GiB is a failed setup footprint, not full resource-fit proof. No native
authentication/GET/game, registration, production activation or publication ran.
All original550-mode helpers, source profiles and existing gameplay stay intact.

Next: a separately bounded qualification run must repair the template/adapter
mode contract and persist caught collector errors before harness assertions.
Check the six-helper/synchronous-executor/full-template interfaces in its first
group, then reproduce the full parent baseline before child/native claims.
No new policy/serializer cycle or live trial is justified by these failures.
Exact approval, source snapshots, commands, results and independent reviews (local record).

## Previous checkpoint — parent long-history component accepted locally

**Accepted local parent semantic component; gameplay INCONCLUSIVE.** The pinned
genuine generated1918-frame parent history passes unchanged source proof,
prepare1/frame1918/global-lifecycle1 with zero findings. CPU1000=80000000ns
produces exactly the existing threshold finding; missing700 is refused by the
explicit complete-input gate before any auditor call. All three expected outcomes
pass once, independently reviewed. Preparation4.351s; cases3.499/3.483/0.445s,
each below300s. No repeated short matrix or affected gameplay suite was needed.

All87050 original raw strings/order, birth/map and739 checked movement rows
match.841 frozen file/path/mode pins,565 repository files,137 protected modes,
three closed controls and GitHEAD/index remain unchanged. Charged retention
152627025B<256MiB; no cap was lifted. No runtime, auditor predicate, existing
collector550 guard, serializer, source activation or native operation changed.

This scene has no assault/rendezvous/regroup/relief/contest episodes; it proves
neither late48+5 clocks nor child/concurrent recruitment. PriorD452 qualification
remains a historical component reference, not an identical whole-pipeline/input/
sandbox comparison. The direct long-history proof does not qualify the actual
retained-reader collector, child histories, native CPU or competitive benefit.
Exact card, commands, hashes, results and independent reviews (local record).

Batch stopped. Next consequential decision: an isolated opt-in full-match
collector mode with global context/audit binding, preserved old550 mode and
512MiB/job envelope. This changes coupled collection/resource contracts and
requires approval; no simple guard replacement or unqualified live Test.
Concrete architecture/resource scope, group budget and acceptance gates (local record).

## Previous checkpoint — authorized native tail captured; gameplay inconclusive

**Diagnostic capture accepted; gameplay INCONCLUSIVE.** Fresh direct approval
authorized one authentication session and exactly two log GETs for finished
match replay-ref-112. Both returned200:2679784B total in5.467s,
zero retries, with ticket-release acknowledgment and child exit confirmed.
No new game or gameplay change occurred. Actual tail emissions match parentb9c21bb2.

The existing default reader extracted118 unique observations1801–1918 with no
gaps/conflicts and complete diagnostic closures. All14 own units remain stationary;
1652 movement holds,4956 decisions and zero API attempts. All flags remain fixed
at12:13 income, with `waiting-safe` / `no-supported-advantage` throughout.
Nine functioning weapons yield1062 actor-ticks but zero in-range opportunities:
contact utilization is undefined0/0, not missed fire. Only two functioning healers
remain; the injured third has no active HEAL parts. Native CPU118 samples:
max10.994717ms, p95 5.359319ms; no sample reaches80ms. Full-match CPU stays unknown.

Three independent reviews verify capture authority, movement/objective and
combat/CPU evidence. All178 frozen file/path pins,137 protected modes and91 prior
compact-reader pins remain unchanged. Prior36/36 local qualification is reused.
One mistyped extraction output argument failed before admission; that failure is
retained, followed by one successful invocation of the already-frozen command.
No evaluator, tooling, runtime, safety limit or production gate changed.

The two-GET allowance is consumed; no retry or new game is permitted. This tail
corroborates the documented scoring stalemate but cannot reconstruct birth/private
assault history, terrain, full source qualification or a beneficial alternative.
No candidate comparison or win-rate update follows; the old invalid batch remains
closed. Next continue the existing default-off recovery/assault comparison only
after its outstanding qualification, rather than starting another feature or
storage cycle. A later paired native comparison needs its own concrete approval.
Exact commands, native results, hashes and continuation (local record).

## Previous checkpoint — default-off compact extraction accepted locally

**Accepted local tooling storage reduction; gameplay remains INCONCLUSIVE.**
`limits.compactArtifacts: true` removes only extraction-artifact formatting
whitespace. Omitted/false preserves exact default pretty bytes; all raw strings,
fields, partials, receipts, bindings, limits and conservative reservations remain.
README and the existing reader contract document the request-bound option.

Frozen fresh-opening artifacts shrink13769366→12166661B (**11.64%**, required10%).
Auxiliary middle shrinks22945899→20260295B (**11.70%**). All seven artifact pairs
are parsed/canonically identical with150/250 complete frames. Candidate87/87
unit cases pass; parent fails only12 frozen new-behavior expectations, all70 old
cases pass both. Independent source/evaluator/retention/result reviews accept.
No whole-project suite, corpus regeneration, native GET/game or runtime change occurred.

Only reader/test source and declared docs changed. Production strategy and
existing reader requests stay unchanged; old code-bound jobs correctly refuse
new-source resumes and their original reader is archived. No old evidence was
rewritten. The prior2.5MiB profile STILLfails: compact middlefinal7228695B.
Full1918 semantic/retention/native CPU and competitive benefits remain unknown.

This one-candidate batch is stopped. Next prepare a concrete full-history
retention/verification and native-evidence/trial plan from measured sizes;
do not repeat serialization tuning, regenerate inputs, silently lift256MiB or
reuse stopped native allowances. Exact card, commands, results and continuation (local record).

## Previous checkpoint — 2.5MiB resource profile rejected on actual output

**REJECTED for actual artifact fit. Gameplay remains INCONCLUSIVE/default-off.**
A genuine parentb9c main-loop run produced1918 consecutive original observations
and20 decoded bodies (41351018B). Generator/source/input/scene checks pass;
this is generated continuity with invented physics/CPU, not native gameplay.

The original16MiB middle reader reproduced250 complete frames. On identical
inputs the2.5MiB candidate stopped correctly with `extraction-limit`, retaining
its first partial/raw evidence. The control's second partial is4921077B and
final8182675B, above the candidate2621440B cap. Seven later windows are not reached;
full source-audit/lifecycle/deep adverse checks remain not implemented/not reached.
Independent binding/hash/retention/result reviews confirm the rejection.

Prior planned-capacity arithmetic is preserved, but its artifact-size premise
fails on actual output. No cap was raised, record trimmed, assertion changed or
probe repeated. No runtime/controller changes, HTTP or games occurred; source
pins and the closed native session remain preserved. Commands/results and failed
source/output snapshots are retained in the current packet.

The batch is stopped. Next revisit the retention/storage hypothesis from these
measured sizes before bridge changes or native trials. Do not retry the unchanged
2.5MiB profile or silently lift256MiB; produce a feasible plan or a concrete
consequential resource/architecture proposal for approval. Reuse the pinned corpus.
Pre-edit card, exact commands, results and continuation (local record).

## Previous checkpoint — conditional full-length resource plan passes locally

**Gameplay: INCONCLUSIVE; candidate remains default-off.** No game, payload read,
runtime/controller change or production activation occurred in this cycle.

One isolated resource plan passed a frozen comparison: at1919 ticks, planned
context450/1918→1918/1918 while selected gameplay credit stays450. All1849 duration
shapes152..2000 fit the declared256MiB disk envelope with2.5MiB artifact caps;
20 adverse/oracle controls pass. Maximum252755967B atD1952. Parent/candidate each
ran once, exit0, in162.732s/297.501s under fixed300s caps. Independent reviews pass.
**Accepted conditional local resource planning only; actual full-history
extraction/auditing, native CPU and competitive benefit remain unknown.**

The smaller artifact caps fail closed and may reject real JSON. The49MiB raw
aggregate and4MiB allowance for all other job artifacts remain conditions,
not proof that native transport or actual extraction fits. Existing collector's
550 guard and7GET authority remain unchanged. No timing speedup is claimed.
411 repository source pins and closed-session ownership/counters are preserved.

This one-candidate/two-probe batch is stopped. Next: one genuine1919 parent
trajectory/source-audit qualification with deep CPU/support/boundary/overflow
controls, using existing infrastructure. No new policy or native trial until
that gap is resolved and a concrete qualified trial packet is ready.
Pre-edit card, frozen commands, full results and continuation (local record).

## Previous checkpoint — negative-only native closure completed

**Gameplay candidate: INCONCLUSIVE, experimental/default-off.** The single native
baseline Test remains a defeat at1919 against zGeneral v45. One metadata GET now
confirms exact match/account/arena/opponent code and result; emitted runtime build,
Arena CPU, captures and casualties remain unknown. No candidate match ran.

The existing guarded controller recorded **valid:false/nativeAcceptance:false**,
then closed the restored session and released ownership. Final proof passes137
source byte/mode checks; attempts1, failedStarts0, retries0, current:null,
sourceRestored:true. No new game, production activation or replay-log GET occurred.
The original four-Test batch stays stopped; three unspent starts are not renewed.

The first closure entrypoint failed before authentication/HTTP because of a clock
unit mismatch, despite76 passing component cases. That failed source/result is
preserved. A separately frozen one-line correction improved actual-loader valid
clock admission0/3→3/3 while retaining both expiry refusals; candidate5/5 passes.
Independent source/evaluator/result reviews and actual read-only preflight passed.
The sole metadata GET and guarded collect/close completed within the original
12:59:59.955813UTC deadline. **Accepted local closure correctness; no measured
competitive improvement.**

Source-only full-length analysis shows1468 missing context ticks and incompatible
GET/storage/time reservations; merely raising550 cannot qualify1919 ticks.
No further probe or match was run. This batch stops here. Next: one frozen resource
feasibility screen using existing planners, then full-history qualification before
any new native trial proposal. Do not add another policy while this gap remains.

Current experiment, exact commands/results and continuation (local record).
Full-length feasibility and resource blockers (local record).

## Previous checkpoint — native baseline defeat; duration gate stopped comparison

One approved ordinary Test ran against **zGeneral v45**. The client reported
**Defeat at1919**, score **21922–23998**, displayed final income **12–13**;
match `replay-ref-112`. These are UI observations. Exact opponent code,
emitted runtime build, Arena CPU, casualties and capture counts remain unknown.

1919 exceeds the frozen152–550 metadata-duration domain. The batch stopped before
full collection: no prefix promotion, deadline extension, replacement or candidate
game. **Competitive comparison: INCONCLUSIVE; candidate remains default-off.**
One attempt is consumed; the other three were not started and cannot continue in
this stopped batch. Scripted evidence retrieval was not invoked; native-client
network traffic was not instrumented.

The corrected controller successfully preserved source permissions during actual
staging and restoration. Original client source and both inactive workspaces are
restored:137 distinct source byte/mode checks pass, and the full305-file profile
inventory/build checks pass. No manual chmod was needed. Independent result and
rollback reviews confirm the stop.

Canonical state deliberately remains **parentZ / terminal / sourceRestored:true**
with its automation owner held. The existing negative-only resolver requires a
completed opening-audit rejection and cannot close this uncollected duration case.
No review, failed-start event or owner release was fabricated. The old preparation
stop and original14:04:16.083UTC deadline/counters remain intact.

Next: qualify an exact negative-only disposition for this restored session and
full-length match coverage in the existing evaluator before further native trials.
Do not add another gameplay feature while this evaluation gap is unresolved.
Current experiment card and frozen validation (local record).
Native stop, counters and quarantine (local record).
Commands, results and independent reviews (local record).
Exact continuation checkpoint (local record).

## Previous checkpoint — corrected-controller native successor

Continuing under the original approved four-Test allowance and unchanged
**14:04:16.083 UTC** deadline. No approved starts have been consumed. The old
mode-gate stop remains preserved; its restored zero-attempt session is a ninth
predecessor of the successor, not reopened.

Four successor plans and constant-only dispatcher bindings pass pure validation.
Qualification is explicitly compositional: unchanged collector/source-auditor
evidence plus the exact corrected-controller55-case proof, with new binding
checks. It does not claim the old19-case matrix ran on the changed pipeline.
Fresh actual guard and source byte/mode checks pass; independent final review
precedes canonical initialization and the first native Test. Runtime policy stays
default-off outside the temporary sealed Test workspace.
Current card, frozen sources, commands and receipts (local record).

## Previous checkpoint — native pre-launch stop; controller correctness fixed

The user approved the exact four-Test proposal. All four plans were sealed to
one deadline, **14:04:16.083 UTC**, and independently reviewed. Canonical parentZ
initialization/preparation succeeded, but preparation changed two workspace
file modes from sealed0644 to0600. All42 source hashes matched. The mode gate
stopped the batch **before reserve or PLAY: zero attempts, zero matches**.

The existing atomic publisher creates private0600 files; profile switching used
it without preserving source permissions. Original client selection and all
source bytes/modes are restored, canonical ownership released. The shared batch
remains STOPPED_MODE_GATE even though canonical close reports the job ready.
Competitive outcome and native CPU are unknown; the candidate stays default-off.

One small controller correction now preserves each workspace source file's own
permission bits around atomic replacement; private metadata publication stays0600.
Frozen prepare/restored/close regressions improve **0/3→3/3**. Parent52/55 tests
pass, failing only the three new permission assertions; candidate **55/55** pass.
Independent source/result/privacy reviews accept local tooling correctness.
No gameplay policy or runtime file changed. Arena CPU and competitive benefit
remain unknown. Monitor output tails retain all failure details and aggregate
counts; full stdout was not exposed and is not claimed.

The existing sealed native plans/dispatcher deliberately retain the old controller
hash. They cannot be reused with the corrected controller. The stopped comparison
was not reopened, and its deadline/budgets were not reset. Next is narrow exact
qualification/binding review of this correction before another native comparison;
do not repeat unchanged gameplay experiments or relax the permission gate.
Pre-edit card, parent snapshots and fixed local budget (local record).
Native stop and recovery record (local record).
Exact correction comparison and review results (local record).
Continuation checkpoint (local record).

## Previous checkpoint — native comparison prepared; approval pending

**Policy: INCONCLUSIVE competitively; experimental/default-off.** The existing
b9c21bb2 parent/dbdfa3fc candidate remain unchanged. Previous local alternating
arrival closure70→37 is supplied-movement evidence, not resolved combat or wins.
No additional policy or evaluator cycle was started.

The isolated existing dispatcher/catalog now binds four exact future Test jobs.
Both declared validation commands pass: **4/4 plans**, byte-identical normalized
dispatcher functions, exact invalid-session/job refusals and zero operational calls.
Independent source, result and rollback reviews pass. The actual installed guard
passed read-only inspection of twelve registries; client ownership is null.
Fresh UI offered zGeneral v45 and Golden Eagle v247; original overview/source
restored. Runtime, source/profile modes, inactive workspaces, Git HEAD/index and
old budgets are preserved. No native session, final seal or PLAY occurred.

Next is the concrete **four normal Tests/180minutes, zero retries/replacements**
approval: parent then candidate versus each opponent, temporary sealed source
selection/Test upload, bounded new-match collection and restoration. Exact code
IDs require post-start verification; mismatch consumes the attempt and stops.
Declared metadata duration outside152–550 ticks remains INVALID_AND_STOP.
All four valid/exercised samples are required for a favorable exploratory result;
partial/tie/nonexercise is inconclusive. Native CPU and competitive benefit remain
unknown. Do not start another tooling cycle instead of this approval decision.

Trial scope, exact builds/opponents and approval conditions (local record).
Commands, outcomes, immutable pins, reviews and continuation (local record).

## Previous checkpoint — local exact-build qualification complete

The user authorized the three outstanding controls. All passed the unchanged
Q3 predicates. Combined matrix: **6/6 full positives,3/3 semantic refusals,
CPU431 and missing401 refusals,6 source controls and2 default ownership guards**.
Both exact builds b9c21bb2/dbdfa3fc are qualified for this generated D452 matrix.
The candidate stays default-off; native wins and Arena CPU remain unknown.

The remote refusal includes its required label plus3retained legacy safety
findings; the continuation card's “ONLY” forecast was wrong. Originalapproved
assertions were unchanged, and no diagnostic was filtered. The last job used
a prospectively recorded stricter120s timeout within the same600s authorization.
All probes finished before deadline; final review/reporting continued afterward.
1773immutable+4environmentpins match;358preservation checks pass. No native,
source activation, dependency, cleanup or publication occurred.

Qualification receipt, exact commands, reviews and continuation checkpoint (local record).
Next: exact existing native dispatcher/catalog/profile/job bindings and fresh
preflight, then the concrete four-Test approval request. Native launch remains
**not ready / not authorized**; no new strategy or evaluator cycle is needed.

## Previous checkpoint — Q3 incomplete; six positives and two refusals verified

Q2 corrected the generated opening with an actual reserve capture mission. All
six full positives passed. Its first negative exposed a test-harness defect: the
collector correctly rejected the forged step, while the harness read the passing
context certificate. Q2 stays failed. Q3 independently corrected only that
artifact selection and reran both exact builds under the same frozen inputs.

**Q3: 6/6 full positives, 2/3 semantic refusals, 6/6 source controls and 2/2 default
ownership guards passed.** Remote forgery, CPU431 and missing401 remain **not
reached**. Full qualification and competitive improvement are **inconclusive**.
The bot remains default-off; no native game, source activation or publication.

Stopped at09:59:30UTC: retained1,354,473,759B plus required256MiB reservation
exceeded the frozen1.5GiB cap by12,296,479B, with4.586seconds before deadline.
No limit was raised or failed evidence removed. AllQ1858/Q2856/Q3977frozen pins
are unchanged;358preservation checks pass. Three qualification experiments total;
no further variant under this run. NativeCPU/win-rate benefit remain unknown.

Exact commands, attempts, source identities, reviews, timings and next action (local record).
Concrete local continuation request: only three unrun controls,10min/2.25GiB (local record).
Native four-Test proposal remains NOTREADY/NOTREQUESTED until all technical gates
and exact existing dispatcher/job/catalog/source bindings pass. No new strategy
or tooling cycle is justified by these partial results.

## Current continuation — local budget expired; Q2 not started

Q1 remains failed and unchanged. Read-only independent source review identified
a testable Q2 input correction: a real policy-issued reserve capture mission for
the existing neutral west flag, with owner change only after observed occupation.
Feasibility and both late witnesses remain unverified; no source/gate was changed.

The original batch deadline was00:51:50 UTC. Authoritative check at01:20:09 UTC
found it expired. Q2 setup was refused before a card, code edit or probe; an empty
setup directory is retained. One qualification experiment has run. No new clock
or native allowance was assumed. Another comparison needs an explicit bounded
local-resource renewal; technical native qualification remains incomplete.

Concrete pending Q2 scope and exact resource request (local record).
Budget/refusal receipt (local record).

## Current checkpoint — Q1 stopped; competitive candidate inconclusive

The existing disabled cbe253cb candidate is unchanged. Original c223 source proof
passes; both new exact IDs reproduce unknown-build. Isolated copied auditors and
six genuine1–451 main-loop corpora were independently reviewed. All 6 generation
cases pass (2,706 observations); healer/old-wrapper traces match across profiles,
and only the candidate recruits the remote during rendezvous. These are local
diagnostic inputs, with fabricated CPU and supplied movement, not match evidence.

**First full parent positive FAILED audit-opening:**1 army command actor and0
arrivals by tick10, below the unchanged minimum of 6 each. The invented all-owned,
all-stay opening is incompatible with that contract; pre-probe review missed it.
Batch stopped immediately.0 accepted positives,1 failed,5 not reached; all 3 semantic
faults and CPU/context/source/guard controls are not reached. No gate, case,
deadline or evaluator was altered after results; no retry/new cycle was started.

**Decision: INCONCLUSIVE**, candidate stays experimental/default-off. Native
combat, win-rate and Arena CPU benefit remain unknown. All 858 frozen input pins
are unchanged;358 preservation checks pass, including installed runtime, sealed
profiles/modes/workspaces, old evaluator and Git HEAD/index. No native operation,
source selection, dependency or Git publication occurred.

Checkpoint: exact commands, failed sources/logs, reviews, timings and next gate (local record).
Concrete four-Test proposal; NOT READY/NOT REQUESTED (local record).
The blocking input must provide a continuous valid opening meeting retained
6 command/6 arrival gates before its late witness. New source/full-collector and
existing-dispatch exact job/catalog/profile bindings remain unqualified; live
approval alone cannot fix them. Preserve Q1 and freeze both arms afresh if a
future comparison corrects the input. No additional gameplay policy is justified.

## Previous gameplay checkpoint — three experiments complete; disabled cbe253cb retained

Two actual bot changes are integrated behind unchanged false raid gates: buffered
healer escapes prefer equally separated support-preserving steps after final ally
plans; idle rendezvous concurrently recruits one unsupported melee using the SAME
bounded route/work budget. All unrelated runtime and tooling remain unchanged.

| Experiment | Decision | Evidence |
| --- | --- | --- |
|1 c549|Accepted local correctness|Unsupported allies2→0, actual escape7→8 retained;57gates/9cases;838checks;15newtests detect7parent failures|
|2 919f|Experimental/superseded, not installed|Six screens pass;8pass/1mistaken guard exercise setup; source proves guard unreachable, no gameplay regression claimed|
|3 cbe|Accepted disabled experimental keeper|Guard removed;all6tracesexact919f;corrected6adversechecks;844affectedchecks and packagecheck pass|

Fixed125-observation comparison c549→cbe: all-arrival closure37→20, five-cell
progress43→26, four-melee contact opportunity64→47 (25active ticks remaining both).
Alternating closure70→37/progress49; contact remains not reached. All six parent/
final safety screens pass. These supplied-movement results establish no resolved
combat, capture, score/win-rate or Arena CPU benefit. CPU/peakRSS remain unknown.

Reproducible checkpoint: cards, exact commands, failures, sources and reviews (local record).
All3 experiment slots used; no more strategy tuning this session. Native client
inspection was read-only and original overview/source restored; no match, source
selection, ranked action, dependency, Git publication or evidence cleanup occurred.
Sealed future Test profiles and INACTIVE workspaces are materialized; existing
match sessions are exhausted and no fresh allowance exists.

**Next executable task / blocker:** qualify the exact new parent/candidate source
profiles through the EXISTING latestc223 source audit/full collector, covering BOTH
new mechanisms with genuine from-birth generated positives and forged negatives.
Keep all source/CPU/context/guard/domain gates; no build-ID substitutions, spliced
history or automatic invalid→valid conversion. Exact paths/pins/recipe are in the
checkpoint. Current new builds are NOT yet source-qualified, so no live approval
is requested prematurely. After technical qualification, prepare the finite paired
native trial in NATIVE-TRIAL-PLAN.md and request its explicit allowance. Do not start
another gameplay feature cycle before that operational competitive evaluation.

## Previous experiment — concurrent rendezvous recruitment rejected

Reproduced the documented alternating-arrival closure70 against target60 on
current parent5d14d81e. One isolated default-off candidate overlapped unsupported
remote melee assembly with donor rendezvous, using the existing route and shared
work caps. Evaluator, inputs, six-case list and125-observation horizon were frozen.

**REJECTED:** closure70→37 and five-cell progress49 meet the geometric targets,
but tick431/observation112 loses guaranteed healing support for two melee during
later ordinary evasion. Four reported endpoints correspond to those two held
actors. Independent source/result and endpoint reviews confirm the safety failure;
faster preparation exposes a post-assault fallback hazard, not a qualified benefit.

Card, commands, retained source/failed trace, reviews and dormant trial plan (local record).
All six parent safety cases and initial22 focused tests pass. Candidate screening
fails the unchanged safety gate; remaining five candidate controls and affected
regressions are **not reached**. One evaluated candidate, no tuning/retry/waiver.

**Decision:** discard from installation; retain rejected3ca5b84a snapshot only.
Repository runtime/config/build5d14d81e, disabled gates, tools and unrelated work
are unchanged. No live match, activation, dependency or Git publication occurred.
Native combat/score benefit and Arena CPU remain unknown. No native authorization
is requested for a locally unsafe candidate; the concrete plan stays dormant.

**Next:** separately reproduce the exact post-assault healer-only evasion witness
before a new candidate. Preserve emergency priority and support under both healer
arrival outcomes. Do not add that fix to this completed one-candidate cycle.

## Previous experiment — assault correlation correctness accepted locally

The standalone partial assault auditor now requires nonempty primitive string
movement references before matching decision/action IDs. Matching missing, null,
empty or nonstring values previously passed the correlation predicate. Opaque
strings and upstream schema/uniqueness obligations remain unchanged.

**Primary: parent0/14 → candidate14/14 malformed references rejected.** Both
arms preserve all8 safety expectations, input immutability and nativeAcceptance:false.
The frozen parent exhibits14 intentional regression failures; the candidate passes
all22 new cases. The original22 plus new22 generated regressions pass44/44;
syntax, unchanged-build and whitespace checks pass. Independent evaluator/result
and source reviews accept this correctness fix; no gameplay benefit is claimed.

Card, exact commands, hashes, receipts, reviews and next task (local record).
One candidate, horizon1–3, one probe per arm, no retries/tuning/timeouts. Packet
setup 247.341s, paired probes 0.963s,
acceptance elapsed 423.760s; earlier assessment unmeasured.
These are local budget observations, not Arena performance measurements.

**Decision:** retain offline correctness only. All42 runtime files/build5d14d81e,
disabled raid gates, Git HEAD/index and unrelated local work are preserved.
No replay payload read, native/client operation, dependency, strategy activation
or publication occurred. Native competitive benefit, Arena CPU and peakRSS remain
unknown. This one-candidate batch is complete; do not rerun unchanged cases.

**Next:** freeze and reproduce the recorded rendezvous alternating-arrival witness
(70 observations versus target60), counting all preparation time before selecting
a movement candidate. Native comparison separately needs fresh exact identity
bindings, existing qualification and explicit finite match/activation allowance.

## Previous experiment — first400 diagnostic qualified locally

Implemented an isolated, generated-catalog-only prefix collector, exact-auditor
bridge, map wrapper and bindings for baseline77f/candidatec223. It audits exactly
observations1–400 from existing retained sources, preserves original whole-match
state/journals and produces a separately named artifact. The generated handoff
report requires independent hash-bound acceptance, normal unsupported-invalid
closure, actual source restoration, guard/ownership and original budget/deadline;
it grants no starts. Existing reader/storage/semantic/CPU gates remain enforced.

**Fresh corrected primary: parent0/2 → candidate2/2 accepted prefix artifacts.**
All12fullcase outcomes and4component groups pass: both-profile401/2000 parity,
baseline550/candidate551 boundaries, early400, actual CPU/source/support negatives,
resource cap/cap+1, missing/duplicate/conflicting/stale inputs, resume corruption,
and handoff/guard/ownership/budget refusals. Both long handoffs are eligible only
with exact independent acceptance and remain whole-review INVALID. Completed
resume adds0reader/map/audit/validator execFileSync calls; legitimate macOS stat
checks are counted separately, lock-helper spawn is not instrumented.

V1 is retained unaccepted:12fullcases and2groups passed before its blanket evaluator
spy trapped the existing residency stat check; resume crashed and handoff was not
reached. Independent diagnosis corrected only the evaluator spy (plus fresh session/
catalog bindings), preserving candidate policy, cases, safety thresholds and original
deadlines. Both arms were rerun under a new freeze; V1 counts are not pooled.
Pre-execution source fixes/drafts and all failed receipts remain retained.

**Evidence level:** local diagnostic/tooling correctness. Both generated profiles
have the same independently computed income exposure3442; candidate48active-assault
ticks versus baseline0 is supplied-movement exercise, not scoring/combat benefit.
No native W/D/L, score, casualties, Arena CPU or peakRSS benefit is established.
Fresh batch commands total394.011s; slowest case52.315s<300s. Setup/total elapsed
are separate; Node timing is not an Arena performance measure.

Card, exact commands, source, results and independent review (local record).
Runtime build5d14d81e, all42runtime files, four disabled raid gates, installed tools,
supervisor/authorization, Git HEAD/index and unrelated local changes are preserved.
No native/client operation, activation, dependency installation or Git publication.

**Decision / next milestone:** retain the isolated correctness improvement; independent
final result review passed. No production activation or full-match acceptance
is qualified. Next prepare exact native catalog/identity/authentication bindings and
an updated finite two-Test diagnostic plan with fresh source/account/opponent/code/
map/side evidence. Generated receipts do not register native sessions. Live/temporary
activation allowance remains separate. This one-policy/two-evaluator-comparison
batch is complete; do not rerun unchanged cases or add another variant this run.

## Previous experiment — native coverage assessed; scope decision approved

Three independent assessments found a material comparison gap: the current
collector accepts terminal durations152–550, while the fixed ticks1–400 income
metric needs duration≥401. Both matches therefore need401–550 for the existing
paired proposal. The source-proved invalid closure now qualified for longer games
does not satisfy that proposal's VALID-phase1 requirement or supply missing audits.

**Recommendation:** approve isolated local implementation/qualification of a
separately named first400 diagnostic. Reuse opening/middle readers and exact-profile
auditors under existing transport/storage bounds, retain long-match whole-review
INVALID, and independently prove restoration/identity/safety. This requires an
explicit new diagnostic-specific phase2 eligibility rule; the original gate remains
binding. The concrete proposal (local record) defines metric, safety gates,
local qualification scope and the alternative full-history resource contract.

Full history at duration2000 needs20 logs plus metadata (21 responses versus7),
and at least292MiB extraction reservation under unchanged caps before raw/control
files (current total cap256MiB). Generated raw corpus sizes are43,758,818/46,881,183
bytes; these do not establish native size, peakRSS, Arena CPU or gameplay benefit.
Source pins, arithmetic, assessment and review are retained in the same packet.

**Decision:** planning only; no new gameplay/tooling candidate or behavioral probe.
Working build5d14d81e, four disabled raid gates, installed tools, supervisor,
authorization and unrelated local changes remain unchanged. No native/client
operation, activation, dependency installation or Git publication occurred.
No new match-performance claim is supported; the earlier local correction remains
disabled. Do not rerun unchanged suites to accumulate passing counts.

**Next milestone / decision required:** choose first400-only local qualification
(recommended) or a separately budgeted full-history evidence path. User approval is
needed because this changes evidence scope/phase2 eligibility or resource contracts,
not because routine code edits need permission. Neither option grants live starts
or activation. Fresh native account/source/opponent/code pins and a finite live
allowance remain separate prerequisites. See packet RESUME.md for verification.

## Previous experiment — two-profile duration class qualified locally

The isolated negative-disposition resolver now binds both exact77f/c223 profiles
and accepts source-proved unsupported durations 2–151 or 551–2000 within the
existing controller domain. It preserves full metadata/log/build proof, ordinary
guard/ownership/restoration checks and failed journals. The collection range
152–550 is unchanged; no generic error-to-invalid fallback was added.

**Paired primary: parent 0/4 → candidate 4/4 invalid-review closures.** All 20
controller outcomes pass: four parent controls, four paired candidates, four
positive regressions and eight adverse cases. Eight total positive sessions close,
with zero accepted-valid reviews or additional recovery fetch/executor calls.
Supported durations, unknown/crossed profiles, corrupt/missing sources and guard/
foreign ownership refuse. The D602 case validates six logs/seven responses.
Unrun CPU, diagnostic ticks, map, exercise and gameplay audits remain null/unknown.

The actual predicate passes 2,003 integer and 19 invalid-type inputs; independent
descriptor checks cover all 1,999 controller durations. One new baseline77f
continuation reaches 1,999 observations with exact first549 record/raw/gzip parity;
the existing c223 corpus is reused. Generated source/UI/auth and supplied movement
remain assumptions, not native combat. Independent evaluator, source and result
review passed. No post-freeze changes, failed probes, timeouts or retries occurred.
Slowest case 23.058s < 300s; no Arena CPU, peakRSS or competitive benefit is claimed.
Card, exact commands, corpus, results and reviews (local record).

**Decision:** retain the two-file isolated correctness improvement. Runtime build
`5d14d81e`, all 42 runtime files, four disabled raid gates, installed tools,
supervisor/authorization and unrelated local changes remain unchanged. No native
start, client operation, activation, dependency installation or Git publication.

**Next milestone:** prepare and independently review a concrete native diagnostic
plan/catalog with fresh client/source/account/opponent/code pins and the existing
finite two-Test proposal. These generated bindings do not register native sessions
or prove authentication compatibility. Safe invalid closure does not qualify long-
match gameplay evidence: assess comparison coverage first; complete long-match
acceptance still needs a bounded history/resource contract. Explicit live/temporary-
activation allowance is still required before execution. No user decision is needed for local plan
preparation. This one-candidate, 20-case cycle is complete; preserve its receipts
and do not rerun unchanged cases to accumulate counts.

## Previous experiment — duration disposition qualified locally

The isolated resolver now permits source-proved invalid review and ordinary
closure for exact generated c223 sessions at unsupported durations 151/551.
It reuses the unchanged controller, default guard, ownership checks and pure
metadata/log validators. Raw identity, duration, outcome and emitted build must
agree with the pinned plan and original completed fetch. No generic error-to-invalid
fallback, stage completion, retry or installed-tool/runtime change was introduced.

**Primary: parent 0/2 → candidate 2/2 invalid dispositions and normal closures.**
All 13 frozen fixture outcomes pass: two blocked parent controls, two successful
negative dispositions and nine adverse refusals, plus nested foreign ownership.
Recovery adds zero executor/fetch calls. Failed journals/logs/sources, consumed
attempts, deadlines and restoration remain intact; unrun CPU, diagnostic ticks,
map, exercise and gameplay audits stay null/unknown. Duplicate resolution and
next-job preparation remain blocked.

Independent assessment found the old 225-byte generated metadata insufficient
for identity/duration proof. Those captures remain unchanged. New prospective
metadata envelopes and fresh isolated sessions reuse exact retained generated
runtime logs; adverse mutations retain 77 original byte snapshots. Evaluator,
source and final result review passed against the pre-edit freeze. No failed
probe, timeout, post-freeze assertion change or suite rerun occurred. Slowest
case 23.979s < 300s; setup 1282.509s and batch command time 261.725s are separate.
These are local tooling checks, not native match, CPU or peakRSS measurements.

**Decision:** retain this two-file generated-catalog-only correctness improvement.
Working build `5d14d81e`, all 42 runtime files, four disabled raid gates, installed tooling,
supervisor/authorization and other existing local changes are preserved. No live
start, client operation, activation, dependency or Git publication occurred.
Card, exact commands, source, results and review (local record).

**Next milestone:** separately qualify the intended unsupported-duration class
and baseline `77f` profile, then bind the qualified proof to a concrete native plan
and catalog. Exact c223 durations 151/551 does not cover arbitrary shorter/longer matches,
incomplete transport or current native identity. The 152–550 collection range is
unchanged. Fresh client/source/opponent/code/map/side pins and explicit finite
live/activation allowance remain required; native launch is still NO-GO.
No user decision is needed for the next local qualification. This one-candidate,
13-fixture batch is complete; do not rerun unchanged cases.

## Previous experiment — guarded collector dispatch qualified locally

The isolated two-file dispatcher now selects the exact retained-gap collector
through the unchanged controller for its frozen generated sessions only. It binds
catalog/session/job/plan/source/helper bytes before the default guard path and
rechecks the callback. The existing executor substitution is test-only; the CLI
accepts no guard or collector override. Exceptions propagate without manufacturing
an accepted or invalid review. Repository runtime and installed tooling remain unchanged.

**Primary comparison: installed callback0/2 → selected callback2/2 accepted
reviews** for exact77f andc223 D452 fixtures. All10 fixed fixture expectations pass:
two parent refusals, two selected successes and six adverse lifecycle fixtures.
Four nested predispatch controls also pass. The synthetic interrupted-result case
resumes a complete hash-checked journal with zero additional executor/fetch calls;
repeated collection after reviewed rejects. Guard/foreign ownership leave state
unchanged; callback and unsupported151/551 preserve blocked collection, one consumed
synthetic attempt, original deadline and restored sources. Successful fixtures
close normally; intentionally blocked generated fixture states remain retained.

Each positive collector audits451 context observations,450 selected ticks and one
supplemental row with zero extra metric credit;13 real subprocesses plus one
substituted fetch form14 stages. No corpus regeneration, retries or post-freeze
assertion changes occurred. This is generated development evidence, not combat or
native CPU qualification. No live/client/Steam operation, activation, dependency,
supervisor/authorization change or Git publication occurred. The four raid gates
remain false and working5d14d81e is unchanged. Independent review accepts only
this isolated generated-catalog integration; native launch remains NO-GO.
Card, frozen inputs, commands, source and results (local record).

**Next milestone:** separately qualify a source-bound negative-only disposition
for unsupported-duration collection before live execution can be proposed. Do not
turn the duration error or UI outcome alone into a review, alter the original failed
journal, or retry collection. The opt-in range remains152–550; full long-match
qualification instead needs a bounded source/resource contract. Native source,
opponent/code/map/side pins and explicit live/activation allowance are still
required. No user decision is needed for the next local recovery qualification.
This one-candidate, ten-fixture batch is complete; do not rerun unchanged cases.

## Previous task — native diagnostic preparation, launch blocked

Independent source, strategy and evaluation assessments confirm that the exact
baseline02d/77f and candidate5d14/c223 profiles remain intact. Working runtime
matches the inactive candidate; no gameplay change is justified by the generated
qualification alone. A concrete conditional proposal now defines two one-build
normal Test diagnostic phases, at most two attempts, zero retries, one shared
90-minute deadline, restoration, metrics and existing collection limits. It grants
no starts and is not an executable controller plan.

**Launch blockers:** the normal collect CLI imports the installed adapter, not the
isolated qualified retained-gap adapter. Existing direct collector tests do not
qualify the foreground controller callback, guard/lease and interrupted-state path.
The opted-in helper supports terminal durations152–550, not all games≤550; natural
shorter/longer matches can leave collection unresolved. A source-bound safe failure
disposition is needed before launch. Current client source, opponent/version/code,
account/arena and ownership also remain unobserved; historical pins are not current.

**Next local milestone:** freeze and independently qualify the minimal external
collect callback through the unchanged controller, including both exact profiles,
guard/callback failure, unsupported duration and resume. Reuse existing fixtures;
do not rerun the21-case qualification to accumulate passes. Then pin fresh client
observations and obtain the finite live allowance. Full long-match coverage needs
a separately bounded source/resource decision; do not truncate at550 or widen
collection after seeing results. No live approval is requested while local blockers
remain. No user decision is needed for that next generated integration task.

This batch is preparation only: zero strategy candidates, test/collector probes,
client operations or native starts. Source/hash/link/preservation checks and
independent review validate the proposal, not gameplay benefit or Arena CPU.
The pre-edit card, exact pins, verification commands and findings are retained in
the proposal packet (local record).

## Previous experiment — causal correction and baseline gap qualification complete

Fixed the isolated causal evaluator's incorrect requirement for nonempty movement
map rows during holds. It now compares the exact source-derived route-step rows,
including actor, target, terrain and multiplicity. Existing source/journal and
causal/repeat/immutability checks remain intact. The old failed freeze is preserved.

**All declared gates pass:**21/21 fresh collector expectations,5/5 prerequisites,
8/8 independent map controls, both400/401 causal comparisons against future499,
and5/5 corruption/reject/exact-restore checks in one dedicated resume fixture.
Parent452/550 correctly refuse missing history; candidate accepts both, auditing
451/549 observations with450 ordinary selected ticks and zero added context credit.
Missing/wrong movement rows still reach the original full-frame coverage check.
Independent review accepts local evaluator correctness and exact77f generated
qualification only. This corpus is development evidence, not native competition.

No generation was repeated. The exact549-observation baseline corpus retains its
original400 prefix and observed no-assault behavior through549. One pre-execution
regression assertion was corrected to match the auditor's string-label API; its
unexecuted draft remains. No probe failed, timed out or retried under the final
freeze. Maximum case42.988s stays below300s. Runtime, installed tools and four
disabled raid gates are unchanged; native benefit/CPU and peakRSS remain unknown.

**Next milestone:** prepare a concrete finite native diagnostic plan with pinned
builds, opponent/code, map/side, metrics, limits and restoration. D>550 remains
unsupported/inconclusive under the current evidence budget; complete long-match
qualification needs a separate bounded source/resource decision. Local planning
needs no new permission; live collection and activation need the plan's explicit
allowance. Stop this completed batch; evaluator success justifies no new gameplay
policy or production activation.
Commands, frozen inputs, results and independent review (local record).

## Previous experiment — baseline gap qualification stopped, not accepted

The isolated02d/77f composition preserves the exact baseline relief semantics and
reuses the five qualified optional gap files. One genuine549-observation Approach
continuation preserves all original400 record strings and four raw/gzip chunks.
It still has no assault through549; this is observed baseline behavior, not a win.

Primary cases improve from parent0/2 accepted (correct missing-history refusals)
to candidate2/2, with451/549 audited observations,450 ordinary selected ticks and
zero extra context credit. **Qualification remains incomplete:** three prerequisites
pass, but the fourth causality check fails before its actual comparisons. Its
inherited assertion wrongly requires nonempty movement-map rows at400/401. Those
baseline frames contain14 holds and no moves; empty checked rows are valid.
Independent review confirms a test-premise defect, not a demonstrated runtime bug.
The17 remaining collector controls and five resume-corruption checks were not reached.

Stopped under the frozen one-comparison protocol; no assertion edits or retries.
All sources/results remain evidence only, not an accepted baseline keeper. Runtime,
four disabled raid gates and installed tools are unchanged. Native outcomes and
Arena CPU remain unknown. Exact helper storage-cap boundary tests passed; OS peak
memory is unknown. No live match, upload, activation or Git publication occurred.

**Next task:** correct the causal evaluator in a fresh comparison using exact
source-derived route-step rows, including valid empty sets and a missing-real-step
adverse case. Reproduce both parent and candidate, then finish all fixed controls.
Local correction needs no new user decision. Native trial preparation waits for
complete qualification; histories beyond550 remain unsupported.
Commands, failed gate, frozen sources and independent review (local record).

## Previous experiment — retained-gap context qualified locally

The original selected windows correctly refused terminal ticks 452/550 because required
history was not selected. The isolated c223 reviewer now explicitly selects the
missing 1/99 observations from an already-fetched covering descriptor, audits them
with existing frame/lifecycle/CPU checks, and binds every new artifact to the
existing resume journal. The five-file prototype uses existing readers and helpers;
no runtime, installed tooling, transport limit or source authority changed.

**Primary acceptance: parent 0/2 → candidate 2/2.** All 21 collector expectations pass:
two parent refusals, six accepted candidate fixtures and 13 intended refusals.
All four preflights and five distinct corruption/reject/restore checks pass.
Independent review confirms source pins, exact fault predicates and restored bytes.
The positive cases contain 451/549 audited history observations but retain 450
ordinary selected ticks and zero extra context/exercise/CPU-sample credit. Each
uses 13 collector subprocess calls plus the synthetic fetch stage; resume uses zero.

Resource tests accept a 197,904,411-byte reservation at the exact cap and reject it
with one byte less before request publication. Both positive jobs fit 256 MiB;
large inputs may still refuse. Maximum whole case 54.009s, below 300s. This is a
storage/work bound, not an OS memory bound or Arena CPU measurement. Source data,
thresholds and the one-candidate comparison stayed frozen throughout execution.
The prospective resume-integration correction and added source-conflict control
are retained; no failed expectation, timeout or rerun occurred.

Accepted as an **isolated evaluator correctness prototype for these generated
c223 cases only**. Working 5d14d81e and four disabled raid gates remain unchanged.
Native combat, score/income, captures, casualties and Arena CPU remain unknown.
No new fetch, client launch, live match, upload, activation or Git publication.

**Next task:** qualify this context path for the exact 02d/77f baseline. Histories
beyond 550 remain unsupported and need a separately bounded evidence/resource plan
before any paired native trial. No user decision is needed for the next local
qualification; installation, broader retrieval and live allowance remain separate.
Stop this completed one-comparison batch; no new gameplay variant is justified.
Commands, frozen inputs, results and independent review (local record).

## Previous experiment — exact baseline reviewer qualified locally

The current reviewer expected the later clearance override when validating the
older `02d87ab4` / enabled `77f5fd45` baseline. An isolated baseline reviewer now
reconstructs original assembly priority and selection work. Both comparison arms
use the same genuine 77f emissions and strict source bindings; no runtime, installed
tool, scenario, support check or history gate changed.

**71/71 main expectations passed:** 22 valid streams accepted and 49 faults rejected
at their declared predicates. All 7 context controls and 10 source-admission controls
pass. The old semantics accepted 3/5 primary streams; baseline-specific semantics
accept 5/5, correcting Approach at 162 and Peel at 155. Independent review verifies all
frozen pins and metric bodies. Every positive completes 11 stages, 400 unique
observations and idempotent resume with zero extra context credit.

One candidate and one frozen comparison; no failed expectation, timeout or rerun.
Maximum collector case 24.810s, below 300s. Generation batches took 4.046s and 11.682s;
exact commands, setup timing and total elapsed are retained separately. Two draft
premise/checker corrections occurred before evaluation and remain documented.
Approach still selects assembly at 162 and never admits assault by 400: this is genuine
baseline behavior, not competitive success. Prior 798 gameplay checks were verified
for exact reuse, not rerun or counted as fresh results.

Accepted as **isolated evaluator correctness and fixed 400-observation generated qualification
only**. Working `5d14d81e`, isolated enabled `c223e788` and all four disabled raid
gates remain unchanged. Native outcomes, score/income, captures, casualties and
Arena CPU are unknown. No client, live game, upload, activation or Git publication.

**Next task:** design and independently review a bounded long-history evidence
contract using existing readers/auditors, or return a narrower/inconclusive result.
Existing windows still omit required history for terminal ticks 452+. Only after that
contract qualifies should a finite paired Test plan seek fresh live allowance.
No user decision is needed for the local design. Stop this completed one-comparison
batch; these reviewer results justify no additional gameplay variant.
Commands, frozen inputs, results and independent review (local record).

## Previous experiment — history boundary validated locally

Added a frozen five-case regression suite for the unchanged isolated reviewer.
A genuine 1,999-observation continuation of the existing Approach fixture preserves
all first-400 record strings and raw/compressed chunks exactly. No gameplay,
reviewer, wrapper, scene, movement model or installed-tool changes.

**5/5 expected results passed**, independently reviewed:

| Terminal tick | Unique selected observations | Result |
| ---: | ---: | --- |
| 401 | 400 | Full acceptance; reference reproduced |
| 450 | 449 | Full acceptance; one overlapping observation |
| 451 | 450 | Full acceptance; adjacent middle/tail windows |
| 452 | 450 | Reject `context-contiguous-history`; missing 401 |
| 2000 | 450 | Reject `context-contiguous-history`; missing 401–1949 |

All three positives complete 11 stages with zero resume work and no extra context
credit. Both negatives accept the opening but grant no late acceptance metrics;
1/49 missing rows physically present in fetched chunks remain unselected and
uncredited. Generator setup took 4.066s; maximum collector case 23.995s, below300s.
No failed expectation, timeout, source change or rerun. Prior75/7,798 gameplay and
nine source controls remain exact-pin background evidence, not new results.

Accepted as **generated coverage regression validation only**. Interval arithmetic
shows that the existing windows cannot supply complete history for terminal ticks
452 and later; no arbitrary native-history or competitive qualification follows.
Current `5d14d81e` / isolated `c223e788` and all four disabled raid gates are unchanged.
Native combat, score, captures, casualties and Arena CPU remain unknown.

**Next task:** qualify actual gameplay baseline `02d87ab4` / enabled `77f5fd45`
locally. Long native history separately needs a prospective evidence contract or
an honestly narrower/inconclusive result; no implicit retrieval expansion or hidden
state inference. Both prerequisites still precede any finite paired Test plan and
fresh live allowance. No user decision is needed for baseline qualification. Stop
this completed one-comparison batch; no new gameplay variant is justified here.
Commands, frozen inputs, results and independent review (local record).

## Previous experiment — support witness corrected; local qualification complete

The former support-loss fault still had another healer in range. Its replacement
uses the unchanged approach observation at tick 152: receiver (63,39) proposes
(62,38), while escort (65,40) proposes (66,41). Independent geometry checks prove
that only the both-move outcome loses all healing support; the genuine moves and
all four outcomes of the old fault preserve support. Reviewer semantics, runtime,
context wrapper and all 23 base streams remain unchanged.

The fresh frozen comparison passes **75/75 main expectations**: 23 valid scenarios
accepted and 52 faults rejected at their declared tick/predicate. All **7/7 context
controls** pass. Audit parent accepts 0/5 primary scenarios as expected; candidate
accepts 5/5. The corrected fault reaches `relief-support` at 152, with two additional
`unsafe-capture-step` issues. Independent final review confirms the results and
unchanged pins. Maximum main case time is 29.220s, below the 300s cap; no timeout,
missing result or repeated case. Prior 74/75 remains a failed historical comparison.

Accepted only as an **isolated evaluator correctness correction and fixed-400-tick
generated qualification**. Working `5d14d81e`, isolated enabled `c223e788` and all
four disabled raid gates are unchanged. The 798 gameplay checks and nine source
controls were verified for exact reuse, not rerun or counted as fresh results.
Native combat, score, captures, casualties, CPU and longer history remain unproven.
No installed tooling, supervisor, authorization, client, upload or Git changes.

**Next task:** qualify required native history coverage locally, then separately
qualify gameplay baseline `02d87ab4` / enabled `77f5fd45`. Only after both prerequisites
prepare a finite paired Test plan and obtain fresh live allowance. No user decision
is needed for the next local task. This one-comparison batch is complete.
Exact commands, receipts, independent review and next procedure (local record).

## Previous experiment — context repair verified, qualification not accepted

Working runtime `5d14d81e` / isolated enabled `c223e788` and all four raid gates
remain unchanged. The copied collector now binds and validates complete400-tick
context before tail review, without granting extra selected-window credit. The
casualty fixture removes the destroyed donor from discovery before observation151;
its stale reference remains testable. No production runtime or installed tool changed.

The frozen parent reproduces0/5 primary acceptance; the unchanged reviewer candidate
passes5/5. Full main corpus result is **74/75**: all23 valid fixtures accepted,
51/52 intended fault predicates met. All7 separate context controls pass. Every
case completed below300s (maximum29.586s); independent review confirms the results.
Native combat, score/captures/casualties and Arena CPU remain unknown.

The sole failed gate, `reliefSupport` at151, is an invalid support-loss premise.
It moves donor70,45→71,46 while blade68,45→67,44, producing designated-pair range4.
But stationary receiver68,44 covers both blade positions at range1; all four
move/stay outcomes retain healing. The reviewer correctly emits `relief-step`
(the genuine donor endpoint is69,44), not the frozen required `relief-support`.
No label was broadened or post-result check added to force acceptance.

The corrections are isolated, locally verified evidence work; full qualification
is **not accepted**. Stop this frozen batch with one reused semantic candidate,
all sources/results retained. Old-discovery behavior fails the new absence test
at151 and corrected discovery passes400. A separate prefix/future/repeat control
passes.798 unchanged gameplay checks and9 source controls were verified and reused,
not rerun or pooled as new evidence. These are development fixtures, not unseen
validation or a match-performance comparison.

**Next task:** construct a genuinely global support-loss fault, checking every
functioning healer and every independent movement outcome before freezing it.
Then start a fresh parent/candidate comparison without changing the old gate or
its recorded failure. No new permission is needed for that local work. Native
history coverage beyond400 and separate baseline qualification still precede any
sealed live plan and fresh allowance. No live game, activation, upload or Git write.
Exact commands, all results, independent review and next procedure (local record).

## Previous experiment — collector qualification stopped, candidate rejected

Working runtime `5d14d81e`, isolated profile `c223e788` and all four raid gates are
unchanged. This batch attempted the unfinished full collector qualification, using
independent implementation, evaluator and review agents. No gameplay change was made.

After retained setup failures, V3 froze75 cases and reproduced the parent:0/5
primary streams accepted. The isolated reviewer candidate accepts1/5, below the
required5/5. Missing-actor passes all11 collector stages and idempotent resume;
approach, peel, failed-arrival and dead-actor reject in tail review. The remaining
70 cases were **not reached**. Candidate1 is rejected and archived, not a keeper.

Independent review established two blockers:

- Tail preparation receives opening1–150 and tail351–400, omitting the already
  extracted middle context. It cannot prove spent assault history (approach194,
  peel187) or the retained relief binding from350. No missing-history exemption.
- The casualty fixture keeps a zero-health medic and emits fallback movement plus
  tactical records for it. Existing opaque-movement/focus-actor checks correctly
  reject those records; realistic object lifetime/API behavior needs separate review.

V1's insufficient opening arrivals and V2's manifest-path binding failure remain
retained. V3 was the declared final setup revision, so no fourth comparison or
second semantic candidate was attempted. No gate, horizon or fault expectation
was relaxed. Source review caught and corrected two draft defects before execution;
all drafts, snapshots, commands and failures are preserved.

Validation: exact-source controls9 pass; candidate syntax and pin checks pass;
798 unchanged gameplay tests were byte-verified and reused, not rerun. Parent batch
34.364s, candidate37.436s (maximum case19.882s), with300s per-probe cap. These are
execution receipts, not timing or native CPU comparisons. Competitive benefit and
Arena CPU remain unknown. No live game, activation, upload or Git publication.

**Next task:** repair the collector's explicit middle-context binding and establish
faithful dead-object fixture semantics; then refreeze and rerun both parent and
candidate before the remaining regression cases. This local work needs no new
permission. Native evaluation additionally needs a qualified comparison baseline,
a sealed finite trial plan and fresh authorization; this is not launch-ready.
Complete experiment, failures, review and next procedure (local record).

## Current checkpoint — relief clearance retained locally, disabled

Working build `5d14d81e` retains one bounded preparation correction over `02d87ab4`.
The original generated journey froze donor66,41 inside receiver68,44's support
band when assembly became eligible at162. A validated existing peel now retains
priority over its own five-member assembly only while observed donor distance is
increasing and the receiver is stationary. Guard/escort readiness and owned-flag
coverage are checked before the optional search; all original eligibility remains.
Failed/held movement releases this precedence. No helper, mask, state, clock,
contest priority, configuration, supervisor or collector change.

Two variants used the same frozen400-observation admission objective and125 contact
regressions. Candidate1 `13900645` admitted at198 but failed two work-parity controls;
its source/results remain retained and rejected. Candidate2 `5d14d81e` passes:

- Parent: no assault admission by400. Candidate: admission198, versus the unchanged
  scene/horizon; enabled fixture profiles are `77f5fd45` and `c223e788` respectively.
- All six125 safety cases pass; primary supported contact remains125,27 active
  ticks elapsed and21 remaining. No postponement or horizon extension.
- Frozen focused23 and durable23 pass. The durable cases reproduce exactly three
  parent failures and the first candidate's two extra-threat-work failures.
- All754 affected generated regressions,21 existing relief tests and static/build
  checks pass. Independent source, evaluator and result review found no blocker.

Read-only supplemental records show the extra peel162 clears donor65,40 at163;
assembly starts163, stage197, admission198, and supported four-melee contact224
(26 active ticks elapsed,22 remaining). This is supplied-movement development
geometry with static HP/opponents/owners, not resolved damage, capture or victory.
The new guard adds at most75 charged ID comparisons; an additionally selected
existing relief search also adds work. At162 selectionChecks rise219→387, below3136.
No native CPU claim follows from deterministic bounds or Node timing.

The fixed partial audit reports zero issues on this candidate, which has no
approach-gather rows. Full collector qualification was UNKNOWN at that runtime
checkpoint. Subsequent support-witness qualification established the fixed400 corpus;
the subsequent boundary tests add449/450-observation positives and explicit rejection
of missing selected history. The current separate77f qualification passes71main,
7context and10source controls on genuine baseline400-observation streams. Neither
qualification transfers to arbitrary builds or native history. The new isolated
c223 retained-gap prototype explicitly audits 1/99 extra context observations at
terminal ticks 452/550, with no additional metric credit. Its 21 collector expectations,
four preflights and five resume-corruption gates pass; it does not qualify 77f or
longer native histories. Raid/local/detour/assault gates remain false. No live
match, upload, activation, dependency installation or Git publication.
Focused evaluatorV1's one incorrect partial-arrival expectation was corrected and
parent rerun before candidate editing; both versions/results remain retained.

**Next milestone:** the exact baseline and current profiles have separate fixed 400-observation
qualification; c223 additionally has the bounded retained-gap prototype above.
The separate `02d87ab4` / enabled `77f5fd45` gap comparison is now locally qualified
after correcting exact action-to-map correspondence:21 collector expectations,
5 prerequisites,8 map controls,2 causal targets and5 resume-corruption gates pass.
The earlier failed causal freeze remains historical failure evidence. The separate
guarded dispatch comparison now passes all10 generated fixtures, including exact
77f/c223 callbacks, four nested binding controls and zero-executor completed-journal
resume. The first duration-disposition comparison passes 13 frozen outcomes for
exact c223151/551. Its successor now passes 20 outcomes for both exact profiles,
with paired parent 0/4 → candidate 4/4 invalid-review closures and zero recovery
execution. The actual predicate and descriptor oracle cover the declared controller
domain; source proof remains mandatory. Baseline1999 generation preserves its
first549 observations exactly. This is generated tooling qualification, not native
registration or gameplay benefit. Next prepare/review the concrete native plan
and catalog with fresh client/source/opponent/code pins and finite allowance.
The 152–550 collection range, original failed journals and inactive gameplay
remain unchanged; see the current experiment checkpoint above.
Experiment, commands, every attempt and review (local record).

## Preparation feasibility — priority-only hypothesis rejected

Current02d and its disabled raid gates are unchanged. Independent inspection
shows the180→181 assembly brings a third melee into support while the fourth
remains at range4, making the existing quartet contest legitimately eligible.
The nearby centre offers swing10/distance17 versus north assault swing8/distance33;
the generated no-admission result alone does not justify reversing that priority.
The healer also already occupies another healer's staging exclusion band.

One frozen two-observation counterfactual probe reconstructs original181 from
retained records and verified full-health preset bodies. The unchanged assembly
helper moves guardM1 from62,41 to63,42; all four melee now have support. The actual
182 assault selector returns same-cohort north preparation, without an attempt or
clock. Staging then returns **staging-disconnected, zero moves**: healer66,41 remains
inside receiver68,44's range3 exclusion band. All four melee are outside those bands.

The primary prerequisite (at least one legal stage move) fails. Process exit0 means
the diagnostic completed, not that the hypothesis passed. The single probe took
0.1261s; input/source integrity, legality, support subsets, work caps and observation
immutability pass. Stage work is1224 cells,1100 nodes and8800 edges; native CPU is
unknown. Counterfactual ownership bypass is explicit: this is not actual bot
continuation, a400-tick improvement or competitive evidence.

No runtime candidate was implemented. Original400/125 policy gates remain unchanged;
their exact-source baseline receipts were verified and reused, not rerun. No new
full gameplay suite, native match, activation or Git publication. Preserve the
rejected527 experiment; its oscillation does not describe unchanged02d.

**Next task:** investigate whether the earlier relief-to-assembly handoff can leave
a genuinely stage-eligible formation while preserving receiver coverage, former
dependants, existing priorities and finite release. Prove that geometry before
changing ownership. This failed probe rules out only the frozen priority-only idea,
not every possible repositioning policy. Do not relax the stage mask or stack the
rejected closure guard. Further local analysis needs no user decision; exact-source
qualification and a separately authorized native allowance are still required.
Card, result, commands and review (local record).

## Post-relief transition — retention corrected, gameplay candidate rejected

Parent02d87ab4 remains disabled. The retention-only generator correction now keeps
all400 full observations despite the unchanged admission assertion failure. One
parent run took0.9985s; the old trace is byte-identical. Independent review verified
the retained records and unchanged inputs. This is evidence-retention correctness,
not gameplay progress.

The recovered181 owner is ordinary local-melee contest, with a bounded melee
approach. Medic66,41→65,42 enters range3 of omitted melee guardM1 at62,41;
this explains182 withdrawal for outside-support. Blade64,41→65,41 simultaneously
enters foreign-healer range, which later prevents five-member assembly. These
are distinct conditions; no assembly or stage controller owns the181 moves.

The isolated candidate52734681 preserves the contest's existing closed support on
proposed healer steps, in both detour and ordinary fallback. It changes no foreign-
healer eligibility, admission, clock or stage mask. Independent source review and
syntax/build checks pass, but the frozen primary fails: **parent and candidate both
have no assault admission by400**. Profile setup took0.2586s excluding initial copy
overhead; screen plus assessment took1.5492s. These are run receipts, not performance
comparisons. All400 candidate observations
are retained. The candidate is rejected and isolated; working02d is unchanged.

The six125-observation regressions, independently frozen18-case supplement and wider
gameplay suites were **not reached**, as specified by the primary-first stop rule.
The partial audit reports no issues but sees no active assault, so it proves no
active-assault safety. Full qualification, native CPU and competitive benefit remain
unknown. One gameplay variant was attempted; no second variant or extended horizon.

Experiment card (local record). Previous completed and stopped batches follow.

Phase B card (local record): isolated edits are limited to
`flag-raid-contest.js`, `group-travel-detour.js` and generated build identity.
The guard applies only to a currently quiet, closed local-melee contest; it checks
outside functioning weapons using existing body classifications. Extra bounds:
56 margin comparisons,14 closure checks,14 cached classifications and160 endpoint
range comparisons. Parent400 failure and exact-source125 receipts are pinned.
The failed primary rejected the candidate before the wider regression stage.

Read-only comparison confirms the healer now holds66,41 at181 and the contest
continues at182, avoiding the original closure loss. Blade instead oscillates
between65,41 and66,40 beside that held healer. The contest reaches deadline229,
cools down, then recruits the same quartet at234 with deadline282; this pattern
continues through400. Proposed moves increase93→294 without admission. This is
diagnostic activity, not strategic progress.

**Next task:** use these retained records to investigate held-healer gather progress,
contest release/re-admission and interruption of five-member preparation. Establish
a bounded progress hypothesis before another policy edit; do not add a foreign-
healer mask, relax support or extend the horizon to force admission. No user decision
is needed for that local analysis. Native trials still require exact-source
qualification and a separately authorized allowance.

Completed batch, commands, comparison and independent review (local record).

## Relief qualification setup stopped — no new keeper

Working **02d87ab4** and its disabled raid gates are unchanged. The isolated
four-flag generated profile **77f5fd45** was prepared with symmetrically rebound
source gates, but **full reviewer qualification was not reached**. No semantic
reviewer implementation, comparison freeze, parent collector or fault evaluation
ran. Existing321/f266 qualification does not cover this source.

Three bounded setup revisions produced15 retained runs: **2/5,0/5,4/5** exercise
checks passed. The final peel, failed-arrival and two casualty/emergency streams
meet their setup checks; the required approach-to-assault stream still has no
admission by observation400. These are fixture exercise results, not collector
acceptances or match results. The400 horizon and required phase were not relaxed;
no fourth scene revision was attempted.

Final trace: approach150, peel157, assembly162–180; blade moves64,41→65,41 at181.
From182–400 the formation stays still. At the final geometry, medic65,42 supports
all four melee, while blade is also within3 of guardH1 at68,44. Source inspection
identifies the foreign-healer candidate filter as a blocker: it leaves three
already-near melee, preventing five-member staging. Mixed receiver dependencies
also block rendezvous and the donor's four melee block fresh relief. This is a
possible preparation weakness, not a demonstrated defect in the safety rules.
Staging is not observed; a stage-mask blockage is only counterfactual.

The trace omits the owner of the181 step. Full emitted records were written only
after the admission assertion, so that failed arm retained a trace but not the
full records. Do not label the step as an observed assembly or stage action.
The initial generic closed-cohort diagnosis is superseded by this narrower finding.

Independent review verifies42 runtime files/config, prior775 gameplay-test import
closure and66 lifecycle receipts unchanged; these were reused, not rerun or counted
as new passing tests. Both copied40-file audit branches remain identical. All
source versions, successes, failures and command receipts are retained. No native
match, activation, installed-tool/supervisor change, commit or push occurred.

**Next bounded task:** preserve full generated records before exercise assertions,
then freeze the180–182 transition and identify its actual movement owner. Test a
small correction that avoids newly borrowing foreign-healer support or safely
separates the healers while preserving ownership/support/mask rules. Require the
original400-observation admission and all safety gates before resuming qualification.
Do not assume a single landing fix suffices: the later mask may still constrain
staging. Local follow-up needs no user decision; native trials remain unqualified
and require a fresh concrete authorization.

Setup results, all attempts and reproduction (local record) ·
Independent stop review (local record).

### Closed experiment card — qualification not reached

Hypothesis: extend the copied full reviewer for exact02d relief records, retaining
all existing safety checks. Planned primary5/5 full accepted streams, separate69-case
safety/regression gate,400 unique observations, max3 reviewer variants,300s/probe,
max2 concurrency. Candidate allowlist: new relief-audit.py and assault-audit.py
integration only; common profile identities rebound symmetrically first. **Zero
semantic candidates were screened** because setup did not establish all required
positive exercise. Source/evaluator comparison hashes are not fabricated: no freeze
was reached. Source/input/script hashes and15 exact commands are in setup-results.json.
The frozen-to-file V3 generator is a retained setup snapshot, not a qualified evaluator.
Prior completed work follows.

## Relief handoff complete — locally accepted, disabled

Working **02d87ab4** adds the existing bounded relief approach/peel mechanism to
parent **321013b0**, preserving its dependency-aware staging mask. The observed
mixed melee/ranged support partition can now hand the stationary flag guard to
another healer before the donor and melee leave. Lost actors retire the relief
binding without suppressing ordinary emergency planning or reacquiring it on the
same observation. Malformed roles remain rejected, including absent known scouts;
disabled relief-only state preserves parent behavior. All config bytes remain unchanged.

Corrected frozen comparison: parent has no closure/admission/contact in125
observations; candidate closes at72, admits at98 and reaches genuine four-melee
same-focus contact at125 (tick444), with27 active ticks elapsed and21 remaining.
All six safety cases pass. Pressure closes77/admitted103 but does not reach contact;
failed/alternating arrivals and injury cases also receive no contact credit.
This is **local diagnostic evidence**, with supplied movement and static enemies,
HP and flags, not resolved combat, capture, score or native CPU. Contact on the last
observation is fragile to delay; this is a reused development fixture, not unseen validation.

Validation: **21 durable generated tests +754 affected regressions** pass, plus
66 lifecycle cases,10 absent-scout controls and2 actual tick-loop scenarios.
Independent reference runs expose10 old-C1 failures and5 Candidate1 failures.
Package/static/build checks pass; integrated root21-test/build smoke passes with
exact candidate bytes. Those repeated21 checks are not extra unique coverage.
Independent source/evaluator/result reviews approve inactive integration.

Two candidate sources are preserved: Candidate1 **5af1ff5f** was rejected before
screening for absent-scout role corruption; Candidate2 **02d87ab4** fixes it.
V1 evaluator accepted primary contact but failed62 pressure checks after admission.
Independent review proved its idle oracle discarded legitimate assault ownership.
V2 corrects that comparator and reruns both parent and candidate on unchanged six
inputs/horizon; suppression/altered-step negative controls pass. V1 remains retained.
The first durable dead fixture was corrected before execution; its unrun version remains.

Emitted field/work caps pass. No-choice selection is structurally bounded but not
fully represented in diagnostics; native CPU/headroom remains unknown. No live
match, upload, activation, supervisor/tool authorization change, commit or push.

**Next milestone:** exact-source qualification of the new relief state/marker in
the isolated full reviewer/collector, then a separately authorized native Test.
Previous321/f266 qualification does not cover02d87ab4. Freeze positive approach,
peel, handoff, rendezvous/admission and casualty/emergency streams plus malformed,
stale-source and suppressed-emergency faults. Keep all gates off until qualification
and explicit native/activation approval. No further gameplay variant is justified
in this completed batch; local qualification needs no new user decision.

Experiment, all commands/results and failures (local record) ·
Independent final review (local record).

### Completed bounded experiment card

Hypothesis: observed-support relief on321's staging mask resolves the native320
mixed-support partition without a casualty hold latch. Parent321013b0; allowed
policy files flag-raid.js/group-travel-detour.js plus generated ID and focused tests.
Primary required contact1 versus parent0 by125, same admitted4-point goal/current
support, >=5 remaining of48. Safety gates are separate; no deadline/input change.
Two of at most3 variants used;300s/probe, max2 concurrency. Initial setup916.023s;
probe and final total timing are separately retained, not a CPU comparison.
V2 freeze `726f27b32509a76524ff0050c9536b1c39fda99c7b4edc261513ee6395eefea9`;
input `0abfd3356d089d827534d3fe56ff6a3f56e83b0b6f27ecef5bc7af33f87168c1`.
From comparison-v2, `python3.12 run-probe.py parent/src CASE parent-CASE`
and the same wrapper with `../candidate-2/src CASE candidate-2-CASE` ran all six
frozen names. Lifecycle and supplemental exact commands, hashes, source snapshots,
expected negative runs and local-only assumptions are in the packet. Previous
completed milestones follow.

## Staging-mask reviewer qualified — local only, gameplay unchanged

Working **321013b0** keeps the raid/assault gates disabled. The isolated generated
Test profile **f26638c8** is now qualified by the existing full collector with a narrowly extended reviewer.
Only the copied stage-field reviewer gains dependency-mask reconstruction, scoped
to this exact build, five members and non-rendezvous staging. One inherited remote
reviewer build constant was corrected symmetrically in parent and successor.
No runtime, installed tooling, supervisor, authorization or client state changed.

Final frozen comparison: **0/3 → 3/3** valid mask streams accepted; **52/52** expected
collector outcomes pass (**17 positives, 35 exact fault rejections**). Independent
review verifies 400 unique observations per positive, with 50 overlapping tail
observations, and 404 frozen files/76 external dependencies/2 executable pins.
The 20 generated graph controls pass (parent 12 failures/8 passes); their exact
unchanged-source receipt was reused for candidate 2. Eight fresh source controls
and explicit stale-build rejection pass. Prior 722 runtime tests/1,920 compatibility
comparisons were reused after byte verification, not rerun or counted as new tests.

Two failed stages are retained: V1 had fixture/harness errors and an unknown
primary score; V2 candidate 1 met 3/3 primary but failed 10 inherited cases due to a
stale remote identity (**42/52**, rejected). V3 corrects both comparison arms and
passes unchanged 52 cases. Two reviewer variants were evaluated; no gameplay
candidate was added. Each collector stayed under 300 seconds (maximum 23.033s);
542.072s final batch total at concurrency 2 is not a native CPU measurement.

Evidence level is **local diagnostic/reviewer correctness**. Supplied movement,
fixed opponents/flags and CPU doubles do not prove combat, capture or win rate.
Native CPU and competitive benefit remain unknown; no native trial occurred.
The earlier mixed-dependency formation stall and rejected relief lifecycle remain
unresolved, so another native Test is premature for demonstrating their recovery.

**Next milestone:** isolate the simpler relief handoff on `321013b0`, retire lost-actor
state without suppressing same-observation emergency evasion, then freeze/reproduce
the full 125-observation formation-to-contact comparison and lifecycle adverses.
Current runtime has no rejected relief controller; do not revive it wholesale.
Local follow-up is authorized. A future native trial requires fresh exact-source
qualification and explicit approval; all earlier native allowances are consumed.

Commands, failures, reviews and timing (local record) ·
Concrete next experiment and evaluation procedure (local record).

### Completed experiment card — exact-source staging-mask review

Parent runtime 321013b0; external profile f26638c8. Hypothesis: the old unmasked
reviewer rejects valid dependency-aware staging; correct its graph without
weakening any safety predicate. Primary required 3/3 valid mask arms; safety gates
are all 52 fixed outcomes plus source/profile controls. Horizon 400 supplied
observations/arm; at most 3 reviewer variants, 300s per collector, concurrency 2.
Allowed isolated policy edit: stage-audit.py; V3 also repairs the remote exact-build
identity in both arms. No runtime or installed reviewer edits were authorized.

Final freeze `a3ef7d4de435abbd9b3c915c2fb33c4ccaf2e815fb1bb7bf000c65733478315f`.
From the packet's `comparison-v3/`, exact commands were:
`python3.12 run-frozen.py parent candidateMaskRanged candidateMaskHealer candidateMaskInjured`
and `python3.12 run-frozen.py candidate-v2`. The wrapper invokes
`run-reviewed.py` and verifies external dependencies before and after the batch.
Parent rejects at opening 150; middle/tail/resume are not reached. Candidate result
`95d1b2e96a8528b113d799298c72eb8d499670bf6e0960fc1a75862a55750b81`.
The failed freezes, original sources, immutable inputs and all receipts remain in
the same packet. No deadline, map, case, fault label or success threshold was
relaxed to retain the final candidate.

## Dependency-aware staging complete — accepted locally, disabled

Integrated reviewed build **321013b0**: five-member quiet staging now avoids the
support bands of outside armed/injured allies and foreign healers, using a bounded
precomputed mask in the existing helper. No relief, quartet, active-assault,
configuration, supervisor or live-client change. The earlier relief variants remain
rejected; original native320 assembly recovery is still unproven.

Frozen parent/candidate comparison improves **0/2 to2/2** qualifying northern
contacts by total observations125/123, with21/24 active ticks remaining. All11
candidate safety/selection cases pass versus six unsafe parent continuations.
Failed/alternating arrivals and dependency/injury adverses do not receive contact
credit. Independent review reconstructs426 observations and13,536 support outcomes.
This is a closed-cohort local diagnostic, not a competitive comparison or win claim.

Validation: **24/24 new tests** (17 fail on parent), **698/698 affected tests**, and
**1,920 exact compatibility comparisons** pass, plus build/static and independent
source review. Additional work is bounded separately:14 ally classifications,
450 body inspections,441 band insertions and1600 mask lookups; existing field
counters/caps retain their meaning. Conservative masking may exclude legal
role-specific routes; native CPU, damage, score and win-rate effects remain unknown.

One policy candidate was evaluated and retained disabled after meeting the frozen
gates; no further tuning or native trial followed. Exact commands, snapshots,
all results and independent reviews are in the
experiment packet (local record).
**Next milestone:** qualify this exact source and mask semantics in the existing
full reviewer before proposing a native Test. Separately resolve relief lifecycle
and emergency-priority risks before evaluating full native320 formation recovery.
Local follow-up is authorized; native testing/activation still needs its own approval.

### Frozen experiment card — dependency-aware five-member staging

Hypothesis: the five-member stage field must avoid the support bands of outside
armed/injured allies and other healers. Its current geometry can propose steps
that make the next observation ineligible for staging. The completed local witness
below showed that masking these bands admits/contact at98/125 and99/123 from two
retained closed cohorts. This experiment adapts only that mechanism, not either
rejected relief controller or their earlier assembly.

Parent `eddac479deb9dc328bb074fb268bb851f193f8e36cf1a8817a685c731e8ed5f4`.
Candidate allowed files: isolated `src/strategy/group-travel-detour.js`, generated
`src/debug/build-id.js`, and a new focused generated regression file. Gates, quartet
paths, active assault and relief behavior stay unchanged. Only after measured
progress, affected checks and independent review may these edits be integrated
disabled, with matching README/feature/checkpoint documentation.

Freeze11 cases before source edits: both retained C1/C2 closure states against
both objectives; each northern state with no arrivals and alternating arrivals;
C1 north with a shifted foreign healer, injured outside ally, or injured member.
Use actual terrain and selected runtime helpers, with no evaluator-supplied mask.
Primary: improve northern accepted contacts from parent baseline to **2/2** by
absolute observation125 with at least5 of48 active ticks remaining. Safety cases
must have no violations; their contact outcome is reported separately. Southern
arms must honor real selection without forced reranking. Preserve original32
independent move/stay proofs, support closure, vacancies, stationary outsiders,
48/5 clocks, original helper caps and no-dependency/quartet/other-caller regressions.
Bound additional preprocessing separately: at most14 ally classifications,
700 body-part inspections,441 dependency-band writes and1600 constant-time mask
lookups; no change to existing threat-counter meaning. Native CPU remains unknown.

The run packet is retained locally.
Exact runner command from that directory: `python3.12 run-probe.py
parent parent`; candidate uses `candidate-1 candidate-1`. Evaluator, cases, input,
source and environment hashes are recorded in the frozen manifest before parent
execution and any candidate edit. Reproduce parent first. Budget: at most3
candidates, each local probe at most300 seconds; begin with one mask mechanism
and stop on an unexplained primary/safety/regression failure. Record setup and
total elapsed separately. No live allowance, activation, dependency or Git writes.

Frozen manifest `8f6dd6ca498fa4d4351fcf51f0feba68b57fda1cd08105a766dad411b02461c3`;
evaluator `e68c80f1d9d2d82b8d13b19f4ee641843abb33bacb3c277d271e093ad339e4d1`;
cases `b66008c10b78d78dc97652c69a972801e66d6c2567d6d67067cf59754d05bd35`.
Parent reproduced before candidate edits:0/2 northern contact passes, six cases
reject on future foreign-healer/outside-dependant closure,132 planner observations.
Both no-arrival cases remain safe without contact, injured-member admission
declines, and both southern selection controls pass. Completion is not acceptance.
Exact result `c39e9ac26886244c53cef202fc851e8a2a7110427eabfdb1d9482457317dd9d6`
and unchanged source snapshot are retained in `parent.result.json`/`parent.source`.

## Staging feasibility complete — local contact witness, no runtime keeper

Completed the predeclared single union-mask witness using unchanged `eddac479`
helpers, with fixed outsiders and original absolute observation125/48-tick clocks.
C1's retained closure72 admits98 and reaches four-melee same-focus contact125
with21 active ticks remaining. C2's closure75 admits99 and contacts123 with24
remaining. Both northern arms pass all3,360 enumerated move/stay support outcomes
in aggregate; both southern arms stop immediately as `different-objective` because
the unchanged selector chooses north. They are not successes or forced rerankings.
Total107 planner observations; the one subprocess completed in0.253 seconds.

The parent and rejected C1/C2 full125-observation screens had no admission/contact.
This witness starts from their retained closure states, so it establishes a safe
local geometric continuation, **not** an integrated improvement to any of those
builds. Both relief variants remain rejected. Static enemies/HP/flags and supplied
movement do not establish damage, captures, score, survival, win rate or Arena CPU.
All observed helper work stays within unchanged limits; runtime cost is unchanged
because no runtime source was edited. Build-ID/static `npm run check` passes.
The diagnostic mask's extra predicate work is outside those helper counters and
must receive an explicit bound before any runtime adaptation.

Independent preflight corrected the witness's genuine-preparation, admission,
closure, work-key and identity checks before freezing/evaluation. The evaluator
and all prior inputs/results remain unchanged after the run. Only this checkpoint
changes in the repository; new scripts, pins, traces, reviews and exact commands
are retained in the existing
diagnostic packet (local record).
Independent post-run trace reconstruction confirms all107 observations, movement
transitions,3,360 outcomes and both contact/clock results. It accepts local
feasibility only; C1 contacts on the final allowed observation with no horizon slack.

**Next milestone:** use this witness to design one bounded dependency-aware staging
candidate in the existing five-member helper, with frozen parent/candidate cases,
failed/partial arrivals, foreign-healer and ranged-dependant adverse cases. Any
full native320 recovery must separately resolve the rejected relief controller's
missing-actor/emergency-priority risks and pass the original full-loop125 screen;
the witness does not authorize reinstating it. The fixed diagnostic budget is now
spent; no additional probe, runtime integration or native trial ran. Local follow-up
needs no new approval; a qualified live Test would require fresh authorization.

### Frozen witness experiment card (completed)

The necessary-condition diagnostic below already completed: 18 graphs in
0.294 seconds, result SHA256 `5b79a19d47bc0aac30afb8e6b8eac0f5fcb064ac023adb2d3a3f740ba8120eb5`.
Both northern arms have 469 relaxed admission cells with minimum independent
arrival 19 transitions; neither southern arm has a quiet admission region under
the declared role masks. The all-enemy optimistic contact bound is 9, so the
guard-only distance cannot establish impossibility. These are necessary bounds,
not supported joint routes or gameplay improvements.

Continue only the already-declared optional union-mask witness in the existing
evaluation packet. The hypothesis was that
unchanged parent `eddac479` staging and assault controllers can turn a retained
closed cohort into genuinely admitted four-melee same-focus contact by total
observation 125 with at least 5 of the original 48 active ticks remaining.
Fixed inputs remain C1 closure72/C2 closure75 and both four-point objectives;
input `2f926165`, original evaluator `2a4e681e`, and their full packet pins apply.
No runtime candidate files may change. Only new diagnostic witness/runner/results
and this checkpoint are in scope. Independently review and freeze the witness
before its single execution; record its exact command and hashes in the packet.
Command, from that diagnostic directory:
`python3.12 run-witness.py` (Node24 executable and digest are
recorded by the runner; source/input/evaluator hashes are frozen before execution).

Primary pass requires actual unchanged-controller admission/contact, not movement
or a lower bound. Safety independently checks original terrain, current vacancies,
unique destinations, move/stay support, stationary outsiders, quiet role exclusions,
observed handoff, work caps and unchanged clocks. Budget: one witness, four fixed
arms, at most 212 planner observations and 300 seconds; timeout/crash/unknown cannot
pass. No route tuning or deadline extension follows a failed witness. Source/input
preservation and independent review are acceptance gates. Native benefit and CPU
remain unknown; no live allowance, activation or Git publication is granted.

## Current diagnostic — staging feasibility before another policy

Hypothesis: the rejected relief variants' first closed cohorts can still reach
supported contact by total observation125 if staging avoids stationary ranged
support dependencies and foreign-healer support bands. Evidence: C1 stops at75,
C2 at79; both close at H2(81,51) with four supported melee, at observations72/75.
Unconstrained north contact already requires44 more moves, leaving only9/6 ticks.

Parent working build eddac479; C1 17636537 and C2 0abeb9aa remain REJECTED inputs,
not candidate keepers. No runtime candidate is authorized yet. Allowed edits:
the existing staging feasibility diagnostics and results,
plus this checkpoint. Frozen input hashes: input-pins.json; prior evaluator remains
2a4e681e, input2f926165, manifest a338e22a (full hashes in packet). New diagnostic
script will be independently reviewed and hashed before first execution.

Fixed arms: C1 firstClosed72 and C2 firstClosed75, each against BOTH enemy4-point
objectives. Outsiders, bodies, health, flags and terrain remain fixed. Horizon stays
125 total observations:53/50 future movement transitions respectively. No resetting
elapsed time at closure, no moving outsiders, no weakening support/clock gates.

First probe is a full100x100 necessary-condition graph calculation, not gameplay:
quiet healer paths exclude outside armed/injured range3, quiet melee paths exclude
foreign-healer range3; all exclude walls/swamps, occupied outsiders and threat margin
below8. Group members are mutually transparent only for this optimistic relaxation.
Separately compute optimistic terrain-only four-melee contact travel with distinct
vacant adjacent endpoint assignments, ignoring group support and threat envelopes
to obtain a true lower bound (not a deployable path). Do not impose quiet buffers
on contact cells or foreign-healer exclusion after active admission. Enumerate both
objective arms without favorable reranking. Runtime admission/strength is unchanged.

Primary eventual requirement remains actual unchanged-controller admitted supported
four-melee same-focus contact by125 with>=5 of48 active ticks remaining. Lower bounds
or range24 alone cannot pass. Diagnostic outcome: minimum required transitions and
reachable quiet admission region; if the optimistic lower bound exceeds remaining
horizon, reject that arm. Otherwise feasibility remains unknown until independently
validated joint witness and unchanged-controller continuation. Exhaustion/timeouts
are explicit unknown/failed probes, never a successful score or global impossibility.

Budget: one necessary-condition probe (at most10000 nodes per graph, at most32
graphs), optionally one joint witness probe only with a predeclared bounded method
supported by the first result. Each<=300seconds. Freeze scripts before execution;
record setup, subprocess and total time separately. Witness must preserve current
vacancies, unique adjacent steps, all independent move/stay support/closure outcomes,
stationary guards, observed handoff and original48/5 clocks. Stop if evidence is
insufficient; do not revive rejected relief or stack a staging fix on speculation.
No native trial, activation, supervisor change, dependency or Git publication.

Optional witness is predeclared in the packet: one conservative union-mask route
using the unchanged staging helper, followed by genuine unchanged assault
admission/continuation on real terrain, for all four arms. A mask miss is not
global infeasibility. Actual focus bounds consider every living enemy, so a
nominal guard alone cannot falsely rule out the original contact criterion.

Exact first command, after script review/freeze (diagnostic directory cwd):
`python3.12 run-diagnostic.py`.

## Mixed-support relief screen complete — both variants rejected

Reproduced the native320 formation stall from **dc727b5d** against zGeneral45;
parent working source **eddac479**. Under the frozen125-observation local screen,
parent never assembled or contacted the enemy. Relief variant **17636537** closed
the five-unit cohort at72; far-side variant **0abeb9aa** at75. **Neither admitted
an assault or reached supported contact.** Active assault time was0 in all three.

Independent evaluator/source review confirms the integration failure: later
staging crosses stationary ranged-guard dependency and other-healer support bands.
The force stops again. More movement is not the declared improvement. Both source
snapshots, failed results and exact commands are retained in the
experiment packet (local record).

Parent and variant1 each passed safety in six fixed125-observation cases;
variant2 passed primary-case safety, with five adverse cases **not reached** after
primary rejection. Focused generated tests passed6/6 and8/8 respectively; builds
verified. Full regression/static qualification was not run for rejected variants.
Review also identified an untested missing-actor/emergency-priority risk in their
private relief state. No candidate was integrated or activated. All585 pinned
repository runtime/test/tool files and the frozen evaluator remain unchanged.
Native CPU and competitive benefit of these variants remain unknown; no live match
was run in this batch. Original deadlines and safety gates were never weakened.

**Next milestone:** establish whether quiet five-unit staging has a support-safe
route around both stationary dependency bands before implementing another policy.
Use the retained failure states, fixed125-observation contact criterion and48/5
clocks. Local diagnosis needs no new approval; a future native Test still needs a
concrete qualified build and fresh authorization. Batch stopped after two failed
variants rather than stacking a downstream fix.

### Pre-edit experiment card and recorded refinement


Hypothesis: native match replay-ref-130/tick320 is stalled because all
healers support ranged dependants. A bounded relief handoff can cover the stationary
ranged flag guard with another healer, then peel the freed healer+melee away under
observed support, handing back to existing assembly. Preserve every dependant;
do not remove closure/range gates or extend assault clocks.

Parent working build **eddac479** (native Test **dc727b5d**); frozen source in the
existing native evaluation packet. Allowed candidate
files: isolated `src/strategy/flag-raid.js`, `src/strategy/group-travel-detour.js`,
new focused regression test; generated build ID only. No repo runtime changes
until frozen evaluation and independent review pass. No config flag changes.

Primary requirement, declared before probing: within **125 total observations**
from native320, four melee have simultaneous current range1 to the SAME admitted
assault focus, with >=5 active ticks remaining on the unchanged48-tick clock and
all support gates passing. Closure by90 is a secondary preparation measure;
advancement alone cannot pass. No combat engine: fixed enemies/HP/flag ownership,
supplied all/none/alternating arrivals, and synthetic validated idle319 bootstrap.
Safety: all independent move/stay support outcomes, plain current-vacant moves,
unique destinations, prior owners and stationary flag holder, existing work caps,
health/pressure/dependency guards, original48/5 clocks and disabled equivalence.

Fixed cases: native all-arrive, no-arrivals, alternating-arrivals, relocated/injured existing
ranged dependant, enemy pressure, disabled feature. Evaluator owner is independent
`strategy`; runtime candidate owner is `movement_review`; root selects/reviews.
Exact evaluator/input hashes and command will be frozen in packet evaluator manifest
and this card BEFORE any runtime candidate edit. Native input hashes are already
recorded in `native-input-pins.json`. Parent is reproduced first. A separate setup
feasibility oracle is bounded to100,000 configurations/300seconds; it does not
count as strategic progress or change the frozen evaluator.

Budget: <=3 policy variants; each probe <=300seconds wall time, timeout=failed;
record setup and probe elapsed separately, retain failed source/logs. Stop on failed
primary or unsafe evidence and revisit hypothesis instead of loosening tests.
Only a measured, independently reviewed local keeper may be integrated disabled.
No live match allowance remains; no client/supervisor/publication actions.


Frozen before candidate edits: `input.json` SHA256`2f926165c0b1bcc6ef1d219ec034342a6f4a4366086755e5833408981e572be2`, `evaluate.mjs` SHA256`2a4e681ef573e71b782569c4206bab738d15d8ccd3fe6a4b127f197e378aecc6`, `evaluator-manifest.json` SHA256`a338e22a583cf273d3816f499b950d9b2eefec48264fde5b996a6c403dd65429`.
Exact command (packet cwd): `python3.12 run-probe.py parent/src primary parent-primary`; actual first candidate used `candidate-1-frozen/src primary candidate-1-primary`. Six cases and125-observation horizon are fixed in `EVALUATOR.md`. Setup383.805seconds is reported separately from probes.

Candidate1 **17636537 rejected**: all six fixed cases pass safety, primary contact
not reached in125 observations. Closure72 and196 proposed moves do not pass.
At75, staged melee1 re-enters the held relief healer's range3; unchanged ownership
exclusion then stops the group. Full source/logs retained in candidate-1-frozen.

Candidate2 hypothesis (declared before edit): change only relief rendezvous geometry,
settling the receiving healer on the ranged guard's side away from the waiting
melee before handoff. This may keep the later staging corridor outside its support
range. Use generic observed geometry, existing boundedfield/currentsupport, no map
IDs or weaker ownership checks. Same frozen metric/cases/input/horizon/safety. Copy
candidate1 to preserve rejection evidence. Stop after candidate2 if primary fails;
do not stack a downstream staging fix or extend deadline.

## Rendezvous native Test complete — defeat, mixed formation still stalls

The approved **dc727b5d** Test against **zGeneral v45** ended in **Defeat at1950**
(match replay-ref-130). Valid evidence covers450 unique ticks:1–400 and
1900–1949;401–1899 remains unknown. Ordinary sampled Arena CPU peaks57.727488ms,
below80ms; firsttick56.148061ms passes its separate limit. One PLAY, zero retries.

The selected windows contain **zero rendezvous/regroup/assault and zero attack/heal
calls**. Four friendly flags yield12 income versus the enemy's three yielding13;
14 units on each side survive. Last movement proposal142; all friendlies hold in
143–400 and1900–1949. At320 every healer supports ranged dependants, so the
melee-only donor/receiver correction is ineligible. The mechanism was unexercised;
this is no competitive improvement. Numerical terminal score is not retained.

Previous **df1abffd** also lost to the same opponent/code with income12–13, but on
map089dfe37/player2 versus this run's mapa5b06e7f/player1. Match lengths and CPU
are not paired comparisons. Working **eddac479** remains disabled.

Original client selection and53 source bytes/modes restored;68 inactive staging
bytes/modes and585 repository files verified. Session closed, lease free. No
runtime/evaluator source changed; unchanged sealed qualification reused. Independent
review and movement diagnosis accompany the execution packet (local record).

**Next milestone:** reproduce native320 mixed ranged/melee healer dependencies
locally and evaluate support-preserving assembly, with frozen cases and current
safety/clock limits. Do not remove dependency guards to force admission. Local
work is authorized; this one-Test allowance is exhausted. Another native Test or
production activation requires its own concrete approval.

## Rendezvous qualification complete — one native Test proposed

Working **eddac479** remains disabled. Its isolated Test profile **dc727b5d** is
now locally qualified; only four intended flags and the generated build ID differ.
This closes the review gap for the supported-melee formation fix motivated by the
idle healthy army in the last native defeat. No gameplay source changed this run.

The old reviewer rejected both valid rendezvous arms. Revision 2 accepts both,
with **46/46 full collector cases passing: 14 valid streams and 32 exact tick/label
fault rejections**. Positive coverage is 5,600 unique generated observations;
overlapping tails add no independent sample. Source/profile controls (7), proposal
structure controls (3), focused records and independent source review pass.

Independent review rejected revision 1 despite its 46 passing collector cases:
a forged ordinary regroup could bypass an eligible pinned rendezvous at tick 157.
The three-line correction rejects the identical input with no certified movers.
Both revisions and their results are retained. One supplemental occupancy fixture
had a wrong expected label; its failure and separately corrected comparison remain.
Two auditor variants, zero gameplay variants; frozen inputs and safety gates unchanged.

All 585 intake runtime/test/tool files and HEAD are preserved. No client, match,
activation, installed supervisor edit, dependency or Git publication occurred.
No runtime CPU cost was added. Generated observations use supplied movement and
fixed enemies/HP/owners; native CPU, combat outcomes and competitive benefit remain
**unknown**. Missing preceding rendezvous context fails closed.

**Next milestone:** approve one normal basic Test of dc727b5d, at most 90 minutes,
one attempted PLAY, zero retries/replacements, with verified source/mode/client
restoration. Measure real formation/contact, income/captures, casualties, Arena CPU
and terminal result. All previous live allowances are consumed; no new one is
implied by this qualification. Stop local tuning until that new evidence exists.

Commands, frozen card, both attempts, receipts and independent review (local record).
Concrete unapproved Test proposal (local record).

## Supported subgroup rendezvous — local improvement accepted, disabled

Working **eddac479** fixes the supported-melee partition reproduced from native
match replay-ref-027/tick320 (df1abffd, player2, map089dfe37,
zGeneral45/code replay-ref-113). Parentbc950929 made zero moves in125
counterfactual observations. Candidate forms a closed five-member cohort at37,
progresses five cells AFTER assembly by43, and reaches four-melee attack range
at64, with25 of the original48 assault ticks remaining. Assault starts at41;
contact uses64 total observations and23 elapsed active ticks. No combat is resolved.

The donor subgroup preserves healing through every move/stay outcome, holds
attackers once receiver coverage is observed, then separates the donor healer.
A small validated donor/receiver/goal binding prevents role switching; existing
assembly, admission,48/5 clocks, movement execution and disabled gates remain.

Two variants were screened. First4f2c75b2 passed the local metric but review
required terminal diagnostic cleanup and the existing remaining-match feasibility
bound. Successoreddac479 retains identical six-case traces and fixes the late-match
regression. **22 focused checks and736 existing checks pass**, including actual
runTick/failed arrivals;15 focused checks fail against preservedparent. Build and
project syntax checks pass. Independent evaluator/source review accepted local use.

All six cases pass safety. Added ranged dependency/disabled traces match parent;
failed arrivals start no assault. Alternating arrivals assemble at70, missing the
60-observation target: safe, but slower under failures. Field peaks1190 cells,
841 nodes,48 support comparisons and393 selection comparisons fit existing limits;
this adds idle-tick work versus parent. Native CPU and competitive benefit remain
unknown. Exact terrain/static enemy positions, fixed HP/owners and synthetic idle319
history are local diagnostic assumptions, not an Arena simulation or unseen set.

**Next milestone:** qualify the exact successor source and its new rendezvous
record with the existing collector, then seek one bounded normal Test with verified
restoration. Measure real formation/contact, captures/income, casualties, Arena CPU
and terminal result; use paired conditions where feasible. No new match allowance
is available. Further policy tuning is not justified by this static case alone.
Source, rejected/superseded variant, frozen card/hashes, commands and elapsed times:
experiment packet (local record). No activation, client use, dependency, commit,
push, supervisor change or evidence deletion occurred.

## Approved coordination Test — defeat; assault formation now the priority

Frozen **df1abffd** lost at **1892**, score **21,356–24,091**, income **12–13**,
against zGeneral45/code replay-ref-113. Match replay-ref-027 used
player2/map089dfe37. Previous b97eb610 used player1/mapa1137cf8, so these single
samples are unmatched and do not establish a win-rate change.

All450 selected observations (1–400,1842–1891) and their source/opponent/map/result
audits pass. **Zero assault/regroup observations: the new guard was unexercised.**
There were3 ranged attack calls and30 healing calls in the opening only. Last
sample:14 friendly/13 enemy, all healthy; survival advantage still lost on income.
Ticks401–1841 remain unknown. Ordinary CPU max64.87ms (middle15.10,tail4.49), with
no observed80ms breach; first49.31ms. No native benefit of the guard is established.

Tick320 is the clean failure witness: all14 movement decisions hold without
evasion/quartet ownership. Army/healer positions are unchanged257–400. Existing
healer dependencies split healthy melee units into ineligible assembly groups.

**Next bounded task:** reproduce that exact support partition, determine whether
a supported subgroup rendezvous/handoff is feasible, then screen five-member
closed assembly and objective progress before assault admission.
Preserve outside support, emergency escape, income and original48/5 clocks. Use
exact formation/terrain evidence; do not weaken eligibility or rerun this build
without a new hypothesis. See the packet's independent tactical diagnosis.

One PLAY,zero retries; allowance consumed. Original53 andinactive68 files restored
including modes; original client selection verified, session closed and lease free.
Repository runtime/tests/tools unchanged. Independent evidence/restoration review
passed. Result, exact commands and next task (local record).


## Coordination correction — qualified; approved Test completed above

Frozen Test **df1abffd** is qualified; working **bc950929** remains disabled and
unchanged. The previous b97eb610 Test lost after ordinary travel cancelled assault
assembly. This run closes the collector's same-frame support-intrusion audit gap
and qualifies the already accepted correction, with no additional gameplay policy.

**12 positive collectors accept;25 faults reject with intended reasons**, across
4,800 exact-source generated frames. The old reviewer accepts all three final-frame
intrusion faults; the successor rejects3/3 without future observations.22 direct
and12 full-frame controls,7 source/profile controls and3 plan checks pass.
Independent source, behavior, harness and integration review found no blocker.

The first full batch timed out at300s after32 completed cases. Two interrupted and
three unreached cases passed in a separate five-case batch using identical inputs,
evaluator and per-case limits; the failed batch and setup faults remain retained.
Source/input/helper hashes, unchanged repository runtime/tools/tests, staging bytes
and modes,407 completed-case subprocesses and zero resume subprocesses verify.

This is **local correctness/qualification evidence**, not improved native combat,
capture, score or CPU. Healer approach toward a stationary outsider remains an
explicit limitation. No client, match, source selection or production activation
occurred; every prior live allowance is consumed.

**Historical request, now approved and consumed:** one-Test request (local record)
(90 minutes,one attempted start,zero retries,verified restoration). Measure actual
assembly/contact, captures/income, casualties, native CPU and terminal result.
No further strategy variants are justified before that evidence.
Commands, retained failures and review (local record).

## Assault travel coordination — local correction accepted, disabled

Working **bc950929** prevents quiet ordinary travel from introducing an outside
support dependent into an active assault healer's current/proposed range3 area.
Emergency evasion, healthy scout travel, original support closure and48/5 clocks
remain unchanged. Only `flag-raid.js` and the generated build ID changed at runtime.
The native motivation is the b97eb610 cancellation at165 described below.

One candidate passed the frozen50-observation comparison: parent73353f55 had five
intrusions and four-melee attack opportunities in3/8 orientations; candidate has
**zero intrusions and contact in8/8**, at28–29 with21–22 active ticks remaining.
The three original successes are unchanged. These are invented actual-loop cases
with supplied movement/ownership and static enemies/HP, not exact native164 replay,
resolved damage, capture, score improvement or native CPU measurements.

**598 checks pass**:581 affected and17 focused; ten focused checks fail on the
preserved parent. Build/root and whitespace checks pass. Independent movement,
combat and testing reviews accept the scoped correction. Adverse-fixture setup
failures were corrected and retained; the primary evaluator never changed. No second
strategy variant was needed. One bounded friendly scan and at most two range
comparisons per existing ordinary step candidate add no search or movement pass.

The healer moving toward a stationary outsider remains a separate limitation.
All experiment flags remain off; previous native approval is consumed. No client,
match, source selection, supervisor, dependency, commit or push action occurred.
**Next:** exact-source qualification of this combined correction using the existing
isolated collector procedure, then a concrete bounded native Test request. Require
actual assembly/contact, captures/income, casualties, native CPU and terminal result;
do not infer competitive benefit from the generated contact gain.
Experiment card, commands, results and review (local record).

## Approved prepared-assault Test — defeat, coordination failure identified

The approved single normal Test of **b97eb610** finished **Defeat at tick 1917**, score
**21,871–23,972**, against zGeneral v45 / code replay-ref-113. Match
replay-ref-026 used player1 / map a1137cf8. The prior 908aa33b loss used
player2 / map e2a12b72: same opponent code, different map/side, so this is an unmatched
single-game diagnostic, not evidence of improvement or regression in win rate.

The exact build passed all three selected-window audits: 450 observations covering
1–400 and 1867–1916; 401–1866 remains unknown. No attack/heal calls or HP loss were
observed in those windows; both armies still had 14 units in the final sample.
Final income was 12–13 despite holding four flags. Ordinary Arena CPU peaked at 38.84 ms
(first tick 48.45 ms), below the 80 ms stop in observed ticks only.

Remote assembly 151–152 admitted the five-member assault at 153. All 12 active ticks
153–164 remained in assembly; it finished at 165 with `capability-or-support`, before
contact. Independent diagnosis found healthy ordinary-travel ranged3 stepped from
(67,27) to (68,28), entering range3 of assault healer3 (67,31). This introduced an
outside support dependent and invalidated the group's closure while melee3 was
still 12 cells away. The candidate's prepared approach/contact branches were not
exercised. This is valid failure evidence, not a successful strategy qualification.

**Next bounded task:** reproduce that tick 164 coordination conflict in the existing
loop fixture, then screen preventing quiet ordinary travel from entering an active
assault healer's support area. Preserve emergency evasion, support closure, original
clocks and the single-attempt rule. Require continued legal assembly/contact and
income-retention controls; do not weaken support checks or extend the deadline.

The one-match allowance is consumed: one PLAY, zero retries. Original client selection
and all 53 original / 68 inactive workspace files were restored including modes; the
session is closed and lease released. Working 73353f55 and all experiment gates stay
unchanged/disabled. Independent result/restoration review passed. No runtime edit,
commit, push or supervisor change. Result, commands and handoff (local record).

## Prepared assault — qualified for one native Test

Frozen Test build **b97eb610** is locally qualified. Working **73353f55** remains
unchanged and disabled; only the four intended raid/local-group/detour/assault flags
and generated build ID differ in the isolated Test copy. No source was selected in
the client, and no game, supervisor change, commit or push occurred.

The isolated reviewer now checks remote assembly, five-member quiet staging,
approach gathering and observed handoff, contact alignment, and original 48/5 clocks.
**Nine positive full collectors accept; 22 deliberate faults reject with their
intended reasons**, over 3,600 exact-build generated frames. All 31 cases execute
11 real local collector subprocesses and zero on resume. Source/input/helper pins,
inactive staging bytes/modes and unchanged repository runtime/tools/tests verify.
Independent review accepted the result. Original installed auditors stay unchanged.

Two evaluator revisions were used. Retained initial failures exposed omitted-versus-
null harness assertions; independent review also fixed a nullable prior-marker bug.
Runtime, positive inputs, horizon and acceptance criteria stayed fixed. No strategy
variant was added. Local contact gains remain the preceding experiment's evidence;
these collector results establish review compatibility, not combat, capture, native
CPU headroom or improved win rate.

**Historical qualification request: approved and consumed in the Test above.**
It covered one normal Test,90minutes,zero retries and verified restoration of
source bytes/modes and original client selection. It grants no further attempt.
No more local fixtures are needed absent a specific new defect or changed source.
Concrete request (local record) · qualification, commands and handoff (local record).

## Quiet preparation reaches contact with time to fight

Working **73353f55** uses the existing quiet staging field to prepare an assembled
five-unit group before its distant assault. Nearby assembly remains compatible;
other-healer support, higher-priority owners and the original safety/work limits
are preserved. The assault still lasts48 ticks, starting only on observed readiness.

On pinned215 geometry, parent7ce34c6f admits66 and expires114 without contact.
Candidate prepares through92, admits93 and reaches **all four melee contacts at121,
with20 active ticks remaining** (expiry141). The fixed125-observation screen passes.
Enemies, HP and flags are frozen and friendly arrivals supplied: this proves a
contact opportunity, not damage, capture, a win or native CPU performance.

All three probe slots were used: V1 rejected for competing-healer selection;
V2 passed; V3 retained nearby assembly compatibility with the same result.
**1160 generated checks plus build/root checks pass;15 new regressions fail on
parent.** Independent review confirms support/work bounds and48 unchanged nearby
scenarios. Total preparation work rises; native CPU remains unknown. All gates
remain disabled, and unrelated work/evidence is preserved.

**Next:** qualify this exact combined candidate through the existing isolated
audits/collectors, including five-member staging and inherited approach gathering.
Then prepare a fresh bounded Test request measuring actual combat, capture/income,
casualties, CPU and terminal result. No live decision is requested yet; previous
allowances are consumed. Tested908aa33b and deferred66fdd927 remain unchanged.
Experiment card, rejected variants, exact validation and handoff (local record).

## Research workflow adapted from the local autoresearch example

Adopted fixed comparisons, small candidate changes, finite probe budgets and
explicit keep/reject records in the existing
[development prompt](../prompt/auto_develop_2.md#bounded-research-protocol).
No training code, dependency, runner, supervisor or runtime behavior was added.
The example README declares MIT, but this local snapshot has no standalone
license notice; this adaptation uses workflow ideas and copies no Python code.
Its README also contradicts its import-time macOS/MPS requirement, and reports
zero non-CUDA memory with an H100-based utilization figure, so those performance
numbers are unsuitable for our Mac/Arena evaluation.

The completed experiment above used **quiet preparation before the assault**,
with this original comparison fixed before candidate editing:

| Item | Declared comparison |
| --- | --- |
| Parent | Working7ce34c6f; pin full runtime/evaluator/input hashes in the existing task packet |
| Inputs | Previously scoped215 geometry/map and existing continuation; static enemies/HP/flags, supplied friendly moves; source access still follows the router |
| Primary metric | Earliest observation at which all four melee are adjacent to the selected focus during active assault; `not reached` is failure |
| Screening criterion | Contact within the existing125-observation continuation horizon, at least5 active ticks remaining on the unchanged48-tick clock; report total preparation time too |
| Safety gates | Original support/health/ownership/income-retention rules, work caps, partial-arrival cases and existing diagonal/cardinal controls |
| Budget | At most3 isolated candidate probes in the next cycle, each capped at5 minutes; retain all results |
| Current baseline | No contact, admission66, expiry114, healer(73,10); the18/20 generated contact suite is a separate regression comparison |

The five-tick remainder is a provisional **screening threshold**, not a combat or
capture guarantee. The three candidate outcomes are recorded above.
The evaluator and inputs stayed frozen; any necessary metric extraction change
must first be checked and used for both parent and candidate. Failed candidates
remain recorded in the existing timing packet; a new run records its own pinned
comparison there or in its linked successor. Live evidence is still required to
claim better match performance. No new live authorization follows from this review.
Pinned baseline card and adaptation review (local record).

## Diagonal contact corrected; long approach remains the next obstacle

Working **7ce34c6f** fixes a generated combat-positioning defect: a diagonal healer
stop supported only three melee attack cells, permanently blocking the fourth
attacker. The healer can now take a safe lateral step at the same range3 while
contact is incomplete. Exposure, injured direct-heal access, all independent
movement outcomes and the original deadline remain guarded. All gates stay off.

**Generated four-contact opportunities improve8/20 →18/20**, fixing all10 diagonal
cases with unchanged cardinal results. All32 delayed/partial-arrival probes recover.
**521 affected tests and build/root checks pass;11 new regressions fail on parent.**
Independent movement, combat/strategy and performance reviews support the narrow
correction. No native CPU, damage, capture or win improvement is established.

The retained215 continuation still expires114 without contact (healer73,10),
unchanged from0eecce4a. Timing bounds show the long approach leaves insufficient
combat time even with idealized movement. Healer-first ordering, earlier gathering,
and delayed admission were tested separately and rejected as standalone solutions.

**Next:** test bounded quiet preparation nearer the objective before spending the
assault attempt; require four-contact with usable time remaining on the pinned map,
plus support/safety and existing income-retention controls. Do not widen the clock
or launch the known noncontact continuation. Combined exact-source qualification
must precede any new bounded Test request; inherited `approach-gather` remains
unqualified. Tested908aa33b and deferred66fdd927 are unchanged. No match, activation,
supervisor change, commit, push or evidence deletion occurred.
Evidence, exact commands and evaluation procedure (local record).

## Quiet approach stall corrected; travel timing remains unresolved

Three independent agents reviewed movement/architecture, testing/performance and
opponent/combat/research priorities. They supported the existing gathering work;
extending its counterfactual exposed a second stall before any new live trial.

Working **0eecce4a** gathers edge melee within current support after a quiet stall,
then holds compact weapons until healer advancement is observed. The49-cell field,
validated per-position latch, original48-tick deadline and safety rules remain
bounded. Version1 merely undid gathering and was rejected; version2 fixes that
handoff. All experimental gates remain disabled.

On reviewed215 geometry with frozen enemies/HP/flags and supplied friendly arrivals,
parent168759da ends at healer(53,21),36 cells from target. Candidate reaches(73,10),
16 cells away, at the same deadline114. **Neither reaches contact or proves capture,
score recovery or a win.** The correction restores sustained movement only.

**1030 generated checks and build/root checks pass;46 of49 new regressions fail
on parent.** Independent128-case probes preserve support/work limits and find no
movement-geometry revisits for V2. Native CPU remains unmeasured. Source review
accepts this as an inactive experiment. No match, activation, supervisor change,
commit, push or evidence deletion occurred; unrelated edits are preserved.

**Next:** assess route/formation preparation against the existing attack deadline.
Do not extend the clock speculatively. The new `approach-gather` diagnostic remains
correctly rejected by the old partial audit; combined exact-source qualification
must follow any resulting correction before a new bounded Test request. The isolated
66fdd927 gathering-only preparation is deferred (800 generated frames/30 direct
controls, no full collectors). Tested frozen908aa33b remains unchanged.
Evidence, rejected iteration, independent reviews and commands (local record).

## Remote melee gathering corrected locally; successor qualification next

The latest loss exposed a clipped route, not a missing safe path. On retained215,
melee1 at(40,61) can reach healer1(52,22) safely only by detouring west beyond the
old rectangle. A complete71-step route reaches x17; the old field starts at x36.

Working **168759da** gives only the single remote member of five-member idle
preparation a fresh A* route under the existing1600-cell budget. It emits one step
only after finding a complete quiet route; the healer and three supported melee
hold. Recruitment uses that budget throughout the detour. Safety, actual assault
admission/clocks, quartet behavior and disabled gates remain unchanged.

With exact retained terrain and positions but frozen enemies/flags/HP and supplied
friendly arrivals, parentba7df79a remains idle for120 observations. The correction
makes64 movement steps and admits the original assault at observation66. This is
local preparation evidence, not a replayed match, capture, improved CPU or victory.
**981 generated checks pass**, including22 focused route checks and real-loop
barrier cases;12 initial regressions fail on the parent. Build/root checks pass.
Tested frozen908aa33b, old evidence and unrelated work are preserved. No activation,
match, supervisor change, commit or push occurred.

**Superseded by the continuation finding above:** the plan was to freeze and qualify
this exact successor's complete-route/one-step audit,
then prepare one bounded Test measuring gathering, assault, capture/retention,
income, casualties, CPU and terminal result. No user decision is needed for local
qualification; another match requires a concrete new allowance.
Diagnosis, code review, validation and evaluation procedure (local record).

## Corrected withdrawal Test completed: Defeat; disconnected assembly next

Approved frozen **908aa33b** lost at **1949 ticks** against **zGeneral v45**,
match `replay-ref-114`. UI and metadata agree. All450 selected frames
(1–400,1899–1948) pass the three full audits, including supported withdrawal
at183. Sampled CPU peaks at48.534605ms. No audit was weakened.

Regroup appears213 times: two planned frames and211 `disconnected` frames.
No assault appears in the selected windows. At400 and in the selected tail,
income remains12–13 with14 versus14 alive: our four3-point flags lose the
income contest to the enemy's5+4+4. Unselected401–1898 remains unknown.
Same opponent/code/side as34e1c568, different map; no controlled improvement
or winning effect is established.

**Follow-up completed above:** reproduced tick215's five-member disconnected assembly to identify
whether terrain, threat filtering or search-window bounds prevent gathering.
Melee1 remains at(40,61), far from healer1 at(52,22), at215 and400. Implement
and regress a bounded gathering correction only after establishing the cause;
measure legal displacement, maintained support and eventual assault admission.

Original client source and53 original/68 staging files restored by bytes/modes;
session closed and lease released. Working **ba7df79a** and frozen **908aa33b**
remain unchanged; existing working gates stay disabled. This one-Test approval
is consumed. No additional match, commit or push.
Result, retained evidence and next task (local record).

## Corrected withdrawal candidate qualified; one Test decision next

Frozen **908aa33b** contains only the withdrawal ownership correction and new
build ID relative to tested34e1c568. The unchanged audit is bound to that source.
All1,600 generated frames, four positive full collectors,13 rejecting fault
collectors,22 direct controls and three proposal checks pass; root/build checks
pass. The new witness covers quiet-member holds and fixed withdrawal clocks at
2–6 and151–155. Faults independently reject an ordinary army target and a quiet
member's step at151. Earlier fixture/harness failures remain retained.

Working **ba7df79a**, tested34e1c568 and existing gates are unchanged. No live
session, activation, retrieval, supervisor change, commit or push occurred.
Generated qualification does not establish scoring improvement or a win.

**Follow-up completed above:** the prepared **one normal Test,90 minutes,zero retries**
was approved and completed with verified source-byte/mode and client-selection
restoration; its allowance is consumed. The evaluation covered withdrawal correctness,
actual regroup/assault use, capture/income, casualties, CPU and terminal result.
No more generic fixture expansion is needed before evaluation absent a new defect.
Concrete request (local record).
Qualification and handoff (local record).

## Withdrawal ownership defect corrected locally

The latest Test exposed a real runtime conflict: supported withdrawal acquired
four members after the raid planner had copied its ownership map. Two quiet
members then received ordinary flag-travel steps instead of their required holds.
The final contest merge now updates ownership for both steps and holds, keeping
those members out of ordinary travel, melee support selection and regrouping.

Two mirrored regressions fail on the pre-fix planner; all353 affected generated
checks pass, including a new real-loop command check. Build/root checks pass.
Working **ba7df79a** keeps the existing gates disabled. Tested frozen **34e1c568**
and published Git main **ecf4b1b** are unchanged. No new match, activation,
supervisor change, commit or push. The original rejected middle audit is retained.

**Follow-up completed above:** a frozen successor with this one ownership correction
is qualified under the existing four-melee configuration and unchanged audit, and
one normal Test request is prepared. Verify withdrawal holds and army-target exclusion, plus actual
regroup/assault use, captured income, casualties, CPU and terminal result. The prior
allowance is consumed. No live benefit is proved, and this defect alone does not
explain the loss. Evidence, review and evaluation procedure (local record).

## Approved four-melee Test: Defeat; middle audit rejected

On 2026-11-08 the approved single Test of **34e1c568** lost at **1960 ticks**
against zGeneral v45, match `replay-ref-063`. UI and metadata agree.
Opening/tail audits pass; middle audit rejects tick251 withdrawal and army-target
eligibility. Two withdrawing ranged members also receive ordinary army targets.
The collector's invalid disposition is preserved; no audit was weakened or rerun.

The450 selected observations (1–400,1910–1959) contain no regroup/assault marker.
Tail remains14 versus14 alive and12 versus13 income. Unselected401–1909 is unknown.
Sampled CPU peaks at41.470611ms. Same opponent/code but different map from08121ae2;
no controlled improvement or winning effect is established. Six GETs, zero retries.

Original client source,53 original files and68 staging files restored by bytes/modes;
session closed and lease released. Working5a23bf6a/frozen34e1c568 unchanged.
**Local follow-up completed above:** reproduced and corrected the tick251
withdrawal/ordinary-travel ownership overlap. This Test allowance is consumed;
no further match authorized.
Result, evidence, restoration and handoff (local record).



## Four-melee candidate is ready for one Test decision

**2026-11-08 inspection:** working/frozen source still matches all 68 file hashes
per tree; the 32 review-helper and 36 assembly-audit pins, workflow/execution pins,
and inactive staging bytes/modes also match the prepared request. Build-ID and
whitespace checks pass. Existing generated qualification was not rerun. No new
source defect was established, no gameplay change was made, and no live action
was taken. The next task remains the one-Test decision below; this general
engineering request does not supply the missing match authorization.

The unfinished collector qualification is complete for frozen **34e1c568**.
The isolated successor verifies five-member regroup eligibility, preserved healer
support, field descent and work bounds; all existing source/map/birth/combat/CPU
checks remain. Per-window regroup metrics distinguish preparation from assault.
No gameplay, installed helper or supervisor change was made in this step.

1,200 generated frames, three positive full collectors, eleven rejecting fault
collectors, 22 direct controls and three plan checks pass; root/build checks pass.
The old checker rejects the five-member witness. Every collector runs eleven real
local subprocesses with only fetch replaced; resume runs none. Working **5a23bf6a**
and frozen **34e1c568** retain all 68 source hashes each. Working gates stay unchanged.
These checks establish collection compatibility, not capture, score recovery or wins.

**Next:** approve the prepared **one normal Test, 90 minutes, zero retries**, with
verified source-byte/mode and client-selection restoration. Prefer zGeneral45 if
normal controls offer it. Measure fourth-melee gathering, assault admission, actual
capture/retention/income, casualties, CPU and terminal result. Prior allowance is
consumed; this request is UNAPPROVED and no live session has been created. No generic
fixture expansion before this Test absent a specific defect or changed source.
Concrete request (local record).
Qualification and handoff (local record).

## Four-melee preparation closes the observed recruitment gap

The08121ae2 loss left three melee beside one healer and the fourth44 cells away.
Strength was sufficient on paper, but recruitment/clock checks correctly refused
the dispersed force. Quiet regrouping could gather only three. It now prepares
all four under the existing disabled assault gate, only while behind in income
and before an assault is spent. The same bounded quiet field preserves existing
support; attack admission, strength thresholds and48-tick clock remain unchanged.

From intact native400/1859 positions, fresh-start counterfactuals with supplied
movement and fixed enemies admit assault at observation37; the parent remains
idle for100. Snapshot303 still does not admit within100. No native win/contact or
capture is demonstrated, and the unobserved middle remains unknown.23 focused
checks and765 selected generated checks pass; ten focused policy checks fail on
the preserved parent. Root/build/whitespace checks pass. Working **5a23bf6a** keeps
all gates off; offline frozen candidate **34e1c568** is distinct from native08121ae2
and published main ecf4b1b. Prior work/evidence remain intact.

**Follow-up completed:** the five-member collector qualification is recorded above.
The next milestone is the prepared one-Test decision; the previous live allowance
is consumed. No further generic fixture expansion is needed before evaluation.
Diagnosis, patch, validation and evaluation procedure (local record).

## Approved assault Test completed: Defeat,1909 ticks

The user’s “do the next match” instruction authorized and consumed the prepared
one-Test allowance. Frozen **08121ae2** lost to **zGeneral v45** in match
`replay-ref-115`; native UI and metadata agree. The exact-source collector
accepted450 selected frames (1–400,1859–1908), with no issues and ordinary CPU
maximum39.67539ms. Seven GETs completed without retry. All14 own units remained
alive; the final selected window had four3-point flags (12 income), versus the
enemy’s vulnerability and two healing flags (13 income). Survival and flag count
were insufficient. No assault marker appeared in these windows;401–1858 is unknown.

Own side player2/map1f62aa989e9af2d5eaae8f775d88392eef7f59e0e30d36a052b0c4467b020a32.
The older48741035 loss used the same opponent/code but a different map, side and
configuration; this is not controlled A/B evidence or improved performance.
Terminal score was not collected. The session is closed: one attempt,zero retries,
original native selection restored,53 original and68 staging files verified with
modes,client lease released. Working930234ca and frozen08121ae2 each retain all68
file hashes. Working gates remain disabled; no ranked submission,commit or push.

**Next:** reproduce why assault admission declines the held4-point flags in the
selected late-game evidence, then correct a demonstrated feasibility/admission
failure if present. Prioritize breaking the12–13 income deficit. No further match
is authorized by the consumed allowance; no generic fixture expansion is needed.
Match evidence, restoration and handoff (local record).


## Frozen assault now passes the full local collector

The isolated08121ae2 reviewer now accepts two exact-source generated scenarios
through opening, middle, tail and healing review. Eight faulted collectors reject
CPU, clock, ownership, support, birth capability, strength, focus and withdrawal
trigger faults.800 frames, ten independent controls and three plan checks pass;
root/whitespace checks pass. Each collector runs11 real local subprocesses with
only fetch replaced; resume runs none. No match or performance improvement is proven.

The successor preserves ordinary raid/map/roster/tactics/CPU checks, adds bounded
five-member proof and source-bound phase metrics, and honors the candidate's
actual disabled ranged-focus/healing-redistribution settings. Ambiguous targets
or admissions hidden by sampling gaps reject. Private ranking/cache/branch state
remains source-attested. No installed supervisor/helper or gameplay change occurred.
Working930234ca and frozen08121ae2 retain all68 source-file hashes each; gates stay
off in working source. A dedicated staging copy avoids writing retained evidence.

**Historical proposal (consumed by the Test above):** approve the prepared **one normal Test,90 minutes,zero retries,
no ranked submission,verified restoration**. The request covers temporary source
selection/loading and bounded collection; it remains UNAPPROVED. No canonical
session/start is allocated. Restore staging bytes/modes and the actual pretrial
client selection separately. Selected windows are1–150,151–400 and final50
preterminal ticks; missing phases are unknown. Do not add generic fixtures before
this evaluation absent a new defect or changed source.
Concrete request (local record).
Qualification and handoff (local record).


## Assault review compatibility reproduced; partial record checks added

The unchanged pinned collector rejects frozen **08121ae2** at `audit-opening`
with `unknown-build`. This is an observed preparation blocker, not a failed match.
Eight real local subprocesses ran against a fixed generated fetch; no HTTP,
client or match action occurred. The source gate and its helpers remain unchanged.

`tools/assault-record-audit.js` now checks the separate five-member diagnostic's
owned movement, current roles, partial-arrival support, outside dependents,
work bounds and observed lifecycle clocks. It explicitly returns
`nativeAcceptance:false`: this partial checker does not replace exact source,
nominal birth roles, terrain, admission strength, combat/healing, CPU or the full
raid audit. Gaps remain unknown. No new acceptance path is registered.

22 generated unit checks pass.400 emitted frozen-source frames pass these partial
checks (30 active,5 withdrawal,1 terminal); six corrupted streams fail. Assembly
spans150/151, four attack calls occur176, and supplied HEAL loss180 triggers
withdrawal through184 and explicit fallback185. These observations are generated,
not engine-resolved damage or improved match performance. Root checks pass.
All68 working and68 frozen files retain their prior bytes; working930234ca and
frozen08121ae2 remain distinct. Existing dirty work and evidence are retained.

**Next local task:** complete an isolated exact-source successor of the pinned
full audit, integrating these checks with admission/birth-role/tactics and the
ordinary raid checks; qualify positive and faulted full collector runs. Do not
merely add08121ae2 to an allowlist or filter legacy issues. Then prepare the
one-Test/90-minute/zero-retry request with verified restoration. Live approval
remains absent; no new user decision is needed for the remaining local work.
Reproduction, validation and remaining work (local record).


## Evaluation coverage corrected; gameplay source unchanged

Read-only recheck confirms all68 working and68 frozen source files match the
qualified930234ca/08121ae2 receipts. The prior evaluation proposal overstated phase
coverage: the existing diagnostic workflow selects1–150,151–400 and the final50
preterminal ticks, not the complete match. For duration1892,401–1841 is unknown.
The revised proposal separates terminal outcome from observed strategic phases;
absence of assault exercise in selected windows alone cannot establish failure.
38 existing generated transport-window checks pass. Prior598 runtime and20 frozen
checks are reused by unchanged source hashes, not reported as new runs.

**Next local task:** qualify the exact five-member assault records through the
pinned canonical review path before reserving a Test. The engineering proposal
and runtime checks do not establish collector/audit compatibility; preserve
fail-closed audits if preparation rejects. No audit tooling or authorization was
changed. Live approval is still absent, and should be requested after this remaining
preparation is concrete. The unchanged proposed bound is one Test/90 minutes/zero
retries with verified source restoration; it is not an allocated allowance.
Coverage-corrected proposal (local record).
Readiness handoff (local record).

## Assault healer admission now includes injured outside allies

A focused review found that assault admission/continuation ignored nearby injured
scouts and healers, although withdrawal already treated them as dependents. The
same current-support predicate now covers all three phases. An injured living
outside ally within3 excludes that healer from fresh assault; a new dependent
under contact triggers existing withdrawal and holds the healer. Healthy scouts,
allies outside healing range and dead actors do not veto admission. Ordinary raid
fallback is unchanged and still does not guarantee support or survival.

Six regressions fail on parent1774dafa and pass after the fix; three controls pass
on both.598 generated checks,20 exact frozen-profile checks and root/build checks
pass. Working **930234ca**, frozen **08121ae2**. All working gates remain disabled;
no native damage, capture, improved score or win is established.

**Next:** the updated one-Test/90-minute/zero-retry evaluation proposal with verified
restoration remains **UNAPPROVED**. It supersedes the engineering proposal for
e4b4e2ba; that candidate and all prior evidence remain retained. No allowance or
canonical evaluation session has been created. Approval is required before live
activation/client/start; further local tests cannot establish match performance.
[Fix and limits](architecture/flag-raid-2026-10-28.md#assault-injured-outside-dependents--inactive-correction-2026-11-06).
Evaluation proposal (local record).
Verification/handoff (local record).

## Five-member assault integrated into the disabled raid controller

Historical integration checkpoint; its e4b4e2ba proposal is superseded above.

The assault now has a runtime caller, separate five-member state and exclusive
movement ownership through `flag-raid.js`, `loop.js` and the existing executor.
`raidConcentratedAssaultExperiment = false` requires raid/local-group/detour. It
gets one attempt only after fresh quartet rejection; established quartets keep
priority. Assembly explicitly owns all five holds/steps, and assault destinations
reserve before ordinary raid evasion/travel. No ordinary pursuit overrides them.

Withdrawal timeout or lost healer/support returns survivors to existing bounded
raid evasion/holds in the same movement pass. The spent assault cannot rearm until
a new match. This fallback does not certify survival or preserved group support.
Melee focus is passed only during assault; ordinary healing/defensive attacks remain.

589 generated checks pass, including55 new integration cases and111 assault cases;
root/build checks pass. Eight real-loop generated orientations issue four focused
attacks at28–29 from admission2/deadline50, then withdraw on supplied HEAL loss.
These shifted fixture ticks are not faster gameplay than the earlier start200
cases. Working build **1774dafa** replaces parent3c623fe2; main ecf4b1b and
native48741035 remain distinct. All gameplay switches remain at their prior values;
the new option is false. No native match, score improvement or win is established.

Frozen evaluation copy **e4b4e2ba**, outside the Arena source directory, passes11
additional exact-profile loop checks, including emitted build identity. Its four
raid/local/detour/assault options are enabled only in that isolated copy. The
working configuration remains disabled. The proposed allocation is **one Test,
90 minutes, zero retries, verified source restoration**, no ranked submission.
It remains **UNAPPROVED**, with no session/start allocation consumed.

**Next recommended milestone:** approve and prepare the canonical evaluation for
that frozen candidate, then measure admission, actual contact/damage, withdrawal,
casualties, four-point capture/retention, score and CPU. Bind opponent/code and
map/side; the old allowance is exhausted. No further generic fixture expansion is
needed before this evaluation. Recheck current guards and source pins before any
activation/client action; the engineering proposal itself grants no authority.
[Integration contract](architecture/flag-raid-2026-10-28.md#concentrated-assault--inactive-raid-integration-2026-11-06).
Verification and concrete evaluation procedure (local record).

## Assault attrition now retains bounded withdrawal ownership

The isolated five-member prototype previously dropped movement ownership under
contact damage and continued after reduced healing capacity. It now latches a
five-tick withdrawal on unsafe strength/HP, capability or healing loss, capture
under pressure, or the original assault deadline. Each step preserves support
under partial arrivals and injured direct/ranged healing bands; fatigue and
immobility hold. Recovery cannot rearm or extend the withdrawal clock. No new
enemy damage envelope may be entered. Blocked escape, lost support and timeout
are explicit failures, not survival claims.

111 focused plus422 existing checks pass (533); seven targeted regressions fail
against the saved parent prototype. Root/build checks pass. Runtime3c623fe2 and
all feature gates are byte-identical. Changes remain **test-only**, with no native
combat, capture, score recovery or win established.

**Follow-up completed above:** disabled raid handoff with exclusive five-member
movement ownership and explicit withdrawal failure/death handling.
Keep the original assault clock and separate withdrawal clock; do not widen the
old quartet schema blindly. Then freeze a candidate for separately authorized
native evaluation of damage, casualties, capture/retention and score recovery.
No user decision is needed for the local integration. The old live allowance is
exhausted. Five ticks is a provisional bound, not a proven escape budget.
[Withdrawal contract](architecture/flag-raid-2026-10-28.md#concentrated-assault-attrition-and-withdrawal--2026-11-06).
Verification/handoff (local record).

## Concentrated assault prototype reaches four-weapon contact locally

Implemented an isolated healer/four-melee candidate toward a guarded four-point
flag. It reuses shared assembly, support and execution. A small contact field fixes
the observed generated queue where three front units blocked the fourth. In eight
orientations, all four issue focused attacks at226–227 from start200/deadline248.
All32 partial-arrival outcomes retain range-three support. New pressure, inadequate
health reserve, role/support loss and expiry release the candidate.

55 focused plus422 existing checks pass; root/build checks pass. Working3c623fe2
adds five-member assembly and opt-in melee focus facilities. The assault policy
remains **test-only**, outside the live loop; all feature gates remain unchanged.
Parent366ceeed/native48741035/main ecf4b1b and existing dirty work are preserved.
No actual combat damage, capture, improved match performance or win is established.

**Follow-up completed above:** local attrition/body-part loss and supported
withdrawal checks. Disabled raid handoff remains next. The prototype's two-volley reserve is not a
survival proof; the test-only withdrawal is not yet a raid implementation.
No user decision is needed for local work. The prior live allowance is exhausted.
[Contract and limitations](architecture/flag-raid-2026-10-28.md#isolated-concentrated-melee-assault--2026-11-06).
Verification/handoff (local record).

## Scoring deadlock reproduced — larger coordinated force is required

All50 native48741035 tail diagnostics reproduce exactly, without terrain reads
or inferred gap frames. At either four-point flag, even the best three weapons
offer475.2 against a495 nominal threshold (517.5 after capture restores enemy
healing). Recruitment fixes cannot make the current quartet sufficient.
The new offline capacity report identifies four melee plus a healer as the
smallest force passing those arithmetic conditions; it does **not** qualify an
assault. Centre fails post-capture strength even with all available weapons.

**No gameplay improvement or win is claimed in this run.** Runtime366ceeed and
all disabled gates remain unchanged. The bounded completed change is a reusable
capacity screen and generated regression coverage. Next local milestone is one
coordinated four-point assault candidate, including support under partial moves,
damage/healing/retreat behavior and a recovery deadline based on scoring opportunity.
Its design must address mixed defenders and the four-member controller limit.
No new Test or approval is needed for that local work; the old live allowance is
exhausted. Do not repeat the same defensive candidate.
Validation:18 generated checks, exact50-frame rejection reproduction, CLI/syntax,
root check and whitespace check pass. Runtime/config bytes are preserved.
[Diagnosis and constraints](architecture/flag-raid-2026-10-28.md#scoring-stalemate-capacity-diagnosis--2026-11-06).
Reproduction and validation (local record).

## Approved candidate Test complete — defeat; scoring stalemate is next

Candidate48741035 lost to exact zGeneral45 at1892, **21425–24156**, player1,
map6ddad1b9. One attempt/zero retries; all450 selected frames pass full audits,
no acceptance issues, sampled ordinary CPU max53.57ms. Native outcome and metadata
agree. Original53 source bytes/modes and visible selection are restored; trial
inactive, session closed and client lease released. The allowance is exhausted.

Ordinary quiet defense ran41–52 and released53. **Healthy-neighbor exercise was
absent** in selected evidence, so this match is inconclusive for the new correction.
No promotion. Different map from native88c0fdbc/zGeneral45 prevents attributing
the smaller score deficit to this change. The401–1841 gap remains unknown.

The actionable weakness is a losing stationary allocation: all28 units were
unchanged and fully healthy throughout1842–1891, income12:13. We owned four
three-point flags; the enemy owned centre and both four-point flags. Every tail
frame reports `waiting-safe` / `no-supported-advantage`, with six recruitment and
three strength rejections. No attack/healing attempts occur in the450 reviewed
frames. Survival alone cannot turn this observed scoring deficit into a win.

**Next local task:** reproduce this exact tail's recruitment/strength decisions
and identify a bounded supported concentration or objective-selection correction
toward one four-point flag. Preserve combat safety; healthy survivors do not prove
safe contact. Do not repeat this Test or add another minor defense exception.
No user decision is needed for local diagnosis/implementation; no match remains
authorized. Runtime366ceeed and main ecf4b1b remain unchanged.
Result, limitations and handoff (local record).

## Healthy-neighbor correction qualified — one Test decision next

Candidate48741035 is qualified for the existing territory-defense correction.
Its only runtime difference from native88c0fdbc is the reviewed contest predicate
and build ID. Working366ceeed remains inactive; main ecf4b1b is unchanged.

Independent checks accept healthy buffered outside allies and reject injury,
fatigue, lost MOVE, pressure, movement during holds and renewed clocks.
1,200 generated frames,3 positive/9 fault collector pipelines,39 audit controls,
16 consumer checks,4 proposal checks and root check pass. Prior388 gameplay checks
are reused after543 input hashes match. The copied harness's last three fake IDs
were corrected; failed artifacts remain. No runtime/supervisor change or live action.

Generated candidate holds180–202 until deadline203; parent withdraws180. With
approaching pressure, the candidate releases183. The result reader requires actual
healthy-neighbor exercise, not just any quiet hold. Score and match benefit remain
unproven; synthetic CPU samples are not Arena timings.

**Next decision:** approve the prepared **one zGeneral45 Test /90 minutes /zero
retries**, including temporary isolated selection and verified source restoration.
No live allocation exists; the prospective plan is deliberately unstartable.
No further qualification loop is needed while pins remain unchanged.
Concrete request (local record).
Handoff and verification (local record).

## Territory withdrawal corrected locally — inactive build366ceeed

Native88c0fdbc against zGeneral45 withdrew its healthy ranged quartet at108
because another healthy ranged ally stood near its healer. Every defender and
that ally had a large threat buffer; the original defense deadline was139.
This occurred during the observed income collapse20:5→3:22 at91–149.

Ordinary quiet defense now tolerates such an outside armed ally only at full
health, with active MOVE, zero fatigue and margin>=8. It still owns exactly four
holds, keeps the deadline and releases on injury or pressure. Admission, attacks,
mixed/melee support closure and all disabled feature gates are unchanged.

Exact107 diagnostics reproduce unchanged; parent108 withdraws and successor108
holds. All388 selected regression checks and root check pass;10 of38 focused
cases detect the old behavior. No Arena CPU or match benefit is established.
Working366ceeed, saved parent7b415b53, frozen native88c0fdbc and main ecf4b1b
remain distinct. Prior work/evidence is preserved; no live action or Git write.

**Next:** independently qualify this exact neighbor predicate in a copied local
auditor, then freeze a candidate for one bounded Test against zGeneral45. The
previous live allocation is closed; a new concrete match request will need
approval after qualification. No decision is needed for that local preparation.
[Correction, verification and evaluation procedure](architecture/flag-raid-2026-10-28.md#healthy-neighbors-during-quiet-defense--inactive-correction-2026-11-06).
Detailed handoff (local record).


## Winning-build replication complete — three verified defeats, allocation closed

Unchanged88c0fdbc completed the approved fixed sample: **0 wins,3 losses,0 draws**,
three attempts/zero retries, all within the original90-minute window.

| Opponent | Tick | Score, own–enemy | Side / map prefix | Sampled max CPU |
| --- | --- | --- | --- | --- |
| Golden Eagle247 | 1713 | 16842–24046 | player2 / d780d0cc | 40.75ms |
| zGeneral45 | 1660 | 15549–24091 | player1 / 5309c9ce | 39.41ms |
| Golden Eagle247 | 1875 | 20878–24041 | player2 / ea64ecd3 | 43.08ms |

All1350 selected frames pass full exact-source audits; metadata agrees with native
terminal outcomes, exact opponent bindings hold and no acceptance issues remain.
Quiet-defense is observed92–95 in the first game and releases96; melee retention
is exercised in both Golden Eagle games. Prior Victory1811 remains outside this
sample. Different maps/sides and no parent arm mean no causal policy conclusion
or reliable win-rate estimate. Unknown middle-to-tail gaps remain explicit.

**Next local task:** reproduce zGeneral91–149 and diagnose territory recovery
after withdrawal108. Income collapses20:5→3:22; all14 own units are healthy in
the selected tail. Trace strength/recruitment/support/clock rejection reasons
before choosing a minimal correction; do not equate healthy survivors with safe
contact. This sample supports targeting scoring territory, not promotion.

The earlier UI interruption is fully recovered via the official exact-match link;
no replacement or retry. Original53 source bytes/modes and visible selection
restored; trial inactive, canonical currentnull, lease released, allocation closed.
All544 qualified runtime/test/tool inputs unchanged; no gameplay suite rerun,
ranked upload, promotion, supervisor change, commit or push.
No approval is needed for local diagnosis; further matches need a new decision.
Results, evidence limits and concrete next task (local record).

## Approved replication interrupted — one attempt, outcome unresolved

The exact winner88c0fdbc was run once against Golden Eagle247. Match
`replay-ref-116` completed at1713 in the native Test list. Reloading
before recording its terminal outcome cleared the temporary list; this was an
operator evidence-handling error. **No result or score is verified.** The sample
stops at one attempt/zero retries, zero accepted and one missing result. The
zGeneral45 and second Golden Eagle247 jobs were not started. Prior Victory stays
outside this sample; no new performance claim is made.

Original source selection and all53 bytes/modes are restored; isolated trial is
inactive. All544 qualified source/test/tool inputs are unchanged. Canonical
`golden01` remains unresolved with sourceRestored=true, and the client lease is
held: **stopped, not closed**. No collection, ranked upload, promotion or Git write.

**Next:** recover the terminal view of this existing exact match, then finish its
review and close the session. If unavailable, a reviewed negative disposition is
needed; do not retry, substitute matches, fabricate terminal evidence or reset the
allocation. Existing observation approval remains sufficient; the blocker is UI
recovery, not another match-approval request.
Exact recovery checkpoint (local record).

## Winning-build replication prepared — approval decision next

Keep native winner `88c0fdbc` fixed. One verified victory establishes that match,
but repeatability and performance against another opponent remain unknown.
The next sample is prepared in fixed order: **Golden Eagle247, zGeneral45,
Golden Eagle247**, maximum **three Test attempts /90 minutes /zero retries**.
Continue after any valid win/loss/draw; stop on failed start, invalid evidence,
CPU breach, changed opponent/pins, failed restoration or deadline. No promotion.

Seven local plan/binding/transition checks pass; all544 qualified runtime/test/tool
inputs are unchanged. The prospective plan has no authority/start/source and no
session was initialized. No gameplay change, client action or new match occurred.
Prior native Victory remains separate from the new sample's denominator.
Fresh opponent availability and source selection must be verified after approval.

**Decision needed:** approve the concrete replication request (local record).
Local verification and handoff (local record).

## Verified Test victory — quiet-defense candidate, allocation closed

**Candidate `88c0fdbc` won against Golden Eagle247 at tick1811**, score
**24,036–19,271** in the native terminal UI. Server metadata confirms Victory
for match`replay-ref-117`, player2/map`34198dbd`. Exact opponent
user/code/version and emitted build match; all450 selected frames1–150,
151–400 and1761–1810 pass the full audits. Sampled ordinary CPU peaks47.48ms.

Early observed territory income reached20:0 at89 and14:11 at112. Tail income
ends8:17; all14 units survive on each side, with one injured own healer. This is
a score victory. **No quiet-defense or melee-retention exercise was observed**
in the selected windows;401–1760 remains unknown. The prior parent95ddb9b1
Defeat1855 used a different map, so this is one verified win, not proof of the
latest correction's benefit or a win-rate improvement.

The approved run closes at **one attempt, zero retries**. Original source and
all53 file bytes/modes are restored; isolated candidate inactive, client lease
released. Working7b415b53, main ecf4b1b and all dirty runtime/test/tool changes
remain preserved. No ranked upload, promotion, supervisor change, commit or push.

**Next:** replicate this exact winning build in a small separately approved Test
sample before considering ranked activation. Keep map/side, outcomes and policy
exercise distinct; do not repeat under this closed allowance or change the build
solely because quiet-defense was absent. Result and handoff (local record).

## Quiet-defense qualification complete — one Test decision next

The existing scoring-territory correction now has an exact-source independent
qualification. Frozen candidate `88c0fdbc` may preserve four stationary ranged
holds under distant unfavorable reserve strength; full strength, support,
all-member margin8 and the original defense deadline remain audited. Working
`7b415b53` stays inactive; native-tested parent `95ddb9b1` and main `ecf4b1b`
remain distinct. No runtime or installed supervisor change in this qualification.

All **2,000 generated frames**, three positive collector pipelines, five intended
fault cases,31 audit controls,14 consumer checks, four plan checks,372 gameplay
regressions and root check pass. In supplied observations, candidate holds180–202
then expires203 while parent withdraws180; approaching pressure releases185.
Quiet-only rows after a gap earn no entry credit. These tests establish local
behavior and evidence acceptance, not retained native score, CPU benefit or wins.

**Next:** one candidate Test against freshly verified Golden Eagle247, maximum
90 minutes, one attempted start, zero retries, original-source restoration and
selected opening/middle/tail review. This is a new explicit approval decision;
the prior retention allocation is closed. No parent attempt or promotion is
included. Measure actual occupied territory/income, pressure release, casualties,
CPU and terminal result. Do not repeat blindly if this branch is unobserved.
Concrete request (local record) ·
Qualification and handoff (local record).

## Quiet ranged defense corrected locally — inactive

Working build `7b415b53` separates waiting safely from admitting combat. A healthy,
supported ranged quartet already defending an owned flag may keep four holds
despite unfavorable reserve strength while every member's weapon-and-mobility
margin is at least8. It must be local to the flag, have no fatigue or outside
weapon sharing its healer, and remain inside its original48-tick defense budget.
Crossing the danger buffer still rejects unfavorable contact. No movement,
fresh admission, extra defense time or mixed/melee exception is granted.

Native104–105 reproduction (`95ddb9b1`, Golden Eagle247, player2/mapd1c02a47)
matches the original104 diagnostic and reproduces withdrawal105. The enemy was
16 cells from the flag but15 from a member, correctly entering the conservative
strength screen. Current105 now returns four `quiet-defense` holds with the same
deadline126 and full unfavorable strength118.8:240. This deliberately narrows
the old immediate-withdrawal policy; it does not prove that fighting was safe.

All **372 selected generated checks** and root check pass. Twelve new expectations
fail against the saved parent. Actual-loop coverage verifies four owned holds,
then ordinary escape at the unsafe boundary. The new hold adds no terrain query,
neighbor search or support-pair enumeration. No new match, native CPU measurement,
score improvement or victory is established. Supplied21-tick stationary holds
are a clock check, not a predicted continuation of the native match.

**Next:** qualify an isolated exact-source auditor for `quiet-defense`, including
full strength reporting, four hold decisions, all-member margin, support and old
deadline checks, then prepare one bounded Test measuring actual occupied territory,
income, release and terminal result. The existing frozen95ddb9b1 auditor cannot
qualify this successor. No user decision is needed for that local qualification;
live evaluation will need a new concrete approval. Main`ecf4b1b`, config/gates,
supervisor and retained native evidence remain unchanged; no commit or push.
Implementation, comparison and evaluation procedure (local record).

## Retention Test closed — defeat, no observed retention handoff

User-approved candidate `95ddb9b1` lost at1855 against Golden Eagle247,
player2/mapd1c02a47, match`replay-ref-118`. All450 selected frames
(1–150,151–400,1805–1854) pass the full audits and exact opponent/build binding;
ordinary sampled CPU max45.55ms. Retention observations/handoffs are zero, so the
approved stop condition closes this allocation after **one Test, zero retries**.
Parent `68edba42` was not started. Its earlier Defeat1784 used a different map;
this is not evidence of improvement or regression.

The local melee group supported a four-point recapture observed354, with income
6:19→10:15. It guarded through400; its old defense deadline402 falls in the
unobserved gap. No retention handoff or continuity is inferred. Tail income is
9:16 with14 survivors on each side. Selected diagnostics contain movement but
no attack/heal attempts; two units are injured in the tail, so combat in the
401–1804 gap remains unknown.

**Next local task:** reproduce the ranged quartet's `unfavourable-strength`
withdrawal at105 from the other four-point flag. At104 it was guarding with
deadline126; at105 all four members were healthy and the nearest enemy was16
cells from the flag. Determine whether this is justified by reachable threats
or an overly broad strength comparison before changing it. Preserve genuine
pressure/support release checks; compare104–105 outputs against exact native
inputs and test dangerous controls. This targets loss of scoring territory;
another blind retention Test is not the next step. No new approval is needed
for this local investigation; a future live Test needs its own bounded request.

Original source selection and all53 original files/modes are restored, both
isolated profiles inactive, client lease released. Working `744e8b9b`, main
`ecf4b1b`, runtime/tests/tools and gates are unchanged. All729 pre-run root files
were byte-identical before these two checkpoint edits. No ranked upload,
supervisor change, commit, push or evidence deletion occurred.
Native results and handoff (local record).

## Retention qualification complete — bounded Test decision next

Frozen enabled `95ddb9b1` is qualified against native-tested parent `68edba42`.
Working inactive `744e8b9b`, main `ecf4b1b`, runtime/tests/tools and feature gates
are unchanged. Only the isolated auditor, generated evidence and checkpoints
changed in this run; no supervisor or live action occurred.

All2,400 generated frames/lifecycles, two positive collector pipelines, three
rejected fault pipelines,38 audit/source controls,10 consumer controls and seven
proposal checks pass. The prior562 gameplay checks are reused through verified
bytes. In supplied three-/five-point scenarios, candidate retains220–400 while
parent withdraws220. The accepted consumer credits181 retention observations and
an observed expiry handoff; isolated observations after gaps earn no handoff.
These are generated effects, not native retention, CPU or win evidence.

**Next decision:** approve the prepared candidate-first comparison: at most two
Tests against freshly verified Golden Eagle247, one shared90-minute window,
zero retries, parent only after valid exercised candidate Defeat, and verified
original-source restoration. Stop on win/draw, invalid or missing exercise,
uncertain start, identity change, restoration failure or deadline. No allocation
exists; prior closed approvals are not reused. Local qualification is finished.
Concrete request (local record) ·
Qualification and handoff (local record).

## Captured scoring lead retained — local correction complete, inactive

Working build `744e8b9b` addresses the native `68edba42` quartet's automatic
withdrawal at242 after capture194 improved income10:15→13:12. An occupied,
supported melee defense can now hold after its48-tick defense expires, checked
every tick. It requires a strict income lead that enemy capture would remove,
local arrival, closed healer support and the existing health/strength/pressure
checks. It never chases. Pure scouts no longer evict this retained defense;
combat/healer bodies, close armed guards and lost eligibility still release it.

All **562 selected checks** and root check pass, including45 new retention cases;
25 direct regression cases fail with the saved parent planner. The native-input
probe matches240–241 diagnostics and reproduces parent withdrawal242. Candidate
holds242; supplied frozen242 continuations hold243–244. Actual baseline movement
after242 is not a candidate rollout. Eight generated symmetry cases also retain
the flag for250 observations each. These establish local behavior, not native
retention, CPU, improved win rate or victory.

Main remains `ecf4b1b`; last native-tested `68edba42` lost at1784 against Golden
Eagle247, player2/mapb48ed86a. Root raid/detour/local-group gates remain false;
all unrelated dirty work and retained evidence are preserved. No supervisor or
authorization change, client action, commit or push occurred.

**Next:** qualify the exact corrected enabled source and new public `retention`
budget, then prepare a bounded Test request measuring actual flag occupancy,
income retention, threat-triggered release, CPU and terminal result against the
frozen parent. The previous Test allocation is closed; a new live run needs new
approval. No user decision is needed for the remaining offline qualification.
Implementation, checks and evaluation procedure (local record).

## Reachable candidate Test closed: defeat, with observed capture but failed retention

Approved candidate `68edba42` lost at1784 against Golden Eagle247 (player2,
mapb48ed86a). All450 selected observations pass full audits; sampled ordinary CPU
max45.48ms. Reachable-waypoint exercise is zero, so the approved stop condition
ends this allocation after **one Test, zero retries**. Baseline `4bb0f63d` was not
started; no comparative result or further start allowance is claimed.

The local melee quartet did reclaim a three-point flag at194, improving income
10:15→13:12. It withdrew on `defense-deadline` at242 while full-health; enemy scout
retook280 and our healer recaptured288. Ownership stays ours through400, but is
enemy-owned again in1734–1783, with income10:15 and all28 units full-health.
No attack/heal attempts appear in selected windows. The401–1733 gap is unknown.
This is native capture evidence, not proof of a code improvement or a win.

**Next local task:** reproduce240–244 and assess safe retention after capture.
Keep existing threat/strength/support checks; do not blindly extend timers or
assume quiet geometry (quartet margins at242 are8,7,7,6). This is more concrete
than another waypoint change. Local reproduction needs no new approval; any
future Test requires a new bounded request after a qualified correction.

Original source selection and all53 files/modes are restored, both trial copies
inactive, client lease released. Working inactive `0da1c167` and main `ecf4b1b`
remain unchanged. No ranked upload, gameplay edit, supervisor change, commit,
push or evidence deletion occurred.
Native results and handoff (local record) ·
Next task and acceptance criteria (local record).

## Remaining staging gap diagnosed: safe route does not fit the frozen episode clock

Qualified `68edba42`, baseline `4bb0f63d` and inactive working `0da1c167` remain
unchanged. The pending Test comparison is still unapproved; no live action occurred.

The retained native302 input (`24ecef96`, Golden Eagle247, player2/map0385f92a)
has a safe global route to the 24-cell handoff, but even a point ignoring all
occupancy and formation support needs **52 moves with 27 ticks remaining**.
At the corrected supplied317 endpoint it needs **64 moves with 12 ticks left**.
Geometric flag range improves40→32 while safe route length worsens52→64. Frozen
threat geometry, not total map disconnection, explains the remaining gap. These
are lower bounds with enemies fixed at302;317 is not a native observation.
No initial-admission failure, real capture or match improvement is established.

Ten offline graph/certificate checks pass, including independent shortest-distance
verification. Source/tests/tools/gates are byte-identical; accepted qualification
was integrity-checked, not repeated. No runtime cost or policy change is added.
**Next:** the existing bounded Test decision remains; evaluate actual captures,
income and whether exercised travel fits the original deadline. If repeated in
fresh evidence, prioritize route-aware feasibility/progress over another local
waypoint change. Preserve the clock and safety rules until separately justified.
Diagnosis and handoff (local record) ·
Pending concrete Test request (local record).

## Reachable-staging qualification complete; bounded native Test decision next

Frozen enabled `68edba42` is now qualified against `4bb0f63d`. Both are untested
natively; last native-tested `24ecef96` lost against Golden Eagle247. Working
inactive `0da1c167`, all gates and Git main `ecf4b1b` are unchanged. This run
completed the prior qualification milestone without another gameplay change.

The independent audit now verifies reachable waypoint selection, strict progress
past every member, frontier rejection and bounded extra field work. All 4,800
generated frames/lifecycles, four valid collectors, three rejected fault pipelines,
51 source/audit controls, 12 consumer checks, seven plan checks and root check pass.
Previous 1,067 gameplay checks and 1,024 unaffected-plan comparisons are reused
by verified byte identity. Only the candidate receives correction-exercise credit
(five generated ticks); baseline and blocked-frontier cases receive none.
Supplied movement/ownership/CPU do not prove native capture, income or victory.
The earlier frozen native continuation still leaves both versions 32 cells away.

**Next action:** approve the concrete at-most-two-Test request: shared 90 minutes,
zero retries, candidate first; baseline only after a valid loss that exercises
the correction. Stop on victory/draw, missing exercise, invalid evidence, failed
or uncertain start, restoration failure, opponent-version change or deadline.
Measure actual ownership, sustained income, casualties, native CPU and outcome.
Prior live allocations remain closed; no new allocation exists. The old pending
request for `4bb0f63d` is preserved and does not authorize this new pair.
No activation/client action, supervisor change, commit, push or deletion occurred.
Reviewable request (local record) ·
Qualification and handoff (local record).

## Reachable staging waypoint implemented locally; native benefit remains unproven

Working inactive runtime is now `0da1c167` (parent `37c65fe2`). Only the existing
group-detour helper and generated build ID change at runtime. Raid/detour/local
group gates remain off; Git main stays `ecf4b1b`. Frozen qualified `4bb0f63d` and
its unapproved Test request remain preserved and do not include this correction.

When an admitted melee staging waypoint is disconnected, the helper now chooses
a strictly progressing vacant point in the healer's reachable safe component.
The fallback must improve on every member's geometric progress: an initial
version pulled the leader backward at an occupied endpoint and cycled; this was
fixed before completion. Support, threats, vacancies, admission and clocks remain.
No terrain rereads or higher work caps are added.

All1,067 selected checks (46 new), root check and1,024 exact unaffected-plan
comparisons pass. The invented pocket journey reaches combat handoff where the
old planner stalls. Native-input302 now gets a supported field plan; however,
the frozen-opponent continuation leaves BOTH versions32 cells from the flag.
Candidate releases stalled319 versus parent323; neither captures. This corrects
waypoint selection, not the entire native route or demonstrated win performance.

**Next local milestone:** qualify the exact new source and reachable-waypoint
audit before proposing any live evaluation of it. The existing pending request
still names only `4bb0f63d`; never substitute `0da1c167` under that request. Any
future execution must capture fresh actual original source/modes, since the
working build has advanced. Prior allocations remain closed; no activation,
client action, supervisor change, commit, push or evidence deletion occurred.
[Contract](architecture/flag-raid-2026-10-28.md#reachable-staging-waypoint--inactive-correction-2026-11-05) ·
Evidence and handoff (local record).

## Local follow-up: staging waypoint connectivity diagnosed; Test approval still pending

The frozen `4bb0f63d` candidate and working inactive `37c65fe2` are unchanged.
The generic development request did not authorize the prepared native Test;
the bounded approval question remains pending. No live action occurred.

The separate `staging-disconnected` issue now has an exact tick302 reproduction
from accepted native `24ecef96` evidence against Golden Eagle247. The chosen
waypoint `(62,59)` is outside the group's reachable safe component; `(63,43)` is
a vacant, strictly closer waypoint within it. Global geometric ranking occurs
before connectivity. Independent field reconstruction finds226 reachable cells;
the production diagnostic exactly matches its eight-node disconnected search.
This identifies useful local progress, not a proven full route, capture or win.

No second behavior is added to the qualified trial. After its evaluation, consider
reachable-waypoint selection within the existing safety/work/clock bounds if this
failure remains relevant. Source/tests/tools are byte-identical; only checkpoint
notes change. Reproduction and handoff (local record).
The next action remains the bounded Test request below, subject to approval.

## Guard-departure candidate qualified; native Test request ready

Frozen enabled `4bb0f63d` is now qualified offline against last native-tested
`24ecef96`. Working inactive `37c65fe2`, configuration and Git main `ecf4b1b`
are unchanged. This completes qualification of the existing correction; no new
strategy, activation, client action, supervisor change, commit or push occurred.

The old audit rejected54 generated continuation/defense frames. The isolated
successor recognizes the exact candidate's sole departing melee opponent while
retaining fresh admission, staging, full movement/safety and lifecycle checks.
All3,200 full frame/lifecycle checks, four valid collectors, three rejected faults,
44 source/audit controls,11 result checks,7 plan checks and root check pass.
Prior1,021 gameplay checks are reused by verified unchanged bytes, not rerun.
Generated departure: candidate continues166 and observes supplied ownership172;
baseline withdraws166 and stages toward another flag. Three other generated
scenario traces match. These are supplied observations, not native capture,
income retention, CPU performance or a win. Disconnected staging remains open.

**Next action:** approve the prepared at-most-two-Test, shared90-minute,
zero-retry request. Candidate first; baseline only after a valid candidate loss
with accepted departed-guard capture exercise. Stop on victory/draw, missing
exercise, invalid evidence, failed/uncertain start, restoration failure or opponent
version change. Prefer Golden Eagle247, keep both games on the same version,
record map/side, and measure actual capture, sustained income, casualties, CPU
and terminal outcome. Previous allocation is closed; no new allocation exists.
Concrete approval request (local record) ·
Qualification and handoff (local record).

## Guard departure corrected locally; exact-source qualification comes next

Working inactive runtime is now `37c65fe2`, replacing `ba5aab38`; Git main remains
`ecf4b1b`. Raid, local-group and detour gates remain off. Last native-tested enabled
candidate is still `24ecef96`, which lost against Golden Eagle247.

That candidate abandoned its healthy quartet at251 when the sole melee guard
moved from six to seven cells away from the flag. An already-admitted contest now
keeps the flag objective in this case. Existing strength, other-enemy pressure,
health, support, vacancy, stall and deadline checks remain; fresh admission and
staging stay leashed. Returning guards restore the existing contact behavior.

All1,021 selected generated checks and root check pass. Twelve new regression
checks fail against the saved old planner. On the accepted native225–251 input,
plans match through250; old code withdraws251, while new code reaches the vacant
flag/observed defense255 with supplied movement and ownership after251. Enemies,
other actors and HP are frozen in that continuation: this is not a native capture,
income gain, CPU measurement or win. Disconnected staging remains unresolved.

**Next milestone:** qualify this exact changed continuation through the full
audit, including departure, return, reinforcement and deadline controls. The old
`24ecef96` audit's six-cell isolation rule does not qualify this build. Then prepare
a fresh bounded native Test against the last native candidate, preferably the same
Golden Eagle247 version, measuring capture, retained income, casualties, CPU and
outcome. No user decision is needed for local qualification. The previous2/2 Test
allocation is closed; further live starts require fresh covering approval.
No activation, upload, client action, supervisor change, commit or push occurred.
[Contract](architecture/flag-raid-2026-10-28.md#departing-melee-guard--inactive-correction-2026-11-05) ·
Evidence and handoff (local record).

## Passage Test pair completed: two defeats; guard departure exposes the next gameplay issue

Candidate `24ecef96` lost at1725; baseline `7d1a41f5` lost at1727 against the same
Golden Eagle247 code/version. Candidate was player2/map0385f92a; baseline player1/
map5cd54ecf. Different maps/sides and one game each do not establish superiority.
Both450-frame selected captures pass full audits; ordinary CPU maxima49.88/44.04ms.
Both end the reviewed tail at income10:15 with14 living, full-health units per side.

Candidate now exercises distant staging on70 reviewed ticks and approach on22;
baseline exercises neither. But neither has attack/heal attempts in the selected
windows. At250 the sole guard is6 cells from its enemy-owned flag; at251 it is7
away and the healthy candidate group withdraws with `guard-pressure`. The closest
reviewed weapon/guard range during225–251 is3: the proximity diagnostic is not
attack-range contact. Candidate also later repeats disconnected staging attempts.

**Next local task:** reproduce225–251 and assess supported objective continuation
when the sole guard retreats, preserving threat/support, vacancies and the existing
clock. The concrete target is flag capture/income rather than indefinite pursuit;
safe reachability is still unproven. No new decision is needed for this local work.

Approved run is closed:2/2 starts, zero retries. Original53 source files/modes
restored, both trial profiles inactive, client lease free. Working root remains
inactive `ba5aab38`, Git main `ecf4b1b`; no gameplay edits, ranked upload, commit or
push. Further live starts need a new bounded approval after the next correction.
Native results and diagnosis (local record) ·
Next task (local record).

## Passage candidate qualified offline; the next step is a bounded native Test

Enabled candidate `24ecef96` now has exact-source full-audit qualification against
last native-tested `7d1a41f5`. Working source remains inactive `ba5aab38`; raid,
detour and local-group remain false, and Git main remains `ecf4b1b`. This task
completed the existing qualification milestone without adding another strategy.

The old audit rejected69 generated staging frames. The isolated successor now
checks distant admission, stage-follow field descent, support, threats, vacancies,
work limits and unchanged clocks through the existing full audit.2,400 generated
frames/lifecycles, four valid collectors, three correctly rejected faults,30 audit
controls,10 result checks,7 proposal checks and root check pass. Prior997 gameplay
checks are reused by verified unchanged bytes, not rerun or counted as new wins.

In the invented passage, candidate schedules attacks at247; baseline never attacks
within400 frames. Other approach/flat first attacks match181/171 in both arms.
Movement, damage-related changes and ownership are supplied; native CPU, real
capture and match improvement remain unproven. Passage can still exhaust its clock.

**Next action:** approve the prepared at-most-two-Test, shared90-minute, zero-retry
request: candidate first, baseline only after a valid candidate loss with observed
stage-follow exercise. Stop after victory/draw, missing exercise, invalid evidence,
failed/uncertain start, restoration failure or opponent/version change. Prefer
freshly confirmed Golden Eagle247; measure contact, damage, income and outcome.
Prior allocation remains closed. No activation, client action, commit or push.
Prepared request (local record) ·
Qualification handoff (local record).

## Melee passage correction reaches contact locally; native evaluation remains next

Working inactive runtime `ba5aab38` keeps a melee fighter ahead and the healer
between it and two followers during distant staging. This prevents the group
splitting around obstacles or trapping its healer at the front of a narrow file.
Admission, independent support, current vacancies, threat buffers and clocks stay
unchanged. Raid/detour/local-group remain false; Git main remains `ecf4b1b` and
last native-tested enabled candidate remains `7d1a41f5`.

997 selected generated checks and root check pass.56 focused passage checks
include two configured-loop journeys scheduling three attacks at100;17 checks
fail against saved parent `cd656723`.216 unaffected old/new field calls and82,216
terrain reads match exactly. No native CPU or match improvement is established.

On the accepted native tick300/map counterfactual, parent stalls before contact;
candidate reaches contest389, first melee contact418 and all three at422. Both
use the same roster/terrain, supplied movement and frozen enemies/HP/ownership.
This is a concrete improvement in reaching attack range, not damage, capture or
a victory. Long narrow routes can still exhaust the unchanged48-tick clock.

**Next milestone:** qualify the exact enabled source and new stage-follow diagnostic
through the full audit, then prepare a fresh bounded native Test against7d1a41f5
(prefer the same Golden Eagle247 version). Measure actual contact, damage, capture,
income retention, casualties, CPU and outcome. Previous live allocation is closed;
no user decision is needed for local qualification, and live starts need fresh
covering approval. No activation, client action, commit or push occurred.
[Implementation contract](architecture/flag-raid-2026-10-28.md#melee-staging-passage--inactive-correction-2026-11-05)
and retained handoff (local record).

## Distant melee admission implemented; passage remains the next blocker

Working inactive runtime `cd656723` now stages a healthy supported melee quartet
toward distant isolated guards after all existing nearby choices fail. It reuses
bounded routing, preserves every-enemy quiet margin8, and hands off within24 on
the original48-tick clock. Guard/ownership changes release staging. Raid, local
group and detour remain disabled; other configuration is unchanged. Git main
remains `ecf4b1b`; last native-tested enabled candidate remains `7d1a41f5`.

941 selected generated checks and root check pass;39 focused staging checks
include configured-loop attack calls and34 failures against the saved old selector.
Flat supplied journeys reach contact, but this does **not** show improved matches.
On the accepted native tick300/map probe, baseline never admits; candidate moves
on46 supplied observations, then stalls near66,76 before contact. Healer distance
to target falls68→58. Enemies, HP and ownership are frozen; this is counterfactual
routing evidence, not a native match continuation, damage, capture or victory.

**Next local task:** reproduce and fix that narrow-passage formation stall while
preserving independent support and current vacancies. Do this before another Test;
new source/stage semantics then need exact-source full-audit qualification and a
fresh bounded live allocation. The prior allocation is closed. No user decision
is needed for this local correction. No activation, client action, commit or push.
[Implementation contract](architecture/flag-raid-2026-10-28.md#distant-melee-staging--inactive-correction-2026-11-05)
and retained handoff (local record).

## Approved approach Test completed: defeat; distant guarded objectives remain unreachable

Candidate `7d1a41f5` lost at1752 against Golden Eagle247 in native Test
`replay-ref-119` (player2, mapcbbbc5ab).450 selected observations pass
full source/map/coverage, gameplay, lifecycle and CPU audits; max ordinary CPU63.31ms.
No regroup, localMelee or bounded-melee-approach exercise appears in those windows.
The approved stop condition therefore retired the unused baseline attempt:1/2
starts, zero retries, both sessions closed, original53 source files/modes restored
and client lease free. Root source remains inactive `df87823c`; Git main `ecf4b1b`.

This is a strategic admission gap, not evidence that the new approach wins.
At300 a healthy closed healer/three-melee quartet is already assembled around76,37,
so regrouping correctly skips it. Every enemy-owned flag lies outside the24-cell
local combat admission radius. The nearest centre is27 away but has10 opposing
units in its assessment footprint; the isolated melee guards are63 and68 away.
Simply enlarging the combat radius would bypass neither isolation nor safe travel.

There are no attack attempts in the450 reviewed frames. No movement attempts occur
277–400 or1702–1751; final income is10:15 and both armies retain14 full-health units.
Ticks401–1701 are unreviewed, so no continuous whole-match stall/effect claim.

**Next local task:** reproduce the ready-but-distant quartet and evaluate safe,
bounded staging toward an isolated guarded objective using existing routing and
ownership mechanisms, before local combat admission. Preserve support, pressure,
isolation and lifecycle gates; do not spend another Test on unexercised contact code.
No further live start is authorized by this closed allocation. Local investigation
needs no new decision. Native result and handoff (local record).

The preceding qualification checkpoint follows; its approval request was fulfilled.

## Regroup and melee approach qualified; native Test decision next

Frozen enabled Test candidate `7d1a41f5` is now qualified against the last
native-tested baseline `8aad7227`. Working runtime remains inactive `df87823c`;
Git main remains `ecf4b1b`. This task changed only the isolated audit/evaluation
packet and this checkpoint/architecture record, preserving existing source work.

The full public audit now checks quiet-regroup selection, held support and field
descent, plus bounded melee-approach scope, window and work accounting. Existing
movement, combat/healing, pressure, ownership, source/map/coverage, CPU and lifecycle
checks remain mandatory; installed collector/supervisor helpers are unchanged.

1,500 exact-source generated frames pass. Four positive collector pipelines and
three deliberate fault pipelines behave correctly, each running11 real subprocesses
and zero additional work on resume.28 audit controls,10 consumer controls and5
unstartable-plan checks pass; root check passes and903 prior gameplay checks are
reused after byte verification. No new native match or victory is claimed.

In the final invented wall fixture candidate first attack is181; baseline never
attacks in250 observations. With separated units candidate first attack is192;
baseline again never attacks. Flat terrain exposes a cost: candidate171 versus
baseline169. Movement, enemy injury/death, ownership and CPU are supplied; these
comparisons demonstrate command access, not resolved damage/capture or win rate.

**Next: approve and run the concrete bounded Test evaluation**, candidate first,
baseline only after a valid candidate loss with selected regroup/approach exercise.
Maximum two attempts, one shared90-minute window, zero retries, stop on victory
or failed/uncertain start/evidence/restoration; exact source restoration each time.
The request is prepared but unapproved; no allocation or client action exists.
Request (local record) ·
Qualification, limits and resume (local record).

The previous gameplay checkpoint follows; its offline qualification task is complete.

## Supported melee approach reaches contact locally

Inactive working build `df87823c` now routes an admitted melee quartet around
walls and stationary allies. It reuses the existing bounded group field, guides
the healer to stand-off range and gathers followers through currently vacant
support cells. Admission, guard isolation, strength, support, ownership and
48-tick/three-stall limits are unchanged; raid/local-group/detour remain off.

On the checked candidate400 map/roster, a declared fresh-start probe with supplied
moves and frozen enemies reaches first melee contact at observation38 and all
three at40, before the original deadline59. Previous410cfae5 never contacts the
guard. These are generated continuations of public geometry, not resolved replay
or new native evidence. Fixed enemy HP eventually causes the expected stall;
no damage, capture, win or Arena CPU improvement has been established.

903 distinct generated checks pass (30 focused,873 existing), plus required
build/check. Eight invented mirrored wall/traffic journeys reach all-three contact
in30–33 steps; two configured-loop cases issue three current-range attack calls.
All16 movement subsets, failed moves, added opposition, blocked terrain and the
maximum1600-cell field are covered. Saved old controller fails25 focused checks.
192 unchanged-path comparisons match outputs and59032 ordered terrain reads.

Next freeze the exact enabled successor and qualify the full public audit for
regrouping and `bounded-melee-approach`; then prepare a concrete fresh Test request
measuring actual contact, damage/guard removal, capture/retention, income, losses,
CPU and outcome against a pinned baseline/opponent. The user's latest approval
covered continuing the local correction; no concrete new live allocation existed.
No client action, upload, activation, supervisor edit, commit, push or cleanup.
Results, source delta and handoff (local record).

The previous checkpoint follows; its approach-stall task is now locally complete.

## Quiet melee regrouping corrected locally; guarded approach remains blocked

Inactive working build `410cfae5` now reuses the bounded assembly field when
raid has no territory move and no admitted contest. Three healthy melee units
can gather at a stationary healer without abandoning other healer support.
Existing supported units hold; pressure, health, terrain, ownership and ordinary
contest admission remain authoritative. Raid, detour and local-group gates stay off.

The exact reviewed candidate154/400 positions and checked map reproduce zero
baseline moves. In a declared fresh-start probe with supplied movement and frozen
enemies, the correction assembles the quartet after nine movement rounds. The
400 ownership state then admits the existing local melee contest. It advances
four rounds and stalls: **regrouping is fixed locally; contact, capture and a win
are not established**. This is not recovered private state or replay resolution.
The 154 ownership state is ahead on income and correctly does not admit melee.

873 distinct selected generated checks pass (32 focused, 841 existing), plus
build generation/check and root check. Fifteen focused assertions fail against
the saved original controller. Maximum assembly field and failed/partial moves
are covered; Arena CPU remains unmeasured for this successor. No live game,
activation, upload, supervisor change, commit, push or evidence cleanup occurred.
Native-tested8aad7227/ec0d8472 and published Git ecf4b1b remain separate.

Next: reproduce the newly reachable melee approach stall on the same checked
geometry and correct legal, supported progress toward the isolated guard before
spending another Test. This local work needs no decision. Exact-source public
audit qualification and a fresh bounded approval precede later live evaluation.
Change, comparisons and handoff (local record).

The previous checkpoint and its completed native results follow.

## Guarded three-point Tests completed; regrouping is the next gameplay task

Both approved Tests lost against the same Golden Eagle v247 code: candidate
`8aad7227` at 1725 (player1, map `693c08d4…`), baseline `ec0d8472` at 1728
(player2, map `399c4a05…`). Full audits accepted 450 selected ticks per match.
Neither selected set exercised localMelee or its three-point tier. Different
maps/sides and one game per build establish no causal ranking or win-rate gain.
Victory remains unachieved; unknown middle gaps remain unknown.

Both final selected frames show 14 full-health allies and income 10:15. Candidate
allied positions remain unchanged across observed ticks 154–400 and 1675–1724;
baseline across 190–400 and 1678–1727. No immobility is inferred across the gaps.
Candidate fresh rejections have no healer with three melee allies within three
cells; the target-tier correction therefore cannot activate there. Baseline has
that local trio, but its final healer is 26 cells from the nearest enemy-owned
flag, beyond the current 24-cell fresh-admission bound. Range alone is not a
proven correction: guard isolation, route/support and other gates still apply.

Next investigate and correct the `waiting-safe` regrouping deadlock locally:
reproduce candidate 154/400 with its checked terrain and complete roster, trace
raid movement ownership and existing quiet support/rejoin mechanisms, then make
bounded regrouping produce a supported recovery cohort while preserving safety,
clocks and CPU bounds. Add generated/current-loop regression coverage before a
separate exact-source qualification. Further target-tier expansion or immediate
repeat games have no supporting exercise evidence. Local investigation needs no
new decision; later live evaluation requires a fresh allocation.

Both canonical sessions are reviewed/closed and the 2/2 allowance is exhausted,
with zero retries or failed starts. Original selected source and all 53 files/
modes are restored; both workspaces are inactive and the lease is released.
All 559 root source/tool/test files, working `15731b26`, config gates, Git HEAD/
index and retained evidence are unchanged. No commit, push or cleanup occurred.
The client-added 52 SDK reference files are retained alongside all 1,138 original
qualification artifacts. Results, diagnosis and resume (local record).

The prior qualification checkpoint follows; its approval request was consumed
by the completed run above and grants no further starts.

## Guarded three-point build qualified offline; fresh Test approval needed

Completed the next milestone without changing runtime or gates. Frozen enabled
candidate `8aad7227` contains working `15731b26`; its baseline is native-tested
`ec0d8472`. Their 41 runtime files differ only in contest source and generated
ID; Test configuration is identical. Both disposable workspaces remain inactive.
All 559 starting source/tool/test files, Git HEAD/index, installed evaluation
helpers, supervisor and retained evidence are unchanged.

A separate copied full auditor now recognizes this exact three-point melee
admission while preserving quiet ranged rules, isolated-guard contact, projected
strength, support, clocks, action/healing, coverage, map and CPU checks. Its
read-only summary reports three-point melee exercise separately from other
melee episodes. Old audit pins remain immutable and reject the new source.

All 2,000 generated frames pass full frame/lifecycle audits. Four complete
collectors accept; ordinary 80ms CPU, missing-marker and extra-opponent faults
reject. All seven resume with zero extra subprocesses. The 29 source/audit,
10 summary and five proposal checks pass. Both three-point effect types, prior
melee/disarmed-guard behavior and higher-value first refusal are exercised.
The 1,083 gameplay passes are reused by matching source/test bytes, not rerun.
Supplied movement, injury/death, ownership and fixed CPU prove no engine outcome,
Arena CPU headroom, retention or competitive benefit.

The latest actual native results remain two losses against Golden Eagle v247
on different maps, described below. No new match or client operation occurred.
Next execute the concrete proposal only after a new covering approval: at most
two unranked Tests, one shared 90 minutes, zero retries, candidate first and
baseline only after a valid audited loss. Stop on victory, failed/uncertain start,
invalid evidence, missing restoration, opponent change or deadline. Prospective
plans have null authority/start/original source and cannot initialize; no new
allocation exists. No commit, push or evidence cleanup occurred.
Qualification and resume (local record).
Concrete unapproved request (local record).

The prior checkpoint follows; its offline qualification step is now complete.

## Approved Tests completed; guarded three-point correction verified locally

Both approved Tests lost against Golden Eagle v247, player2: frozen candidate
`ec0d8472` at tick 1828 (map `f892b6fa…`), parent `295d8279` at 1713
(map `fe271fc5…`). Full exact-source audits accepted 450 selected ticks per
match, including middle 151–400 and each final 50 ticks. Different maps and one
match per build do not establish a build ranking. Neither selected window set
exercised localMelee; the unreviewed gaps remain unknown. Victory is unachieved.

Candidate evidence exposes 264 sampled fresh rejection observations, starting
at tick 187, with a supported healthy melee quartet and a guarded three-point
flag meeting the necessary isolation/current/projected-strength gates. The
melee fallback considered only flags worth at least four. Inactive working
`15731b26` now adds guarded three-point flags only after all existing choices,
including higher-value melee choices, fail. Existing gates, strict strength,
support, assessment cap and clocks remain. A declared fresh-admission probe of
the intact native tick 187 proposes three legal supported steps; it recovers
no private state and proves no resolved movement, combat or capture.

All 47 focused and 1,083 selected generated checks across 22 entrypoints pass.
The retained old controller fails 36 focused cases; 7,680 unaffected old/new
outputs and 105,876 ordered terrain reads match. Required build/syntax checks
pass. Configured-loop effects remain explicitly supplied. This successor has
no native match, Arena CPU, capture or win evidence.

The two-attempt allocation is exhausted: zero retries/failed starts. Both
sessions are reviewed and closed; original client source and all 53 files/modes
are restored. Disposable workspaces are inactive. Root gates, supervisor,
Git HEAD/index and retained evidence are preserved; no commit or push occurred.
Published Git remains `ecf4b1b`; frozen/native ec0d8472 and 295d8279 are distinct
from the new inactive working build. Client-added SDK reference files are retained.

Next freeze an enabled successor and qualify its exact source and guarded
three-point admission in copied full-audit helpers, retaining all existing
checks and old pins. Then obtain a new bounded Test allocation. Measure actual
engagement, guard damage/death, capture, local arrival, retained income, losses,
CPU and terminal outcome against ec0d8472, recording opponent/version, side and
map. No further native start is authorized by the exhausted request.
[Contract](architecture/flag-raid-2026-10-28.md#guarded-three-point-melee-recovery--inactive-correction-2026-11-05).
Results, source delta, verification and resume (local record).

The checkpoints below are historical; their pending-approval statements were
superseded by the completed two-Test run above.

## Resume verification: ready for Test, explicit approval still pending

Read-only verification rechecked all 558 source/tool/test files and 1,031 sealed
qualification artifacts successfully. Working32d79ef2 and frozenec0d8472/295d8279
remain unchanged; no new gameplay change or test run was justified before the
prepared live evaluation. The new autonomous-development instruction retains the
live-approval boundary and supplies no fresh Test allocation. No client, upload,
activation, match, commit, push or cleanup occurred.

Next obtain explicit approval for the existing two-Test/90-minute/zero-retry
request below, then perform fresh prelaunch source/control/opponent checks.
This dated note changes only the checkpoint's documentation pin; the sealed
qualification packet is untouched. Readiness receipt and verification (local record).

## Melee candidate frozen and full audit qualified offline; Test approval needed

Frozen enabled candidate `ec0d8472` contains the local melee recovery and disarmed
guard correction from inactive working `32d79ef2`. Compared with native-tested
`295d8279`, only contest source and generated build ID differ; the Test profile
is byte-identical. Both disposable workspaces are inactive. All 558 root
source/tool/test files, config gates, published Git `ecf4b1b`, installed helpers
and supervisor remain unchanged.

The copied full audit now validates birth-bound H/M/M/M roles and the isolated
guard exception, including a living guard with zero active ATTACK, current and
projected strength, other-enemy pressure, support, actions and existing clocks.
Existing map, coverage, healing, CPU and lifecycle checks run without filtering
issues. Both exact-source generated collectors pass; missing marker, extra guard
and ordinary80ms faults reject. All five completed collectors resume with zero
commands.23 source/audit,8 summary and5 plan controls pass. The parent also passes
250 preserved generated quiet-arrival frames. Earlier 1,036 gameplay checks are
reused by unchanged bytes; they were not rerun for this audit-only task.

The 500 new qualified generated frames exercise melee150–221 (72 unique ticks),
including a supplied disarmed guard171 with three scheduled attacks; supplied
death172 and ownership start defense174, ending222. Opening/middle/tail overlap
is deduplicated. These use invented terrain, API/CPU doubles and supplied effects,
not an engine, Arena CPU measurement, new match or proof of competitive benefit.
The latest actual native result remains0/2 wins; its allocation is exhausted.

Next execute the prepared bounded request only after fresh covering approval:
at most two Test attempts within one shared90 minutes, zero retries, candidate
first and parent only after a valid audited candidate loss. Stop after a victory,
failed/uncertain start, invalid evidence or restoration failure. Fresh prelaunch
source/control/opponent observations and verified restoration remain required.
Prospective plans have no authority, start or original-source binding and cannot
initialize. No activation, upload, client launch, native start, commit or push.
Concrete approval request (local record).
Exact qualification and resume (local record).

## Melee recovery follow-through: disarmed blocker no longer releases the mission

Review of the new recovery path found a local correctness failure: losing the
guard's last functioning ATTACK part caused `guard-pressure` withdrawal while
the living guard could still block the flag. The admitted quartet now retains
that isolated nominally pure melee target. Fresh admission still requires an
armed guard; extra opponents, hybrid roles, health/support failure, leashes and
all original clocks remain binding. Disarmament grants no capture/defense credit.

Inactive runtime is now `32d79ef2`, replacing `add399d3`; config values and Git
`ecf4b1b` are unchanged. All 27 focused and 1,036 selected generated checks pass;
the saved `add399d3` controller fails 19 focused cases. All 7,680 unaffected
old/new outputs and 105,876 ordered terrain reads match. Configured-loop checks
use actual issued movement, observe the supplied disarmed guard, issue three
current-range attacks at ticks 23/25 and reach defense 26/28 only after explicitly
supplied death and ownership. Enemy HP is otherwise frozen; no damage engine or
new live game ran. Required build/syntax checks pass.

The last native-tested builds remain `295d8279`/`4a36f5a5` (0/2 wins against
Golden Eagle247 on different maps); this correction has no native match evidence.
Next freeze an enabled source and qualify its exact role/contact layout,
including birth-bound nominal guard identity after disarmament. A new covering
Test allocation is required before live evaluation; the prior allocation is
exhausted. No activation, upload, client launch, commit, push or cleanup occurred.
[Contract](architecture/flag-raid-2026-10-28.md#disarmed-guard-continuation--inactive-correction-2026-11-04).
Evidence and resume (local record).

## Gameplay progress: local melee recovery implemented, inactive

Addressed a concrete unused formation in the latest candidate loss: at1631,
healer1 supports melee2/3/4, but the ranged-only selection rejects all groups.
After existing choices fail, the default-off local-group option can now admit
that quartet against one isolated melee flag guard. It preserves the strict
1.25 strength factor, checks projected capture modifiers, protects the healer
and keeps every other armed enemy outside the quiet buffer. Existing support,
withdrawal and fixed clocks are reused; stable squads and supervisor are unchanged.

Inactive working runtime is `add399d3`; published Git remains `ecf4b1b`, and the
latest native-tested candidate/parent remain `295d8279`/`4a36f5a5`. All gates keep
their existing values.54 focused and1,009 total selected generated checks pass;
nine focused admission/progress checks fail against saved pre-change source.
All5,280 unaffected old/new calls and104,440 ordered terrain reads match.
The hash-bound native1631 fresh-admission probe proposes four legal supported
steps with nominal strength633.6 versus192; it reconstructs no private state.
Configured-loop supplied movement reaches three current melee attack calls at
22/24 in two invented orientations. No damage/capture engine or new match ran.

The requested victory remains unachieved (latest native allocation0/2 wins,
exhausted). This change has no measured Arena CPU, survival, capture or win
benefit. Next qualify this exact role/contact layout and freeze an enabled source,
then seek a new bounded Test allocation. Measure actual guard damage, local
capture/retention, income, casualties, CPU and terminal outcome against the
295d baseline under comparable opponent/side/map conditions. No further live
start, activation, upload, commit, push or cleanup is authorized by this checkpoint.
[Contract and evaluation procedure](architecture/flag-raid-2026-10-28.md#local-melee-recovery--inactive-integration-2026-11-04).
Task evidence and resume (local record).

## Native result: two attempts completed, no victory

Following the user's instruction to win a match, executed within the previously
proposed two-attempt/90-minute/zero-retry scope. Corrected295d8279 lost1632
(replay-ref-120); parent4a36f5a5 lost1740
(replay-ref-121). Both faced Golden Eagle247 as player1 on different
maps (dfb81e74/b8fd2c43). Outcome is0/2 wins; the requested victory is unachieved.
No retention or causal ranking follows from one uncontrolled-map game per arm.

Both exact-source full audits accept450 selected ticks: opening1–150,
middle151–400 and final50 preterminal. Ordinary CPU maxima46.859713/50.404585ms
are below80; first ticks50.428237/50.375542ms use their separate limit. Candidate
north mission33 observes ownership80, local arrival/defense81, then strength
release128; its sampled range4 queue is absent. This demonstrates an exercised
local handoff, not sufficient strategy or proven improvement over the old map.

Final selected incomes are9:16 and10:15, both with14 friends/enemies alive.
Candidate has no-supported-advantage in all250 middle and50 tail ticks; parent
has226 middle and50 tail. First-failed recruitment/clock/strength counters are
diagnostic branches, not proof that an alternative attack/capture was safe.
Unknown401–1581/401–1689 intervals cannot explain the territory-loss timing.
Next investigate late scoring-territory recovery after group release; do not
repeat the claim that fixing local arrival alone will win.

Both attempts are consumed; zero failed starts/retries.14 GETs/26,280,807 decoded
bytes, ticket release/child exit confirmed. Original UI source selection and all
53 files/modes (27 runtime) are restored; both trial workspaces are inactive and
the client lease released. Root555 source/tool/test files, existing experiment
gates, supervisor, earlier evidence and Git HEAD and staged state remain unchanged. No
ranked/Fame submission, purchase, commit or push. Further live starts need a new
covering allocation; the remaining wall-clock time is not another game allowance.
Exact results, territory diagnostics, restoration and resume (local record).

## Offline progress: arrival report makes the pending match review reproducible

Added a read-only reviewed-frame report for group stalls, actual local arrival,
defense handoff and observed ownership intervals. It distinguishes movement
attempts from displacement and splits/censors every observation gap. This removes
the manual tick-by-tick extraction needed for the pending pilot's core question.
No gameplay, source profile, supervisor, authorization or native state changed.

The source-bound4a loss (Golden Eagle247, player1, Defeat1703, map1b4e9681) now
shows the owned range4 healer queue from93 through125:33 no-group-move-attempt
observations and32 stationary transitions, with no local arrival before strength
withdrawal126. The additional93–99 rows were independently checked. All450
selected frames remain distinct from the unknown401–1652 gap; end-window income
is9:16 with14 friends/enemies alive at1702. This strengthens the existing failure
witness without claiming a changed outcome.35 generated report checks pass.

Root runtime remainsb102e0ec; frozen295d8279/4a36f5a5 and all305 pilot dependencies
are unchanged. Two new tool/test files are outside the sealed pilot; its older
exact root-file-set check will flag those additions. Use this task's preservation
receipt to distinguish them from changed pilot dependencies; do not refresh old
pins. The prepared two-Test pilot is still the next gameplay milestone and still
unapproved. No further qualification cycle or competing runtime change was added.
[Report interface](architecture/replay-analysis.md#flag-arrival-report-for-reviewed-frames).
Evidence, reduction and handoff (local record).

## Next executable milestone: two-Test arrival pilot prepared; approval required

The corrected source is frozen as enabled `295d8279`, alongside native-tested
parent `4a36f5a5`, in new disposable41-file workspaces. Only contest source and
generated ID differ; the native4a profile is identical. Root remains inactive
`b102e0ec`, with all553 source/tool/test files and earlier evidence unchanged.

Two full exact-entry generated collectors accept; ordinary80ms middle CPU rejects.
All three resumes execute zero commands;18 source/audit and18 pure plan/profile/
protocol checks pass. The500 supplied frames validate the source/public-audit
boundary, not performance: both builds reach defense33 on the added long-route
control. The earlier blocked-queue improvement and390 gameplay checks are reused
by byte equality. No extra feature, supervisor change, activation or native start.

The concrete request is at most two normal Test attempts: candidate then parent,
same freshly observed Golden Eagle/version, one shared90-minute deadline, zero
retries, first failure/uncertain start/invalid evidence stops, exact source
restoration after each outcome. Both include opening/middle/tail audits. Compare
terminal result, actual arrival, retained territory/income, survival and CPU;
two uncontrolled-map/side games are exploratory and cannot qualify retention or
win-rate improvement. Prior one-Test approval is exhausted. No new allowance,
authority, timestamp, original-source or opponent observation is filled in.

Next obtain covering approval, perform fresh prelaunch observations and execute
this pilot through the existing workflow. No further qualification-only cycle or
unrelated gameplay change is needed before those observations.
Reviewable two-Test request (local record).
Exact sources, checks and start/resume procedure (local record).

## Gameplay milestone: quiet owned-target arrival queue corrected locally

The last native loss exposed a concrete failure: ownership changed before the
quartet arrived, `guard` disabled its detour, and the range4 healer made no moves
through ticks100–125. The correction keeps ordinary quiet detour travel eligible
until observed local arrival starts defense. Guarded-target contact, feature-off
behavior, membership, threat/support proofs and both fixed48 clocks are retained.
Inactive working build is now `b102e0ec`; native-tested `4a36f5a5` and published
Git `ecf4b1b` remain distinct. Every feature gate is unchanged.

In an invented complete-roster queue, the saved parent expires49; the correction
starts observed defense4 in all eight orientations. All16 independent first-step
movement masks arrive by7. The actual configured loop also clears the queue.
The native tick100 geometry independently admits three safe gun steps under a
declared quiet-travel admission; this is not recovered private state or replay.
All390 selected regressions pass, including33 focused checks;27 of the original31
new checks fail against saved parent source. All402 unaffected old/new calls and
ordered terrain reads match; required build/check passes. No Arena CPU, retention
or win improvement is proved. No activation, new match, commit, push or cleanup.

Next evaluate this single correction against native-tested4a, keeping opponent
Golden Eagle v247, profile and map conditions comparable and recording their
differences. Measure time to local arrival, subsequent flag retention/income,
survival, CPU and terminal outcome; audit source-bound opening/middle/tail windows
under existing safety limits. Exact-source preparation and a newly authorized
bounded Test allocation are required before any live action. Do not repeat an
unchanged-build diagnostic or add unrelated gameplay work before that comparison.
[Contract and evaluation procedure](architecture/flag-raid-2026-10-28.md#quiet-owned-target-arrival--inactive-correction-2026-11-04).
Evidence and reproducible checks (local record).

## Native milestone: indexed-detour diagnostic completed; arrival handoff needs investigation

The explicitly approved one-attempt diagnostic ran enabled `4a36f5a5` against
Golden Eagle v247: match `replay-ref-071`, player1, Defeat at1703.
All450 selected ticks pass the full source/map/coverage/movement/healing/console
audits: opening1–150, middle151–400 and tail1653–1702. Ordinary CPU maxima are
48.603547/13.457848/4.437098 ms, below80; first tick52.545820 ms uses its separate
limit. Thirteen opening ticks exercise the source-qualified preparatory flood;
mixed activity is zero in all selected windows. This is one valid diagnostic
loss, not CPU-savings, competitive-benefit or retention evidence.

The ranged group targets the north heal flag at33 but misses local arrival before
its81 deadline. After readmission86 and capture87, it reports guard with travel
budget; the detour returns not-quiet-travel. At100 the healer is still range4,
with no group moves through125; strength withdrawal follows126. This supports a
bounded handoff reproduction, not proof that a safe correction wins this match.
Middle contest admission fails all250 selected ticks. Tail has all14 friends and
enemies alive, income9:16, and six recruitment/three strength rejections per tick.
The territory loss within unreviewed401–1652 is not explained by these samples.

One start, zero failed starts/retries; seven GETs/12,253,981 decoded bytes with
ticket cancellation and child exit confirmed. Original source selection and all
27 files/modes are verified restored; the trial is inactive c157 and the client
lease released. Root source/tool/test files, gates, prior evidence and Git
HEAD/index are unchanged. No promotion, further match, commit, push or cleanup.
Automatic client playback incidentally exposed unselected UI ticks before it was
paused; these are disclosed and excluded from diagnostic coverage/analysis.

Next reproduce the unmarked ranged guard/travel mismatch and range4 arrival queue
locally, preserving support, threat, work and mission-clock bounds. Change only a
demonstrated cause; do not add another unchanged-build trial or qualification
cycle. Any further live evaluation needs separate authorization; this allocation
is complete. Native result, exact bindings, review and resume (local record).

## Execution focus: one native diagnostic is ready for approval

To shorten the feedback loop, reuse the completed qualification and run focused
checks only when source, contracts or observed failures justify them. Further
validation-only work on this unchanged build is paused in favor of the next
evidence-producing milestone: one normal Test diagnostic, then a correction
targeting an observed gameplay weakness.

The separate `4a36f5a5` request is now concrete: at most one attempted Test start,
90 minutes, zero retries, exact source/helpers and verified original-source
restoration. Fifteen pure plan/profile/protocol checks pass. Existing sealed
collector/source/storage qualification is integrity-verified and reused; no
gameplay streams, runtime changes or duplicated source/helper trees were needed.
Authority/start/original-source fields remain null, the opponent is unselected,
and fresh client/source/opponent/guard observations must follow explicit approval.
The older unapproved be08 request and all prior controls/evidence stay unchanged.
No client, upload, match, allocation, commit or push occurred.
Reviewable one-diagnostic request (local record).

## Local milestone: indexed detour source qualified through the collector

The unchanged working `c1579a8b` successor now has a separately frozen enabled
build `4a36f5a5`. The previous collector rejects that unknown source. Its isolated
successor changes only exact build/source bindings, preserving every audit rule,
all six execution helpers and the existing 256 MiB storage profile.

Six selected streams contain 1,500 complete generated frames: parent `be08e531`
and successor `4a36f5a5`, each at late admissions 150/151 and a large-field scene.
All 750 paired complete public records match after normalizing only build IDs.
The large field exercises both preparatory floods, with 1,521 cells/3,034 nodes,
through the actual frozen entry. Only Arena APIs are doubled; runtime imports
remain inside the frozen tree. Movement/ownership, static enemies/plain terrain
and CPU remain supplied. There is no engine, native CPU or competitive result.

Four full collection pipelines pass: both successor boundaries and both large
arms. Three fault cases reject 80 ms at active middle-only 175, lost marker175
and missing boundary snapshot150; invalid jobs receive no combined mixed proof.
All eight accepted/rejected case resumes run zero subprocesses, preserving the
earlier fatigued-scene failure byte-for-byte. Ten retained
result checks, eight source/provenance controls, the prior collector's explicit
unknown-build rejection and required root check pass. Earlier 473 gameplay
checks are reused by exact source/test equality, not rerun.

Probe epoch differences, a fatigued-nonmember scene rejected by the unchanged
opening army guards, and an incorrect metric-field test assertion remain retained.
Final scenes use fresh processes and supply every issued friendly move. All 551
existing source/tool/test files, feature gates, prior evidence/native request,
client controls and Git HEAD/index are unchanged. No client, activation, upload,
match, supervisor/authorization change, commit, push or cleanup occurred.

Next prepare a distinct exact-source native diagnostic packet for `4a36f5a5`
using these qualified helpers. It must retain null authority until explicitly
approved and bind fresh client/original-source/opponent observations before use.
The earlier unapproved `be08e531` request is preserved and cannot select the new
source. No decision is needed for this completed local qualification.
Exact sources, controls, results and next evaluation procedure (local record).

## Local milestone: detour flood reuses occupied-member indices

Working inactive parent `bddaa76d` rebuilt points/string occupancy keys throughout
its preparatory floods. The private member set now uses existing field indices;
passability has already excluded every occupied nonmember. Occupied members
remain terminal distance cells. External reservations, routes, support, clocks,
work limits and all feature gates are unchanged, with no added set or buffer.

In the declared 1,521-cell generated field, point constructions fall
4,563→1,523 and string-key constructions 4,630→1,586 per call. All 44 new checks
pass; the actual saved parent fails 16 cost assertions and retains identical
plans/work/terrain order. Independent barrier/edge oracles, staging/assembly,
prototype coordinates, refresh and 512 seeded obstacle layouts are covered.
All 473 affected generated checks across 14 files and required build/check pass.
Historical inverse source hashes are preserved. These are local operation counts,
not native CPU, timeout prevention, engine outcomes or match-performance evidence.

Working successor is `c1579a8b`; Git-published source stays `ecf4b1b`. The frozen
enabled `be08e531` diagnostic packet and inactive `bddaa76d` source/profile are
preserved, as are prior uncommitted work and evidence. No client, activation,
upload, match, supervisor/authority change, commit, push or cleanup occurred.

Next qualify this successor's exact enabled source through the existing generated
collector before proposing its native evaluation. The earlier one-Test-attempt,
90-minute, zero-retry request remains unapproved and covers its prepared
`be08e531` source only; it must never silently select this successor. Any live
evaluation still requires explicit approval and fresh observations. No decision
is needed to complete this local optimization.
Sources, validation and concrete evaluation procedure (local record).

## Local milestone: actual mixed-clock activity crosses the middle boundary

The exact enabled `be08e531` collector previously had zero observed mixed-active
middle ticks; late counter tests used constructed reports. Two new intact-roster
fixtures now drive the unchanged frozen loop through actual admissions at 150 and
151 and the full dedicated middle reader/map/audit pipeline. A reusable generated
world and configured-loop regression are retained under `tests/`.

Both streams contain 250 complete generated frames. At admission 151, opening/
middle/tail active counts are 0/60/10; at admission 150 they are 1/59/9. Each unions
to 60 unique ticks, with middle context 150 excluded from middle samples, activity
and fresh-admission rows. The actual 151 admission is reported once in middle;
150 admission is reported in opening only. Existing mechanism counters receive
no marked mixed credit. Defense starts 182/181; later release remains observed.

Two complete collection paths and three new faults pass: 80 ms at active,
middle-only 175, marker loss at 175, and missing boundary snapshot 150. The latter
stops at opening completeness; CPU/marker faults retain invalid middle metrics
without mixed fields or a combined proof. Every resume runs zero subprocesses.
118 configured/public regressions, seven retained collector-result checks and
required root check pass. Two persistent test/fixture files were added; every
existing source/tool/test byte, runtime build `bddaa76d`, gate and native packet
is preserved. No client, login, HTTP, activation, match, commit or cleanup occurred.

This remains supplied evidence: artificial ownership removes the income deficit
until 150/151; positions follow the first issued moves, then all movement is
withheld until unlock. Subsequent movement/ownership is supplied; enemies, terrain
and CPU are fixed. No engine, native CPU or competitive result is established.
The existing prepared one-start native Test request remains pending; its source,
budget, controls and null authority are unchanged. Next run that diagnostic only
after explicit approval and fresh client/source/opponent observations.
Exact source, fixtures, complete middle results and resume (local record).

## Local milestone: mixed-clock native diagnostic packet prepared

A concrete one-start diagnostic packet now binds the qualified enabled `be08e531`
source, its inactive `bddaa76d` workspace, exact helpers and restoration profile.
Root remains `bddaa76d`; Git-published source is commit `ecf4b1b`. No root runtime/
tool/test edits, feature-gate, supervisor or authorization changes, or Git history/
index writes occurred.

The generated collector's 192 MiB job limit is insufficient for permitted native
response/intermediate bounds: 1,799 of 1,999 durations exceed it. The prospective
native template uses 256 MiB with 12/16/8 MiB opening/middle/tail artifact caps.
All 1,999 supported durations fit: worst reservation 260,210,688 bytes, including
all permitted raw responses, every reader partial/final/atomic peak and 4 MiB
controls. This is a conservative reservation, not a disk quota or proof that all
real artifacts will fit their individual caps.

Two full generated collector passes verify the new template: positive acceptance
with 60 mixed-active ticks, and rejection of middle-only ordinary CPU at exactly
80 ms. Each runs eleven actual subprocesses; resumes run none. Three storage
controls, fifteen pure plan/profile/protocol checks and required root check pass.
Previous qualification is reused by complete artifact and 548-file source equality;
historical Git pins were not refreshed after the authorized commit.

Read-only inspection passes all twelve retained guard registries. The real client
lease is released; the prior diagnostic is expired/budget-exhausted with one
consumed start. Its 27 original source files/modes still match historical pins,
but current native selection, opponent/version and client state were not observed.
No client, authentication, HTTP, session initialization, activation or game occurred.

The prospective plan retains null authority/start/original-source fields and an
unselected opponent. Next decision: approve at most one normal Test diagnostic,
90 minutes, one attempted start including failure/uncertainty, zero retries,
exact `be08e531` selection and verified restoration. Bind fresh client/source/
opponent observations before initialization. One diagnostic cannot establish
competitive benefit, retention or promotion.
Reviewable request, exact packet and verification (local record).

## Local milestone: mixed-clock reader and collector qualified locally

The exact enabled parent `351b7279` and candidate `be08e531` now pass the existing
full diagnostic collection path: request construction, replay readers, checked
maps, opening/middle/tail audits and healing. Each uses 410 retained generated
frames; 450 window samples cover 410 unique ticks per arm. No new gameplay stream
was generated. Only fetch is replaced in positive runs; eleven actual subprocesses
run per full job, with network denied during independent audits.

The inherited runner would report the marked tick-2 mixed admission as an older
assembly admission. The isolated successor preserves every audit error, separates
mixed admission/activity reporting and excludes marked mixed rows from old mechanism
counters. A bound report is published only after the complete collector accepts.
Candidate has 60 validated mixed-active ticks versus parent zero. A short prefix
with opening/tail overlap reports 60 unique ticks, not 110; no middle is applicable.

Three positive pipeline runs, 12 controlled invalid/interrupted pipeline cases,
25 report-validation tests, eight existing middle tests, existing CPU dispatch/
runner checks and required root check pass. Invalid CPU at middle tick 300 remains
80 ms and yields invalid evidence with no combined mixed proof. Missing records,
console output, wrong builds, checked-map omissions and binding failures stop at
their required stages. Resumes execute zero subprocesses. The failed attempt-
removal fixture at an all-hold tick is retained; its corrected tick-2 control passes.

The inputs still supply ownership/displacement, static foes/plain terrain and a
CPU stub. Full-frame late mixed activity, native transport/load/CPU and match
benefit are not established. Pure constructed late reports test context exclusion
and overlap only. This is diagnostic pipeline qualification, not installation of a
comparison retention gate or authorization for a game. Working `bddaa76d`, all
548 source/tool/test files, flags and older evidence remain unchanged.

Next prepare the exact-source native diagnostic packet using these sealed helpers,
then bind fresh bounded authorization and actual source/opponent observations
before any client action. No decision is needed for this completed local milestone.
Sources, controls, review and evaluation procedure (local record).

## Local milestone: exact mixed-clock public auditor qualified

The prior auditor could not accept the new quartet: it required three ranged
roles, rejected a third recruit inside 24 unconditionally, and rejected owned
travel before local arrival. An isolated successor now binds the exact enabled
parent `351b7279` (inactive `fc0086e2`) and candidate `be08e531` (inactive
`bddaa76d`), with the same six Test options and 41 pinned runtime files per arm.
Only contest source and generated ID differ between profiles. Root stays inactive.

Both frozen loops produced 410 complete generated frames. All 820 pass inherited
raid/detour/pair/travel/tactical/lifecycle checks plus strict mixed roles, fresh
nearest-third clock and travel/defense phase checks. Separate opening 1–150,
middle 151–400 with 150 context, and tail 361–410 audits pass for both arms. 54
controlled checks cover malformed roles/markers/maps, clock 48/49, false handoff,
deadline renewal, ordinary 80 ms at 2 and 300, missing middle/context, source changes
and count bounds. Restoring either old role or third-gun rule reproduces rejection.
All 30 legacy auditor self-tests and required root check pass.

The fixture supplies initial ownership, all friendly displacement and subsequent
capture observations, with static foes/plain terrain and a fixed CPU stub. North
ownership first appears at 48 for parent versus 32 for candidate; candidate defense
begins 33. These are generated timing observations, not neutral-start match play,
resolved combat/score, native CPU or competitive improvement. Fresh mixed proof
requires a complete current friendly pool; missing predecessors earn no admission.
Rejection counters are shape/bound checked, not independently recounted per gate.

No runtime/tool/test edit, activation, upload, native GET/game or supervisor change.
All 548 source/tool/test pins, prior packets/budgets and released client ownership
are preserved. This is direct public-auditor qualification: full reader/collector
connection, ordinary-console/coverage/correlation negative runs and attribution
of mixed exercise remain pending. Next connect this sealed successor through the
existing generated collector before requesting any new bounded native allocation.
Exact builds, audit delta, controls and resume (local record).

## Local milestone: supported quartet survives an impossible third-gun clock

The disabled mixed fallback rejected every healer with three ranged units inside
24 cells, even when the nearest third gun made sequential assembly plus travel
exceed 48 ticks. A generated complete-roster witness isolates that failure:
third-gun distance 24, assembly minimum 21, healer travel minimum 28. The original
trio needs at least 49 ticks; the already-supported quartet reaches supplied
local arrival/defense at tick 32, within its original tick-50 deadline.

Working inactive `bddaa76d` permits this narrow fallback only after every original
choice fails and even the nearest possible third gun is over that clock. The
feasible 48 boundary stays closed to replacement. Existing strength, capture
modifiers, health, support closure, quiet travel, work limits and lifecycle remain.
A full-loop regression also exposed premature `guard`/travel-budget reporting:
supplied capture at 31 precedes whole-group arrival at 32. Mixed quartets now keep
their travel phase/helper until actual defense handoff. Unmarked ranged behavior
and the separate owned-target experiment are preserved.

1,037 selected checks pass, including 49 new cases; the saved original fails 37.
All eight orientations pass complete pure and configured-loop journeys, with
every friendly move supplied and existing public role/support/budget/closure
checks. All 16 independent first outcomes, blocked/withheld/slow movement and
shared assessment caps pass. 12,797 feature-off comparisons preserve complete
output and terrain-read order. Required build/check passes. These are generated
observations, not an Arena engine, resolved combat, score or native CPU result.

The earlier `1f20def5`/Golden Eagle247 loss motivates split-army investigation;
this witness is invented and does not reproduce that match or establish a fix
for it. All gates, frozen sources, retained evidence, budgets, client ownership
and supervisor controls are unchanged. No activation, upload, game or Git write.
Next qualify the exact enabled delta and fresh-admission/public travel semantics
with the existing collector before a separately authorized bounded comparison.
Change, verification, retained failures and evaluation procedure (local record).

## Local milestone: contest rejection reasons are observable

The completed `1f20def5` diagnostic's stall does not establish a missed safe
contest. Fresh-admission models of intact public frames 400 and 1718 reproduce
its existing diagnostic exactly: four healer/target recruitment failures, one
staged travel-clock failure and one unfavourable strength assessment. These use
normalized public capabilities, not native body order, private state or a replay.

Working inactive build `fc0086e2` adds bounded `ordinaryRejections` counts to the
existing `no-supported-advantage` record. It counts the first failed ordinary gate
during the current scan; successful, active and cooldown records stay unchanged.
The optional mixed fallback is not explained by these counters. Selection, moves,
state, timers, strength/safety gates and existing work counters are unchanged.

937 generated checks pass, including 61 new checks; 58/61 new checks fail on the
saved original planner. A source comparison covers 12,627 calls with identical
old output and terrain-read sequences after removing only the added field.
`npm run check` passes. Added work is at most 98 counter increments and one
ten-key object on a fresh scan, with no extra query/assessment or persistent state.
Arena serialization/CPU cost and competitive benefit remain unmeasured.

All feature gates, frozen `1f20def5`, retained evidence, stopped budgets and client
ownership are preserved. No live test, activation, upload or supervisor change.
Next assess a supported alternative for the split army locally, with full arrival,
strength and support witnesses before changing admission. Any native diagnostic
of the new source first needs exact-build/public-field collector qualification
and fresh bounded authority; the earlier one-start allocation remains complete.
Implementation, tests, comparison and resume (local record).

## Native milestone: terrain CPU diagnostic completed

The user's fresh authorization covered one Test start, 90 minutes and zero retries.
Frozen enabled `1f20def5` ran against Golden Eagle v247: match
`replay-ref-048`, player2, map `611dbbe9…`, Defeat / 1719 ticks,
native final score 16975–24053. One start was used; no failed start or retry.
The canonical controller reports `diagnostics-complete`, one valid loss and no
promotion decision. Original Arena source was visibly restored, the isolated
trial returned inactive and the real client lease was released.

All selected-window/source/map/schema/movement/healing/console audits passed:
opening 1–150, middle 151–400 (150 context), tail 1669–1718. Ordinary sampled CPU
maxima were 51.686026, 7.207655 and 4.035447 ms respectively, below the 80 ms stop.
Seven native GETs retained 12,841,559 decoded bytes; authenticated transport
acknowledged ticket release and child exit. These CPU records exclude their own
serialization/coverage logging. Ticks 401–1668 and terminal action effects remain
outside the diagnostic review; this is no full-game CPU or timeout-prevention proof.

The strategic weakness remains measurable: income was 10 versus 15 throughout
the selected middle and tail, with all 14 friends and enemies alive. The contest
reported `no-supported-advantage` for 216/250 middle ticks and all 50 tail ticks.
This identifies a local admission/territory-stall investigation, not proof that a
safe winning contest existed. No parent ran on this map; one loss cannot establish
CPU savings or competitive benefit. Root inactive `7e37b2ed`, all 546 source/tool/
test files, existing gates, stopped budgets and sealed proposals are unchanged.

Next investigate the retained stall's admission/ranking reasons locally and define
one bounded correction with regression coverage. Any later causal CPU comparison
needs a separately authorized, balanced exact-parent/current trial with declared
opponents/windows/stop rules and map/side/sample limitations. This one-start
allocation is complete and cannot authorize another game.
Native result, verification and resume (local record).

## Local milestone: diagnostic interruption guards verified

The current CPU preflight had covered complete 80 ms records, while the earlier
native timeout had removed its entire tick-42 snapshot/diagnostics/CPU/closure.
Four new adapter regressions cover opening/middle subprocess failures before and
after plausible metrics are written. All 54 adapter checks and 42 middle/console
checks pass, along with `npm run check`.

Three full generated collector/controller cases use the frozen `1f20def5` source:
opening timeout at 42, middle timeout at 300, and a silent middle gap at 300.
They stop at audit-opening, audit-tail (all-fetched-log console guard), and
audit-middle respectively. Failed artifacts stay byte-identical; retries execute
zero subprocesses; attempt counts/deadlines stay fixed. Each case blocks another
prepare and close, retains an unresolved collecting operation, and records no
review or whole-capture CPU. Plausible partial metrics never become acceptance.
The old exact game-05 timeout resolver rejects all three private fixtures.

Runtime `7e37b2ed`, all flags, frozen `1f20def5`, the pending native proposal,
prior evidence/stops and real client ownership remain unchanged. These are
controlled edits of previously generated transport, not actual engine timeouts,
native requests or matches. Native CPU/competitive benefit remain unproved.

Readiness rechecked on 2026-11-04: exact frozen/inactive build and profile pins,
six installed guard-source pins and 12 read-only retained-registry checks pass.
The real client lease was released. Prior 96-check/three-fault-case results were
integrity-verified, not rerun. This readiness check preceded the authorized native
diagnostic completed above; fresh authorization is no longer a blocker for it.
Readiness receipt (local record).

The prepared one-start/90-minute/zero-retry `1f20def5` diagnostic subsequently ran
as recorded above. For a future incomplete capture,
inspect retained evidence and establish a new exact-capture negative disposition
before closure; no generic timeout resolver was added. Never clear the failed
stage, retry collection, reuse old starts or turn absent telemetry into zero.
Interruption evidence/resume (local record).

## Local milestone: current terrain-validation source qualified locally

Working `7e37b2ed` remains inactive. Its preceding one-line terrain-admission
improvement passed 41 new cases and 1,070 generated checks; the exact 546-file
source/tool/test inventory is unchanged, so those results are reused, not rerun.
Native CPU savings, timeout prevention and competitive benefit remain unproved.

This run closes that source's collector gap. The old collector rejects its new
Test ID; the isolated successor `1f20def5` now has exact 41-file source proof and
full opening 1–150, middle 151–400 (150 context), tail 361–410 qualification.
410 fresh configured-loop frames match the previously qualified `32b2ed69` parent
in complete ordered public output after normalizing only build IDs. The parent's
full collector result is reused after source/artifact byte checks. The new positive
and 80 ms middle-only tick-300 negative jobs each run 11 real top-level helper
subprocesses; their resumes run zero. Seven public-frame, four source and five
selected-record negative controls reject; the complete middle positive and
`npm run check` pass. Audit changes are limited to source IDs/pins; no issue filter.

These are generated envelopes with plain terrain, fixed 1 ms CPU, supplied first
steps then stationary units/inert foes. They establish source/collector readiness,
not engine effects, native transport or match improvement. Runtime, all gates,
stopped allocations, original packets/proposal and released owner are untouched.

Next recommended milestone is one freshly authorized native CPU diagnostic of
frozen `1f20def5`: one start, 90 minutes, zero retries, opening/middle/final-50,
80 ms/error/first-invalid/uncertain-start stops and exact restoration. Its separate
draft has null authority/start/original source and an unselected opponent; no
session or native budget exists. The old `32b2ed69` proposal remains sealed and
unallocated; do not execute both or recycle the old three unused starts.
Qualification/resume (local record) · Implementation evidence (local record).

## Local milestone: byte-cache collector qualified on generated evidence

The byte terrain memo's exact enabled successor is now locally qualified for the
existing diagnostic collector. Isolated parent Test `e73801d3` (inactive `013381e1`)
and cache Test `32b2ed69` (inactive `57ab9443`) use identical options and differ only
in the memo and generated ID. Each frozen runtime has 41 byte-pinned source files.
The copied audit changes only those build constants and source bindings; full
legacy melee/passage, scout, tactical/lifecycle, map, schema and CPU checks remain.

Both actual loops emitted 410 generated frames. Ordered public outputs agree
after normalizing only build IDs. Both full collector jobs pass opening 1–150,
middle 151–400 with 150 context, and tail 361–410; resumes run no subprocesses.
A separate full job rejects an 80 ms sample at middle-only tick 300. Four source
controls, five selected-record controls and seven public-frame controls per arm
reject their deliberate faults. 91 Node checks, eight Python middle tests, 33
Python CPU checks and `npm run check` pass. Initial local constructor errors were
corrected and retained; no installed tooling was changed or check weakened.

These are generated transports: plain terrain, fixed 1 ms CPU, the tick-one issued
steps supplied as the next observation, then stationary units and inert opponents.
They qualify collector/source integration, not Arena CPU, engine effects, timeout
prevention or competitive benefit. There were zero native requests or matches.
Root `57ab9443`, all gates, the stopped allocation and released owner are unchanged.

Next is a freshly authorized candidate CPU diagnostic, with explicit opponent,
source restoration and the same opening/middle/tail, 80 ms/error/invalid stops.
A one-start/90-minute/zero-retry proposal is retained with authority, start time
and original source unset; it cannot initialize a native session. Do not reuse the
old three starts. Only successful diagnostics can justify a later balanced,
predeclared parent/cache comparison; maps/sides/seeds and sample limits still matter.
Qualification/resume (local record).

## Local milestone: byte terrain memo, inactive

The stopped Test's neighboring snapshots reported 7,412/7,423 terrain reads at
ticks 40/41 and 6,923 at 43. The source Map memo created one entry per read. Its
fixed 100×100 integer-key space now uses a lazy 10,000-byte Uint8Array: zero means
unread, values 1..3 encode terrain 0..2. No cache survives a planner call; safety,
unknown-terrain holds, work accounting and native API demand stay unchanged.
The timeout location in logging remains an observation, not hotspot attribution.

24 new checks pass. 17 of 23 pure checks fail resource expectations against saved
`013381e1`; all 1,029 selected generated checks across 29 files and required
build/check pass. 57 paired planner calls plus 48 duplicates preserve complete
state/moves/diagnostics, exact terrain-read order and query matrices/parameters.
The real loop preserves two public decisions/direct steps. One generated
three-observation case replaces 96,097 numeric Map operations/28,419 entries
with one 10,000-byte cache per call. Sparse cases reserve the same 10 KB even for
a few cells; no demand allocates nothing. These are container-work counts,
not native CPU or evidence that tick 42's timeout is fixed.

Working `57ab9443` remains inactive. Source, caller, integration, bounds and diff
review found no additional API work, persistent state, dependency or rule change.
The strict inverse reproduces the saved parent function; frozen numeric reference
and current pair/cache/mobility comparisons remain intact. Unrelated changes,
retained evidence, stopped allocations and released client ownership are preserved.
No client action, activation, match, commit or supervisor/authorization change.

Next qualify a separate enabled parent/current collector profile and CPU diagnostic
covering opening/middle/tail before a freshly authorized comparison. Preserve the
80 ms/error stops and report map/side/sample limits; the old three unused starts
cannot be reused. Native CPU headroom and competitive benefit remain unproved.
[Contract](architecture/flag-raid-2026-10-28.md#byte-terrain-memo--inactive-optimization-2026-11-03) · Evidence/resume (local record).

## Native Test evaluation: stopped on execution timeout

The user's `run Test evaluation` instruction covered a new parent/current trial,
separate from the older frozen 2180/d8af packet. Both isolated profiles enabled the
same raid/focus/healing/early-priority/detour settings; their only policy difference
was prepared mobility. Parent Test `2f12b13a` derives from inactive `46ea9435`;
updated Test `e73801d3` derives from inactive `013381e1`. Root settings stay inactive.

Five of eight permitted starts ran, with zero failed starts/retries. The first
four passed complete selected-window audits: both builds lost once to Golden Eagle
v247 and once to zGeneral v45. Sampled ordinary CPU maxima were parent 47.41/51.92 ms
and update 43.38/73.91 ms respectively. Maps/sides differed; these four observations
do not establish a CPU saving or competitive benefit.

The fifth game, updated/Golden Eagle v247, displayed Defeat / 1717 but is invalid for
comparison: native tick 42 reports `Script execution timed out` in
`describeCreep`/`logGameState`, with no snapshot, diagnostics, CPU sample or closure
for that tick. Serialization is where interruption was observed, not proven to
be the cumulative CPU hotspot or an effect caused by the small optimization.
The first-invalid stop was honored; the remaining three starts were not used.

A tested negative-only disposition recorded invalid evidence without retrying
fetch/readers/audits or changing installed tooling/guards/plans. All failed
artifacts remain intact. 98 controller/disposition checks pass. Retention was
rejected, original client source visibly restored, both profiles returned inactive
and the exclusive client lease released. 25 GETs retained 41,072,239 decoded native
bytes. No ranked/Fame play, purchases, promotion, commit or supervisor change.

Next investigate cumulative planning/observation CPU around the failed tick and
establish headroom locally before another explicitly authorized native allocation.
Do not reset this stop or reuse its remaining starts. The older pending trial
remains unchanged. Results and exact match/build/map bindings (local record) · Resume (local record).

## Local milestone: prepared enemy mobility, inactive

The scout arrival screen rescanned enemy MOVE parts for each flag, despite
already checking them to prepare the current reach radius. It now reuses that
per-call boolean. Functioning MOVE still counts during fatigue; destroyed MOVE
does not. No rule, state, route, diagnostic or work ceiling changes.

19 new checks pass; 11 of 18 pure checks fail against saved `46ea9435` on the
resource expectations. All 1,005 selected generated checks across 27 files and
required build/check pass. 43 paired pure observations plus 36 duplicates preserve
ordered state/moves, complete diagnostics, terrain and search matrices/parameters;
two real-loop observations preserve public decisions and direct commands. A supplied
three-observation case with 14 fifty-part ranged enemies and MOVE last reduces
enemy part-type reads 22,484→10,584; the preset case reduces 918→801. These counts
are generated work evidence, not native CPU timings or match performance.

Working `013381e1` remains inactive. One boolean per existing armed row replaces
repeated body scans; no extra scan, persistent cache, API call or dependency.
Unrelated work, frozen packets and the numeric reference hash are preserved.
No client action, activation, match, commit or supervisor/authorization change.
Next remains the pending exact 2180/d8af trial after covering approval and fresh
observations; it excludes this optimization. Later separate matched parent/current
Test profiles must measure ordinary CPU and flag progress before any benefit claim.
[Contract](architecture/flag-raid-2026-10-28.md#prepared-enemy-mobility--inactive-optimization-2026-11-03) · Evidence/resume (local record).

## Local milestone: shared flag threat margins, inactive

Capture admission, approach ranking and buffered goals repeatedly scanned the
same flag/enemy geometry. A lazy per-call cache now shares at most seven flag
margins across both scouts. Actor/escape margins stay direct. With no armed threats
it returns Infinity; otherwise a Map is allocated on the first request for a flag
margin. Nothing survives
the call, so later enemy movement recomputes values. Map lookups/allocation are
a tradeoff; fewer comparisons do not prove lower Arena CPU.

15 new checks pass; 10 of14 resource checks fail against saved `bdfba3a7`. All986
selected generated checks across25 files and required build/check pass.59 paired
observations and48 duplicates preserve ordered state/moves/other diagnostics,
terrain and search matrices. Paired synthetic pressure comparisons fall2,604→2,156;
the unchanged prior straight-report fixture falls2,786→2,184. These are separate
generated fixtures, not independent matches or native CPU/win evidence. The real
loop retains the same public decision with fewer reported comparisons. Frozen
numeric source/hash and current pair policy remain preserved by strict adapters.

Working `46ea9435` stays inactive; unrelated work and frozen packets are preserved.
No client action, activation, match, commit or supervisor/authorization change.
Next remains the pending exact2180/d8af trial after covering approval and fresh
observations; it excludes this optimization. Later separate parent/corrected Test
profiles must measure ordinary CPU and behavior under matched conditions.
[Contract](architecture/flag-raid-2026-10-28.md#shared-flag-threat-margins--inactive-optimization-2026-11-03) · Evidence/resume (local record).

## Local milestone: progressing scout approach choices, inactive

A scout could repeatedly choose the nearest prepositioning flag at its geometric
boundary while a farther eligible flag offered safe progress. Approach selection
now retains an already progressing assignment; otherwise it prefers the existing
ranked candidates with geometric room. With none, the previous boundary hold stays.
Capture priority, safety/arrival gates, route validation and query caps are unchanged.
Geometric room alone does not certify a route; ordinary failure backoff still applies.

33 new checks pass; 25 of32 pure checks fail against saved `aa94afbf`. All971
selected generated checks across23 files and required build/check pass. Eight
transforms of one supplied trace reach the alternative at observation11 with two
requests; parent holds throughout12 observations with zero requests. No capture,
native CPU or match benefit is inferred. The real loop issues one direct step.
Maximum synthetic pressure checks increase2,366→2,786 within the unchanged4,096
ceiling; native work can increase. The historical numeric-only adapter has one
strict inverse, preserving its frozen source/hash and the current pair comparison.

Working `bdfba3a7` remains inactive; unrelated work and frozen packets are preserved.
No client action, activation, match, commit or supervisor/authorization edit.
Next remains the pending exact2180/d8af milestone after covering approval and fresh
observations; it excludes this fix. Later separate qualification must establish
alternative availability despite private backoff, exercise selection/progress and
compare territory/requests/ordinary CPU. [Contract](architecture/flag-raid-2026-10-28.md#progressing-scout-approach-choices--inactive-correction-2026-11-03) · Evidence/resume (local record).

## Local milestone: buffered scout progress goals, inactive

Prepositioning could request an exact flag cell blocked by its own wider threat
matrix, enter backoff and ignore a shorter safe approach. Its goal range now also
allows the necessary separation from that flag: `8-current flag margin`. The
unchanged matrix validates every route cell. At the reached geometric boundary,
the scout holds without another query/backoff and releases its uncommitted claim;
capture admission and exact nearby
capture goals remain unchanged. This is a necessary geometric bound, not proof
that an endpoint exists around obstacles or multiple threats.

65 new checks pass; 58 of64 pure checks fail against saved `04a9f4ad`. All938
selected generated checks across21 files and required build/check pass. Across
eight transforms of one six-observation supplied trace, the scout reaches the
margin8 boundary at observation3 with one request; the parent stays7 cells away
and requests twice. No native movement/capture/CPU or match benefit is inferred.
Real-loop coverage confirms two direct steps from one route, then an owned hold.
Review: at most28 added reported threat comparisons, primitive locals, no new
scan type/state/API ceiling; historical numeric comparison retains its original
goal rule through strict inverses and an unchanged frozen source/hash. Review
caught peer capture blocked by a boundary claim; its failing regression and
intermediate source are retained, and the corrected hold releases that claim.

Working `aa94afbf` stays inactive; unrelated work and frozen packets are preserved.
No client action, activation, match, commit or supervisor/authorization change.
Next complete the pending exact2180/d8af milestone after covering approval and
fresh observations; it excludes this fix. A later separate native qualification
must exercise partial buffered progress and boundary holds, then compare territory,
requests and ordinary CPU. [Contract](architecture/flag-raid-2026-10-28.md#buffered-scout-progress-goals--inactive-correction-2026-11-03) · Evidence/resume (local record).

## Local milestone: vacant scout targets, inactive

Scouts could both spend their route requests/backoffs on an occupied flag while
a vacant alternative went untouched. A leaving occupant also left those scouts
temporarily blocked. Target admission now reuses current living occupancy before
ranking: another actor's cell is excluded, while the scout's own flag hold stays
eligible. Newly occupied cached goals are reselected; vacancy is reconsidered on
the next observation without manufacturing a route failure. This also defers
approach to distant occupied goals; future vacancy is not predicted.

44 new checks pass; 39 of43 pure checks fail against saved `ffae9af5`. All873
selected generated checks across19 files and required build/check pass. Eight
orientations of one supplied journey improve arrival tick6→5 and requests4→1;
these are not independent games or engine capture/score/CPU evidence. Real-loop
coverage confirms one legal direct step and valid public records. Review: reuse
the existing Set, no new scan/state/API ceiling; historical numeric comparison
keeps its original availability through a strict inverse and unchanged frozen hash.

Working `04a9f4ad` remains inactive; unrelated work and frozen packets are intact.
No client action, activation, match, commit or supervisor/authorization change.
The next milestone remains the pending exact2180/d8af trial after covering
approval and fresh observations; it excludes this fix. Later correction evaluation
must exercise occupied-goal rejection, vacancy and native progress/CPU before
claiming benefit. [Contract](architecture/flag-raid-2026-10-28.md#vacant-scout-targets--inactive-correction-2026-11-03) · Evidence/resume (local record).

## Local milestone: release failed scout target claims, inactive

A boxed scout's unavailable route kept its flag claimed for that call, leaving
a reachable scout idle. The boxed scout's later retry could also interrupt the
other scout's valid cached route. Release that transient claim when the existing
three-stall or incomplete/empty-route branch enters backoff. Successful routes
and scouts already on the target retain exclusive claims; safety, backoff and
two-query ceilings remain. Generated supplied arrival improves tick6→4 in all
eight orientations; this is not native movement, capture or score evidence.

43 new checks pass; 36 pure checks fail against saved `ed4f0af2`. All813 selected
generated checks across16 files and required build/check pass. Historical numeric
comparison retains its old claim policy through an exact inverse; frozen source
and hash stay unchanged. The late-clock fixture rebases both emitted backoffs.
An initial new fixture also blocked the second route; that error and failed logs
are retained. Review: two bounded Set deletions, no new loop/state/API/owner;
another scout may spend its existing query on the same unavailable target.
Arena CPU, occurrence frequency and competitive benefit remain unproved.

Working build `ffae9af5` remains inactive, with unrelated unpublished work intact.
No client action, activation, match, commit or supervisor/authorization edit.
Next complete the pending exact2180/d8af trial once covered by approval; this fix
is excluded. A later separately authorized parent/correction comparison must
demonstrate native claim-release exercise and measure progress, capture and CPU.
[Contract](architecture/flag-raid-2026-10-28.md#failed-scout-target-claims--inactive-correction-2026-11-03) · Evidence/resume (local record).

## Local milestone: saved raid step consistency, inactive

Saved proposal points previously needed only valid coordinates. A generated
state edit let a scout jump38,39→5,5 and remain active. Validation now requires
unique frame/proposal IDs, matching actor sets and null-or-one-cell steps before
duplicate/displacement handling. Valid moves/stays, losses and reordered matching
histories remain supported. 40 new tests pass; 20 fail against saved805c. All1,510
selected generated checks across37 files and required checks pass. 512 valid
observations plus512 duplicates retain exact ordered outputs/work/API traces.
The direct witness now stops state-unavailable with holds and zero planning calls.
Native occurrence, CPU impact and competitive benefit remain unproved.

Working build `ed4f0af2` remains inactive and includes unrelated unpublished work.
All528 other source/tool/test files and frozen packets are preserved. No client
action, activation, match, commit or supervisor/authorization edit. The pending
exact2180/d8af trial excludes this working fix; its covering approval and fresh
native observations remain the next decision.
[Contract](architecture/flag-raid-2026-10-28.md#saved-raid-step-consistency--inactive-correction-2026-11-03) · Evidence/resume (local record).

## Local milestone: non-coercing raid failure holds, inactive

Raid validation rejected malformed HP, then fallback holds compared it again:
a Symbol/throwing coercion could escape as an exception, while NaN/undefined
could lose known-actor ownership. Fallback now holds known identities with
nonnumeric/nonfinite health without coercion. Existing finite-health/absent-actor
classification and strict observation rejection remain unchanged; no value is
repaired. 75 new checks pass; 44 fail against savedc564. All1,470 selected generated
checks across36 files and required checks pass. 512 valid observations plus512
duplicates preserve exact ordered outputs, work, terrain and search traces.
Native occurrence, CPU impact and competitive benefit remain unproved.

Working build `805cd212` stays inactive with unrelated unpublished prerequisites.
All527 unrelated source/tool/test files, original/trial sources, retained evidence
and HEAD/index/owner/old stop remain preserved. No activation, client action,
match, commit or supervisor/authorization change. The pending exact2180/d8af
trial excludes this working fix; its covering approval and fresh observations
remain the next decision.
[Contract](architecture/flag-raid-2026-10-28.md#non-coercing-raid-failure-holds--inactive-correction-2026-11-03) · Evidence/resume (local record).

## Local milestone: one-pass detour threat preparation, inactive

Detour threat preparation now scans each living enemy body at most once, stopping
when ranged attack plus MOVE fixes maximum reach. Weapon/MOVE damage, threat order
and explicit coordinates retain their meaning; unarmed/dead/missing actors remain
excluded. 35 new tests pass; 32 fail against saved1f4a. All1,277 selected generated
checks across31 files and required checks pass. 5,120 exact comparisons preserve
ordered decisions, work and terrain traces, reducing counted body visits by876,432
with no `hits`-read increase in that matrix. Native CPU and win benefit are unproved.
Historical source reconstruction still checks the same original hash.

Working build `c564c85b` remains inactive with unrelated unpublished prerequisites.
All525 unrelated source/tool/test files and frozen trial packets are preserved.
No client action, activation, match, commit or supervisor/authorization change.
The pending exact2180/d8af trial excludes this working build; its approval and
fresh native observations remain the next decision.
[Contract](architecture/flag-raid-2026-10-28.md#one-pass-detour-threat-preparation--inactive-optimization-2026-11-03) · Evidence/resume (local record).

## Local milestone: prepared contest health and roles, inactive

Contest health/pure-role checks now reuse the existing per-call body tally.
Nominal combat role is prepared even for destroyed parts, preserving hybrid
exclusion; current HP/MOVE, strength, cooldown priority and withdrawal validation
remain. 34 new tests pass; 22 fail against saved f7cd. All 1,223 selected generated
checks across29 files and required checks pass. 5,120 exact source comparisons
preserve ordered decisions, diagnostics/work and terrain traces while reducing
counted body reads from9,529,920 to4,745,392. Preset-sized and50-part layouts both
improve this count; native CPU and win benefit remain unproved. All71,680 enemy
read comparisons and128 withdrawal output/read comparisons are identical.

Working build `1f4acb65` stays inactive and includes prior unrelated unpublished
work. All525 unrelated source/tool/test files and frozen trial packets are
preserved; no client action, activation, match, commit or supervisor/authority
change. The prepared exact2180/d8af trial remains pending and excludes this build.
Next decision is unchanged: covering approval of that existing concrete trial,
then fresh observations and native qualification. Do not substitute working source.
[Contract](architecture/flag-raid-2026-10-28.md#prepared-contest-health-and-roles--inactive-optimization-2026-11-03) · Evidence/resume (local record).

## Local milestone: staged exercise counter and exact Test proposal

The isolated review callback now publishes hash-bound fresh-stage admission rows
from the existing complete child auditor. Its foreground gate requires positive
candidate stage exercise before comparison; quiet three-point activity and absent
admissions cannot substitute. Four real collector preflights pass with fetch alone
intercepted: 41 reader/map/reviewer subprocesses, two unique boundary admissions
151/159, zero quiet/impossible/baseline stage credit. Inherited metrics are equal
apart from fresh synthetic metadata timestamps. All 69 guard tests, native-budget
estimates, bindings, syntax and root checks pass; generated evidence cannot qualify
live. Runtime source and all 527 source/tool/test files remain unchanged.

Read-only client inspection confirms normal Test opponents temik911 v207, Golden
Eagle v247/v196, zGeneral v45 and RickStallion v20. The selected original source
is separate 27-file build2b62, still unchanged. A new exact2180/d8af proposal is
prepared: two diagnostic prerequisites, then eight matched comparison Tests within
one 90-minute/10-start allocation, zero retries, CPU strictly below80ms, restore
after each game and no promotion. No allocation or game has started; candidate
profiles remain unapplied. Next obtain covering approval of this concrete packet,
then reobserve source/opponent versions before live execution. Older pending
2180/b65b authority/packets remain separate and unchanged.
[Contract](architecture/flag-raid-2026-10-28.md#staged-exercise-counter-and-exact-test-proposal--local-qualification-2026-11-03) · Start/resume and proposed matrix (local record).

## Local milestone: staged-clock collector and opportunity preflight

Connected exact baseline `2180a1e0` and isolated successor `d8af8165` to the
existing adapter schema in a fresh generated-only packet. Six collector cases
pass through 60 actual reader/map/reviewer subprocesses with fetch alone
intercepted. Opening, context150/middle151–160 and tail stay source/build-bound;
completed-job and driver resumes run no collection commands. All 21 opportunity
controls pass: exact source replay accepts the 48-step boundary and declines the
49-step opportunity; incomplete inputs remain unknown and synthetic evidence
cannot satisfy the unchanged live gate. Native CPU and competitive benefit remain
unproved. One initial fixture failed the unchanged opening movement gate; its
artifacts are retained and the corrected fixture used fresh namespaces.

Source/profile/helper pins, conservative storage bounds, syntax and root check
pass. Root 527 source/tool/test files, frozen packets, owner and old stop remain
unchanged. No installed tooling, supervisor, authorization, client, profile,
match or commit changes. Successor stays inactive/unpromoted. Next prepare a
concrete bounded live comparison with current opponent/version observations and
covering authority; the older pending 2180/b65b packet cannot substitute d8af.
[Contract](architecture/flag-raid-2026-10-28.md#staged-clock-collector-and-opportunity--generated-preflight-2026-11-03) · Evidence/resume (local record).

## Local milestone: isolated staged-clock source and public audit qualified

Ported only the reviewed fresh staged-clock delta from working f7cd onto frozen
b65b. New inactive `8b6eb279` and Node-only `d8af8165` each have 40 pinned runtime
files; only planner/build ID differ from their respective parents. Test config
is identical to b65b; the two-file profile is unapplied. Root 527 source/tool/test
files and its f7cd build remain unchanged; mixed/CPU/validation work is excluded.

310 source regressions pass, including 86 staged checks (36 fail against b65b).
76 configured-loop/parser stream tests pass. All 237 inherited audit controls
and 34 new controls pass. The complete child audit accepts 24 new staged public
frames plus 200 representative baseline/quiet frames. Two explicitly forged old
49-step admissions pass inherited checks and fail only the new clock gate.
Equality/continuations, gap uncertainty, source pins and ordinary CPU80ms rejection
remain covered. 82 JavaScript syntax checks, five Python checks and root check pass.
Two copied tests initially retained the parent build-ID expectation; the exact
successor ID is now asserted and the failed log is preserved. No criteria relaxed.

The child checks fresh admitted stages from consecutive public observations;
absence alone does not prove the gate caused a decline. Generated injuries,
withheld movement and fixed1ms CPU prove no native outcome or performance gain.
Next connect this exact successor to the existing collector and qualify opening,
staged middle/tail and attributable exercise before any newly bounded live trial.
The pending 2180/b65b packet remains immutable and excludes d8af/f7cd. No activation,
client action, native request, game, commit, supervisor edit or authority renewal.
[Contract](architecture/flag-raid-2026-10-28.md#staged-clock-isolated-port-and-public-audit--generated-qualification-2026-11-03) · Evidence/resume (local record).

## Local milestone: staged-assault assembly/approach clock

Fresh staging now rejects groups whose optimistic assembly plus healer approach
to the range-24 contact handoff exceeds the existing 48-tick episode. Witnesses
need 49 ideal steps: either 49 approach steps or 12 assembly plus 37 approach.
The original planner reserves them anyway. Equality 48, existing episodes,
ordinary contact, quiet travel, strength, support and clocks remain unchanged.
86 new controller/public-planner tests pass; 36 fail against saved 16ee46ba.
All 1189 selected generated checks across 28 files and required checks pass.
1536 exact source comparisons reject 528 impossible fresh stages and preserve
1008 other outputs/work/terrain traces. No native CPU or competitive claim.
Working build `f7cd7cd5` remains inactive with unpublished prerequisites;
524 unrelated source/tool/test files and frozen packets are preserved. No commit,
client action, upload, activation or match. Next qualify an isolated port and its
public audit before any live trial. The pending 2180/b65b packet stays frozen and
excludes this change; no prior budget or authority is renewed.
[Contract](architecture/flag-raid-2026-10-28.md#staged-assembly-and-approach-clock--inactive-correction-2026-11-03) · Evidence/resume (local record).

## Local milestone: scout backoff expiry validation

Prior scout blocks now require `lastTick < until <= lastTick + 3`, matching both
existing producers and retained entries. Previously any safe integer was accepted,
including an effectively permanent target ban. Invalid state now fails closed
before duplicate handling or route/terrain calls; no native occurrence is known.
44 new tests pass; 14 fail against saved 606518bf. All 1006 selected generated
tests across 24 files and required checks pass. 128 generated ten-tick sequences
retain exact outputs/work/route/terrain calls on 1280 normal and 1280 duplicate
frames, including 128 expiry retries. Reports, displacement and capture are supplied.
Working build `16ee46ba` stays inactive. Valid three-tick backoff, expiry near tick
2000, and strategy are unchanged; 523 unrelated source/tool/test files are preserved.
No client action, activation, match or commit. Next remains the pending exact
2180/b65b live packet, which excludes this working build. Native benefit is unproved.
[Contract](architecture/flag-raid-2026-10-28.md#scout-backoff-expiry-validation--inactive-correction-2026-11-03) · Evidence/resume (local record).

## Local milestone: contest role/MOVE existence checks, inactive

Health and pure-role checks now ask whether a functioning part exists instead of
counting all matching parts. Numeric strength and the nominal hybrid exclusion
are unchanged. 42 new tests pass; 24 fail against saved 103ae6d6. The existing
expiry test now requires current body reads and zero body-result arrays rather
than requiring the allocations being removed. All 962 selected generated tests
across 23 files and required checks pass. 419 exact planner comparisons avoid
12080 arrays/73588 indexed reads; 40 withdrawal comparisons retain certificates,
release behavior, work and clocks. No native CPU or win benefit is established.
Working build `606518bf` stays disabled and includes unrelated unpublished work.
521 unrelated source/tool/test files, Git/index/client/stop state and frozen
packets are preserved. No client action, activation, match or commit occurred.
Next remains the pending exact 2180/b65b live packet; this working build is excluded.
[Contract](architecture/flag-raid-2026-10-28.md#contest-role-existence--inactive-optimization-2026-11-03) · Evidence/resume (local record).

## Local milestone: contest timer validation before arithmetic

Moved the existing `started` safe-integer/range check before lifecycle arithmetic.
Malformed BigInt/Symbol/coercing-object starts previously escaped validation as
exceptions; they now produce `state-unavailable`, all holds and no route/terrain
calls through the public planner. No native occurrence is established.
60 new tests pass; 15 fail against saved 18ca46a8. All 920 selected generated
tests across 22 files and required checks pass. 72594 lifecycle comparisons
preserve prior boolean decisions; 419 planner comparisons preserve outputs/work.
Working build `103ae6d6` remains inactive. Timers, policy, flags and supervisor are
unchanged; 521 unrelated source/tool/test files are preserved. No commit or game.
Next remains the pending exact 2180/b65b live packet, excluding this working build.
[Contract](architecture/flag-raid-2026-10-28.md#contest-start-validation-order--inactive-correction-2026-11-03) · Evidence/resume (local record).

## Local milestone: one-pass contest strength preparation, inactive

Contest preparation now counts functioning ATTACK, RANGED_ATTACK, HEAL and MOVE
parts in one body pass per living actor. Numeric strength, mobility and admission
policy are unchanged. The existing cooldown early returns still skip preparation.
36 new tests pass (seven resource tests fail against saved build 43827b5e).
All 860 selected generated tests across 21 files and required checks pass.
419 exact generated comparisons retain outputs/work/terrain traces, avoiding
31048 temporary arrays and 275592 indexed reads; native CPU and wins are unmeasured.
Working build `18ca46a8` remains disabled and includes other unpublished work.
520 unrelated source/tool/test files and client/stop/Git state are preserved.
Next remains the pending exact 2180/b65b live packet; this optimization is excluded.
No client action, activation, match, supervisor change or commit occurred.
[Contract](architecture/flag-raid-2026-10-28.md#one-pass-contest-strength-preparation--inactive-optimization-2026-11-03) · Evidence/resume (local record).

## Local milestone: contest cooldown avoids unused preparation, inactive

Moved the existing mixed-disable/cooldown returns ahead of per-creep strength
preparation. Current income still refreshes; disabled-mixed priority, original
cooldown end, retained IDs/markers and outputs remain. The public raid planner
still validates all observations first; expiry and active/fresh admission retain
their original capability/strength checks. Ordinary movement/withdrawal support
outside this helper is unchanged and may still read body parts.

A representative full-roster cooldown drops 112 temporary body-result arrays and
1296 indexed part reads to 0 inside the private helper. 163 exact comparisons cover
income changes, death, mixed/profile combinations, expiry, fresh and active paths;
results and terrain traces match. 140 blocked cases drop 15400 arrays/176960 reads
to 0; the 23 other cases retain resource work. 19 new tests pass, while final test
bytes fail 17 against saved 6140. All 824 explicit generated checks across 20 files
and required build/check pass. These are operation counts, not Arena CPU or wins.

Working build 43827b5e remains default-off and includes unrelated unpublished work.
519 unrelated source/tool/test files, frozen 2180/b65b packets, HEAD/index/owner,
old stop and evidence are preserved. No query, work allowance, cache, timer,
diagnostic, membership or supervisor change. No upload, match or commit.

Next is the already prepared exact 2180/b65b live evaluation, still awaiting the
pending authorization response and actual conditions. That packet excludes 4382
and 6140; do not substitute current root. Use native findings to prioritize any
later isolated optimization port. No native performance improvement is claimed.
[Contract](architecture/flag-raid-2026-10-28.md#contest-cooldown-preparation--inactive-optimization-2026-11-03) · Counts, comparisons and resume (local record).

## Local milestone: detour body-presence scans, inactive

Replaced body-part counting with a functioning-part existence check in the detour
threat builder. Every use was boolean, so a full `filter` result and full scan
were unnecessary. A representative full roster allocated42 temporary body-result
arrays and read508 parts per preparation; it now allocates0 such arrays and reads
315 parts. These are diagnostic operation counts, not Arena CPU measurements.

224 exact before/after comparisons retain status/reason, ordered moves, distances,
all work counters and terrain-call order:96 role/MOVE/dead-part/transformation
cases and128 seeded obstacle/reservation/fatigue scenes. Across them, temporary
body-result arrays fall9184→0 and part reads111104→67260.16 new resource/support
tests fail against the saved old module and pass now. All805 selected generated
checks across19 files and required build/check pass. The historical source helper
undoes this exact optimization before reconstruction; its original complete-source
hash assertions remain unchanged. Its initial checksum failure is retained.

Working61405539 remains default-off and contains unrelated unpublished work.
No route, pressure, membership, clock, work allowance, query or diagnostic changes.
517 unrelated source/tool/test files, retained packets, HEAD/index/owner and old
stop are preserved. No upload, match, commit or supervisor/authorization change.
Native CPU and competitive improvement remain unproved.

Next is the prepared exact2180/b65b live comparison, awaiting the explicit
authorization question already presented. That packet remains frozen and excludes
6140; do not substitute this optimization into it. Use the live findings to decide
whether a later isolated optimization port is useful. No additional approval is
needed to retain this locally verified inactive source change.
[Contract](architecture/flag-raid-2026-10-28.md#detour-body-presence-scans--inactive-optimization-2026-11-03) · Measurement and preservation (local record).

## Local milestone: exact projected-strength collector qualified

Connected retained2180/b65b/full auditor to the existing adapter/readers/maps and
sandboxed review runner in a fresh bounded packet. Both40-file workspaces remain
inactive3463/90de, with two-file Test profiles binding2180/b65b. Rootd58a/520
source/tool/test files, frozen4c9a packet, old stop and client owner are preserved.

Seven generated collector cases pass with fetch alone intercepted: both comparison
arms, both diagnostics, healer confirmation, late capture horizon and a new
high-value strength middle case.65 real reader/map/audit commands complete. Every
job and the completed driver resume with0 new commands. The new case audits
151–160 with150 context: unsafe152/153 declines, weaker observed opposition154
admits with deadline202 and continuation155. Projection recomputed from accepted
public frames changes128 versus52.8+54 (reject) to128 versus35.2+54 (admit).
All48 unchanged controls, two CLI rejection subprocesses, source/helper/guard pins,
1999-duration storage estimates and required root check pass. Earlier224/237
source/audit qualification remains frozen and is reused after pin verification.

No runtime, controller/adapter, supervisor or guard implementation changed. Native
authority/start/original-source fields remain null; no profile applied, source
loaded, native request, client action, game, commit or promotion occurred. Generated
Defeats and fixed1ms CPU are fixtures, not match outcomes or Arena CPU. Supplied
injuries/ownership and partial movement do not establish natural capture or wins.
Read-only resume binds sources, accepted reviews, parent artifacts and this packet;
source drift stops verification rather than authorizing new work.

Next is covering exact2180/b65b normal-Test authority and actual source/opponent/
arena observations, followed by matched diagnostics/comparisons with strict gates
and restoration. The draft10Tests/90minutes/zero retries/no promotion remains
unallocated. Keep all older packets/stops/deadlines distinct; do not substitute
this source into a4c9a proposal.
[Procedure](architecture/arena-evaluation-workflow.md#high-value-strength-successor-collector-preflight--generated-qualification-2026-11-03) · Record (local record).

## Local milestone: isolated high-value capture strength and full audit qualified

Ported only the regular-quartet ownership-transfer screen from workingd58a onto
frozen4c9a. Inactive90de4f00 and Node-onlyb65b28fc each have40 pinned runtime files;
only planner/buildID differ, and Test config equals2180. Root520 source/tool/test
files stay unchanged; mixed behavior and other unpublished root work are excluded.

224 isolated regressions and68 generated loop/parser tests pass. The22 scoped
new tests fail11 against exact4c9a via a Node-only before loader. All186 inherited
full-audit controls plus51 new controls pass. Twelve actual configured-loop streams
retain24 public frames: old4c9a admits all three ownership-reversal cases; the child
declines them and keeps the favourable cases. Three explicitly forged old decisions
pass every inherited frame/lifecycle/horizon gate and fail only new projected
strength. The auditor reuses the existing projection helper and exact fresh quiet
scope; baseline2180, gaps/continuations, guard/defense exceptions and strict equality
remain covered.84 source/profile syntax files, both build IDs and root check pass.

Local review found no new runtime API/state/work mechanism. Current-part/opposition
arithmetic and the existing27-assessment ceiling remain. HEAD/index, released owner,
old stop and frozen source/collector packets are preserved. The read-only resume
checkpoint binds exact source, helpers, accepted controls and artifact hashes.
Both requested caffeinate commands remain running; no duplicate processes started.

This is generated local qualification: supplied injuries/ownership, stationary
actors and fixed1ms CPU do not prove natural capture, survival, Arena CPU or wins.
No profile applied, source uploaded, client action, match, commit, supervisor or
authorization change. Existing2180/4c9a proposals do not silently include b65b.

The collector is now qualified for exact2180/b65b/full auditor in the newer
milestone above. Native evaluation still needs covering exact-build authority
and actual source/opponent/arena data.
[Contract](architecture/flag-raid-2026-10-28.md#high-value-strength-isolated-successor--local-qualification-2026-11-03) · Record (local record).

## Local milestone: quiet high-value capture strength, inactive

Extended the existing three-point ownership-transfer screen to fresh quiet
four/five-point captures, including mixed quartets. Enemy healing recovery and
vulnerability transfer can reverse nominal strength without any actor moving.
Six full-preset generated counterexamples on working328e admit, then release for
unfavourable strength after ownership alone changes. This confirms a generated
policy gap, not the cause of a retained native loss.

Workingd58a6341 requires the existing strict strength predicate both before and
after that single target transfer, using the same observed opposition/current
parts. Guarded contact/staging, owned defense, active continuation, clocks,
support/health/pressure/ranking and default-off flags keep their existing rules.
Diagnostics still report current strength. No terrain query, state, diagnostic
field, dependency or supervisor change is added.

30 new tests pass; the final test bytes fail19 against the saved328e planner/build
via a Node-only loader. Coverage includes enemy/neutral vulnerability, enemy
healing, both quartet types/eight symmetries, still-favourable cases, strict
equality, safe fallback, preserved scopes and the configured tick loop. All789
selected generated checks across18 files and required build/check pass. Local
review bounds projections by the unchanged27 assessments; Arena CPU is unmeasured.
All517 unrelated source/tool/test files, retained parent artifacts, HEAD/index,
client owner and old stop are preserved. Both caffeinate processes remain active.

Frozen2180/4c9a sources/auditor/collector remain distinct and unallocated. Working
d58a includes other unpublished prerequisites and is not a live-qualified successor;
no profile was applied, source uploaded, client operated, game started or commit
made. Native capture timing, survival and victory-rate benefit remain unproved.

The selected regular port and complete public audit are qualified in the newer
milestone above. Collector preflight remains next. Any eventual exact2180/4c9a
allocation must keep this new source excluded unless separately named and qualified.
[Contract](architecture/flag-raid-2026-10-28.md#quiet-high-value-capture-modifiers--inactive-policy-amendment-2026-11-03) · Counterexamples and checks (local record).

## Local milestone: exact quiet-horizon collector qualified

Connected retained2180/4c9a and the full quiet-horizon auditor to the existing
adapter/readers/maps/sandboxed reviews in a fresh bounded packet. Disposable
40-file sources remain inactive3463/f08c; root328e and frozen2180/d531 stay separate.
No live authority, start time, native session, profile application or client action.

Six generated collector cases pass: both comparison arms, both diagnostics,
healer confirmation and a late four-point admission.54 real reader/audit commands
complete; each job and the completed driver resume with0 new commands. The late
case runs1986 consecutive source-loop calls, then audits opening1–150 and tail
1936–1985: fresh1984/closest14 leaves scoring bound1999;1985 is continuation.
Both diagnostic middle windows remain151–160 with150 context.48 control tests,
two actual CLI rejection subprocesses, source/helper/guard pins, storage bounds
and required root check pass. Earlier202/186 source/audit qualification is reused
only after verifying its unchanged artifact pins.

One additional generated fixture failed the existing opening command/arrival gate;
its artifacts remain invalid. A revised fixture supplies the ordinary army's
issued movement. Its audits passed before a final test read the wrong observation
file; correcting that tail lookup recovered all9 completed stages with0 new
fetch/reader/audit executions. No gate or criterion was relaxed. All519 root
source/tool/test files, HEAD/index, released owner, parent packets and old stop
are preserved. The new read-only verifier checks these bindings and accepted
reviews; its resume path grants no live eligibility.

Fixed1ms CPU, supplied ownership/HP, generated metadata Defeats and withheld group
motion are fixtures, not match results, natural capture timing, Arena CPU or win
gains. No gameplay, supervisor/controller/adapter or authorization implementation
changed. Both requested caffeinate processes remain running.

Next is a covering exact2180/4c9a normal-Test allocation, followed by actual source,
opponent-version and arena observations, matched diagnostics/comparisons and strict
CPU/error/evidence gates. The draft10Tests/90minutes/zero retries/no promotion is
unallocated. Preserve old stops/deadlines; do not substitute this pair into d531.
[Procedure and limits](architecture/arena-evaluation-workflow.md#quiet-horizon-successor-collector-preflight--generated-qualification-2026-11-03) · Record (local record).

## Local milestone: isolated fresh-quiet horizon and full audit qualified

Ported only the regular-quartet quiet-capture scoring-window guard from working
328e onto frozen d531. Inactive f08c4501 and Node-only 4c9a6584 each have40 pinned
runtime files; only planner/buildID differ from d531 and Test config equals2180.
Mixed-group and other unpublished root work remain excluded. Root runtime stays
328e with default-off flags; no profile was applied.

202 isolated regressions,56 generated loop/parser tests and186 full-audit controls
pass, including all132 inherited controls. Eight new four/five-point streams
execute15,884 consecutive loop calls and retain32 public observations: old d531
admits1985/closest14; the child rejects it and preserves1984 admission. Two forged
unsafe old decisions pass the prior full gates but fail the new horizon alone.
The additional54 controls cover boundaries, nearest healer, ownership, live/dead/
disabled guards, context gaps, malformed inputs and unchanged baseline scope.
Both builds,84 source/profile syntax files and required root check pass. Root519
source/tool/test files, HEAD/index, released client owner and frozen parent packets
are preserved; the read-only resume verifier checks these bindings.

This is generated policy/audit qualification: fixed1ms CPU, supplied ownership and
stationary actors do not establish native capture timing, Arena CPU or win gains.
Local review found no extra runtime queries/state or work outside the existing
bounded loops. No client action, activation, native request, match, commit,
supervisor or authorization change. Existing keep-awake processes were reused.

The existing collector is now qualified for exact2180/4c9a/full auditor in the
newer milestone above. Frozen2180/d531 preflight and stopped allocations remain
preserved; future live authority must cover the exact new pair.
[Contract](architecture/flag-raid-2026-10-28.md#fresh-quiet-horizon-isolated-successor--local-qualification-2026-11-03) · Record (local record).

## Local milestone: fresh quiet captures respect the match horizon, inactive

Extended the existing three-point scoring-window screen to fresh quiet four/five-
point and mixed captures. A group must leave one ownership observation and
positive scoring time before2000 even at ideal geometric speed. Owned defense,
guarded contact/staging and active episodes retain their original behavior.
Health/strength/support, clocks, work limits, ordinary movement/tactics and
default-off flags are unchanged. Working build is328e21c6; it is not live-qualified.

22 new tests cover576 high-value boundary combinations,16 nearest-melee cases,
nearest healer, preserved exceptions and an actual1999-observation loop. Saved
715f fails18/22, reproduced with final test bytes via a Node-only before loader;
the loop failure occurs at1999. All693 selected generated tests across16 files
and required build/check pass.48 earlier supplied-observation journeys/1176
observations match before/after. This is a scoped policy amendment supported by
generated counterexamples, not an attributed native loss or verified match gain.

No activation, native request, client action, commit, supervisor or authorization
change. Frozen2180/d531 sources/auditor/preflight and old stops remain separate.
Both requested caffeinate processes remain running; no duplicates were started.
The live-allocation question is pending for2180/d531 only; do not substitute328e.

Isolation and the broader exact-source public audit are qualified in the newer
milestone above. Collector preflight remains next; native evaluation still needs
covering authority for its exact build pair and actual conditions.
[Contract](architecture/flag-raid-2026-10-28.md#fresh-quiet-capture-horizon--inactive-policy-amendment-2026-11-02) · Record (local record).

## Local milestone: exact margin collector preflight completed

Connected exact2180/d531 and the qualified full auditor to the existing adapter,
readers, map checks and sandboxed review. Fresh40-file disposable sources remain
inactive3463/cb3d; their two-file Test profiles bind2180/d531. Working715f, sealed
qualification sources, old2180/813c packet and stopped allocation are preserved.

Five real local pipeline cases pass with fetch alone intercepted: baseline and
candidate comparison, both diagnostics and healer-only confirmation. They execute
8/8/11/11/8 tracked real commands; each job resume and the completed-driver resume
execute0 new commands. Both middle windows audit151–160 with150 context only.
The confirmation case binds pending50, owned51/deadline99 and loss52 through the
complete readers/maps/audit.48 controls, two CLI rejection checks, source/helper/
guard binding checks,1999-duration storage estimates and root check pass.

No gameplay, supervisor/controller/adapter, authorization or guard implementation
changed. Generated metadata Defeats are fixture inputs, not losses. Fixed CPU,
supplied HP/ownership and selected windows do not establish natural capture,
Arena CPU, native member/horizon exercise or wins. No native GET, client action,
profile application, live session, commit or promotion occurred. Both requested
caffeinate processes remain active; no duplicates were started.

Next is a separately authorized normal-Test evaluation of the exact build pair,
with actual source/opponent/arena observations, matched versions and strict CPU/
error/evidence gates. No new allocation or clock is granted by this preflight;
preserve old stops/deadlines and do not substitute d531 into the frozen813c trial.
[Pipeline, scope and resume](architecture/arena-evaluation-workflow.md#margin-loop-successor-collector-preflight--generated-qualification-2026-11-02) · Record (local record).

## Local milestone: isolated contest-margin source and full audit qualified

Ported only the verified allocation reduction onto sealed0347/813c sources.
Inactivecb3daa11 and Node-onlyd5311d0b have40 runtime pins each, with only planner/
buildID changed; Test config still equals2180. Working715f and all existing source,
profiles, trial packets and evidence remain separate. No original profile applied.

181 isolated regressions,50 generated loop/parser tests,132 complete audit controls
over1096 selected frames,42 runtime/profile syntax checks,9 Python syntax checks
and required root check pass. Full strength/horizon/confirmation/CPU checks remain;
the new audit changes candidate identity only, with a unique entry hash. Fresh
813c/d531 emissions match100 observations/4815 records per arm after build-ID-only
normalization. Direct comparisons also match48 journeys/1176 observations. Local
armed-case median timings improve17.0–20.4% without detours and3.7–4.5% with them;
no Arena CPU, capture or win benefit is established. Review is local.

Generated ownership/HP and fixed CPU are interface inputs, not game physics.
No client action, native GET/game, activation, promotion, commit or supervisor/
authorization change. Both requested caffeinate commands were already running
and remain active; no duplicate keep-awake processes were started.

Next qualify the actual generated collector/reader/audit path for exactd531 before
live inclusion. Keep the existing2180/813c trial and stopped/replacement allocation
records frozen; this local qualification grants no live authority or renewed time.
No decision is needed for that next local preflight. A live trial still needs its
covering allocation and fresh source/opponent observations.
[Contract](architecture/flag-raid-2026-10-28.md#isolated-contest-margin-successor--local-qualification-2026-11-02) · Record and resume (local record).

## Local milestone: contest threat-margin allocation reduced, inactive

Removed the contest helper's per-query enemy-distance array/spread and redundant
parts lookups without changing threat envelopes or decisions. Working build is
715f397cbc355a2cd9fd64f6375de11c2f4cda5498b124aff009bfbdea91b981;
all experiment flags remain off. Existing unpublished work and the isolated
2180/813c trial are separate and preserved. No commit or live operation occurred.

671 selected generated tests across15 files and required `npm run check` pass.
The19 new checks cover128 boundary combinations plus empty weapons, ordering,
fatigue and prototype-backed coordinates. Exact before/after comparisons match
48 supplied-observation journeys/1176 frames and six static profiles. Those
profiles avoid22–29 arrays per call. Alternating Node benchmarks show17.9–22.2%
lower median time for armed local-step profiles and2.5–4.4% with detours; empty-
armed detours are essentially unchanged (+0.15%). Arena CPU/wins remain unproven.

Native controls were recovered in the preceding task, which observed available
temik911207, Golden Eagle247/196 and zGeneral45 Test cases. The old allocation's
stop remains intact. A replacement trial proposal (local record)
awaits explicit replacement-root authorization and expires at22:43:58UTC; do not
restart its clock or load this working build into its frozen candidate slots.
Next evaluate the already qualified2180/813c pair under a covering allocation.
This optimization needs its own isolated source/audit qualification before live
inclusion. No decision is needed to retain this locally verified inactive edit.
[Contract and verification](architecture/flag-raid-2026-10-28.md#contest-margin-allocation-reduction--inactive-optimization-2026-11-02) · Record (local record).

## Local milestone: any-member matched trial packet tested and ready for review

Prepared exact2180/813c plans, qualified full audit and40-file disposable3463/
0347 workspaces. The existing runner, controller, supervisor, foreground guards
and native limits are unchanged. No profile, source, authority or client switch.

Five accepted real local collector preflights pass with generated fetch only:
baseline/candidate comparison, both diagnostics and healer-only confirmation
(8/8/11/11/8 tracked commands). The last verifies pending50, owned defense51/
deadline99 and loss52 through readers/maps/full audits. All job resumes and
completed-driver resume execute0 new commands.48 controls, two CLI rejections,
source/guard inspection,1999-duration reservations and required root check pass.

The first confirmation fixture correctly failed unchanged opening movement gates:
its healer occupied the only safe target. That failed capture is retained. A fresh
fixture supplies a second free objective before birth and passes the same gates;
the four accepted jobs are reused. Local256MiB bounds all accepted/failed evidence;
native256/192MiB job and2.25GiB session caps are unchanged. No criterion weakened.

Root517 source/tool/test files,1548 prior artifacts, HEAD/index and released owner
are preserved. No native GET, game, client action, activation, commit or supervisor/
authorization change. Supplied HP/ownership fixtures are not physical games or
native capture timing; actual CPU, captures and competitive gain remain unproved.

Next requires covering approval for up to10 normal Tests over one90-minute
allocation, zero retries, stop on first failed start/invalid/unresolved operation,
restore every game and no promotion/publication. Two temik diagnostics precede
eight alternating Golden Eagle/reserved zGeneral games. Historical207/247/45 need
current observation; known-win/seed/side coverage is missing. Fresh admission alone
cannot qualify native member/horizon exercise. No actual allocation/session exists;
old exhausted budgets and invalid results remain frozen.
Scope and start/resume (local record) · Record (local record).

## Local milestone: any-member successor and full public audit qualified

Ported only the one-word confirmation amendment onto isolated351e/c10b sources.
New inactive0347cfe3 and Node-only813cf80e each contain40 pinned runtime files;
only contest/buildID differ from their parents. Test config still equals2180,
and unrelated root mixed-group work is excluded. No profile was activated.

162 isolated tests pass; old exactc10b fails17/19 member-confirmation cases.
48 stream-generation tests pass.132 full audit controls cover1096 selected
generated frames, including832 new old/new boundary frames. The old arrival
predicate rejects a healer-only pending hold and keeps weapon holds; the new
source-bound auditor accepts either member while retaining every other check.
Health/role/strength/support, outsider exclusion, no pending move, timer renewal,
source identity and strict80ms rejection remain covered.42 source/profile syntax
checks and required root check pass. Review is local, without a fresh agent.

The boundary streams deliberately supply HP progress and delay ownership; they
test the real loop/parser/auditor interface, not a physically resolved match or
native capture timing. A movement fault initially used malformed action fields;
the retained failure precedes a correctly typed decision/attempt that reaches
the intended pending-step rejection. No expected guard or assertion was loosened.

Working96527135 and all517 source/tool/test files,1344 prior artifacts, HEAD/index
and released owner are unchanged. Frozen2180/c10b packet stays separate. No native
fetch, client action, game, commit, supervisor or authority change. Native load,
CPU/capture/win benefit remain unproved; no stronger-gameplay retention is claimed.

Next prepare a successor matched2180/813c packet and real generated collector
preflight bound to this full audit. Neither is claimed complete here. Current
client/source/arena/opponents and covering allocation must precede live work;
no old invalid game or exhausted allocation is reopened. No decision is needed
for the next local packet preparation.
Source, controls and resume (local record).

## Local milestone: any group member can earn capture confirmation, inactive

The ranged-only deadline policy excluded a legal healer capture. A generated
contact case shows the actual controller proposing the healer onto the flag
while fatigued weapons hold, then releasing at the deadline despite that observed
arrival. This is a bounded policy amendment to the older ranged-only contract,
not an attributed cause of a retained match loss or an engine capture simulation.

At exactly the original48-tick boundary, any already validated group member
standing on the target can now earn the same one-observation owned hold. The next
observation must confirm ownership and local support before defense begins.
Outside scouts, off-target groups, unhealthy members and unsafe pressure cannot
borrow time. Original IDs/start, one confirmation,48 defense ticks, all other
safety checks and default-off flags are unchanged; no state, query or API added.

19 new generated tests pass;17 fail against saved working3d3d60c8. All646 selected
generated tests and required root check pass under Node24. Coverage includes all
four members, eight orientations, detours on/off, confirmed/unconfirmed ownership,
the actual contact movement proposal, outsider exclusion and health/pressure.
Review is local. At most one extra distance comparison occurs at that boundary.

Working build96527135 includes other unpublished prerequisites and is not an
isolated live candidate. All1318 prior packet/qualification/correction artifacts,
HEAD/index and released owner are preserved. No activation, native fetch, client,
game, commit, supervisor or authorization change. Native CPU/capture/win benefit
remains unproved. The frozen2180/c10b packet does not include this amendment;
its old workspace snapshot is historical after these scoped changes.

Next port only this delta into an isolated successor and qualify the complete
public auditor: its current `contest-confirmation-arrival` check still requires
a weapon on the flag and must remain frozen for c10b. Do not load working root
through the old packet or relax that old audit. No decision is needed for this
next local qualification; live allocation remains separately pending.
[Regression](../tests/unit/member-capture-confirmation.test.js) · Evidence and preservation (local record).

## Local milestone: horizon matched trial packet tested and ready for review

Prepared exact2180/c10b plans and40-file disposable workspaces, preserving parent
profiles and the frozen3a packet. The unchanged generic runner now receives the
qualified horizon auditor through pinned manifest fields. No controller,
supervisor, authority, gameplay or default-off configuration change.

Four real generated collector preflights pass: baseline/candidate comparison and
both diagnostics (8/8/11/11 tracked commands). Both middle windows pass151..160;
150 is context only. Per-job and completed-driver resume execute0 new commands.
48 controls, two actual CLI rejection checks, pin/guard inspection,1999-duration
storage reservations and required root check pass. An initial exercise fixture
pointed at old3a and correctly failed build binding; rebinding only that fixture
to freshc10b output passes without changing assertions. The failure is retained.

Root516 source/tool/test files, all904 prior artifacts, HEAD/index and released
owner are preserved. No native GET, real game, client action, activation or commit.
Generated160-tick preflights do not exercise the late horizon; native CPU, capture,
win improvement and that condition remain unproved. Review is local.

Next requires covering approval for up to10 normal Test starts over one90-minute
allocation, zero retries, stop on first failed start/invalid/unresolved operation,
restore after every game and no retention/publication. Two temik diagnostics then
eight Golden Eagle/reserved zGeneral comparisons use actual versions observed
before launch; historical207/247/45 are not availability claims. Known-win/seed/
side coverage is missing. No real allocation or session exists; the old one-game
allocation remains exhausted and prior invalid results stay frozen.
Reviewable scope and start/resume (local record) · Record (local record).

## Local milestone: isolated horizon successor and public audit qualified

Ported only the three-line horizon guard onto the qualified06fa/3a source.
New inactive351eca8f and Node-onlyc10b9a84 contain40 files each; only contest/
buildID differ from their parents, and test config still equals baseline2180.
Working3d3d60c8 and all516 source/tool/test files are unchanged. No original
profile or client source is switched; unrelated mixed-group work is excluded.

143 isolated regressions pass, including actual-loop load/build assertions.
Exact old3a reproduces17/20 horizon-test failures.32 generated stream tests pass;
the late fixtures call the real loop consecutively from birth7,942 times, storing
birth plus three late observations per stream. Both builds admit at1984; only the
old build admits at1985 when closest distance14 leaves no scoring window.
Ownership changes are supplied observations; movement is withheld, not resolved.

The exact-source public audit adds an independent horizon predicate only to
witnessed fresh three-point entries. Full parent checks and issue lists compose
unchanged.97 controls pass over264 selected generated frames, including an unsafe
old admission relabelled new that passes prior full checks and fails only horizon.
Boundaries, nearest healer, unknown/gap/continuation, source dispatch/pins and
strict80ms rejection are covered.42 source/profile syntax checks and root check
pass. Review is local; no independent-agent review or native CPU/win proof.

All prior packet, qualification and correction artifacts, HEAD/index and released
owner are preserved. No supervisor, native fetch, activation, match or commit.
Next: bind a successor matched trial packet/collector preflight to exact2180/c10b
and this full qualifier. Keep the original3a packet frozen. Late-window admission
conditions must be observable; early-ending games cannot exercise the horizon
correction. Current opponents/arena/source and covering live allocation still
need verification before client operations. No decision is needed for local
packet preparation; old invalid games and exhausted allocation remain closed.
Qualified builds, controls and resume (local record).

## Local milestone: fresh three-point recovery respects the match horizon

Fresh quiet three-point fallback previously admitted a group at tick1990 with
its closest member14 cells away, beyond the2000-tick match limit even at ideal
speed. Admission now requires closest-member distance plus one ownership
observation to leave positive time before2000, using the existing secondary
objective convention. This optimistic lower bound includes the healer; it is
neither a route nor a capture guarantee. Other admission tiers, active episodes,
48-tick clocks, strength/support gates and default-off options are unchanged.

20 new generated tests pass;17 fail against the saved pre-change planner. All627
selected generated tests and required `npm run check` pass under Node24. Review
covers tick/distance boundaries, neutral/enemy ownership, eight orientations,
detours on/off, nearest-healer support and unchanged tier/continuation behavior.
The extra work is four distance checks per existing eligible fallback group;
no path search, API call or state is added. No independent-agent review is claimed.

Working build is3d3d60c8, separate from the sealed2180/3a trial. All710 files of
that packet and its qualification parent remain byte-identical. Earlier workspace
snapshot verifiers are historical after these scoped changes; the new receipt
checks preservation, not live eligibility. No supervisor, activation, client,
match, native fetch, commit or owner change. Native CPU/capture/win benefit is
unproved, and this generated issue does not explain a particular retained loss.

Next: port only this guard onto an isolated successor and qualify exact source/
public audit before preparing its trial. Keep the existing3a packet frozen; it
does not test this guard. A live comparison must bind both exact builds/configs,
current opponent versions, strict CPU/error gates and tail observations showing
the late-admission condition; early-ending games leave this correction unexercised.
No decision is needed for local qualification. Live work needs its covering
allocation; the exhausted old one-game allocation remains closed.
[Tests](../tests/unit/three-point-horizon.test.js) · Evidence and preservation (local record).

## Local milestone: capture-strength matched trial ready for review

Prepared a successor packet binding baseline2180 and candidate3a, with fresh
40-file disposable workspaces. Their inactive identities remain3463/06fa; parent
qualified profiles/evidence are untouched. Two temik diagnostics include the middle
window, then a separate eight-Test Golden Eagle/zGeneral comparison uses two games
per arm/opponent. Last-seen207/247/45 are not current availability claims. No
known-win regression opponent or seed/side control is verified.

The already-required candidate admission gate is now checked automatically by the
read-only foreground checkpoint. Metric/transport byte hashes must match the
accepted native review; build/auditor/match, acceptance, counts, identities and
windows must agree. Overlap deduplicates; context150, conflicting rows, zero fresh
admissions and synthetic transport reject. Native controller/exercise API and
supervisor are unchanged. Prior client leases must be released between phases;
a durable stop.json blocks new work after abort, while native recovery remains.

48 unit controls and two real CLI rejection checks pass. Both comparison arms and
baseline diagnostic pass actual adapter/readers/maps/reviews (8/8/11 commands,
resume0). Candidate diagnostic qualification is reused with exact source/profile/
adapter proof and the new clone binding checked by comparison. Completed preflight
driver resume launches no jobs. Pin/guard inspection,1999-duration storage bounds
and root check pass. Local128MiB reservation stopped before the last preflight;
a tighter60MiB generated job cap completed it without raising the aggregate cap
or deleting evidence. Native limits remain256/192MiB per job and2.25GiB total.

Root515 source/tool/test files, Git HEAD/index, prior evidence/profiles and released
owner remain unchanged. No client, source activation, nativeGET, match or commit.
Actual CPU, capture and win improvement remain unproved. Review is local.

Next requires covering approval for the concrete90-minute/up-to10-normal-Test,
zero-retry, non-retaining allocation, then actual prelaunch observations. Draft
plans lack authority/start/source bindings; no real session or allocation exists.
Original one-game allocation remains exhausted and old invalid results stay frozen.
Reviewable scope and start/resume (local record) · Record (local record).

## Local milestone: isolated capture-modifier successor and auditor qualified

The selected capture-strength delta is ported onto the existing inactivea03 child,
with a verified roundtrip against the working patch. Only planner/buildID differ
from the previous isolated candidate. New inactive build06fa802c and sealed Node-
only test build3a3650ba each contain40 runtime files; test config equals2180.
Unrelated working-root mixed-group changes are excluded. No client profile switch.

All123 isolated gameplay checks pass, including actual loop load/build assertions.
Old exactedf0 reproduces27/36 failures of the new capture tests. The successor
public auditor binds exact2180/3a source and independently recomputes post-capture
modifiers only for witnessed fresh three-point admissions. Original full frame,
lifecycle, source/map/body, travel/pair/tactics and CPU checks remain; no issues
are filtered. Baseline/unknown build guards and gap/context rules stay unchanged.

76 audit checks pass over200 inherited and48 new generated/parser frames. Eight
forged unsafe admissions pass old current-strength checks but fail the added gate;
forged markers are negative controls, not emitted builds. Healthy birth stays
mandatory: initial wounded-birth fixtures were rejected and retained, then corrected
to declare injury at tick2 without claiming a damage resolver. An inherited fault
control also needed its runtime target rebound from oldedf0 to the new workspace;
its original accepted no-op artifact is retained, and all25 final controls pass.

Actual local adapter/readers/maps/four reviews pass with only fetch injected:
11 real subprocesses, resume0, zero nativeGETs. Counts19/6/1 deduplicate to20
fresh generated admissions, not captures/games.42 source/profile syntax checks and
required root check pass. Root's515 source/tool/test files, old profiles/evidence,
Git HEAD/index and released client ownership are unchanged. No installed dispatch,
supervisor, activation, native game or commit. Actual CPU and wins remain unproved.

Next: prepare a successor matched trial packet bound to3a and this full qualifier;
keep the oldEDF packet sealed. Current opponents/source/arena and covering live
allocation must be established before any client operation. No decision is needed
for the next local packet preparation.
Exact profiles, audit, negative controls and resume (local record).

## Local milestone: three-point admission checks capture modifiers

A generated counterexample exposes a concrete admission error: the quiet three-
point fallback uses current flag modifiers, although taking its target can weaken
our ranged units and lift an enemy penalty. Current strength144 vs52.8 damage+36
healing passes the strict1.25 gate; after that capture,108 vs66+36 fails. Neutral
ranged capture and enemy melee-penalty removal reproduce the same mechanism.
This is a nominal ownership-only counterfactual, not an attributed live loss.

Fresh quiet three-point admission now requires favourable strength both now and
with only its target transferred to us. It reuses the same observed group and
opposition and strict factor; ownership observations are never mutated. Original
4/5-point admission/ranking, active continuation, health/support/pressure and clocks
stay unchanged. Public strength diagnostics still show current observed modifiers.
At most27 group/opposition assessments and27 extra short projections; modifiers
are prepared once per fallback flag. No new search, state, marker or feature flag.

36 new checks pass;27 fail against saved pre-change code, including the actual
root loop. All607 selected generated checks across13 files and required root
check pass under Node24. The broader run found an existing source-literal fixture
indentation mismatch, also present before this patch. Correcting only that match
preserves its exact-one-guard assertions and all23 opening comparisons pass.
Review covers both armies' effects, strict equality, alternatives, immutable inputs
and bounded cost. No fresh independent-agent review is claimed.

Working build is56339a53 (full identity in the record), with earlier unpublished
prerequisites still present. Default-off gates, isolated baseline2180/candidateedf0,
previous evidence, Git HEAD/index and released client owner are unchanged. No client,
activation, match, native fetch, commit or supervisor edit. Native CPU and competitive
benefit remain unproved; the extra bounded arithmetic still needs live CPU checks.

Next: port only this delta onto the isolated candidate, qualify its exact profile
and full public auditor, then revise the pending matched trial packet. The oldEDF
packet remains sealed and does not test this correction. Do not substitute working
root into it or reopen old invalid games. No user decision is needed for that next
local qualification; live operations still require their covering allocation.
[Regression suite](../tests/unit/three-point-capture-strength.test.js) · Evidence and resume (local record).

## Local milestone: three-point partial-movement lifecycle covered

Added64 generated tests for the pending three-point recovery candidate:256 repeated
move/stay journeys across eight orientations with detours on/off, plus capability,
pressure, fatigue, ownership oscillation and capture/defense boundaries. Every
proposal is checked against all16 independent move/stay outcomes, occupancy,
terrain and existing work limits. Travel48, confirmation1, defense48, stalls3 and
cooldown5 remain fixed; observed progress never renews the original clocks.
The256 fixed-mask histories are not an exhaustive enumeration of all histories.

A concrete coverage gap is demonstrated:22 old direct-controller cases pass an
isolated faulty range4 support helper, while16 new lifecycle tests reject it.
The old file's actual-loop case uses unmodified root runtime and is excluded from
that comparison. Three further injected faults (travel49, defense49, stalls4) are
also detected. The actual runtime already obeys these limits; no policy fix or
new gameplay benefit is claimed. Faulty copies are retained outside the repository.

All111 selected root tests pass (64 new and47 existing). The same64 pass against
sealed candidateedf0 after all40 source pins are verified; required root check
passes. Review covers lifecycle/ownership, current safety, bounded work and test
transport. No new independent-agent review. Runtime424d, candidateedf0, baseline2180,
all default-off settings, client ownership and previous evidence remain unchanged.
Only the new test and these two checkpoint sections are added; no commit or match.

Next remains the prepared native diagnostic/comparison trial, pending its covering
allocation and actual prelaunch observations. Native CPU, captures and win benefit
remain unproved. Use this task's updated preservation verifier: the prior packet's
strict whole-workspace snapshot predates the added test/checkpoint, while its230
sealed artifacts and exact native source/helper bindings remain untouched.
[Tests](../tests/unit/quiet-three-point-lifecycle.test.js) · Record and current resume (local record).

## Local milestone: three-point native trial packet tested, awaiting allocation

A concrete non-retaining proposal now binds exact baseline2180 and candidateedf0:
two diagnostic Tests against one verified temik911 version, then eight comparison
Tests against Golden Eagle and reserved zGeneral (two per arm/opponent). The
comparison-only design was rejected during preparation: it omits middle151..400,
which contains the motivating opportunity. Diagnostic results are not pooled into
the separate comparison win rate. Targets207/247/45 are last observations only.
Known-win regression coverage for these exact builds is still missing.

The three phases share90 minutes, at most10 starts including failures, zero retries,
and stop after one failed start, any invalid evidence or unresolved operation.
All21 local allocation controls pass. The read-only foreground checker validates
shared scope/deadline, canonical session roots, counters and no promotion; unchanged
native controller/guards/ownership remain mandatory. A further foreground gate
requires accepted native fresh branch admission before comparison. This is not an
invented controller exercise field. No live session or approval file was created.

Baseline/candidate comparison and baseline diagnostic pass actual generated adapter,
reader, map and sandboxed review preflights:8/8/11 real commands, zero subprocesses
on resume, injected fetch only. Candidate diagnostic reuses its unchanged prior
qualification. All1999 legal durations fit conservative reservations: maximum
145,850,368/260,210,688 bytes within192/256MiB job caps. Total ceiling54 GETs and
2.25GiB retained; reservations are not OS quotas. Pin/guard checks and required
root check pass. One assertion expected the wrong rejection reason; its failed log
is retained and the corrected control passes without changing controller behavior.

Root's513 source/tool/test files, HEAD/index, prior evidence and released client
ownership are preserved. Both disposable profiles remain inactive; no client,
GET, match, activation, commit or supervisor edit occurred. No new gameplay/CPU
improvement is established. Review is local; no independent agent review claimed.

Next: obtain covering approval for the concrete90-minute/10-Test allocation, then
observe current client/arena/opponents/original source and initialize only through
the existing workflow. Prior one-game approval is exhausted; old sessions stay
closed. Restore after every game and keep all unknown/invalid evidence.
Reviewable scope and start/resume (local record) · Record (local record).

## Local milestone: exact three-point candidate and public audit qualified

The isolated three-point recovery child now has a sealed Node-only test profile
`edf0dd8767da7f21add321c561901667cf456dc69c476ac4f806af6d573df3c3`.
Compared with baseline2180, only the selected planner/buildID differ; config and
other38 runtime files match. Original inactivea03 and working424d remain unchanged.
This is a test copy, not client selection or deployment.

An isolated successor of the existing first-tick-corrected auditor source-binds
both exact40-file builds. Baseline/unknown builds retain score<4 rejection; the
child alone accepts score3 frames with fresh-admission lifecycle checks for a
consecutive inactive predecessor, post-opening deficit, non-owned quiet target,
already range3-supported quartet, margin8 and the original48 clock. Full raid,
detour/pair/travel/tactics/strength/map/birth/lifecycle checks remain; no issue
filtering. Original-choice priority is source-qualified; gaps/window starts and
active continuations receive no fresh entry credit.

All40 generated qualification checks pass over200 exact-source/parser frames,
with two fresh candidate admissions versus none for baseline. A separate160-frame
fixture passes actual adapter/readers/maps and all four sandboxed reviews; only
fetch is injected. Opening19/tail6/middle1 admissions deduplicate to20, not26.
Counters publish only after accepted full audit; healing has no new counter and
no controller exercise field is registered. All25 runner controls and required
root check pass. A no-op ownership fault was corrected to invert ownership;
failed harness artifacts remain. No fresh independent-agent review is claimed.

Root's513 source/tool/test files, source profiles, prior evidence/closed ledgers,
Git HEAD/index and released client ownership stay unchanged. No native payload
was parsed/re-audited, no nativeGET/client/game/commit/supervisor edit occurred.
Exact generated audit success is not native provenance, actual CPU, resolved
capture or win improvement. The old temik911v207 Defeat1338 remains frozen/invalid.

Next: prepare a concrete newly bounded matched trial using the exact successor
and profile, then obtain covering allocation before client use. Keep old sessions
closed; verify current opponent/source/arena and restore through existing workflow.
No decision is needed for the completed local qualification.

Source/profile bindings, auditor, controls, adapter and read-only verification (local record).

## Local milestone: quiet three-point territory recovery added, inactive

Selected public snapshots from exact2180 against temik911v207 expose one bounded
missed opportunity at220–224: income11–14, a healthy supported ranged quartet,
and a quiet enemy three-point flag. Original admission considers only4/5-point
targets and reports no-supported-advantage. A fresh-selection diagnostic reproduces
that result; the final correction admits those five snapshots. These are repeated
observations of one opportunity, not five games or counterfactual engine results.
The original native Defeat1338 remains frozen with invalid audit qualification.

Fresh post-opening deficit admission now falls back to non-owned, unguarded
three-point flags only after every original ranged/local-mixed choice fails.
Require all three guns already within range3 of their healer. Original health,
MOVE, margin8, strength,48-tick travel/defense clocks, support/terrain/occupancy,
stall and cooldown checks stay. All strength assessments share the original27 cap.
Active continuation and original target ranking are unchanged.

All571 checks across12 affected generated suites pass, including23 new checks;
the original planner fails16/23 focused cases. An isolated40-file child passes
all23 checks, including its actual loop with test-only config transport, and40
syntax checks. Required root check passes. The initial wider fallback failed three
existing regressions; requiring already-supported assembly fixed them without
changing those tests. A route-probe fixture error and work-count fixture setup
were also corrected; their failed artifacts remain. No gameplay claim comes from
supplied movement/ownership or test timings.

Root working build424dd5a9 includes existing unpublished prerequisites. Separate
inactive childa03ec49c ports only the selected delta onto retained inactive3463;
only contest/buildID differ. The materializer caught root's unrelated mixed-group
code before copying and excludes it. Original baselines/evidence/client ownership,
Git HEAD/index and unrelated work stay unchanged. No activation, client, native
GET, game, commit or supervisor edit; review is local, not independent-agent review.

Next: qualify exact child/source/config and the bounded low-value admission in
the public auditor before any newly authorized matched trial. Existing auditor
still rejects contest-low-value below4; it was not weakened. Native CPU, capture,
score/win improvement remain unproved. No user decision needed for local audit work.

Diagnosis, scoped native inputs, regression failures, isolated child and verification (local record).

## Local milestone: first-tick CPU audit corrected and qualified

An isolated successor of the exact e673/2180 safe-recruitment auditor now expects
1,000ms on tick1 and100ms on ordinary ticks, matching the separate native Arena
allowances observed in the preceding trial. Only one source-pinned frame predicate
changes. The ordinary strict80ms stop, full safety/lifecycle checks, source/build
pins and default-off gameplay settings remain. Installed tooling/supervisor unchanged.

All88 generated checks pass over200 exact-source frames, including four original-
reject/successor-accept first-tick witnesses, malformed CPU controls and80ms bounds.
A separate160-frame producer passes actual adapter/readers/map checks and all four
sandboxed opening/tail/healing/middle reviews, with fetch injected. Resume invokes
zero subprocesses or repeated fetch. All25 runner controls (24rejections, one
context-only positive) pass, including old100ms first-tick and borrowed1000ms
ordinary-limit rejection, unchanged early-arrival and source/schema/map guards.
Required root check passes. Native payloads were not parsed or reevaluated;
preservation used hashes only.

The previous native temik911v207 Defeat1338 remains frozen/invalid; its controller,
evidence, ownership record and consumed allocation are unchanged. Rootc012, all512
source/tool/test files and Git HEAD/index are preserved. No gameplay change,
activation, client action, native GET, match, commit or independent-agent review.
Generated qualification is not native qualification or improved match performance.

Next: investigate territory-recovery admission/travel from the selected loss before
choosing a bounded gameplay correction. Future live evaluation must use a fresh
pinned plan referencing this successor, covering authorization, verified opponent/
source and matched baseline/candidate conditions; never reopen the closed session.
No decision is required for the next local investigation.

Successor auditor, failure reproduction, controls, adapter and read-only verification (local record).

## Live milestone: one exact safe-recruitment diagnostic completed and rejected as evidence

The user approved the prepared30-minute, one-Test-start, zero-retry allocation.
Client1.0.14 ran exact2180 against available temik911 v207, match
`replay-ref-045`: native UI and independent metadata both report Defeat1338.
Seven bounded GETs retained13,044,908 decoded bytes; shutdown acknowledged ticket
release and child exit. The three readers and map stages completed for450 unique
selected observations:1–150,151–400,1288–1337. Emitted build and opponent code bind.

Opening audit rejected tick1 `cpu-shape`: source reports native first-tick limit
1,000,000,000ns, while the inherited isolated auditor requires100,000,000ns even
there. Tick1 elapsed58.020735ms. Acceptance was not changed or rerun. Tail/healing/
middle gameplay audits remain unrun/unknown. Parsed ordinary CPU maxima are
49.759852/17.040867/4.082683ms, with no selected80ms breach; these descriptions do
not establish full-match CPU or safety acceptance. At109 income4–21 with14 allies
alive; final50 observations remain4–21 with13 allies versus12 enemies. Territory
recovery is the strategic follow-up, not a confirmed cause or new win claim.

A local copy of the existing negative-only resolver adds exact diagnostic7GET/
middle-stage bindings. All39 existing and11 new generated rejection controls pass;
it records invalid evidence through the guarded collector without another GET or
audit attempt. Session current is null, sourceRestored true, client owner released.
Post-disposition collection rejects before executor invocation and leaves state
unchanged. Original native combat/src selection/build2b62 restored; candidate3463
inactive; rootc012 and all512 source/tool/test files preserved. Arena generated26
extra typings/jsconfig files in the isolated candidate; these remain preserved.
Required root check passes. No gameplay patch, promotion, ranked action, commit or
supervisor change. No fresh independent-agent review is claimed.

Next: correct and requalify the first-tick CPU audit in a separate local task,
keeping this frozen invalid result; analyze bounded territory recovery from this
selected evidence before proposing matched baseline/candidate games. This one-start
allocation is exhausted; no further match is authorized by it.

Plan, controls, transport/audit failure, observations, restoration and verification (local record).

## Local milestone: native diagnostic packet passes the real adapter preflight

Prepared an exact2180 one-start diagnostic packet using the existing six native
diagnostic helpers and qualified safe-recruitment runner. A standalone runner
manifest fails actual `prepareEvaluationJob` because it lacks retrieval-tool
pins; the new native template preserves those pins and all audit/validator fields.
The local request-helper copy also reserves all reader windows before extraction,
with descriptor, artifact and output limits. Installed tooling remains unchanged.

One generated adapter job passes real request construction, readers, map checks
and sandboxed opening/tail/healing/middle reviews:11 real top-level commands, with only
fetch intercepted. Resume invokes no commands or second fetch. Its generated
Defeat is capture-validation test data, not a new match outcome. Three storage
controls pass; one proves that fitting the opening alone cannot admit an
over-budget combined request. All1999 legal durations fit the proposed256MiB
reservation using seven storage shapes; the maximum is260,210,688 bytes including
native raw allowance and4MiB controls. This is planning, not a disk quota or proof
that a large real extraction will fit its artifact cap. Required root check passes.

Actual CLI checks find the latest released diagnostic expired/budget-exhausted
after one valid loss to temik911 v207 on retaineda1, with no current operation and
restoration reported. Earlier candidate3 is expired/rejected too. Client ownership
is released and guard-code hashes match; registry and current UI/native source
observations remain prelaunch prerequisites. No client action or lease occurred.

The reviewable proposal requests30 minutes, one normal diagnostic Test start,
zero retries, exact2180 and restoration afterward. Its draft plan deliberately
omits fresh authority/time, verified opponent and native restore-source bindings,
so it cannot initialize. New authorization is needed for that fresh allocation;
old sessions must not be reset. All512 root source/tool/test files, rootc012,
retained/parent/mixed/child profiles and Git HEAD and staged state remain unchanged. No game,
upload, activation, native fetch, session initialization, commit or supervisor edit
occurred. Native load/map/HTTP qualification, real CPU and win benefit remain open.

Packet, actual adapter test, storage controls, trial proposal and verification (local record).

## Local milestone: safe recruitment connected to all isolated runner reviews

The existing isolated bridge now explicitly selects `SafeRecruitmentAudit` for
exact2180, preserving its legacy full checks and all source/reader/map bindings.
Opening, tail, healing and diagnostic-middle reviews pass on actual generated
reader outputs. Source/config, early-army, schema/correlation, strength, CPU and
middle diagnostic-only gates remain. No installed tool or supervisor is changed.

The160-tick prefix supplies only issued nonfrozen moves through10; the recruited
quartet and pressured original gun remain stationary. The original early gate
observes12 army command actors and seven arrivals by10. Opening reports19 fresh
safe admissions, tail six, middle one at154; overlap deduplicates to20 unique
admissions across160 unique frames. Context150 is excluded from middle counts.
Healing retains its original kernel and publishes no new recruitment counter.
These counters describe selected branch exercise, not successful group travel.

All20 final rejection controls and one context-only positive control pass.
Nearer-safe omission reaches the new admission error, legacy base-class lookup
fails, and withheld early arrivals still trigger the original rejection. Invalid
middle proof may exit0 with acceptance false; it never publishes new credit.
Two fault-harness errors (parent config target; virtual script not executed) were
corrected; failed versions and outputs remain. Positive evidence was not mutated.

Three reader extractions resume with zero source rereads. Peak storage was
reserved before each; retained evidence stays below64MiB. Node38/Python8 middle
checks and required root check pass. Maps, terminal161, receipts and fixed1ms CPU
are generated; actual through400/full-game behavior, native source/map/load
provenance, Arena CPU and win benefit remain unproved. Next prepare native
qualification under covering authority and a fresh bounded allocation; old game
ledgers stay closed. Rootc012, all512 source/tool/test files, retained/parent/mixed/
child profiles and Git HEAD/index are preserved. No client, upload, game, session,
activation, commit or supervisor edit occurred. Review was local; no decision is
needed for this completed local qualification.

Runner, complete controls, reader reservations and read-only verification (local record).

## Local milestone: exact safe-recruitment public-frame auditor qualified

The original auditor rejects build2180 as unknown. An isolated extension now
binds exact e673/2180 source and composes its unchanged raid, detour, pair, travel,
tactics and lifecycle checks. Both source-proven builds retain the sequential48
admission bound. No installed dispatcher, supervisor, gameplay or config changes.

New public admission checks validate the selected safe pool and reject omission
of a strictly nearer safe recruit. Fresh exercise requires a consecutive inactive
predecessor, quiet deficit, complete friendly pool and a distance cutoff proving
the original nearest-three selection required an unsafe actor. Ambiguous cutoff
ties, incomplete pools, gaps, active continuations and first-window rows get no
new exercise credit. Raw context counts are not registered controller metrics.

Four exact-source generated streams pass full audit and complete production
parsing for200 unique frames (ticks1–50, both arms, two orientations). Candidate
streams each prove one fresh admission at2; parent streams prove none. Candidate
reaches supplied defense49. All38 qualification checks,30 legacy self-tests and
required root check pass. One50-tick candidate stream also passes the existing
reader and complete re-audit with identical records; resume rereads no source.
Reader peak storage was reserved before extraction; retained evidence is below16MiB.

Maps/ownership/action outcomes are generated, CPU is fixed1ms, and ordinary
non-group movement is withheld. Native provenance, managed-runner acceptance,
full-match behavior, measured Arena CPU and win benefit remain unproved. Exact
runner connection must retain its early-army and all other existing gates.
All512 root source/tool/test files, rootc012, retained/parent/mixed/child profiles,
Git HEAD/index and closed game allocations are preserved. No client, upload,
game, activation, commit, session or supervisor edit occurred. Review was local.
Next qualify the existing runner connection and native build/map/load receipts
before any fresh bounded evaluation. No decision is needed for this local work.

Exact auditor, source bindings, controls, reader and read-only verification (local record).

## Local milestone: isolated safe recruitment completes its declared journey

Ported only the quiet safe-recruitment delta onto the isolated assembly-clock
parent0e/e673. Its sequential48-tick guard is an explicit dependency. New inactive
source34637617 and sealed Node-test profile2180a1e0 each differ from their parent
in only the contest planner and generated build ID; the other38 runtime files,
configuration and dense terrain cache match. Rootc012edf1, retained1b/a1 and the
separate mixed candidate remain unchanged. No Arena code selection occurred.

Extracted the existing generated recruitment world into a shared fixture and
added30 journey regressions. With only issued group steps supplied, the exact
parent admits no group; the child assembles21 and reaches supplied observed
defense49 in all eight orientations, before travel deadline50. Partial four-actor
travel outcomes retain support and arrive by50; withheld/blocked steps stall,
alternating progress expires50, and absent capture confirmation releases51.
These are declared observations, not an Arena capture or scoring engine.

All49 focused root checks and20 isolated checks pass, including actual sealed
config/loop comparisons in two orientations. Both profiles pass80 syntax checks;
required root check passes. Two harness errors (URL encoding and supplying ordinary
steps before group admission) were corrected with failed source versions/logs
preserved. No gameplay policy was changed again. Review was local, with no fresh
independent-agent or competitive review. Arena CPU and match benefit remain unknown.

Next qualify the exact2180 build's full public auditor, then native source/map/load
association before a separately bounded matched evaluation. Existing e673 audit
qualification does not transfer automatically. Prior game allocations remain
closed; no session, client action, upload, match, commit or supervisor edit occurred.
No decision is needed for this completed local preparation.

Exact profiles, paired journeys, checks and read-only verification (local record).

## Local milestone: quiet deficit recruitment uses an eligible safe reserve

Fixed a generated fresh quiet-recovery selection failure: a nearer margin7 gun
previously hid a healthy margin27 reserve inside the unchanged24-cell radius.
After opening, while income is behind, the existing safe-recruit fallback now
covers noncontact objectives too. Guarded-target scope, opening/nondeficit policy,
active IDs, pressure/strength/support checks, sequential48-tick budget and original
stall/cooldown clocks remain. The actual tick-loop fixture selects the reserve
while the pressured actor keeps independent escape; all displacement is withheld.

The initial 16 regressions fail 14 cases on the original source and pass after
correction. All 414 checks in eight affected generated suites pass, including the
final 19 focused checks, as does required build/syntax validation. Review covers
bounded roster/enemy scans, no new
native queries, single assessment and ownership integration. Tests do not prove
successful travel/capture, measured Arena CPU or stronger match results.

Working build516869b2 becomes c012edf1, including unrelated unpublished root work.
Flag raid remains disabled. Retained1b/a1 and isolated assembly0e/e673 are preserved;
their existing auditors do not qualify this new delta. No commit, client, upload,
match, supervisor edit or budget renewal occurred. Next isolate this recruitment
delta on a declared baseline, then qualify that exact enabled build before a
separately bounded matched evaluation. The prior assembly native source/map/load
qualification remains pending. No user decision is needed for this local fix.

Task record, commands, failure witness and preservation checks (local record).

## Local milestone: assembly diagnostic middle runner qualified through160

Extended only the isolated bridge to diagnostic middle review, reusing the pinned
`audit_middle_window` kernel and exact a1/e673 full auditors. Comparison mode
cannot enter this path. Request windows, actual selected ticks, manifest/phase,
raw sources, reader integrity, schemas/correlation and map bindings are checked
before admission credit. Complete negative middle proof retains invalid metrics
without credit; malformed/unbound stages fail, matching existing middle semantics.

Both matched spread14 arms pass opening1–150 and middle151–160 review:320 unique
frames through the reader/runner, with separately supplied context150. Each middle has ten
samples and one fresh48-tick admission at154; context adds neither sample nor
admission credit. All160 paired public frames match after removing build IDs.
Opening still has11 army commands at1 and eight arrivals by10. Four actual-source
producers generate640 frames overall; spread15 streams are direct-parser/admission
controls only: baseline49 admits154, candidate49 does not. They do not establish
additional reader/runner comparisons or games.

All18 rejection controls and two context-only positive controls pass. Missing/
duplicate context, scope/window/phase/hash/source/map faults, missing attempts,
unreviewed console, ordinary CPU80ms and a fabricated candidate49 middle start
reject without credit. A context99ms sample stays outside middle CPU, and a
context admission stays outside middle counts; these controls do not waive the
separate opening audit. Existing Node38 and Python8 middle tests plus required
root check pass. Four reader extractions resume with zero source rereads.

Raw/partial/final/control storage was reserved before every extraction; retained
evidence remains below64MiB, including the preserved generator construction
failure. Maps, receipts and terminal161 are generated; CPU is fixed1ms. Quartet
movement is withheld, other issued moves supplied only through10, and no enemy
AI/damage/score resolver runs. Native provenance, actual execution through400,
long tail/full-match behavior, Arena CPU and win benefit remain unproved.

All509 root source/tool/test files, installed tooling/supervisor, retained/mixed/
assembly profiles, Git HEAD/index and closed game ledgers are unchanged. Candidate
0e201ac5 remains inactive. No client, upload, match, commit, activation or budget
renewal occurred. Next prepare native source/map/load qualification and a fresh
bounded evaluation packet under covering authority; installed integration stays
separately scoped. No decision is needed for this completed local qualification.

Clipped middle runner, paired sources, controls and read-only resume (local record).

## Local milestone: assembly auditor connected to the existing slot runner

The isolated exact-build auditor now runs through the byte-pinned existing
opening/tail/healing runner. All nine positive invocations pass for baseline49,
candidate49 and candidate48 prefixes. Each has11 first-tick army commands and
eight arrivals by10, retaining both original thresholds. Only issued nonquartet
moves through10 are supplied; the quartet remains stationary. Baseline49 and
candidate48 report admissions at2/10; candidate49 has none. Overlapping opening/
tail rows count two unique admissions, not four. These counts are audit context,
not a newly registered controller gate or proof of gameplay benefit.

Review found two input-binding gaps. The bridge now checks request/report/
observation hashes and recomputes selected schema/diagnostic coverage with the
existing production parser. Process-only before-version witnesses accept unbound
observation bytes and a resealed missing attempt; the corrected bridge rejects
both before admission publication. All15 rejection controls plus invalid-selector
rejection pass. Fourteen controls inject read-only memory faults, with failed
metrics routed outside positive evidence; the original actual-source withheld
fixture separately fails the real runner with zero early arrivals. No failed
review publishes admission credit. Original source/helper/phase/map/CPU/strength
and48-tick admission guards remain. Required root check passes.

Eight existing-reader extractions and zero-source-read resumes pass, using36 new
generated frames and12 prior negative frames. Reader intermediate reservations
were preflighted; retained task evidence stays below24MiB, including failures.
Receipts, terminal duration13 and maps are generated fixtures. CPU is fixed1ms;
no native provenance, full match, measured Arena CPU or victory claim follows.

All509 root source/tool/test files, installed runner/controller/supervisor,
retained/mixed/assembly profiles, Git HEAD/index and closed game ledgers remain
unchanged. Candidate0e201ac5 remains inactive; no client, upload, match, commit,
activation or budget reset occurred. Next qualify long-game/middle review and
native source/map/load provenance before any fresh bounded comparison; installed
adapter integration remains separate. No decision is required for local work.

Bridge, parser checks, runner results, preserved witnesses and resume (local record).

## Local milestone: exact assembly-clock public auditor qualified on generated prefixes

Qualified an isolated auditor for sealed e673 against baselinea1, leaving installed
auditors, supervisor tooling and gameplay source unchanged. It verifies the exact
40-file source/config/build identity and composes the existing raid, detour, pair,
v2 travel, tactics and lifecycle checks. Only source-proven e673 gains the inherited
a1 v2 applicability. Mixed markers reject. Witnessed fresh noncontact admissions
must fit the shared48-tick assembly/travel budget; existing active episodes and
unobserved window/gap starts are not reclassified. Historical baseline49 admissions
remain valid baseline behavior, not retroactively rejected evidence.

All39 new qualification checks,30 legacy acceptance/adversarial self-tests, four
actual-source producers and required root check pass. Across48 unique generated
frames, baseline49 admissions occur at ticks2 and10, candidate49 has no group,
and candidate48 retains those admission ticks. The old lifecycle accepts a fabricated candidate49 start;
the new guard rejects it. Negative controls preserve source/helper pins, nominal
roles, checked-map rows, strength, pair/detour bounds, deadlines and ordinary CPU
below80ms. Contact exclusion is checked as an admission predicate, not a new combat
rollout. The existing reader extracts/re-audits candidate48 ticks1–12 and resumes
with zero source rereads. All artifacts fit the8MiB task budget.

These are full-roster generated scenes with declined scout paths, withheld moves,
fixture map checks and fixed1ms CPU samples. Three streams use the production
parser directly; one also traverses the reader. No native provenance, early-army
acceptance, full-match result or measured Arena CPU is established. Canonical
candidate0e201ac5 remains inactive; e673 is its sealed test artifact only. Root
runtime/tool/test files, retained/mixed/candidate profiles, Git HEAD/index, prior
evidence and closed game ledgers are preserved. No client, upload, game, commit,
source activation, supervisor change or fresh retention decision occurred.

Next connect this exact-build auditor to the existing managed review runner in
an isolated qualification, preserving its schema/correlation, early-army and
source/map gates. Installed integration and native load/provenance remain needed
before the already documented prospective live comparison. No decision is needed
for local qualification; no game allocation is created here.

Auditor, generated sources, reader handoff, checks and resume (local record).

## Local milestone: assembly-clock correction isolated on retained baseline

Ported the reviewed fresh quiet-admission guard onto retained1b/a1 alone.
Canonical candidate `0e201ac5dc9124d573933a187d9c84e7e8ab67357001436c240dcc9d84d3df05`
is inactive. Its sealed generated-test profile is
`e6738d700ea969cc9e3db479736afb3b92453200d68d0d60925e6bd02b927334`.
Only contest admission and generated build ID differ;38 of40 runtime files,
including config, dense terrain cache and executor, match each baseline profile.
Root unpublished code, mixed5842/77e8 and supervisor tooling are excluded/preserved.
Comparison-adapter work remains parked under this task's supervisor constraint.

The retained baseline fails10 of22 selected pure regressions; the port passes22.
Four additional exact-file configured loop cases use a1/e673 with real artifact
config files, invented full rosters, declined scout paths and withheld movement.
Baseline reserves the49-tick group at2; candidate leaves it unreserved. The48
boundary stays admitted with deadline50. In286 matched generated schedules,
196 impossible admissions reject without actor holds;90 feasible planner results
remain structurally identical. An additional non-preset
stress roster still exercises27 assessments. All28 task tests,80 artifact syntax
checks and required root check pass; all509 root runtime/tool/test files remain
unchanged. Local review confirms fresh noncontact scope, fixed clocks and bounded
three-gun arithmetic. No new independent-agent review was performed.

This is candidate preparation, not live retention. Synthetic CPU is not measured
Arena CPU. Terrain routes, successful assembly/capture, strategic benefit and
wins remain unproved; the known temik207 deadlock is not claimed fixed. No
activation, client action, upload, game, commit, budget reset or evidence deletion.

Next qualify exacte673 public auditing and a predeclared baseline/candidate
comparison before fresh bounded live authority is used. Keep the mixed candidate
separate. The record supplies a prospective12-game procedure with verified
opponent versions, regression/reserved coverage and strict win/CPU/error gates;
it initializes no session or allocation. No decision is required for local audit
qualification.

Exact port, source pins, comparison checks and read-only resume (local record).

## Local milestone: storage preflight and dedicated mixed middle extraction

Fixed the reader resource gap behind the two previous storage overruns.
`estimateReviewStorage` now reserves bounded raw inputs, every partial, final
output and control files, including atomic report replacement. Optional raw and
artifact ceilings are enforced; an insufficient output reservation stops before
source reads. Defaults, evidence semantics and existing authority guards remain.
The saved before-version fails the new budget regression by extracting anyway.
All70 reader tests,88 adapter/middle regressions and the required repository
check pass.

Completed a dedicated reader151–160 extraction of the existing generated77e8
source, rather than deriving another tail slice. Preflight reserved5.87MB retained/
7.96MB peak; actual reader output is2.43MB, within the new task's8MiB budget.
Resume performs zero source reads and preserves observations. The full public
middle auditor passes12 checks and accepts ten samples using separately pinned
birth/context150 and checked-map rows. Counter output remains seven unique active
ticks154–160 across middle/tail. Fixed1ms CPU samples are synthetic.

Only the general replay reader, its generated tests and these docs changed.
Runtime/config/builds, supervisor/controller/adapter, sealed profiles, old
captures, Git HEAD/index and game ledgers remain unchanged. Candidate5842bfec is
inactive. No client operation, upload, game, source activation or commit occurred.
Native provenance, Arena CPU, competitive benefit and actual comparison-adapter
consumption remain unqualified. No historical opponent result is reclassified.

Next qualify comparison-adapter collection and consumption in a separately scoped
task using the existing storage reservation and qualified counter. Then verify
native build/map provenance and actual opponent versions before a fresh bounded
live evaluation. No decision is required for local follow-up.

Exact changes, checks, generated extraction and read-only resume (local record).

## Local milestone: late mixed exercise audited; collection qualification partial

Extended the isolated mixed counter to require duration-clipped opening,
middle151–400/context150 and tail coverage. Seven actual-source generated active
ticks154–160 count once across middle/tail. The previous two-window helper could
silently ignore a missing middle report; the new comparison interface rejects it.
An isolated copy of the controller's pure functions consumes build/match/auditor-
bound counts while requiring strict total-win improvement, no per-opponent
regression, valid evidence and CPU below80ms. It has no filesystem or dispatch
entry point. Installed controller, supervisor and gameplay source are unchanged.

All58 counter/controller tests,19 full middle-audit checks and91 existing evaluation
tests pass; required root check passes. The exact77e8 loop generated160 ticks with
movement withheld and a supplied third-ranged casualty149. Admission154 is an
observation under these assumptions, not a demonstrated combat/capture benefit.
CPU samples are fixed1ms per tick, not measured. Opening/tail observations came
through the existing reader; middle151–160 is a derived tail slice checked by the
full existing auditor with checked-map rows, birth roles and150 lifecycle context.
It is **not** a dedicated middle-reader/collector qualification. Counter/controller
win fixtures are synthetic controls, not games or retention decisions.

Reader intermediate files caused the retained bundle to exceed its24MiB target
(about27MiB). Capture generation stopped before dedicated middle extraction;
failed fixtures and all evidence remain. The first movement filter and reader
output/source layout errors are retained. No further capture, client operation,
upload, match, commit, budget renewal or source activation occurred. Root runtime,
tools and tests, Git HEAD/index and sealed source profiles remain unchanged.

Next preflight raw, partial and final reader storage before any writes, then
qualify dedicated comparison middle collection and installed-adapter consumption
in a separately scoped task. Keep native provenance, verified loading, actual
opponent versions and a fresh bounded live run as remaining qualification gates.
Candidate5842bfec stays inactive; no competitive improvement is established. No
user decision is needed for the next local qualification step.

Audits, tests, preserved failures and resume verification (local record).

## Local milestone: mixed-group review bridge executed through reader and runner

Connected the qualified77e8 auditor to an isolated copy of the pinned slot
runner. The bridge passes the runner's separately supplied checked-map rows into
the full auditor; it no longer substitutes rows reconstructed from decisions at
that boundary. Missing, altered or nonplain rows reject. Installed runner,
supervisor, runtime and existing evaluation sessions remain unchanged.

The existing replay reader extracted generated native-shaped console inputs for
both source builds. All six opening/tail/healing runner invocations pass. Both
arms retain12 first-tick army commands and12 arrivals by10. The candidate reports
29 audited active mixed ticks in each overlapping window; the baseline reports0.
The new pure normalizer returns29 unique ticks, not58, and rejects baseline or
other-mechanism credit, missing fields, failed windows and overlap conflicts.
All20 bridge checks,25 counter checks, three generated producer cases and the
required root check pass. Eight runner rejection cases preserve map, CPU80ms,
attempt/coverage, early-army, manifest, helper-pin and review-phase gates; failed
runs publish no mixed credit.

These are generated prefixes1–30, not matches: receipts, terminal duration and CPU
clock are synthetic. Checked-map artifacts are fixtures, not native-provenance
qualification. The earlier helper-only bundle lacked required Arena map metadata
and was correctly rejected by the reader; its failed fixture is retained. Healing
also initially rejected the generated receipt's missing log suffix; the fixture
was completed without changing the checker. Evidence exceeded the local32MiB
storage target; capture generation stopped and all failure artifacts are kept.

Root runtime/tool/test bytes, pinned source profiles, installed helpers and
Git HEAD/index are preserved. Candidate5842bfec remains inactive;77e8 is only its
sealed enabled artifact. No client action, upload, match, commit, supervisor edit
or old-budget reset occurred. No real CPU or competitive benefit is established.

Next qualify comparison middle-window collection and new counter consumption
before making a runnable plan. The prospective protocol specifies opening,
middle151–400/context150 and tail coverage, strict win/CPU/error gates and a
development/regression/reserved matrix whose actual versions must be verified.
It allocates no new authority or budget. No decision is needed for local work;
new live play requires a fresh bounded run with all remaining blockers resolved.

Bridge, tests, failure artifacts and prospective protocol (local record).

## Local milestone: exact mixed-build gameplay auditor qualified on generated records

Qualified an isolated audit extension for enabled77e8 without changing installed
auditors, supervisor tooling or runtime. It composes the existing raid, detour,
pair, versioned travel, tactics and lifecycle checks. Only the exact candidate's
marked role predicate changes from H/R/R/R to H/R/R/M; nominal birth roles,
quiet support closure and marker continuity are added. The unchanged incoming,
enemy-healing and outgoing-strength checks remain mandatory.

All47 qualification checks pass across158 generated public frames:80 baseline,
71 candidate and seven pressure frames. The actual candidate emits one supported
withdrawal after two legal one-cell enemy steps; its four slots,16 subsets and192
support checks pass the full auditor. That branch is outside the earlier partial
JavaScript oracle's no-member lifecycle scope. All30 legacy acceptance/adversarial
cases and required root check pass. Resume verifies immutable outputs unchanged.

Corruption testing found a real validation gap: a missing travel certificate was
accepted despite reported army-field work. The qualified extension now requires
version2 travel evidence when field work or ordinary army targets prove that
branch ran. A before-version witness reproduces acceptance; the new guard rejects
it. Wrong roles/builds, strength reports, clocks, map bindings and source bytes
also reject. No existing safety issue is filtered away.

All source/config/profile identities remain unchanged: root516869b2, candidate
inactive5842bfec/enabled77e8adb6, retained1b326/a1a75. Root runtime/tool/test bytes,
installed helpers, Git HEAD/index and closed match ledgers are preserved. No live
activation, upload, client operation, match, commit or cleanup occurred.

Next prepare prospective comparison coverage and connect the qualified helper
to the existing collection/review path. This local qualification does not replace
reader/schema/correlation or native transport/map provenance checks. Predeclare
middle-window exercise, exact opponents and CPU/win gates before any fresh bounded
live run. Real CPU, captures and competitive improvement remain unproved. No
decision is needed for local preparation; old match budgets remain exhausted.

Qualified helper, regression witnesses, checks and resume (local record).

## Local milestone: mixed-group delta isolated on retained baseline

Prepared the reviewed mixed-group change on verified retaineda1/1b source,
without copying the unpublished root planner. Only config, loop, raid, contest
and generated build ID differ;35 of40 runtime files remain byte-identical.
The retained dense terrain cache stays in place. Root melee passage, its Map
cache reversion and the separate assembly-admission correction are excluded.
The latter remains a separate potential correction, not silently bundled here.

Inactive candidate:
`5842bfec9651a2a10d65511286373931c34b058ed23f1f6956363fe64078ab1a`.
Sealed enabled artifact:
`77e8adb6a80b822439a32ec8b1695b467607425424a8921683a7835084efcc37`.
Canonical baseline/candidate workspaces remain inactive. Enabled copies are
generated-test artifacts, never selected in Arena. Existing workflow-compatible
variant/profile manifests are prepared; no evaluation session was initialized.

All113 existing mixed-group controller/runtime/public checks pass with isolated
candidate bytes. Two additional generated runs load real enabled configuration
files and emit the corresponding a1/77e8 build headers. Candidate admission2,
defense22 and release70 pass. The ordinary baseline captures the same vacant
generated goal at20 versus candidate22: support grouping is not established as
a general capture-speed improvement. Only issued quartet moves are supplied;
other actors are frozen and ownership follows observed occupancy.

The scoped retained temik207 tick200 controller input separately reproduces
candidate approach221, occupied-goal noncapture and stalled release227; baseline
has no group admission. It is not a full ordinary baseline rollout or new game.
All160 artifact syntax checks, source/profile pin checks, required root check and
idempotent resume verification pass. Root runtime/tool/test bytes, retained source,
Git HEAD/index and closed ledgers are preserved. No client operation, upload,
new match, commit or supervisor change occurred.

Next qualify the full live auditor for exact77e8 source/configuration, including
nominal roles, mixed lifecycle, incoming strength and source/map provenance.
Predeclare middle-window exercise and comparison gates before a separately
bounded live run. Candidate remains inactive and competitively unqualified;
Arena CPU, actual captures and win benefit are unproved. No user decision is
needed for the next local auditor-qualification task.

Candidate sources, manifests, tests, tradeoffs and resume procedure (local record).

## Local milestone: mixed-group public evidence checked on generated journeys

Closed the next local validation gap without changing gameplay or supervisor
tooling. The new public oracle reads emitted `game-state` and action records,
not private raid state. It checks exact build/tick and complete diagnostic
coverage, four role-ordered slots and stable IDs, full birth/current capability,
health/ownership, current support closure, zero melee ranged-strength credit,
legal prepared steps and all16 independent move/stay outcomes. A withdrawal or
cooldown marker is lifecycle context with zero active exercise credit.

All67 new checks pass. All133 checks across the public/controller/runtime,
game-state, replay-evidence and tick-flow selection pass, as does required
`npm run check`. Eight generated map symmetries, including renamed IDs and
reversed snapshot ordering, admit2/defend22/release70 with fixed deadlines.
Only issued quartet steps are supplied in that lifecycle control; nonmembers
stay frozen. Occupied-goal observations remain enemy-owned and reach release;
no damage or capture resolution is simulated. A process-only mutation removing
the public marker fails10 top-level checks; the disabled control still passes.
The eligible legacy group also stays unmarked with zero mixed exercise. An
adversarial case passes joint endpoint support but fails independent outcomes.
Failed/null API returns still leave resolved movement unknown.

All runtime/tool bytes and modes, configuration and build
`516869b2692a8b152cd72c38560b246ce646100f1d1110af3465a83f4cc7caf7`
are unchanged. Existing unpublished work, retained evidence and closed ledgers
are preserved. No feature activation, upload, client operation, game or commit.

Next: use the generated proof when preparing an isolated reviewed delta on the
retained baseline, then qualify the exact enabled source/configuration and full
live auditor. This oracle is a test fixture, not a supervisor gate or competitive
exercise metric. Public map/source provenance and private lifecycle/source
attestation remain prerequisites; Arena CPU, captures and win benefit remain
unproved. No decision is required for the next local preparation task.

Task scope, source preservation, commands and review (local record).

## Local milestone: supported mixed quartet integrated, inactive

Implemented `raidLocalGroupExperiment = false` for quiet deficit recovery after
original three-ranged groups fail. It selects an already-supported healer, two
ranged units and one melee ally, including every functioning weapon currently in
the healer's range3. This avoids importing the distant third ranged unit and
leaving the melee follower behind. Existing groups keep first refusal; the melee
gets no ranged stand-off strength credit. New marked episodes remain travel-only
with the original four IDs,48/3-stall/5-cooldown bounds and work ceilings.

On the retained temik911 v207 tick200 input, the enabled pure controller finds
ranged opportunity217 and whole-group approach221. The faithful enemy-occupied
goal stays uncaptured in the frozen model and releases227; the explicitly cleared
goal control reaches supplied defense221. These are offline continuations, not
new matches or resolved combat. The actual generated tick loop separately reaches
defense22 from admission2 and issues legal attacks from all three fighters at an
occupied objective, without simulating damage or inventing capture.

All716 generated gameplay checks,244 workflow checks and required build/syntax
checks pass. The46 new checks include marked state/gate/role validation, all16
independent first-step outcomes, assessment ceilings, withdrawal, real-loop
ownership and closure-loss holds.32 of36 controller checks fail against the saved
original helper. Independent review caught and verified a fix for simultaneous
outside-follower arrival/stall release; safe mixed-owned holds now precede that
release. Ordinary movement after release and legacy group support remain separate
policy boundaries.

Working inactive buildf76f984e becomes
`516869b2692a8b152cd72c38560b246ce646100f1d1110af3465a83f4cc7caf7`.
Only the new option is added to configuration, false; existing values are preserved.
Retaineda1/1b, client, supervisor, Git HEAD/index and closed game ledgers are
untouched. No upload, activation, new game or commit occurred. This root tree
contains unrelated unpublished work and is not an isolated live candidate.

Next: qualify the marked role/state/public audit against an isolated enabled
variant before any live comparison. Port only the reviewed delta onto retaineda1,
seal a new active build/configuration, and predeclare matched opponents, CPU/error
gates and middle-window exercise coverage. Arena CPU, sustained defense, actual
capture and win improvement remain unproved. No user decision is needed for the
next local evidence-qualification task.

Task delta, exact source/input identities and validation (local record).

## Local milestone: wider recruitment evaluated and rejected

Completed the route/assembly qualification using the retained temik911 v207
diagnostic, match `replay-ref-090`, tick200, builda1a75. These are offline
controller evaluations with supplied continuations, not additional Arena games.
Both prototypes preserve old eligible choices and the original safety/work/clocks.

| Local hypothesis | Faithful frozen-scene result | Decision |
| --- | --- | --- |
| Missing-third-gun fallback at radius29 | Ordinary fallback moves, then stalls218 without assembly | Reject runtime promotion |
| Same fallback plus one assembly padding cell | Assembles229; supported travel stalls242 without arrival | Reject runtime promotion |

The explicit cleared-objective control also stalls242. Padding5 connects the
assembly route using1,092 cells versus960, under the original1,600 cap; it adds
work, not proven CPU savings. Even allowing optimistic passage through group
cells, an independent search needs51 safe plain steps for the outsider to reach objective
range3 under frozen foreign occupancy/threats, beyond the48-tick mission. Future
enemy motion/combat may change that bound; this is not dynamic match inevitability.

The new [executable local qualification](../tests/unit/wide-recruitment.test.js)
passes51 checks, including generated arrival38, eight wall symmetries, partial/
withheld/fatigued movement, old-choice compatibility, occupied objectives, field
caps and single-field marker lifecycle. The scoped selection passes231 checks;
required `npm run check`, whitespace and independent review pass. All67 runtime
files/configuration remain unchanged at working buildf76f984e; retaineda1/1b,
client, supervisor and closed30-game ledger are untouched. No commit or live game.

An initial continuation fixture used deserialized duplicate roster objects and
stale occupancy. Those traces are invalid and preserved separately. Corrected
runs share observation objects, fail fast on duplicates, and have independently
checked movement/support/route results. No invalid trace contributes to decisions.

Next: assess a smaller already-supported objective group using the two nearby
ranged units, without requiring the distant third. Begin with reachability and
strength/support cases; the current fixed-four membership/diagnostic contracts
need separate qualification before any integration. Do not live-test these rejected
prototypes. No user decision is needed for that local investigation.

Exact inputs, rejected hypotheses, validation and review (local record).

## Local milestone: north-arrival regression coverage repaired

The stale north-arrival fixture's20 failures are resolved without changing
gameplay. Current generated full journeys admit north34, observe flag ownership81,
enter defense82 and release130 in all four policy variants. The former35/83/131
trace and its old-policy failure remain historical results; this newer upstream
movement no longer presents that queue. Merely shifting timestamps would lose the
fallback regression, so separate generated step witnesses now discriminate it.

The [focused cases](../tests/unit/group-goal-fallback.test.js) cover eight map
symmetries, plateau progress, a blocked direct step requiring strict fallback,
reservations, independent goal distances and all16 support outcomes. Disabling
strict fallback in the test process makes16 cases fail on missing moves; the
eight reservation controls still pass. The [full-journey fixture](../tests/unit/group-north-arrival.test.js)
retains all16 partial-arrival cases, exact original clocks, blocked-terrain/stall
release, mirrored south controls, and verified policy dispatch.

All619 checks across15 affected generated entry points pass, including the
previous assembly-clock regressions. Required `npm run check` and whitespace
checks pass; independent review found no blocking defect. All67 runtime files
and configuration are byte/mode unchanged at working build
`f76f984ed35ea278056eafd2b70c471186f8b7ad11d635c9552b26ee7784c5e7`.
Retaineda1/1b, original client state and closed30-game ledger are untouched.
No client, upload, live game, supervisor change, commit or cleanup occurred.
These generated checks establish test reliability, not stronger match performance.

That milestone's next action was to qualify wider recruitment's supported assembly, route connectivity
and48-tick arrival locally, including blocked/partial-arrival counterexamples.
The retained temik207 recruitment deadlock remains unresolved. A future live
comparison needs an isolated retained-baseline delta and prospective middle-window
coverage; do not upload the unpublished root tree or reopen the completed ledger.
No user decision is required for the next local qualification task.

Task delta, validation and independent review (local record).

## Local milestone: quiet assembly and travel share one clock

Fresh noncontact flag-raid admission now rejects a group when its minimum
assembly time plus its healer's minimum travel to range three exceeds48 ticks.
The healer holds throughout assembly, so these phases cannot overlap. A generated
full-roster witness previously reserved four actors despite needing at least49
ticks; the48-tick boundary remains eligible. Contact/staging, existing active
episodes, recruitment24, support rules and all clocks remain unchanged.

This is an inactive working-tree correction, not a retained live candidate.
Root build `d4a159c6611e9654bf0bb001bf7a09094450cbf04400243a6f100800229f04a0`
becomes `f76f984ed35ea278056eafd2b70c471186f8b7ad11d635c9552b26ee7784c5e7`.
Both include pre-existing unpublished root work and differ from retaineda1 below.
Configuration stays byte-identical, with flag raid off; no client, upload, match,
supervisor change, Git commit or evidence cleanup occurred.

The [new suite](../tests/unit/group-assembly-clock.test.js) passes24 checks,
including the actual tick loop;11 fail against the saved original planner.
Fourteen affected generated entry points report595 checks:575 pass,20 fail in
the unchanged north-arrival diagnostic. Those same20 failures occur with the
original source: its hardcoded35/83/131 trajectory is actually34/82/130.
They were left unresolved in that milestone and are repaired above. The maximum-work fixture
still exercises27 assessments, and historical outer-first controls explicitly
omit both later admission guards without relaxing their outcome assertions.
Required `npm run check` and whitespace checks pass; independent review covers
the bound, integration and constant-size arithmetic cost. No Arena CPU or win
improvement is established.

Task delta, validation logs and independent review (local record).

That milestone's next action was to repair the stale north-arrival fixture, then
qualify wider recruitment's actual routes and48-tick assembly/travel locally.
The retained temik207 recruitment deadlock remains unresolved: its hypothetical
radius29 group passes this necessary bound45, which proves no path or arrival.
Before any separately bounded live comparison, port only the reviewed correction
onto the isolated retained baseline, seal its build/configuration and predeclare
middle-window coverage. Do not upload the unpublished root tree or reopen the
completed30-game ledger. See the [admission contract](architecture/flag-raid-2026-10-28.md#sequential-assembly-and-travel-budget--inactive-correction-2026-11-01).

## Completed run: live territory diagnosis and evaluation

The17:20:41–21:20:41UTC run reached its30-start and3-candidate limits, with zero
failed game starts or retries. All30 captures are valid;7,000 selected observations
pass their audits. Three initial diagnostics, three complete comparisons and one
final retained-baseline diagnostic were executed. Prior150 starts and expired
sessions remain unchanged. Root alone operated the native client; three agents
handled isolated implementation, public-proof/QA and independent review.

| Candidate | Baseline wins | Candidate wins | Decision |
| --- | --- | --- | --- |
| Quiet healer hold,8e351/81951 |0/5|0/5|Reject: no win improvement; eight audited exercise ticks |
| Range-four rejoin,01b2/ea7f |0/5|1/5|Reject: required selected exercise0 |
| Occupied contest root,0673/01b6 |0/3|0/3|Reject: no win improvement; selected exercise0 |

The valid candidate2 RickStallion20 Victory1983 (24299–23834) remains recorded.
It does not establish the unexercised feature's benefit. Comparisons use fresh
matched opponent versions, with uncontrolled maps/sides and one game per arm/cell;
older games and diagnostics are not pooled. Reserved raw evidence was not used
for development. Stronger retained gameplay remains unverified.

Retain exact activea1a75c16ad8bf99c3299bc8ee0dc282766d1288284e908fcf525caf8a2af5402
and inactive1b326f6efc810630b68f4de1dc38e207b6fc37dcf1b1bb9adefc242df0fd1d8c.
Original client source2b62 is visibly restored, all trial profiles are inactive,
and client ownership is released. All67 parked root runtime files, original27,
main/HEAD/index/refs and three worktrees remain unchanged; no new commit or ranked
submission was made. Selected ordinary CPU peaked69.419940ms, below80ms.

The reusable workflow now includes distinct exact-build proof/counters, stricter
all-fetched console review, live-qualified bounded middle collection, a shared
checkpoint that respects every registered session, and explicit postcommit-error
reconciliation.244 workflow Node checks and the required check pass. Candidate
regressions/public runners are separately pinned; the old41st-module paired
fixture remains incompatible and is not described as a full-suite pass. Initial
generated-loader exact-byte wording was corrected transparently; immutable live
results and rejection decisions remain unchanged.

The final retaineda1 diagnostic lost to temik207 at1177 with14 survivors and
income3:22. All5 ranged and3 healers have identical full-health positions across
351 selected frames; recruitment cannot find a third nearby ranged unit. A new
radius29 analytical screen admits one conditional choice, but route connectivity,
safe assembly, the48-tick deadline and competitive benefit remain unproved. The
known contest/nonmember support loss did not recur in that game. Next work must
also qualify comparison middle coverage prospectively: the motivating185 root
witness lay outside the fixed opening150/final50 comparison selection. A zero
selected count is not a claim of no execution in the unknown middle.

Report, exact match/build identities, retained state and next-action checkpoint:
the local evidence location.
Read `session-report.json`, `next-action-checkpoint.json` and `final-preservation.json`.
The actual next-prepare guard rejects at30 before controller invocation. Do not
reopen completed matches, create a fourth candidate or renew this ledger's deadline.
Use the [start/resume procedure](architecture/arena-evaluation-workflow.md#start-and-resume)
for read-only reconciliation; universal victory remains ongoing.

## Territory recovery: expired before live qualification

The run began06:30:43UTC with deadline10:30:43UTC and limits30 new Test starts,
3 gameplay candidates,2 failed starts and zero retries. Resumed inspection after
16:52UTC confirmed the deadline had elapsed. This ledger remains at zero new
starts, failed starts, retries and candidates; the prior150 starts and closed
experiments are preserved. No deadline or budget was reset.

Retaineda1a75/1b326 remains the exact isolated40-file baseline. Root gameplay and
unrelated unpublished work are preserved. The original2b62 source is visibly
selected in client1.0.14; no source selection, upload or game was launched on this
resume. No ranked submission or purchase was made.

The existing workflow now supports baseline-only diagnostic sessions, which
cannot retain a candidate, and bounded151..400 middle-window collection using
native descriptors. Independent review found and corrected omitted console
output in later log chunks. Generated qualification covers strict transport,
CPU/error/coverage/birth/support/lifecycle checks, stable flag identities and
interruption recovery. All187 Node checks and the required check command pass,
as do eight Python middle-audit methods and two configured-loop runner checks.
A generated native-console pipeline passes actual request, parser, map and full
audit stages with only fetch injected; a later-chunk console negative stops at
the audit. The original malformed-map and20ms-fixture failures remain preserved.
These are generated checks, not real middle-window collection or new competitive
evidence. Live qualification is incomplete.

The last observed Test pool was Golden Eagle196/247, temik911207, RickStallion20
and zGeneral45; zGeneral45 and Golden Eagle247 remain reserved from tuning.
The next bounded run should reverify that pool, then diagnose baseline games
against Golden Eagle196, temik911207 and RickStallion20 before allocating a
bounded gameplay correction. Earlier compact reports do not establish a confirmed
cause for territory loss; no speculative gameplay patch was retained.

Checkpoint and generated qualification:
the local evidence location.
Use the workflow's start/resume procedure; preserve this expired run and reconcile
actual state and client before any separately authorized new run.

## Previous run: planner CPU headroom completed

A fresh explicit run began03:34:30UTC with deadline07:34:30UTC and shared limits
of30 new Test starts,3 candidates,2 failed starts and zero retries. The prior120
starts and closed experiments remain preserved; the nine unused CPU-stopped jobs
are not reopened. Root alone owns client operations; three agents handle isolated
implementation, workflow/preservation, and independent review. All30 new Test
starts and all3 candidate slots are consumed, with zero failed starts or retries.
Both live comparisons are closed; no more games may start under this ledger.

Retained377f is the baseline. Candidate1 removes redundant terrain-Map work and
numeric-field allocation while requiring exact movement/state/diagnostic/work
and ordered terrain-call equivalence. Its frozen20-game engineering comparison
requires all captures valid, ordinary CPU<80ms, no per-version win regression,
candidate median sampled peak CPU at least10% lower and no worse global peak.
Equal wins may establish engineering headroom only, never stronger gameplay.
Qualification and independent source/workflow/plan reviews passed. Its completed
twenty-game comparison rejects retention: both arms win1/10, but RickStallion20
is baseline1/2 versus candidate0/2. Median selected ordinary game-peak CPU is
45.6538505ms baseline versus47.984417ms candidate; maxima56.017515/60.46914ms also
fail the predefined engineering gates. All4,000 selected ticks pass the audits
and80ms stop gate. Maps/sides/workloads differ, so this does not establish causal
regression. The session is closed and its original source restored;377f supplied
the unchanged baseline for the subsequent comparison.

The separate ranged-alignment prototype is rejected at its generated gate:
some supplied journeys improve, but one capture regresses33→35 ticks. Its
predeclared no-observed-regression rule remains unchanged; no live game used it.

The third and final candidate is a private dense terrain cache, starting
from377f without the rejected candidate1 changes. A fixed10KB cache can
avoid Map-entry allocation while preserving observable planner behavior and API
order. Its961 generated checks,40 syntax checks and independent source review
pass; all three fixed local benchmarks reduce heavy-case time26.5–27.8%.
Strict workflow/emitter checks, required checks and the exact ten-game plan
review pass. Its completed ten-game comparison retains exact isolateda1a75 for
engineering headroom: median sampled ordinary game-peak CPU48.257391→39.431064ms
(18.29% lower), maxima64.040654→54.301033ms. Every fixed gate passes, with all
ten captures valid. Both arms lose all five games, so there is no verified competitive
improvement. Different maps/sides and one game per build/version prevent causal
or stronger-gameplay claims. Across both comparisons all6,000 selected ticks pass;
the unselected middle remains unknown. Wider scout retention and early field
termination remain diagnosis only; neither was implemented in this run.

Retained active build is
`a1a75c16ad8bf99c3299bc8ee0dc282766d1288284e908fcf525caf8a2af5402`,
with inactive `1b326f6efc810630b68f4de1dc38e207b6fc37dcf1b1bb9adefc242df0fd1d8c`.
`retained-baseline.json` under the run directory binds the exact40-file candidate,
both profiles and previous377f/1819 rollback. No whole-file transplant into the
different parked root gameplay was made. Main/HEAD/index/worktrees and unrelated
runtime stay preserved; no commit or ranked submission was made.

The actual Test selector still exposes Golden Eagle196/247, temik911207,
RickStallion20 and zGeneral45. zGeneral45 and Golden Eagle247 remain reserved
validation versions. The new baseline win against RickStallion20 supplies an
available regression case; previously defeated Rozzel/Geodafence versions remain
absent from the selector.
The original client source2b62 is restored, trial profiles are inactive and shared
client ownership is released. Workflow230 Node/333 Python checks, the updated
121-check npm entry point and the required repository check pass. Next priority
is attributable evidence for high-value flag losses and supported defense;
selected boundary observations do not establish the decisive transition's cause.
Universal victory remains ongoing.

Start/resume authority, fixed limits and exact new-run records:
the local evidence location.
Inspect this ledger and `candidate3-session` status for read-only reconciliation.
The run is complete at its limits; never duplicate starts or renew its deadline.

## Previous run: territory recovery stopped at the CPU gate

A new explicit autonomous run began01:24:27UTC with deadline05:24:27UTC. Shared limits
are30 new Test starts,3 gameplay candidates,2 failed starts and zero retries;
99 prior starts and all previous decisions remain preserved. Coordinator alone
owns the client. Three agents handle scoped diagnosis/implementation, independent
strategy review, and workflow/preservation review. Both comparisons are closed;
21 Test starts are consumed, with zero failed starts or game retries. Twenty
captures fully passed; one further known loss failed the ordinary80ms CPU gate.
Nine planned games remain unstarted. Original source/profile restoration and
released client ownership are verified. Post-close hardening passes181 Node
workflow checks and the required repository check. The actual stopped session
reports `comparison-rejected` and rejects preparation without changing state,
profiles or ownership; no further games may start under this stopped run.

The native Test selector now exposes zGeneral45, Golden Eagle247/196, temik911207
and RickStallion20. The first two versions are reserved from candidate tuning.
Previously defeated regression opponents are no longer selectable; this coverage
limitation is explicit. Candidate1 addresses only an empty safe-field case caused
by an unarmed enemy occupying a flag, using safe vacant adjacent seeds. Ordinary
available-goal behavior and pressure/support/strength guards stay unchanged.
Its generated qualification passed848 checks and independent review. Its five
candidate games and five baseline games lost. All2,000 selected observations
passed; sampled CPU peaked61.105333ms. Independent review and the predeclared
strict win-improvement gate reject retention; baseline377f remains retained.
Candidate2's proposed mixed assault was rejected before runtime edits or games:
all300 generated contact placements failed the unchanged per-member screen.
Candidate3 extends owned-scout retention to a visible, ready, unarmed enemy two
cells away, preserving the armed buffer and escape priority. Four development
openings showed departure followed by recapture. Its isolated844 generated checks,
40 runtime syntax checks, independent source/workflow/plan review and required
repository check pass. Its first ten games yielded baseline0/5 and candidate0/5,
with no selected new-branch exercise. The next candidate game lost to Golden
Eagle196 at1955 and reached83.714666ms on ordinary tick12. Negative-only disposition
preserves that CPU rejection; tail/healing/full-window CPU/exercise acceptance
remain unknown. No threshold was raised or game replayed. Candidate3 is rejected;
baseline377f remains retained. No server code is changed by this Test workflow.

The new retention scan did not run on the failing tick: neither scout occupied an
owned flag. Existing army-field and contest-detour work was within source bounds,
but no timing cause is confirmed. Next priorities are planner CPU headroom,
qualified approaches to armed garrisons, and broader branch/regression coverage.
There is no verified competitive improvement against the five current versions.

Start/resume authority and experiment proposal:
the local evidence location.
Inspect this record and any actual controller session before resuming. Do not
reset its deadline or repeat reserved starts. Its stopped status prohibits the
nine unused starts; status/evidence reconciliation remains read-only. Exact final
comparison state: `candidate3-session-completion.json` under the same evidence root.
See the existing evaluation workflow.


## Previous outcome: Fame series completed; broad weaknesses confirmed

The explicitly requested Fame series on 2026-10-31 completed all ten rounds with
retained build `377f7d8c…`, uploaded as account code v55. Results were 3 wins and
7 losses, or 2/9 wins against players excluding builtin System. Wins: System,
merry merry v18 and Katterton v12. Losses: Chetanoo v26, Odiodin v23,
RickStallion v20, temik911 v207, Golden Eagle v196 and v247, zGeneral v45.
These versions differ from the originally reported historical opponents.

All ten metadata outcomes, own v55, and exact emitted build were verified in
2,000 selected ticks. Maximum sampled CPU was64.147216ms;46GETs retained
76,062,305bytes, with zero retries and acknowledged authentication shutdowns.
There was no Fame baseline comparison or full gameplay-safety audit. One
incidental native UI tick529 exposure is disclosed and unused in analysis.

All seven losses ended behind in flag income. Six retained13–14 units in the
final window; Chetanoo ended with one. Four losses retained all14 units in both
boundary snapshots. Objective admission, territory value and recovery now take
priority alongside early capability preservation. Middle intervals remain
unobserved, so no specific planner cause is confirmed. This broad result does
not establish improvement from quiet ranged support; its earlier local retention
and narrower Test evidence remain historical and explicitly provisional.

Rewards were claimed:11 Season4 Key Fragments and10 Blue Paint. The series was
finished and left; final Fame cooldown22:38:16. Original local source and inactive
profiles are restored; the lease is released and preservation review passes.
The uploaded server code remains v55; client rating400 and109 games were observed.
Prior closed Test counters are unchanged;10 new Fame starts bring the cumulative
count to99. No background operation remains.

Evidence and resumable priorities:
the local evidence location.


## Previous outcome: 30-game limit reached; quiet ranged support retained locally

The quiet ranged travel candidate `377f7d8c…` completed its initial ten-game
comparison and unchanged twenty-game replication against baseline `c8d9ecd6…`.
Both builds won 14/15 overall. The standalone replication passed its own gates:
both won 9/10, with Geodafence v5 at 5/6, Rozzel v19 at 2/2 and raznikk v1 at 2/2.
The initial ten games were 5/5 each. Both Geodafence losses remain retained.
All 30 matches are build-bound and independently reviewed; 6,000 selected ticks
passed audits, with maximum sampled CPU 73.777301ms, below the 80ms stop limit.

The candidate is provisionally retained for local testing; baseline c8d9 remains
preserved. There is no demonstrated win-rate advantage. In replication openings,
ranged healing-range coverage improved from 68.76% to 93.71%, with 710 verified
changed-choice ticks. Mean victory duration was 1.56 ticks slower; defeat times
were excluded. Survival and injury treatment are not established improvements.
Pressure separation and severe losses during unobserved middle periods remain
open. The terrain-continuation prototype was rejected on 24/32 adverse generated
pursuit cases and never ran live.

Candidate qualification passed 781 generated checks plus required runtime and
workflow checks. Three agents handled implementation/diagnostics, independent
evaluation, and workflow/recovery review; the coordinator alone operated Arena.
Real interruption recovery preserved match counts and avoided duplicate starts.
All evidence and unrelated local work remain preserved. Repository runtime was
not replaced with the isolated candidate. Main remains `9f44b93bc5be7f3b43d5b7e8e340c388f2ebdca0`;
no new local commit or ranked submission was made.

The controller recorded local retention and closed at 00:40UTC. Original
`combat/src` was visibly restored, isolated trial profiles are inactive, and the
client lease was released. Final UI showed rating 384, server v54 and 99 ranked
games unchanged. Fame displayed 00:00:00, but no Fame game was started: the shared
30/30 Test budget was exhausted. Two of three candidate slots were explored,
with zero failed starts/retries and 89 cumulative starts including 59 prior.
Nothing continues in the background. Five requested historical opponents remain
unavailable through the supported Test selector; only Rozzel v19 was retested.

Final evidence and resume checkpoint:
the local evidence location.
Read it and inspect the existing closed session with `npm run arena:evaluate --
status SESSION`. Do not replay its games or reset its budget. A future bounded
run should diagnose a minimal contiguous window of the retained Geodafence losses
and test pre-injury retreat feasibility, while preserving support and CPU limits.
See [workflow](architecture/arena-evaluation-workflow.md#quiet-ranged-replication-and-close--2026-10-31)
and [candidate contract](architecture/flag-raid-2026-10-28.md#quiet-ranged-travel-support--isolated-candidate-2026-10-30).

## Previous outcome: 30-game limit reached; retained build replicated successfully

The renewed run completed all 30 authorized Test starts with no failed starts or
match retries. The final 20-game comparison tested unchanged retained build
`c8d9ecd6…` against reference `75f9a90b…`:

| Opponent | Reference wins | Retained wins |
| --- | --- | --- |
| Geodafence v5 | 2/4 | 4/4 |
| Rozzel v19 | 2/2 | 2/2 |
| raznikk v1 | 2/2 | 2/2 |
| System, verified idle benchmark | 2/2 | 2/2 |

Retained won 10/10 versus 8/10, or 8/8 versus 6/8 against player opponents.
Independent review and coordinator verification passed all predeclared gates:
20 unique matches, exact builds and stable opponent identities, 4,000 selected
diagnostic ticks, no selected safety issues, maximum sampled CPU 67.366802ms.
This supports limited additional local qualification of c8d9, which remains
retained. System was discovered to be the Idle opponent; it does not qualify a
new competitive holdout. Small samples and uncontrolled maps/sides do not prove
general superiority. One retained victory ended with only one surviving unit;
late attrition remains unresolved.

Two new corrections were rejected: urgent pair handoff failed its live
no-regression gate (4/5 versus retained 5/5); a corner escape tie change failed
generated pursuit tests before any live game. Neither entered the retained
build. Relevant runtime, workflow, recovery and provenance checks passed, and
all negative evidence remains preserved. The original client source is restored,
trial profiles are inactive and the client lease is released. Server v54 and
99 rated games are unchanged. Final observed Fame cooldown was 03:19:31, beyond
the 23:23:27UTC deadline.

The shared count is 30/30 new starts, two of three candidate slots explored and
59 cumulative starts. No more work is scheduled in this run. Five requested
historical opponents remain unavailable in the supported Test selector; only
Rozzel v19 was retested exactly. Next priorities are earlier escape-exit quality,
injured ranged-unit healing access and a bounded diagnosis of late force loss.

Final evidence and resumable checkpoint:
the local evidence location.
Read `final-checkpoint.json`, then run controller `status` on its closed `session`.
Do not reset its limits or repeat completed matches. See the
[workflow record](architecture/arena-evaluation-workflow.md#retained-build-replication-and-session-close--2026-10-30).

## Previous outcome: urgent retreat candidate rejected after ten Test games

The new margin-two healer/fighter handoff candidate `6c80b7e8…` completed a
predeclared comparison against retained baseline `c8d9ecd6…`. Baseline won5/5;
candidate won4/5. Geodafence v5 was3/3 versus2/3; Rozzel v19 and raznikk v1 were
1/1 for both builds. The candidate therefore failed the declared no-regression
gate and was rejected. This small uncontrolled sample does not prove causal harm.

All10 matches were build-bound and independently reviewed. The new behavior
occurred on3 opening ticks;2000 selected ticks passed safety audits and maximum
sampled CPU was75.464952ms, below80ms.661 runtime tests,6144 independent generated
cases,65 workflow Node checks and52 Python checks passed. The original client
source is visibly restored; both isolated profiles are inactive and the lease is
released. Baselinec8d9 remains retained; no ranked submission changed.

The renewed four-hour run started19:23:27UTC and ends23:23:27UTC. It has used10/30
starts and1/3 candidates, with zero failed starts or match retries;39 cumulative
starts are preserved. Next investigation: ordinary escape choices with equal
safety can drift diagonally toward a corner. Investigation starts from retained
c8d9, excluding the rejected handoff change. No second candidate is qualified yet.

Evidence retained locally.
Its `session` comparison is closed. Resume from the final checkpoint and shared
budget, never by resetting that session. See the
[workflow record](architecture/arena-evaluation-workflow.md#urgent-pair-handoff-audit--renewed-candidate-2026-10-30).

## Previous outcome: latest qualified package retained after ten Test games

Reviewed699 complete selected ticks from the exact losses against Rozzel v19,
zGeneral v37, Golden Eagle v74, RickStallion v36, temik911 v204 and Coldkimchi v1
(the client's spelling). Rozzel and RickStallion show territorial inactivity:
healthy armies repeatedly target the already-owned centre while income trails
5:16 and5:20. The four short losses show partial combat participation and army
collapse after stalled/cancelled deployment or unavailable secondary squads.
Those observations do not establish one common cause of all six defeats.

The existing territory/healer-support package completed a comparison with the
minimal corrected54 baseline in isolated workspaces. Exact Test builds are
`c8d9ecd60b7866f1821bada51f9236036e5dfaa01b2996687048093470a046f5`
and `75f9a90b272de0c1f24b9112e17635510385c5ee9eae802df6ce9f1a51bc8b36`.
Latest code won4/5 versus baseline3/5:

| Opponent | Baseline wins | Latest-code wins |
| --- | --- | --- |
| Geodafence v5 | 1/3 | 2/3 |
| Rozzel v19 | 1/1 | 1/1 |
| raznikk v1, reserved regression check | 1/1 | 1/1 |

All ten games have valid build-bound collection and2000 selected diagnostic
ticks; peak sampled ordinary CPU66.142608ms stayed below80ms. Both mandatory
support and territorial exercise gates passed. The six-game follow-up alone
was tied2/3 per build. These small samples on uncontrolled maps/sides support
local retention under the declared gates, not proven superiority or universal
victory. All losses remain retained. The older baseline lacks
the newer pair-support diagnostic. An independently reviewed exact-build audit
correction recovered this same game without another fetch or start, preserving
the original failed audit, immutable archived controls, budgets and strict
candidate checks.33 Node and23 Python checks plus `npm run check` passed.

The client-window interruption and subsequent source-picker failures recovered
without a duplicated start. Nine new games in the latest resumed turn completed
the ten-game comparison. Both sessions are closed, their trial profiles inactive,
the original client source visibly restored, and the shared lease released.
The server remainsv54 with99 rated games; no ranked upload or new gameplay
candidate was introduced. Five requested historical opponents are unavailable
in the supported Test selector; only Rozzel v19 could be retested exactly.

Next learning target: in continuation game02, the healer/melee escape pair is
supported at56 but the healer's threat margin drops below admission at57.
Independent moves separate them; the healer has no friendly within range3 for
ticks58–124, reaches a corner, loses HEAL at122 and disappears at125. Reproduce
this handoff and corner pursuit under the existing safety gates before proposing
a correction. A safe alternative or prevented death is not yet established.
Territorial wins did not eliminate late force/support losses.

Evidence and resume checkpoint:
the local evidence location.
Use the controller's `status` command; this comparison has no pending jobs.
Twenty-nine cumulative starts and20 starts in the current four-hour window are
preserved, with zero failed starts or match retries in these ten games. One
remaining aggregate slot cannot fund another matched pair. The inherited
deadline remains22:17:50.492UTC; final visible Fame cooldown was04:41:32, beyond
that deadline. No further games are scheduled. Preserve these counters and
records in any next bounded evaluation. See the
[workflow recovery record](architecture/arena-evaluation-workflow.md).

## Previous outcome: valid comparison, candidate unexercised

The [explicitly renewed comparison](architecture/arena-evaluation-workflow.md#explicitly-renewed-comparison--2026-10-30)
completed ten new Test games with valid build-bound collection: baseline4/5 and
owned-target-travel candidate4/5. Each won1/2 against Geodafence v5,2/2 against
Rozzel v19 and1/1 against reserved raznikk v1. All2000 selected diagnostic ticks
passed the unchanged acceptance checks; peak sampled ordinary CPU73.960235ms
stayed below80ms. No failed starts or retries occurred. Nineteen cumulative
starts and both earlier candidate rejections remain preserved.

The exact candidate marker was absent from every selected opening window, so the
predeclared exercise gate rejects promotion (`candidate-unexercised`). Equal
small-sample results on uncontrolled maps/sides do not prove improvement. The
recorded rejection retains the baseline and preserves the candidate inactive.
Final close verified the original client source, both inactive trial profiles,
no current operation and release of this session's own client lease.

Next priority: diagnose force preservation and objective control from the valid
Geodafence losses using explicitly selected evidence, distinguishing observed
failures from causal hypotheses; alternatively, predeclare a narrow evaluation
that reaches the corrected condition. No new match or promotion is automatic.
No new gameplay candidate was developed in this renewed session, and no further
game is scheduled in the completed ten-game comparison. Current
session and start/resume instructions are in the linked workflow record; older
renewal requests below are historical, not outstanding approval requirements.

## Execution improvement plan — 2026-10-30

User request: improve execution and follow this plan. This is a working
agreement, not a change to task authorization, safety gates or evidence rules.

1. Finish a meaningful development cycle. State the behavior to improve and its
   acceptance criteria, implement the smallest justified change, verify it, and
   continue into the next already-authorized stage in the active session. Stop
   only at completion, a concrete blocker, or a consequential decision; do not
   repeatedly return a proposal or ask for permission already granted.
2. Measure outcomes. Distinguish generated mechanisms, inactive integration,
   actual client execution and independently reviewed gameplay. Test counts are
   validation evidence, not strategic progress or proof of stronger play.
3. Keep one main hypothesis active. Reuse accepted evidence and unchanged
   checks. Each additional experiment must resolve a named uncertainty that
   affects the implementation decision. If evidence rejects the hypothesis,
   record why and take a concrete alternative rather than extend preparation.
4. Show the requested result. For a request to test current code, default to one
   fresh bounded client test when authorized and ready. Identify the build,
   opponent and mode; never substitute an old replay without clearly saying so.
   Preserve launch limits, restoration, protected work and mandatory approvals.
5. Communicate briefly and accurately. Give updates at meaningful milestones,
   explain failures directly, and finish with what changed, actual checks,
   remaining limits and the next action. Do not imply background progress after
   ending a turn or claim an improvement before measuring it.
6. Check follow-through. At each development task's close, record whether it
   delivered an implementation, a live observation, or a decision that removed
   a blocker. After the next three development tasks, review those outcomes and
   adjust this plan if work is still accumulating as test-only candidates.

Immediate application: take the qualified paired-retreat candidate through
inactive runtime integration and focused real-loop qualification. If that passes,
continue to a bounded client-test preparation within existing authorization.
Do not open another speculative strategy branch or spend an Advanced Key as
part of that work. Completed: inactive integration,615 generated checks,40
synthetic audit checks and one fresh client test with independent review.
Follow-through outcome1: paired-retreat implementation plus observed gameplay.
Outcome2: quiet melee support integrated inactive,657 generated/33 audit checks,
and one fresh client test independently reviewed. No publication.
Outcome3: supported alignment integrated inactive,522 generated checks and one
fresh client test independently reviewed. Three cycles delivered runtime changes
and observed gameplay, rather than accumulating test-only candidates. They have
not demonstrated causal survival/scoring improvement or Advanced readiness. Keep
one hypothesis per cycle, but now require a generated same-goal reversal witness
before another travel change; target switching alone is insufficient. Do not
count the three victories as proof that late force losses are fixed.

## Historical checkpoint: force preservation and Advanced access

The autonomous follow-through has now started **nine Test games** under the
original shared budget. The second candidate (buffered melee escape) is rejected
for promotion after a UI defeat at1536 failed the existing contest-leash audit.
The failed opening exposed an internal-travel/public-engage mismatch shared with
the baseline; it does not establish that buffered escape caused the loss. The
preceding new baseline game won1767 and passed200 selected-tick checks. The
negative-audit resolver preserved the original failure, recorded unrun checks as
unknown, and released that session's own lease without a retry.

The third/final candidate corrects the distant owned-target travel phase, with
an exact exercise marker.18 focused cases,61 affected caller cases and10 actual
loop frames pass the unchanged legacy audit; four workflow metric checks and16
negative-disposition checks pass. It remains isolated from parked runtime and
both rejected candidates. Test build `f174041da6ceb78193ce3e1ba84213b36fbb66279eb88e84941c5c9a319f2de0`;
inactive build `e401efbd4dd2ecf5dcf3ab17e2b768fda04b9550ed615fbd82578cd1264a1ab7`.

Native client control recovered on resume, but the original window had expired
at06:18:50UTC on2026-10-30. The original source was freshly verified, both isolated
profiles restored inactive, and this session's own lease released. Zero games
started in the third comparison. Its immutable plan and earlier failures remain
preserved. Next: a separately renewed one-hour execution window for the unchanged
ten-game comparison; no further candidate development or qualification rerun is
needed. Renewal is pending, not inferred from the client being ready. See the
[workflow continuation record](architecture/arena-evaluation-workflow.md#continued-candidates-and-negative-audit-recovery--2026-10-30).

### Earlier completed comparison and prerequisites

The [foreground autonomous evaluation workflow](architecture/arena-evaluation-workflow.md)
is implemented and has run real baseline/candidate Test comparisons. Shared
passage is rejected for promotion: against Geodafence v5, the qualified baseline
won2/2 and the candidate lost2/2. All four selected-window captures were valid;
six candidate passage ticks passed safety checks. Different maps/sides and this
small sample do not establish causation. The baseline also won2/2 against Rozzel
v19 and1/1 against reserved raznikk v1. Seven games completed with independent
acceptance; zero failed starts/retries and no observed safety/CPU-stop failure.
Original client source restored, both trial profiles inactive, session lease
released. Peak sampled ordinary CPU52.22/100ms across1400 selected ticks.
The candidate remains preserved locally and inactive; rejection does not overwrite
its generated qualification or imply the working checkout was rolled back.

Next gameplay priority: force preservation and useful objective control in the
Geodafence losses. Use these session summaries to choose one concrete hypothesis;
do not infer a passage failure from the result alone or widen closed capture
windows. zGeneral v37 is absent from the current Test selector. No ranked change
or Advanced access is established. Existing unpublished work stays separate.
Start/resume commands, exact tested builds, acceptance correction and limitations
are in the workflow contract; its external session record retains match IDs,
map/side identities and all original failure artifacts. No further game is queued
for this completed session.

Independent three-agent follow-through confirmed the result provenance and
corrected two workflow command boundaries: invalid events no longer claim the
client, and public events cannot fabricate internal collection/acceptance phases.
Four regressions fail the prior code; eight focused new/affected checks pass.
The completed plan remains immutable and inspectable; no new games were started.

The [generated pressure-boundary witness](architecture/flag-raid-2026-10-28.md#autonomous-comparison-and-pressure-boundary-witness--2026-10-30)
passes21 real-loop cases. Buffered escape can separate a healer from2–4 melee
followers even while every step improves enemy separation. This confirms a
generated mechanism, not the cause of Geodafence losses. Next assess a separately
bounded multi-follower escape using existing safe choices and exhaustive partial
movement proofs; preserve urgent evasion, pair admission and original fallback.
No runtime selector, default or gameplay build changed in this follow-through.

Latest local integration: [shared melee passage](architecture/flag-raid-2026-10-28.md#shared-melee-passage--inactive-integration-2026-10-30).
A bounded clearance route for the healer and gathering followers resolves the
fixed-goal pocket in all eight orientations and the real loop: arrival39,
189 steps, no repeated formation configuration, versus no arrival/500 steps
within100 observations before. All32 independent displacement subsets preserve
support.774 generated checks are accepted, plus build/check and syntax. The
existing raid/group-detour gates remained off at that qualification; no client
run occurred during it. The subsequent evaluation above supersedes its next task.
Current inactive build:
`d4a159c6611e9654bf0bb001bf7a09094450cbf04400243a6f100800229f04a0`.
This demonstrates the generated passage, not the cause or cure of live losses
or Arena CPU benefit. Passage work/membership checks were subsequently added to
the independent audit before the new Test comparison. Existing trial limits and
closed match scopes remain effective. No local-development decision is required
from the user.

The preceding same-goal pocket assessment and its three rejected local candidates
remain preserved; this integration supersedes its next-task recommendation.

Last completed runtime/client cycle: [supported travel alignment](architecture/flag-raid-2026-10-28.md#supported-travel-alignment--inactive-correction-2026-10-30).
An equal-route tie now prefers alignment with the selected flag for already
supported travellers.522 generated checks pass; eight declared two-flag journeys
improve from36–54 to35 ticks, with unchanged support/search limits. No sticky
objective is added. A four-melee wall pocket still stalls in both versions.

One fresh Test against Geodafence v5 wins at1787;200 selected ticks pass observable
audits, peak CPU67.25/100ms. All14 friends remain healthy through150, with three
flags and11/14 income. Live backtracking remains: melee2/4 have33/41 two-step
returns,28/36 with the same goal and quiet certificates. The final window has
2 friends versus12 enemies and12/13 income; middle-game losses are unreviewed.
The map and own side differ from the previous win, so causal benefit is unproved.
Original source restored, experiment inactive, budget closed. Next isolate a
same-goal supported reversal in generated geometry; use these summaries without
reopening or expanding the closed match. Inactive build:
`d5bac40796d60e09038bf0bc4ef79dce26c28d0f6c63b4da7ed27e2159839568`.

The following prior results remain evidence with their original limits.

The preceding corrected raid profile test lost at1999 against Geodafence v5.
All12 army units moved from tick1;200 reviewed ticks passed observable safety
checks, with peak sampled CPU45.31/100ms. This is not a zGeneral qualification.
The first observed friendly damage was melee_3 at70,13 tiles from the nearest
healer; it was first absent at110. It was outside the temporary ranged group.
Consequently, ranged-group withdrawal alone does not address the first loss.
The [healer-access comparison](architecture/flag-raid-2026-10-28.md#healer-access-retreat--generated-comparison-2026-10-30)
passes22 generated checks. A final tie-break can retain healing range with a
stationary healer, but cannot prevent separation in a forced escape corridor or
when the healer moves and the fighter stays. It remains test-only, not a remedy
for the observed casualty. The [paired escape candidate](architecture/flag-raid-2026-10-28.md#paired-retreat--generated-candidate-2026-10-30)
has been [integrated inactive](architecture/flag-raid-2026-10-28.md#paired-retreat--inactive-runtime-integration-2026-10-30).
615 generated checks pass, including real-loop ownership, independent movement,
failed calls, holds and release;40 synthetic audit checks cover the new public
certificate. Runtime work is capped explicitly and no route search was added.
The real-loop support regression fails against the prior runtime and passes with
this integration. The [fresh paired-retreat Test](architecture/flag-raid-2026-10-28.md#paired-retreat--client-review-2026-10-30)
won against Geodafence v5 at1713. All200 selected ticks pass observable checks;
paired retreat operated on10 opening ticks, with peak CPU48.27/100ms. Both scouts
survived through150, but melee3 was injured101 at healer gap22 and first absent128.
The final window has4 friendly units against13, income12/13. Source restored and
trial disabled; one-start budget closed. This is not a controlled comparison or
proof of Advanced readiness. The resulting development target was to prevent isolated melee
travel from losing healer access before first damage; paired escape cannot
recover a22-cell separation. Reuse this evidence; do not extend the closed test.
Inactive build: `87eb03eaa96fa945d76ff35c2b076633aad3f0a1616b46850626ee346be0df9c`.

The user-supplied Advanced unlock dialog requires1 Advanced Key and reports
insufficient resources, directing the player to Fame sessions. A Test-mode win
or additional generated checks do not supply that missing key. Verify the current
Fame reward conditions before scheduling a bounded attempt; do not assume one
session earns a key or that Basic rules automatically apply in Advanced.
Match learning and bounded retreat trace (local record).

## Published baseline and local development

Published gameplay baseline: `28a3373268ef66d62fbdb714c01aa6e3adb6819e`,
“Integrate inactive hold-aware opening joint proposals.” Published runtime build:
`2897411faede1db7f18be6e2a7966ce8c01ab7b88fec840228256d7228dbe749`.

The working checkout also contains unpublished retreat, formation, flag-raid,
healing, diagnostic and tooling work. Its inactive composite build is
`954ef9f7948329121164e2078384c909943f344d23265193e7f96c3798e31785`.
All experimental switches are off except the existing healer escort. The local
correction and restored client test do not publish those changes.
Registered trial worktrees and the selected external Arena source are retained.

`docs/examples/` is already ignored and has zero tracked entries. It stays local;
there is no need to delete it or rewrite Git history. Replay payloads, credentials,
local databases and evidence folders are not part of this maintenance commit.

## Previous completed test

One optimized group-detour test against **zGeneral v37** ended in **defeat at
1953 ticks**, match `replay-ref-072`, trial build
`ce287172fd137135e24988bd5f06d5b1f9072027733836c25745d7719b7b8240`.

- All 200 selected ticks (1–150 and 1903–1952) passed observable safety checks.
- Ordinary CPU peaked at 67.08/100 ms, below the 80% stop; no full-game or causal
  CPU improvement claim follows from these windows.
- 58 planned-detour ticks produced 204 observed member arrivals. All 12 army units
  moved early; both scouts and all 14 friends survived the reviewed windows.
- Late income remained 12 versus 13 with friendly units stationary. Winning play
  and sustained control of the high-value flags remain unresolved.
- Original source restored, trial workspace inactive, one-start budget closed.

Detailed retained review (local record).
This is local evidence; the link is not portable to a fresh clone.

## Previous plateau correction and client test

The tick80 stall diagnosis is complete: strict field descent blocked a supported
queue-clearing step. Goal-directed plateau clearance now passes154 focused
generated checks without changing support, deadlines, query/work limits or the
single movement pass.

One new test against zGeneral v37 ended **defeat1910**, match
`replay-ref-073`. All200 selected ticks have complete evidence. The group
continues through77–83 but releases at its original deadline84 before arrival.
The overall live qualification **fails CPU**:81.77/100ms at50 exceeds80%.
Movement/support/work and healing checks report no other violations. All14 units
on each side remain healthy in the final window; income is again12 versus13.
Different map/side prevents a causal comparison. Original source restored,
experiment inactive, one-start budget closed; no retry or follow-up.

Detailed correction and live review (local record).

## Latest army-field optimization and client test

The ordinary army flood now avoids point construction for visited/boundary cells
and remembers blocked cells within its existing per-call distance array.438
focused checks and261 exact before/after comparisons pass. Local Node timings
improve7–9% on open/pressure/wall inputs and48% on seeded obstacles; this is not
an Arena performance guarantee.

Fresh zGeneral v37 match `replay-ref-074` ended **defeat1659**. All200
selected ticks (1–150,1609–1658) pass observable CPU/safety checks; peak ordinary
CPU59.13/100ms is below80%. Different map/group lifecycle prevents causal
comparison with the earlier rejected run. Centre travel releases31 for strength;
later groups release under pressure/strength. Both scouts survive; the final
window has13 friendly/12 enemy units, and income returns to12 versus13 at1611.
Original source and inactive workspace restored; one-start budget closed.

Current review and bindings (local record).

## Completed opening-objective comparison and arrival correction

Blind outer-healer-flag priority is rejected. In the declared corner layouts,
local group arrival needs at least77 moves versus the fixed48-tick travel budget;
outer-first reaches its deadline without arrival. The current centre choice still
withdraws under supplied pressure. Neither result establishes winning play.
Nearer layouts let the actual runtime select/reach an outer flag at31.

A specific admission gap is corrected: new quiet groups reject objectives when
any member is farther than `lifetime + 3`. No search, timer extension, relaxed
support/strength gate or new switch is added. Both real-loop regressions now
leave all12 army actors moving normally instead of reserving an impossible group.
461 focused checks are accepted, with23 new cases and both regressions failing
before correction. Build/check and syntax pass. No client match was run; prior
Arena CPU acceptance does not qualify this new build.

Comparison, correction and exact validation (local record).

## Completed local-recruitment comparison and scout-route correction

The comparison found a concrete fallback defect: scouts excluded their selected
flags from the army even after route failure. The corrected runtime excludes an
objective only when a scout has a validated route and legal next step. Scout
selection still keeps targets distinct; cache/backoff, safety, reservations and
all query/work limits remain. Two actual-loop regressions fail before the fix.
480 focused checks are accepted across ten files, including19 new cases; build/
check and changed-test syntax pass.

Distance-only delayed group formation remains test-only. It improves some defense
windows but delays the first valuable capture from31 to73 in a mirrored pressure
case after the routing fix. More movement commands or later group deadlines alone
do not establish better play. The comparison uses supplied terrain/movement/
ownership and does not model combat, survival or resolved Arena scores.

Exact correction, comparisons and validation (local record).

## Completed client qualification — Rozzel v19

After explicit Fame closeout and opponent-change approval, the single test won at
tick1087, native score24,270–1,386. All200 selected ticks pass observable checks;
ordinary CPU64.17/100ms. All12 army units moved from1; both scouts survived the
reviewed windows. Final50 ticks: all7 flags ours, income25/0,13 friendly survivors.
The original source and inactive workspace are restored; match budget closed.

The second group still expires84 before healer-flag ownership86. Failed scout
routes were observed, but no same-tick army target overlap directly demonstrates
the correction's benefit. No zGeneral victory, causal or full-match CPU claim.
Full review (local record).

## Completed arrival-clearance assessment

Sixteen new generated checks pass. Retained opening geometry identifies a four-tick
healer queue beside a wall. The declared plain approach reaches defense before
the deadline; a translated narrow corner misses it. Blanket healer-first ordering
makes progress worse; front-first ranged ordering does not fix the miss. Both
candidates remain test-only, and runtime/build/config are unchanged.
[Assessment](architecture/flag-raid-2026-10-28.md#arrival-clearance-assessment--generated-only-2026-10-29).

## Completed shared-exit evaluation

The reservation candidate is rejected. It frees the healer's first step but
strands a trailing ranged unit and worsens group progress at the fixed deadline.
All26 focused checks pass, including10 new mirrored safety/lifecycle cases;
previous480 checks remain bound to unchanged runtime and dependencies.
Runtime, configuration and build stay unchanged. No match or activation occurred.
[Evaluation](architecture/flag-raid-2026-10-28.md#shared-exit-reservation--rejected-generated-candidate-2026-10-29).

## Completed whole-group passage correction

The inactive detour now anchors its shared waypoint at the member farthest from
the objective on the existing goal field. This clears the generated corner before
the original deadline without changing support, move ordering or work allowances.
574 generated checks pass, including32 new cases;10 new regressions fail before
and pass after. Build/check and syntax pass. Previous rejected ordering/reservation
comparisons remain explicitly pinned to the former anchor.
[Correction and limits](architecture/flag-raid-2026-10-28.md#whole-group-rear-waypoint--inactive-correction-2026-10-29).

## Latest completed client test — rear waypoint

One new Rozzel v19 test won at1286, score24,194–6,302. All200 selected ticks
(1–150/1236–1285) pass observable safety/coverage checks; CPU52.64/100ms stays
below80%. All12 army actors move early; all14 friends and both scouts survive.
A group reacquired48 starts healer-flag defense94 before deadline96; final
income20/5 comes from six flags while the enemy owns centre. No causal comparison,
full-match CPU claim or zGeneral victory is established. Original source restored,
trial inactive and one-start budget closed.
Full review (local record).

## Completed assembly correction and client qualification

The default-off assembly selector passes615 generated runtime checks (41 new)
and97 synthetic detour-audit cases. One fresh Rozzel v19 match
`replay-ref-077` wins1109, score24,130–1,812. All200 selected ticks
1–150/1059–1108 pass observable checks; ordinary CPU69.78/100ms is below80%.
Assembly49–51 issues four steps, all observed arriving; travel starts52, defense95
before original97 deadline. Every assembly step reduces healer range, so the
new wall-escape behavior remains unexercised in live evidence.

Both scouts and all14 friends survive through150. The final window has all7 flags,
income25/0 and11 friends/12 enemies. Scout1 and two melee units disappeared in
the unreviewed middle; loss causes are unknown. No causal or zGeneral claim.
Original source restored, trial inactive, Git/unpublished work preserved and
one-start budget closed. Full review (local record).

## Completed travel-window feasibility assessment

37 new generated checks pass. The summary rectangle fits 1,536 cells with smaller
padding, but unconditional fitting delays plain-terrain defense from 80 to 82
and another wall approach from 42 to 47. A tighter fixed deadline is missed.
Stall-gated fitting preserves those controls but does not clear the declared
baffle; all eight orientations release at 44. Neither candidate is promoted.
Runtime, inactive switches and build remain unchanged. Existing 615 runtime
and 97 audit checks are reused only with their retained bindings verified.
[Assessment and limits](architecture/flag-raid-2026-10-28.md#bounded-travel-window--rejected-generated-candidates-2026-10-29).

## Completed supported-step feasibility assessment

25 new checks pass. Exhaustive enumeration of 6,561 move/hold assignments in
each of eight orientations finds 44 safe moving assignments and one all-hold.
None contains an immediately goal-improving step, so reordering or joint forward
selection cannot clear this declared blockage. A safe supplied ranged clearance
step permits existing runtime progress on the next tick, but then stalls again
and releases at 52 without capture. This is not a runtime fix or live-map cause.
[Results and limits](architecture/flag-raid-2026-10-28.md#supported-step-feasibility--generated-assessment-2026-10-29).

## Completed generated preparatory-route candidate

47 focused checks are accepted. Only otherwise oversized travel windows use a
fitted, single goal field that cannot traverse current group cells. This admits
safe preparatory steps without assuming vacancies. All eight baffle orientations
reach capture/defense at 82, before the unchanged deadline 83; baseline releases
44. Successful plain and diagonal-wall controls retain defense80/42; earlier
corner episodes remain identical. Partial arrivals, support, caps and release
remain checked. One adverse wall still fails, releasing48 instead of83; this
is not an across-the-board route improvement. Two function-identity assertions
were corrected and rerun; candidate code was unchanged.
[Test-only candidate and evidence limits](architecture/flag-raid-2026-10-28.md#bounded-preparatory-route--generated-candidate-2026-10-29).

## Completed inactive preparatory-route integration

The existing default-off detour now fits otherwise oversized quiet travel and
routes around current group occupancy. 740 generated checks across18 entry points
are accepted, including16 actual-loop cases; all eight configured orientations
enter defense42 and release90. Emergency escape cancellation preserves the
owned hold. The adverse wall remains unsuccessful and releases earlier.
A versioned auditor passes109 checks, including12 new fitted-window cases;
old auditors, failures and results remain preserved. Build/check and syntax pass.
Build: `7159f20c76d797f012c2b9bda3bdf4eeafa3e9fc6dc09cbaf21105f58ac23da9`.
[Integration and evidence limits](architecture/flag-raid-2026-10-28.md#preparatory-route--inactive-runtime-integration-2026-10-29).

## Completed preparatory-route client qualification

One test against Rozzel v19 won at1034, score24,286–108. All200 selected ticks
pass observable checks; ordinary CPU max60.52/100ms. The fitted branch is actually
exercised:17 ticks,63 moves/63 arrivals. All12 army units move at1; all seven flags
are owned by84, and all14 friendly units are healthy in both reviewed windows.
Defense begins84, expires132 and re-admits137 after cooldown. Original source
restored, trial inactive and one-start budget closed. This does not establish
causal benefit, all-game coverage or zGeneral success.
[Full qualification](architecture/flag-raid-2026-10-28.md#preparatory-route-client-review--one-start-completed-2026-10-29).

## Completed adverse-route feasibility assessment

A supplied41-step route clears the declared wall and enters defense82 before the
original deadline83. Eleven new generated checks pass across all eight orientations,
including every partial move/hold support outcome, fixed defense release130,
expired leases and fresh safety failures. Runtime still selects the previously
unsuccessful route; no runtime/build/configuration change or match occurred.
[Witness and evidence limits](architecture/flag-raid-2026-10-28.md#adverse-wall-feasibility--generated-witness-2026-10-29).

## Completed test-only coordinated clearance

The bounded candidate selects every step itself and clears the wall in eight
orientations: capture82, whole-group defense83 on the original deadline. All54
distinct generated checks are accepted (46 initial plus eight corrected capture
assertions); baffle/plain timing, assembly, partial outcomes and release remain
valid. Runtime remains unchanged. The candidate uses two traversals/eight waypoint
checks in fitted travel, within overall ceilings but above that branch's current
smaller allowance. No client or CPU qualification follows.
[Candidate and validation limits](architecture/flag-raid-2026-10-28.md#coordinated-clearance--test-only-candidate-2026-10-29).

## Completed inactive clearance integration

The qualified policy now runs through the existing default-off detour option.
824 generated checks across20 entry points and116 versioned audit checks pass;
35 real-loop cases cover wall/baffle capture and defense, all partial outcomes,
disabled behavior, cancellation, refresh and release. Old-runtime regression
failure is retained. Two bounded fields/eight waypoint checks replace the fitted
branch's smaller allowance while overall caps, support and clocks remain intact.
Earlier policies are hash-pinned for meaningful comparisons. Build/check, syntax,
whitespace and affected links pass. No activation, match or CPU benefit claim.
[Integration and evidence limits](architecture/flag-raid-2026-10-28.md#coordinated-clearance--inactive-runtime-integration-2026-10-29).

## Historical clearance preparation and exact-opponent preflight

The fresh one-start package targets **zGeneral v37**, with trial build
`7b13072de58f659e8b953043acf36d61813f0c36dd57d641778ecfe54acd5079`.
21 package checks and7 trial-build auditor binding cases pass;824 generated and116
auditor checks are reused through unchanged pins. The39-module disposable workspace
is restored inactive. No retry, replacement, opponent substitution or prior-budget
reuse is allowed. Review scope stays opening1–150 and last50 preterminal ticks,
with at most5 GETs/34,603,008 retained bytes and the80% ordinary CPU stop.

Follow-up preflight on2026-10-30 resolved RESTART from the installed client source:
for a completed Test series it removes that displayed series; separate PLAY dispatches.
The observed click opened the selector without starting a match. Its complete list
contains Idle, Rozzel v19, raznikk v1, System, OoPaul壞神oO v18 and Odiodin v12;
there are no saved opponents. **zGeneral v37 is currently unavailable in that list.**

At that preflight the trial stayed inactive and unused: no substitute, PLAY,
source change, authentication or payload retrieval occurred. That historical result
and the original zGeneral manifest remain preserved. The subsequent scope change
and disposition are recorded below.
Prepared package (local record) ·
Exact opponent preflight (local record).

## Completed available-opponent test — victory, CPU qualification rejected

Under the user's standing development/test authority, the assistant announced and
prepared a separate **Rozzel v19** scope using the unused single-start allowance.
The old exact-opponent manifest stayed unchanged and its budget closed at zero;
the new budget closed after one PLAY. This is not a zGeneral result or an exact
operator approval record. No retry, replacement or follow-up match occurred.

The trial won at1296, score24261–6621. The group moved from1, withdrew31 from the
centre, reached the healer flag78, guarded79–126 and released127 on its defense
deadline. Final selected income was20–5 with all six peripheral flags owned.
Both selected windows (1–150,1246–1295) passed build/coverage/map checks; the
independent audits reported no safety, support, ownership or work-cap issue.
**Qualification nevertheless failed:** ordinary CPU reached80.129828/100ms at126,
above the unchanged80% threshold. At that guard tick detour work was zero; the
cause is not established. Tail/healing audits passed. This win is not comparative
proof of the new policy or full-match safety.

Original Arena source restored; disposable/runtime switches inactive. Four GETs,
7,080,173 bytes, credential ticket released and helper exited. Accepted generated
coverage was reused, not repeated. Next development target: diagnose ordinary
flag-routing CPU and qualify a focused optimization without relaxing acceptance
or attributing the spike to clearance without evidence.
Selected review and evidence (local record).

## Completed inactive routing-cost optimization

Ordinary raid lookups now use integer cell keys instead of repeatedly allocating
coordinate strings. The contest boundary keeps its existing string-key interface;
full field traversal, decisions, safety checks, timers and counters are unchanged.
**396 generated checks pass**, including128 complete pre/post planner comparisons
and real-loop capture/defense/release regressions. Build/check and syntax pass.
Local Node median time drops53% for a generated maximum field and46% for a generated
guard state. This does not establish Arena CPU improvement or explain the live spike.

Inactive build `b96e99bda88f610c7eb2ec6fe1832589bfdada733c7716933ca5f977f1b946ef`.
No activation or match; the previous CPU rejection and closed budget are preserved.
Next step: prepare a fresh bounded client qualification with this build and unchanged
80% CPU acceptance. Do not reuse the earlier trial's start allowance or accepted
build pins. [Implementation and evidence limits](architecture/flag-raid-2026-10-28.md#numeric-raid-cell-keys--inactive-optimization-2026-10-30).

## Numeric routing client qualification — selected windows accepted

One fresh Rozzel v19 test **won at1294**, score24,296–6,588. All200 selected ticks
(1–150,1244–1293) passed independent build/coverage/map/safety/work/CPU checks;
ordinary CPU peaked **48.85/100ms**, below the unchanged80% stop. All1698 reviewed
steps had observed next-tick arrivals. All14 friends remained present in both
reviewed windows; final income19–6. The group moved from1, withdrew32 from centre,
reached the healer flag77, guarded78–125 and released126 on schedule.

Trial build `f92bd1acfa4192acfbb8e275736f18bc0cb5a174b7194233c767fba6bee6d158`.
Original source and inactive workspace restored; one-start budget closed, no retry.
The changed side/map prevents causal comparison with the prior CPU failure, which
remains retained. No full-match safety, healing benefit or zGeneral result follows.
Next development: assess the initial centre detour versus peripheral-first travel
using generated worlds and unchanged support/threat/deadline rules, before changing
strategy. No automatic follow-up match belongs to this completed package.
[Full client review](architecture/flag-raid-2026-10-28.md#numeric-raid-cells--client-qualification-2026-10-30).

## Storage and remaining work

Archived 95 completed-run metadata inventories across 25 external folders, with
full isolated extraction/hash/metadata verification before removing originals.
Net allocated reduction: **4,790,116,352 bytes (4.46 GiB)**. Archives remain in their
original parent folders; unique candidates, match evidence, original receipts,
failures, supervisor holds/locks and restoration material are preserved.
APFS/background activity prevents equating allocated reduction with free-space gain.

[Storage procedure and archival record](architecture/local-storage-maintenance.md#metadata-inventory-archival--2026-10-29).
The external source folders remain because they contain unique required material.
Older storage backups and unresolved/failed runs were not bulk-deleted.

Keep gameplay development separate from parked storage/M2h and supervisor work.
The repository failure gate's administrative resolution does not relabel its old
attempt successful or authorize unrelated work. No workers, matches or activation
were used for this maintenance task.


## Reachable peripheral opening assessment — completed 2026-10-30

The centre-versus-peripheral comparison is complete; runtime stays unchanged.
Simply prioritizing distant healer flags has no effect with the arrival bound
intact. A test-only initial three-point preference reaches its peripheral target
and preserves48 observations of defense, but it is **not selected for integration**:

- Under declared approaching pressure, it avoids the centre withdrawal yet ends
  with the same generated income proxy402 and final income10.
- In both quiet mirrored worlds, proxy income falls912→692 and final income21→15.
- Blocked/absent/partial movement still releases within existing stall/deadline
  limits; ownership, support, unique destinations and work bounds remain checked.

34 focused checks are accepted:11 new and23 unchanged objective cases. Two initial
new-test clock assertions were corrected to use actual defense start; original
failures are retained. All39 runtime files match the previously qualified inactive
build; no regeneration or repeated runtime qualification. These are supplied
observations, not an engine simulation, Arena CPU result or evidence of victory.

Next strategic question: where does reserving four units for a group add territory
that ordinary army movement would not acquire, and when does defense cost more
than it protects? Preserve strength/support limits while testing that contribution.
No matches or runtime/Git changes occurred; earlier match budgets remain closed.

Assessment and preservation record (local record).


## Group contribution assessment — completed 2026-10-30

Eleven generated paired cases (2200 loop observations) compare existing groups
against ordinary army movement with new groups disabled only in the test control.
All11 checks pass. Captures are attributed to the occupying actor, and the
comparison measures territory timing, member reservations and healer proximity.

- In one pressured corner, ordinary-only improves proxy income402→618 and final
  income10→16. The current group contributes no capture: ordinary melee guardM1
  acquires all three flags while a second group expires on its north mission83.
- Removing groups is still rejected: in mirrored nearer starts, the supported
  group captures the south healer flag31 versus73, earning substantially more
  early income. Ordinary-only also loses nearby healing in several cases.
- No damage, enemy capture or opponent AI is simulated. The income proxy cannot
  establish combat survival, resolved score, Arena CPU or winning gameplay.

Runtime remains unchanged and inactive. The next concrete focus is why the second
north mission (35–83) misses local arrival in the generated pressured corner,
while preserving the demonstrated useful early south acquisition. Existing safety,
strength and timer bounds remain requirements; no wholesale group removal.

The initial test harness confused omitted diagnostics with private null state;
corrected and final checks pass, with original failures retained. Syntax, patch and
links pass; all39 runtime bindings and Git state are preserved. No match, activation,
publication, cleanup or repeated runtime qualification occurred.

Comparison and preservation record (local record).


## North mission correction — inactive integration 2026-10-30

The missed arrival was traced to a waypoint-progress restriction followed by local
traffic. A fallback now permits strict progress on the existing goal field when
no ordinary waypoint step is legal, keeping independent support, threat/occupancy
checks, work ceilings and clocks unchanged. It adds no search or state.

The generated north group now starts defense83 and releases131 instead of expiring
before local arrival. South defense31/release79 remains intact in both mirrored
controls. All16 partial arrivals and newly blocked terrain remain bounded.
869 unique focused generated checks are accepted across23 files; build/check,
syntax, patch and links pass. A superseded progress assertion was replaced with
an independent goal-distance oracle; failures and rejected alternatives remain
retained. The prior runtime is reconstructed with its exact original hash.

All experiments remain inactive, escort unchanged. The ordinary melee still makes
the north capture80: timely group defense is demonstrated only in supplied worlds,
not a territorial gain, Arena CPU improvement or victory. Next is a fresh bounded
client qualification of this build's movement/support/CPU and actual defense value;
previous match budgets stay closed. No matches, publication or Git mutations here.

Correction and preservation record (local record).


## Strict goal progress client qualification — 2026-10-30

One fresh **Rozzel v19 victory at1213**, match`replay-ref-082`,
trial build`cc9c4312e3e272723f0eadc474af307970ecc18948887f0995eeb99242d9381a`. All200 selected
ticks(1–150,1163–1212) pass observable movement/support/ownership/work/CPU and
healing/focus checks. Ordinary CPU peaks41.58/100ms; first58.00/1000ms.
All12 army actors move at1. Centre travel withdraws31 for strength; north admission36,
assembly36–37, travel38, ordinary melee capture78, whole-group defense82 before
travel deadline84, release130 after its48-tick defense budget. Allfour stay healthy;
the flag stays owned through defense. Actual defensive value and private fallback
exercise are not established by these diagnostics.

Scouts disappear119/120 after border oscillation under ranged pursuit. Scout1
preceded three captures; scout2 no observed capture. Final reviewed income22/3,
six friendly flags,12 healthy friends/13 enemies. Different side and one available
opponent prevent a causal or zGeneral claim; the unreviewed middle remains unknown.
869 generated checks reused by110 exact dependency bindings;21 package checks pass.
One start,5 GETs,7,672,310 bytes; ticket release and child exit confirmed.
Original source restored; disposable workspace inactive; budget closed. No runtime,
Git, publication, cleanup or historical payload changes. The earlier broad-hashing
exception remains disclosed and was not repeated.

Next development: generated border-evasion comparison for scout oscillation; prove
a safer bounded alternative before changing runtime. No follow-up match in this package.

Review and exact bindings (local record).


## Scout escape assessment — 2026-10-30

Two test-only attempts to prevent border oscillation are rejected: a longer corner
tie-break and earlier buffered turning. Across eight orientations and two starting
buffers, neither delays first ranged exposure under the declared pursuing-enemy
model. Removing the visible oscillation alone is not an escape improvement.
28 new generated checks pass, including actual-loop baseline, non-displacement,
terrain/occupancy and capability controls. Runtime and inactive build stay unchanged;
no client match or repeated runtime qualification occurred. No live survival claim.

Next: compare pre-capture escape-route availability and its territory tradeoff,
rather than continuing to tune the last-step tie-break.
Assessment and preservation (local record).


## Escape-admission decision — 2026-10-30

Keep the current capture policy. A conservative pre-capture return gate is rejected
across32 generated comparisons: against approaching enemies it still reaches
ranged exposure at20 but loses39 supplied income; stationary enemies cost72 and
receding enemies cost12, with no exposure benefit in the 30-tick window. Absent
enemies are unchanged. These are supplied observations, not engine score/survival.
35 unique generated checks pass; runtime/build and Git state remain unchanged.

The local scout escape-heuristic line is closed without a production change.
Next is one bounded client test of the existing goal-progress runtime against
another available opponent, pinning identity and scope before launch. No test was
started or new opponent selected here; the previous one-start budget stays closed.
Decision and preservation (local record).


## Different-opponent coverage — 2026-10-30

The unchanged goal-progress trial lost to **Odiodin v12 at1289**, match
`replay-ref-083`, build
`cc9c4312e3e272723f0eadc474af307970ecc18948887f0995eeb99242d9381a`.
All12 army actors moved at1; centre defense began39 and released87 at its separate
48-tick defense limit. Southwest whole-group defense began126 before travel expiry140.
All seven flags were owned95, but income fell to10/15 by150 and4/21 in the final
selected window. Both armies remained complete/full HP in every reviewed observation.

All14 friendly positions were unchanged throughout1239–1288:700 explicit route holds.
The same four-member group repeatedly admitted the northeast healer objective,
stalled after three ticks and returned after the existing cooldown (six completed
cycles). Detour reported `not-quiet-travel`; the private neighbor rejection cause
is unproved. This is a territory/feasibility failure, not demonstrated scout loss.

All200 selected ticks(1–150,1239–1288) pass observable audits and diagnostic coverage.
Ordinary CPU max60.04/100ms; first50.79/1000ms.869 generated checks reused by exact
110 dependency bindings;21 package checks and build verification pass. One start,
four GETs,7,321,517 bytes; ticket release/child exit confirmed. Original UI source
restored and disposable workspace inactive. Runtime/Git state unchanged; no retry,
publication, historical payload access or cleanup. Historical broad-hashing exception
remains disclosed and was not repeated. One game and an unreviewed middle provide
no causal, full-game CPU or zGeneral claim.

Next: generated real-loop reproduction of repeated stalled objective admission,
then bounded feasibility/reselection assessment preserving threat/support/stall limits.
Do not spend another match or relax safety merely to remove visible holds.
Review and bindings (local record).


## Requested Fame match — 2026-10-30

Client-reported victory against builtin System at1033, match
`replay-ref-084`;1 Fame Point and displayed rewards claimed. Finished the
session after one native round; no additional PLAY/retry. Selected qualified trial
source was `cc9c4312e3e272723f0eadc474af307970ecc18948887f0995eeb99242d9381a`;
Fame uploaded account code version53. Original source restored; workspace inactive.

One metadata GET(10,910 bytes) validated identity, own version53 and duration.
System has no displayed/code version, so the original log gate was unmet; no logs
were read. A metadata-only wrapper then failed an unsupported numeric winner-index
assumption. Failure retained; victory is UI-observed, not independently mapped from
that numeric field. No emitted-build, gameplay-safety or CPU qualification claimed.
Ticket release and child exit confirmed. Runtime/Git/parked state preserved; only
bounded checks, no historical payload reads or repeated suites. The prior stalled
objective development task remains pending; this match does not establish a fix.
Receipt and limitations (local record).


## Guarded-territory deadlock reproduced — 2026-10-30

36 new actual-loop generated checks pass. Two existing policies combine to stop
progress: distant staging cannot take a safe, supported goalward step, while all
unowned flags are guarded, leaving ordinary cooldown travel without a safe target.
Eight symmetric plain-terrain worlds reproduce700 explicit holds across50 ticks,
seven identical admissions and six three-stall releases, with all14 positions
unchanged. No failed movement calls are required.

Moving one enemy one cell farther permits staging progress; opening one low-value
flag restores cooldown movement. A sparse-guard control does move on release and
is explicitly distinguished. This establishes a generated mechanism, not the exact
live map cause or a proven fix. Runtime/build/Git remain unchanged; no match or
activation. The earlier869 generated qualification is reused by110 exact bindings.
Next is bounded safe staging-destination assessment, preserving threat/support and
work/timer limits, rather than another unchanged client test or longer deadlines.
[Tests](../tests/unit/group-staged-readmission.test.js) · Evidence (local record).

## Staged approach candidate — 2026-10-30

The generated stationary group now has a test-only safe approach candidate. Across
all eight symmetries it supplies182 member moves, reduces objective range71→47,
and releases at the unchanged tick50 deadline. It retains enemy clearance,
independent healer support, occupancy and work ceilings.37 candidate checks and
36 preserved production reproduction checks pass; runtime remains unchanged.
The first approach variants stalled and are not presented as fixes. This candidate
demonstrates useful displacement, not capture, victory or Arena CPU acceptance.

Next: integrate the qualified candidate behind the existing default-off detour
switch, qualify actual runtime callers/diagnostics and update the replay auditor
before any fresh trial. The current client runtime does not contain this candidate.
[Candidate contract](architecture/flag-raid-2026-10-28.md#safe-staged-approach--generated-candidate-2026-10-30).

## Staged integration and rated result — 2026-10-30

The preceding integration task is complete and inactive:942 generated checks,
67 audit checks,10 opponent-binding checks and build/check passed. One rated game
won against **Geodafence v5 at1624**, rating376→384, own server code54. The emitted
trial build and200 selected ticks matched their pins.

**Live acceptance failed:** eight ordinary-detour steps violated the8-cell travel
buffer (margin7); their pressure withdrawals followed. Tail/healing checks passed,
selected CPU peaked62.27/100ms. Staged approach was unexercised in these windows.
The win is not evidence that the new staging branch works or beats zGeneral.
Original source and disposable inactive runtime restored; one-match budget closed.
Uploaded server code54 remains; restoring the source folder is not a server rollback.

Next: reproduce the exact threat-margin violation, including accessor-backed enemy
coordinates, and correct only the demonstrated cause before any further client
qualification. Keep the rejected audit intact and the safety margin unchanged.
[Integration and evidence limits](architecture/flag-raid-2026-10-28.md#safe-staged-approach--inactive-integration-and-rated-review-2026-10-30).

## Threat-coordinate correction — 2026-10-30

The detour classifier now copies enemy `x`/`y` explicitly. Object spread lost
prototype-backed positions and could admit margin7 steps against the required8.
19 regressions fail before/pass after; all961 affected generated checks and
build/check pass. Actual loop cases cover all four retained summary geometries.
No safety rule, work ceiling, timer or movement pass changed.

The correction remains inactive and has not run in Arena. Previous live rejection,
server code54, original source selection and parked work remain unchanged.
Next: one fresh bounded client qualification of the corrected build, with an
independent buffer audit; no match was started during this correction.
[Correction and evidence limits](architecture/flag-raid-2026-10-28.md#enemy-threat-coordinates--inactive-correction-2026-10-30).
