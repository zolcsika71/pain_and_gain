# Storage v3 M2h: fixture-only exact-score retirement

Date: 2026-10-07. Status: proposed implementation contract, awaiting independent
review and separate implementation authorization. Published BASE:
`a14cac014b1c7ec7db50250699437917cb6d5036`.

This document reserves **M2h**, the next unused identifier after M2g in the
repository inspected for this task. The committed roadmap does not prescribe
that ordering. Choosing exact-score retirement is this plan's bounded slice of
remaining M2 integration. All new limits and qualification results below are
**unmeasured**; this planning task implements and executes nothing.

Authority: [ADR 0005 score lifecycle](../decisions/0005-replay-frame-scoring-evidence.md#publication-and-review-lifecycle),
[ADR 0006 lifecycle contracts](../decisions/0006-replay-storage-v3.md#review-and-lifecycle-contracts),
[score retention](replay-evidence-contract.md#replay-score-source-retention) and
the [retention diagram](../diagrams/replay-score-retention.puml).

## Scope and prerequisites

Retire one explicitly selected, fully reviewed score record in a marked
temporary schema-1 or schema-2 fixture. Verify its owned response and every
record/reviewer-owned sidecar, persist complete deletion authority, checkpoint
deletions, then publish the exact score tombstone atomically with operational
record removal. Completion remains a caller assertion. M2g done alone retains
all artifacts and never implies that this retirement request was made.

Completed prerequisites are [M1](replay-storage-v3-m1-2026-10-03.md),
[C1](replay-catalog-c1-2026-10-04.md),
[M2f](replay-storage-v3-m2f-2026-10-06.md) and
[M2g](replay-storage-v3-m2g-2026-10-06.md), with the
[M2g representation/locking plan](replay-storage-v3-m2g-plan-2026-10-06.md).
The [M2e consumer](replay-storage-v3-m2e-2026-10-06.md) supplies snapshot/analyzer
regressions. Existing qualification covers only those recorded bytes and scopes.

Necessary implementation work is the separate adapter, bounded locked retirement
facts/inventory and verification, typed exact finalization, and error-precedence
corrections in any shared hashing/directory-close path it uses. Reuse existing
owner locks, SQLite settings, transaction and file-checkpoint machinery. Do not
expose SQL, arbitrary path deletion, an untyped transaction callback or a new
general administrative API through the adapter. No schema/index, payload-format
or dependency change is planned; report a necessary expansion before proceeding.

Excluded: log completion/cleanup, reconciliation, imports, map administration,
waiting-status migration, caches, historical/scout wiring, production dispatch,
broader v2 integration, C2 catalog files/events, M3 migration/rehearsal and M4
cutover. Do not call v2 lifecycle commands to implement v3 retirement. Do not
repair files, sweep directories, remove empty directories, adopt orphan files,
or infer cleanup from analyzer success, age, process exit or catalog citations.

## Separate fixture interface

Proposed `tools/replay-score-retirement-fixture.js` exports:

```text
retireFixtureScore({root, schemaVersion, replayId, fingerprint})
  -> Promise<retirementResult>
```

Accept exactly four own data properties on an object whose prototype is
Object.prototype or null. Reject accessors without evaluating getters, missing
keys, symbols and unknown options. Copy primitive inputs before awaiting.
Malformed options/root/schema types are INVALID_ARGUMENT, extra options are
UNSUPPORTED_OPTION, unsupported numeric schema is UNSUPPORTED_STORE, malformed
identities are INVALID_IDENTITY. Schema is numeric 1 or 2; replay ID is lowercase
24-hex and fingerprint lowercase 64-hex. Do not trim or normalize. There is no
taskId, collection, action, timestamp, recovery flag, operation ID, path, batch,
default root or caller-supplied deletion callback in this public interface.

Reuse the canonical direct temporary-root marker/prefix, declared local APFS and
qualified native runtime checks. Lazy-open openStore in write mode for schema 1
or openCatalog in write mode and use its evidence handle for schema 2. Close the
owner handle on every path. Keep existing v2 cleanupScoreSource/score-cleanup,
their import isolation, and M2f/M2g interfaces unchanged. No production caller
imports or dispatches to this adapter.

Return exactly the following detached fields; preflight native JSON size at
4 KiB before any mutation or deletion. No paths, arbitrary metadata, live
capabilities, artifact lists or analysis-verification flags escape.

| Field | Representation |
| --- | --- |
| kind | retired or already-retired |
| collection | score |
| replayId, fingerprint | Exact requested identities |
| changed | Whether this successful call committed any mutation |
| resumed | Whether this call entered with validated retiring state |
| filesPlanned | F for a current record; null for an already-retired call |
| filesUnlinked | Actual successful unlinks during this call, 0..128 |
| filesCheckpointed | Pending-to-deleted checkpoints committed by this call, 0..128 |
| committedTransactions | Exact successful mutating commits during this call, 0..130 |
| generation | Resulting exact unsigned decimal string |
| tombstone | Exactly sourceType, replayId, fingerprint as defined below |

Already-retired has changed/resumed false, zero three counters and null
filesPlanned. Exceptions remain exceptions; do not fabricate a successful result
or replace a primary thrown value to attach progress. Retained test receipts
inspect durable progress separately after an error.

## Locked selection and admitted representations

Use one withWriter callback for the complete request, including file verification
and deletion. Root/marker, descriptor/store identity and writable connection are
revalidated after lock acquisition. Preliminary/public getRecord, getReview,
pageReviews, pagePayloads or pageOperations calls authorize neither mutation nor
a no-op. Do not acquire nested snapshots or release the lock between decision,
preparation, deletion checkpoints and finalization. File IO stays outside short
synchronous SQLite transactions; await every owned file operation.

Add narrow writer-lifetime-bound readScoreRetirementFacts and
pageScoreRetirementInventory capabilities. The latter has a fixed, enumerated
section selector, not arbitrary SQL/owners. Reuse pageScoreReviewCheckpoints for
review validation without changing its API or M2g limits. A narrow internal
verification capability accepts only an exact inventory reference belonging to
the locked selected record, never a caller path. Facts fit 16 KiB; cursors bind
writer/store/generation/record/section/order and exact last key. Reject copied,
foreign, altered, stale or expired cursors. Finish inventory before mutations;
no pre-mutation cursor is reused after generation changes.

Validate, in this order:

1. Current/retired point identities and canonical keys. Both present is
   INVALID_REFERENCE; neither is MISSING_RECORD. Original identity fields where
   present must be inline valid JSON agreeing with indexed projections.
   For a current selection, the future retired owner's property/payload namespace
   must also be empty; orphan rows there reject before any destructive work.
2. A retired-only selection follows the terminal policy below. For a current
   selection require status done or retiring; other states are NOT_READY.
3. Require the structural collections rows for scoreRecords and
   retiredScoreSources. scoreRecords must be present. The retired collection may
   have present false only when an indexed existence lookup finds no score
   tombstone. A missing structural row or contradictory presence is
   INVALID_REFERENCE. This explicitly excludes fixtures lacking these normalized
   collection slots; it does not silently invent a root layout.
4. Validate exact output reservation, projected/original identity/status/path/hash,
   ready state and BASE score filename identity rules. Cross-kind map/output/
   payload conflicts and multiple ownership reject. No map association is required
   for scores. Do not recompute a new identity to accept changed bytes.
5. Validate reviewers and complete artifact/metadata inventory as specified below.
6. A done record must have no selected operation. A retiring record must have
   exactly the complete matching M2h cleanup intent; no publication/other cleanup
   intent is admitted. Do not repair done-with-intent or retiring-without-intent.

Each reviewer has the exact selected tuple, task syntax
`^[A-Za-z0-9][A-Za-z0-9._/-]{0,199}$` and canonical owner key. constructor is an
ordinary task, not an inherited property. Require 1..1,000 reviewers and nonempty
examinedAt/completedAt for every reviewer. Absent, null and empty examination or
completion reject NOT_REVIEWED, even on an existing done record. claimedAt may
be absent/null/empty. Each checked checkpoint is absent, inline JSON null or a
string of at most 256 decoded UTF-8 bytes. Non-ISO strings remain admitted.
Sidecars/objects/arrays/numbers/booleans are UNSUPPORTED_CHECKPOINT; oversized
strings are RESOURCE_LIMIT; malformed JSON or task identity is INVALID_REFERENCE.
Wrong/missing owner binding is OWNERSHIP_CONFLICT. Do not hydrate reviews.value
or unknown extensions, fabricate reviews, set checkpoints, or stop traversal at
the first unfinished reviewer before validating the remaining bounded input.

This deliberately restricts v2 invalid-input parity. In particular, v2's retiring
status can itself support a missing-file retry; M2h additionally requires its
complete durable artifact intent. M2g's terminal done shortcut is not sufficient
retirement authorization: retirement rechecks all reviewers. Preserve all v2 and
M2g APIs; test these differences explicitly instead of changing their behavior.

## Bounded inventory, dependencies and deletion work

F is the number of distinct owned artifact paths: exactly one response plus all
payload rows owned by the record or its reviewers, including unreferenced owned
sidecars and every dependency child. Admit 1..128 files and total declared bytes
B <= 134,217,728 (128 MiB), including already-deleted paths on resume. Count each
physical path once; conflicting path/ref/owner aliases reject, not deduplicate.
Require ready payload state, supported encoding/role, exact deterministic payload
path, valid SHA-256/length and owner-local parent references. A dependency graph
must be acyclic, entirely selected-owned and depth <=128. Missing parents,
cross-owner edges, self-parenting and unresolved publication reject before IO.
For every selected path, use indexed cross-kind ownership lookups and the
operation_file_path index to reject any other intent naming that file. Fresh
retirement admits no such entries; resume admits only its matching cleanup entry.
Use bounded existence checks, not enumeration of unrelated intent contents.
The bounded F-entry vector may be retained for validation and deletion ordering;
it is capped at 1 MiB serialized JSON. No reviewer/property corpus is retained.

Q is the maximum number of selected operational rows that finalization can
remove, including the preparation state prospectively: record, output, reviewers,
record/review properties, payloads, one cleanup operation and its F file rows.
Admit Q <=8,192. Include a newly allocated /status row when needed; existing
intent/file rows on resume replace, rather than add to, the prospective count.
Shared collection/tombstone facts are bounded separately, not hidden Q members.
Enforce Q by bounded header enumeration, not COUNT or full-corpus materialization.
Cap enforcement must precede artifact IO and any new durable state.

Enumerate by existing selected-key indexes in pages <=128 rows, <=1 MiB JSON,
with <=64 KiB per composite row. Checkpoint pages retain (ordinal,task) keysets;
other sections use their native primary/index key order, including ordinal as
data even when pointer order drives enumeration. Never use OFFSET, a whole-store
walk or unbounded recursive SQL. Decode integers as BigInt before retrieval.
Unknown properties contribute headers/row counts but never their inline bodies.

Inventory must include canonical review-owned property/payload prefixes as well
as review joins, so selected canonical orphan owners cannot disappear from the
audit. For K=canonical record key, the review-owner prefix is
JSON.stringify([K]).slice(0,-1) followed by a comma. Its BINARY exclusive upper
bound replaces that final comma with a hyphen. Indexed owner-kind/key ranges
can enumerate this namespace; validate every owner against the selected review
binding. A bound review with a noncanonical owner also rejects. Do not claim to
audit arbitrary corruption outside this exact selected namespace.

Count every visited copied fact/page, including repeated visits, toward 8 MiB
cumulative metadata. Count each enclosing page once, not its rows again; BigInts
count as decimal strings. Keep only fixed facts, one page, the <=1 MiB artifact
vector and bounded counters/graph bookkeeping. Require indexed selected ranges
and joins for all facts, intents, dependencies and finalization. Inspect query
plans for SELECT, mutation predicates and FK checks; account for affected/cascade
rows, not just rows returned to JavaScript. No scans of unrelated records,
properties, reviewers, payloads or tombstones are permitted. Selected-range work
is bounded by Q/R/F; singleton store_meta access is not a corpus scan.

Finalization must prove its deletion set matches the admitted inventory. Use
bounded dependency-safe deletion; validate depth/work rather than relying on an
unbounded FK cascade or the existing finalizer's comment. No original extension
is parsed merely to remove its owned row. Deleted operational properties and
sidecars are authorized effects of retirement, not fields to copy into a new
tombstone. Unrelated data and existing tombstone extensions remain exact.

## Tombstone, collection presence and ordinal rules

New tombstone JSON is exactly this shape and insertion order:

```json
{"sourceType":"replay-score-source","replayId":"bbbbbbbbbbbbbbbbbbbbbbbb","fingerprint":"dc2285ad6874bf50f4b85d530fbc14b727d747cdfcd87b12abfa47fd7c1b1999"}
```

Values use the selected identities; no timestamp, map/build field, source hash
replacement or copied review is added. Store these as three inline original
properties /sourceType, /replayId, /fingerprint with ordinals 0,1,2 and no payload
refs, alongside the exact retired-table key/projections.

Allocate the retired row's ordinal by transferring the selected record's exact
ordinal, as the existing core does. Ordinal ties are admitted and do not identify
records; the canonical identity remains unique. Do not scan a global retired tail
or renumber unrelated tombstones. This v3 storage ordering is an explicit
bookkeeping choice, not parity with v2's canonical sorting of a rewritten array.
Future export ordering is outside this slice. Values through SQLite's maximum
nonnegative signed integer remain exact; copying a maximum ordinal is valid.

scoreRecords remains present even when its last record is removed. At final
commit, set retiredScoreSources present true, retaining its collection ordinal
and all unrelated original properties. Update its original /present when present,
preserving that property's ordinal. If absent, append at zero for an empty
collection owner or exact maximum property ordinal +1. Any present /present must
be inline Boolean agreeing with its projection before modification. Do not set
presence early in preparation. Existing /status similarly retains its ordinal;
an absent original status appends at the record property tail when retiring is
persisted. Preflight every required allocation before preparation or unlink.
Allocation past 9,223,372,036,854,775,807 rejects RESOURCE_LIMIT unchanged.

The existing finishPublication(retire:true) writes an empty original tombstone
and does not implement this presence policy. Add a narrow typed score-retirement
finalizer, rather than treating that primitive alone as the completed adapter.
Its one transaction removes exactly the selected operational rows, publishes the
three tombstone properties and updates necessary collection presence. Keep the
existing low-level log and fixture callers' contracts intact.

A retired-only retry validates the exact tombstone projections and three original
fields plus retired collection presence. Unknown tombstone extensions stay opaque
and unchanged. Return already-retired without reviewer/artifact inventory, IO or
transaction, including at maximum generation. Missing/malformed original identity
properties reject INVALID_REFERENCE: old synthetic empty-value tombstones are
outside this adapter's terminal representation domain. No automatic repair is
implied. Current/tombstone coexistence always rejects.

## Durable preparation, deletion and resume

The operation ID is deterministic UTF-8 text
`m2h-retire:<replayId>:<fingerprint>`; phase cleanup, operation ordinal 0.
An ID collision with any other owner/phase is OWNERSHIP_CONFLICT. Resume accepts
only this format and the exact selected tuple. It does not adopt generic M1
cleanup intents. New file entries have contiguous ordinals 0..F-1, expected
path/hash/bytes, state pending and original_present true. Ordinal 0 is the
response. Remaining entries sort by BINARY UTF-8 (owner kind, owner key, pointer),
independent of store UUID/physical path. Freeze this order in expectations.

1. Under the lock, finish all metadata/representation/cap checks and generation
   and ordinal headroom checks. For fresh done, verify every file exists, is safe
   and regular, and has the exact recorded bytes/hash. A missing response or
   sidecar is UNAVAILABLE. No status/intent/generation changes occur on rejection.
2. In one transaction, change indexed/original status to retiring and append the
   complete F-entry cleanup intent. There is no durable partially assembled
   intent: F<=128 allows this bounded preparation. All artifacts still exist.
3. In ordinal order, for each pending file, revalidate the exact locked intent and
   ownership, verify any present file again immediately before unlink, unlink it,
   fsync its parent directory, then commit only its pending-to-deleted checkpoint.
   These are separate short transactions. An absent pending file is acceptable
   only with the matching already committed retiring intent; fsync the directory
   before checkpointing the absence. Never create directories during cleanup.
4. After every entry is deleted and names are absent, perform the one atomic
   finalization described above. No tombstone is exposed before this commit.

For a resumed retiring record, enumerate and compare the complete intent against
the still-present selected metadata, including all owned payloads. Require exact
F, order, paths, hashes, lengths, original_present true and state pending/deleted.
Reject missing/extra/changed entries, gaps, duplicate ordinals/paths, another
selected intent or metadata divergence. Before further unlink, verify all present
pending artifacts and require every deleted entry's name to be absent. A file
reappearing at a deleted path is INVALID_ARTIFACT, even with matching bytes; do not
adopt or delete it again. Skip completed checkpoints without an additional commit
or directory fsync. Then process pending entries and finalize as above.

Verification first checks every path component with lstat and rejects a nonregular
leaf before opening it. Then use O_NOFOLLOW, regular-file and size checks on the
opened handle, bounded reads and an exact digest; compare the current path's
identity with that handle before unlink. Unsafe paths/symlinks/nonregular files
reject. Require single-link files in this initial domain to prevent deleting an ambiguous hard
link; test this stricter admission separately from v2. Store-authorized writers
are serialized by the owner lock; do not claim atomic protection against a
hostile external process replacing paths after the final identity check.

Bound each verification to expected bytes plus at most one growth-detection byte,
using chunks <=64 KiB; a wrong initial size rejects before content reads. Detect
growth/shrinkage and preserve the recorded identity instead of hashing an
unbounded changed file. Establish a detected size/digest mismatch as the primary
verification error before attempting close, so a close error cannot mask it.
Close the verification handle before a durable success checkpoint. Keep at most
one owned artifact read handle open; directory/metadata
handles retain their existing bounded lifetimes. Recheck capability lifetime
after every await and before unlink, checkpoint or successful return.

No payload bytes are rewritten. A successful fresh call opens each file twice,
reads exactly 2B content bytes, unlinks F names and durably checkpoints F files.
Verification EOF reads transfer zero bytes and are counted separately. A resume
with P present pending files reads twice their summed expected bytes; absent
pending files and deleted checkpoints require no content reads. M2f/M2g's zero
payload-access claims remain unchanged; M2h necessarily verifies selected files.

## Generation and error boundaries

Let G be the locked generation and MAX=9,223,372,036,854,775,807. Fresh done
requires G+(F+2)<=MAX before any artifact IO/preparation: one preparation, F file
checkpoints and one finalization. A resume with U pending entries requires
G+(U+1)<=MAX before further artifact IO/unlink. This includes absent pending files
whose durable checkpoints still need committing. All additions use BigInt.
Other writers cannot consume this headroom while the owner lock is held. After
an interruption they may consume generation; a later retry must check again and
may safely reject RESOURCE_LIMIT, retaining existing progress.

| Successful entry state | Commits/generation delta | Unlinks |
| --- | --- | --- |
| Fresh done, F present files | F+2 | F |
| Matching retiring, U pending, P of them present | U+1 | P |
| Matching retiring, all checkpoints deleted | 1 | 0 |
| Valid retired-only retry | 0 | 0 |

Count read-only validation BEGIN/COMMIT separately. No automatic retry, extra
completion timestamp, catalog event or empty write transaction is permitted.
Existing low-level deleteFile calls currently checkpoint even an already-deleted
entry; the new adapter must skip such entries under the lock. Do not change that
existing caller behavior merely to make M2h counters pass.

Failures before preparation preserve logical state and file bytes. A failed
SQLite transaction rolls back only that transaction. After preparation, any
earlier committed retiring state/file checkpoints remain. Unlink may succeed
before fsync/checkpoint failure; the name stays absent and the pending checkpoint
supports a later exact retry. After native final COMMIT, cleanup rejection leaves
the tombstone/generation committed; retry returns already-retired with zero
increment. Do not promise rollback of files or of earlier commits. Delivery
errors remain outcome-uncertain until the exact state is checked.

Preserve primary thrown values including null and Error across verification
descriptor close, directory close, rollback, writable database close, lock-name
release, owner-file cleanup and owner-handle close. Attempt independently owned
cleanup even after another attempt fails; without a primary, surface the first
cleanup failure. Track whether an error exists separately from its value. Avoid
double-close and rollback when no transaction is active. The existing hashFile
unguarded finally-close requires a narrow correction; audit syncDir and other
verification/deletion close paths too. Qualify shared-path callers affected by it.

Injections after real close/rollback/unlink test precedence and durable boundaries;
they do not establish arbitrary OS close-failure behavior or power-loss safety.
Ordinary opens remain nonrecovering. Explicit locked recovery alone handles
cold/hot journals through SQLite, preserving logical state, generation and
user_version=12345. Keep M2f's residual non-hot journal handling and existing lock
stale/live-owner rules unchanged. Recovery does not execute retirement intents.

## Preservation and consumers

Authorized effects are status/intent preparation, exact file deletion checkpoints,
selected file unlinks, final selected operational removal, canonical tombstone and
necessary retired collection presence, plus prescribed generation increments.
Everything else remains exact: maps/replay associations, other records/reviews,
unrelated extensions/references/ordinals, provenance, existing tombstones and all
C1 tables. Do not delete shared maps or catalog-owned artifacts. C1 references
retain original identities/paths/hashes/history and resolve as retired through
operational lookup; no artifact/review/workflow events are appended by M2h.

An acquired snapshot keeps old metadata and pinned readability through unlink.
Later snapshots see valid pre-retirement state, reject selected active cleanup
intent, or resolve retired state after final commit; never expose partial ready
evidence. Analyzer availability/integrity rules and deterministic identities stay
unchanged. Do not create a verification claim from review completion. The existing
[v2 lifecycle tests](../../tests/unit/replay-score-sources.test.js),
[core deletion tests](../../tests/unit/replay-store.test.js) and
[C1 lifecycle tests](../../tests/unit/replay-catalog.test.js) are prerequisites,
not proof of this future policy adapter.

## Independent oracle before implementation

After separate implementation authorization, before changing executable code or
tests, export BASE's needed v2 helpers/package and pure fixture dependency closure
into an isolated workspace. Verify every exported Git blob ID and SHA-256; retain
the exact inventory, generator bytes/hash, command, exit, controlled inputs and
original/before/after manifest and artifact inventories. Import cleanupScoreSource
only from that unmodified export, always with an explicit synthetic root. Do not
run the repository CLI at its default root or use candidate-derived expectations.

Freeze both game-metadata/replay-frame behavior: normal done retirement, terminal
retry, missing/current/tombstone conflict, zero/partial reviewers, every absent/
null/empty checkpoint, constructor, non-ISO values, invalid states and selected
representation restrictions. Freeze deletion failure, retiring retry with a
present/absent response, changed/unsafe files and final-save failure. Use exported
v2's injectable deleteFile where applicable; retain unsuccessful generation runs.
Control Date with 2026-10-07T00:02:00.000Z + q*1000ms per functional scenario.
Retirement creates no review/tombstone timestamp; prove originals unchanged until
their authorized removal. Test the v2 CLI only from an isolated copied-tool root.

The v2 oracle pins canonical tombstone JSON, record/review removal, response
effects and rejection semantics. V3 sidecar deletion, complete intent requirement,
single-link admission, collection-slot restrictions, exact ordinals/generation and
multi-commit checkpoints are independently specified controls in this plan, not
invented v2 behavior. Preserve all prior frozen oracles. Freeze full expected
logical effects for each v3 phase before implementation, based on this contract
and original fixtures, without importing the candidate adapter.

## Exact paired resource fixtures

Run the Cartesian product schema in [1,2], reviewers R in [1,128,1000], files per
selected score F in [3,8,128], in that nested order: 18 independent groups. Each
group generates two fresh stores N=10 and N=1000, giving 36 stores. Both selected
scores have the same R/F within a store. Never pool successful subsets or reuse a
mutated store across groups. Retain every fixture, including failed/interrupted
ones. These are fixed workloads, not general scalability claims.

Pin BASE's [M2e recipe](../../tests/fixtures/replay-combined-analysis-m2e-recipe.js),
[definitions](../../tests/fixtures/replay-combined-analysis-m2e-definitions.js) and
[store construction](../../tests/fixtures/replay-combined-analysis-m2e-store.js)
by hashes before future execution. Start with makeFixture(schema,'scale',
{count:N,large:true}) without modifying its selected artifacts:

- Replay ID is b repeated 24 times, build ID a repeated 64 times, imported date
  2026-10-06T00:00:00.000Z. Selected logs have ordinals 0/1; scores have 2/3.
- Metadata/frame score fingerprints are respectively
  dc2285ad6874bf50f4b85d530fbc14b727d747cdfcd87b12abfa47fd7c1b1999 and
  daf3f3ef20551c4674c2558014606c007779cf7e973fa2aec594b9afbac2032f.
  Verify them independently with BASE helpers. Freeze all twelve original
  selected artifact hashes/sizes; retain original maps/log wrappers/overflow.
- Filler scores i=4..N-1 have replay ID e repeated 24 times, fingerprint SHA-256
  of UTF-8 m2e-unselected-${i}, ordinal i and pending state. Six/996 fillers
  exist; the first six retain six publication intents/twelve file entries.
- Twelve unrelated regular files j=0..11 each contain a JSON string: quote,
  exactly 50*1048576-2 ASCII bytes 65+j, quote. Preserve their /large-${j}
  extension pointers and existing owner-qualified publication. Require twelve
  distinct inodes, nlink=1, nonsparse allocation, frozen hashes and exactly
  629,145,600 bytes. These files are never selected by retirement.
- Each selected score initially owns its response, /validation summary and
  /fixtureNote extension: three distinct files and twenty original properties.
  Verify these structural facts from the pinned recipe; do not silently adapt a
  different construction. Base generation is 51, with no reviewers/tombstones.

Seed both scores in one writer transaction: set status done and put R reviews
each, tasks codex/m2h-r plus four-digit zero-padded i=0..R-1, ordinal 7+2*i.
Property insertion order/ordinals are claimedAt=2026-10-07T00:00:00.000Z at 0,
examinedAt=2026-10-07T00:00:10.000Z at 1,
completedAt=2026-10-07T00:00:20.000Z at 2, note={zero:0,flag:false} at 3.
Logs have no reviews. This yields generation 52 independently of N/R/schema.

Let K=F-3. For each selected score independently, add K extra extension files
j=0..K-1. Owner is the record for even j, reviewer r0000 for odd j; pointer is
/m2h-extra- plus four-digit j. Parent is null for j<2, otherwise the same owner's
pointer j-2. Bytes are JSON.stringify(four-digit j followed by 1018 colons),
exactly 1024 UTF-8 bytes, with frozen SHA-256. This yields two owner-local chains,
testing record and reviewer dependencies independently of R. Every extra has an
original property reference: record ordinal 20+floor(j/2) for even j, review
ordinal 4+floor(j/2) for odd j. Original properties/artifacts remain exact.

When K>0, use one publication-intent transaction per score containing the K extra
reservations plus the existing response entry; publish K sidecars, republish the
exact existing response through the normal primitive, then one transaction sets
the K references and finishes publication. The response must be in that intent;
do not bypass finishPublication's output check. This costs K+3=F setup commits
per score, retains done, and leaves no selected intent. K=0 adds no such work.

| F | K | Setup generation G | Retirement delta per score | Final generation after both scores |
| --- | --- | --- | --- | --- |
| 3 | 0 | 52 | 5 | 62 |
| 8 | 5 | 68 | 10 | 88 |
| 128 | 125 | 308 | 130 | 568 |

Before operations assert N records, 2R reviews, 40+8R+2K selected score/review
property rows, no tombstones, six unrelated intents/twelve file entries, and two
done scores each owning F files. Each score has 20 original record
properties plus its even-j extras, and its reviews have 4R properties plus odd-j
extras. Its prospective retirement Q is 19+5R+3F, maximum 5403 in this recipe.
These independent counts prevent a smaller accidental fixture from qualifying.

Let M and T select metadata and frame score respectively. Per store execute:

| q | Selection | Expected result | Generation delta | Unlinks/checkpoints |
| --- | --- | --- | --- | --- |
| 0 | M | retired, resumed false | F+2 | F/F |
| 1 | M | already-retired | 0 | 0/0 |
| 2 | M | already-retired | 0 | 0/0 |
| 3 | T | retired, resumed false | F+2 | F/F |
| 4 | T | already-retired | 0 | 0/0 |
| 5 | T | already-retired | 0 | 0/0 |

Reset q for N=1000; clock is 2026-10-07T00:01:00.000Z + q*1000ms. Freeze complete
results and logical effects in the future oracle before implementation. Compare
corresponding results normalizing only generation to delta from G; retain original
generation strings. Each group has 12 calls, four retiring calls and eight no-ops.
Across 18 groups: 216 calls, 72 retiring calls, 144 no-ops, 3480 mutation commits
and 3336 unlinks/file checkpoints. Successful calls have zero rollback. Resource
gates contain no failure injection; separate fault schedules intentionally test
interrupted progress without retrying away a failed gate.

Each fresh score performs exactly one complete reviewer traversal, with
floor(R/128)+1 pages including the empty terminal page at exact multiples.
Per store the six calls therefore return 2R reviewer rows over
2*(floor(R/128)+1) pages. Terminal retries enumerate none. Other sections report their
counts separately. Fresh content reads per store are exactly 2*(B_M+B_T), and
artifact opens 4F; deleted file names are exactly the 2F selected paths.

After operations require N-2 current records, two canonical tombstones at ordinals
2/3 with property ordinals 0/1/2, no selected reviews/properties/payloads/outputs/
intents/file checkpoints, and unchanged six unrelated intents/twelve file entries.
All unselected tables/rows/artifacts are exact; empty directories are retained.

## Frozen work budgets and supervised phases

All new ceilings here are proposed and unmeasured. Existing 64 KiB inline/chunk,
128-row/8 MiB general page, 64-source/8 MiB/256-handle snapshot, 50x100 ms lock,
30-second stale-owner and 5000 ms SQLite busy limits remain unchanged. M2f/M2g
limits remain unchanged; this new operation has its own reviewer/artifact work.

For an admitted current record define:

```text
P = floor(R/128) + floor(Q/128) + floor(F/128) + 24
SQL API calls <= 512 + 8*P + 24*F
returned rows <= 512 + 4*Q + 4*R + 16*F + 4*P
```

P is a conservative accounting allowance for the separate bounded inventory
sections and exact-multiple terminal pages, not a prescribed query count. Include
opens, settings checks, PRAGMAs, validation, verification metadata, preparation,
checkpoint and finalization queries. Report individual SQL/PRAGMA statements
alongside API calls. Count every composite checkpoint row once and every repeated
lookup again. Limit total mutation-affected rows, including cascades, to
2Q+4F+32 per successful current-record call; report direct and cascading changes
separately so a small returned-row count cannot hide large deletion work.

Terminal retired-only calls allow <=128 SQL API calls/128 returned rows, <=16 KiB
fixed facts, zero artifact opens/reads/unlinks and zero write transactions.
All other rejections have absolute ceilings of 5000 SQL API calls, 45,000 returned
rows and 8 MiB cumulative copied metadata. Reviewer overflow fetches at most
1024 reviewer rows; file inventory stops at the 129th file; Q accounting stops
at 8193 selected rows, allowing at most 8320 fetched headers. Reject as soon as
the applicable limit is known. No hidden whole-corpus COUNT/sort/pass is allowed.

For each fixed schema/R/F, corresponding N calls must have exactly equal SQL/API/
statement/row/page/connection/metadata-open counts, affected rows, write commits,
generation-normalized result hashes, file opens/content bytes/unlinks/fsyncs and
logical effects. Require zero corpus scans, zero unrelated evidence stat/open/
read/write/unlink access, zero artifact content writes and zero leaked owned
handles. Count selected verification reads separately. Per call bound transferred
selected bytes by 2*(B+F); the extra F per pass permits only growth-detection
sentinels on rejected files. Healthy calls require the exact 2B, not just the cap.

Each schema/R/F pair has three fresh independently supervised workers:

| Phase | Deadline | Included work |
| --- | --- | --- |
| Generation | 60 seconds | Both stores, pinned source checks, full recipe/publication/seeding, streamed artifact hashes and complete original inventories, receipts and closure |
| Operations | 30 seconds | Twelve calls, clocks, instrumentation, query plans, result/count checks, receipts and shutdown |
| Preservation | 60 seconds | Both full logical inventories and remaining artifact identities/hashes; verify exact authorized removals and unchanged remainder, receipts and closure |

Use --max-old-space-size=192 and a 256 MiB RSS ceiling for every worker. Measure
parent wall time from spawn through exit and stdout/stderr closure. Record CPU,
worker high-water RSS and bounded parent RSS sampling. Each output stream is
limited to 1 MiB, emitted JSON to 512 KiB; retain full inventories/plans as phase
files. Generate/hash files in <=64 KiB chunks. Operations must not prewarm,
generate fixtures, hash unrelated artifacts or run analyzers. Actual selected
verification is part of operation time and bytes, never moved outside the gate.

On deadline/RSS/output failure latch failure, send TERM, allow two seconds, then
KILL and allow three seconds for reap/pipe closure. If unreaped, close supervisor
pipes, unref and report it; bound RSS-sampling subprocess time and the supervisor
itself. Grace cannot convert a failed deadline into a pass. Retain logs, failures
and interrupted fixtures; no relaxed limits, changed frozen expectations, pooled
passing subsets or silent retries. Fresh preservation compares all tables and
remaining file hashes/sizes/device/inode/link/allocation against independent
allowed effects. Generation/preservation file access is measured separately.

## Required functional, failure and regression qualification

Run both schemas/source kinds unless a control is intrinsically v2-only:

- Strict options, detached input/result, exact identity and name boundaries;
  constructor and task case; same log/score fingerprint; map-independent scores.
  All checkpoint/terminal representation cases, zero reviewers, reviewer limit
  and unsupported last-page entries; no short-circuit around hidden invalid data.
- R=1,127,128,129,255,256,999,1000,1001; F=1,3,127,128,129; Q=8192/8193; declared
  B=128 MiB/exceeding by one; one-page/cumulative/result byte overflow. Exercise
  F=1 with a separately constructed valid output-only fixture. Keep boundary
  tests distinct from the F=3/8/128 resource recipe. Include the largest admitted
  dependency chain (127 payload nodes plus the response), cycles and
  missing/cross-owner parents; larger inventories reject before graph traversal.
- Original property presence, null/false/zero/extensions, >128 opaque properties,
  record/review sidecars and canonical orphan owners; invalid bindings/JSON;
  absent/present-empty retired collection; missing structural slots; malformed
  terminal tombstones and orphan properties/payloads at the future retired owner.
  Large/tied ordinals, maximum transferable record ordinal,
  required /status or /present allocation overflow and exact tombstone properties.
- Generation headroom exactly sufficient and one short for fresh/resume; terminal
  max-generation no-op. Multiple existing tombstones with tied ordinals remain
  byte-identical. No global-tail scan or unrelated tombstone normalization.
- Fresh missing response or any sidecar rejects before preparation; altered hash/
  length, growing/shrinking file, symlink parent/leaf, nonregular file, hard link,
  path alias, foreign intent and cross-kind reservation reject. Verify every
  present pending file before further progress on resume. Deleted-path
  reappearance rejects unchanged.
- Same-score competing retirement, different-score retirement, retirement versus
  M2g completion/M2f requests and snapshot acquisition. Assert acquired-lock order
  with latches, not sleeps or a chosen scheduler winner. Pre-lock changes to root,
  descriptor, status, owner, reviewer, output, dependency, collection and intent
  must be observed after acquisition; fault public getters to prove independence.
- At preparation, each file checkpoint and finalization inject before-BEGIN,
  body, before-COMMIT and after-native-COMMIT failures; verify exact remaining
  commits, not just eventual success. At file ordinals 0, middle and F-1 inject
  read, close, unlink and directory-fsync/close failures. After unlink but before
  checkpoint, retain pending plus absence and fsync on retry. After checkpoint,
  skip it. All-deleted/finalization-failed resumes require exactly one commit.
- Primary null/Error plus secondary descriptor/directory/rollback/database/lock/
  owner-file/owner-handle failures; capture every cleanup attempt before subsequent
  controls. First cleanup-only failure surfaces; final-commit cleanup rejection
  followed by terminal no-op preserves the tombstone. Hash-reader tests must catch
  the BASE primary-error masking behavior before claiming its correction.
- Process death before/after preparation COMMIT, between unlink/fsync/checkpoint,
  before/after a file checkpoint and before/after final COMMIT. Retain each store
  and compare the precise prefix of committed progress. Forced hot and residual
  non-hot journals require explicit recovery preserving generation/logical state
  and user_version=12345. Test recovery null/Error plus secondary cleanup faults,
  live/stale/malformed locks and successful subsequent operations. Do not inject
  cleanup faults accidentally during stale-lock removal.
- Earlier pinned readers retain complete old metadata and readable selected
  handles after retirement; selected pending-intent snapshots reject; later
  readers see retired/unavailable consistently. Expired writer/cursor/transaction/
  verification/snapshot capabilities reject. Populate C1 references/history;
  preserve every catalog row, original hash and verdict while availability changes.
- v2 APIs/CLI, log cleanup, score retention/retirement, analyzer availability and
  SQLite-free imports remain unchanged. Run affected store/payload/catalog,
  M2f/M2g, lifecycle, M2c/M2d/M2e analyzer/snapshot and isolation tests. Freshly run
  existing M1/C1/M2a-M2g gates affected by shared verification/finalization changes;
  any reused unchanged gate needs explicit byte/dependency impact reasoning.
- Run one complete normal-concurrency npm test and npm run check on settled
  executable/test/package bytes. Validate documentation links/anchors, examples,
  JSON and tracked/new whitespace. Record exact paths, before/after hashes,
  oracle export/generator provenance, commands/environment, complete logs/exits,
  per-call/phase counts, inventories and protected-state comparison. Keep original
  failures and historical unqualified receipts. Any failed required gate leaves
  the candidate explicitly unqualified; do not substitute historical M2g passes.

## Planning and publication boundary

This task creates only this plan and leaves it unstaged for independent review.
Preserve pre-existing files, HEAD/refs, empty index, prompt/analyze_logs.md deletion
and both trial worktrees. Exclude production evidence, replay_logs, caches and
dependencies from preservation hashing. Validate this document statically only;
do not generate an oracle, run recipes, probes, tests or qualification now.

A later reviewed implementation is a separate authorization and should retain
its own qualification document/receipts. Neither this plan nor a future synthetic
pass establishes full M2 completion, production readiness, power-loss assurance
or resolution of SQLite timing uncertainty. Staging, commit, push and production
activation require their own scope authorization.
