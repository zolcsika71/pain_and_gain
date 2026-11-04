# M2h acceptance and durable-retention addendum

Date: 2026-10-07. Starting HEAD:
`0a88261fba55e2ce973c82596bb8f44e00a23565`.
Status: **M2h remains unstaged and unqualified. Preparation only; no fresh
qualification or publication is authorized by this addendum.**

## Approved acceptance basis

On 2026-10-07 the user explicitly approved assessing fresh evidence independently
with the historical retention failure permanently disclosed. That acceptance
decision is settled and does not require approval again. It does not waive any
workload, limit, frozen expectation, future retention requirement or subsequent
independent review required by the [reviewed plan](replay-storage-v3-m2h-plan-2026-10-07.md).

The [original receipt](replay-storage-v3-m2h-run-2026-10-07.json), `runs[2]` and
`resourceSummary.failures`, reports 1,629/1,632 passes, two schema-1 generation
deadlines over 60 seconds and one preservation peak of 257.53125 MiB against
256 MiB. The [later receipt](replay-storage-v3-m2h-qualified-run-2026-10-07.json),
`runs[2]` and `resourceSummary`, reports a separate 1,633/1,633 run and 54 passing
resource phases. Neither historical receipt establishes accepted qualification.
Their supporting logs, inventories and fixture trees were missing at the prior
reconciliation; the known historical `qualificationScripts` runner at
`/tmp/pain-gain-m2h-qualification-MrqXru/run.mjs` is still absent. No backup search
or recovery was performed in this preparation task.

The receipts, frozen oracle and transform survive unchanged. The original
receipt SHA-256 remains
`9b9eeb3feb80902301cccbc3b6f51ea641e31c98827902815c4e4240f5b6f340`.
The later receipt's label and source correspondence do not replace unavailable
execution evidence. Preserve both receipts and the historical implementation
record without rewriting their claims. A new run supplies new evidence: it
cannot recover historical states, erase failures, satisfy historical retention
retroactively or pool earlier passing subsets into a qualification.

## Minimal correction and scheduling

The existing [equivalence control](../../tests/fixtures/replay-score-retirement-boundaries.cases.js)
now registers once for each schema in `[1, 2]`, includes the schema in its name,
and passes it to fixture creation. All existing assertions remain: both source
kinds, F=3/8/128, 1,000 reviewers, maximum ordinals, absent original status/presence,
input immutability and retiring-input rejection. No helper, frozen transform,
oracle, resource recipe or limit changed. The corrected test has a new hash;
the historical later-run snapshot does not describe these corrected bytes.

The single [M2h entrypoint](../../tests/unit/replay-score-retirement.test.js)
continues to register all six case modules. Consolidation complies with the
plan's explicit normal-concurrency command and fixed group/phase requirements;
the plan does not demand six separate files. It does change simultaneous M2h
fixture activity and overlap with other test files. Future receipts must name
the consolidated topology, without claiming equivalent contention, unchanged
stress exposure or a diagnosed cause of the historical generation timeouts.
Do not restore six entrypoints merely to mimic the former layout. Keep explicit
process-race latches, group ordering, fresh stores and all budgets unchanged.

## Durable destination and verified properties

The parent was created and checked at:

```text
/Users/zoltanka/Library/Application Support/pain-and-gain/qualification/m2h/
```

Every attempt must exclusively create a unique run directory here, failing if
the chosen name exists. It must contain `candidate/`, `receipts/`, `logs/`,
`inventories/` and `tmp/`. Supply its canonical `tmp/` as `TMPDIR` to the top-level
process and every child. Record that environment change; do not change the
[root checks](../../tools/replay-store.js), fixture prefixes or marker bindings.
Fixtures remain direct children of resolved `os.tmpdir()`.

Preflight at 2026-10-07T13:06:42.136Z verified every ancestor and run directory
as a real canonical directory, with no symlink or dataless flag. Newly created
parent/run directories have mode 0700. The location is outside OS-managed
temporary parents and cloud-document roots. `diskutil info /dev/disk3s5` reports
an internal, fixed, writable APFS Data volume at `/System/Volumes/Data`, with
FileVault enabled. Exclusive file creation, fsync and subsequent reads verified
writability. The narrow test actually created and reopened both schema fixtures
with inherited `TMPDIR`, exercising the unchanged root checks successfully.

`tmutil isexcluded` reports `[Included]` for this run. This establishes backup
eligibility only: no completed backup or restore verification was established.
No exhaustive claim is made about user-installed cleanup jobs. This namespace
must be excluded from any such job and from cloud eviction; no automatic expiry
or deletion is permitted. Local APFS snapshots are not a substitute for a
manifest-verified independent backup. Recheck these properties before a future
run; do not silently switch filesystems to obtain capacity.

## Cleanup audit: fresh qualification remains blocked

`TMPDIR` redirection alone does **not** satisfy retention:

| Existing path | Observed cleanup |
| --- | --- |
| `tests/unit/replay-store.test.js:20,729` | Fixture/recovery roots removed in teardown, including after failures. |
| `tests/unit/replay-store-payloads.test.js:17,188` | Ordinary fixtures and the 600 MiB scale root removed in teardown. |
| `tests/unit/replay-catalog.test.js:31,439` | Ordinary fixtures and both catalog scale roots removed in teardown. |
| `tests/unit/replay-analysis-fixture.test.js:20,327` | Ordinary and paired M2c scale roots removed in teardown. |
| `tests/unit/replay-score-analysis-fixture.test.js:22,158` | Ordinary roots removed; successful M2d scale roots and receipts removed. |
| `tests/unit/replay-combined-analysis-fixture.test.js:18,157` | Ordinary roots removed; successful M2e scale roots and receipts removed. |
| `tests/fixtures/replay-analysis-m2c-worker.js:91,133` | Worker fixtures removed in `finally`. |
| `tests/fixtures/replay-score-analysis-m2d-worker.js:90` | Worker fixture removed in `finally`. |
| `tests/fixtures/replay-combined-analysis-m2e-validation.js:78` and `replay-combined-analysis-m2e-faults.js:78` | Successful control fixtures removed in `finally`. |

The repository-wide scan also found teardown removal in replay logs, other,
score sources, analyzers, legacy reader, historical-index, scout-screen and
build-id tests. These are synthetic test paths, not authorization to touch real
evidence. Required affected-core/focused/full executions include cleanup paths
above. Retention across all required outcomes therefore needs a separately scoped,
reviewed correction before qualification; this task changes none of those paths.
Distinguish disposal teardown from the authorized file deletion, lock cleanup
and fault injection that assertions test. Do not globally intercept `rm`/`unlink`,
mask errors, bypass assertions or alter measured phase work to retain fixtures.

M2h's own helper registers handle-close only and reports the fixture root
(`tests/fixtures/replay-score-retirement-m2h-helpers.js:39`). Its resource case
has no root-deletion teardown. The phase supervisor writes bounded output and
process receipts, including failures. No M2h root-disposal path was found.
The prior outer qualification runner is missing, so its cleanup and interrupt
handling cannot be audited. A replacement qualification runner must be reviewed
before execution; the retained narrow-validation script is not that runner.

## Required future evidence and capacity

Before a run, retain the exact candidate and dependency bytes through an explicit
source allowlist, HEAD/refs/index/status, exclusions, source hashes, unchanged
plan/oracles/receipts, and runner/export/generator scripts and provenance. Never
snapshot production evidence, caches or dataless worktrees as part of this step.
Do not regenerate frozen expectations to compensate for missing historical
generator files; preserve their hashes and disclose unavailable provenance.

Use append-only, exclusive attempt identities. Retain exact commands/environment,
start/end times, exits/signals, before/after source correspondence, complete outer
stdout/stderr and all bounded supervisor output; output overflow remains failure.
Keep per-phase/process receipts, logical/artifact inventories, path/size/hash and
device/inode/link/allocation observations, per-call counters, query plans and
every required fixture for pass, failure, cancellation and interruption. Write
the initial run receipt before spawning children. Record interrupted/incomplete
closure honestly; preserve partial files and diagnose unreaped children before
making a stable snapshot. Never overwrite an earlier attempt or retry into its
mutated stores. Retain original paths and failure states for independent review.

After child termination and closure, flush receipts/logs and create a manifest of
all retained files and required metadata. Copy to a separately identified durable
backup destination, verify destination bytes against that manifest, and record
the backup mapping and a verified isolated restoration. Retain originals; a
copy cannot reproduce inode identity. Backup work must not replace preservation
inside resource phases or introduce concurrent copy load into a running suite.
No backup destination/completed backup was established here. Any future disposal
requires separate explicit retention authorization and lossless verification.

Preflight `statfs` reported **291,584,098,304 available bytes (271.559 GiB)**;
`df -k` reported 284,750,184 KiB available shortly afterward. These are observations,
not reserved capacity. One complete M2h resource workload requires 36 × 600 MiB
= **21.09375 GiB** of unrelated payloads alone; an additional full copy requires
at least **42.1875 GiB combined** for that component. This excludes selected
artifacts, SQLite data, functional fixtures, affected-core/focused gates, logs,
source snapshots, prior attempts, backup/restore verification and headroom.
Each further full attempt adds another 21.09375 GiB payload minimum. The observed
free space exceeds that lower bound, but the complete command-by-command peak
allocation and independent backup capacity have not been budgeted. Finish that
budget and recheck free space before qualification. Insufficient capacity blocks
execution; it never permits smaller workloads or deletion of protected evidence.

## Narrow validation and handoff

Retained correction-only run (not qualification):

```text
/Users/zoltanka/Library/Application Support/pain-and-gain/qualification/m2h/schema-correction-20261007-Txoq6c/
```

With this run's `tmp/` inherited as `TMPDIR`, executed:

```sh
node --test --test-reporter=tap \
  --test-name-pattern='^M2h [12] final-effect evaluation is exactly the frozen full simulation$' \
  tests/fixtures/replay-score-retirement-boundaries.cases.js
```

Result: **2/2 passed**, zero failures/skips/cancellations, exit 0, 6.848 seconds
reported test duration. Both source kinds and three F values ran within each
schema control. The actual fixture construction did not set `large:true`; the
F extensions are pure logical inputs. No 600 MiB workload, resource phase,
affected-core/focused suite or full qualification was run.

`receipts/started.json` and `completed.json` record the exact executable,
environment, outcomes and hashes; `receipts/preflight.json` records filesystem
checks. `candidate/source/` retains source bytes, `inventories/source-before.json`
and `source-after.json` match, and `logs/equivalence.*.log` preserve complete output.
`inventories/fixture-files.json` records all 30 surviving files, 14,605,015 logical
bytes, under `tmp/pain-gain-store-v3-fixture-o59U4K` and
`tmp/pain-gain-store-v3-fixture-we1ViJ`. Neither fixture was deleted or archived.
The run is local evidence only; backup verification remains outstanding.

Leave this two-path patch unstaged for review. Next work is the separately scoped
retention/runner correction and complete capacity/backup readiness check; only
then may a separately authorized fresh qualification begin. The historical-loss
acceptance decision is already approved. Fresh passing evidence still requires
subsequent independent review, and no production activation follows automatically.
