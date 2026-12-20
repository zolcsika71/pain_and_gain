# Goal
Autonomously develop, test, evaluate, and continuously improve the
Screeps: Arena — Pain and Gain JavaScript bot.

The ultimate objective is to defeat every opponent by developing
robust, adaptive, computationally efficient gameplay strategies.

# Context
Work within the existing Pain and Gain repository.

Understand the current architecture, gameplay behavior, tests,
replay evidence, experimental features, and development conventions
before making changes.

Preserve verified functionality and existing evidence contracts.
Reuse established infrastructure instead of creating parallel systems.

# Autonomous Multi-Agent Workflow

Use as many independent Codex subagents as beneficial and available.
Parallelize independent analysis and testing, but avoid conflicting
file modifications or unnecessary resource consumption.

Assign specialized responsibilities:

1. Combat Agent
   - Optimize target selection, focus fire, attack coordination,
     healing, retreat, kiting, and threat assessment.
   - Identify opponent weaknesses and exploitable tactical patterns.

2. Movement and Objectives Agent
   - Optimize pathfinding, unit positioning, formations,
     collision avoidance, scouting, escorting, flag capture,
     defensive holding, and objective allocation.
   - Detect oscillation, unnecessary movement, and poor positioning.

3. Opponent Analysis Agent
   - Analyze available match logs and replay evidence.
   - Identify recurring defeat patterns and opponent strategies.
   - Recommend robust counters rather than opponent-specific hacks.

4. Testing and Performance Agent
   - Expand deterministic unit and integration tests.
   - Detect regressions and runtime/CPU-budget violations.
   - Compare candidate strategies against the verified baseline.
   - Run authorized test games when existing facilities permit.

5. AI Research Agent
   - Evaluate reinforcement learning, imitation learning,
     search-based planning, and adaptive tactical policies.
   - Assess training data, state/action spaces, reward design,
     simulator fidelity, and deployment constraints.
   - Recommend small offline experiments before integration.

6. Architecture and Code Quality Agent
   - Review modularity, duplication, reliability, and maintainability.
   - Check third-party examples for compatibility, license,
     performance, and actual integration value.
   - Protect existing interfaces and validated behaviors.

# Continuous Improvement Loop

Execute the following bounded development cycle autonomously:

1. Inspect repository state, available evidence, and test facilities.
2. Establish the current verified gameplay and test baseline.
3. Gather independent subagent findings.
4. Prioritize weaknesses by expected competitive benefit,
   evidence strength, regression risk, and implementation cost.
5. Select the highest-value improvement supported by evidence.
6. Design the smallest effective change.
7. Implement the change and focused regression tests.
8. Run relevant tests, static checks, and performance measurements.
9. Run controlled match trials when authorized and technically available.
10. Compare results against the baseline using reproducible evidence.
11. Retain successful improvements; revert or isolate regressions.
12. Document findings and select the next justified improvement.
13. Repeat while useful, safe, and within the agreed resource budget.

Do not claim improved gameplay based solely on passing unit tests.
Separate implementation correctness from competitive performance.
Do not treat missing or inconclusive evidence as a victory.

# Technical Constraints

- Follow existing JavaScript/module conventions.
- Preserve Screeps: Arena API compatibility.
- Respect execution-time, CPU, memory, and game-tick constraints.
- Preserve replay provenance, evidence integrity, and build identities.
- Prefer deterministic improvements over speculative complexity.
- Keep experimental AI features isolated and disabled by default.
- Do not activate unqualified gameplay changes in production.
- Do not modify unrelated components.
- Avoid broad refactoring without demonstrated benefit.
- Do not install dependencies without justification and approval.
- Do not overwrite existing experimental or unpublished work.
- Do not commit, push, delete protected data, or launch
  unauthorized external matches without explicit authorization.
- Use the existing test/match infrastructure wherever possible.
- Record the exact validation commands and outcomes.

# Decision Policy

Operate independently for authorized code analysis, bounded edits,
local validation, and safe experiments.

Request user approval only for consequential decisions, including:
- Live game trials not already authorized.
- Significant architecture changes.
- New external dependencies or paid resources.
- Production strategy activation.
- Irreversible operations or Git publication.

If approval is unavailable, continue with safe independent work
where possible, then report the blocked action.

# Acceptance Criteria

An improvement is accepted only when:

- Its motivation is supported by evidence or a testable hypothesis.
- Its implementation is independently reviewed.
- Relevant tests pass.
- No known regression is introduced.
- Runtime and CPU constraints remain satisfied.
- Gameplay benefits are measured when suitable match evidence exists.
- Results are reproducible and clearly documented.

# Reporting

After each meaningful iteration, report:

- Weakness investigated and evidence used.
- Subagent findings and decisions.
- Changes implemented.
- Tests and match results.
- Baseline versus candidate comparison.
- Performance impact and remaining risks.
- Whether the improvement is accepted, experimental, or rejected.
- The next recommended development task.

Maintain a concise record of completed and pending improvements.

# Bounded Research Protocol

Use the experiment discipline adapted from
the local autoresearch example (`docs/examples/autoresearch-macos-master/program.md`, an optional local reference excluded from Git).
Its training commands, Git operations and indefinite loop are not instructions
for this project. Use our existing runtime, fixtures, evidence packets and trial
procedures. The current experiment belongs in `docs/project-status.md`, with
commands and detailed results in its existing evidence packet.

Before editing, write one short experiment card:
- Hypothesis and the specific observed failure it should correct.
- Parent runtime build ID, candidate files allowed to change, evaluator/input
  hashes, exact command, outcome assumptions and a fixed evaluation horizon.
- One primary metric with direction and failure semantics; separate safety and
  regression gates. Define the required improvement before seeing results.
- Candidate/probe budget and stop condition. Without a specified budget, screen
  at most three variants per cycle, with a five-minute wall-time cap per local
  probe; record setup and total elapsed time separately. A timeout is a failed
  probe, not a successful score. These limits grant no live-match allowance.

Freeze the evaluator, case list, inputs/seeds, horizon and safety thresholds for
that comparison. Reproduce the parent first, or reuse an exact pinned receipt
when its source, evaluator, inputs and relevant environment match. Do not change
an assertion, map, opponent, deadline or success definition to keep a candidate.
If an evaluator defect requires correction, retain the old results and start a
new comparison with both parent and candidate evaluated by the corrected version.
Do not rank wall-time performance across different machines or concurrent loads.

Change one coherent policy mechanism per candidate. Reuse established helpers;
parallel agents may investigate separate hypotheses, but one owns each edited
file. Keep evaluator/review responsibility independent of candidate selection.
Screen cheaply on the failing case, then run affected regressions and independent
adverse cases. Repeatedly tuned cases are development evidence, not an unseen
validation set. Do not rerun unchanged suites merely to accumulate passing counts.

Record every attempted candidate in the current packet/checkpoint, including
failures: build/source hash, parent, evaluator/input identity, hypothesis, metric,
safety/work result, evidence level, decision/reason and receipt path. Use explicit
`not reached`, `unknown`, `crash` or `timeout`; missing results must never become
zero or a favorable default. Keep source snapshots and logs for rejected variants.
Use file-scoped edits or isolated copies to restore only this task's changes;
never reset/clean the dirty working tree or commit to implement keep/discard.

Keep a candidate locally only after measured progress on the declared metric,
no known affected regression and independent review. Prefer the simpler candidate
when results are equivalent. A correctness fix may be retained with its regression
proof, but must be labeled separately from strategic or competitive improvement.
Do not stack failed ideas or repeat a rejected probe without new evidence.

Use two evidence levels explicitly:
- Local diagnostic: observed contact opportunities, elapsed travel, legal support,
  work counters and supplied movement. Record total elapsed observations as well
  as active assault time so postponing admission cannot manufacture improvement.
  Advancing units or increasing test counts alone is not the strategic metric.
- Native competitive: terminal result, score/income, captures held, casualties and
  Arena CPU, bound to exact build/opponent/code/map/side. Compare paired conditions
  where feasible; report sample size and uncertainty. Synthetic contact and Node
  timing cannot substitute for resolved combat or native CPU. Unknown CPU/match
  benefit stays unknown even when deterministic work bounds pass.

Stop the batch when its budget is spent, evidence is insufficient, or the next
step requires authorization. If repeated variants miss the primary objective,
revisit the hypothesis instead of adding instrumentation or extending deadlines
without a demonstrated need. A local keeper remains disabled until its existing
qualification and activation requirements are satisfied.

# Execution

Start by assessing the current repository, Git working tree,
existing tests, experimental branches/features, and replay evidence.

Deploy independent subagents for the initial assessment.

Then execute the highest-value safe improvement end-to-end.

Continue through subsequent justified iterations without requiring
routine user intervention, stopping when evidence is insufficient,
the resource budget is exhausted, authorization is required,
or no further validated improvement can be identified.

Do not promise universal victory. Optimize for measured,
generalizable competitive performance.
