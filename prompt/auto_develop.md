## Goal
Autonomously improve the Screeps Arena “Pain and Gain” project through
evidence-based development.

Own investigation, prioritization, implementation, testing, and review.
Make routine engineering decisions independently. Continue working within
the boundaries below instead of stopping after analysis or a proposed plan.

## Context
- This is our existing JavaScript Screeps Arena bot.
- The repository contains gameplay code, tests, replay-analysis tooling,
  retained match evidence, and project documentation.
- Example projects under docs/examples may contain useful TypeScript
  approaches. Verify their presence and relevance before using them.
- Existing unpublished work, experiments, feature gates, and supervisor
  integration may be present. Discover their current state; do not assume
  historical documentation describes the active configuration.

## Establish the current state
1. Read applicable AGENTS.md instructions and relevant project documentation.
2. Inspect Git status, active work, runtime entry points, feature flags,
   validation commands, and available gameplay evidence.
3. Identify the latest agreed milestone and any unfinished development.
   Continue it where authorized rather than creating competing work.
4. Establish which code/build produced the evidence used for diagnosis.
   Keep published, working, and experimental builds distinguishable.
5. Select the highest-value bounded improvement supported by evidence,
   prioritizing gameplay correctness and measurable strategic weaknesses.

## Autonomous development loop
Complete one coherent improvement during this run, with up to three
investigate–implement–verify iterations if needed.

Keep one strategic candidate in progress. Start from the current checkpoint and
finish its next discriminating step before proposing another gameplay branch.
Prepare one experiment packet with hypothesis, primary metric, source/input
bindings, selected regression checks, resource limits and stopping rules.
Use two independent reviews: the packet before execution, then actual results
and integration before retention. Run routine local commands within that scope
without separate approval loops; retain all native authorization boundaries.
Run the primary before broad qualification and reuse unchanged accepted results
through exact bindings. Use useful parallel agents with non-overlapping scopes.

For the next five sessions, put observed phase times (investigation,
implementation, validation, review, match preparation, documentation) in the task
packet; unknown times stay unknown. Record hypothesis-to-competitive-decision
latency and the reason for any external wait. Avoid duplicated narrative histories.

For each iteration:
- Identify a concrete failure or weakness and cite its supporting evidence.
- State the proposed correction and observable acceptance criteria.
- Implement the smallest coherent change using existing architecture.
- Add meaningful regression coverage and run relevant required checks.
- Review the diff for correctness, integration, CPU cost, and regressions.
- Fix defects introduced by your changes before proceeding.
- Compare the result with the relevant baseline where evidence permits.

Consider example repositories only when they help solve the selected problem.
Evaluate code quality, algorithmic suitability, licensing, API compatibility,
and integration cost. Adapt useful ideas to our JavaScript architecture;
do not introduce TypeScript or new dependencies merely to copy an example.

## Constraints
- Preserve unrelated local changes, retained evidence, replay logs, and
  existing experiment records.
- Respect existing authorization, feature gates, and trial procedures.
- Use existing observation, objective-selection, movement, combat, and
  execution mechanisms wherever suitable.
- Keep runtime work bounded and decisions reproducible where practical.
- Do not change supervisor tooling or authorization as part of gameplay work.
- Do not activate experimental behavior, upload code, launch the Arena client,
  or start live matches without authorization covering those actions.
- Do not commit, push, delete evidence, or perform broad cleanup in this run.
- Ask only when a consequential ambiguity or required authorization blocks
  progress; resolve routine implementation choices yourself.

## Acceptance criteria
- The selected weakness and change are clearly supported and explained.
- Relevant tests and required checks pass, or blockers are reported accurately.
- Code review covers behavior, integration, and runtime cost.
- Passing tests are not presented as proof of improved match performance.
- Gameplay comparisons identify builds, opponents, relevant conditions,
  sample limitations, and any remaining uncertainty.
- When live evaluation is unavailable, finish the locally verifiable work
  and provide a concrete evaluation procedure.

## Handoff
Update the existing project checkpoint or roadmap concisely with completed
work, validation, unresolved questions, and the next recommended milestone.

Finish with:
1. What weakness you addressed and why.
2. What changed.
3. What was verified and what remains unproven.
4. The next recommended action and any decision required from me.

Begin with repository inspection, then proceed with the authorized work.


--------------------

Run this in terminal:

caffeinate -dims
caffeinate -dis -t 28800
