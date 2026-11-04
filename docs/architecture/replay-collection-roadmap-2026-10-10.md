# Replay collection, storage and analysis roadmap

Roadmap date: 2026-10-10. Closeout update: 2026-10-11 (Budapest).
Status: demonstrated-workflow closeout; replay development paused.

Immediate replay work is complete for the demonstrated explicit-match workflow:
bounded collection and verified resume, targeted admission through matching original
cache responses, and opening player/state correspondence. This is not automatic
collection or whole-match analysis readiness. No further infrastructure task is
being activated. The milestones below retain future gates, not operational authorization.

Milestones 1–2 passed review and bounded live handoff/resume. The isolated
[bounded coordinator candidate](bounded-collection-coordinator.md), including its
interrupted-baseline correction, is implemented and offline-tested but awaits review.
Coordinator development and live collection remain paused/inactive.

## Priority and boundaries

First make evidence collection reliable after matches **started manually by the
user**. No component, including Codex, may start matches. Prioritize complete,
recoverable evidence over latency or compact files. Collection must remain useful
when managed admission or analysis is blocked.

This task authorizes only this document. Future code changes, live probes,
recurring processing, storage migration and publication each need separate scope
and approval. Automatic collection remains inactive. Tactical/strategic work,
two-scout implementation, arrival hold, M2h and unrelated storage diagnostics
remain paused/parked.

## Current state and evidence

Fresh resident inspection found local main at
`9434c5f5d8dd44fa3a3ec5f786be3b2ba32bc64c`; this is not fresh GitHub or deployment
verification. The resident index hash matches the correction receipt; this update
does not repeat implementation review or analysis. Past tests/live results below
are reused receipt evidence, not checks rerun for this roadmap.

| Capability | Established scope | Remaining boundary |
| --- | --- | --- |
| [Explicit retrieval](explicit-match-retrieval.md) | Latest selected match retained all 42 planned responses; verified resume made zero additional evidence GETs. Earlier match retained 28 | Usable explicit collection, not runtime-emission completeness or unattended operation |
| [One-shot discovery](one-shot-discovery.md) | Historical qualification: 75 successful GETs, two agreeing sweeps over 57 entries and 57 eligible inactive intents; later selected-match collection identified one new game ID | Available-history enumeration only; no lossless catch-up, retention or all-mode guarantee; not backlog authorization |
| [Selected-intent handoff](explicit-intent-handoff.md) | Reviewed checkpoint correction, 85 focused tests recorded; bounded live retrieval and same-job zero-GET resume demonstrated | Explicit selection only; automatic processing inactive |
| [Bounded coordinator](bounded-collection-coordinator.md) | Baseline commitment correction implemented; 40 coordinator tests passed, 133 unchanged tests reused | Awaiting review, not live-qualified; development paused |
| Authentication | Installed Steamworks helper and in-memory login demonstrated; reviewed bounded shutdown and separate cleanup errors | Expiry/renewal, Steam restart recovery and Arena-closed operation unqualified |
| Production storage | File-based managed v2; four original opening cache responses and linked map admitted for the latest match | Raw HTTP bodies are not accepted by current importers; limited manifest headroom, broader capacity unqualified; experimental SQLite/v3 is not qualified production storage |
| Analysis | Existing [deterministic analyzer](replay-analysis.md) verified latest-match player identity and state correspondence for runtime 2–100 / frames 1–99 | Later alignment, action-marker timing and runtime-emission completeness unverified; no tactical review or benefit claim |

Exact local evidence references (not portable repository assets):

- Retrieval: `/Users/zoltanka/.local/share/pain-and-gain-evidence/retrieval-worker-6aca5a1a-20261010-dupwsU/report.json`.
- Discovery: `/Users/zoltanka/.local/share/pain-and-gain-evidence/discovery-live-20261010-m2z4jp/report.json` and `verification.json`.
- Initial handoff implementation: `/Users/zoltanka/.local/share/pain-and-gain-evidence/intent-handoff-20261010-BSGuZZ/report.json`, `focused-tests-final.txt` and `verification.json`.
- Handoff correction: `/Users/zoltanka/.local/share/pain-and-gain-evidence/handoff-checkpoint-fix-20261010-nJbm3K/report.json`.
- Live handoff/resume: `/Users/zoltanka/.local/share/pain-and-gain-evidence/handoff-live-20261010-hVdim7/report.json`.
- Coordinator baseline correction, pending review: `/Users/zoltanka/.local/share/pain-and-gain-evidence/coordinator-baseline-fix-20261010-8lP9mm/report.json`.
- Latest collection: `/Users/zoltanka/.local/share/pain-and-gain-evidence/manual-match-collection-20261010-CMdcpK/report.json`.
- Targeted admission: `/Users/zoltanka/.local/share/pain-and-gain-evidence/manual-match-collection-20261010-CMdcpK/opening-cache-admission.json`.
- Opening verification: `/Users/zoltanka/.local/share/pain-and-gain-evidence/manual-match-collection-20261010-CMdcpK/opening-alignment-verified.json`.

The initial handoff implementation receipt confirms the then-existing 57 live
intents were left inactive and unchanged; subsequent selected jobs have separate receipts.
The historical discovery fixture still lacks positions 40–46; separate fresh
discovery responses cover those positions. Do not rewrite the historical sample.

### Latest demonstrated workflow and its limits

Match `6acaaa5e81bdde8aef6861ff`, created at 23:13:02 Budapest time on
2026-10-10, establishes the following scoped capabilities:

- **Collection:** all 42 planned metadata/log/frame responses retained and
  hash-verified; one resume reused them with zero additional evidence GETs.
  Observed runtime labels and diagnostic closures span 1–1927; frames span 0–1928.
  This is response-plan coverage, not proof of complete runtime emissions.
- **Admission:** only metadata, `/log/100`, `/replay/0`, `/replay/100` and the
  necessary linked map were admitted. Their original Chromium cache responses
  decoded to exactly the retained download bytes. Current managed-v2 importers
  reject downloaded raw HTTP bodies as input. This manually played/replayed match
  had matching resident cache entries; playback-free collection is demonstrated,
  but playback-free end-to-end admission is not. No fabricated cache wrappers or
  broader admission are implied.
- **Identity:** metadata account/code references, replay roster and runtime
  object/ownership correspondence establish bushdoctor2008 as player1, code
  `6aca5a1881bdde5eaa685fad` v24, and LeastCreative v3 as player2.
  The authoritative observed runtime build is
  `2482a48b279c6b43b7dab748a3ea6d2599fbfc54a6b91f46cdc481fa7e09f903`.
- **Opening state alignment:** whole-response selection covered runtime 1–100
  and frames 0–100. One supported offset gives `runtime tick = replay gameTime + 1`
  for 99 states, runtime 2–100 / frames 1–99: 9,835 shared-field comparisons,
  zero conflicts. Frame zero supports identity only. Runtime 1 and frame 100
  are not certified alignment endpoints. Later alignment and action-marker timing
  remain unverified; state correspondence alone does not establish engine effects.

The opening admission and alignment reviews remain active and examined under
`codex/opening-cache-6acaaa5e-20261010-01` and
`codex/opening-alignment-6acaaa5e-20261010-01`. Documentation closeout does not
mark either review done or release claims.

The final opening receipt records a 533,731,722-byte manifest (about 533.7 MB
decimal), with only about 3.14 million characters of headroom against the inspected
536,870,888-character Node string limit. This narrow successful admission does not
qualify broader admission capacity or a safe growth budget. No backup is assumed;
preserve existing logs rather than deleting historical evidence to make room.

## Completion is a set of independent claims

| Layer | Evidence required before claiming completion |
| --- | --- |
| Discovery | Explicit account/arena scope, enumerated history range, stable game IDs, overlap/conflict checks and stated retention boundary; unknown scope prevents a lossless claim |
| Planned-response retrieval | Verified metadata-derived request plan; every required response retained with request identity, UTC/status, exact decoded bytes, hash and validation; conflicts/unavailable requests explicit |
| Runtime emissions | Expected instrumented runtime-label range independently justified; original snapshots, build tags and diagnostic sequence/count closures validated; successful HTTP alone is insufficient |
| Managed admission | Authorized inputs admitted under the production contract with verified identities, fingerprints, map associations and preserved owners/reviews; raw spool storage alone is not admission |
| State alignment | Verified player/build/map linkage and window-local state correspondence; frames alone do not identify executed source; do not extrapolate beyond contributing states |
| Action interpretation | Separately established action-marker timing, original attempts and successor observations; state alignment alone does not establish timing or attributable engine effects |

For duration N, game ticks run **0 through N−1**. Runtime log labels and initial/
terminal replay-frame indices are separate domains. For the known match, retained
logs have labels 1–1278 and frames 0–1279 for duration 1279. Do not call runtime
label 1279 missing solely from that duration, or infer complete emissions from
the terminal frame. Establish initial/terminal semantics from client, metadata,
original records and corresponding states, per match/format.
For the latest match, duration 1928 denotes game ticks 0–1927; collected labels
1–1927 and frames 0–1928 do not justify demanding runtime label 1928.

Use explicit outcomes: retrieved-all-planned-responses, partial with named gaps,
unavailable with reason/time/request, and conflicting evidence. Distinguish
unfetched requests, server-unavailable data, unqualified boundaries and missing
runtime emissions. Preserve contradictory variants; never choose one silently.

## Prioritized milestones

### 1. Review the existing selected-intent candidate

**Completed for the demonstrated candidate.** Retain these review gates for future changes.

- **Scope/dependency:** review the current [handoff implementation](../../tools/retrieve-intent.js)
  against its receipt, not a new implementation. Depends on resident candidate identity.
- **Deliverable:** focused review of selected-key validation, immutable association,
  sticky blocks, lock order, interrupted publication, finite budgets and error composition.
- **Validation/gate:** reproduce any concrete concern offline; confirm latest finished/
  replay-available metadata and current eligibility are required before dispatch,
  and one stable job is reused. No unresolved blockers before milestone 2.
- **Uncertainty:** passing mocks do not qualify live handoff. Current whole-job discovery
  lock deliberately serializes processing; independent spools do not globally deduplicate.

### 2. Qualify one bounded live handoff, then verified resume

**Completed in the demonstrated setup.** The earlier selected match retained 28
responses; the latest explicit-match workflow retained 42. Both recorded zero-GET
resume. These qualifications do not activate recurring collection.

- **Scope/dependency:** after review and separate live authorization, explicitly select
  account `60ce13d2df54262f119a12d8` / match `6aca5a1a81bdde3573685fae`.
  No backlog, new match or playback.
- **Deliverable:** retained request/body/receipt inventory, stable association, worker
  ledger, coverage report and independent preservation/cleanup receipt.
- **Validation/gate:** fix limits before execution; current contract is 100 GETs,
  16 MB per response, 512 MB GET bodies, 15 seconds per HTTP request and ten minutes.
  Verify exact account/match/arena/code, bytes, plan boundaries and ticket cancellation/
  child exit. A separately authorized resume must verify bytes and the same job;
  reused responses are not fresh server validation.
- **Uncertainty:** unavailable chunks or budget limits yield partial results, not wider
  authorization. Live authentication recovery remains a separate milestone.

### 3. Add opt-in recurring processing and qualify recovery

**Deferred; implemented candidate and baseline correction await review.** The
correction durably commits intended baseline bytes/hash before publication and
rejects unverifiable recovery. Its receipt records 40 passing coordinator tests
(13 new regressions) and reuse, not rerun, of 133 unchanged tests. No review or live
qualification of that correction is claimed here.

- **Scope/dependency:** build on milestones 1–2 without introducing match-start APIs.
  Review the existing disabled bounded runner and correction before any further work;
  activate only after separate qualification and an operational decision.
- **Deliverable:** one canonical account/game job, bounded queue/backoff, stop control,
  disk-pressure handling, visible failed/blocked/unavailable states and operator alerts.
  Startup/downtime discovery begins at the history head; overlap by IDs, preserve equal
  timestamps, reconcile counts/anchors and checkpoint only after durable evidence/intents.
  Socket completion notifications may be hints, never the sole discovery source.
- **Validation/gate:** offline crash, duplicate, changed-page, exhausted-budget and
  concurrent-run cases; then separately bounded live checks of expiry, Steam restart,
  Arena-closed operation and interrupted jobs. Preserve operation and cleanup errors.
  No unlimited reauthentication, retry storm, silent dropped job or implicit review completion.
  Any future first live coordinator qualification must be initialization-only to
  guarantee no historical retrieval; dispatch qualification remains separate.
- **Uncertainty:** retention/all-mode/pagination guarantees are not established. Missing
  anchors, truncated/unavailable history and unknown boundaries remain discovery gaps,
  even when every currently visible job was retrieved. Define an accepted coverage
  boundary before advertising unattended completeness. The ID-based
  `exclude-first-observed-ids` policy does not make later-unseen IDs newly played
  matches; uncertainty acknowledgment and cycle limits do not guarantee novelty.

### 4. Qualify safe admission without coupling it to collection

**One narrow cache-based admission completed; integration/capacity work deferred.**
The latest four-source admission does not qualify direct raw-spool admission or
broader production capacity. This milestone is not being reopened.

- **Scope/dependency:** use retained raw jobs after retrieval qualification. Inspect
  importer side effects and resource behavior first; the large v2 manifest is a release
  gate, not permission to migrate. Leave collected jobs unadmitted if that gate fails.
- **Deliverable:** proposed targeted admission interface for exact request-qualified
  raw responses, logs/diagnostics, metadata, frames and maps, with deduplication and an
  auditable raw-job → managed-source mapping. Existing cache importers must not receive
  fabricated cache provenance; a raw-response interface needs its own approved contract.
- **Validation/gate:** isolated bounded fixtures, then an authorized frozen copy:
  duplicate and conflicting bodies, incomplete closures, interrupted publication,
  preserved unknown fields/owners/claims and explicit limits. Prove admission does not
  reconcile unrelated entries or invoke done/release/deletion.
- **Uncertainty:** production capacity and the new source interface are not qualified.
  If v2 cannot pass safely, require a separate storage proposal/qualification before
  production admission; collection into immutable raw spools continues independently.

### 5. Qualify storage efficiency and administrative lifecycle separately

- **Scope/dependency:** measure representative isolated copies after agreeing admission
  requirements. [ADR 0006](../decisions/0006-replay-storage-v3.md) is design context,
  not production approval or a reason to reopen paused M2h.
- **Deliverable:** immutable original responses/maps with request provenance; rebuildable,
  versioned derived indices and reports. Prefer selected-record reads, bounded pages and
  streaming over whole-manifest materialization. Evaluate metadata indexing, content
  deduplication and optional reversible compression only as separately approved proposals;
  retain request-qualified identities even when bodies share a hash.
- **Validation/gate:** exact-byte restore/hash equivalence, bounded memory/output,
  interruption/concurrency recovery, migrations preserving all claims and unknown fields,
  independent backup restore and rollback rehearsal. No cutover until all consumers and
  preservation gates pass under explicit production authorization.
- **Uncertainty:** no measured efficiency benefit or qualified replacement is assumed.
  Never put the existing monolith into one SQL BLOB or delete evidence to pass a size gate.

Keep three independent lifecycles: collection/job progress; reviewer ownership/
examined status; and authorized retention/retirement. Collection completion never
means review done or permission to delete. Existing v2 completion paths can delete
logs/records when reviewers finish (see the [lifecycle diagram](../diagrams/replay-review-cleanup.puml));
do not use them as collection checkpoints. Preserve active claims and originals.
Future archival/retention changes need explicit policy, protected holds, backup
verification and their own qualified administrative path.

### 6. Improve analysis readiness and derived SQL/WebStorm views

**Latest opening identity/state verification completed; improvements deferred.**
Readiness is limited to the contributing runtime 2–100 / frames 1–99 states above,
not the entire collected match or action interpretation.

- **Scope/dependency:** only verified, safely admitted selections; retain the
  [existing evidence boundaries](replay-evidence-contract.md) and
  [analysis flow](../diagrams/replay-analysis.puml).
- **Deliverable:** reproducible readiness report with source hashes, exact selection,
  parser/source revision, player/build/map identity, supported coverage, conflicts,
  alignment comparisons and unavailable dependencies. Add rebuildable query views
  only where they answer a concrete analysis question.
- **Validation/gate:** deterministic reports; independent rebuild equivalence; bounded
  selection; no read-time lifecycle changes. Require pre-action state, original
  decisions/attempts, functioning-part/target eligibility and a successor endpoint.
  Derive state alignment and action-marker timing separately for the selected window.
- **Uncertainty:** successful API scheduling is not an engine effect. Replay markers,
  net HP changes, healing/damage and simultaneous actions need separate interpretation.
  Do not infer causality, survival or outcome benefit from correlation.

A non-combat replay can validate collection, identity and exercised movement/objective
paths, but cannot validate combat/healing behavior that was never exercised. For a
bounded first-combat review, locate a living owned weapon-capable actor with a living
enemy within Chebyshev range five; distinguish engagement, attack eligibility and
attempts. Review at most ten consecutive intervals with an available endpoint, or
report the precise gap. Do not substitute another build or infer unobserved actions.

**Proposed analysis schema only — not current production SQLite:** a future derived
catalog could expose Match(account_id, game_id, arena_id), Source(source_id,
request_identity, body_sha256, raw_path), Coverage(source_id, domain, first_index,
last_index, status, reason), Alignment(game_id, window, evidence_refs, status), and
Finding(source_refs, analyzer_version, claim, uncertainty). Keep observations,
derived findings and operational/review state distinct; support multiple coverage
segments and conflicts rather than collapsing them to min/max.

**Illustrative future SQL only; not executed and not a current schema:**

    SELECT s.source_id, c.domain, c.status, c.reason
    FROM Source AS s JOIN Coverage AS c ON c.source_id = s.source_id
    WHERE c.status <> 'verified';

WebStorm could inspect a read-only disposable derived database/export after its
schema and rebuild process are qualified. Do not connect an IDE editor to an
authoritative live operational database or treat query results as original evidence.

### 7. Curate optional GitHub sharing

- **Scope/dependency:** after integrity/readiness gates and explicit publication approval.
- **Deliverable:** small representative, licensed/shareable fixtures, dataset manifest,
  checksums, provenance, coverage limits and reproducible queries. Keep bulk originals
  in protected storage; evaluate separate versioned dataset hosting or LFS only if needed.
- **Validation/gate:** size budget, exact provenance and restore checks, credential scan,
  privacy/rights review for account/opponent identifiers and logs. Publish redacted
  derivatives with a separate transformation record; never alter private originals.
- **Uncertainty:** repository history amplifies storage cost; LFS changes distribution,
  not privacy obligations. No upload, public dataset or repository-wide evidence dump
  is authorized by this roadmap.

### 8. Consider reinforcement learning only after evidence maturity

- **Scope/dependency:** optional research proposal after collection, storage and analysis
  gates; no immediate training or game-code changes.
- **Deliverable:** justified learning question, versioned observation/action/reward
  definitions, legal-action semantics, environment/replay compatibility assessment and
  evaluation protocol against fixed baselines.
- **Validation/gate:** sufficient diverse exercised trajectories, missingness/conflict
  controls, match-level train/evaluation separation, reproducibility and leakage checks.
  Offline traces alone do not reveal counterfactual transitions; any simulator or later
  user-played evaluation requires separate qualification and authorization.
- **Uncertainty:** sparse/biased data, reward attribution and distribution shift may
  make RL inappropriate. No general performance or winning-outcome claim follows.

## Preservation and pause

Immediate replay work is complete for the demonstrated workflow. **Replay development
is paused; no further infrastructure task is activated.** The coordinator baseline
correction awaits review, but that deferred gate is not authorization to resume.
Automatic collection remains inactive. This roadmap changes no code, live intent,
managed claim, runtime build or production storage. It makes no whole-match analysis
readiness, tactical benefit or unattended-completeness claim.

Preserve candidate/unrelated changes, prompt/analyze_logs.md deletion, frozen
expectations, original evidence/receipts, IDE changes and both trial worktrees.
Historical disclosures remain: Git diff hydrated
`.git/objects/82/33017b99ca850635f943d51cb8deec362431aa`; a later task observed
`pack-cf828b5a16e0174af147af2403981bc63a8bfd13.pack` becoming resident with cause
unestablished. Retain the earlier discovery setup-error artifact and synthetic
spools. Do not relabel historical tasks as fully no-hydration compliant.
