# Replay storage M2h: fixture-only exact-score retirement

Date: 2026-10-07. Published baseline:
`a14cac014b1c7ec7db50250699437917cb6d5036`.
Status: **Bounded synthetic qualification passed; independent review pending.**
The original three resource failures remain retained. The implementation is
unstaged and requires independent review and separate publication authorization.
Authority is the
unchanged [reviewed plan](replay-storage-v3-m2h-plan-2026-10-07.md),
[ADR 0006](../decisions/0006-replay-storage-v3.md#review-and-lifecycle-contracts),
[score retention](replay-evidence-contract.md#replay-score-source-retention) and
the [retention diagram](../diagrams/replay-score-retention.puml).

## Implementation boundary

[retireFixtureScore](../../tools/replay-score-retirement-fixture.js) accepts only
root, numeric schemaVersion, replayId and fingerprint as own data properties.
It lazily opens an existing marked direct temporary fixture root, using schema-1
storage or schema-2 catalog evidence access. No production dispatcher imports it.
Completion remains a caller assertion; M2g completion neither requests retirement
nor verifies artifacts. Existing v2 APIs/CLI and M2f/M2g interfaces are unchanged.

One owner-locked writer validates current/tombstone exclusivity, original/indexed
identities, collection presence, output ownership, every review and the complete
selected record/reviewer artifact namespace. Checkpoint-only reviewer pagination
reuses M2g. New retirement facts and enumerated inventory sections use indexed
keysets; unknown property bodies and reviews.value are not hydrated. Canonical
orphan review owners, foreign intents naming selected files, cross-kind ownership,
malformed dependencies and incomplete/divergent resumable intents reject.

Admission retains the reviewed 1,000-reviewer, 128-file, 8,192-row and 128 MiB
selected-byte caps. Facts, pages, composite rows, cumulative copied metadata,
artifact vector and result limits remain 16 KiB, 1 MiB, 64 KiB, 8 MiB, 1 MiB and
4 KiB. The internal factory exposes no arbitrary SQL/deletion callback through
the fixture interface. No schema, index, payload-format or dependency changes.

Retirement requires done or a complete matching retiring intent and a nonempty,
fully examined/completed reviewer set. Absent/null/empty examination or completion
reject; non-ISO strings and constructor tasks remain admitted. ClaimedAt can be
absent/null/empty. Unsupported checkpoint representations reject explicitly;
this is not universal invalid-input parity with v2. Retired-only retries validate
the canonical tombstone and presence without enumerating reviewers or files.

Selected artifacts are checked under the lock with single-link regular-file,
safe-component, O_NOFOLLOW, bounded size/hash and pathname-identity checks. A fresh
call verifies every selected file before committing retiring plus the complete
cleanup intent. Each pending file is reverified, unlinked and its directory synced
before its own deleted checkpoint commits. Missing fresh evidence rejects;
absence after matching durable intent is checkpointed only after directory sync.
Deleted-path reappearance rejects. No directory cleanup or unrelated file access.

Finalization deletes exactly the inventoried selected operational rows with
bounded leaf-first payload deletion, and atomically inserts sourceType/replayId/
fingerprint originals at ordinals 0/1/2. It transfers the record ordinal, retains
scoreRecords presence and updates retiredScoreSources presence at its exact
existing or checked append ordinal. All unrelated metadata, references, artifact
bytes, provenance, maps, associations, tombstone extensions and C1 history remain
outside the mutation. C1 references resolve retired without C2 events.

Fresh F-file retirement uses F+2 generation increments; resume uses pending+1;
terminal retry uses zero. Required generation/ordinal headroom is checked before
destructive work, including status/presence allocation only when required.
Transactions remain short and synchronous. Pre-commit failures roll back that
transaction, not earlier committed progress or filesystem effects. Post-commit
cleanup failure may reject with committed state intact; terminal retry is a no-op.
After every suspension, lifetime and exact expected generation are revalidated:
even another transaction through the same low-level writer invalidates captured
inventory before another unlink/finalization. The owner lock alone cannot exclude
such same-callback interleaving.

Shared hash, bounded descriptor read, directory sync and exclusive owner-file
write paths preserve primary errors, including null, over close failures. Owner
setup is inside the cleanup guard. Independent rollback/database/lock/owner-file/
owner-handle cleanup attempts preserve the first error. Verification establishes
size/digest mismatch before descriptor close. Injected failures are generally
after real close/unlink/rollback; they are not arbitrary OS-failure guarantees.

Already-acquired snapshots retain old metadata and pinned file readability after
unlink. Pending-intent snapshots reject, and later views resolve retirement.
Explicit cold/hot-journal recovery retains the existing owner-lock contract,
logical state, generation and user_version=12345. No recovery policy change.

## Independent frozen expectations

Before implementation/test edits, eleven unmodified source/package blobs and
their dependency closure were exported from BASE to
`/tmp/pain-gain-m2h-qualification-MrqXru/published/`. Every Git blob ID and SHA-256
was verified. Retained freeze.mjs imports v2 cleanupScoreSource only from that
export and uses explicit synthetic roots. The
[frozen oracle](../../tests/fixtures/replay-score-retirement-m2h-oracle.json)
contains 86 scenarios, two calls each, for both source kinds, plus 18 deterministic
resource-group schedules. Original/per-call manifests and artifact inventories
remain under the retained frozen/ directory.

Functional clocks use 2026-10-07T00:02:00.000Z + q seconds; resource schedules use
00:01:00.000Z + q seconds. Twelve original selected artifacts, twelve distinct
50 MiB unrelated payloads and 125 extra-artifact hashes are frozen. Separately,
freeze-phases.mjs used the unmodified export and the plan's pure expected-state
transform to freeze seven logical phases for both schemas/source kinds. The
[expected-state transform](../../tests/fixtures/replay-score-retirement-m2h-expected.js)
was copied unchanged, not derived from the candidate.

Oracle SHA-256:
`e2aa9af560d583646c51466bfeb52b5dc3a50ec2fb66c8f4c4a5fd1c3be5e8ce`.
Transform SHA-256:
`79404ca6f2d0d11ef09bc50d986cd9077ca8d6bd80061fbd7ebceb8da4b5d6a1`.
Complete exported bytes, generators, manifests and phase controls are retained
in `/tmp/pain-gain-m2h-qualification-MrqXru/`. Storage ordinals, complete sidecar
intents, generation and multi-commit progress are explicit v3 controls, not
fabricated v2 parity. No frozen expectation or prescribed budget was changed.

## Initial qualification: retained unqualified evidence

The complete normal-concurrency `npm test` finished with **1,629/1,632 passing**,
three failures, zero skips and zero cancellations in 677.787 seconds. All three
failures are M2h resource gates, not functional assertions. The 613 new M2h
functional/control tests and all 1,001 pre-existing repository tests passed;
15 of 18 M2h resource groups passed. This is a failed full-suite qualification,
not a successful suite with exceptions.

`npm run check` passed in 1.608 seconds. An additional isolated copied-tool v2
score-cleanup CLI check passed four fresh/terminal calls across both source kinds
with SQLite disabled, matching frozen published-v2 results and full manifests.
Final affected-core passed 404/404 in 346.934 seconds; focused lifecycle/analyzer/
isolation regressions passed 465/465 in 328.639 seconds. These freshly exercised
the existing affected M1/C1/M2a-M2g gates, including shared verification, snapshots,
review/completion, score retention and log cleanup. No historical gate was used
in place of a required new execution. Earlier preliminary passes remain separate.

The final affected-core/focused/full/check/CLI runs share an unchanged 118-path source/test/package
snapshot, ordered JSON SHA-256
`df69dae7f303de0b06ea75833692692637df7cb2ea45359726afe54e205b8a2f`.
Environment: native Node v24.19.0, SQLite 3.53.3, macOS arm64, declared local APFS;
NODE_OPTIONS unset. The full command was `npm test`, without a concurrency override.
These bytes and the original twenty-path candidate were archived before the
subsequent harness-only changes described below.
Exact expanded commands, exits, complete stdout/stderr hashes, per-run snapshots,
resource process receipts, counters, query plans and retained roots are recorded
in the machine-readable receipt. Reporting scripts are also retained and hashed.

### Required resource failures

| Schema / reviewers / files | Phase | Measured failure |
| --- | --- | --- |
| 1 / 1 / 128 | Generation | 60.013 s, exceeding 60 s; TERM, reaped |
| 1 / 128 / 128 | Generation | 60.006 s, exceeding 60 s; TERM, reaped |
| 1 / 1,000 / 128 | Preservation | Parent observed 257.53125 MiB RSS, exceeding 256 MiB; TERM, reaped |

The respective retained receipt directories under the canonical temporary root
are pain-gain-m2h-gate-TasAb9, pain-gain-m2h-gate-rSC3B8 and
pain-gain-m2h-gate-IEhzNP. Their complete absolute paths, process exits, bounded
outputs and interrupted fixture roots are in the
[unqualified machine-readable receipt](replay-storage-v3-m2h-run-2026-10-07.json).
No failed resource gate was rerun on unchanged code to obtain a pass. No ceiling,
workload, clock, expected result, durability step or shutdown rule was relaxed.

All 18 groups allocated their prescribed two stores. Two generation failures
prevented their operation/preservation phases. Sixteen operation phases completed
192 calls: 64 retirements, 128 terminal no-ops, 2,440 mutation commits and 2,312
file checkpoints/unlinks. Those calls transferred 12,937,984 selected verification
bytes in 9,376 reads with 4,624 selected opens. Corresponding 10/1,000-record
counters matched, with zero corpus scans/unrelated payload access and no artifact
content writes. Maxima were 2,522 SQL API calls, 2,530 individual statements,
5,873 returned rows and 5,798 mutation-affected rows. The receipt distinguishes
read-only validation commits, direct/cascade changes and selected verification
from metadata access. These are **partial final-run measurements**, not the
required successful 216-call/3,480-commit/3,336-checkpoint qualification.

An earlier development run completed all 18 groups and the entire prescribed
schedule, peaking at 240.016 MiB. It predates final generation revalidation and
does not qualify the current bytes or excuse the full-suite failures. Its stores
and logs remain separate; no successful subsets were pooled.

The unchanged supervisor used 192 MiB old-space, 256 MiB RSS and 60/30/60-second
phase ceilings, bounded output, TERM plus two-second/KILL plus three-second
reap handling. The failed processes were reaped; grace did not convert failures
to passes. The resource failures block qualification. Generation exceeded its
deadline under full-suite concurrency; a definitive timing cause has not been
established. Preservation's frozen transform clones complete logical state per
checkpoint, a plausible allocation contributor, not a measured heap diagnosis.
Optimizing this while preserving the exact frozen expectations, fixture recipe
and limits was the next task. No successful qualification claim follows from
this initial run.

## Harness optimization and fresh qualification

The immutable original receipt remains at
[replay-storage-v3-m2h-run-2026-10-07.json](replay-storage-v3-m2h-run-2026-10-07.json),
SHA-256 `9b9eeb3feb80902301cccbc3b6f51ea641e31c98827902815c4e4240f5b6f340`.
The complete original twenty-path bytes are retained in
`/tmp/pain-gain-m2h-qualification-MrqXru/pre-optimization-candidate.tar`, SHA-256
`1c49bc5e546dc62b8772a35ffac795c02803c7d4a63406fcf581699533eae4c5`.
All archived paths were verified against the original receipt, including files
subsequently moved. No failed logs, stores or historical receipt were replaced.

The frozen full expected-state simulation cloned the entire logical store F+2
times per retirement. A read-only diagnostic evaluated all 72 retirements over
the retained 36-store recipe: 3,480 clones took 9.683 seconds of evaluation; an
equivalent 72-clone evaluation took 0.251 seconds. Every table/value and original
input hash matched. This is a diagnostic, not a resource-gate pass.

The optimized test helper still invokes the unchanged frozen finalization
transform. Preparation/checkpoints only change selected operational rows that
finalization removes; their only surviving effect is F+1 generation increments.
The helper accounts for those increments and rejects use on non-fresh inputs.
It changes no expected value, original oracle byte or prescribed transition.
Fault/phase tests continue to use the complete frozen transitions. A permanent
equivalence control covers both source kinds with 1,000 reviewers, 3/8/128 files,
absent status/presence properties and maximum ordinals. The diagnostic on
the previously failing preservation data used 129.953 MiB RSS under unchanged
ceilings; it does not replace that failed gate.

M2h cases now register under one
[feature entry point](../../tests/unit/replay-score-retirement.test.js), matching
M2f/M2g's existing organization. The six case modules are under tests/fixtures;
none are skipped or duplicated. This avoids six new feature processes competing
for fixture publication at once. Repository-wide file concurrency remains the
normal package-script default, with no override, delay, global gate lock or
fixture cache. All explicit competing-process tests retain their latches. Every
resource group still starts fresh and performs the same complete recipe, calls,
SQL/row/byte checks and supervised phases. No work is moved outside a phase.

The fresh complete normal-concurrency `npm test` passed **1,633/1,633** tests,
zero failures, skips or cancellations, in 859.547 seconds. This includes all
1,001 pre-existing tests, 614 M2h functional/control tests and all 18 M2h resource
groups. It is a single successful full run, not pooled successful subsets.
The additional M2h control proves the optimized expectation evaluator agrees
with the unchanged full frozen transform.

All 36 fresh stores and 54 supervised phases passed: **216 calls, 72 retirements,
144 terminal no-ops, 3,480 mutation commits and 3,336 file checkpoints/unlinks**.
Corresponding 10/1,000-record counters matched exactly. Selected verification
transferred 16,060,512 bytes in 13,488 reads with 6,672 artifact opens; corpus
scans, unrelated payload access and artifact content writes were zero. Maxima
were 2,522 SQL API calls, 2,530 individual statements, 5,873 returned rows and
5,798 mutation-affected rows. Each call passed its unchanged R/Q/F-dependent
limits; these global maxima are not replacements for those per-call limits.

Peak observed worker/parent-sampled RSS was 224,477,184 bytes (214.078125 MiB),
below 256 MiB, with 192 MiB old-space unchanged. Maximum spawn-through-pipe-close
phase times were 17.197 seconds generation, 3.972 seconds operations and 0.798
seconds preservation against 60/30/60-second deadlines. All children exited
successfully and were reaped. Complete logical/file preservation comparisons
passed, including the distinct 600 MiB unrelated payload set in every store.

Fresh affected-core passed 404/404 in 348.360 seconds; focused lifecycle/analyzer/
isolation tests passed 465/465 in 313.191 seconds. `npm run check` passed in 1.390
seconds, and the isolated copied-tool v2 CLI check passed in 0.856 seconds.
The affected-core/focused/full/check/CLI runs share the 119-path source/test/package snapshot,
ordered JSON SHA-256
`ca76486c130a0cc9a7edb88ac661c327b9b169918ae4666e94293c9248df741d`.
All before/after snapshots and current tested bytes match. The fresh targeted
runs and full suite execute the affected existing storage/catalog/lifecycle,
M2f/M2g, analyzer/snapshot/isolation regressions and their existing gates; no
historical pass substitutes for a required final-byte execution.
The original unqualified results remain separate and cannot be pooled with this
run. Complete final commands, log hashes, counters, phase receipts, fixture roots
and byte correspondence are in the separately named
[qualified receipt](replay-storage-v3-m2h-qualified-run-2026-10-07.json).

## Retained development evidence

Every run has an exclusive receipt and complete stdout/stderr under the retained
qualification directory. Test diagnostics identify retained synthetic fixture
roots, including every interrupted/failing store. No failed gate was erased or
converted to a pass by retrying its store. Historical receipts/oracles are intact.

Retained failures and corrections:

- development-oracle: four test setups attempted claim through a core setter
  that intentionally prohibits it. Corrected malformed-fixture construction;
  the core restriction and frozen expectations were not changed.
- development-resource: instrumentation misclassified SQLite's constant-row
  runtime-version query as a corpus scan. Only SCAN CONSTANT ROW is excluded.
- development-resource-corrected: selected sidecar ancestor directories were
  misclassified as unrelated payloads. They are now counted as metadata.
- development-resource-path-accounting: read-only open-validation COMMIT was
  counted as a mutation. Read-only and mutating counters are now separate.
- development-measure-smoke: the diagnostic recomputed inventory after its own
  first retirement. The corrected diagnostic captures selected paths before it.
- development-concurrency: the populated C1 fixture omitted its required replay
  identity registration. The fixture was corrected, not the C1 contract.
- baseline-hash-regression: the unmodified export demonstrably masked primary
  null with a descriptor-close error. The identical candidate regression passed.
- development-boundaries: shrink injection faulted its own truncation handle;
  the correction targets only the verification handle's close.
- interleaved-writer-regression-before: all four schema/source controls exposed
  stale inventory after a same-writer transaction. Generation revalidation fixed
  it; the unchanged assertions pass in interleaved-writer-regression-after.
- final-affected-core (an unsuccessful, superseded attempt): four tied-tombstone
  fixture controls lacked the same-fingerprint log's required map association;
  four aggregate fault workers exceeded 30 seconds under concurrency. The fixture
  association was corrected. The same 22 faults per schema/source now run in
  file/body/recovery groups with unchanged 30-second worker timeouts and explicit
  total counts. No case, resource workload or ceiling was removed or relaxed.
  development-tied-tombstone-diagnostic retains the isolated setup failure too.
- final-full: the two generation-deadline and one preservation-RSS failures
  remain recorded against the original 118-path snapshot. Harness optimization
  was followed by the separate optimized-final-full 119-path qualification;
  the original failed run remains failed and its bytes remain archived.

Receipts marked correspondence false include development-time source/test changes
and are not evidence for final bytes. Even a run named final is not qualification
unless its exit, assertions and exact before/after snapshot all pass.

## Exact candidate scope and preservation

The implementation/qualification candidate contains exactly twenty-two paths:

1. package.json
2. tools/replay-store.js
3. tools/replay-store-retirement.js
4. tools/replay-score-retirement-fixture.js
5. tests/fixtures/replay-score-retirement-m2h-expected.js
6. tests/fixtures/replay-score-retirement-m2h-faults.js
7. tests/fixtures/replay-score-retirement-m2h-helpers.js
8. tests/fixtures/replay-score-retirement-m2h-measure.js
9. tests/fixtures/replay-score-retirement-m2h-oracle.json
10. tests/fixtures/replay-score-retirement-m2h-racer.js
11. tests/fixtures/replay-score-retirement-m2h-restart.js
12. tests/fixtures/replay-score-retirement-m2h-worker.js
13. tests/fixtures/replay-score-retirement-boundaries.cases.js
14. tests/fixtures/replay-score-retirement-concurrency.cases.js
15. tests/fixtures/replay-score-retirement-controls.cases.js
16. tests/fixtures/replay-score-retirement-fixture.cases.js
17. tests/fixtures/replay-score-retirement-recovery.cases.js
18. tests/fixtures/replay-score-retirement-resource.cases.js
19. tests/unit/replay-score-retirement.test.js
20. docs/architecture/replay-storage-v3-m2h-2026-10-07.md
21. docs/architecture/replay-storage-v3-m2h-run-2026-10-07.json
22. docs/architecture/replay-storage-v3-m2h-qualified-run-2026-10-07.json

The pre-existing reviewed plan is unchanged, SHA-256
`249ad0c9b817aa23391f0d0ad8ff274e35f46d65f651fa7cc3a4be9511df682e`.
It is excluded from the implementation candidate; publication requires separate
scope authorization. The unrelated prompt/analyze_logs.md deletion is excluded.
Nothing is staged, committed or pushed.

Preservation compares HEAD/refs/index, both worktree registrations/heads/statuses
and protected hashes, and all pre-existing protected bytes outside package.json
and tools/replay-store.js. Production evidence, replay_logs, caches and dependencies
are excluded from hashing. No production evidence, Arena operation or activation
is part of this task.
Final preservation checks confirmed unchanged HEAD/main/origin refs, an empty
index, unchanged plan and prompt deletion, and exact preservation of both trial
worktrees' heads, statuses and protected bytes. The only pre-existing protected
file changes are the authorized package.json and tools/replay-store.js edits.

This work addresses bounded synthetic exact-score retirement only, not full M2,
production readiness, power-loss assurance or resolution of SQLite timing
uncertainty. Log completion, reconciliation, imports, map administration, caches,
historical/scout wiring, production dispatch, broader v2 integration, C2, M3 and
M4 remain excluded.
