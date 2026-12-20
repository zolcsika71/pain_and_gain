# Offline gameplay trials — 2026-11-23

These are historical offline decisions. The historical trial payloads,
source snapshots, scripts, scratch patches and receipts remain in local
recovery storage. The records below identify them by purpose.
The [consolidation checkpoint](worktree-consolidation-2026-12-19.md) records the
current qualified runtime and supersedes these early full-suite limitations.

Worktree branch: `screeps-arena-trial`. Scope: fixed recorded inputs and local
strategy changes. Promotion, deployment and live matches are outside these trials.

The initial reference run used Node v24.22.1 and retained recovery release
`13cb01b463c787774f79d6285dbcf9dec1e52505f74725dd2340b7f56d3b4795`.
It discovered 8,486 tests: 8,485 passed and the M2h qualification file failed
with `EPERM` creating its durable safeguards directory. That same failure is
accepted for these offline comparisons. The qualification code and profile stay
in force. The initial 45 repair paths are separately inventoried by byte hash. Candidate
patches use source revision `ecf4b1bbfef878ec68691cd706c2e8d03ebaffec` as the starting point.

## 01 — Covered self-heal

- Baseline `bddaa76d2c0b68ed3c1e07ed6afe82265039c60e04d31f768ca174d5eec774ec`
- Candidate `5a203226156b28abfaee3a2a9b92d46f4e4a8d2de5e1d6b2da17e6409323f1a4`
- Match `replay-ref-096`, defeat at 76 against MBFishhh v14, tick 39.
  The historical build is `fced5aed1e43b9c264cf3fbb7f437dfd4cf28d9175d4a6cd69b468ce57187933`.
  The [fixed roster and original attempts](healing-capacity-selection-2026-10-10.md#historical-input-and-regression)
  show both original healers self-healing with returns of zero. The current
  baseline issues two direct heals to healer 3 when replayed offline.
- Criterion recorded before source edits: keep both direct heal calls and all
  combat commands, redirect only healer 3 to adjacent ranged 4, and raise
  deficit-capped scheduled capacity from 84 to 144 out of 144 nominal.
  Healer 3 retains 72 of 84 modeled HP. Its 12-HP reduction is the tradeoff.
- The ordinary tactics pass allows one redirect when a healthy pure healer's
  self-heal has at most 12 useful HP left after earlier accepted direct
  coverage. Targets must be adjacent injured armed allies. The known neutral
  healing modifier, strict increase, and return-code checks fence the policy.
  The existing raid coordination is separate.
- Offline result: one target changed at tick 39. All combat commands and the
  other nine snapshots were identical. Tick 41 stayed at 102 modeled
  useful HP, the injected rejected-heal control stayed at 72, and the second
  replay `replay-ref-097` tick 43 stayed at 108 with identical commands.
- Validation: 476 focused checks and `npm run check` passed. The full run
  discovered 8,487 tests, with 8,486 passes and the same qualification failure
  (`EPERM`, same directory and call site). The one new regression passed and
  no test was removed or renamed. The initial attempt was interrupted after
  the disabled movement flag adapter failed its isolation test. Reusing the
  validated tactics observation resolved that regression. A rehearsal
  deadline failure in the interrupted attempt passed both standalone and in
  the corrected full run.
- Verdict: **supported offline**. Use this build as the next offline baseline.
- This result measures scheduled capacity capped by observed deficits. A
  native comparison would need the two recipients' next resolved HP and
  functioning parts with contemporaneous incoming attacks and accepted heal
  commands, to see whether the reduced allocation to healer 3 matters.

Preparation (local record) ·
Paired comparison (local record) ·
Comparison program (local record) ·
Production tick comparison (local record) ·
Reproducible candidate patch (local record) ·
Recorded input pins (local record)


Full suite (local record) · Test identity comparison (local record)

## 02 — Adjacent primary ranged mass attack

- Baseline `5a203226156b28abfaee3a2a9b92d46f4e4a8d2de5e1d6b2da17e6409323f1a4`
- Candidate `60f2737b13697295b52a421be729d0aee77cbe4f0d8563c10bbcfd0b527a7ad9`
- Primary match `replay-ref-096`, MBFishhh v14 loss, tick 38.
  The baseline reproduced all three recorded single-target ranged calls.
  Ranged 4 and ranged 5 had adjacent primaries and other hostiles in range.
- Criterion recorded before editing: replace the two adjacent shots, preserve
  each primary's 60 modeled damage, and raise HP-capped damage from 170 to 296.
  Keep other commands. Compare tick 43 as the farther-primary control, and
  Golden Eagle replay `replay-ref-097` tick 40 independently.
- Result: two zero-argument mass calls at the primary tick, with the expected
  170 to 296 modeled damage. Tick 43 retained all commands and 427 damage.
  Golden Eagle tick 40 changed one shot and modeled 370 to 406. Across all
  13 compared snapshots every changed shot retained its primary's modeled
  power. The generated lone-hostile, absent-API and nonordinary controls
  kept single-target shots. The action trace records a verified actor origin.
- Validation: 388 focused checks and `npm run check` passed. The full run
  discovered 8,489 tests, with 8,487 passes and two failures. Both additions
  passed, with no tests removed. Qualification reproduced the same `EPERM`.
  Schema 2 retirement (1,000 reviewers, 128 files) hit its 30-second operations
  deadline after successful fixture generation. The isolated rerun of the
  exact case passed, with operations completing in 7.4 seconds.
- Verdict: **inconclusive at the full-suite gate**. The commanded and modeled
  result passed its offline criteria. The extra full-run failure prevents
  adoption. The exact experimental delta is retained below, and the active
  runtime was restored and byte-compared with the supported cycle 01 build.
- Native question for the queue: in a comparable adjacent exchange, capture
  the mass call's return, the shooter and primary positions at damage
  resolution, and next HP and parts for the primary and splash targets with
  contemporaneous incoming damage and healing. Recorded subsequent positions
  preserve adjacency for both primary shots in the MBFishhh tick-38 window,
  as a sensitivity check. Neither this nor the modeled gain establishes a win.

Predeclared protocol (local record) ·
Paired comparison (local record) ·
Comparison program (local record) ·
Incremental candidate patch (local record) ·
Production tick comparison (local record) ·
Synthetic analyzer checks (local record)


Full suite (local record) · Test identity comparison (local record) · Isolated resource recheck (local record)

## Resource stop

The repository and both test temporary roots use the same volume. After the
resource recheck, it had 12.6 GiB free. The 18 unchanged M2h corpus
gates alone retain at least 21.1 GiB of nonsparse payloads. The
completed candidate suites used about 30–33 GiB each. The next offline action
is to make at least 34 GiB available for a normal full validation run. Retain
the original resource budgets and evidence. No further cycle or live run was
started.

## Cycle 1 resume — 2026-11-25

The active worktree is `screeps-arena-trial`. Source hashing and the generated
build module agree on candidate
`5a203226156b28abfaee3a2a9b92d46f4e4a8d2de5e1d6b2da17e6409323f1a4`.
Reversing the retained Cycle 1 patch in a temporary source copy reconstructs
baseline `bddaa76d2c0b68ed3c1e07ed6afe82265039c60e04d31f768ca174d5eec774ec`.
Both identities were verified before executing their tactical entry points.

The completed Node v24.22.1 baseline is reused. Its retained log records 8,539
passes, zero failures/cancellations/skips/todos and npm exit 0. The log hash and
current branch/build verification are retained in the
verification receipt (local record).

The original the local evidence location directory is
missing. Its preparation, original comparison programs, input pins and loop
receipts could not be recovered from the searched evidence and temporary roots.
This resume reconstructs the documented comparison using the repository's ten
MBFishhh snapshots and the retained Golden Eagle projection. The latter matches
the SHA-256 pin `d23b787672a187449a519900e2bfcd429b25bb898d98d29551c9ba2d8b8bee26`
in the earlier opening-rally audit. The selected tick-43 snapshot and all primary
inputs now have a repository copy with source provenance.

The new comparison freezes recorded rosters, preserves functioning-part counts
with positive sentinel parts, injects API scheduling returns and sums accepted
nominal healing by recipient before capping each total by its observed deficit.
Snapshots remain independent. HP, parts and positions are never advanced.

| Check | Baseline | Candidate | Result |
| --- | --- | --- | --- |
| MBFishhh tick 39 useful scheduled HP | 84 of 144 nominal | 144 of 144 nominal | Declared gain reproduced |
| Tick 39 healer 3 allocation | 84 useful HP | 72 useful HP | Declared 12-HP tradeoff reproduced |
| Tick 39 calls | Two direct heals | Two direct heals, healer 3 targets ranged 4 | Exactly one target changes |
| Combat calls across ticks 36–45 | Reference calls | Identical calls | Preserved |
| Other nine snapshots | Reference calls | Identical calls | Preserved |
| MBFishhh tick 41 useful HP | 102 | 102 | Control preserved |
| Tick 39 first direct heal rejected | 72 | 72, identical calls | Control preserved |
| Golden Eagle tick 43 useful HP | 108 | 108, identical calls | Independent control preserved |

Verdict is **supported offline under the documented Cycle 1 command and capacity
criteria**. The completed full baseline also clears the former test-suite gate.
This resume does not recover the original temporary receipts. A separate
whole-loop probe stops before tactics because the primary fixture lacks terrain
and `localRetreatStep` requests it. Whole-loop reproduction therefore remains
unavailable with these retained inputs. Native benefit still requires the
recipients' next resolved HP and functioning parts with contemporaneous incoming
attacks and accepted healing commands, as specified in the original trial.

The Arena client was left as it was. The active runtime and saved Cycle 2 patch
retain their verified identities. No runtime source edit was needed.
`npm run check` passed on Node v24.22.1. Final evidence hashes and verification
results are recorded in the closeout (local record).

Comparison program (local record) ·
Inputs and source pins (local record) ·
Complete paired results (local record) ·
Verification receipt (local record) ·
Whole-loop probe (local record) ·
Completed baseline log (local record)

## Cycle 2 evaluation — 2026-11-25

Verdict is **pass under the documented offline criteria and the new candidate's
full-suite gate**. The saved patch remains separate from the active Cycle 1
runtime. The Arena client was left as it was.

Verified baseline is
`5a203226156b28abfaee3a2a9b92d46f4e4a8d2de5e1d6b2da17e6409323f1a4`.
Verified candidate is
`60f2737b13697295b52a421be729d0aee77cbe4f0d8563c10bbcfd0b527a7ad9`.
The saved patch SHA-256 is
`1be0e24351de233baa5894558cfbe18955144536da3f62aa5d7aef7d3d99736f`.
Before applying it, all copied project files matched the active baseline by
hash. Its seven changed paths match the patch exactly. Post-suite verification
confirmed the candidate source and all original Cycle 1 files and evidence.

The original temporary protocol, programs and supplementary input selection are
missing. A new comparator reproduces the documented deciding cases using the
ten repository MBFishhh snapshots, ticks 36–45, and the pinned retained Golden
Eagle projection. Both arms use the same frozen input copies. Golden Eagle
ticks 41 and 43 were selected explicitly as additional sensitivity controls;
this resume's thirteen-snapshot selection is recorded independently of the
unavailable original selection. The original 388-check focused selection is
also unavailable. The current focused selection and the complete candidate
suite are retained with their exact commands.

The first changed command within the evaluated primary window is at tick 38.
`pg_player1_ranged_4` at (49,48) changes from
`rangedAttack(pg_player2_ranged_5)` at (49,49) to zero-argument
`rangedMassAttack()`. Ranged 5 also changes at that tick. The baseline reproduces
all three original recorded ranged shots. Each replacement preserves 60 modeled
damage to its original primary.

| Deciding case | Baseline HP-capped damage | Candidate HP-capped damage | Command result |
| --- | ---: | ---: | --- |
| MBFishhh v14, tick 38 | 170 | 296 | Two adjacent shots become mass calls |
| MBFishhh v14, tick 43 | 427 | 427 | All tactical calls identical |
| Golden Eagle v19, tick 40 | 370 | 406 | One shot becomes a mass call |

Across all thirteen selected snapshots, every changed shot preserves its
primary's modeled power. Other tactical calls, including healing, remain
identical. Lone-hostile, absent-API and nonordinary controls retain their original
shots. Emitted mass attempts record the actor's origin. Four synthetic analyzer
controls verify valid origin/part/compatibility evidence and the expected
failures for a wrong origin, missing ranged part and double-ranged command.

Modeling sums damage by target, then caps each target once by its recorded
current HP. It applies recorded flag ownership modifiers and range-one/two/three
mass powers of 10/4/1 per functioning ranged part. API returns are injected zero
values. Recorded HP, body counts and positions are frozen independent inputs.
Native damage, subsequent HP/parts and match benefit remain unknown. Historical
next-tick adjacency is retained only as a sensitivity observation.

Whole-loop probes complete the tick-43 control with identical calls. The
MBFishhh tick-38 and Golden Eagle tick-40 probes stop before tactics when
movement requests missing terrain. Complete whole-loop reproduction of those
two exchanges therefore remains unavailable from the retained rosters.

Validation used Node v24.22.1. All 140 focused checks and `npm run check` passed.
The new full candidate run passed **8,541 tests**, with zero failures,
cancellations, skips or todos and npm exit 0. All eighteen M2h resource gates
passed. The formerly blocking schema-2/1,000-reviewer/128-file case passed, with
operations taking 7,025 ms within the original 30,000-ms deadline. The named
test comparison accounts for checkout paths, retains all prior names and adds
exactly the patch's two tests. Existing test files remain byte-identical to the
copied baseline.

Protocol and input selection (local record) ·
Input copies (local record) ·
Comparison program (local record) ·
Paired results (local record) ·
Analyzer controls (local record) ·
Whole-loop probes (local record) ·
Patch/source verification (local record) ·
Full-suite invocation (local record) ·
Full-suite log (local record) ·
Resource result (local record) ·
Closeout and evidence hashes (local record)
