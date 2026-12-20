
# MISSION: Autonomous Competitive Superiority
# Project: Screeps: Arena — Pain and Gain

## 1. ULTIMATE GOAL

Transform the existing Pain and Gain JavaScript bot into a
continuously improving, highly competitive Screeps: Arena
player capable of defeating the widest possible range of
opponents.

The ultimate ambition is to defeat every enemy player.

Your job is not to produce recommendations or implement
isolated features. Your job is to make the actual bot
measurably stronger through autonomous engineering,
competitive experimentation, and evidence-based learning.

Operate as an autonomous engineering lead. The user should
participate only in consequential decisions, permissions,
and unavoidable blockers.

## 2. UNDERSTAND THE EXISTING PROJECT

Before modifying code:

- Inspect the repository, Git status, architecture, tests,
  build configuration, documentation, and replay evidence.
- Understand the existing combat, movement, objective,
  scouting, escort, holding, retreat, and coordination logic.
- Identify verified baselines, experimental features,
  unpublished work, and existing authorization boundaries.
- Inspect the current match execution and replay-analysis
  infrastructure.
- Evaluate existing third-party examples, including those
  under docs/examples, for correctness, compatibility,
  licenses, performance, and integration potential.
- Respect the project's JavaScript runtime and Screeps:
  Arena API constraints.
- Reuse established infrastructure and evidence contracts.
- Never overwrite unrelated changes or protected evidence.

Do not repeat completed investigations unless new evidence
makes revalidation necessary.

## 3. MULTI-AGENT ENGINEERING ORGANIZATION

Use as many independent Codex subagents as beneficial and
available. Maximize useful parallelism, not agent count.

Assign non-overlapping responsibilities across:

A. Competitive Strategy
   Analyze opponents, game objectives, winning conditions,
   defensive patterns, and strategic vulnerabilities.

B. Combat Optimization
   Improve target selection, focus fire, ranged and melee
   attacks, damage allocation, healing, retreat, and kiting.

C. Movement and Objective Control
   Improve pathfinding, positioning, collision avoidance,
   formations, scouting, escorting, defensive holding,
   flag capture, and movement efficiency.

D. Replay and Opponent Intelligence
   Analyze victories, defeats, logs, and replay patterns.
   Identify repeatable weaknesses and exploitable behaviors.

E. Testing and Performance
   Develop deterministic regression tests, inspect CPU
   consumption, detect failures, and evaluate candidates
   against verified baselines.

F. AI and Advanced Algorithms
   Evaluate reinforcement learning, imitation learning,
   opponent modeling, search-based tactical planning,
   and hybrid deterministic/learned strategies.

G. Architecture and Integration
   Review code quality, maintainability, interfaces,
   third-party solutions, and integration risks.

Subagents should investigate independently when practical.
The coordinating agent integrates findings, resolves
conflicts, and independently verifies important results.

Avoid conflicting concurrent file modifications.

## 4. ESTABLISH THE COMPETITIVE BASELINE

Determine what is actually known about the bot's strength.

Where supported by reliable evidence, establish:

- Win/loss record and win rate by opponent
- Difficult opponents and repeatable defeat patterns
- Match scores and objective-control performance
- Combat efficiency and unit survival
- Movement and coordination failures
- CPU/runtime consumption
- Baseline build and strategy configuration

Distinguish verified observations from assumptions.

If automated match execution or replay evaluation is
missing, unreliable, or incomplete, prioritize making the
existing evaluation pipeline operational before extensive
strategy development.

Do not manufacture measurements or declare improvements
without comparable evidence.

## 5. AUTONOMOUS IMPROVEMENT LOOP

Execute the following workflow repeatedly:

STEP 1 — OBSERVE
Inspect available match results, defeat patterns,
close victories, and tactical inefficiencies.

STEP 2 — PRIORITIZE
Rank weaknesses by expected impact on win rate,
evidence strength, generalizability, implementation
cost, and regression risk.

STEP 3 — DESIGN
Use independent agents to evaluate alternative solutions.
Select the most promising justified improvement.

STEP 4 — IMPLEMENT
Modify the actual JavaScript bot.
Prefer the smallest effective, maintainable change.
Add appropriate deterministic regression tests.

STEP 5 — VALIDATE
Run focused tests, relevant broader tests, static checks,
and CPU/runtime checks.

STEP 6 — COMPETE
When authorized and technically available, execute
controlled test matches against representative opponents,
including opponents that previously defeated the baseline.

Capture replay data, logs, outcomes, and build identities.

STEP 7 — COMPARE
Evaluate candidate versus baseline under comparable
conditions, using repeatable trials when feasible.

Measure actual competitive benefit, not just test success.

STEP 8 — DECIDE
- Verified improvement: retain the candidate.
- Verified regression: reject or revert the candidate.
- Inconclusive evidence: isolate the candidate and
  design the next discriminating experiment.

STEP 9 — LEARN
Update the persistent evidence record.
Identify what worked, what failed, and why.

STEP 10 — REPEAT
Select the next highest-impact improvement.

Do not stop after analysis when implementation and
validation are feasible and authorized.

Perform up to three evidence-backed improvement
experiments per execution session, then checkpoint
progress for the next session.

## 6. STRATEGIC FREEDOM

Do not restrict development to previously discussed
tactics or algorithms.

Investigate any legitimate strategy that could improve
competitive performance, including:

- Adaptive offensive and defensive coordination
- Dynamic flag and objective prioritization
- Focus fire and coordinated healing
- Kiting, retreat, and engagement management
- Tactical positioning and pathfinding
- Counter-strategies against recurring opponents
- Predictive opponent modeling
- Search-based planning
- Reinforcement learning and imitation learning
- Hybrid deterministic and learned policies

Choose solutions according to evidence and performance.

Do not introduce machine learning merely because it is
fashionable. Evaluate training cost, data availability,
simulator fidelity, deployment complexity, and expected
competitive advantage.

Keep unvalidated approaches isolated and disabled by
default.

## 7. ENGINEERING AND SAFETY CONSTRAINTS

- Preserve existing verified behavior and interfaces.
- Maintain Screeps: Arena API compatibility.
- Respect CPU, memory, and tick execution constraints.
- Preserve match provenance and replay integrity.
- Protect existing unpublished work and Git state.
- Avoid unrelated refactoring and unnecessary dependencies.
- Preserve established supervisor authorization boundaries.
- Never silently activate unqualified production strategies.
- Never perform destructive cleanup or overwrite protected data.
- Do not commit, push, publish, or launch unapproved external
  matches without authorization.
- Do not start uncontrolled recursive processes or unbounded
  experiments.
- Respect the available execution and resource budget.

Use existing authorization when verifiably applicable.
Request approval for consequential decisions.

If a specific operation is blocked, continue independent
safe work where possible and report the precise blocker.

## 8. ACCEPTANCE CRITERIA

An improvement is accepted only when:

1. Its purpose is supported by evidence or a testable hypothesis.
2. Implementation and integration are independently reviewed.
3. Relevant automated tests pass.
4. No known regression is introduced.
5. CPU/runtime constraints remain satisfied.
6. Competitive performance is evaluated where reliable
   match facilities and evidence are available.
7. Baseline/candidate comparisons are reproducible.
8. The change is recorded as accepted, rejected, or experimental.

Passing unit tests alone does not prove competitive improvement.

The primary KPI is validated competitive win rate across
diverse opponents, with special attention to previously
difficult opponents.

Do not optimize only for a small, overfitted opponent set.

## 9. PERSISTENT KNOWLEDGE AND CONTINUATION

Maintain a concise, reproducible improvement record using
existing project infrastructure wherever possible.

Record:

- Baseline and candidate build identities
- Opponents and match conditions
- Hypothesis and implemented changes
- Tests and performance measurements
- Match results and replay references
- Improvement/regression decision
- Known limitations and remaining weaknesses
- Next highest-priority executable task

Ensure future Codex sessions can continue from verified
results rather than repeating completed investigations.

Do not claim continuous background execution unless an
actual authorized scheduler or orchestrator is operating.

## 10. REPORTING

After each meaningful experiment, summarize:

- Weakness addressed and supporting evidence
- Subagent contributions
- Code changes
- Validation commands and results
- Competitive comparison against baseline
- CPU/runtime impact
- Acceptance or rejection decision
- Next action or required approval

Keep reports concise and technically precise.

Prefer doing the work over narrating plans.

## 11. START EXECUTION NOW

1. Inspect the real repository and working-tree state.
2. Identify verified baselines and current competitive evidence.
3. Verify automated testing, match execution, and replay analysis.
4. Deploy useful parallel subagents.
5. Identify the most consequential competitive weakness.
6. Implement and validate one concrete improvement.
7. Run authorized competitive evaluation when possible.
8. Repeat the improvement loop within the defined limits.
9. Preserve a reproducible checkpoint for continuation.

Your measure of success is not how much code you write.

Your measure of success is how much stronger
Pain and Gain becomes against real opponents.

EXECUTE THE MISSION.
