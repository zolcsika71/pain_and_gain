# Deterministic replay analysis

`tools/replay-analysis.js` implements milestone M4 of
[ADR 0004](../decisions/0004-replay-evidence-and-analysis-roadmap.md). It is an
importable Node.js analyzer with a guarded CLI. It reads existing manifest
version 2 evidence and writes one deterministic JSON report to stdout. It does
not import captures, acquire review ownership, migrate statuses, reconcile
cleanup, or write report files.

Opt-in exception: `--review <request.json> <output-directory>` invokes the
[resumable retained-response entry point](replay-review-entry-point.md), which
durably extracts explicitly selected copies outside the repository and reuses
the diagnostic coverage routines. It does not invoke managed analysis, fabricate
map registrations or mark human review complete. The default analyzer interface
and its authority/lifecycle guarantees below are unchanged.

The separate [M2c fixture adapter](replay-storage-v3-m2c-2026-10-05.md) exercises
v3 input through `createReplayAnalysisSession`, the same synchronous validators,
merge logic and report finalization used below. Its asynchronous fixture-only
API does not replace `analyzeReplay` or add SQLite to the ordinary v2 dependency
path. The separately guarded synthetic command route below connects the existing
log, score and combined adapters without enabling production storage. Strict v3 transport errors reject; admitted semantic evidence
problems retain the analyzer's fail/unknown findings. Qualification is scoped
to synthetic fixtures, not production integration or general analyzer memory.

## Contest capacity screen

`tools/contest-capacity-report.js` is a separate offline necessary-condition
screen, not an acceptance auditor or runtime dependency. Its guarded CLI reads
exactly one explicitly supplied, already reviewed `game-state` JSON snapshot;
there is no discovery, retrieval, managed-capture lifecycle or implicit authority.
Output binds the input SHA-256, emitted build and tick. Match/opponent/map and
review provenance must accompany the saved report separately.

The supported input is an intact living roster with exact active-part counts,
at most14 units per side and the seven rules-correct flags. Injured bodies reject
because active counts cannot recover destroyed nominal roles. For each non-owned
flag, include enemies within12 as a lower bound on the contest's opposition.
Grant ideal recruitment, full nominal damage and arbitrary current positioning to
all pure functioning weapons. Compare the strongest three weapons with the
unchanged strict1.25 threshold; failure even here rules out ordinary four-member
strength admission. Member-proximity reserves can only worsen it.

Enumerate weapon subsets to identify a minimum nominal force passing both current
and hypothetical post-capture strength, with one functioning pure healer. Capture
effects use additive global modifiers, including restored enemy healing. This
post-capture screen is a design condition, not a claim that every existing ranged
contact branch applies it. At most7×8191 subsets are examined with a healer in the
14-unit roster. Output separates current quartet impossibility from post-capture
impossibility. Passing does not satisfy support, ranges, health attrition, enemy
focus, healing allocation, terrain, clocks or existing role/isolation gates.
It is not a combat simulation or prediction of capture, survival or victory.

Generated checks: `node --test tests/unit/contest-capacity-report.test.js`.
The exact50-frame reproduction and application to48741035 are linked from the
[scoring stalemate diagnosis](flag-raid-2026-10-28.md#scoring-stalemate-capacity-diagnosis--2026-11-06).

## Native combat-frame correlation

`tools/replay-combat.js` is an opt-in, read-only Node 24 report. It performs
no discovery, remote access, import, review transition or report-file write.
Use only authorized retained inputs. Managed sources still require the
ordinary review lifecycle. This report grants no access to them.

For an existing retained cache-review projection, supply the absolute path,
SHA-256 from its independent receipt, replay ID and inclusive command window.
The following reference uses the original retained projection without copying it.

```sh
node tools/replay-combat.js \
  "$HOME/.local/share/pain-and-gain-evidence/contact-wait-live-review-20261016-SwoCqP/cache-review.json" \
  d23b787672a187449a519900e2bfcd429b25bb898d98d29551c9ba2d8b8bee26 \
  6ad152e374ae4378a665afb2 34 47
```

The CLI emits one JSON value. Exit 0 means the requested marker joins
correlated, 2 means at least one requested tick is unresolved, and 1 means
the input was rejected. `correlateReview(file, pin, replayId, firstTick,
lastTick)` returns the report or throws on invalid input. It uses the stable,
single-link review reader and verifies the artifact pin, replay, inventory
keys, player slots, build, record links and diagnostic coverage summary.
Complete diagnostic ticks count distinct snapshot ticks. When present, declared
closure totals must equal that count, decision and attempt totals count distinct
record IDs, and frame/snapshot summaries must agree with the selected records.
Duplicate copies cannot inflate completeness. Inventory log counts, duplicate
ticks, gaps and endpoints and replay frame totals/segments are reconciled with
the exact members assigned to the chunk for correlation. Both adapters use
`gameTime` for frame membership. An additional frame `tick` must agree with
it. The offset relates the frame to a separate command snapshot's `tick`.
A declared log body fingerprint must agree with its response fingerprint.
Omitted historical summaries remain unavailable;
these checks do not recover per-tick closures or original response bytes.
Distinct action sequences for a tick must occupy one contiguous interval
within 0–99,999. Membership records may precede that interval.
When the projection carries user or code information, its current user must
match the declared friendly slot in a unique two-slot code mapping. Any
listed users must agree. Older slot-only projections retain declared sides.
Both adapters check explicit replay IDs on metadata, observations and action
records against the selected replay. Simultaneous ID aliases must agree,
including on user and code entries. A retained `firstPlayerIndex` must be
numeric 0 or 1 and agree across metadata layers.
The projection contains selected fields and source fingerprints. Its raw
responses and per-tick closures cannot be reverified from those fields.
Reports label this provenance `retained-projection` and `summary-only`.

For already loaded evidence, `correlateLoadedCombat(options)` accepts
the same `logicalManifest`, `replayId`, explicit `fingerprints` and
`scoreFingerprints`, `mapEvidence`, `logEvidence` and `sourceEvidence`
as `analyzeLoadedCombinedReplay`, plus `firstTick` and `lastTick`.
Select one game metadata response, one to three replay-frame responses and
one to three matching logs. Keep the original record objects as evidence
map keys. Supply independently retained fingerprints. For each log, include
the original decoded console response Buffer as `responseBytes` alongside
the extracted JSONL `bytes` in `logEvidence.get(record)`. Evidence-only logs
omit the JSONL. The response SHA-256 must equal the selected log fingerprint.
The adapter reparses the original response and compares the build, any map,
exact snapshot lines and all diagnostic wrappers against the selected record.
An extracted JSONL digest alone covers no diagnostic strings.

`verified-responses` means the supplied bodies match the selected fingerprints,
the manifest uses version 2, the response and registered-map JSON pass strict
UTF-8 and unique-key checks, and the request, registration, stored summaries
and nested player references agree. Every registration sharing the active map
ID must be validated and agree on the checksum and saved filename. Identical
registrations are allowed in any order. The caller must independently bind
request keys to those bodies. Decoded console bytes
alone cannot prove the original URL or transport. Missing console responses
yield `unverified-diagnostics` and unresolved commands with no summary credit.
Missing command closures remain unresolved, including at a tick with no
owned actors. A complete action closure can explicitly establish zero calls.
Raw frames contain no runtime build ID. The build comes from the logs.

The materialized report covers at most 32 commands in a 2,000-tick match.
The CLI reads up to 8 MiB. The loaded adapter permits three log records,
8 MiB per loaded response, JSONL or map, and 32 MiB of diagnostic strings
per log. Both routes cap the joined input at 300 observations, 300 frames,
28 creeps and seven snapshot flags, 64 objects per frame and 128 distinct
action records per tick. The adapter checks closure counts against declared
type and channel totals and distinct recognized diagnostic records across
the selected logs before coverage reconstruction. Ordinary console records
do not contribute even when they carry a `recordId`. No paths from the
retained projection are opened.

Frame runs and consecutive runtime observations split independently at gaps.
Each run comparison uses the score analyzer's exact-overlap rules and
requires one offset with at least two matching observation times and no
compared conflicts. The offset is command time minus pre-frame time.
Ambiguous overlaps, conflicting copies, gaps and missing edges cannot bridge
a join. Both the pre-frame and next result frame must match the corresponding
before-actions rosters, positions, sides and HP. The report lists source
references and segment blockers. An unresolved segment outside the requested
window does not invalidate an independently established pair. An ambiguous
run still contributes its possible assignments. Each pre-action and result
frame must map to exactly one runtime tick, and each of those ticks must map
back to exactly one frame. Adjacent commands can share an endpoint when
both assignments agree.

- `decisions` and `calls` link owned choices to attempts and return codes.
  Scheduling and execution are separate. A missing marker leaves execution
  unobserved. A rejected call with an outgoing marker is contradictory.
- `markers` are observed outgoing fields on the result frame. Single-target
  coordinates must resolve uniquely before movement. `postOccupants` records
  subsequent occupancy. A mass marker is an empty object, with no target.
  Its listed hostile creeps within Chebyshev range three are potential
  recipients only. `recipients` records separate `attacked` and `healed`
  fields. Both rosters must contain living creeps at distinct cells.
  Explicit snapshot and frame creep types and prototypes must agree with that
  identity, and simultaneous `id`/`_id` aliases must agree. Historical records
  can omit types. Each snapshot uses one ID space for creeps and flags.
  Combat requires unique object IDs within each frame collection. A matching
  top-level and embedded representation of the same flag is allowed.
  A flag cannot double as a creep. Explicit `my` and `user` on creeps must
  agree with the selected player mapping. Every projected creep, untyped
  player object without a known flag identity and object with body, active
  parts, fatigue, action log or player-owned HP fields must reconcile with
  the roster. A recipient needs a compatible outgoing marker from the pre-action source,
  with functioning parts, legal range, side, action slot and target or mass
  reach. A missing source leaves attribution unresolved. A possible source
  does not establish a one-to-one pairing or the total number of hits.
- `changes` describes net HP, displacement and functioning parts by actor ID.
  Disappearance leaves the subsequent values null and the actor's final
  effects unresolved. The report counts observed markers on survivors only.
  It cannot recover private enemy choices, exact damage or restoration per
  action, path steps or reasons for nonmovement. It performs no combat model.
  Summary counters exclude unresolved ticks. Inspect their issues separately.

The reference projection's historical build is
`4896ef3596bcca45755413fa8d090a7518bb1ece2ed8d416ea17461109e89215`.
Frames 1–86 establish offset +1 independently of isolated frame 0.
Commands 34–47 yield 81 matched friendly combat/healing attempts, 183
unique single-target joins, 72 changed target cells and three disappearances.
Enemy outgoing markers include 15 melee, 45 ranged, one mass, one direct
heal and 41 ranged heals. At command 40 the enemy ranged unit 3's empty
mass marker has three potential recipients. Friendly melee unit 3 loses
240 net HP and three functional attack parts across that command.
The marker alone cannot attribute that loss.

The existing `retrieve-match.js` plan covers metadata, log chunks, replay zero
and replay chunks. Retain the matching frame responses and fingerprints
alongside the logs, including observations on both sides of the requested
window. Replay zero contains game time zero only. For positive endpoints
`e` through 2000, retained members belong to the inclusive interval
`100 * floor((e - 1) / 100) + 1` through `e`. Logs use positive endpoints.
The combat adapter accepts partial in-range evidence without bridging holes.
Every recognized console record, including `map-state`, `flag-allocation` and
`healer-escort`, must belong to its declared log chunk. Malformed recognized
diagnostics reject even when JSON names or type values use equivalent escapes;
ordinary console text and unknown future record types retain their compatibility.
The metadata/log-only review route cannot reconstruct omitted frames.
Keep the full request URL, exact response bytes and body digest. The
[fingerprint conventions](replay-evidence-contract.md#replay-score-source-retention)
for retrieval and managed analysis differ.
No new endpoint, gameplay logging or storage lifecycle is needed.

Run `node --test --test-concurrency=1 tests/unit/replay-combat.test.js tests/unit/replay-analysis.test.js tests/unit/replay-score-analysis.test.js`
for generated checks.

### Retained authenticated HTTP evidence

Use the [explicit retrieval job](explicit-match-retrieval.md#durable-job-conflicts-and-retry)
only after retrieval has finished. Supply the canonical absolute path to its
`ledger.json`, an independently retained SHA-256 of those exact ledger bytes,
the match ID, inclusive command range, both expected user IDs in own/opponent
order, expected runtime build ID and a comma-separated selection of replay
endpoint ends. These are identifiers, never login credentials.

```sh
node tools/replay-combat.js --retrieval "$JOB/ledger.json" "$LEDGER_SHA256" \
  "$MATCH_ID" 34 47 "$ACCOUNT_ID" "$OPPONENT_ID" "$BUILD_ID" 0,100
```

The equivalent API is `correlateRetrievedCombat({ file, ledgerSha256, replayId,
firstTick, lastTick, accountId, opponentId, buildId, frameEnds: [0, 100] })`.
It returns the same combat report and uses the CLI exit conventions above.
The reader opens no session, runs no worker, writes no files and performs no
managed import. Use a protected local destination for redirected output.

- This reader accepts version 1 jobs with completed authenticated runs and
  exactly one retained, successful GET per planned endpoint. Partial jobs,
  failed runs, retries and multiple response variants are unsupported. Each
  request must match the duration-derived plan, unique attempt UUID, UTC run
  interval, immutable receipt, 200 status, decoded length, content-addressed
  body, URL and HTTP fingerprint. It recomputes the transport validations and
  aggregate coverage for the entire job. A summary or missing body cannot
  supply execution evidence. Trust still depends on the independent ledger
  pin and the original collector. Local hashes cannot authenticate a rewritten
  bundle and a substituted pin.
- The first run must contain every attempt and response in plan order, from
  its start through its completion, inclusive. It may use `--refresh` on a
  new job. Later runs may only reverify those receipts without new GETs.
  A resume may start at the exact millisecond the first run finishes. The
  final receipt belongs to the first run and cannot also satisfy a refresh.
  A later successful refresh would require more than one attempt per endpoint.
- The reader selects metadata, the first log for its map, all log chunks
  covering the command window and next observation, and one to three explicit
  frame endpoints. Commands 34–47 require snapshots 34–48 and complete
  command closures 34–47. There is no assumed frame offset. Each segment must
  establish its own alignment. A gap, missing edge or ambiguity leaves affected
  commands unresolved. Selecting replay zero alone cannot establish a pair.
  The combat checks apply to selected inputs. Unselected endpoints supply
  transport coverage only.
- `authenticated-http` provenance binds the ledger digest, verified request
  count, map checksum and selected receipt IDs, digests, URLs, times, lengths,
  body digests and `explicit-match-http-v1-url-and-body-sha256` fingerprints.
  Frame references use `httpFingerprint`. The console parser uses the logical
  request key and decoded-body digest internally. The map registration comes
  from the validated map-state and exists only in memory. Neither step creates
  a Chromium cache entry, managed score fingerprint or on-disk registration.
- At most 2,000 ticks give 42 endpoints. Each file uses the stable single-link
  reader. Limits are 8 MiB for the ledger, 1 MiB per receipt or metadata body,
  8 MiB per log or replay body and 24 MiB for the selected response bytes.
  Other responses are checked sequentially. The reader requires 100 GB
  available on the evidence volume. The 32-command and joined-input limits
  above still apply. The adapter rejects duplicate selected snapshot ticks.

Run `node --test --test-concurrency=1 tests/unit/replay-combat-retrieval.test.js`
for generated checks. The retained positive control `6acaaa5e81bdde8aef6861ff`
at 34–47 has 77 matched friendly tactical calls, 133 single-target markers,
81 recipient markers and one enemy mass marker. The two retained jobs for
`6aca5a1a81bdde3573685fae` describe one movement-only control in that window.
Log-only historical matches still lack the frames needed to verify execution.

#### Versionless friendly Test builds

The default reader requires numeric versions for both players, including
version zero. For a friendly Test code whose version field is **absent**, use
the explicit offline mode with a separately reviewed
[foreground Test session](arena-evaluation-workflow.md#operation-protocol).
Supply the expected friendly code ID, the absolute path and independent SHA-256
of that session's `state.json`, and the absolute path of the selected job's
`execution/slot01/transport.json`. Obtain the state pin from a trusted session
manifest independently of the HTTP ledger pin. Hashing two untrusted files
at analysis time cannot establish either source.

```sh
node tools/replay-combat.js --retrieval "$JOB/ledger.json" "$LEDGER_SHA256" \
  "$MATCH_ID" 34 47 "$ACCOUNT_ID" "$OPPONENT_ID" "$BUILD_ID" 0,87 \
  --versionless-test "$CODE_ID" "$STATE_FILE" "$STATE_SHA256" "$TRANSPORT_FILE"
```

The example selects endpoints for an 87-tick match. The API adds
`versionlessTest: { codeId, stateFile, stateSha256, transportFile }` to the
retrieval options. Both additional files use the stable single-link reader
with a 1 MiB limit each. The mode has no automatic fallback.

- The original job must pin the friendly code ID and have `codeVersion: null`
  in its expectations (writer option `--code-id` without `--code-version`).
  The friendly code record must omit `version` entirely. Explicit nulls and
  missing opponent versions fail. The authenticated owner, both code mappings,
  player order and match must agree. Require `flags.rank === false`,
  `flags.replay === true` and `hasReplay === true` in the game metadata.
  An explicit negative replay flag also invalidates a versioned job.
- Exactly one reviewed, valid job in the version 1 state must agree on the
  runtime build SHA-256, side, map, opponent, duration and terminal result.
  The foreground controller stores the opponent under
  `state.opponents[JSON.stringify(job.opponent)]`. This entry and every
  review for the same opponent selection must match the authenticated
  username, version, user ID and code ID. Other versions remain independent.
  Server creation time must fall between launch intent and terminal observation
  with the foreground workflow's five-second tolerance. The review pins
  `transport.json` through its bindings. Its authenticated identity, terminal
  metadata, request count and byte total must agree. Both
  `terminalMetadata.meta.ticks` and `logSelectionBasis.engineDuration` must
  equal the full authenticated game duration in ticks, even when only a
  shorter command window is selected. The metadata, opening log
  and every other reviewed log must match the HTTP receipts by endpoint,
  URL, length, decoded byte digest and validation. A changed response cannot
  substitute for the reviewed bytes even when its visible outcome agrees.
- The report keeps `authenticated-http` provenance and adds only `codeId`,
  `stateSha256` and `transportSha256` under `provenance.versionlessTest`.
  No version is inferred. The same build must be emitted throughout the
  required observations and diagnostics. All closure, frame and independent
  alignment requirements above still apply. A Test review cannot replace
  missing ownership mappings, an unavailable replay or a partial HTTP job.

## Interface and input selection

The library interface is:

```js
analyzeReplay({ root, replayId, fingerprints?, scoreFingerprints?, reportMode? })
```

The CLI uses the repository root and accepts a replay plus optional full
response fingerprints:

```sh
npm run replay:analyze -- <replay-id> [fingerprint...]
```

Without fingerprints, every current manifest record for that replay is selected.
With fingerprints, only matching records are selected and each absent requested
fingerprint is reported as unknown. File-backed and evidence-only records are
both supported. Review claiming, examination, saving a report, and completion
remain separate operations documented in the README.

Scoring analysis is opt-in and requires a nonempty list of full managed
score-source fingerprints:

```sh
npm run replay:analyze -- <replay-id> [log-fingerprint...] --score <score-fingerprint...>
```

The `--score` marker separates log fingerprints from score fingerprints.
Omitting it keeps analysis log-only; full API mode preserves the existing
log-only report shape. A score-only API call can pass `fingerprints: []`; the
CLI without log fingerprints preserves its established default of selecting all
current log records.

The CLI uses compact mode by default. `--full-detail` selects the original
exhaustive report:

```sh
npm run replay:analyze -- <replay-id> [fingerprint...] \
  --score <score-fingerprint...> --full-detail
```

The importable API defaults `reportMode` to `"full"`, preserving existing
programmatic consumers and the version-1 full report shape. Callers may request
`reportMode: "compact"` explicitly. An invalid mode is rejected before any
evidence is read.

The analyzer reads `manifest.json` directly. It deliberately does not call the
importer's `list` command or `reconcileCleanup()`, because those lifecycle paths
may migrate or remove records. It requires `replay_logs/`, the manifest, saved
map, and any selected JSONL to be real non-symlink files within the supplied
root. Source cache entries are provenance metadata and are not reopened.

### Explicit synthetic SQLite route

On supported resident Node 24.19+ within major 24, an existing schema-1 synthetic
fixture can be selected explicitly:

```text
node tools/replay-analysis.js --synthetic-sqlite <fixture-root> <replay-id> <log-fingerprint...> [--full-detail]
node tools/replay-analysis.js --synthetic-sqlite <fixture-root> <replay-id> --score <score-fingerprint...> [--full-detail]
node tools/replay-analysis.js --synthetic-sqlite <fixture-root> <replay-id> <log-fingerprint...> --score <score-fingerprint...> [--full-detail]
```

The flag must be first. Unlike the ordinary production CLI, **no source means
rejection**, never selection of every log. `--score` without named logs is
score-only; named logs and scores use the existing combined adapter. At least
one explicit source is required, with at most 64 sources in total. Empty score
lists, duplicates within a collection and invalid full fingerprints reject
before store access. Full/compact defaults match the existing CLI (compact);
the new API defaults to full.

[analyzeSyntheticReplay](../../tools/replay-analysis-command-fixture.js) accepts
`{synthetic:true,root,replayId,fingerprints?,scoreFingerprints?,reportMode?}`.
Inputs and nested selection arrays are copied into private state before awaits;
accessors, sparse/custom arrays, unknown options and caller-supplied schema/
recovery/task overrides reject. It reuses the unchanged
[fixture access checks](replay-log-checkpoint-integration.md), not another backend:
canonical direct temporary `pain-gain-store-v3-fixture-` root, resident fixture
controls/database/sidecars, bound schema-1 descriptor and independent control files.
Production, backup, cache, trial and rehearsal roots are not accepted. This is
not an OS-level no-hydration guarantee; metadata-check/open races remain.

Dispatch uses the existing pinned log/score/combined snapshots and payload readers.
It never calls review commands or reads the monolithic v2 manifest. It builds
only the adapters' bounded selected logical inputs. All unselected diagnostic
and body payloads stay excluded; indexed global ownership/collection facts may
still be consulted. The original v2 API/argument parser and production command
route remain unchanged and ordinary imports remain SQLite-free.

The adapters **materialize selected arrays**, as explicitly authorized for this
integration: 16 MiB aggregate decoded diagnostic-wrapper bytes, 16 MiB aggregate
log JSONLs, 8 MiB expanded metadata and existing 1 MiB field/wrapper/line bounds;
score bodies retain their 4 MiB per-source / 16 MiB aggregate limits. No limits
were raised. Oversized inputs reject without truncation. The analyzer retains
decoded diagnostic/context arrays for overlap and correlation; these loading
caps do not qualify arbitrary derived memory use or end-to-end streaming.
Incremental JSON report output does not change that distinction.

Supported transport-valid selections retain exact v2 analytical results,
provenance, independent ownership/alignment gates and conflict/unknown semantics.
Invalid transport, unavailable selected identities/files, wrong ownership or
corrupt hashes reject without a partial report. Transport-valid semantic failures
remain findings. CLI analytical failures return a JSON report and exit 1;
transport rejection returns no report and a nonzero exit. No winner or action
timing inference is added. No claim/examined state is automatically changed.

Verification on Node 24.19.0: 45 retained synthetic route checks plus 106 unchanged
database-free versioned score-contract checks. Coverage includes both report modes,
log/score/combined parity, selection isolation, ordered wrappers, empty/over-limit
requests, corruption/unavailability and unchanged generation, review properties
and retained file hashes. No large cases, historical Git-object tests or full
database-backed qualification suites ran. Frozen recipe/oracles and the 24
authorized expectation deltas remain unchanged. WebStorm tracing confirms the
three existing adapters; errors/warnings and preservation limits are retained in
the local evidence location.
This is synthetic consumer integration only, not production authority, general
analysis capacity or renewed M2h qualification.

### Synthetic historical index and scout screen

The two remaining derived-report commands have explicit schema-1 fixture routes:

```text
node tools/historical-index.js --synthetic-sqlite <fixture-root> <selection.json>
node tools/scout-hold-screen.js --synthetic-sqlite <fixture-root> <replay-id> <codex/task-id> <expected-build-id> <log-fingerprint...>
```

[The shared route](../../tools/replay-evidence-consumers-fixture.js) reuses the
same fixture access guard, bounded loaders and detached compact analyzer. Ordinary
v2 commands, caching and imports remain unchanged; SQLite is lazily loaded only
for the explicit flag. Production, backup, cache, trial and rehearsal roots reject.
Neither route writes reviews, reports or caches. The normal short snapshot owner
lock is still used; generation, relational reviews and retained file hashes remain
unchanged. Transport corruption/unavailability rejects the operation, rather than
being converted into an analytical finding or a partially successful index.

The [synthetic import seam](replay-synthetic-imports.md) additionally exercises
these readers after actual fixture checkpoint commands. The selected task's
relational review is optionally pinned in the same metadata snapshot; its owner
binding and inline/original `claimedAt` must agree. Null inline projections use the
original checkpoint. A missing relational row retains the legacy original-review
gate; an existing conflicting or unclaimed row never falls back to stale metadata.
This validates a claim, not every unknown review field or gameplay conclusion.
Neither reader changes the record's original `reviews` property or relational rows.

Historical input retains the existing version-1 selection schema: a task ID and
1–8 ordered matches with explicit log/score fingerprints, opponent, configuration
label/basis/expected build and optional reported final tick. At most **64 sources
across the whole request** are allowed. Each current record must already be claimed
by that task. Selected missing and retired identities remain distinct unavailable
rows, in the requested order; missing records do not imply retirement. Available
log selections check original association history against indexed retirement facts.
Score-only selections retain their separate identity/collection checks. Matches are
processed one at a time, never pooled into one corpus analysis or cross-match view.

Screening requires **explicit nonempty log fingerprints**, at most 64, rather than
implicitly selecting all current logs. Every selected log must be current, claimed,
of the exact expected build and accepted by the analyzer. Existing fingerprint
ordering, membership/scout selection, hold/release decisions, diagnostic closures,
conflict rejection and following-position observations are unchanged. Analysis and
screening consume the same pinned, verified selected inputs; no second pathname
read or controller evaluation is added. Scheduling, observed displacement and
gameplay benefit remain separate conclusions.

Options and nested values are privately snapshotted before awaits; accessor,
inherited/custom-prototype, sparse, duplicate and coercible identity inputs reject.
Selection controls are at most **64 KiB**, depth 16, 2,048 values and 128 properties
or array members per object. The existing adapter limits remain: 8 MiB expanded
metadata, 16 MiB selected diagnostic wrappers, 16 MiB JSONLs, 1 MiB individual
metadata/wrapper/JSONL line and map, 4 MiB per score body / 16 MiB aggregate, and
256 pinned handles. Selected arrays and analyzer correlation structures remain
materialized; this is not end-to-end streaming or a general heap bound.
There is a **60-second cooperative deadline**, checked around loading/analysis and
between matches, not a hard interruption of synchronous analyzer work. Normal
finite lock/busy limits remain. No budgets are automatically increased.

Indexed availability is read before pinning; a monotonically changing store
generation across assembly causes `CHANGED_INPUT`, with no retry. Generation is
used only as a coherence fence, never as evidence identity or a cache key. This
does not make separate matches one global snapshot or prevent metadata-check/open
races and unsupported out-of-protocol filesystem mutation. Those existing access
limitations remain. Control-reader operation errors retain separate cleanup errors;
no broader fault qualification of unchanged adapters/core is implied.

Synthetic results use **`cache: "disabled"`** (or the existing `"none"` for an
unavailable-only historical row). All analytical report fields remain equivalent
to supported v2 inputs. No old cache is consulted or written. ADR 0006's versioned
v3 cache domains are **deferred**, not implemented by this read-only seam; production
cache integration/invalidation still needs its own gate.

Focused retained fixtures verify v2 parity, ordered current/missing/retired
selections, selection isolation, claim/build/link gates, an exercised hold/release,
payload corruption, finite limits, generation-change rejection and unchanged
store/review/evidence state. The new task receipt is
the local evidence location.
Frozen score contracts and accepted review/analysis routes are unchanged. No real
capture, import, review command, cleanup, production activation or qualification
is performed. Production cutover and M2h remain outside this synthetic integration.

## Report contract

Full reports have `reportVersion`, `replayId`, sorted selected fingerprints,
sorted findings, and pass/fail/unknown totals. Volatile timestamps and absolute
paths are excluded. Repeated analysis of unchanged bytes produces identical
data. Full mode retains every finding, alignment candidate, score observation,
event, and provenance chain exactly as before.

Compact reports add `reportMode: "compact"`, `evidenceSummary`,
`findingSummary`, and an explicit non-exhaustive `detail` declaration. Finding
totals remain exact. Finding summaries group by rule, verdict, and build
provenance and provide counts, evidence-reference counts, tick/game-time spans,
and up to three deterministic representative references, messages, and bounded
observed-value summaries. Scoring sources, validation, coverage, groups,
mapping, build association, terminal
uncertainty, every direct/derived measurement, and every mapped difference are
retained. Per-source validation retains layer statuses, item-status counts,
blockers, issue counts by kind, covered ranges, and representative assessments;
full mode retains every assessment and issue. Repeated frame identities use
segment IDs plus counts/endpoints; relationships use counts/ranges and labeled
representative records. Alignment
alternatives use exact candidate counts and offset ranges plus representative
contributors. Event output gives exact counts/ranges and representative events.
These abbreviations never select an alternative or turn an unknown into a
conclusion. The report names `--full-detail` as the reproducible route to every
omitted evidence chain.

The CLI serializes either mode as deterministic two-space-indented JSON
incrementally, so output does not require one process-sized string. Each
submitted write must complete before the next one, output errors and premature
closure reject the operation, and the writer neither ends nor destroys its
caller-owned destination. Compact analysis aggregates findings as they are
produced and discards exhaustive contributor lists for ambiguous alignment
candidates. Parsed inputs, normalized timelines, score progression,
comparisons, and event analysis remain materialized; compact mode is not a
streaming analyzer.
When scoring is selected, the report additionally has sorted
`selectedScoreFingerprints` and `scoring` with source limitations, segments,
groups, relationships, mapping, alignment, build association, observations,
slot-derived comparisons, event associations, and explicit unknown terminal
status. Invalid selected sources remain visible with `integrity: "invalid"`
but contribute no segments or measurements.

Every finding contains:

- the replay ID;
- a stable rule name and `pass`, `fail`, or `unknown` verdict;
- project-relative file, fingerprint, line, diagnostic key/record, tick, or
  actor evidence as applicable;
- build provenance status and the relevant build ID;
- a short evidence-limited message and optional observed values.

Provenance is `local-source-match` when all supporting tagged evidence matches
the checked-in generated build ID, `tagged-unmatched` for one valid other build,
`legacy-unknown` when supporting evidence is untagged, and `conflicting` for
multiple tagged builds. A nonlocal valid build is not a failure by itself, and
an untagged or missing requested record is never assigned another response's
build. A replay-level build conflict remains visible, but does not erase a
finding whose own dependencies all have one compatible build. Conclusions that
would cross incompatible builds are unknown.

## Flag arrival report for reviewed frames

`tools/flag-arrival-report.js` provides a separate read-only derived report for
the prepared arrival pilot. It neither changes `analyzeReplay` nor reads managed
captures, discovers files, collects matches or changes acceptance/retention gates.
Use `flagArrivalReport(input)` or
`node tools/flag-arrival-report.js /absolute/normalized-input.json` with Node24.
The CLI reads only that regular non-symlink file, capped at32MiB, and includes its
SHA256 in the output. It writes JSON to stdout and never rewrites evidence.

Input explicitly labels `evidenceKind` (`generated`, `reviewed-native` or
`unverified`), retained in the report without inferring native qualification.
It identifies `buildId`, `matchId`, `mapHash`, `side` (`player1`/`player2`),
`opponent: {username, version}`, `terminal: {result, tick}` or explicit null, and
`frames`. Each frame supplies the original parsed `snapshot`, `movementAttempts`
(owned actor IDs with actual `move`/`moveTo` attempts, regardless of return code),
and `cpuMs`. Explicit null means unknown for attempts/CPU. An empty attempt list
requires complete upstream movement coverage; missing evidence is not a hold.
Reduce only already-reviewed, explicitly selected observations with original
hash bindings. The report does not validate those upstream audit/provenance
claims and must not be used to qualify a capture. No generic raw-log reader is
added. The retained task's reducer is fixed to its selected sealed artifacts.

At most6000 supplied frames deduplicate to2000 unique match ticks,28 creeps and
seven flags per frame. Conflicting overlaps, builds, geometry, member slots and
unsupported phases reject. Identical overlap contributes once; known data may
enrich explicit unknowns. Runtime code/imports and CPU instrumentation are
unchanged. Work is bounded by these offline input/roster limits.

Episodes follow observed stable flag/member identities, not permanent slots.
The report separates first observed ownership, supported local arrival, observed
defense and consecutive defense handoff. Phase/budget/deadline runs expose the
old guard/travel mismatch. Quiet owned travel with healer range4 and no group
movement attempts has explicit runs; healer stationary transitions are measured
separately. Local arrival uses the source contract's all-four flag range3 and
same-healer support. Current functioning weapon/MOVE reach supplies quietness.
Ownership intervals continue after group release while observations remain
consecutive. Gaps censor episodes and ownership; admission at a clipped start
and defense before the first observation remain unknown. Ownership/displacement
are never attributed to a capturer/command. Income is instantaneous points per
tick, not accumulated score. First-tick CPU stays separate from ordinary samples.

All35 generated regressions cover these boundaries and the explicit-file CLI,
including explicit before-actions timing and evidence-kind labels.
The native4a loss versus Golden Eagle247 at1703 yields450 unique selected frames,
unknown401–1652, a33-observation range4/no-attempt run93–125 and no local arrival
for that episode. This extends the earlier100–125 manual witness. The generated
long-route control still has equal parent/candidate arrival33; no competitive
gain follows. Runtime/builds and the prepared pilot remain unchanged.

## Validation and merging

The analyzer revalidates manifest record fields and source identity, replay/map
association, map registration, JSONL byte hashes and schemas, raw typed
diagnostics, record build IDs, and stored coverage summaries. The registered,
embedded, and recalculated canonical map payload checksums must agree. The
saved-file byte hash is reported separately and is never substituted for the
payload checksum.

Stored per-response diagnostic summaries are recomputed with their original
`otherEntries` keys. Replay-wide merging uses fingerprint-qualified keys so
that identical local key names from different responses remain distinct.

Snapshots with the same tick and diagnostics with the same `recordId` are
compared canonically by recursively sorting object keys while preserving array
order and all values. Exact overlaps retain all source references and are
deduplicated for analysis. Conflicting variants are reported and withheld from
dependent conclusions. Replay-wide coverage is recomputed from raw evidence;
stored per-response summaries are only consistency checks.

Complete M2 closures support membership evidence only. Complete M3 closures
support membership and action evidence. A complete closure with zero records is
an explicit covered zero; a recorded hold or no-action is an explicit decision.
Missing records, unsupported versions, missing closures, gaps, conflicts, and
correlation failures remain distinct unknowns.

Current version-2 closures additionally cover exactly one `runtime-cpu` sample.
For a valid complete sample, rule `cpu.measurement` reports raw `elapsedNs`, the
applicable `limitNs`/`limitKind`, and derived `headroomNs`. This is elapsed CPU
through the sampling call, not exact final-tick CPU or differential diagnostic
overhead. Negative headroom is retained as an observation without imposing a
threshold. M2/M3 closures remain valid but yield unknown CPU availability;
missing, malformed, unsupported, conflicting, incomplete, or build-incompatible
CPU dependencies cannot produce a measurement pass.

For supported M3 producer evidence, action completeness also requires exactly
one movement, healing, and combat decision for each owned creep in a compatible
same-tick snapshot. Holds and no-actions satisfy that requirement. Covered zero
action events are established only when the compatible snapshot has no owned
actors; without the snapshot, the expected actor/channel set is unknown.

## Derived checks and limits

Membership reconstruction starts only from a valid baseline and stops at any
coverage gap or contradictory transition. A valid reset must be followed by a
same-build full baseline at the declared next epoch. An unexplained rebaseline
or epoch jump is rejected; an epoch-one rebaseline or incompatible-build
baseline starts an independent boundary whose continuity is unknown. The
analyzer checks late additions, presence transitions, stable assignments,
dead-member nonreactivation, and agreement with compatible owned pre-action
snapshots.

Action checks use recorded attempts and same-tick pre-action state; they never
rerun selectors. Before tactical range checks, the actor must be owned and the
recorded target identity and coordinates must agree with a compatible snapshot.
Contradictions are reported while dependent range remains unknown. The analyzer
also checks required functioning parts, Chebyshev range for attack/heal methods,
and same-actor command compatibility. `heal` with
either ranged weapon, and `attack` with either ranged weapon, are allowed.
`rangedAttack` and `rangedMassAttack` share one slot. `rangedHeal` conflicts
with all attacks and `heal` conflicts with `attack`. For a mass call the
analyzer checks the recorded origin against the actor instead of a target range.

A null return code still proves the call occurred without a numeric result and
reports `schedulingAccepted: null`; zero reports `true`, and a nonzero integer
reports `false`. Even zero proves scheduling only. Movement findings report the
attempt separately from displacement observed in tick `n + 1`; remaining
stationary is not labeled an engine failure. Health findings report positive,
negative, or zero deltas only for consecutive compatible-build snapshots.
Neither kind of state change is assigned to a command, and missing ticks are
never bridged.

## ADR 0005 scoring analysis

Every selected score artifact is rechecked as a safe uniquely owned regular
file. The analyzer verifies its response and request-qualified hashes, reparses
the exact body, recomputes layered validation and coverage, and accepts legacy
numeric gap arrays only through the Milestone 1 comparison normalization. It
never trusts `sourceEntry`, timestamps, filenames, import order, requested-time
order, or review state as sequence evidence.

Strict `gameTime` decreases and malformed frame elements create local segment
boundaries. Exact canonical frames create candidate edges only between sources.
The complete candidate graph is evaluated before grouping; a component with
two same-source segments or a cycle in source-proven overlap order is rejected
whole as `ambiguous-overlap-bridge`. No compatible subset is selected.
Accepted overlaps are deduplicated with all source references, while different
same-time frames in an accepted group fail integrity. Same-time frames in
unrelated groups remain `ambiguous-segment` rather than being merged.

Direct slot observations come only from recomputed valid item assessments.
Derived score change requires the previous integer `gameTime` in the same local
segment or accepted group and two valid cumulative scores. Gaps, conflicts,
missing scores, and decreases produce an explicit non-derived status. A decrease
breaks that pair without proving a reset; the current observation can begin a
later consecutive pair. Displayed gain is always direct and may differ from the
derived change, including repeated-score terminal-style frames.

Cross-evidence mapping recognizes the original stable string `id` and the
observed production `_id` only on typed replay objects (`prototypeName` plus
`type`). If both fields are present, both must be nonempty and equal. Duplicate
IDs must have identical normalized evidence. An explicit
`user: "player1"` or `user: "player2"` links each recognized object to a payload
slot; selected trusted runtime snapshots can then establish ownership through
the same ID and `my` field, with both slots supported and opposite.

The bounded production metadata adapter separately recognizes only the observed
`game` wrapper whose current `user`, two `_id`-identified `users`, two uniquely
identified `codes` with user references, and nested two-entry `game.usersCode`
form a complete reference chain. Numeric `firstPlayerIndex: 0` maps
`usersCode[0]` and `[1]` to `player1` and `player2`; numeric `1` reverses
that resolved code/user order. No other values or coercions are supported.
Usernames and array position in `users`/`codes` have no meaning.
Present wrapper/nested match IDs must agree with the hash-verified selected
record and request. Legacy omissions remain omissions. Present code versions
must be nonnegative safe integers; omitted versions remain unknown. Selected
metadata sources must agree on slot code IDs and on every known version for
the same code. Code/version identity is not a runtime build identity.
Every present legacy identity array is assessed before mapping: a malformed
representation prevents establishment, while valid simultaneous arrays must
exactly agree with the derived slot order. Simultaneous `id`/`_id` fields must
agree. Absent, malformed, duplicate, unresolved, or conflicting forms remain
unknown or conflicting.
This analyzer result is reported as `metadataIdentity`; it neither changes nor
replaces the retained Milestone 1 validation summary.

Winner-index interpretation is deliberately separate and unsupported by this
adapter: neither nested `game.result` nor score ordering supplies player
identity or a terminal winner. The terminal conclusion remains unknown.
No winner-index semantics are adopted from reference repositories. Supporting
a winner result would require separately established payload semantics and
validation, not reversal of an assumed score index. The reversed-slot extension
is covered by original synthetic tests in
`tests/unit/replay-score-metadata.test.js`, not a new live qualification.

### Synthetic metadata contract v2 (2026-10-12)

The historical `replay-score-analysis-m2d-recipe.js` and its two frozen JSON
oracles remain byte-for-byte unchanged. The original recipe's metadata uses
`_id: "game"`, whereas its request identifies `replay-ref-100`.
The strict adapter must reject this contradiction; retaining the historical
`established` expectation would weaken the identity gate.

`tests/fixtures/replay-score-metadata-contract-v2.js` pins the unchanged recipe
and both oracle SHA-256 identities before parsing or importing any input.
Its shared loader snapshots the bytes, rejects unsupported versions/inputs,
and checks fixed inventories of sixteen main cases, five supplemental cases
and exactly `full`/`compact` report/hash modes before comparisons. Missing,
extra, reordered or empty inventories fail; coverage never derives from an
unchecked oracle. The recipe is imported from its verified byte snapshot,
not reread from a potentially changed pathname. Detached tests, ordinary tests,
their worker and the transitive storage-fixture helper use this same gate.
The module derives a separate, versioned expectation in memory. It
authorizes only the following changes for the twelve explicitly named scenarios
that select this metadata, in full and compact modes:

- `scoring.metadataIdentity`: established becomes conflicting; resolved slots
  become null; its one source reports `match-identity-disagrees`.
- The single `score.metadata-identity` finding: pass becomes fail, with the
  corresponding message and observed identity (or compact representation).
- Summary counts: one fewer pass and one additional fail. Expected report
  hashes are recomputed from these explicit deltas, never from actual reports.

All source hashes, inputs, selections, other findings, mapping/alignment,
scores and unknown terminal conclusions retain exact historical expectations.
The four unaffected main scenarios and all five supplemental cases stay exact.
Both the existing compatibility test and its worker use the same versioned
expectation layer; no parity assertion is excluded. This does not execute or
renew the database/storage qualification suites.

`tests/unit/replay-score-contract-v2.test.js` compares all sixteen main and five
supplemental cases through the detached, database-free analyzer in both modes.
A separate synthetic valid-ID variant recomputes all body-dependent references
and tests both orientations. Malformed, null and mismatched IDs still conflict;
metadata alone still cannot certify runtime ownership, alignment or a winner.
Run this file and `tests/unit/replay-score-metadata.test.js` with resident Node
24.19+ within major 24. `tests/unit/replay-score-contract-inputs.test.js` adds
database-free altered-input, exact-inventory and pre-import validation checks;
it inspects ordinary/worker integration statically, without running database
paths. Historical receipts and qualification limitations remain
unchanged; this contract reconciliation establishes synthetic compatibility only.

Reversed mapping is valid. Metadata-derived mapping applies to a sequence group
only when that group independently contains both slot labels; snapshot-derived
and metadata-derived results must agree for every available slot observation,
including partial snapshot evidence. Mapping is not carried across an
ambiguous or rejected boundary. Missing or conflicting evidence keeps
ours/opponent differences unknown.

Alignment compares normalized frame `objects` (supported identity, position,
health, fatigue) and flags (identity, position, ownership when present, score
rate) with selected snapshots. A production flag is an object whose
`prototypeName` is exactly `ScoreFlag`; its `user` is not reinterpreted as the
runtime `owner`. Original top-level `flags` remain supported. If both flag
representations occur, their normalized ID sets and shared fields must agree;
an explicitly empty representation is present rather than absent, and a
malformed present representation is conflicting. Identical duplicates
deduplicate, while conflicts suppress alignment. One offset must have at least
two compared times, no conflicting frame, and no
structural frame gap across its supporting interval; zero or multiple fitting
offsets remain unknown. Each candidate records the exact snapshots and build
IDs that support it. Mapping and alignment are independent. Build association
is valid only when every contributing snapshot carries the same valid build ID;
legacy-only or mixed tagged/legacy contributors remain unknown, while different
tagged contributor builds conflict. Objective and escort-decision associations
are limited to the established interval and compatible tagged snapshots and
diagnostics. Score records retain `embeddedBuildId: null`, and all associations
explicitly disclaim causality and strategic benefit.

Synthetic fixtures verify these rules and byte-for-byte read-only behavior. The
[M5 live-validation checkpoint](replay-validation-2026-09-30.md) records one
current-build replay, deterministic report, captured coverage, CPU/headroom,
diagnostic size, timeout observations, and exercised state changes. The absent
terminal tick, live reset behavior, exact final CPU, differential diagnostic CPU
overhead, engine causality, and strategic benefit remain unknown.

## Opt-in synthetic derived-report caches

Historical indexing and scout screening accept a final `--cache` only in their
explicit `--synthetic-sqlite` CLI routes. Their APIs accept `cache: true`; omission
or false preserves the previously tested read-only `cache: "disabled"` behavior.
Plain `replay:analyze` has no report cache dependency and remains read-only.

The [cache adapter](../../tools/replay-analysis-cache-fixture.js) uses ADR domains
`historical-store-v3-v1` and `scout-hold-store-v3-v1`. It binds store identity,
ordered selected logical values, associations/history, metadata and hashes,
selection/configuration, local build and reader/analyzer dependency hashes.
Claims and selected payload integrity are rechecked before every hit; the current
implementation also recomputes analysis and compares the complete report digest.
It demonstrates cache correctness, not analyzer speedup. Unselected records and
reviews do not enter the key. Generation guards coherent selected assembly and
is recorded in the cache envelope, never included in the key: unrelated commits
can reuse a fully revalidated identical report. Future/foreign generation or
store bindings and altered report hashes reject; changed selected inputs miss.

Caches are derived regular files under the guarded fixture's `analysis_cache/`.
There are no database/review mutations. Cache inputs are bounded at 64 MiB,
reports at 8 MiB, each fixed dependency at 1 MiB and reads at 64 KiB. Existing
selected metadata/diagnostic limits and the 60-second cooperative consumer
deadline remain. This is bounded materialization, not end-to-end streaming.
Publication fsyncs an exclusively created temporary, links without overwriting,
then syncs the directory. Only that successful operation's temporary link is
removed; failed/concurrent temporaries remain. Earlier cache versions are not
read or deleted. No automatic cleanup, pruning, repair or schema upgrade runs.
Malformed, symlinked or dataless cache/control files reject before reuse.

Historical/scout report parity, misses/hits, metadata invalidation, claim and
integrity revalidation, unrelated-generation reuse and interrupted publication
are exercised with new synthetic fixtures. See the
[lifecycle integration](replay-log-checkpoint-integration.md#selected-synthetic-lifecycle)
for the combined workflow and retained receipt. Ordinary production v2 cache
behavior is unchanged. Production cache activation and fresh qualification remain
open; no gameplay improvement is claimed.

## Synthetic report-mode benchmark

Run the bounded benchmark with:

```sh
node tests/benchmarks/replay-report-modes.mjs
```

It creates and removes an isolated synthetic root, then runs full and compact
analysis in separate fresh Node.js processes over the same 180-frame selection.
The fixture has 167,992 selected artifact bytes, repeated provenance, and many
valid alignment offsets so alternative handling dominates the full report. Both
modes produced the same 554 pass, zero fail, and 547 unknown totals and the same
unknown alignment outcome. On the 2026-10-02 verification environment:

| Mode | Serialized bytes | Peak RSS (`maxRSS`) | Elapsed |
| --- | ---: | ---: | ---: |
| Full | 61,189,120 | 139,808 KiB | 1,441.875 ms |
| Compact | 217,138 | 75,504 KiB | 92.013 ms |

That run reduced output by 99.65% and peak process RSS by 45.99%. Elapsed time
also fell because the exhaustive candidate graph was neither retained nor
serialized. These are one-run synthetic measurements, not production replay
performance guarantees. Peak RSS includes process startup and all analysis;
the remaining parsed evidence, timelines, measurements, comparisons, and event
work still scale with selected input.
