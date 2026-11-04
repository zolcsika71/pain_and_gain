# Group engagement readiness — generated-only evaluation, 2026-10-27

Original evaluation status: **test-only**, outside `src/`. No runtime caller,
switch, engine action, match or activation. At that evaluation, runtime and build
`421cbb1bba59c8b8185a31434afb213f09fba72370a5589da23fd65626fec8f9`
remained unchanged. This evaluates coordinated pre-contact reform rather than adding
another individual combat hold or extending an existing pause budget.

Later [compact-mode integration](two-wing-test-only-2026-10-27.md#compact-contact-mode--inactive-integration-2026-10-27)
uses this contact geometry through the existing two-wing lifecycle. The evaluator
and planner below remain test-only; their historical build/results are unchanged.
Runtime uses birth-derived groups, gapped travel, validated API reports and the
original64-interval lifetime, not supplied overlays or the nominal admission score.

## Question and scope

The reviewed ranged-screen trial found functioning weapons losing participation
while all14 friendly creeps were still alive. That is a hypothesis source, not
a replay reconstruction. These tests use invented plain terrain, complete preset
bodies, declared enemy positions and supplied observations. No capture, terrain
payload or historical reader is loaded. The current [rules](../pain_and_gain_rules.md),
[two-wing ownership contract](two-wing-test-only-2026-10-27.md#contract-and-scope)
and original same-healer range3 support proof remain in force.

[`group-engagement-candidate.js`](../../tests/fixtures/group-engagement-candidate.js)
accepts14 friendly and at most14 enemy observations, bodies bounded to50 parts,
distinct living cells/IDs, known positions, HP, fatigue, sides and the complete
seven-flag inventory. Nominal hybrid roles decline. Two supplied six-member
tactical overlays contain4 melee,5 ranged and3 healers; two scouts remain outside.
These overlays do not alter the three production birth-squad memberships.

## Readiness and contact posture

`groupReadiness` reports functioning weapon power at30/ATTACK and10/RANGED_ATTACK,
with current global attack/ranged penalties and the target side's vulnerability
modifier. Its units/participation counts use functioning weapons, not living
creep count. Enemy **current** positions are fixed observations, not predictions.
Prepared direct steps include stay and arrival independently. Opaque `moveTo`
includes stay and every adjacent cell, including blocked cells. Missing or
unsupported orders decline; a command return never chooses an outcome.

A lower fire opportunity requires one same enemy target reachable through all
position combinations for that weapon; the upper requires any reachable target.
Each functioning pure healer contributes at most one nominal opportunity,
12/HEAL at range1 or4/HEAL at range3, with its side's heal penalty. Witnesses name
the same weapon across all healer/weapon outcomes. Full same-group range3 support
is checked separately. Current-tick combat is reported separately from projected
post-movement geometry: movement does not retroactively enable an attack or heal.

The advisory outcomes are observe, regroup for lost support/participation or
nominal disadvantage, and commit-candidate. **Every outcome has
`runtimeAdmitted:false`.** Summed firing opportunities do not allocate targets,
account for overkill, resolve HP, allocate healing, model retaliation, anticipate
enemy movement or prove survival. Healing opportunity can exceed actual missing
HP or overlap on the same recipient. Equal nominal fire is not equal combat value.

`compactContactSlots` compares the existing gapped travel geometry with a compact
staggered contact posture. A supplied pure-healer anchor stays in place; two melee
stand one cell forward and one cell to either side; ranged units stand one cell
behind with lateral offsets -1,+1 (and+2 for the three-ranged group). The second
healer sits two cells laterally from its anchor. The approach axis comes from
friendly-group and enemy-weapon centroids; an ambiguous axis declines. Assignment uses physical
projections, not actor ID. Goals must remain distinct and in bounds.

This contact posture **cannot replace the travel template**: some lateral or
diagonal translations enter current occupied cells. Assumed vacating remains
forbidden. A stationary healer can also lose direct range1 access when a weapon
steps, even while the original range3 proof holds. The prototype promises neither
permanent direct healing nor a rigid formation after release.

## Bounded serial reform

`planGroupReform` consumes supplied goals, groups, observed priority owner IDs,
foreign reserved cells (a complete set of at most28 canonical cells),
plain-terrain access and its own previous result. Goals must be local (range<=4).
It proposes at most one actor's adjacent, current-empty step per tick; all other
overlay members explicitly hold. Both move/stay outcomes preserve the original
same-healer support rule. It reuses the runtime neighbour evaluator, checks
terrain/reservations/occupancy/threats, forbids neutral/enemy flag cells and requires unique
best local progress. It performs no route search or destination swapping.

The fixed deadline is32 ticks after acquisition; three consecutive observations
without progress release. Neither successful calls nor repeated planning extend
that interval. Only explicitly supplied next observations establish movement.
Injury (including a scout), dead members, fatigue, lost functioning role/MOVE,
an army priority owner, lost current support, unknown terrain or no supported
step release. A weapon enemy within range5 for ranged or3 for melee releases
before reform; these untuned margins do not forecast enemy arrival or guarantee
time to finish. Missing/jumping enemies, unexpected friendly displacement,
changed goal/flag/group bindings, observation gaps and conflicting repeats also
release. Exact repeats issue no duplicate command. Formed/released states never
rearm; formed records the observed terminal disposition and owns nothing afterward.

No runtime pause, objective ownership, escort, healing selection, attack selection,
cache, query limit or movement pass changes. Runtime mapping of priority owners,
production overlay acquisition, goal binding and lifecycle arbitration are **not
implemented**. Supplied healthy far-enemy observations are not proof that a live
army can acquire this posture before pressure.

Named per-call prototype ceilings:

| Evaluator | Ceiling |
| --- | --- |
| Readiness |110 outcome points;7,056 fire distances;8,036 healing distances;3,969 support distances |
| Serial reform |96 neighbour evaluations/terrain reads;194 group support proofs; one proposed mover;32 ticks;3 stalled observations |

The readiness ceilings are deliberately loose bounds for both current/projected
metrics and pure-role pairs. These are added offline work, not Arena CPU measurements.

## Generated validation

Node24.19.0:

```sh
node --test --test-reporter=tap tests/unit/group-engagement-generated.test.js
```

**40/40 checks pass**, including all4,096 independently enumerated full-batch
move/stay combinations and four original-loop comparisons. The transport replaces
Arena APIs/configuration only and delegates original policies; it never substitutes
the proposal, combat or healing policy. Only the declared start geometry and the
existing screen option differ. Opening/objective deployment is off; first-contact
support is on for both controls. No searches or matrices are used in these cases.

| Same bodies, declared contact | Gapped travel posture | Compact contact posture |
| --- | ---: | ---: |
| Current weapons able to fire |6/9 |9/9 |
| Current nominal fire opportunity |1,080 |1,260 |
| Nominal direct-heal opportunity, uncapped |0 |216 |
| Actual current-tick attack attempts, screen off/on |6/6 |9/9 |
| Actual direct-heal attempts on declared injured front, screen off/on |0/0 |3/3 |

In the plain/far-enemy case the serial prototype reaches observed goals after
16 supplied arrival observations, with formation first recorded at tick17. The
full-batch outcome oracle finds own fire1,080..1,260, enemy fire1,260 and healing
opportunity72..168, enclosed by the independent bounds. One owned ranged flag
reduces compact fire to1,200 against enemy1,260. One living but disarmed melee
reduces functioning weapon count to8 and nominal power to960. Those cases prevent
alive-count and equal-strength conclusions.

Adverse checks cover current occupancy, partial healing bands, opaque commands,
overlapping potential, later enemy movement, owner/injury priority, blocked/unknown
terrain, tied choices, missing capacity, flag effects, malformed/reserved cells,
invalid inputs,96-cell
maximum, deadline/stall/binding failures, exact repeats, release and terminal
non-rearming. Rotation and renaming preserve the reported comparison.

Selected imports were inspected: generated fixtures and runtime modules only;
the transport's sole file read is `src/config.js`. Syntax, task-patch whitespace
and added links pass. Prior706 generated runtime checks, existing support coverage
and build/check results are reused against unchanged qualified bytes; they were
not rerun and no build was regenerated. The automated import inventory initially
omitted the computed loop import and asserted; adding that explicit original-loop
entry corrected the inventory, without changing runtime or rerunning passing tests.
The final boundary review added a foreign-reservation regression, reproduced one
failure in the new prototype, then corrected its bounded input and step/goal gates.
That failure log remains retained; the final40-check run covers the correction.

Compact task patch, before/after bindings and logs:
`/Users/zoltanka/.local/share/pain-and-gain-evidence/group-engagement-generated-20261027-cq6bgmvg/record.json`.
Original refs/index, runtime, prior trial evidence and parked work are preserved.
No activation, new match, payload access, worker, Git write or publication occurred.

## Original disposition

The generated comparison supports a **pre-contact shape/acquisition prototype**;
it does not establish a live fix or defeat zGeneral v37. Keep it test-only.
Runtime promotion would need to bind this posture to the existing two-wing
acquisition/priority lifecycle and demonstrate safe pressure-triggered release
from birth observations. Do not add a combat hold that waits for all weapons to
fire: pressure or terrain can make that condition unreachable. The stopped/closed
live trial budget grants no follow-up match.

## Lateral-clearance geometry follow-up — 2026-10-28

`compactContactSlots(w,'lateral')` selects the tested alternative; default
`'original'` remains unchanged and unknown options decline. Only the final ranged
slot of the three-ranged group changes from(-1,+2) to(-2,0), relative to its fixed
healer/forward/lateral axes. The same evaluator/reform planner, group bindings,
input guards and32-tick bounds remain. No runtime proposal is supplied by this
fixture. Staged mode's separate [inactive integration](two-wing-test-only-2026-10-27.md#lateral-clearance-contact-layout--inactive-staged-integration-2026-10-28)
uses that geometry, preserving original compact as a control.

Twenty new cases plus all40 existing group cases pass.16 orientation/spacing/side
cases admit four cardinal common current-empty translations;16,384 independent
move/stay outcomes retain same-wing support and distinct friendly positions.
Static contact participation/actual attack attempts drop9→8, nominal fire
1260→1200, aggregate direct-healing opportunity remains216. Serial reform uses14
supplied steps versus16, within unchanged work/timing bounds; scouts unchanged.
These are generated geometry/opportunity results, not engine movement, allocated
healing/damage, victory, CPU or evidence that the posture should always be used.
Combined actual-loop/caller qualification passes348/348 across12 files. Runtime
remains default-off, with no activation or new match in this task. Exact evidence:
`/Users/zoltanka/.local/share/pain-and-gain-evidence/two-wing-clearance-layout-20261028-oxlrw_u5/record.json`.


## Ranged-first frontage — generated-only assessment, 2026-10-28

The separate [lane-coordination trial](two-wing-test-only-2026-10-27.md#lane-coordination-live-review--one-start-completed-2026-10-28)
ended in defeat71 and released48 to the existing melee/healer escort during
approach. No contact coordination occurred. The compact review and source rule
motivate this comparison; no closed raw gameplay response is reread. This is a
new invented boundary fixture, not a reconstruction or matched-time counterfactual.
The actual escort still acquires at melee enemy-range5; its eligibility,
precedence and release conditions are unchanged.

The test-only `compactContactSlots(w,'screen')` swaps the first two ranged slots
to forward(+1,−1)/(+1,+1) and melee to rear(−1,−1)/(−1,+1), relative to each fixed
healer anchor. The third ranged stays at(−2,0); a second healer stays at(0,+2).
Original/default and lateral options retain their results; unknown inputs still
decline. This fixture option does not enable the separate runtime ranged-screen
experiment, supply a production proposal or change membership.

The generated current-lanes reference and screen use the same healthy preset
bodies and enemy topology translated to each shape's unchanged melee-range5
boundary. Different enemy distances mean these are different observations, not
equal-time combat trajectories. The actual loop delegates all original policies;
no movement/attack/healing/escort policy is substituted. Source configuration
remains default-off except the existing escort. No search or matrix is used in
these boundary comparisons; scheduled commands never resolve damage or healing.

| Boundary observation | Declared current lanes | Test-only ranged-first |
| --- | ---: | ---: |
| Actual escort assignment, local-engagement |Yes |Yes |
| Current friendly ranged attack attempts |0 |4 |
| Current enemy ranged weapons able to fire |0 |5 |
| Uncapped nominal direct-heal opportunity |0 |216 |
| Actual direct/ranged-heal attempts, separately injured ranged front |0/2 |2/1 |

Injured cases declare40 missing HP and correctly prevent new escort acquisition;
they are separate from the healthy escort comparison. Three healer opportunities
do not imply three direct attempts on those two injured units. The remaining
five friendly weapons cannot initially fire. The enemy retains a nominal fire
advantage, including the centre vulnerability effect, and closing melee increases
its opportunity. Every readiness result remains `runtimeAdmitted:false`.

Four rotations admit four current-empty cardinal rigid directions. All16,384
independent move/stay outcomes (4 directions ×4,096) preserve distinct friendly
cells and a same-wing healer within range3 for each weapon. Diagonal translation
is not established. Serial local acquisition takes26 supplied arrival observations,
first formed at tick27, inside the unchanged32-tick limit, with scouts unchanged.
This starts from nearby declared geometry on plain terrain with distant enemies:
it does **not** establish timely birth acquisition, live route clearance, moving
enemy feasibility or a maintained formation after ordinary-policy release.

**71/71 group checks and225/225 affected controller checks pass** in one final
selected run;11 new group cases. Existing60 group results remain covered. The130
unchanged caller checks and runtime build/check results are reused from the415
qualification against unchanged bound sources. Thus426 checks are supported,
296 newly run and130 reused. Selected import boundaries, changed-file syntax,
task-patch whitespace and affected links pass; no `npm test` or build regeneration.
The initial screen-not-supported failure and one corrected test-transport field
lookup are retained. Two import-inventory preparation patterns were corrected;
no payload was read and no passing full suite was repeated.

Runtime/config/build `85be564003813599db2f8b32348cb22a1e87a3cbfec6dc4bd50c5154571c8df3`,
refs/index, parked work and closed trial evidence remain unchanged. Evidence:
`/Users/zoltanka/.local/share/pain-and-gain-evidence/ranged-frontage-assessment-20261028-nou_hlpx/record.json`.
Keep the shape test-only pending birth-to-pressure travel/timing feasibility.
No activation, replacement match, resolved HP, CPU benefit or victory qualification.


## Birth-acquisition feasibility — generated-only, 2026-10-28

[`group-frontage-acquisition.test.js`](../../tests/unit/group-frontage-acquisition.test.js)
starts from the existing generated preset birth observations. The actual inactive
production controller selects the same two tactical wings and healer anchor
goals in `lanes` mode. Its injected route reports are **declined**, not successful
paths; no assembly movement or live route feasibility is inferred. A separate
hypothetical formed-layout view constructs the screen goals without displacing
birth actors. The proposed goals, not that view, enter the unchanged test-only
serial planner. Production birth membership, scouts and runtime are untouched.

| Declared acquisition alternative | Observed generated limit |
| --- | --- |
| Geometric slot assignment at birth, four rotations |Maximum distance5 exceeds local range4; summed Chebyshev distance33 exceeds32 serial moves even before occupancy/detours. Declines before neighbours. |
| Supplied already-formed lanes, fixed scout positions |16 single-actor arrivals, release17: no supported unique progress. A weapon occupies a peer's goal and a scout occupies another goal. Prior assembly latency is excluded. |
| Rematch weapons within the selected wings, pin both healer slots |12 permutation evaluations, unique role optima, maximum distance4 and summed distance28. Still releases19 after18 supplied steps. |
| Same rematching, declared whole-enemy one-cell advance from fronts50/55/60 |All release18 to pressure before formation. These invented trajectories are not opponent predictions. |
| Scheduled moves with no displacement |Releases4 after the original three stalled observations. |
| Ordinary one-cell scout departure |Releases2 as unexpected displacement; scout was never owned by the serial proposal. |

The distance sum is only a lower bound for these fixed assignments and a
one-mover-per-tick planner, not a proof against other layouts, assignments or
parallel assembly. The follow-up rematches only same-role weapons within each
already selected wing; healer goals and anchors stay pinned. Equal optimum role
assignments would decline; no actor-ID tie break is used. This test-only finite
comparison is not integrated into runtime acquisition.

Stationary scouts are an explicit adverse control in the multi-step cases.
The separate departure case establishes that the existing serial prototype's
all-friendly displacement binding also prevents treating normal scout travel
as an implicit escape from that control. We do not freeze scouts, extend timers,
permit vacating/swap moves, weaken support or silently change that binding.
Current-empty cells, one mover, independent same-wing support,96 neighbours/reads,
194 proofs, original owner priority,32-tick deadline and terminal non-rearming
remain checked. No command return establishes movement: each arrival is a supplied
observation and no engine resolves movement, damage or healing.

**13/13 new checks pass**, plus syntax, task-patch whitespace/reverse application
and affected links. Selected imports are a subset of the prior generated-only
source inventory with46 unchanged source pins. All426 accepted prior checks and
runtime build/check results are reused against unchanged bytes; no prior suite,
`npm test` or build generation is repeated. The first exploratory setup omitted
required flag `exists:true` and failed; that correction is retained. An exploratory
all-role assignment could exchange healer anchors and was discarded; only pinned
healer/weapon-only matching appears in the final assessment.

**Disposition:** do not promote this local serial acquisition path. Test direct
ranged-first initial assembly through the existing controller next, avoiding a
second reform phase and its scout-continuation contract. That remains a generated
feasibility hypothesis, not an approved live build or demonstrated victory.
Runtime/config/build `85be564003813599db2f8b32348cb22a1e87a3cbfec6dc4bd50c5154571c8df3`,
original refs/index, parked work and closed trial evidence remain unchanged.
No match, activation, raw historical evidence read, Git write or publication.
Evidence and exact four-file task delta:
`/Users/zoltanka/.local/share/pain-and-gain-evidence/ranged-frontage-birth-20261028-x75yrbhf/record.json`.
