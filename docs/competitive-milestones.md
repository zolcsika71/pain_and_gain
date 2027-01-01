# Competitive development milestones

## Local baseline · 1 January 2027

The [permanent baseline](project-status.md) is qualified for local work.
The December integration receipt covers 10,549 JavaScript cases. A separate
64-check Python suite covers both diagnostic profiles. Healer Approach
Safety Cycle 1 closed with a NO-GO. Its only positive observation measured
weapon reach, and two timing gates failed. The candidate stays archived.

**Offline diagnostic review passed** for
`451ae1694e49a0344ac59ab0e1fdb616fe0e90cae9f1c5feba147dbff4722ffb`.
The [auditor](architecture/arena-evaluation-workflow.md#ordinary-diagnostic-build-binding)
passed the historical binding, generated three-window review and 600
snapshot projections from six older recordings. No current native recording
was qualified. The next gameplay decision is to select one new hypothesis
for a bounded offline evaluation. Calibration and its tooling remain parked.

Synchronization, publication and native calibration remain on HOLD.
The dated milestones and trial directions below are historical. They do
not reopen a candidate or spend the supervised attempt.

Objective: improve match results against named opponents through changes traceable to a specific gameplay decision. This roadmap tracks competitive outcomes alongside the existing engineering milestones M1–M2h.

| Milestone | Status as of 2026-12-01 | Evidence required to close |
| --- | --- | --- |
| 1. Establish the high-value flag decision baseline | Complete for audited cases | Frozen command 152 reproduces the final decision reversal. The native audit verifies two fresh admissions and sampled ordinary CPU. |
| 2. Select one decision worth changing | Complete, Odiodin v7 command 39 | Identify a retained native loss by build, match and command. Record the actual decision, observed cost, one feasible alternative, and one measurable gameplay outcome. Confirm the latest closeout leaves the opportunity open. |
| 3. Qualify one change offline | Complete for the zGeneral v45 command-164 support guard through modeled observation 165. Odiodin scout yield parked. | Reproduce the baseline command on recorded inputs, test the alternative on the same state, quantify its modeled effect, and verify a control where both arms should agree. Run the applicable regression checks. |
| 4. Observe the change in native play | Parked for the zGeneral v45 assault support guard pending evidence of the unfiltered move. | Pair the unfiltered winner with the issued move or explicit hold on the same inputs. Verify actual movement, flag progress and assault continuity with the original deadline in consecutive native observations. Report sampled ordinary CPU. An unexercised diagnostic is inconclusive. |
| 5. Demonstrate repeatable competitive benefit | Conditional on attributable native evidence | Set build IDs, opponent versions, build order, sample budget, win threshold, per-opponent criteria and stop conditions before the authorized comparison. Report wins, the gameplay metric and CPU against those criteria. |
| 6. Decide whether to adopt | Conditional on comparison evidence | Record adopt, hold or retire with evidence. For adoption, verify the release build and identify a tested rollback target. |

## Parked assault support guard · December 2026

Milestone 4 is parked for the zGeneral v45 assault support guard. Milestone 3 passed offline through modeled observation 165, where the original assault stayed in assembly with deadline 201. The `df1abffd` native diagnostic in match `replay-ref-027` found no assault or regroup marker in commands 1–150, 151–400 or 1842–1891. The collector records the issued move or hold and leaves the winning ordinary destination with only the guard bypassed unknown. Command-164 offline receipt (local record) · Native closeout (local record)

Reopen Milestone 4 only when a decision-time trace or verified same-input replay can recover that unfiltered winner and pair it with the issued move or explicit hold. Consecutive native observations must establish the actual movement or lack of displacement, progress toward the assigned flag, and whether the same assault stayed in assembly with its original deadline. Include sampled ordinary Arena CPU in any future verdict. A fresh diagnostic requires separate authorization.

Odiodin v7's conflict-only scout yield remains parked with its historical `moveTo` first step unresolved.

## Milestone 3 selection — zGeneral v45 command 164

Native defeat `replay-ref-026` ran build `b97eb6106e8bc1d2e2d18fb1950e987650b2321f08f53f2275a3bdfcdc10af79` against zGeneral v45. At command 164, quiet ordinary travel issued `move` for `ranged_3` from `(67,27)` to `(68,28)` toward the enemy's three-point ranged reduction B. The before-action inputs were the active assault membership, the armed outsider's position and MOVE parts, `healer_3` at `(67,31)`, and its already prepared hold. The ordinary planner had the exact adjacent destination before execution. That step reduced the healer's distance to the outsider from 4 to 3. Observation 165 confirmed the arrival and the assembly ended as `capability-or-support` before its deadline at 201. The members were still healthy. Native strategy review (local record) · Bound observations (local record)

Test the retained guard that keeps an outsider's ordinary destination outside range 3 of both the healer's current and proposed cells. A hold at `(67,27)` is feasible on the recorded state if the filter leaves no legal step. It keeps `ranged_3` at range 4 and may delay its flag approach. Keep emergency movement priority, closure, deadline and the single-attempt rule. Measure whether the assault remains in assembly at observation 165 with deadline 201 under supplied moves. The observed baseline finished at 165. As a control, a legal ordinary step outside range 3 of both healer cells should yield identical movement decisions in both arms. Retained guard review (local record)

The successor `df1abffd` passed exact-source qualification on generated inputs. Its later native diagnostic closed with the guard unexercised in the audited windows. Generated qualification (local record) · Native closeout (local record)

### Offline verdict

Both frozen builds reproduced 6,846 decisions and 1,812 calls through command 163 and entered 164 with identical reconstructed raid-planner state. The only command-164 action difference was `ranged_3`'s step. The baseline took `(68,28)`, reaching healer range 3 and reducing its Chebyshev flag distance from 22 to 21. Observation 165 showed `finished / capability-or-support`. The successor issued a direct east step to `(68,27)`. The modeled landing leaves healer range at 4 and flag distance at 22. The five original members remain `active / assemble` at 165 with their original start at 153 and deadline 201.

The model supplies all other recorded arrivals and holds with the same HP, fatigue and flag ownership. The successor destination is vacant plain terrain outside enemy weapon reach. The original assault also remains in assembly if only that step fails to land. Scout path responses use recorded issued steps with reconstructed unused suffixes. A second legal suffix gives the same verdict. The command-163 control passed with both builds issuing the legal step to `(67,27)` at range 4 of both healer cells. All 22 retained guard predicate checks passed on rerun. The emergency movement, closure and single-attempt rules were preserved. Contact, capture, income, competitive effects and candidate Arena CPU remain unresolved. Zero Arena Tests started. Bound receipt (local record) · Reproduction (local record)

## Milestones 2 and 3 — Odiodin v7 command 39

Milestone 2 selected the scout/healer movement conflict in native defeat `replay-ref-102`, build `79790451f2c07eebd62902ffb77d5b7618fdd97ef5a9d9d93a2314a70e74e094`. From `(48,47)`, `scout_1` called `moveTo` on the vulnerability flag at `(49,49)`. From that flag cell, `healer_3` called `moveTo(48,48)` for its sole qualifying retreat and scheduled a ranged heal on `ranged_4`. Observation 40 showed the scout on `(48,48)` and the healer still on the flag within reach of three enemy weapons. The selected alternative holds the scout for one command and gives the healer a direct northwest step to the retreat tile. Match identity (local record) · Decision comparison (local record) · Occupancy audit (local record)

Milestone 3 reproduced 1,638 decisions and 550 API calls through command 39 on the isolated frozen build from commit `2d9813c087ffe6bdbfdb39eb77512a71892b7cba`. A read-only trace reproduced the same actions. Before issuing movement, the healer's retreat was an exact tile, and the scout's ordinary `flag-fallback` passed only the score flag to `moveTo`. Both `(48,48)` and `(49,48)` were vacant plain steps that reduced the scout's flag distance. The frozen path provides no first-step query or reservation for ordinary `moveTo`. Observation 40 supplies the scout's actual arrival after the decision. The retained prototype used adjacency and flag progress as a proxy for conflict. Its archive screen found no independent trigger. Qualification stopped at the missing decision-time first cell, before candidate implementation, default-off parity, the nonconflicting control or candidate regressions. Frozen baseline receipt (local record) · Pre-call trace (local record) · Archive screen (local record)

The offline metric is next-observation weapon reach at the healer. The baseline was 3. The retained model gives 0 if the healer reaches `(48,48)` and the other actors follow their recorded movements. That endpoint preserves `ranged_4` within ranged-heal distance, changing the range from 2 to 3. The scout would forgo its observed step toward the flag from distance 2 to 1. HP saved and alternative capture timing remain unresolved. Decision comparison (local record)

The source check is complete and the conflict-only scout yield is parked. The Arena API and installed typings supply a destination and status for `moveTo`, plus separate path queries. The match-specific engine implementation and any per-creep path state consulted at command 39 remain unavailable. No supported pre-call source establishes the scout's historical first cell. [Arena API contract](architecture/screeps-arena-api.md#creepmovetotarget-opts) · Match identity (local record)

## Evidence and parked work

- Frozen `b65b28fc` reproduced all 160 generated frames. At command 152, projected capture raised the strength threshold from 111 to 133.5 against 128 outgoing damage. Bypassing only that rejection admitted the same north flag and quartet. This establishes offline decision attribution.
- In native match `replay-ref-025`, commands 1 and 35 admitted with zero assessed opposition. Native evidence of a reversal and competitive benefit is still missing. The eight-Test high-value comparison is parked.
- The staged-clock diagnostic for `d8af8165` closed inconclusive. The ordinary flag-raid and first-loss reviews are closed. Command-44 movement has no assigned follow-up, heal-part protection is parked and off by default, and Cycle 2 remains at pilot status.
- The November 4 mixed-clock handoff for `351b7279` and `be08e531` is superseded. The native pilot found zero active mixed commands across 1,825 preterminal commands. The December 1 paired-recruitment review closed after all candidate pairs failed melee eligibility. [Mixed-clock closeout](architecture/flag-raid-2026-10-28.md#mixed-clock-native-pilot-closeout--2026-11-30)

## Milestone 2 evidence review — 2026-12-01

The attack reduction A lead is closed. In the native loss `replay-ref-025` on `b65b28fc` against temik911 v207, command 206 sent the quartet toward the vulnerability flag and command 220 withdrew under travel pressure. Attack reduction A had already flipped by observation 206, dropping friendly income from 7 to 4 points per tick. It stayed enemy-owned for 41 consecutive observations before friendly recapture at 247.

The recorded state rules out retargeting the ordinary quartet to attack reduction A at command 206 on strength alone. The flag was occupied and guarded. Even the strongest ordinary quartet could put out at most 198 nominal damage, below the strict threshold of at least 675 from nearby opposition alone. The follow-up found no supported earlier defense or recapture. Native receipt (local record) · Audited middle window (local record)

The [first-loss amendment](decisions/0003-replay-informed-strategy-proposals.md#first-loss-review-amendment--2026-11-30) closes command-44 movement and parks heal-part protection. The staged-clock receipt (local record) records zero qualifying staged admissions. The Cycle 2 pilot (local record) leaves HP attribution inconclusive.

Update the status and evidence reference when a milestone is resolved. A roadmap entry supplies a goal; existing trial and release authorization still applies.

For opponent wins, Season 4 inventory, and progress toward Advanced, see the [advancement tracker](advancement-tracker.md).

## Offline tactical ranged suppression — 2026-12-19

**NO-GO for a new prioritization rule.** Preserve qualified adaptive build
`c942e786fa0ad554b39f67b7dc2011b2bb0f90631111a3da8d27f0885fe97e76`.
The baseline replay reproduced 712 useful HP at tick 43, 140 at command 72,
and 78,127.2 across 15 matches / 2,091 ticks with all nine projected eliminations.
An expanded offline screen covered 308 matches / 97,246 ticks and 10,444 legal
single-shot alternatives. Of 1,846 possible capability gains, 1,836 have reachable
enemy healing and every gain remains dependent on unrecorded body order. None
qualifies a deterministic improvement from the recorded decision inputs.
Runtime and production tests remain byte-identical; 200 focused and 14 analysis
checks passed. Zero Arena matches or external automation changes occurred.
Evidence and qualification limits (local record)
· Reproduction and rollback (local record)

Next, recover ordered decision-time body/part HP and match-bound resolution
evidence for `replay-ref-103` tick 125 before proposing a threshold
priority rule. Its healer-free alternate preserves 66 useful HP and may disable
one ranged part earlier (0–6 enemy damage/turn); persistent advantage remains
unproved. Additional aggregate logs do not resolve that uncertainty.
