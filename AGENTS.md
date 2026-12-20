# AGENTS.md

## Purpose

Help complete the requested development task with focused changes and evidence
that the result works. Scale planning and verification to the task's risk.
These guidelines are inspired by the Karpathy-inspired CLAUDE.md:
https://github.com/multica-ai/andrej-karpathy-skills

## 1. Understand before editing

- Inspect the relevant implementation, callers, and tests before changing behavior.
- Explain assumptions that materially affect the result.
- Resolve uncertainty from repository evidence when possible. Ask a focused
  question only when the missing answer blocks a correct or safe implementation.
- Choose routine, reversible implementation details independently.
- Point out a simpler approach or a conflict with existing requirements.

## 2. Keep the solution simple

- Implement the requested behavior with the smallest maintainable solution.
- Reuse existing project patterns and dependencies when suitable.
- Add abstractions, configuration, or dependencies only when the task justifies them.
- Handle realistic failure cases; avoid speculative infrastructure.
- Keep unrelated improvements outside the change.

## 3. Make focused changes

- Follow the conventions of the files being edited.
- Preserve unrelated working-tree changes and existing behavior outside the task.
- Remove unused code introduced by this change; report unrelated cleanup separately.
- Investigate the root cause instead of hiding symptoms or weakening checks.
- Review the final diff for accidental edits, generated files, and sensitive data.

## 4. Finish with evidence

- Translate the request into observable acceptance criteria.
- For substantial work, use a short plan with meaningful verification steps.
- For a bug fix, add a regression test when practical and demonstrate that it
  detects the original failure.
- Run the relevant checks using the project's documented environment and commands.
- Broaden testing when affected dependencies or remaining risks justify it.
- Continue through implementation and verification within the authorized scope.
- If blocked, explain the blocker and what is needed to proceed.
- Report what changed, what was actually verified, and any remaining limitations.
  Never describe an unrun check as passing.

## Project-specific context

Supplement these defaults with the repository's actual setup commands,
architecture boundaries, data invariants, and required validation gates.
Do not invent project facts or overwrite existing project instructions.

## Development pace — Pain and Gain basic

- Keep one strategic candidate in progress. Finish its discriminating evaluation
  or record a precise blocker before opening another strategy branch. The current
  candidate and next executable task live in `docs/project-status.md`.
- Use two independent review gates: the complete experiment/source/evaluator and
  selected checks before execution; actual results, integration and limitations
  before retention. Batch routine local checks within that reviewed scope; do not
  introduce a separate approval round for each command. Source/input/metric changes
  require reassessing the scope. Native authorization gates remain separate.
- Run the primary first. A failure stops that frozen candidate's qualification;
  a distinct hypothesis needs new evidence and its own scope. Reuse unchanged
  accepted coverage through exact bindings instead of rerunning broad suites.
- Delegate non-overlapping implementation, strategy/safety and evaluation work when
  useful and authorized. Keep integration and decisions with one coordinator;
  do not make every agent review every routine step.
- For the next five sessions, record observed time for investigation,
  implementation, validation, review, match preparation and documentation in the
  existing task packet. Mark unmeasured time as unknown. Track time from hypothesis
  selection to a competitive decision; local test duration alone is not that KPI.
- Keep status concise and put full receipts outside the repository. The
  [local cohort batch](README.md#development) records validation timing and a checkpoint; it grants
  no match, activation or competitive acceptance. Do not rebuild evaluation
  infrastructure without a reproduced blocker.

## Task-based reading

- For competitive milestone work, use the [competitive roadmap](docs/competitive-milestones.md)
  and the latest applicable trial-worktree closeout to choose the next open step.
  At handoff, record the result, evidence reference, and next decision in the roadmap.
- Before planning, read the task constraints, this file and the
  [architecture router entry and matching row](docs/architecture/README.md#task-router),
  not the whole index. Follow required reading and conditional dependencies,
  not routine scans of all documentation directories. Use the ADR/diagram
  indexes only when routed.
- Read relevant contract sections and their prerequisites; do not load entire
  histories or linked payloads just because they are indexed. If a route is
  incomplete, use a targeted source/index search and disclose the gap.
- For game-related changes, read `docs/pain_and_gain_rules.md`; consult relevant
  `docs/examples/` when developing game code. Rules override conflicting examples.
  For game API use, read the relevant `screeps-arena-api.md` sections; for squad
  or pairing planning/changes, read `screeps-squads-and-pairing.md` (both under
  `docs/architecture/`). Evidence access and validation follow the router's gates
  and the replay-review requirements below; an index link grants no read authority.
- Reuse already-read sections within this session only when content is unchanged
  (retained text/content hash or equivalent byte check, not mtime alone). Changed
  sources or task scope require reassessing the selection and dependent contracts.
  Do not assume cross-session knowledge; summaries/indexes are not authoritative
  replacements or evidence that an experiment is active.
- Keep affected docs consistent: architecture Markdown in `docs/architecture/`,
  ADR Markdown in `docs/decisions/`, PlantUML in `docs/diagrams/`. Update existing
  index links when needed, not a parallel catalogue.

## Source conventions

- Keep Arena runtime code under `src/`, with `src/main.mjs` exporting `loop()`.
  Use plain JavaScript ES modules and `.js` for implementation files.
- Import local runtime modules with relative paths that stay within `src/`.
  Keep Node.js tooling and test imports out of Arena runtime code.
- Add config, state, squad, tactical, and debug modules only when they have
  behavior to own. Update `README.md` and the affected architecture documents
  when the source layout or development commands change.

## Replay-log reviews

- Before examining a utility-managed capture in `replay_logs/`, follow the
  `README.md` replay importer commands and claim that replay/fingerprint with a
  task identifier unique to the reviewing Codex task.
- Record `examined` after reading the capture. Record `done` only after that
  task's analysis is explicitly finished; leave an ongoing task's claim active.
- Use the utility for cleanup. Completed managed log files and their manifest
  records are removed only after all reviewers finish; map files and registrations,
  replay associations, and retired fingerprints remain. Preserve unmanaged captures.
