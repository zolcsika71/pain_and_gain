# Pure-healer pressure retreat — 2026-10-16

Status: local general correction, no match or activation. Deployment switches
are unchanged: escort on, secondary objective/scout/holding/pairing off.
Current source build:
`d1e95a106a708f10826cf472be65e143bab86f44ef84f5d537bb3c07f6639e0f`.

## Demonstrated positioning defect

Replay `replay-ref-099`, zGeneral v20, emitted historical build
`c52a37aa77c428fb8975c23643f86c99fa174c2324eef52578ee877a82e9bb30`.
The earlier trial established no secondary assignment. This correction is about
ordinary pure-healer movement, not rejected secondary travel or the opponent.

The exact resident `/log/90` response was reused, with unchanged SHA-256
`7b2fdfa27276103bcf841f8f64e18a799ec3acd14b774da68d53202802ef7a5e`.
Map schema was checked; the computed checksum is
`2d0c24396e9b62c828d45c231e4480b53501a9091095905587995503472bbc1b`.
The bounded trace covers38–68, starting one observation before first potential
weapon contact39 and ending one after first healer loss67. No other cache key,
frame, profile, managed manifest or network match response was read.

| Tick | Healer_1 observed state | Issued movement/healing; potential exposure |
| --- | --- | --- |
| 39 | (46,46),1200 HP,6 HEAL | Centre `moveTo` returned0; no enemy weapon in reach of this healer. Escort belongs to healer_3, then releases40 for injury. |
| 40–59 | Follows injured allies;1200 HP | Accepted approach calls sometimes have no next displacement; ranged/direct healing is recorded separately. |
| 60 | (60,61),1200 HP,6 HEAL | Approach returned0; `heal(melee_4)` returned0; one functioning ranged enemy at range3. |
| 61–62 | Same cell,1193→1160 HP | Two ranged enemies have reach; approach61 then injured-ally hold62. |
| 63 | Same cell,1131 HP,6 HEAL | Holds; `heal(melee_4)` returned0. Three ranged enemies have reach. |
| 64–65 | Same cell,1100→731 HP,5→2 HEAL | Holds, accepted self-heals; enemy melee with8 ATTACK is adjacent and four ranged enemies have reach. |
| 66 | Same cell,300 HP,0 HEAL/3 MOVE | Centre fallback returned0, no functioning healing. |
| 67 | Healer_1 absent | First initially identified healer no longer present; other two remain. |

At63, the plain unoccupied cell(60,60) is adjacent and was not reserved by an
earlier ranged retreat. Moving there drops ranged_3 at(63,64) from range3 to4;
remaining ranged_4(63,62) and ranged_5(62,62) still have reach. No new ranged
source or melee reach is entered. Their functioning ranged counts are6/4/6;
these establish potential access, not enemy attack selections or resolved damage.

The selected injured melee_4 remains adjacent at(59,61); the other reachable
injured ranged allies retain their range bands. Thus this step need not sacrifice
an available adjacent heal to improve the healer's position. Other healers are
12 and8 cells away at63, so cannot provide same-snapshot ranged healing to it.
The healer's actual HP loss63→64 is31; later losses are369 and431. These are net
observed deltas, not individual damage amounts or proof of which enemy attacked.
No counterfactual HP, prevented casualty or survival outcome is simulated.

## Narrow general rule

`movement.js` reuses the ranged-retreat eight-neighbour facility instead of
adding a formation, path search, threat map, timer or controller. Pure owned
living healers need functioning HEAL/MOVE, zero fatigue and no nominal ATTACK
or RANGED_ATTACK parts, even destroyed ones. Hybrids keep their prior movement.

Only current enemy weapon reach triggers this rule. Candidate cells must be
in bounds, known plain terrain, currently unoccupied and not already reserved.
They remove **all** current melee reach, enter **no new** functioning ranged
enemy envelope, and strictly improve exposure: remove melee access or drop at
least one current ranged source. No summed nominal damage or predicted enemy
orders are used. Stable y/x ordering is the existing bounded tie-break.

Every other currently reachable injured ally must remain within its current
healing band: adjacent stays<=1, ranged stays<=3. At least one living injured
or functioning armed ally must remain within3; every currently supported
functioning armed ally must also stay within3, even when healthy. Self-healing follows the healer
and is not retargeted. This deliberately refuses an escape that downgrades a
current healing opportunity or abandons all useful support; residual exposure
can remain. Approach to a distant injured ally can be deferred while escaping
current pressure, but useful local access is retained. No other healing ranking,
nominal capacity, method compatibility or scheduling order changes.

The executor uses the existing single adjacent-goal `moveTo` and shared retreat
reservation, including on rejected/unknown returns. It reserves no ordinary
movement and performs no extra explicit path search. Max8 neighbours,28 occupied
objects,14 enemies/14 friends,50 parts per inspected actor; this is a work bound,
not measured Arena CPU or a guaranteed engine step. Escort and paired movement
still execute first. Active capture/contest preflight already treats this new
emergency reason as incompatible, cancelling group ownership before execution;
none of its admission, support, query, stall or deadline gates is relaxed.

When a nearby injured ranged ally has a selected melee escape, the executor
keeps that escape and checks whether the ordinary healer's move would lose
contact. The healer can hold or use a direct adjacent step that keeps the ally
within range three at its current and selected positions. Pressure-retreat
alternatives still satisfy the existing retreat rules and cannot restore
weapon exposure avoided by the original step. For an opaque `moveTo` first
step, a replacement must be threat-free. If no qualifying option exists, the
original healer command stands. Healing actions still use observed positions.
When multiple ordinary healers can use the same recovery square, the planner
checks each healer's safe options before reserving cells. A healer with one
qualifying step reserves first. Other healers take their first unreserved
qualifying step, with roster order breaking ties in priority.
On a later observation, when both healers still need to close a four-tile
gap to injured ranged allies, an ordinary pressure retreat can also yield
its reserved square to a healer with no other safe recovery step. The
original holder must have a safe alternative, and issued ranged retreats
retain their reservations.

### Ordinary recovery with three or more healers

A roster containing at least three living pure healers also prepares ordinary
recovery from the current observation. The roster check counts nominal healer
bodies so temporary fatigue or lost parts do not disable coordination for the
remaining mobile healers. Only healers with functioning HEAL/MOVE, zero fatigue,
and an ordinary movement owner can receive a new step. Priority travel to an
injured non-ranged actor retains its existing command. Escort, pair and fixed
objective destinations retain ownership and reservations. The existing one-
and two-healer path remains unchanged.

Each participant contributes at most eight known-plain, unoccupied adjacent
steps through the existing neighbour evaluator, plus a permitted hold and its
original command. Alternatives preserve every currently available injured
ally's healing band and supported armed allies' range-three contact. A selected
ranged retreat must remain within healing range at both observed and selected
positions. Pressure alternatives still require the existing strict exposure
improvement. Replacements for an opaque moveTo must be free of current weapon
exposure. An original command remains the fallback when no recovery is possible.

A unit-capacity residual network matches healer, destination and injured-ally
contact. Support credit follows the existing projected healing selector. A
shared cell receives credit only when its eligible healers agree on that target.
Different functioning capacities or self-healing priorities can leave ambiguous
cells uncredited; the solver then retains conservative original commands or
unambiguous alternatives. Stationary, functioning healers already selecting a
target contribute fixed coverage before mobile assignments. Within these
admitted choices, the network maximizes distinct support contacts, then favors contact
with allies absent from the current healing selections, then minimizes command
changes. Each destination and each credited injury has capacity one. Reverse
edges allow a chain of earlier assignments to change without enumerating
roster permutations. Fixed destinations remain unavailable. A known original
step keeps destination capacity even when it provides no recovery, so another
healer cannot take its fallback. An opaque original moveTo receives no assumed
first-step or support credit. Healing target selection and compatible tactical
actions still use the observed positions and existing priorities.

An ordinary healer already holding in range keeps its existing support if a
recovery step would redirect its healing to an ally with a higher remaining
health fraction. The step can still go ahead when other planned holds or
immobile healers already select the original ally from their observed positions
and supply at least the same nominal healing, capped by the injury. Projected
incoming movers do not count as backup. The coordinator can solve once more
with the uncovered diversions removed, using the same safe cells and
reservations. If that still leaves a gap, it retains the original commands.
The rule does not change healing action selection or override an original
pressure retreat, emergency escape, or higher-priority movement owner.

The secondary preference for newly available contacts permits staged recovery
through a vacancy observed on a later tick. Current occupancy is never treated
as a promised departure. Every tick starts a fresh network and uses the latest
fatigue, body parts, terrain, positions and reservations. For an ordinary
direct step to regain contact with an injured ally, an accepted command
records the origin and recovery objective. Two consecutive accepted commands
to the same cell followed by unchanged, mobile observations make that cell
less preferable when another safe step can support the same ally. Both
support coverage priorities and the existing healing guard still apply.
While the healer stays at the same origin with the same objective, the
planner remembers attempted cells that met this condition. If all useful
steps have stalled, it keeps the ordinary choice. Observed displacement,
an observation gap, fatigue, a changed objective or loss of the ordinary
movement owner clears the corresponding sequence. With stable fully
supported observations, existing holds avoid unnecessary relocation.

For H participating healers, C candidate cells and I injuries, the solver uses
O(H * V * E) work and O(V + E) temporary storage, with V = H + 2C + I + 2.
The existing roster bounds give H <= 14, I <= 14, C <= 9H, V <= 282,
at most 14 unit augmentations per solve and 112 neighbour probes per tick.
The healing-preservation replan permits at most 28 augmentations total and
adds no neighbour probes. Stall handling uses at most eight remembered cells
per eligible healer and the same solver and neighbour scan. There are no
additional native path searches. This is a work bound. Node test
elapsed time does not establish Arena CPU consumption.

### Stationary neutral-flag fallback

A healthy, mobile pure healer retains the ordinary flag command for the
first three accepted `moveTo` calls followed by consecutive stationary
observations at the same origin and toward the same neutral flag. After
that sequence, a healer can try one adjacent plain cell that closes
Chebyshev distance, stays outside enemy weapon reach and preserves current
healing bands and nearby armed support. The flag must still be neutral
and unoccupied. Less crowded observed cells rank first, with the local
neighbour order breaking ties.

Opening deployment, flag raid, two-wing, outer rally and the secondary
objective experiment keep their existing travel behavior, including the
ordinary commands after opening deployment is spent.

This pass runs after the other movement owners and reserves known direct,
paired and retreat destinations before assigning new steps. It cannot
identify the engine's first step for any opaque `moveTo`. When no qualifying
cell exists, it keeps the original command and uses the next observation
to reconsider. After one probe it keeps the ordinary command until
observed displacement or a change in mobility, ownership, objective or
observation continuity starts a fresh sequence. It adds at most one
eight-neighbour scan per ready healer on a planning tick.

Generated regressions in adjacent-retreat-support.test.js cover all six
three-healer orders, a reassignment chain missed by first-free greedy selection,
the maximum two contacts when the third cell is blocked, temporary fatigue and
part loss, subsequent vacancy use, rejected/unknown/accepted non-displacement,
partial observations, hazard removal, subsequent healing and stable holds.
Existing escort, pair, combat compatibility and emergency retreat cases remain
part of validation. The network optimizes contact availability; it does not
predict resolved healing, damage or future enemy orders. Multi-step pathfinding
through occupied cells and global formation optimization remain outside this
local policy.

Validation on 2026-12-13 used Node v24.22.1 on local macOS APFS with the
retained release-candidate-11 manifest pin. The original 37 healer regressions
remain byte-identical; 37 appended cases bring this file to 74 passing tests.
The focused healer/movement/combat/squad selection passes 351 tests. The final
frozen-source npm test run passes 8,592 tests with zero failures, cancellations,
skips or todo items. npm run check and git diff --check pass. Verification and
scoped before/after diffs are retained at the local evidence location
Forty-eight blocked-cell/roster combinations pass an additional scratch check.
A seven-healer local sample uses 56 terrain reads per call; 500 warm samples
measure median 0.160 ms and p95 0.336 ms. Arena CPU and match effects remain
unmeasured.

## Action rules, verification and limits

[Official Arena action rules](https://arena.screeps.com/docs/#Creep.heal), checked
alongside local `screeps-arena-api.md`, permit movement with healing. Direct heal
uses adjacency; ranged heal reaches3. Return0 schedules an operation, not its
observed success. The tutorial examples and existing local retreat facilities
were consulted; no World Room/PathFinder or formation code was copied.

The recorded-snapshot regression fails at63 before correction; both independent
63/64 comparisons pass afterward, retaining their healing selection. They are not consecutive simulated
outcomes of the candidate. Generated tests cover useful melee/ranged escapes,
unsafe/occupied/reserved exits, walls/swamps/unknown terrain, preserved healing
bands, hybrids, body/roster bounds, rejected/unknown calls, joint retreat
reservations, escort/pair precedence and successive observations with no bounce
in a static engagement. Real tick flow emits the correlated retreat/return and
unchanged heal. All205 affected checks pass; build generation/check,
`npm run check` and whitespace review pass.

No hysteresis or guaranteed global non-oscillation is claimed: distant injury,
allied/enemy movement or changing geometry may produce a later approach. Allies
may move out of reach independently. The escape can retain ranged exposure,
could be blocked by concurrent movement, and may not resolve as requested.
An isolated healer without useful supported allies is outside this correction.
Current exposure reduction is not a combat simulator, safe return or promise
that the first healer survives. Secondary travel remains disabled. No live
trial is prepared by this task.

Source/read bounds, before/after regression and preservation receipt (local record).
