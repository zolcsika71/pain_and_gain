# Enemy tracking and threat matrices — test-only, 2026-10-27

Status: **generated-only prototype**, outside `src/`, with no runtime caller,
switch, activation, Arena search, movement command or match. Current movement, ownership,
support/retreat rules, escort and emitted build remain unchanged. This does not
revive the [rejected pre-contact kiting candidate](precontact-ranged-kiting-test-only-2026-10-17.md)
or establish the cause of a previous live support loss.

## Contract

[`enemy-threat-matrix-candidate.js`](../../tests/fixtures/enemy-threat-matrix-candidate.js)
separates observed enemy motion from navigation cost. `trackEnemies` consumes an
explicitly complete observation and a caller-owned prior snapshot. It retains
at most14 living enemies by ID, copying coordinates, functioning ATTACK,
RANGED_ATTACK and MOVE counts, fatigue and an optional observed delta. Inputs
must have known positions in the100×100 arena, unique bounded IDs, structured
bodies of1–50 known parts and valid health/fatigue fields. No live object references
or hidden global state are retained.

A delta is available only across consecutive ticks for the same ID and at most
one-cell displacement. A skipped tick, rewind, new/reappearing ID, discontinuous
position or malformed prior state gives unknown direction. Missing/dead enemies
are removed immediately. Equivalent duplicate facts are idempotent, preserving
the prior delta in a detached snapshot; conflicting duplicate facts or invalid/
incomplete current observations return no usable state. `relativeEnemyMotion`
labels closing, opening, lateral or stationary **relative to a fixed supplied
reference cell**. These labels do not infer enemy goals or future movement.

`buildThreatMatrix` requires a same-tick snapshot bound to the current living
enemy positions, weapon/MOVE counts and fatigue, plus complete supplied creep
occupancy (at most14 per side/28 total), a living owned actor, a requested role,
terrain callback and injected `CostMatrix` constructor. Role selection is explicit
prototype input, not an implemented production classifier. The generated
[`TestCostMatrix`](../../tests/fixtures/arena-cost-matrix.js) implements storage
only; it does not supply an Arena pathfinder or movement resolver.

Four part-count layers distinguish current melee reach1 and ranged reach3 from
**extra** possible reach rings2/4 for functioning-MOVE, zero-fatigue enemies.
Possible reach overapproximates one-cell movement followed by attack reach,
ignoring terrain/occupancy constraints; it is not a claim about action resolution
order or scheduled attacks. Observed direction never narrows this envelope, and
no directional extrapolation contributes a cost. Mixed weapons contribute to
both relevant layers; lost functioning parts remove their contribution.

Prototype penalty weights per functioning part are deliberately simple and
untuned. They are preferences, **not damage estimates**, and do not account for
flag modifiers, allocated healing, enemy intent or coordinated friendly actions.

| Requested role | Current melee | Current ranged | Extra possible melee | Extra possible ranged |
| --- | ---: | ---: | ---: | ---: |
| Scout |24 |12 |8 |4 |
| Healer |24 |10 |8 |4 |
| Ranged |16 |6 |6 |2 |
| Melee |2 |4 |1 |1 |

Fresh matrices preserve terrain walls and other living creeps as255. The actor's
own cell is not blocked by occupancy; dead/absent occupants do not block. With no
penalty,0 keeps default terrain cost. With a penalty, add plain2/swamp10 explicitly
because a nonzero matrix value replaces terrain cost; clamp to254. Danger alone
never becomes an impassable moat around a melee target. These terrain values and
semantics follow the local [Arena API](screeps-arena-api.md#costmatrix) and
[search options](screeps-arena-api.md#searchpathorigin-goal-opts). Each successful
construction is new: old occupied cells and danger trails cannot persist.
Unknown input/terrain or an injected matrix/terrain exception yields no usable
matrix or layers, never a partial safe result.

## Work bounds and validation

One tracker update reads at most14 observations/700 body parts. One matrix build
validates at most28 observations/1,400 parts, visits at most14×81 =1,134 enemy
cells, reads10,000 terrain cells, allocates one matrix and attempts10,000 writes.
Four count layers use80,000 typed-array bytes; the generated matrix adds10,000.
These buffer sizes exclude JS objects and do not measure native Arena allocation.
Four separately requested role matrices repeat the work:4,536 enemy-cell visits,
40,000 terrain reads and40,000 writes. No searches or engine commands occur.
No runtime cache, amortization or CPU claim is implied. A runtime proposal must
first justify these costs and preserve existing route/query/command limits.

After inspecting the three-source import closure (only Node test/assert imports),
run the explicit generated selection:

```sh
node --test tests/unit/enemy-threat-matrix.test.js
```

**23 checks pass** with Node24.19.0, including consecutive movement and reversals,
identity/reorder/reset/gap handling, duplicate conflicts, stale removal, an
independent full-grid layer oracle, fatigue/destroyed parts, role costs, adjacent
melee accessibility, overlapping threats and saturation, terrain/occupancy,
malformed and failed APIs, boundary clipping, immutable inputs and maximum work.
The first run passed21/22: its invalid-input table mistakenly included a complete
empty enemy list, which correctly clears tracks. That expectation was corrected,
with no prototype predicate change; history-independent reach and late terrain
failure controls were added. Failure and final logs remain retained.

Syntax, affected links, task whitespace and preservation checks accompany the
record. The earlier482 runtime checks are reused for unchanged runtime/callers;
no build regeneration, repeated runtime suite or `npm test` is required. Runtime
build remains `b50f605e008bef6e14b4f76238400f8ef904992d58f61d9c8260bf5d8ece409a`.
Task-only patch, exact versions, commands/results and bounded preservation:
`/Users/zoltanka/.local/share/pain-and-gain-evidence/enemy-threat-matrix-20261027-fz8v1hvs/record.json`.

That initial qualification establishes field construction and tracking on invented
observations only. It does not establish path choice, formation cohesion, support
retention, avoided damage, Arena CPU or gameplay benefit. A matrix does not replace explicit support,
ownership, arbitration or progress rules. No historical payload, previous trial
workspace, credential, candidate or Git state is changed or accessed for gameplay
analysis; prior trial budgets remain closed.


## Generated route evaluation — 2026-10-27

The next evaluation uses the **unchanged** tracker, matrices and untuned weights.
[`generated-route-oracle.js`](../../tests/fixtures/generated-route-oracle.js) is a
test-only exact shortest-cost oracle on declared eight-neighbour graphs of at most
20×20 cells. Diagonals require a free destination; no extra corner restriction is
modelled. Outside cells are excluded, and each scenario declares its terrain and
observed occupancy. This is not Arena's A*, a substitute runtime route provider,
an engine movement/collision resolver or an observation of `moveTo` behavior.

The control routes minimize terrain entry cost with the same current occupancy;
treatment routes minimize the prototype matrix cost. The control is **not** an
execution of the bot's current movement selector. Positive destination costs
permit forward/reverse Dijkstra and an acyclic optimum-route graph. The oracle
retains **all** equally cheapest first steps, with independent min/max route
metrics across all cheapest routes. No coordinate/ID tie winner is selected.
Different metric extrema need not occur on the same route. Without supplied
threat layers, exposure metrics are unknown (`null`), not synthetic zero.

The oracle is checked against an independent exhaustive simple-path enumerator
on96 small weighted/blocked/goal-range combinations, including unequal entry
costs that expose reversed-edge accounting errors. Separate cases cover ties,
already-arrived/blocked/unreachable/invalid inputs and the400-cell bound. It uses
at most two distance runs,800 settled nodes,320,000 minimum-selection scans,
6,400 distance-edge checks and3,200 optimum-metric edge checks per call. These
are **Node test-oracle operations**, not newly allowed Arena queries. Matrix
construction still has its separately measured full100×100 cost.

[`enemy-threat-routes.test.js`](../../tests/unit/enemy-threat-routes.test.js)
reports the following results on invented fixed-snapshot corridors:

| Case | Terrain/occupancy control | Threat-matrix route | Meaning |
| --- | --- | --- | --- |
| Scout alternative corridor |12 steps,7 cells in current weapon reach,2 extra possible-reach cells |22 steps,0/0 exposure cells | The matrix trades10 additional graph steps for avoiding the fixed threat field. |
| Forced exposed corridor |12 steps,7 current/2 possible exposure cells | Same12 steps and exposure | Finite danger costs preserve access; they cannot create a safe route. |
| Melee contact goal | Reach adjacent cell in8 steps | Same8 steps; occupied target stays blocked | Melee can enter contact rather than facing an impassable danger moat. |
| Ranged firing goal | Reach range3 in6 steps | Same6 steps | Supplied firing range remains accessible. |
| No threats, swamp shortcut | Four-step plain alternative costs8 | All four roles retain the same optimum | Matrix defaults retain terrain costs and occupancy. |

Exposure counts describe **route cells against the frozen observation**, not
elapsed ticks, damage, prevented attacks or future safety. The enemy may move;
fatigue, flag scoring/debuffs and strategic delay are not simulated. Scalar route
costs under different objectives are not direct benefit comparisons.

**Adverse support witness:** weapon(11,16), healer(11,19), ranged enemy(16,17).
Their supplied goals lie to the right, with separate upper/lower bypasses.
Control first steps are weapon(12,16), healer(12,19). The unchanged production
`secondaryStepSupport` proof accepts that pair across all independent move/stay
outcomes. Independent melee/healer threat matrices instead choose weapon(11,15)
and healer(11,20), each starting a22-step zero-static-exposure route. Distances
for neither / weapon only / healer only / both are **3 /4 /4 /5**. The same
production support proof rejects those candidate steps. These are admissible
neighbour cells in the generated graph, not scheduled or observed engine moves.
No support rule is weakened to admit them, and no new waiting controller is added.

A supplied enemy reversal sequence yields lower / tied / upper / tied / lower
optimum first-step sets. This shows responsive recomputation and retained ties;
it provides no anti-oscillation property or live movement claim. No role weight,
terrain or gate was adjusted to make the cases pass.

**Qualification:**11 new checks pass. The first10-check run passed; final review
added explicit unknown-exposure handling, metric-edge accounting, the four-outcome
support distances and a no-threat swamp control. The refined11-check suite passed.
The inspected import closure includes only generated fixtures, Node test/assert
and existing pure support helpers; no payload reader, Arena API or pathfinder is
loaded. Changed-file syntax, affected links, whitespace and preservation pass.
The unchanged23 construction checks and482 runtime checks are reused under their
retained bindings; no build regeneration, repeated full suite or `npm test` ran.
Record, commands, compact result diagnostics and task-only patch:
`/Users/zoltanka/.local/share/pain-and-gain-evidence/enemy-threat-route-evaluation-20261027-ufusf4t9/record.json`.

**Disposition:** withhold direct runtime integration of independent role routing.
Keep the useful threat preferences test-only. Any next candidate must preserve
shared weapon/healer support and constrain the detour/progress trade-off before
runtime admission, without adding indefinite waiting or weakening existing rules.
This task adds no runtime wiring, configuration, activation, match, publication,
historical payload access or follow-up trial authority. Runtime build and parked
work remain unchanged; prior trial budgets remain closed.
