# Bounded recurring collection coordinator

Status: implementation candidate, offline verification only. No service, watcher,
schedule or live coordinator has been activated. Users start matches manually;
this command has no match-start interface.

## Explicit scope initialization

Use one canonical resident discovery spool outside the repository and Arena cache.
Initialization itself performs bounded discovery, but **no retrieval**. The following
commands are documentation for a future separately authorized live task, not steps
run during implementation:

    node tools/collect-matches.js init <spool> <account-name> <account-id> <arena-id> exclude-first-observed-ids --accept-unseen-history
    node tools/collect-matches.js run <spool> [cycles] [poll-ms]

There is no default scope or automatic adoption of historical intents. `init`
persists the exact account/arena and explicit start policy before discovery. It
requires available-history enumeration before publishing an immutable baseline
of **all observed game IDs**, including unfinished/unavailable matches. Initial
IDs are excluded permanently from this scope: the existing 57 matches are not
implicitly queued. Initialization never executes handoff, including on retry.
Repeated initialization must match the persisted scope; it cannot replace the
baseline. No reset, scope-widening or retry-reset command is supplied.

`--accept-unseen-history` explicitly accepts the following limitation: later IDs
absent from the initial observed set are in scope even if they are older matches
that were previously unavailable. They are **not** proven newly played matches.
This is an observed-ID boundary, not a complete-history or timestamp boundary.
Equal timestamps do not collapse identities or exclude unseen IDs. There is no
timestamp watermark. If that tradeoff is unacceptable, do not initialize or
activate this policy; a separately designed scope policy is needed.

Partial initialization keeps its evidence and fails without a baseline. Available
enumeration still carries retention, all-mode and pagination uncertainties. The
baseline retains its discovery-run ID, ledger hash and gaps; it is never labelled
complete. Historical fixture positions 40–46 remain missing, not synthesized.

## Queue, recovery and interfaces

`tools/collect-matches.js` calls only the existing `discoverMatches` and
`retrieveIntent` interfaces. It implements no HTTP transport, authentication,
raw-response retention, managed admission or review lifecycle. Discovery allows
the new `collection/` control directory but never reads or edits it.

The coordinator owns `collection/scope.json` and `baseline.json` (immutable),
`state.json` (atomic mutable queue/run checkpoints), and a persistent `.writer.lock`.
All publications use the existing fsync/atomic helpers; dataless/symlink inputs
fail closed. Temporary publications are retained, never cleaned up.

Before publishing `baseline.json`, an atomic, fsynced `state.json` checkpoint
commits its exact UTF-8 bytes and SHA-256 in `baselineCommitment`. The commitment
is retained after publication. Recovery verifies its checksum, scope, exclusion
shape and link to the saved initialization discovery proof before comparing the
baseline bytes. Only an unfinished committed publication may publish an absent
baseline, using those exact bytes without rediscovery. Publication then precedes
the final `baselineSha256` checkpoint. Repeated recovery cannot change exclusions.

Missing, altered or unverifiable commitments fail closed before discovery or
dispatch. Legacy coordinator state without the commitment field is rejected;
there is no automatic migration, pinning from current baseline bytes or rebuilding
of a missing completed baseline. A fresh initialization interrupted before any
commitment may retry discovery, but cannot dispatch without completing initialization.

The collection lock covers the entire finite invocation, including underlying
cleanup. Lock order is collection → discovery spool → worker job. A brief root
lock safely creates the control directory, then releases before acquiring the
collection lock. No root lock is held while calling discovery or handoff. Direct
discovery and handoff still enforce their own root/job locks.

Every cycle starts discovery from the history head. Under the root lock, the
coordinator then requires the saved completed discovery run to match that call's
result. Concurrent replacement/pending publication fails explicitly. Discovery
has already retained and verified its source evidence. Its projection populates
one queue entry per account/game; entries and their stable worker path are saved
**before** advancing coordinator discovery progress. A crash before that progress
checkpoint repeats reconciliation rather than skipping IDs. Discovery's existing
page checkpoints already follow durable evidence/intents.

States: `unresolved`, `blocked`, `queued`, `dispatching`, `retry-wait`, `attention`,
`partial`, `retrieved`. Identity/hash changes block the queue entry. Current
eligibility gates queue selection, and handoff independently revalidates exact
intent bytes, referenced receipts/bodies, latest finished/replay-ready metadata,
sticky conflicts and identity **under its root lock before authentication/GETs**.
The queue never overrides an ineligible intent or rewrites immutable intent bytes.

Dispatch reservation/state is durable before invoking handoff. The same account/
game delegates to the same existing association and job on every retry. A crash
or signal after dispatch may require another handoff invocation; it is not an
exactly-once function-call guarantee. Handoff's verified resume avoids redundant
GETs for retained responses. Completion recorded before a coordinator crash is
reconciled by this same resume path, not by creating another job.

Successful queue entries are not automatically redispatched. If subsequent
discovery revokes eligibility, they become blocked/unresolved while their previous
retrieval result remains recorded. Restored valid eligibility does not require
refetching a previously collected job. Independent spools cannot ensure global
deduplication; use the same canonical spool.

## Fixed limits and retry policy

- Default/max 3 cycles per invocation; CLI may reduce to 1 or 2.
- One worker at a time, at most one job per cycle. Poll interval defaults/minimum
  60 seconds; maximum 300 seconds. No sleep after the final cycle.
- Overall deadline 30 minutes, including polling; operation cleanup has its
  existing separate bounded stages. No automatic restart of this finite command.
- Each discovery: max 100 GETs, 3 reconciliation sweeps, at most 10 minutes,
  8,000,000 decoded bytes/response, 15-second HTTP and 45-second IPC limits.
- Each handoff: existing max 100 GETs, 512,000,000 decoded GET bytes,
  16,000,000 bytes/response, 15-second HTTP limit, 10-minute deadline. Worker
  attempts remain capped at 3 per request **across all invocations**.
- Before each operation reserve its full upper envelope durably: discovery
  100 GETs/800,000,000 bytes; handoff 100 GETs/512,000,000 bytes. Therefore max
  600 GETs/3,936,000,000 decoded GET bytes per coordinator invocation. These are
  conservative reservations, not measured transfer totals. The underlying
  ledgers retain actual requests/bytes; coordinator failure never refunds a
  reservation. At most 6 fresh logins; authentication responses are separately
  capped at 8 MB for discovery and 16 MB for handoff (72 MB total), not retained.
- At most 3 handoff dispatch reservations per account/game across coordinator
  restarts. A reservation may be consumed even if interruption prevents a call.
- Control state max 4 MB, 2,000 observed/queued matches, 100 run records; underlying
  discovery/handoff state/evidence limits still apply. Exhaustion fails explicitly.

Only clean `job-locked` contention is automatically retryable: delays 60 then
120 seconds, within cycle/dispatch budgets. No sleeps/retries extend the run.
Interrupted dispatch resumes the same job in a **later explicitly started
invocation**, within its remaining dispatch limit. No worker attempt history,
handoff accounting or existing response is reset. Request reservations for an old
invocation remain recorded; a new explicit invocation has a new finite envelope.

Partial retrieval, storage/identity/evidence errors and ambiguous transport/session
errors require attention, not automatic retry. Authentication failures stop the
invocation explicitly; a later eligibility change cannot clear this attention
state. No expiry renewal or Steam-restart recovery is introduced. A retry with
cleanup failure is not safe contention and also stops. There is deliberately no
automated repair/reset path in this candidate.

SIGINT/SIGTERM/deadline propagate cancellation into the existing operation and
abort polling. The coordinator awaits its bounded cleanup before releasing its
own lock. Primary errors preserve separate `cleanupFailures`; shutdown errors
cannot convert a failure into success. Real OS/event-loop progress is required;
synchronous filesystem work is not hard-real-time bounded. Forced authentication
termination cannot confirm ticket cancellation without acknowledgment.

## Outcomes and qualification

`scope-initialized-with-coverage-gaps` initializes exclusions only.
`bounded-cycle-finished-with-coverage-gaps` means the finite cycle limit was
reached without unresolved queue work/operational gaps, **not lossless catch-up**.
`partial-with-gaps` retains pending/unresolved/blocked/attention/partial jobs,
discovery gaps or operation errors. CLI exits 2 on partial/failure; otherwise 0.
Unknown retained-history coverage never becomes a complete baseline.

Runtime-emission completeness stays `unknown`; managed admission `not-attempted`;
analysis alignment `unassessed`. Retrieval completion never marks reviews done,
releases claims, deletes evidence or establishes tactical correctness. For duration
N, game ticks 0–N−1 are not interchangeable with runtime labels/terminal frames.

Offline verification uses `tests/unit/collect-matches.test.js` with synthetic
spools, mocked discovery/handoff, injected time, and real discovery/handoff only
with mocked authentication/transport. It covers startup exclusions, duplicates,
equal timestamps, publication interruption, stable-job resume, current eligibility,
corrupt referenced evidence, concurrent invocation, gaps, budgets, retry/attention
states, cancellation and combined errors. No live spool or Steam binding is used.

Recorded implementation validation: 27 coordinator tests plus 48 discovery and
85 handoff/retrieval/lifecycle tests passed (160 total), along with `npm run check`
and explicit syntax checks. The candidate remains unstaged and ready for review.
Receipt: `/Users/zoltanka/.local/share/pain-and-gain-evidence/collection-coordinator-20261010-GhX0Yf/report.json`.

Interrupted-baseline correction: the altered-exclusions regression failed against
the pre-fix coordinator, then passed after the commitment change. All 40 coordinator
tests passed, including the existing discovery/handoff integration with mocked
authentication/transport. Syntax, whitespace and `npm run check` passed. The
unchanged discovery and handoff/retrieval/lifecycle suites' 133-test validation was
reused, not rerun. Separate before/after receipts:
`/Users/zoltanka/.local/share/pain-and-gain-evidence/coordinator-baseline-fix-20261010-8lP9mm/`.
This correction remains unstaged and requires review; no live qualification ran.

The separately qualified selected handoff is evidence only for its known setup:
`/Users/zoltanka/.local/share/pain-and-gain-evidence/handoff-live-20261010-hVdim7/report.json`.
Coordinator review and an explicitly scoped live qualification remain prerequisites
to any activation. The next live qualification must be **initialization-only**
to guarantee no historical retrieval; dispatch qualification is separate. This
correction adds no match-ID gate or scope change. Expiry/renewal, Steam restart,
Arena-closed operation, server
retention/all-mode coverage and admission remain unqualified. The approximately
531 MB managed-v2 manifest is a separate risk, not addressed here. Experimental
SQLite/v3 is not production-qualified.

Historical blob hydration, unresolved-cause pack residency change, setup-error
artifact, original receipts and synthetic spools remain preserved as documented
in [retrieval](explicit-match-retrieval.md) and [discovery](one-shot-discovery.md).
Tactical/strategic work, arrival hold, M2h and unrelated storage work remain paused.
No full `npm test` or paused qualification suite is part of this verification.
