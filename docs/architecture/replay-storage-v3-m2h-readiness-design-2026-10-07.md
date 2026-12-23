# M2h durable qualification-readiness design

Date: 2026-10-07. Inspected HEAD:
`0a88261fba55e2ce973c82596bb8f44e00a23565`.
Status: **readiness implementation awaiting independent review; M2h remains
unstaged and unqualified.** The user authorized the bounded implementation and
small safeguards only. Qualification and publication are not authorized.

## Authority and evidence status

The [reviewed plan](replay-storage-v3-m2h-plan-2026-10-07.md), especially
lines 403–426, 432–459 and 574–666, remains authoritative. The
[acceptance/retention addendum](replay-storage-v3-m2h-acceptance-retention-2026-10-07.md)
records the user's approved 2026-10-07 decision: fresh evidence may be assessed
independently, with historical evidence loss permanently disclosed. That decision
is settled; no renewed acceptance request is needed. No requirement is waived.

The original receipt's `runs[2]` / `resourceSummary.failures` report 1,629/1,632
passes and three resource failures. The later receipt's `runs[2]` /
`resourceSummary` report a separate 1,633/1,633 run and 54 passing phases. These
are receipt-reported results, not independently established qualification. Neither
receipt qualifies M2h. The implementation report's historical pass/retention
claims must be read with that limitation, not rewritten. Links:
[original receipt](replay-storage-v3-m2h-run-2026-10-07.json),
[later receipt](replay-storage-v3-m2h-qualified-run-2026-10-07.json),
[implementation record](replay-storage-v3-m2h-2026-10-07.md).

The surviving two-schema equivalence correction is at
`tests/fixtures/replay-score-retirement-boundaries.cases.js:17–28`.
The addendum reports 2/2 narrowly targeted passes with local evidence at
`/Users/zoltanka/Library/Application Support/pain-and-gain/qualification/m2h/schema-correction-20261007-Txoq6c/`.
This review did not rerun those tests or reverify that evidence manifest. Those
passes are not qualification. The absent historical runner/generator/supporting
trees remain a disclosed provenance/retention gap; no recovery search is proposed.
Fresh execution cannot reconstruct historical process states or erase failures.

## Evidence boundary and minimum retention controls

Use one opt-in, test-only evidence helper, not a replacement filesystem API or
production retention policy. Its activation is
`PAIN_GAIN_QUALIFICATION_RUN=<canonical exclusive run directory>` plus inherited
`TMPDIR=<run>/tmp`. Normal tests retain their existing disposal behavior. When
activation is present but invalid, fail closed **before fixture creation**; do
not fall back to deletion. Validate the run marker, canonical ancestors, ownership,
explicit fixture/receipt roles and direct child roots. Refuse symlink escapes,
foreign roots and an existing attempt. Never infer ownership from a prefix alone.

At the disposal sites below, retain the original tree in place for every outcome
instead of executing only the whole-fixture disposal call. Keep handle closure,
lock release, error precedence and every assertion unchanged. Register creation
before use, with command/test/worker identity and the exact root, in exclusive
per-process records; no shared truncate/write race. Final enumeration of the
exclusive run namespace detects partial/unregistered creations after interruption.
Close failures must not trigger disposal. No helper may recursively delete an
evidence run. Existing protected attempts are never inputs to this helper.

The table maps **disposal**, not product deletion. Historical line references in this mapping describe the pre-retention candidate;
use the named functions in the implementation for current locations.

| Required evidence | Current destructive disposal sites | Minimum change |
| --- | --- | --- |
| Store, recovery, payload and catalog prerequisite fixtures; M1/C1 gates | `tests/unit/replay-store.test.js:20,51,729`; `replay-store-payloads.test.js:17,188`; `replay-catalog.test.js:31,54,439` (all under `tests/unit/`) | Guard whole-root teardown; retain both scale roots where paired, plus diagnostics. |
| M2a/M2b gates, compatibility and reader controls | `tests/unit/replay-other.test.js:26,190,210,364`; `tests/unit/replay-legacy-reader.test.js:24,227` | Guard ordinary, copied-CLI and resource-root disposal. M2b retains compact and pretty pairs separately. |
| M2c/M2d/M2e analyzers, snapshots, v2 compatibility and scale receipts | `tests/unit/replay-analysis-fixture.test.js:20,24,327`; `replay-score-analysis-fixture.test.js:22,90,158,178`; `replay-combined-analysis-fixture.test.js:18,136,157` (all under `tests/unit/`) | Guard root disposal and successful-run receipt-directory disposal; never retain failures only. |
| Ordinal, cleanup/fault and validation evidence | `tests/fixtures/replay-analysis-m2c-worker.js:91,133`; `replay-score-analysis-m2d-worker.js:90`; `replay-combined-analysis-m2e-validation.js:78`; `replay-combined-analysis-m2e-faults.js:78` (all under `tests/fixtures/`) | Guard final root disposal, preserving the real close/fault cleanup first. These are control branches, not the three resource-phase bodies. |
| Required v2 lifecycle/analyzer regression roots | `tests/unit/replay-logs.test.js:103`; `replay-score-sources.test.js:23`; `replay-analysis.test.js:155`; `replay-score-analysis.test.js:149` (all under `tests/unit/`) | Retain these explicitly scoped compatibility fixtures, including failed/interrupted controls. |
| M2f/M2g/M2h fixtures and resource receipts | `tests/unit/replay-review-fixture.test.js:20–24`; `tests/unit/replay-score-review-fixture.test.js:133–137`; `tests/fixtures/replay-score-retirement-resource.cases.js:4–7`; `replay-score-retirement-m2h-helpers.js:39` | Already retain roots/close handles. Inventory and map them; do not add a redundant copy or change workload generation. |

These roles implement plan lines 599–666. Successful incidental build-id,
historical-index and scout-screen test workspaces need not be retained wholesale;
their complete test logs/source identity suffice for this qualification. Do not
turn this into repository-wide temporary-file preservation. On an unexpected
failure requiring an out-of-scope fixture, declare the evidence incomplete and
design its specific retention before a new attempt; do not claim the vanished
fixture was retained. Production captures, `replay_logs/` in the real checkout,
caches, dependencies and dataless trial-worktree contents are excluded.

### State transitions and deletion assertions

Retaining only a successful final tree loses some required intermediate facts:

- `replay-score-retirement-m2h-worker.js:24,34,39–43` currently saves full before
  inventories and query plans, but final inventories are represented only by
  hashes in stdout. Persist the already computed full final logical/artifact
  inventories as preservation-phase files, plus actual counters/results/plans
  before assertions can discard them. Preserve partial observations on error,
  clearly marked incomplete; never synthesize missing measurements.
- `replay-score-retirement-recovery.cases.js:8–13` changes lock timestamps,
  recovers, and retries in the same tree. Before those deliberate mutations,
  retain the quiescent post-crash files (including database/journal/lock) and
  original metadata, then retain the precise post-recovery logical prefix before
  retry. Do not open a hot database to inventory it before the raw snapshot.
- `replay-score-retirement-m2h-faults.js:25–36` and
  `replay-score-retirement-controls.cases.js:77–81` retry after failure. Persist
  actual cleanup-attempt counters and intermediate logical/artifact state before
  the next control/retry; retain a raw pre-recovery tree where recovery would
  destroy required journal evidence. Apply the same evidence boundary to the
  multiple-call oracle and file-checkpoint controls in the fixture/boundary cases.

Snapshots here mean exclusive **copies**, never hard links into active fixtures.
They are named by test/scenario/transition; preserve symlinks as links without
following them. Keep original root/path/device/inode/link/allocation observations
and map the copy to that root. A copy does not retain inode identity. The live
original roots remain in place; no rename or replacement of a tested root.
Use already computed values for logical evidence; copy a raw tree only where an
imminent recovery/retry would otherwise destroy required physical evidence.
Do not duplicate every transient artifact or every 600 MiB tree at each step.

Actual retirement unlink/fsync/checkpoint behavior, absence assertions, stale-lock
cleanup, pinned-descriptor races and fault injection must execute unchanged.
For example, `replay-analysis-m2c-worker.js:98–131` deliberately retires artifacts
while a snapshot is pinned; only its final line-133 disposal is eligible for a
retention guard. `tests/unit/replay-score-analysis.test.js:930` is a deliberate
symlink removal, not whole-fixture teardown. No global `rm`/`unlink` interception.

### Measurement and output consequences

Persist resource inventories/counters/plans **inside their prescribed phase**;
do not defer preservation or verification outside the clock. Retention writes
are charged to unchanged deadlines/RSS limits, with bounded serialization and
64 KiB hash/copy chunks. Save operation evidence after restoring operation
instrumentation, without opening unrelated fixture artifacts or altering its
counters. This adds evidence I/O; it is not identical measurement overhead.
Skipping disposal also removes teardown work. Disclose both changes in receipts.
Small raw fault-state copies are outside resource phases, but can change overlap
with other files during `npm test`; disclose that, without claiming equal stress.
Never copy/backup a running suite in the background.

The shared `tests/fixtures/replay-review-m2f-process.js:7–14` currently buffers
bounded streams and writes files only on finish. Abrupt supervisor death can
lose buffered logs. Add exclusive incremental capture in evidence mode while
keeping deadlines, 25 ms bounded RSS sampling, 1 MiB per stream, 512 KiB JSON,
TERM/2-second/KILL/3-second reap policy unchanged. Include pipe closure in timing.
On overflow retain the admitted prefix and an explicit truncation/overflow record;
do not describe it as complete output or allow a pass. On SIGKILL/power loss,
retain what reached disk and mark missing completion/inventory evidence incomplete.

Other worker wrappers discard stdout/stderr or expose only parsed results:
`tests/fixtures/replay-score-analysis-m2d-process.js:6–13`,
`tests/unit/replay-analysis-fixture.test.js:311–321`,
`replay-legacy-reader.test.js:35–40`, `replay-other.test.js:76` and inline M1/C1
supervisors at `replay-store-payloads.test.js:190` / `replay-catalog.test.js:439`.
Tee their required bounded raw output, argv, exits/signals and parse failures into
separate per-process evidence; preserve each gate's own existing limits, not M2h
limits substituted globally. Capture synchronous fault/restart child results
before assertions as well. This includes M2f/M2g restart controls in their unit
files and `tests/fixtures/replay-review-m2f-faults.js:41` /
`tests/fixtures/replay-score-review-m2g-faults.js:39`, plus actor stdout/stderr/IPC
in the M2f/M2g unit files and M2h concurrency cases. Do not change their latches.
Outer TAP alone is not a complete worker log.

## Replacement runner contract

Implement a new, explicitly invoked `tools/qualify-m2h.js`, not a reconstruction
claim about missing `/tmp/pain-gain-m2h-qualification-MrqXru/run.mjs`.
Default mode is preflight/plan only; execution requires a separate explicit flag
and future authorization. Do not add a package script or production dispatcher.

1. Exclusively create `<durable-parent>/<UTC-time>-<random-attempt-id>/` with mode
   0700 and `candidate/`, `receipts/`, `logs/`, `inventories/`, `tmp/`. Parent is
   `/Users/zoltanka/Library/Application Support/pain-and-gain/qualification/m2h/`.
   Refuse reuse, symlink/dataless ancestors, nonlocal/non-APFS storage or foreign
   ownership. Recheck writable exclusive create/fsync/read and free allocated
   capacity. Inherit canonical `tmp/` as TMPDIR through every child. Leave
   `tools/replay-store.js:63–68` root checks and fixture markers/prefixes unchanged.
2. Before spawning, exclusively save a started receipt and candidate inventory:
   HEAD/refs/index/status, explicit source/test/package/dependency closure, runner
   and evidence-helper bytes, reviewed plan/addenda, both unchanged historical
   receipts, frozen oracles/transforms and Git blob/SHA-256 mappings. Include
   untracked candidate files and deletion status; HEAD alone is not candidate
   identity. Record absent historical generator provenance, never fabricate it.
   Export only the needed BASE `a14cac014b1c7ec7db50250699437917cb6d5036` v2
   source closure from Git for new compatibility checks and verify its blobs.
   Do not regenerate expectations. Exclude production and dataless worktree
   content; preserve trial worktrees through metadata-only comparison.
3. Record executable paths/hashes, Node/npm/SQLite versions, OS/arch, cwd,
   APFS/device details, CPU/default test concurrency, relevant locale/timezone,
   environment allowlist, absence/value of NODE_OPTIONS, inherited TMPDIR and
   evidence-mode variables. Do not dump credentials. Historical native
   Node 24.19.0 / SQLite 3.53.3 is a reported baseline, not a new measurement.
   Any platform/version departure requires review, not silent equivalence.
4. Run the following stages serially at the top level, without test filtering or
   concurrency overrides. The two explicit test lists are `runs[0].command` and
   `runs[1].command` in both historical receipts; the plan requires their coverage
   and a complete normal-concurrency `npm test` / `npm run check` (lines 655–666).

```sh
node --test tests/unit/replay-store.test.js tests/unit/replay-store-payloads.test.js tests/unit/replay-catalog.test.js tests/unit/replay-review-fixture.test.js tests/unit/replay-score-review-fixture.test.js
node --test tests/unit/replay-logs.test.js tests/unit/replay-other.test.js tests/unit/replay-score-sources.test.js tests/unit/replay-analysis.test.js tests/unit/replay-analysis-fixture.test.js tests/unit/replay-score-analysis.test.js tests/unit/replay-score-analysis-fixture.test.js tests/unit/replay-combined-analysis-fixture.test.js tests/unit/replay-legacy-reader.test.js tests/unit/replay-evidence.test.js
npm test
npm run check
```

5. Before suites, run eight tiny hash-reader controls (schema 1/2, primary
   null/Error, exported BASE/copied candidate) in isolated child processes.
   Require exactly one attempted read and close, BASE's specific
   `primary-masked` result and candidate's `primary-preserved` result. An
   arbitrary BASE failure is not sufficient. Preserve each command, raw output,
   exact outcome and assertion receipt; these controls never regenerate an oracle.
   Separately run the replacement isolated-v2-CLI check from
   `tests/fixtures/replay-score-retirement-v2-cli.js`, using an explicitly copied
   tool root and synthetic inputs, both source kinds, fresh retirement/terminal
   retry and SQLite-denied imports. Assert unchanged frozen outcomes. Its exact
   invocation and source must be reviewed before execution: the historical
   `runs[4].command` names an absent script, not an executable prescribed today.
   Record this as a new equivalent-coverage check, not recovery of that script.
6. Stream complete outer stdout/stderr to exclusive stage files, without a small
   whole-suite truncation cap. Disk/write failure latches failure and stops new
   work. Store argv/cwd/environment/start/end/exit/signal and the evidence map
   per stage. Use a process group for each stage, track descendant ownership and
   await process exit **and** stdout/stderr closure. Preserve existing inner
   resource supervisors. No new broad suite time limit can relax inner gates.
   On cancellation or stuck completion, stop scheduling, TERM then bounded KILL
   and reap; record unreaped descendants and incomplete pipe closure. Never
   finalize a stable manifest while a process can still write its target tree.
   Abruptly abandoned started attempts remain interrupted; later read-only
   reconciliation is a new receipt, not a rewritten success.
7. A failed stage stops subsequent stages; retain everything already produced and
   mark remaining stages not-run. Do not reuse its stores or merge it with a later
   attempt. A new attempt repeats the entire required sequence on settled bytes.
   After completion compare source/protected-state identities, validate all
   required groups/phases/calls and evidence files, JSON, doc links/anchors,
   examples and whitespace. Aggregate counters only from this attempt; missing
   evidence, skipped required cases or mismatched hashes prohibit a pass.
8. Write separate immutable outcome and backup/review receipts. Suggested states:
   `started`, `failed`, `interrupted`, `execution-passed-awaiting-backup-review`.
   The runner never emits accepted qualification by itself. Seal a file manifest
   after closure, then independently back up/verify as below. Subsequent independent
   review and separate publication authorization remain mandatory.

M2h's six case modules register through one
`tests/unit/replay-score-retirement.test.js:1–9` entrypoint;
`package.json:11` still uses `node --test tests/unit/*.test.js`. Simultaneous M2h
activity differs from six independently scheduled files. The plan does not
require that former topology. Keep the consolidation, explicit race latches and
nested schema/R/F order; do not assert identical contention. Serial outer stages
also avoid cross-command overlap; record this scheduling choice. There are still
18 fresh groups, 36 stores and 54 supervised M2h phases, each with unchanged
60/30/60-second, 192 MiB heap and 256 MiB RSS gates. Fresh M1/C1/M2a–M2g gates
are included; this design claims no reuse exemption.

## Capacity: complete attempt, not just M2h

Source-derived payload accounting below assumes all three test commands complete
and their required roots remain. A unit is 600 MiB of prescribed unrelated data,
not an entire store. These are recipe minima, **not measured retained allocation**.

| Gate | Affected-core | Focused | Full | Source for multiplicity |
| --- | ---: | ---: | ---: | --- |
| M1 | 1 | 0 | 1 | `tests/unit/replay-store-payloads.test.js:28–69,196–207`: one root grows from 10 to 1000; ten 60 MiB payloads |
| C1 | 0 | 0 | 0 | `tests/unit/replay-catalog.test.js:419–445`: two metadata-only roots per invocation, four overall; not 600 MiB units |
| M2a | 0 | 2 | 2 | `tests/unit/replay-other.test.js:109–161,364–371`: one growing root per schema; eight 75 MiB payloads |
| M2b | 0 | 4 | 4 | `tests/unit/replay-legacy-reader.test.js:49–75,227–229`: compact/pretty x 10/1000, eight 75 MiB strings inside each manifest |
| M2c | 0 | 4 | 4 | `tests/unit/replay-analysis-fixture.test.js:325–331`; `tests/fixtures/replay-analysis-m2c-store.js:63–70` |
| M2d | 0 | 4 | 4 | `tests/unit/replay-score-analysis-fixture.test.js:155–163`; `tests/fixtures/replay-score-analysis-m2d-store.js:42–51` |
| M2e | 0 | 4 | 4 | `tests/unit/replay-combined-analysis-fixture.test.js:155–162`; `tests/fixtures/replay-combined-analysis-m2e-store.js:62–71` |
| M2f | 4 | 0 | 4 | `tests/unit/replay-review-fixture.test.js:21–25`; worker `:16–23` |
| M2g | 12 | 0 | 12 | `tests/unit/replay-score-review-fixture.test.js:133–137`; worker `:17–24` |
| M2h | 0 | 0 | 36 | `tests/fixtures/replay-score-retirement-resource.cases.js:4–7`; worker `:16–24` |
| Total units | 17 | 18 | 71 | Respectively 9.9609375, 10.546875 and 41.6015625 GiB |

Affected-core adds 17 units (M1/M2f/M2g): 9.9609375 GiB. Focused adds 18 units
(M2a–M2e): 10.546875 GiB. Thus the complete proposed attempt has **106 units /
62.109375 GiB** of unrelated payload, before C1 metadata, selected artifacts,
SQLite/journals, functional/fault fixtures, state copies, logs and candidate data.
M2h alone is **21.09375 GiB** within this total, not an additional term. Neither
compression, APFS clones nor deletion of protected roots is credited as savings.

### Source/record budget audit, 2026-10-07

Commands above match `tools/qualify-m2h.js:18–22` and both historical receipts'
`runs[0..3].command`. `package.json` runs all unit entrypoints, including the new
qualification safeguards; those have no 600 MiB recipe. Check, eight outer
regression controls and the copied CLI add small roots/evidence, not payload
units. M2c–M2h large roots each use twelve 50 MiB files. No raw transition
snapshot is requested for a resource root: snapshot calls below use functional
fixtures with `large:false`. Hash inventories are metadata, not another copy of
600 MiB. Publication's temporary file becomes the published file; its bytes
already belong to the unit, not a second whole-store allocation
(`tools/replay-store.js:621–650`). Journals and interrupted temporaries still
need separate peak accounting.

The former **32 GiB fixture / 2 GiB evidence figures are unsupported reserves,
not justified estimates or upper bounds**. Replace their sizing rationale with
this partial ledger; do not replace them with a falsely precise total. Fixed
bytes below are logical content, not APFS allocation bounds, and do not include
SQLite/indexes, markers, directory blocks or path-dependent JSON envelopes.

| Additional component | Supported quantity | Derivation and qualification |
| --- | ---: | --- |
| Resource M2c/M2d selected artifacts | 11,542,432 bytes | `8*806799 + 8*636005`; respective frozen `*-oracle.json` `scenarios.scale.artifacts[].bytes`, checked by their generation workers |
| Resource M2e/M2f/M2g/M2h base artifacts | 41,941,208 bytes | `(8+8+24+36)*551858`; M2e `scenarios.scale.artifacts`, M2f `artifacts`, M2g/M2h `artifactHashes`; shared M2e recipe/store |
| M2h resource extra sidecars | 3,194,880 bytes created | `12*2*(0+5+125)*1024`; `replay-score-retirement-m2h-helpers.js:26–38`. Retirement deletes these; charging all generated bytes is conservative for this component, not extra retained copies |
| M2a selected wrappers plus map | 3,169,732 bytes | Four roots; `publish` serializes 4096 envelopes with one ordinal-2048 overflow plus that wrapper and a two-byte map (`replay-other.test.js:28,33–42,113–114`): 792,433 bytes/root |
| M2b manifest content beyond the counted payload | 6,981,044 bytes | `replay-legacy-reader.test.js:51–74`; compact 10/1000 excesses 684,483/822,093, pretty 906,338/1,077,608 bytes, each twice. Count replaced SENTINEL as zero here; all 75 MiB contents are already in the subtotal |
| M2d/M2e raw-cap response controls | 335,544,328 bytes | Each schema/command/gate creates `4*4 MiB + (4 MiB+1) + 5*4 MiB`; eight combinations (`replay-score-analysis-fixture.test.js:119–134`, `replay-combined-analysis-fixture.test.js:193–205`). Other artifacts/DBs excluded |
| M2d/M2e expanded-metadata added sidecars | At most 134,217,744 bytes | Sixteen roots, each adds less than or equal to `8 MiB+1`; existing metadata is subtracted by the recipe (`replay-score-analysis-fixture.test.js:145–152`, `replay-combined-analysis-fixture.test.js:116–126`). Existing base artifacts counted separately |
| Oracle-driven functional base artifacts, M2f–M2h | 350,981,688 bytes created | 192 M2f roots (`48*2*2`), 272 M2g (`68` non-scale scenarios `*2*2`), 172 M2h (`86*2`), each starts with 551,858 bytes. See each oracle and its test registration. Excludes extra controls, variants, DBs, later mutations and copies; do not count this as a bound on all functional roots |

The first five rows total **66,829,296 bytes / 0.062239632 GiB** beyond the
62.109375 GiB resource payload. They are not a complete nonpayload allowance.
In particular, C1 tables, M1/M2a metadata growth, M2c–M2h indexes/properties/
reviewers, boundary corruption, other v2/lifecycle/analyzer fixtures and copied
CLI tools remain additional. The 128 MiB declared retirement-byte boundary does
not mean every boundary test writes a 128 MiB file; inspect actual publication,
not declared lengths. Normal-concurrency temporary peaks cannot be inferred from
serial stage totals or the consolidated M2h entrypoint.

**Fault-state copies and databases.** The implemented snapshot sites schedule
130 raw copies on the complete successful control path: M2f 28, M2g 28, M2h 72,
and safeguards 2. M2f/M2g each have six restart copies and eight recovery-fault
copies per invocation, repeated in affected-core/full. M2h has
`4*(5+5+1+1+1+1)=56` restart copies and `4*2*2=16` recovery-fault copies.
Sources: `replay-review-fixture.test.js:114–121`,
`replay-score-review-fixture.test.js:126–131`, their `*-faults.js` recovery loops,
`replay-score-retirement-recovery.cases.js:6–15`,
`replay-score-retirement-m2h-faults.js:37–38`, and
`qualification-evidence.test.js:213–217,335–338`. Each snapshot retains a tree plus
its original-path manifest; the original fixture also survives. These are
copies, not links into originals (`qualification-evidence.js:123–143`).

Thirteen of those are hot-journal copies: M2f 4, M2g 4, M2h 4, safeguard 1.
Their restart code inserts 1000 JSON strings of 60,000 ASCII characters, i.e.
60,002,000 value bytes before keys, B-trees, pages and journal. The surviving
38-safeguard run below records one hot SQLite file at 61,767,680 bytes and its
18-file snapshot tree at 62,369,817 logical / 62,427,136 allocated bytes.
Multiplying that same-recipe observation by 13 gives **0.755817413 GiB**, an
empirical sizing point only: schemas/base state/index layout differ, so it is
not an upper bound. The other 117 copies, original trees, live rollback journals
and transient before-recovery coexistence remain additional. Core and M2a hot
controls also allocate 1000 such values (`replay-store.test.js:720,749`,
`replay-other.test.js:303`); do not omit their transient/original states merely
because they are outside the 130 snapshot calls. DELETE journal mode and an
8 MiB cache setting do not cap file allocation (`replay-store.js:192–194`).

**Evidence formats and duplication.** M1 retains generation/operations before
and after inventories; C1 retains before/after full file inventories and counts.
M2c/M2d/M2e store before/after file hashes and actual reports/metrics. Frozen
resource full+compact report bodies are 40,081, 1,201,771 and 113,017 bytes
respectively, each pair observed for eight roots. Envelopes, paths, plans and
metrics add bytes. M2f/M2g/M2h save generation logical/artifact observations
**and** `before-i.json`, then preservation observations; plans occur in both
per-call observations and `plans-i-q.json`. Logical tables contain values and
escaped JSON, unlike file-hash inventories. Functional before/after/retry
observations multiply these again. No 512 KiB phase-result limit caps these
phase files (`*-worker.js` retained inventory helpers; M2h `:18–25,31–35,42–47`).

Across repeated M2f/M2g/M2h gates there are `12+36+54=102` phases. Their bounded
raw stdout/stderr exist twice (capture and supervisor logs), plus parsed JSON:
`102*(2*2 MiB+0.5 MiB) = 459 MiB` is a conservative bound for **that subset**
on completed compliant phases, excluding process envelopes and outer test output
(`replay-review-m2f-process.js:7–15`). The corrected runner latches failure at an
explicit aggregate outer-output threshold (`qualify-m2h.js:130,261`), but this
is not a cap on inner captures, phase files or post-threshold draining. There is
no new qualification suite deadline;
`captureStart` defaults to Infinity for async callers lacking `maxBuffer`
(`qualification-evidence.js:150–158`). Earlier supervisors and actors do not
establish a common disk bound. Timeout/output-failure paths can therefore retain
more than successful-report sizes. Truncating required evidence is not a budget
solution. Failure-safe observations and complete failure logs remain required.

Measurement reference (read existing JSON only, no workloads):
`/Users/zoltanka/Library/Application Support/pain-and-gain/qualification/m2h/readiness-inventory-capacity-final-2026-10-07T19-11-39.779Z-33fee90b-2b45-4744-93a2-7c5f0aebc4d4/receipts/final-manifest.json`,
`entries[].{path,bytes,blocks}`. It lists 114,304,743 logical / 121,270,272
allocated **file** bytes, excluding the manifest itself and later closeout files;
the manifest file is 1,164,070 bytes. Candidate source is 28,030,296 logical
bytes; candidate including BASE is 28,350,633. Inventories are 65,530,546,
logs 49,931 and receipts 468,774 bytes. Raw copied databases live under
inventories: **do not charge them again as metadata evidence**. These are
recorded measurements of one safeguard attempt, not a full-suite sample or an
allocation bound. No extrapolation by test count is justified. `copySources`
and `exportBase` add one candidate/BASE export; safeguards reuse them when present
(`qualification-evidence.test.js:311,330–331`). Additional copied CLI tools and tiny
safeguard backup/restore trees still count. Manifests repeat per-file original
paths/identity/hash records at each stage; independent stage manifests are
additional to, not cumulative copies of, the single backup tree.

### Bounded storage diagnostics, 2026-10-07

Sixteen serial diagnostic samples used copied, hash-identified actual M2c/M2d/
M2e generators, M2f/M2g/M2h seeding, inventory/logical/artifact helpers, analyzers,
M2h retirement instrumentation, restart child and `evidence.snapshot`. No resource
worker entrypoint or qualification suite ran. Both schemas were sampled:
M2c–M2g at N=1000 (M2g R=1000); M2h N=10/R=1/F=3 and
N=1000/R=1000/F=128; functional hot states N=4/R=1/F=3. All used `large:false`.
**This omits publication metadata as well as the 600 MiB files**: notably the
six M2d–M2h unrelated intents/twelve file entries and associated payload/property
rows. It is not an exact subtraction of 600 MiB from a qualification fixture.
No missing observations were reconstructed as if those rows existed.

Before execution the harness specified 45 seconds/sample, 360 seconds/attempt,
an inherited hard 128 MiB/file limit, 200 ms metadata-only allocation sampling,
a 512 MiB allocated-file stop threshold and 128 MiB admission margin. Diagnostic
logs stop the process group above 4 MiB; TERM is followed by KILL after two
seconds. This is not an atomic aggregate quota or a qualification policy.
No limit fired. There were 18 invocations: 16 completed measurements and two
retained harness failures (selected-file enumeration after successful retirement;
an encoded-space child path). Corrected scripts used new exclusive attempts,
never replaced results. Process closure/group checks completed. The longest
invocation was 11.451 seconds; attempt runtimes were 7.134, 12.949 and 22.307
seconds. Maximum sampled attempt allocation was 289,751,040 bytes; final file
allocation across all three attempts was 357,408,768 bytes before reconciliation
and manifests. These include diagnostic-only duplicates and are not projected
qualification totals. Sampling can miss transient peaks.

| Generated sample | SQLite logical bytes, schema 1 / 2 | SQLite allocated bytes, schema 1 / 2 | Complete logical JSON bytes, schema 1 / 2 |
| --- | ---: | ---: | ---: |
| M2c N=1000 | 1,818,624 / 2,301,952 | 1,818,624 / 2,301,952 | 730,744 / 731,463 |
| M2d N=1000 | 1,212,416 / 1,695,744 | 1,212,416 / 1,695,744 | 392,652 / 393,371 |
| M2e N=1000 | 1,212,416 / 1,695,744 | 1,212,416 / 1,695,744 | 393,735 / 394,454 |
| M2f N=1000, four original reviews | 1,224,704 / 1,708,032 | 1,224,704 / 1,708,032 | 400,046 / 400,765 |
| M2g N=1000/R=1000 | 7,462,912 / 7,946,240 | 7,462,912 / 7,946,240 | 3,722,546 / 3,723,265 |
| M2h N=10/R=1/F=3 | 262,144 / 745,472 | 262,144 / 745,472 | 36,784 / 37,503 |
| M2h N=1000/R=1000/F=128 | 8,028,160 / 8,511,488 | 8,511,488 / 8,994,816 | 3,936,943 / 3,937,662 |
| Functional M2h N=4/R=1/F=3 | 262,144 / 745,472 | 262,144 / 745,472 | 34,612 / 35,331 |

These are closed-generation checkpoints, not SQLite allocation upper bounds.
After retiring both maximum-case scores, SQLite logical lengths grew to
8,069,120 / 8,552,448 while allocated bytes remained 8,511,488 / 8,994,816;
logical inventory JSON fell to 381,315 / 382,034. Row deletion therefore cannot
be credited as proportional database-space reclamation. Maximum-case complete
file-hash inventory was 74,905 bytes, artifact-identity inventory 88,489, combined
generation `before` record 4,145,415 / 4,146,134. Each of the two fresh-call query
plan files was 496,193 bytes (small case: 21,789); the observation also retains
the plans. Four no-op calls per store and intermediate R/F groups were not run.
Actual full/compact analyzer JSON lengths matched the frozen sizes above.
The harness also saved comparison formats not required by every predecessor;
budget the producer's actual copies, not every diagnostic record indiscriminately.

**Raw hot state and coexistence.** The unmodified restart child inserted all
1000 x 60,000-character values, then deliberately died with SIGKILL. No database
was opened between that death and the verified raw snapshot. Schema-1/2 SQLite
files were 61,767,680 / 62,251,008 logical and allocated bytes; journals were
49,664 logical / 53,248 allocated. Each original/snapshot tree occupied
62,427,136 / 62,910,464 allocated file bytes, so original plus copy coexisted at
124,854,272 / 125,820,928 bytes, excluding other attempt files. Actual explicit
recovery restored logical contents and shrank original SQLite files to their
pre-crash lengths; snapshots remain intact. Snapshot manifests and copied trees
are additional; none of these copies contains the omitted 600 MiB payload.

Mapping to the scheduled census, without claiming unmeasured bounds:

- M2c–M2f each have four N=1000 resource roots across repeated commands; M2g
  has four N=1000/R=1000 roots; the two sampled M2h endpoints account for four
  more. Weighting each predecessor sample twice and each M2h sample once gives
  **75,071,488 allocated SQLite bytes for 24 matched-dimension roots**, before
  missing publication metadata and any unobserved peak. It does not cover all
  106 payload units, C1 or all functional databases.
- Five hot snapshots (four M2h plus the safeguard: three schema 1, two schema 2)
  use the sampled functional construction: **313,102,336 allocated file bytes**
  is a same-recipe projection, subject to path/allocation variation. Applying
  schema weights seven/six to all thirteen gives 814,452,736 bytes, but the
  eight M2f/M2g bases have different review state: that is calibration only,
  not a justified bound. The categories are disjoint: **130 = 5 projected hot +
  8 other hot + 117 non-hot**. M2f/M2g each schedule 14 copies in affected-core
  and 14 in full (four hot each); M2h schedules 72 in full (four hot), and
  safeguards two in full (one hot). Focused schedules none. The 117 excludes
  all thirteen hot-mode copies; "non-hot" does not imply journal-free. Their
  originals/copies were not measured by these hot samples; assign neither the
  hot size nor zero. These counts require reaching the complete control path.
- The 636 oracle-driven functional roots counted above are not all identical
  to N=4/R=1/F=3: scenario-specific reviews, boundary values, indexes and copies
  need their own multiplicities. A measured small database is not a bound for
  all 636. Diagnostic and earlier failed attempts are now part of existing E,
  not new qualification demand; retain them without counting their source
  copies again inside the future attempt's A.

Evidence lives under the durable parent in these exclusive attempts:
`storage-diagnostics-2026-10-07T19-52-35.220Z-fda64d1d-1aba-426e-a6db-1f1d4ddd061d`,
`storage-diagnostics-continuation-2026-10-07T19-54-25.090Z-165f3626-7e91-4bfd-8903-e7f131a8a62e`,
`storage-diagnostics-final-2026-10-07T19-55-08.460Z-67e399ad-a893-4a8e-a5a0-756558cb6235`.
Start with the last attempt's `receipts/budget-reconciliation.json`; per-attempt
`candidate/diagnostic-{worker,supervisor}.mjs`, source identity, matrix, command/
process receipts, raw logs and `*-measurement.json` link every checkpoint to its
actual retained tree. Measurements use `stat.size` and `stat.blocks*512`, without
compression/clone credit; file sums exclude directory allocation. Whole-tree
manifests preserve the detailed observations. None of these receipts qualifies M2h.

### Storage-failure safeguards — mechanics reviewed; numerical approval blocked

The independent local review of the four-file correction found no blocking
defects. Its retained 23 selected safeguards verify mechanics only, not numerical
adequacy or unchanged resource-limit compliance. The evidence entry point is
`storage-four-corrections-final-safeguard-2026-10-08T09-59-16.464Z-9ebeeff4-91d9-44b3-95df-31d646e6085d/receipts/handoff.json`
under the durable parent. No execution approval follows from that review.

No qualification values have been approved. `storagePolicy` requires positive
safe-integer `attemptBytes`, `outputBytes`, `lowWaterBytes`, `reserveBytes`,
`monitorMs`, `staleMs`, `termMs` and `reapMs`. TERM/reap remain exactly 2000/3000 ms;
monitor interval must be shorter than staleness, reserve smaller than attempt,
and low-water at least reserve. Admission additionally requires a validated
numerical-policy review bound to candidate digest and normalized policy digest,
with an accessible SHA-256-bound review record under the durable evidence parent,
not an inline assertion. The version-1 record must have qualification purpose,
`synthetic:false`, an identified reviewer, approval date/status and a similarly
bound sizing record. Sizing must cover the unchanged payload subtotal, positive
fixture/evidence/transient/reserve/output bounds, their justifications and readable
hashed source/policy-bound measurement records. Policy thresholds must cover those
bounds. These are admission checks, not an automated proof of numerical adequacy;
independent review of the actual derivations is still required. Parser controls
use an identity that cannot match this candidate; no test record approves it.
Missing, synthetic, mismatched or unreadable records block admission. Existing
review, allowance, capacity and independent-backup prerequisites remain mandatory.

The attempt-wide sticky latch stops further scheduling on allocation at or above
`attemptBytes-reserveBytes`, available bytes at or below `lowWaterBytes`, aggregate
outer received stdout/stderr at or above `outputBytes`, invalid/failed/stale
monitoring, incomplete capture, or evidence I/O failure. Output totals persist
across commands; receipts distinguish received, successfully written and missing
received bytes, plus unknown unreceived output after failure. Written bytes are
not proof of successful fsync. Existing per-worker output limits remain unchanged.

A watchdog thread, separate from both synchronous runner writes and the metadata
sampler thread, observes shared heartbeats and immediately registered process-group
IDs. The sampler counts run-tree allocation, including directories, fixtures,
snapshots, inventories, logs and temporary files, deduplicating device/inode pairs
without following symlinks. Raced ENOENT entries may be missed until a later sample;
filesystem free-space observations supplement, not repair, that sampled accounting.
The watchdog latches failure and signals groups without needing a disk write or
the runner event loop. Nested capture/receipt failures use a bounded, acknowledged
loopback notification; nested runner groups register with the enclosing watchdog.
Intentional negative safeguards use exclusive nested attempts and separate latches
only with injected observations. Both enclosing-watchdog tests and their child
trees remain within the command attempt's `tmp/`, allocation and manifest scope.
Qualification failures do not receive this synthetic isolation. A notification
requires exactly `latched\n` followed by EOF, allowing fragmented delivery but
rejecting empty/partial/wrong replies and timeout. Ownership is recorded before
registration; failed registration stops and reaps the child, retaining unresolved
records if termination cannot be proved. Registration after a latched failure
receives TERM or KILL according to the original shutdown deadline.
Expected fault-child exit signals alone do not trigger evidence failure.

After TERM, retain the two-second grace, KILL and three-second bounded reap/pipe
closure. Do not overwrite or retry attempts. Preserve raw partial evidence and
unresolved started/ownership records. Outcome and emergency-receipt failure cannot
produce success. Missing closure, output loss, latched failure or unproven
quiescence blocks complete sealing/final backup acceptance. Failure attempts remain
on disk for explicit later handling; this path does not automatically back them up.
The first failure timestamp is shared. Shutdown timers run in the independent
watchdog, separately from allocation sampling, with a 20 ms control heartbeat.
KILL is scheduled at first failure + 2000 ms, and the bounded-reap check at +5000
ms, irrespective of `monitorMs`. If the main heartbeat has made no progress for
five control intervals at that final check, the
independent watchdog KILLs owned groups and its own unresponsive runner process.
No closeout is invented: started/ownership records remain unresolved and acceptance
is blocked. This is a failure-only last resort, not a new qualification deadline.

Incomplete originals from deliberate negative tests stay incomplete. Enclosing
quiescence may recognize only individually enumerated started records in a
manifest-verified safeguard tree, backed by an exact expected failed supervisor
outcome and ESRCH checks of its PID and group and each interrupted child's
recorded PID/group. A never-spawned synthetic control has a distinct exact receipt
and no ownership records. The certificate lives outside the closed child tree;
changed bytes, extra files, live owners or any other incomplete record still fail.
This does not seal the failed child or qualify it. The enclosing integration
control runs the negatives through `runCommand`, then verifies quiescence and the
whole attempt manifest without dropping the negative trees.

Sampling races, concurrent writers, buffered output, filesystem metadata and
shutdown writes can overshoot thresholds. Polling is not an atomic quota;
low-water/headroom is not physically reserved space. The required reserve must
cover growth during detection plus shutdown, pending output and closeout writes;
rates and worst-case latency remain unvalidated. Even emergency recording can
fail: preserve unresolved state and return a failed/incomplete outcome rather
than inventing a receipt. No finite policy promises lossless unlimited output.
The samples do not justify 32/2 GiB allowances or validate the existing floors.

Monitoring stays active through execution and evidence closure. Its scans, threads,
notifications and shutdown checks add IO/CPU/RSS/contention; elapsed effects are
not subtracted from unchanged phase limits. Evidence I/O remains separate from
operation API counters. Monitor receipts report elapsed time, process CPU delta
(not isolated thread CPU), RSS and sample counts. Parent-process memory includes
monitor threads; none of this establishes compliance from tiny fixtures. Existing
consolidation still changes simultaneous M2h contention. Monitor closure precedes
final backup/restoration; their additional space remains separately budgeted.
Complete-run high-water and failure growth remain unmeasured. Numerical-policy
independent approval, complete-budget validation, refreshed capacity and independent-backup
readiness remain blockers; no qualification or preflight ran for this patch.

### Numerical reconciliation and candidate policy, 2026-10-08

**Decision: no whole-attempt storage, output, low-water or reserve value is
validated for qualification by the available evidence.** The fixed 2000 ms TERM
and 3000 ms reap settings are justified by the unchanged plan and reviewed
implementation. The other values below are a finite candidate for numerical
review, not an executable approved configuration. This source/record audit ran
no tests, workloads, diagnostics, capacity checks or backup operations.

Supporting records are retained separately at:

```text
/Users/zoltanka/Library/Application Support/pain-and-gain/qualification/m2h/numerical-policy-review-2026-10-08-rp8VNu/
```

`source-and-evidence-before.json` binds the inspected candidate and protected
state. `source-and-evidence-after.json` binds this document revision and preserves
hashed references to the old measurements; `audit.mjs` performs only source and
retained-JSON reads and arithmetic. `partial-measurements.json`,
`sizing-incomplete.json` and `review-blocked.json` distinguish evidence, unknown
bounds and the refusal of numerical approval. The old diagnostic source differs
in the runner, evidence helper, safeguard test and this document; the actual
fixture recipes, workers, oracles and store dependencies used for the quantities
below still match. Historical measurements remain historical, not observations
of a new qualification attempt. This document edit changes the candidate digest;
the final records bind the new exact bytes, not the old reviewed digest.

**Disjoint accounting.** Use `P + F + E + T` for the attempt's pre-shutdown
allocation envelope: P is the prescribed payload component; F is originals,
selected/functional artifacts, databases and retained raw copies excluding P;
E is serialized evidence, logs, source/BASE/CLI exports and manifests, excluding
raw trees already in F; T is additional simultaneous allocation above those
retained components. An emergency reserve is further capacity for failure growth
and closeout, not a second charge for bytes already in F/E/T. All allocation
claims require directory/metadata/rounding treatment; logical byte counts below
cannot simply be summed with allocated checkpoints into a proven peak.

| Component | Supported quantity and classification | Remaining budget obligation |
| --- | --- | --- |
| P: resource payloads | Recipe-derived 106 x 629,145,600 = **66,689,433,600 bytes / 62.109375 GiB** | Payload allocation checks require nonsparse files; allocation/metadata above logical content remains F/T. A temporary later renamed into a published file is not a second complete payload copy. |
| Resource selected artifacts | The five disjoint rows above sum to **66,829,296 logical bytes** | Includes all generated M2h extra sidecars without crediting deletion. Excludes DBs, publication metadata, directories and functional cases. |
| Functional artifact subsets | 636 oracle-driven M2f/M2g/M2h base roots: **350,981,688 logical bytes created**; raw-cap response controls **335,544,328 bytes**; expanded-metadata additions at most **134,217,744 bytes** | Different subsets, not all functional roots. Base files, added files, DBs and copies must each be charged once. No scalar multiplier of the measured smallest root bounds variants, v2 cases, invalid input, CLI, retention controls or their failures. |
| Omitted publication metadata | M2d–M2h: 84 large roots add **504 intents, 1008 intent-file entries, 1008 payload rows and 1008 property references**; M2c's eight roots add **96 payloads** through a different publication path | These are recipe counts, not SQLite bytes. `large:false` omits them; add their serialized/index/journal effects before using small-diagnostic projections. Sources: M2c/M2d/M2e store constructors' `if(large)` branches. |
| Databases and journals | Measured 24 matched-dimension SQLite checkpoints project to **75,071,488 allocated bytes** with the previously stated omissions | Not all resource roots or all states. No proven page/index/journal high-water for C1, M1/M2a, intermediate R/F, functional variants or concurrent writes. Cache/RSS limits are not disk bounds. |
| Raw snapshots and originals | **130 = 13 hot + 117 non-hot copies**. Five same-recipe hot copies project to **313,102,336 allocated file bytes**; eight other hot bases and 117 non-hot copies remain unbounded | Charge each original in F once, each raw copy in F once, each copy's manifest in E. Hot original/copy coexistence is **124,854,272 / 125,820,928 allocated file bytes** at the two measured checkpoints, not an extra third tree. Non-hot may still contain journals. |
| Additional hot originals | Core tests construct three hot originals per affected-core/full invocation, and M2a one per focused/full: **eight constructions outside the copy census** | Each inserts 1000 x 60,002 JSON value bytes before page/key/index/journal overhead. Some recover and shrink; some retain hot state. Include the latter in F and only incremental simultaneous growth in T. Do not add eight snapshots. Sources: `replay-store.test.js:715,727`, `replay-other.test.js:300`. |
| M2f–M2h resource inventories/plans | 68 roots: **68 `before-i.json`, 136 logical observations, 136 artifact observations; 600 call observations and 600 standalone plan files** | Generation DB/artifact bodies occur twice; preservation bodies once. Plans serialize twice per call, **1200 occurrences**, not 1200 distinct calls. Envelopes, paths, per-call results and functional repeats remain additional. Sources: the three resource workers. |
| M2c–M2e resource reports | 24 full/compact pairs: **10,838,952 embedded JSON body bytes**, 48 call observations, 48 before/after hash inventories | Frozen JSON.stringify bodies exclude two standalone newlines per pair. Report bodies occur in call observations; successful worker stdout contains report hashes/metrics, not another full report body. Diagnostic comparison formats are not all qualification outputs. |
| Phase logs and parsed results | **481,296,384 bytes / 459 MiB** logical ceiling for the 102 compliant M2f–M2h phases' two raw capture/supervisor copies plus parsed results | Count inside E once; add process/observation envelopes, earlier gates, functional actors and top-level output separately. This subset does not bound incomplete/overflow evidence or the outer-output stream. |
| Source exports and safeguard trees | Current 131-file source sum is recomputed in the retained audit; historical candidate+BASE export was **28,350,633 logical bytes** | One candidate and BASE export, reused by safeguards; copied CLI tooling and tiny backup/restore controls are extra. The runner invokes eight regression subjects, and the full safeguards invoke eight more; do not omit either set. |
| Manifest and closeout metadata | Historical 38-safeguard manifest: **1,164,070 bytes**, for that tree only | The original 65,530,546-byte `inventories/` subtotal includes **62,369,857 logical raw-tree bytes**. Only **3,160,689 bytes** of that subtotal are non-tree inventory files. Do not count the raw trees again in E. Complete-attempt path counts, repeated stage manifests, fs allocation and final/failure receipts remain unbounded. |

The new copy/serialization counts follow
[resource workers](../../tests/fixtures/replay-score-retirement-m2h-worker.js),
[M2f worker](../../tests/fixtures/replay-review-m2f-worker.js),
[M2g worker](../../tests/fixtures/replay-score-review-m2g-worker.js) and the
[phase supervisor](../../tests/fixtures/replay-review-m2f-process.js).
They do not count unexecuted paths as observed. The retained audit verifies the
16 original measurement JSON records against their closed manifests and the
reviewed safeguard closure against its handoff manifest; it does not open the
fixture databases or remeasure their allocation. The 23 selected safeguards
omit larger retention/recovery/backup/inventory controls present in the full suite.

**Finite candidate policy, all bytes in binary units.** This is a proposal for
reviewing the existing nominal allowance, not a replacement capacity proof.

| Runner field | Proposed integer | Basis and approval status |
| --- | ---: | --- |
| `attemptBytes` | **124671492096** (116.109375 GiB) | Existing nominal 96.109375 GiB plus existing 20 GiB headroom treated as an internal failure allowance. Not an observed maximum or quota; adequacy unapproved. |
| `reserveBytes` | **21474836480** (20 GiB) | Carries forward the existing headroom amount as an explicit candidate shutdown/receipt reserve; no measured growth bound justifies it yet. |
| `lowWaterBytes` | **21474836480** (20 GiB) | Preserves the existing headroom amount and satisfies low-water >= reserve. It reserves no blocks and does not establish room for unrelated writers. Unapproved. |
| `outputBytes` | **67108864** (64 MiB) | Proposed allocation of 1/32 of the old, unvalidated 2 GiB evidence allowance to all received outer stdout+stderr over all commands. A budgeting choice, not a derived successful-output bound; the retained 5437-byte selected run cannot justify extrapolation. Unapproved. |
| `monitorMs` | **200** | Reuses the old diagnostic sampling interval to avoid selecting a faster scan without evidence. That diagnostic timer is not a measurement of the current full-tree sampler's cost or cadence under load. Provisional. |
| `staleMs` | **2000** | Ten proposed sampling intervals; used in the tiny safeguard policy. A proposed fail-closed detection setting, not a demonstrated complete-run scan-duration bound. Provisional. |
| `termMs` | **2000** | Required by the frozen plan; preserve. |
| `reapMs` | **3000** | Required by the frozen plan; preserve. |

The 20 ms watchdog control heartbeat is implementation-fixed, not another config
field. All eight proposed fields satisfy the parser's structural relationships;
this establishes no numerical approval. Failure starts at
`attemptBytes - reserveBytes = 103196655616 bytes = 96.109375 GiB`, leaving
**34 GiB** above P before the trigger. The old 32+2 split already uses all 34 GiB
before any separately budgeted T; equality also fails admission's strict `<`
comparison. It therefore cannot simply be relabelled validated. Even treating
2 GiB as an E placeholder, allocating 64 MiB outer output and 459 MiB to the
known phase subset leaves **1525 MiB / 1,599,078,400 bytes** for every other E
component. That is residual arithmetic, not evidence that the remainder fits.
Output threshold crossing aborts; it neither truncates the retention obligation
nor guarantees all queued or subsequently emitted bytes can be saved.

**Reserve proof obligations.** Let D be worst-case time from allocation/free-space
crossing to the first failure latch, J additional control/signal/quiescence delay,
G(t) a bound on cumulative additional producer allocation over t, Q pending
output/duplicate-buffer flush allocation not already included in G, C failure
and emergency closeout allocation, and Fsys allocation lag/metadata/rounding not
already included in those terms. The required non-overlapping bound is:

```text
reserveBytes >= G(D + 2 s + 3 s + J) + Q + C + Fsys
lowWaterBytes >= the same remaining demand + unrelated-volume growth
```

G must include simultaneous worker fixture/SQLite/journal growth, nested raw
copies and evidence writes. Do not multiply a single observed writer rate by an
invented concurrency maximum. Serial gate order and the consolidated M2h test
entrypoint do not remove overlap with other normal-concurrency test files.
The per-process/group ownership slots are not a count of writing descendants.
Byte throughput is also not equivalent to new allocated blocks; retained files,
rewrites and temporary coexistence must be distinguished.

With instantaneous coherent observations, no scheduling jitter and a bounded
stale detector, 2000+20 ms would give a **nominal** D of 2.02 s and a 7.02 s
detection/shutdown envelope. These assumptions are unproven. A real scan reads
different paths at different times and updates its heartbeat only at completion;
include the oldest observation's age, scan duration and raced omissions in D.
Neither 200 ms nor 2000 ms is by itself a proven maximum detection latency.
The reviewed independent timers remove dependence on the main loop and sampler
cadence after latching, but do not establish a hard OS scheduling/I/O bound.
The 1 s notification socket timeout / 1.5 s helper timeout likewise bounds a
mechanism, not all blocked writes, pipe queues or storage closeout work.

Only as an algebraic sensitivity, if Q=C=Fsys=J=0 and D=2.02 s, a 20 GiB reserve
would cover a constant aggregate **2.849002849 GiB/s** for 7.02 s. This is the
maximum rate that would have to be justified, **not a measured or assumed rate**.
Any nonzero queue/closeout allowance or extra observation age reduces it. No
retained sample supplies a worst-case G, Q, C, Fsys or J. Positive filesystem
free-space checks do not bound other writers; low-water equal to the entire
reserve leaves no separately demonstrated allowance for them. Thus neither
20 GiB nor a larger arbitrary number can be approved from this evidence alone.
The 64 MiB outer limit also does not cap duplicate inner logs or output queued
before the receiver runs. Receipt serialization is streamed but has no whole-
attempt byte bound; failed emergency recording must remain failed/incomplete.

**Admission records and minimum missing evidence.** The external records use the
runner's version-1 purpose names, `candidateDigest`, `policyDigest`, hashed
`{path,sha256}` references and the five sizing keys `fixtures`, `evidence`,
`transient`, `shutdownReserve`, `output`. They explicitly retain
`validated:false`, `status:"blocked-incomplete"` and `independentApproval:false`.
Unsupported `bounds.*.bytes` are null, not zero or an invented positive upper
bound; proposed thresholds are recorded separately. They are deliberately
ineligible for admission, not examples of accepted approvals. The reviewer field
identifies this Codex source audit, not an independent numerical approver.

Approval needs (1) the per-command root/transition census below, with its
remaining physical/serialization unknowns resolved rather than counted as zero;
(2) matching-recipe/schema
page/index/journal and transient upper bounds including omitted publication
metadata, the eight extra hot originals and all 117 non-hot copies; (3) actual
serialization/envelope/path-count bounds for repeated evidence, complete outer
and inner outputs, exports, manifests and failure/post-monitor closeout; and
(4) a defensible aggregate allocation/queued-output and oldest-observation/
quiescence bound under the unchanged scheduling and limits, including external
free-space consumption. Retained measurements or a conservative source derivation
may supply each bound; if neither can, separately authorized measurements are
needed. No such execution is authorized or performed by this audit. Only then
can an independent reviewer approve exact source/policy-bound sizing records.
Monitoring CPU/IO/RSS and elapsed overhead remain chargeable to unchanged limits;
refreshed capacity and independent-backup readiness remain separate prerequisites.

### Source-only schedule and lifetime census, 2026-10-08

This census resolves **scheduled constructions**, not a physical allocation
upper bound. It assumes each required assertion/control reaches its specified
continuation; an interrupted attempt retains its actual prefix and remains
incomplete. No test, fixture constructor, recipe, database or producer was
executed for this census. Source AST parsing is not test discovery by execution.
Supporting calculations and source-site indexes are retained at:

    /Users/zoltanka/Library/Application Support/pain-and-gain/qualification/m2h/source-budget-census-2026-10-08-C5pTaz/

The handoff binds the final document/source identity and unchanged candidate
policy. The constructor-ledger.json record gives per-call-site literal/explicitly
resolved multiplicities; category-lifetime-ledger.json separates categories and
lifetimes. The three *-index.json records index constructor/wrapper, mutation,
serialization, child-process and copy sites in all 35 unit entrypoints, 39
fixture modules and 21 tooling modules. The sites-*.json records retain lexical
loop and caller context for detailed inspection. These indexes deliberately
include non-creating/rejected calls: a lexical call site is not an allocated
root. In particular, catalog tx.createRun creates a row, not a directory; worker
initialization of a supplied root is not another root. Embedded child strings
are covered by the explicit worker/producer rows below, not assumed executed by
the parser. Unsupported physical and output bounds remain null.

#### Exact command schedule and construction multiplicities

[Runner stages](../../tools/qualify-m2h.js) are sequential: eight outer
BASE/candidate regression subjects, affected-core (five entrypoints), focused
(ten), full (all 35 tests/unit/*.test.js entrypoints), check, then copied M2h CLI.
The full M2h entrypoint imports six case modules; these are not six separately
scheduled test files. The current check script has one read-only build-ID check
and 37 syntax-check commands; neither generates a build ID. Gate overlap is
inside normal test-file concurrency and explicit child races, not between the
four outer gates. Do not assume that a consolidated M2h file serializes other
entrypoints or fixes an aggregate writer rate.

Counts below are **original root constructions per invocation / complete
schedule**. They include resource originals, but exclude raw snapshots,
auxiliary receipt directories and separately listed safeguard/regression/CLI
work. They are not a sum of every directory, database open or API call.

| Entrypoint under tests/unit/ | Invocations | Per invocation | Complete schedule | Source-resolved decomposition |
| --- | ---: | ---: | ---: | --- |
| replay-store.test.js | 2 | 95 | 190 | 77 direct fixtures; 15 through publicationFixture (6+3+2+3+1); one explicitly rejected-create root; two F3 schema roots |
| replay-store-payloads.test.js | 2 | 11 | 22 | Ten functional originals; one growing M1 resource original |
| replay-catalog.test.js | 2 | 43 | 86 | 40 functional catalogs; one plain-store unsupported-catalog original; two C1 scale originals |
| replay-other.test.js | 2 | 44 | 88 | 40 functional stores; two growing resource originals; two copied-v2 CLI workspaces |
| replay-legacy-reader.test.js | 2 | 49 | 98 | 45 functional manifests; four compact/pretty x 10/1000 resource originals |
| replay-analysis-fixture.test.js | 2 | 134 | 268 | 87 direct stores; four ordinal-worker and two fault-worker stores; four resource stores; 37 v2 copies (8 empty-oracle +28 variant +1 parity) |
| replay-score-analysis-fixture.test.js | 2 | 104 | 208 | 92 direct stores; two fault-worker stores; four resource stores; one parity copy and five frozen compatibility originals |
| replay-combined-analysis-fixture.test.js | 2 | 167 | 334 | 134 direct stores; 16 validation and 12 fault-worker stores; four resource stores; one v2 copy |
| replay-review-fixture.test.js | 2 | 128 | 256 | 122 direct stores, including 96 oracle stores; two reused fault-worker stores; four resource stores |
| replay-score-review-fixture.test.js | 2 | 243 | 486 | 225 direct stores, including 136 oracle stores; six fault-worker stores; twelve resource stores |
| replay-score-retirement.test.js | 1 | 725 | 725 | 194 oracle/traversal +184 boundaries +110 controls +57 concurrency +56 restart +88 fault-worker +36 resource originals |
| replay-logs.test.js | 2 | 42 | 84 | Includes two distinct failed-save variants; later manifest rewrites reuse each workspace |
| replay-analysis.test.js | 2 | 27 | 54 | 27 v2 workspaces |
| replay-score-analysis.test.js | 2 | 43 | 86 | Includes five calls through local make(), three malformed variants and two flag variants |
| replay-score-sources.test.js | 2 | 6 | 12 | Six v2 lifecycle workspaces |

The table sums to **2997 original roots**, not 2997 SQLite databases or payload
units. Its detailed caller references are retained with the calculations.
M2h's 689 functional originals comprise 681 standard M2e-based constructions
and eight custom output-only/chain constructions. Its three fault-worker groups
create 4*(10+10+2)=88 originals; restart modes create
4*(5+5+1+1+1+1)=56. M2f's fault worker reuses one original per schema across
its failures; M2g uses three per schema. M2f's before/after/hot restart modes
reuse one original per schema, whereas M2g creates one per mode/schema.
Consequently, snapshot counts cannot substitute for original counts.

Additional, disjoint schedule rows:

| Producer | Multiplicity | Category, lifetime and coexistence |
| --- | --- | --- |
| Outer and full-safeguard hash regressions | 8+8=16 fresh default M2e originals; two schemas x null/Error x BASE/candidate, twice | F originals plus E raw/lifecycle/assertion records; append an intent and exercise existing-output hash failure, not a new large payload. qualify-m2h.js:654–669, safeguard :310–313 |
| Copied M2h CLI | Two invocations x two source kinds = four originals; two steps each = eight captured CLI calls | F v2 data plus E copied tools/package, before and two after inventories per root; do not add these four to M2a's four already in the table. CLI :11–27, safeguard :329–333, runner :701 |
| Copied M2a CLI within replay-other | Two invocations x (2 formats x2 value cases x3 argument cases x2 historical/current subjects) = 48 parity captures, plus two broken-pipe captures | Fifty captures total; the four workspace originals are already included in replay-other above. Manifest rewrites reuse the parity original; broken-pipe originals each include a 1,000,000-character raw field. Inner logs and process receipts are additional E, not additional copies of every original. replay-other.test.js:190–218 |
| Qualification safeguards | 25 nested attempt trees; 79 tiny() directories created, 78 surviving the intentional inactive-disposal control; nine actual SQLite originals | Nine = two logical-inventory +two tiny M1/C1 +four actual M2e/M2g producers +one hot recovery. Fake database byte files are not SQL originals. Separate eight regressions/two CLI originals are above. Nested trees stay in the enclosing attempt; one tiny backup parent contains its backup tree and one separate local restore is created. Safeguard :14–24,164–189,203–210,246–259,319–338,359–367,490–568 |
| Auxiliary resource receipts | M2d4 +M2e4 +M2f4 +M2g12 +M2h18 = 42 directories | E only, not another store. M2d/e retain generation JSON; M2e can add failure.json. F/G/H retain phase logs/results/process JSON and per-call plans |
| Incidental full-suite workspaces | Build-ID1 +historical-index13 +scout-screen7 = 21 | T while live, normal successful teardown remains unchanged. Their complete outer logs are E. Scout copies four tooling files per workspace; other game/pure-evidence entrypoints add no filesystem constructors, but do add reporter output |
| Resource subprocess phases | M1 4 +C1 2 +M2a 8 +M2b 8 +M2c/d/e 36 +M2f/g/h 102 = 160 | Each captured process contributes two raw streams and started/completed metadata. This is cumulative starts, not simultaneous writers; functional actors and controls are additional |
| Clean outer execution | 13 commands = eight subjects +four gates +one CLI | 26 raw streams and 39 started/owner/completed records, eight regression assertions and four stage-capacity records; nested safeguards have their own records, not another outer gate |

#### Category/lifetime ledger and new supported quantities

P/F/E/T retain the disjoint definitions above. A root can contain files in
several categories; its directory count must never be converted to bytes by
multiplying a convenient small fixture measurement.

| Component | Source-supported quantity | Lifetime, duplication and unresolved bound |
| --- | --- | --- |
| P representation | Twenty 60 MiB M1 files, thirty-two 75 MiB M2a files, sixty-four 75 MiB strings inside eight M2b manifests, and 1104 fifty-MiB M2c–M2h files | Exactly 63,600 MiB = 62.109375 GiB logical prescribed content; M2b's manifest overhead is additional, not another payload. Physical rounding remains unknown |
| F standard functional base artifacts, M2f–M2h | (248+462+681)*551858 = **767,634,478 logical bytes created** | **Replaces**, rather than adds to, the earlier 636-root/350,981,688-byte oracle-only subtotal. Selected deletions mean creation is not final retention. DBs, later modifications and copies remain additional |
| F M2h functional extra sidecars | 2*2*(5+125) +16*2*5 +2*2*(124+126) = 1680 files x1024 = **1,720,320 bytes created** | Dependency F8/F128, corruption F8 and F127/F129 controls; disjoint from the resource-sidecar subtotal. Helpers :26–38, fixture cases :51, boundaries :49, controls :57 |
| F custom output-only/chain artifacts | Eight 18-byte responses plus four chains of JSON integers 0..126 (271 bytes/chain) = **1228 bytes created** | Eight originals, not eight 551,858-byte bases; 508 chain files add significant unknown per-file/directory allocation. Boundaries :34–47 |
| F SQLite input for wide-property controls | Four schema/kind combinations x (65546 +128*9010 +1200*8010) pointer bytes plus 21,264 value bytes = **43,344,568 primitive-content bytes** | 5316 rows; excludes owner keys, record/page/index overhead. Row/page/cumulative controls are not dominated by the sampled R1000/F128 fixture. Logical observations duplicate these strings in E. Boundaries :61–64 |
| F SQLite input for Q controls | 2*((8192-33)+(8193-33))=32638 extra rows; fourteen-byte pointer plus 23-byte JSON value = **1,207,606 primitive-content bytes** | Q8192 can retire; Q8193 rejects unchanged. Never assume row deletion shrinks the DB. Controls :58–60 |
| F/T hot original mutation | 21 constructions x1000 x60,002 = **1,260,042,000 JSON value bytes cumulatively inserted** | Thirteen copied hot constructions plus eight extra originals, not a retained DB total. Core controls recover (including withWriter after the hot crash); the two M2a hot originals remain raw. No eight extra snapshots |
| F raw snapshots / E snapshot manifests | 130 trees and 130 original.json files; 13 hot/117 non-hot | Originals are already in original-root rows. Count each copy's inode groups once, and its manifest separately. Successful recovery may shrink only the original; other copies persist |
| F/T SQLite and sidecars | One database per actual successfully initialized SQL original, plus state-dependent journal/lock/temp files | No physical upper bound. Core negative settings also exercise WAL; include any WAL/SHM state rather than assuming all controls remain DELETE-mode. Indexes live inside DB files, not separate files |
| T/F publication failures | V3 writes a bounded declared-size temporary and hard-links its destination; an interrupted temporary may survive | Same device/inode under temporary/final names is one allocation. Failed partial files remain F at closeout; only additional coexistence above retained F is T. replay-store.js:621–647 |
| T v2 replacement and pinned files | atomicReplace writes a distinct temporary before replacing the old manifest; readers may pin unlinked files | Old+new allocation can coexist; a metadata-only directory scan can miss open unlinked allocation. This differs from V3's temporary/final hard-link case. replay-logs.js:1056–1077 |
| E source and CLI exports | One candidate/BASE export; **eight complete tooling copies = 8*609131 = 4,873,048 logical bytes** | The eight contain the current 22 tooling files. Add four actual package files, four 17-byte package files and two historical 104,482-byte CLI exports. These copies are additional to the one candidate export; source export length changes with this document |
| T incidental tool exports | Seven scout workspaces x four selected tooling files = **1,813,497 logical bytes created** | Normal teardown releases these; count their possible concurrent allocation, not seven whole candidate trees |
| E evidence bodies | Existing 68 before files, 136 logical and 136 artifact observations, 600 call observations and 600 standalone plans remain correct | 1200 plan-body serializations, not 1200 calls. M2c–e add 48 report observations, 48 before/after hash inventories and eight M2d generation query-plan observations. Functional/retry and safeguard formats add further records |
| E inner logs / outer reports | Existing 459 MiB successful-compliant F/G/H phase subset remains conservative | Other captures are not covered. Capture limits default to Infinity for async callers without maxBuffer; M1/C1 and earlier supervisors therefore need separate complete-output/failure accounting |
| E manifests / closeout | Seven independent stage manifests: started, affected-core, focused, full, check, final, verification | One append-only backup tree, not seven complete trees. One local restore of the final manifest; later verification receipts are not retroactively in that restore. Destination attempt.json/restoration.json, source outcome/backup-restoration and possible emergency/backup-failure records are additional |

The source-site indexes enumerate the mutations and serializers behind these
rows: constructor publication/seeding; literal SQL/property corruption;
transaction/body/commit failures; live-lock races; selected-file replacement,
growth/truncation, links and unlinks; recovery/retry; and their observations.
Mutation loops do not allocate another original unless they call a constructor.
Failure prefixes, path/argv/error envelopes and conditional retry output prevent
a single unconditional count of all bytes. Their upper bounds remain null,
rather than treating the sum of successful fixed bodies as complete evidence.

The 42 copied supervisor-negative directories in the full safeguards are another
explicit duplication: 12 missing-file +9 mismatch +21 invalid-process copies,
in addition to one actual supervisor control. The two-stream-plus-result subset
is conservatively at most 4.5 +42*2.5 = **109.5 MiB** of logical bytes under the
existing compliant phase limits, excluding process envelopes and outer logs.
This is additional to the 102-resource-phase/459 MiB subset, not included in it
(qualification-evidence.test.js:590–600). The default inactive-disposal test
intentionally deletes its own tiny fixture; do not generalize that exception to
qualification originals.

#### Separate output-boundary correction and residual proof obligations

**Unimplemented correction:** sizing admission currently permits
bounds.output.bytes <= outputBytes, while guard.received fails at
received >= outputBytes (qualify-m2h.js:112,130). A reviewed successful-output
bound equal to 67,108,864 bytes cannot promise completion. Future correction must
make admission and successful-output semantics consistent; this documentation
does not alter the guard or approve a one-byte margin as adequate. Pending and
post-trigger output, inner captures and complete failure evidence still require
their own bounds.

The complete source census now supplies command/constructor multiplicities and
a categorized write-site inventory. It does **not** supply SQLite/APFS allocation,
maximum observation age, write-completion/signal scheduling, pending pipe bytes,
whole-attempt serializer envelopes or unrelated-volume growth. The count of
owned process slots is not a bound on writing descendants. A byte-per-second
measurement cannot turn polling into a quota, and an abort trigger is not proof
that a successful retained run fits. Keep all five sizing bounds null and
validated:false; no independent approval is asserted.

#### Measurement selection after this census — none authorized or executed

Retained diagnostic recipes/worker dependencies still match, but the historical
source digest is not the new candidate digest. The 24-root database projection
is limited to the explicitly matching dimensions and omits publication metadata.
The two hot samples cover the five same-recipe M2h/safeguard copies only as
checkpoints; they do not bound eight differently seeded M2f/M2g hot copies,
117 non-hot copies, core/M2a originals, wide-pointer controls or concurrent peaks.
The old 38-safeguard manifest supplies actual file-format sizes, not a multiplier
for the full suite. The 23 selected storage safeguards establish mechanics,
not allocation or resource compliance.

Select only the following unresolved construction/state classes if a conservative
source/format derivation cannot discharge their stated need:

| Uncovered need | Smallest useful case selection | Evidentiary limit |
| --- | --- | --- |
| Omitted large-publication effects | Actual M2c, M2d and shared M2e publication paths, each schema, at N1000; the shared M2e case may continue as M2h R1000/F128 with all six calls | Three constructors differ; one M2h-only pair cannot establish all publication layouts. Prove equivalent row/path/transaction history before replacing 50 MiB contents with a metadata-only surrogate. Do not assume N1000 dominates N10 page layout |
| M2h duplicated plans and no-ops | Reuse those shared-constructor stores; retain both fresh calls and four no-ops, generation/preservation logical/artifact formats and per-call plans | No need to repeat already retained large:false endpoints solely for counts. Intermediate R/F or N cases are needed only where source reasoning cannot bound their plan/SQLite histories |
| Large functional DB/serialization shapes | Both schemas for Q8192/Q8193 and row/page/cumulative pointer cases; F129 publication/rejection and output-only F128 chain where no common page/file-allocation bound is established | R1000/F128 resource measurements do not cover these shapes. Reuse equivalent source-kind constructions only after exact state/serialization equivalence, not just matching file count |
| Raw-copy and hot-original allocation | One per distinct schema, base state and crash/recovery-prefix class not already covered: M2f/M2g hot histories, core/M2a hot bases, and non-hot restart/failed-recovery classes | Do not run all 130 copies merely to reproduce multiplicities. M2f's reused sequence and M2g's fresh sequence are distinct; before-COMMIT, after-COMMIT and failed-recovery journal states cannot be collapsed without proof |
| Complete serializers and closeout | Calculate frozen JSON bodies and source/path envelopes first; if needed, serialize one maximal record of each uncovered format using synthetic values and the derived file/path-count census | Includes nested manifests, negative controls, CLI inventories, failure objects and post-monitor receipts. Formatting samples cannot prove that an uncapped producer emits only that amount |
| Detection/shutdown reserve | Only after bounding producer concurrency, outstanding writes and closeout: a finite-write controlled case at that derived fan-out, including queued output and actual full-tree scan timing | Observed latency/growth can falsify an assumption, not establish universal OS/I/O bounds. Unrelated-volume growth needs an external operational constraint; no local synthetic case proves it |

This is a **conditional minimum by uncovered construction class**, not an
execution-ready matrix or new workload authorization. Exact cases can be
eliminated only by a documented bound/equivalence; otherwise their coverage
remains unresolved. The previously proposed four-store tranche is not launched
and is not sufficient to approve the whole policy. Its 512/128 MiB exploratory
allowances must not be promoted into validated containment/closeout ceilings.
Before any measurement authorization, derive its finite write/file budget,
retention/closeout reserve and stopping containment separately. No growth,
filesystem or real-time scheduling bound is manufactured here.

### Contained diagnostic launch contract, 2026-10-08 — NOT execution-ready

This is a launch-safety specification, not permission to provision storage or
run the tranche. Analysis records are retained separately at:

    /Users/zoltanka/Library/Application Support/pain-and-gain/qualification/m2h/diagnostic-launch-analysis-2026-10-08-e8p5nz/

The preceding census's “unimplemented” output-boundary finding is historical:
the subsequently reviewed two-file correction now requires a successful-output
bound strictly below the live threshold (qualify-m2h.js:96–113). It does not
validate any numerical policy. No code, fixture, frozen expectation or earlier
receipt is changed by this launch analysis.

#### Selected cases and purpose

Retain the proposed four-store tranche **conditionally**, as one paired group
per schema, with no overlap between groups and no retry after failure:

| Group | Store order | Parameters | Phase order and operational deadline |
| --- | --- | --- | --- |
| 1 | schema 1, N=10; then N=1000 | R=1000, F=128, large:true | generate 60,000 ms; operations 30,000 ms; preservation 60,000 ms |
| 2 | schema 2, N=10; then N=1000 | R=1000, F=128, large:true | Same; admit only after group 1 closes completely |

Use the unchanged combined M2e construction, M2h seeding, frozen schedule and
actual worker observation formats. These are six phases, not four independent
single-store workers. The existing worker checks paired N=10/N=1000 counters;
operations traverse all six frozen calls on N=10 before all six on N=1000.
Both schemas have different database/index layouts. Existing N=1000 max samples
omit large-publication rows; the earlier N=10 sample also has R=1/F=3. None
covers this paired state. The four cases are therefore useful for this specific
pairing/comparison, not proof that every intermediate N/R/F is dominated.
Source: replay-score-retirement-resource.cases.js:4–8 and
replay-score-retirement-m2h-worker.js:9–47.

Do not merely flip large:false in the historical diagnostic worker: its M2h
branch makes only two fresh calls per store, not the six-call/no-op schedule.
The historical supervisor's sampling and writes share its main loop and its
close-event wait is not the independent bounded pipe-reap contract below.
Its 512/128 MiB stop/admission allowances cannot contain this tranche's payload.

The complete tranche creates 48 fifty-MiB unrelated payload files:
**2400 MiB = 2,516,582,400 bytes = 2.34375 GiB**. Add 4*551858 base-artifact
bytes and 4*2*125*1024 extra-sidecar bytes: **2,519,813,832 logical bytes
created** before SQLite, journals, markers, directories, evidence, source
exports or publication coexistence. Do not subtract later retirement to admit
generation. There are 24 calls: eight fresh retirements and sixteen no-ops;
24 call observations plus 24 standalone plans give 48 plan-body serializations.
Generation adds 24 unrelated intents and 48 each of intent-file, payload and
property-reference rows; it seeds 8000 review rows across the four stores.
These are source-derived counts, not physical-byte bounds.

This tranche does not cover the distinct M2c/M2d publication paths, Q8192/Q8193,
wide-pointer controls, F129 rejection, output-only chains, hot journals,
117 non-hot snapshot states, full-suite concurrency or independent backup.
Do not append those cases to this launch or infer their adequacy from a pass.

#### Enforceable boundary and accounting scope

**Selected architecture requirement:** a fixed-size, non-resizable-for-the-run
APFS container backed by a dedicated physical partition/block-device extent
D, plus a separate fixed-capacity control-record container C. Neither may
share an APFS container with the protected host volume; C must not share D's
space pool. Use only already-identified or separately authorized diagnostic
media. Do not repartition the current system/evidence disk as an inferred
implementation step. No device, extent, mount or capacity has been selected.

All worker-writable storage must be confined to D: originals, SQLite and every
journal/WAL/SHM/lock/temporary state, inventories, plans, source exports,
inner/outer logs, receipts, manifests and all post-stop partial files. Within
D, account for filesystem/container metadata, allocation rounding, hard links,
open unlinked files, snapshots and background filesystem allocations. A fixed
physical extent bounds their aggregate device-addressable occupancy even if
sampling or shutdown never progresses; it does not bound write amplification,
cumulative I/O, elapsed time or prove the recipe completes before ENOSPC.
Never resize, spill, retry on another destination or delete evidence on failure.

An APFS quota can additionally limit a volume's file usage, but is **not used
here as a bound on all host physical effects**. Apple's local diskutil(8)
manual distinguishes fixed container capacity from competing volume allocations
and describes quota/reserve in terms of user file data (lines 929–970,
1285–1298). Apple documents shared container space and
[volume quotas/reserves](https://support.apple.com/guide/disk-utility/add-delete-or-erase-apfs-volumes-dskua9e6a110/mac);
[physical partitioning](https://support.apple.com/guide/disk-utility/partition-a-physical-disk-dskutl14027/mac)
is a different boundary. The physical-extent containment conclusion is an
engineering inference from that fixed backing capacity, conditional on enforcing
the write scope and prohibiting resizing.

A sparse image on the current host is rejected as sole containment: guest
capacity is not reserved host capacity. A nominal fixed-size UDRW image also
needs separate host allocation/metadata/snapshot/COW accounting; its guest
device size alone is not a proved incremental host-physical ceiling.
See local hdiutil(1):566–594,2037–2049 and Apple's
[disk-image formats](https://support.apple.com/guide/disk-utility/create-a-disk-image-dskutl11888/mac).
No image, quota or reserve was created or changed.

Require a reviewed OS-enforced write boundary for the launcher/worker identity,
not just TMPDIR or an application path convention. Workers must not write C,
the repository, the durable parent outside their mount, production evidence,
home caches or raw devices; forbid mount/resize privileges and escape through
uncontrolled descendants. A dedicated restricted identity or an explicitly
supported sandbox is a design prerequisite, not an available configuration.
Ordinary same-user permissions plus canonical paths do not enforce this scope.

D+C limits only the admitted diagnostic storage domains. OS swap, crash reports,
system logging, mount bookkeeping and unrelated host writers remain outside
that statement. Core-dump suppression, runtime/environment sanitization,
host-side-effect policy and a separately justified host allowance are needed;
RSS/heap ceilings are not disk quotas. Neither polling host free space nor a
local diagnostic establishes a bound on unrelated-volume growth. A global
machine-physical-storage guarantee is not supported by the available contracts.

#### Canonical paths and bootstrap compatibility

Let R be a newly reserved **direct child** of the existing durable M2h parent,
backed in its entirety by D; let Cpath be a separately reserved canonical
control destination under that parent, backed by C. These are placeholders,
not existing directories to reuse. Do not mount over the parent or any retained
attempt. Symlink redirection of receipts/tmp is incompatible with
qualification-evidence.js:30–33,55–74.

A separately reviewed privileged bootstrap must mount D before initializing
R's run.json/candidate/receipts/logs/inventories/tmp layout, with the producer
UID and 0700 ownership required by validateRun. Existing createRun allocates
the layout directly and does not provision or verify a mount: it is not this
bootstrap. The marker ID must match the basename; validateRun and context
must pass without weakening them. Mount identity, backing extent, device
identity and source-policy hashes must be recorded before any workload release.

Set TMPDIR exactly to R/tmp. Each of the four store roots is a direct child
named pain-gain-store-v3-fixture-..., with separate group-receipt directories.
tools/replay-store.js:63–69,211–215 requires that shape, a real canonical empty
root and the local-apfs declaration. The declaration does not prove media
eligibility/durability; removable or network-backed APFS is not automatically
eligible under ADR 0006's local-filesystem contract. A custom mount can be
compatible with realpath, but its
actual ownership, local APFS behavior and root-level service files are unproved;
manifest/ownership checks must not silently omit inaccessible volume files.

A disappearing/replaced mount must not expose a writable host underlay. Require
a non-writable underlay and enforced parent-path restrictions for producers,
plus mount/device-change failure detection. Do not fall back to a normal
directory. Existing helpers do not establish this protection. Cpath must remain
available to the independent guardian but unavailable to workers.

#### Output, observation and closeout accounting

| Domain | Finite contract or known subtotal | Status / failure semantics |
| --- | --- | --- |
| Inner capture + phase supervisor | Six completed-compliant phases * (two copies of two <=1 MiB streams + <=512 KiB parsed result) = **27 MiB** logical subset | Existing replay-review-m2f-process.js:7–15. Excludes process/error/argv envelopes, inventories and outer output; not an all-failure bound |
| Proposed outer raw spool | Six phase-wrapper commands * two streams * 1 MiB = **12 MiB** maximum retained prefix; aggregate equality is a stop | A diagnostic transport budget derived from six commands and the existing 1 MiB stream envelope, **not** a measured successful-output bound. Requires a byte-before-write capped collector; existing runCommand drains/writes after its trigger and is not that hard collector |
| Combined stream/result subsets | 27+12 = **39 MiB** | D only; do not charge duplicated bytes again as a new fixture. Full/failure envelopes remain additional |
| Actual worker evidence | Four before files; eight logical and eight artifact observations; 24 call observations; 24 plans | Full source formats retained, not shortened large:false surrogates; serialization-byte upper bounds remain null |
| Whole-tree inventories/manifests | Source identity; initial/phase/final metadata and one final content manifest, with explicit partial/failure state | All in D. Uncapped helper manifest/fileState/writeJSON paths do not supply a finite successful-size or latency bound. Never spill a full tree manifest to C |
| Post-stop ordinary closeout | No new worker phases, no backup, restore, raw snapshot, copy-out or retry | Remains in D. Complete only if existing retained files can be inventoried/hashed and closeout written; otherwise leave incomplete and rely on C's pre-existing ownership/intent evidence |
| Essential control lane | Proposed bounded frames below, immutable bootstrap/configuration and ownership records | C only. Physical allocation/metadata reserve remains null; a preallocated APFS file alone does not guarantee a future COW/fsync succeeds |

For a finite **proposed** control protocol, permit only typed ASCII/numeric
fields: version, UUID, source/policy SHA-256, sequence, phase/event enum, PID/
PGID, monotonic milliseconds, received/persisted counters, status/signal and
incomplete flag. Reject out-of-range integers and arbitrary strings, paths,
stacks, argv or nested objects. A maximum-width example is 411 bytes including
newline; a 512-byte frame slot accommodates that explicit schema, not arbitrary
error JSON. Retain the schema and proof with the launcher.

Allow 25 event slots: six phases * (intent, durable owner, completion) plus
arm, configuration binding, first-failure, TERM, KILL, pipe-closure and final.
At most one sample slot per 200 ms plus an initial sample over the 360,000 ms
operational window and 5000 ms shutdown window gives 1826 sample slots.
The proposed protocol therefore permits at most
**(25+1826)*512 = 947,712 logical frame bytes**, including stop closeout.
Slots are append-only, never recycled; no sample backlog/catch-up writes.
Exceeding any slot/field/counter limit stops the attempt as incomplete.
This is a design-level encoder bound, not an implemented or tested recorder,
nor a physical C reserve. Immutable bootstrap/configuration bytes, any separate
monitor/helper ownership, directory/journal/COW overhead and control-device
failure remain additional. If the final launcher needs more owned processes or
records, recensus the protocol before launch; do not silently raise the cap.

Raw output overflow or missing evidence makes that diagnostic incomplete:
retain the bounded prefix, counters and explicit unknown-unreceived flag.
Do not represent truncation as complete failure evidence or an accepted sizing
sample. A finite prefix cannot guarantee lossless retention of an uncapped
producer. If full failure output is mandatory for accepting a case, a source
bound on that output is still required; a passing small example is not enough.

#### Ownership and stop protocol

The independent guardian/control recorder must not run in a workload group or
depend on a worker's main event loop, data-volume writer, or sampler completion.
Before releasing each phase wrapper, persist and fsync its launch intent and
PID/PGID ownership on C using a gated bootstrap; no fixture code runs before
acknowledgement. Failed/blocked ownership registration kills the still-gated
group and blocks all later phases. Keep the in-memory owner set available to
the independent stop path. Review/contain all descendant creation; group
signaling and recorded PID absence alone are not exhaustive discovery.

On D exhaustion, output/field/slot overflow, missing/invalid observation, sampler
or recorder failure, lost heartbeat, mount change, signal or deadline: latch
failure once, stop scheduling, signal every owned group without first writing
a receipt, then escalate. Existing current-runner 2000 ms TERM grace and
3000 ms reap/pipe-closure window are preserved. C already contains ownership
and an uncompleted intent: a new failure receipt is useful but **not required
to know that the attempt lacks completion**. This survives exhaustion of D,
not failure/destruction of C or the entire machine. If C writes/fsync fail,
attempt only its bounded failure slot; never fall back to D or an unbounded
host log. Missing durable final completion is authoritative failure.

| Timing | Required operational setting | What it does not prove |
| --- | ---: | --- |
| Serial worker phases | 60,000 / 30,000 / 60,000 ms per schema; six phases total **300,000 ms** | Existing phase limits, not a guarantee that contained storage has the same performance |
| Metadata sample cadence | 200 ms target | Historical diagnostic choice; observation start/end and age must be recorded; checkpoints are not peaks |
| Staleness/control poll | 2000 ms / 20 ms target | Current proposal/control-loop values, not a supported OS scheduling or complete-scan latency bound |
| Whole attempt including closeout | **360,000 ms** operational abort deadline from guardian arm | Reuses the old diagnostic attempt cutoff as an experimental stop, not a measured completion bound |
| First failure to escalation | TERM immediately; KILL at +2000 ms; reap/pipe closure deadline +5000 ms | Independent deadlines from first failure, not delayed by a scan or successful receipt write |
| Worst configured outer stop sequence | At 360,000 ms latch; KILL target 362,000; closure target 365,000 | Not a hard real-time guarantee on a stalled kernel, device or unscheduled guardian |

One failed phase ends the entire tranche; there are not six successive shutdown
graces. Full-tree hashing/closeout also obeys the overall watchdog. At the reap
deadline, do not wait indefinitely for inherited pipes: retain their bounded
prefix, close collector ends and mark unreaped/open ownership as unresolved.
Do not unmount, delete or reuse storage while process/descriptor ownership is
unproved. Kernel I/O or scheduling stalls can defeat wall-clock targets; the
fixed physical boundary, not a growth-rate extrapolation, is the storage
backstop. Existing runner/helper code alone does not implement the independent
C lane or hard spool described here.

#### Capture points, acceptance and launch gates

Capture an initial source/geometry/configuration record and empty-root metadata;
after generation of each root retain the actual logical/artifact observations
and before-i.json; bracket each frozen call with metadata-only allocation
timestamps and retain its result/counters, call-observation and standalone plan;
retain final preservation logical/artifact observations; record phase
exit, group/pipe closure and the complete or explicitly partial final manifest.
Do not copy originals at checkpoints. Deduplicate dev/ino within allocation
walks; record file logical bytes and blocks*512 separately from volume/container
used/free observations. File sums cannot see open unlinked files or all APFS
metadata. Disclose any extra checkpoint instrumentation as diagnostic overhead,
and distinguish observation duration/oldest-entry age from the completion
heartbeat. Keep extra scans outside the operation's active instrumentation;
never perturb its counters and then compare them as if unchanged. Full per-call
checkpoint hooks are not present in the old diagnostic
worker; they require a separately reviewed diagnostic adapter, not edits to
frozen worker expectations or recipe bodies.

Accept a sample only with exact source/driver/config binding, all four unchanged
recipes and 24 expected calls, all required evidence, no containment/output/
monitor/recording failure, successful phase exits, known owner termination,
closed pipes and a verified final manifest. The physical ceiling can make an
attempt safe to fail while still making its measurements incomplete. Allocation
and latency observations remain samples; they do not establish universal peaks,
unrelated-host growth or qualification resource compliance.

**Launch is blocked.** The following configuration fields remain null, not
defaulted from the 32/2/20 GiB allowances or prior 512/128 MiB experiments:

- D backing identity, byte extent and enforced write-scope configuration;
- C backing identity, byte extent, immutable bootstrap byte count and physical
  metadata/COW/closeout reserve;
- complete inventory/plan/envelope/manifest allocation bounds, permissible
  successful-output bounds, and host-side-effect allowance;
- approved bootstrap/guardian/capped-spool/checkpoint-adapter source hashes,
  runtime/device eligibility and containment-failure control evidence.

The minimum next step is **not the four-store tranche**. First resolve a
specific authorized D/C backing layout and write-isolation mechanism, review
the small launcher/record format and statically size every out-of-D write.
Then, under separate authorization, a tiny sacrificial containment rehearsal
must test aggregate exhaustion across multiple files/journals, blocked and
failed C recording, mount loss/no writable fallback, 9/10/11-style output
boundaries, TERM resistance, pipe inheritance and guardian/main-loop stalls.
Retain its partial evidence and explicit closure failure where appropriate.
Its timing observations cannot prove universal latency; its purpose is to
falsify unsafe containment/ownership assumptions before any 600 MiB recipe.
No environment creation, rehearsal, capacity refresh or diagnostic execution
is authorized or performed here. Qualification floors remain 212.21875 GiB
local / 116.109375 GiB independent; independent-backup readiness is separate.

### Peak coexistence and unchanged floors

Let E be already occupied protected evidence, A the allocated complete new
attempt (including its retained raw copies), T transient allocation above its
final retained size, V additional local verification records, and M independent
stage/final manifests outside the copied tree. With one isolated local restore,
new local demand is `max(A+T, 2*A+V) + H`; total evidence-related occupancy is E
plus that demand. Independent demand is `A+M+H_backup`, not another local copy
and not one full copy per stage. Account for target allocation rounding without
compression/sparse/clone credit. Existing E is already deducted from measured
free space; do not add it again when comparing **new demand** with free space.
Do not delete earlier attempts or subtract product deletions to make a budget fit.

Runner constants remain unchanged: nominal A=96.109375 GiB, local/backup
headroom 20 GiB, local-with-restore floor **212.21875 GiB**, independent floor
**116.109375 GiB** (`qualify-m2h.js:13,59–68`). Ignoring T/V/M only for explaining
the old arithmetic, both floors allow **34 GiB total overhead** above payload;
they do not separately validate 32/2. The ledger neither proves insufficiency
nor proves sufficiency. Twenty GiB exceeds 20% of the nominal A, but is a policy
reserve, not measured transient demand. Another retained nominal full attempt
plus one restore would require `3*96.109375+20 = 308.328125 GiB` from an otherwise
unchanged starting pool. No automatic retry is budgeted. Last reported local
availability, 265.655 GiB, is historical/unreserved and was not refreshed here.

For the finite candidate above, **do not reuse the old floors as a sufficiency
claim**. The internal 20 GiB reserve is already included in `attemptBytes`; do
not add it again to A. Conversely, space needed outside the monitored tree is
not covered by that cap. The runner closes the monitor before `recordOutcome`,
final backup/restoration and verification records (`qualify-m2h.js:700–713`).
Let Cpost be additional source-tree closeout after the guard stops, with V/M as
above. If, and only if, the unproved reserve argument actually kept the guarded
tree at or below 116.109375 GiB, preserving an attempt at that ceiling plus its
restoration would require at least:

```text
local:       max(212.21875, 252.21875 + 2*Cpost + V) GiB
independent: max(116.109375, 136.109375 + Cpost + M) GiB
```

Cpost/V/M are expressed in GiB here. These expressions retain the old external
20 GiB headroom on each destination and conservatively charge the source and
restore for Cpost. They are conditional sizing expressions, **not new approved
reservations**; unknown transients, allocation overshoot and destination overhead
can raise them further. The external free margin after coexistence is distinct
from the internal failure bytes already charged in A. Existing evidence E,
including this audit, is already occupied space and must not also be subtracted
as future attempt allocation when capacity is eventually refreshed. Independent
stage manifests occupy M once each; stage copies update a single backup tree,
not a new full tree per checkpoint. Failure attempts are retained locally and
not automatically backed up by the runner. No disposal or reduced retention is
assumed to meet either expression.

**Conclusion: allowances remain unvalidated; qualification is blocked.** The
source census supplies the scheduled root/transition multiplicity ledger. A
replacement total still needs (1) allocation and lifetime bounds for those
functional/v2/CLI constructions, (2) same-recipe/schema SQLite and journal
allocation high-water evidence or a conservative page/index derivation, (3)
serialized logical/plan/manifest totals with their real duplication, and (4) an
explicit complete-output/failure-growth sizing argument. The surviving records
do not provide those bounds, and full resource execution was not authorized for
this audit. Future separately authorized measurements must preserve phase limits,
normal scheduling, failures and all required observations. The reviewed safeguard
scope now permits the disclosed metadata sampler during gates, unlike the earlier
diagnostic-only restriction; its interference requires fresh qualification.
Raise reservations if needed, never reduce workloads or
retention. Stage-boundary free-space checks are necessary but cannot bound growth
inside a stage; ENOSPC remains failure, not permission to discard evidence.
Independent-backup readiness remains unresolved and is not waived.

## Independent backup and restoration

**No concrete independent backup destination is evidenced.** Choosing one, its
owner/retention policy and sufficient capacity is an unresolved decision. Do not
invent a mounted disk, cloud location or completed Time Machine backup. Prior
`tmutil` inclusion proves eligibility only. A manifest or second folder/APFS
snapshot on the same internal device is not independent backup.

Before qualification, select a durable separately faulted destination (for example
an identified external volume or independent host) and verify its canonical
location/device identity, access controls, no expiry/eviction and capacity. Give
each run exactly one exclusive destination keyed by attempt ID, with one `tree/`
and append-only `manifests/<stage>.json`. A stage digest identifies its manifest,
not another cumulative tree copy. Copy a closed file only once; on subsequent
stages verify its existing bytes/mode/link topology without overwriting it.
Any changed existing file fails sealing instead of replacing historical evidence.
Back up the candidate/start receipt before launch; after each completed top-level
stage, pause new work while copying/verifying its closed evidence. Seal the whole
attempt after all children stop, for success, failure or interruption alike.
Never copy an actively changing SQLite tree or run a backup concurrently with
resource tests. Unreaped writers or a missing destination block sealing/acceptance.

Manifest every required file with relative and original absolute path, type,
length, SHA-256, mode, symlink target and original device/inode/link/allocation
observations; include empty directories and deliberate missing-path records.
Preserve raw databases/journals/locks without opening/recovering them. Verify
source stability around manifest creation, destination file set/bytes and
manifest digest independently. Preserve symlinks without traversing outside the
allowlist; retain hard-link relationships only inside an isolated backup, never
link back into originals. Any platform metadata limitation must be explicit and
must not be mistaken for identity preservation.

Before qualification, validate the chosen independent destination and this
backup/restore mechanism using a **small** synthetic attempt. Record its concrete
source, backup, restored path/device, manifests and verification receipts. Local
same-disk safeguard copies validate the mechanism only; they are not that proof.
Only **after** a complete attempt's evidence exists and every child is quiescent,
verify its full backup and perform its complete isolated restoration; this must
finish before independent acceptance, not before the evidence exists.

Restore to a new isolated directory, compare file set, bytes and restorable
metadata to the manifest, and record verification commands/exits and original-to-
backup-to-restore mappings. No test, SQLite recovery or qualification is performed
on the originals during verification. Restored inode/device identities necessarily
differ; their recorded historical observations remain evidence, not recreated
identities. Keep original trees and paths for review, including failures and
pre-recovery snapshots. Retain manifests and backup/restore verification receipts
on both destinations with an append-only chain (a receipt does not hash itself).
No disposal, expiry or historical-receipt replacement follows from backup success.

## Implemented boundary and acceptance checks

Exact new files:

- `tools/qualify-m2h.js`: preflight, command orchestration, exclusive receipts,
  sealing and explicit backup/restore verification; no cleanup functionality.
- `tests/fixtures/qualification-evidence.js`: scoped opt-in disposal guards,
  registration, bounded process capture and required state serialization.
- `tests/fixtures/replay-score-retirement-v2-cli.js`: isolated replacement CLI
  compatibility check, not a frozen-oracle generator.
- `tests/unit/qualification-evidence.test.js`: tiny synthetic retention, runner,
  process-failure and manifest/restore controls, with no resource recipe.

Exact existing-file edits are the 12 `tests/unit/` files and four
`tests/fixtures/` worker files named in the first five disposal-table rows;
`tests/fixtures/replay-score-analysis-m2d-process.js` and
`tests/fixtures/replay-review-m2f-process.js` for output capture; and these M2h
evidence sites:

- `tests/fixtures/replay-score-retirement-m2h-worker.js` (phase inventories and
  failure counters/plans);
- `tests/fixtures/replay-score-retirement-m2h-faults.js` (intermediate receipts,
  pre-recovery state and synchronous-child output);
- `tests/fixtures/replay-score-retirement-fixture.cases.js`,
  `tests/fixtures/replay-score-retirement-controls.cases.js`,
  `tests/fixtures/replay-score-retirement-boundaries.cases.js`,
  `tests/fixtures/replay-score-retirement-concurrency.cases.js`,
  `tests/fixtures/replay-score-retirement-recovery.cases.js` (persist existing
  actual observations/child events at required state transitions).

Also edit `tests/unit/replay-review-fixture.test.js`,
`tests/unit/replay-score-review-fixture.test.js`,
`tests/fixtures/replay-review-m2f-faults.js` and
`tests/fixtures/replay-score-review-m2g-faults.js` solely at their existing child
capture/state-retention boundaries described above. Their roots already survive;
no new resource generation or scheduling change is proposed.

The three review-correction additions are
`tests/fixtures/replay-combined-analysis-m2e-worker.js`,
`tests/fixtures/replay-review-m2f-worker.js` and
`tests/fixtures/replay-score-review-m2g-worker.js`: persist their already computed
full generation/preservation inventories and per-call partial observations,
just as for M2c/M2d/M2h. The implementation boundary is **four new and 32
existing code files**, plus this existing readiness document. No additional
implementation files or package command changes are included.

Exact existing-code allowlist (32 paths):

- `tests/unit/replay-store.test.js`
- `tests/unit/replay-store-payloads.test.js`
- `tests/unit/replay-catalog.test.js`
- `tests/unit/replay-other.test.js`
- `tests/unit/replay-legacy-reader.test.js`
- `tests/unit/replay-analysis-fixture.test.js`
- `tests/unit/replay-score-analysis-fixture.test.js`
- `tests/unit/replay-combined-analysis-fixture.test.js`
- `tests/unit/replay-logs.test.js`
- `tests/unit/replay-score-sources.test.js`
- `tests/unit/replay-analysis.test.js`
- `tests/unit/replay-score-analysis.test.js`
- `tests/unit/replay-review-fixture.test.js`
- `tests/unit/replay-score-review-fixture.test.js`
- `tests/fixtures/replay-analysis-m2c-worker.js`
- `tests/fixtures/replay-score-analysis-m2d-worker.js`
- `tests/fixtures/replay-combined-analysis-m2e-validation.js`
- `tests/fixtures/replay-combined-analysis-m2e-faults.js`
- `tests/fixtures/replay-score-analysis-m2d-process.js`
- `tests/fixtures/replay-review-m2f-process.js`
- `tests/fixtures/replay-score-retirement-m2h-worker.js`
- `tests/fixtures/replay-score-retirement-m2h-faults.js`
- `tests/fixtures/replay-score-retirement-fixture.cases.js`
- `tests/fixtures/replay-score-retirement-controls.cases.js`
- `tests/fixtures/replay-score-retirement-boundaries.cases.js`
- `tests/fixtures/replay-score-retirement-concurrency.cases.js`
- `tests/fixtures/replay-score-retirement-recovery.cases.js`
- `tests/fixtures/replay-review-m2f-faults.js`
- `tests/fixtures/replay-score-review-m2g-faults.js`
- `tests/fixtures/replay-combined-analysis-m2e-worker.js`
- `tests/fixtures/replay-review-m2f-worker.js`
- `tests/fixtures/replay-score-review-m2g-worker.js`

Keep equivalence assertions, frozen transforms/oracles, production tools, package
commands, recipes, root checks, reviewed plan and historical documents/receipts
unchanged. The existing `tests/unit/` edits also capture their inline/synchronous
worker outputs. Do not use a preload monkey-patch or change a public storage API.
If the evidence closure needs another source change, identify it for review
instead of silently widening this list.

The authorized implementation uses small synthetic checks for:

- Default execution launches nothing; ordinary test disposal is unchanged;
  valid evidence mode retains success, thrown failure and interrupted roots.
  Invalid paths, symlinks, foreign ownership, existing attempts and malformed
  activation fail safely; no production path is accepted.
- A real deletion-under-test still removes its selected file, keeps its absence
  assertion and preserves prior inventory plus the unrelated remainder. Close,
  primary-error and cleanup-attempt semantics survive retention instrumentation.
- Child success/nonzero exit/spawn error, timeout, TERM resistance, descendant
  pipe holders, overflow, write failure and interruption leave distinct accurate
  receipts/logs; shutdown is bounded and failure can never become pass.
- A tiny restart fixture's raw pre-recovery state survives without opening the
  copied database; ordinary explicit recovery/retry assertions still run on the
  live root. Evidence writes do not enter operation counters; phase timing still
  includes required evidence emission and closure. Limits and schedules diff equal.
- Tampered/missing/extra backup files fail verification; exclusive isolated
  restoration matches a tiny manifest without touching originals. Same-device
  copies cannot satisfy independent-backup checks.
- Source/protected-state hashes match before/after; doc links, JSON, syntax and
  tracked/new whitespace pass. The two-schema equivalence test may be narrowly
  repeated only under separate implementation authorization; no resource gates
  are needed to test the retention plumbing.

## Current implementation, operation and blockers

`tools/qualify-m2h.js` defaults to `--plan`, which launches no tests. Future
execution requires `--execute <reviewed-config.json>`; no executable configuration
or independent destination is supplied by this task. The config must bind
`candidateDigest`, independently reviewed readiness, validated capacity
allowances, exact `runtime` (Node/SQLite/platform/arch), a source-bound
`examplesReview`, `backupParent` and a concrete `backupProof`. The latter
includes `source`, `backupParent`, `backupDestination`, `backupDevice`,
`manifest`, `verified`, and `restoration.target/verified`; both backup and
restored bytes are reverified. This initial implementation supports an explicitly
chosen writable external APFS destination on independent physical storage. Other
backup mechanisms need separate review; none is inferred or searched for.

The runner snapshots the explicit source/test/package closure (including both
receipts, plan, addenda and frozen oracles), records Git/index/worktree metadata,
exports the receipt-pinned BASE closure, and compares settled source/protected
state after execution. Native commands run in the checkout so the build-id/Git
check retains its meaning; regression subjects and isolated CLI use copied
candidate tools. No production evidence is in either closure. Environment
records are allowlisted; Node/npm executable identity, runtime, disk and CPU
details are recorded without secrets. The prescribed stage commands and default
test concurrency are unchanged.

Resource workers serialize already computed full inventories and available
per-call results/counters/plans before assertions, even on operation rejection.
M2c/M2d/M2e inventory values retain their original full artifact maps;
M2f/M2g/M2h retain both logical tables and artifact maps. Inline M1/C1/M2a/M2b
observations and full raw worker logs supplement their retained original fixtures.
No missing measurement is reconstructed after a suite. Evidence serialization is
incremental, but these changes add I/O/RSS/allocation and omit whole-root teardown
work, all within unchanged measured phase limits. Full validation of their
resource impact belongs to a future authorized run, not the tiny safeguards.

Fault-operation wrappers record results/errors, cleanup attempts and physical
file presence before assertion/retry; raw snapshots precede recovery/lock aging,
including another snapshot after failed recovery. Existing logical observations
are saved before later calls overwrite state. Expected SIGKILL/nonzero children
remain observed outcomes: parent assertions establish their expected semantics.
A capture error/overflow or missing completion is never classified as success.
Original supervisors still own their deadlines, stream caps and TERM/KILL
policy; evidence capture does not replace those policies. Unbounded legacy
streams are streamed to disk rather than assigned a new M2h-sized cap.

Outer stages stream complete output, require exit plus pipe closure, and stop
scheduling after failure/interruption. No new broad suite timeout substitutes for
inner gates. Exclusive process-owner receipts also cover nested safeguard groups;
any still-live recorded PID/group prevents stable sealing. Backup/restoration
failure receives a separate nonqualifying receipt. TAP/default-spec summary failures, skipped/
cancelled/todo cases, missing/duplicate required predecessor phases, missing full
inventories, missing M2h groups/counters or incomplete worker capture prohibit an
execution pass. Expected negative safeguard namespaces are nested inside the
attempt's `tmp/`, so their fixtures and receipts enter the same backup without
poisoning required successful worker completion. They remain separate outcomes.

Backups are append-only to one attempt destination. Verification checks bytes,
file set, modes, symlink targets and internal hard-link relationships; copied
trees never hard-link to originals. Device/inode/allocation/mtime observations
remain in original manifests; copied identities and filesystem timestamps are
not claimed identical. Original live paths and required pre-recovery copies stay
in place. One isolated full restore plus its appended verification receipt is
budgeted; no per-stage restore or cumulative stage copies are created. A failed
copy is retained and blocks acceptance, never overwritten/repaired automatically.

The source-derived 62.109375 GiB payload and provisional 96.109375 / 116.109375 /
212.21875 GiB reservations above remain lower bounds. The launcher now checks
both independent pools after backup proof verification and again just before
starting the storage monitor. The second decision goes into `receipts/started.json`
under `admission`. An early failure reports the affected directory and available,
required and missing bytes, with unknown values for unreliable measurements.

The source-bound sizing record must also include positive safe integer byte
bounds for `closeout` (C, extra source-tree writes after monitoring),
`verification` (V, additional local restore and verification overhead) and
`backupMetadata` (M, independent manifests and destination overhead). Each
needs the same justification and hashed measurement evidence as the earlier
bounds. Old five-bound reviews cannot admit a new run. Use the reviewed
`attemptBytes` ceiling A once for all simultaneous payloads, fixtures, evidence,
transients and shutdown allowance. Evidence must cover generated output.
Include allocation rounding and any additional concurrent demand in the review.

- Local demand is `2 × (A + C) + V`, including one isolated restore.
- Independent demand is `A + C + M` for one evolving backup tree.
- Add 100,000,000,000 bytes to each pool, using the larger of that reserve and
  `lowWaterBytes + 1` locally. Require at least the existing total minimums of
  212.21875 GiB local and 116.109375 GiB independent, or higher `localGiB` and
  `backupGiB` overrides rounded up to whole bytes. Shared or unidentified
  backup pools fail the independent-backup requirement. Separate partitions
  on the same backing disk also fail, even with different APFS containers.

Capacity measurements reserve no physical blocks. The calculation assumes
an isolated attempt. It cannot bound unrelated writers or monitor overshoot.
Closed-stage allocation observations and
fresh free-space checks are recorded outside resource clocks; no clone or
compression savings are assumed. The 32/2 GiB allowances are **unvalidated**,
not established bounds. Config approval alone is not evidence of their adequacy.

Blocking future execution: independent review of this patch and CLI replacement;
validated nonpayload allowances and refreshed device capacity; a selected,
policy-reviewed independent destination with completed small backup/restore
proof; source-bound documentation/example and runtime review. After a separately
authorized complete run, full backup/restoration verification and independent
evidence review still precede any acceptance. Historical loss remains permanently
disclosed under the already-approved basis. Neither historical receipt qualifies
M2h, and no passing subset can be pooled with a later attempt.

## Bounded validation and preservation

Only small readiness safeguards and syntax/document checks are authorized here.
No M1/C1/M2 resource workload, affected-core/focused/full qualification suite,
cleanup of existing evidence, production operation, Git staging, commit or push
is performed. Tiny synthetic deletion and restore checks create their own
exclusive inputs; they do not restore or remove any existing evidence.

Safeguard attempts and their exact source snapshots, stdout/stderr, started/
completed receipts, fixtures and manifests are retained under
`/Users/zoltanka/Library/Application Support/pain-and-gain/qualification/m2h/`.
Earlier failed safeguard attempts remain separate, never overwritten:
`readiness-safeguards-2026-10-07T13-38-32.758Z-44cc6a7e-f06a-4bcb-8f4f-140e6e3a1e9b`
(8/10; test-child duplicate import and same-device precheck placement) and
`readiness-safeguards-2026-10-07T13-48-00.692Z-e746b552-4e64-4b6b-8e3a-b9f1bd9f644d`
(11/12; noncanonical-path test accidentally normalized its input).
A subsequent 14/14 safeguard run is retained at
`readiness-safeguards-2026-10-07T13-49-46.198Z-d9b18468-8e0c-4b1b-8dbf-eb225b2426a9`.
After nesting negative safeguards within the attempt's backup closure and adding
source-bound static/runtime checks, another 14/14 run is retained at
`readiness-safeguards-2026-10-07T13-53-48.669Z-eca619c9-47b4-44cd-9441-57ddf3ee1b93`.
A default-reporter run at
`readiness-safeguards-2026-10-07T13-57-02.399Z-7e29220e-26ee-4c68-9b43-fe41d3a40b04`
passed 15/15 safeguards but its outer summary check rejected Node 24's spec
format. The parser now validates complete TAP **or** default-spec final counters
without changing prescribed commands; this failed validation remains disclosed.
The corrected final default-command run passed 15/15, with complete-summary,
quiescence, JSON, links/anchors and changed-whitespace checks passing:
`readiness-safeguards-2026-10-07T13-58-30.840Z-2395532f-5850-451f-a5f2-39fd56036689`.
These are small implementation checks, **not qualification**. Later validation
receipts identify any post-review corrections and their exact candidate snapshot.

Preservation comparisons exclude only the explicitly authorized readiness files
above. They cover the existing two-schema correction assertions, production code,
frozen expectations, reviewed plan, addendum, both historical receipts, HEAD,
refs/index, prompt deletion and trial-worktree registration/metadata. Trial
contents are not read or hydrated; production evidence is not read or hashed.
All readiness changes remain unstaged for independent review. M2h remains
unqualified.
