# Proactive rally healer support — inactive, 2026-10-27

`rallyHealerSupportExperiment = false`. This separately gated correction requires
both [outer rally](outer-rally-2026-10-27.md) and
[supported contact approaches](first-contact-approach-2026-10-27.md). It runs only
while that rally is holding its pinned, currently owned flag. Other movement
experiments reject except the separately disabled
[ranged screen](ranged-screen-2026-10-27.md), which runs after contact preparation
and preserves these healer orders. Opening/two-wing reject before route work; unknown enable
values never enable this option. Existing escort remains enabled and unchanged.
There is no opponent, version, map coordinate or match-data input in the policy.

## Mechanism and preserved priorities

The completed contact trial observed a ranged actor at healer range3 on96,
opaque healer fallback orders, ordinary approach, range4 on97 and injury on98.
That exposes the existing proof's fallback boundary, not a reason to weaken it.
The generated reproduction uses invented coordinates and plain terrain, the
unchanged preset bodies and explicit legal adjacent observations. It is not a
reconstruction or proof of a complete live fix. No raw replay payload was read.

`src/tactics/rally-healer-support.js` runs in the existing executor preparation
pass, BEFORE the unchanged contact proof and the original single movement pass.
It requires the complete seven-flag inventory, bounded valid native observations,
unique IDs/living cells, and a fully healthy living friendly army. At most three
living pure healers may exist. Any excluded escort/pair member or prepared
objective/engagement owner bypasses the entire correction. Injury anywhere also
bypasses it, preserving ordinary injured-ally healing/movement priorities.

Eligible actors are mobile, fatigue-free pure healers whose actual prepared
order is ordinary `flag-fallback` to the SAME owned rally flag. They must already
be within3 of it and a pure melee/ranged contact actor, with no current melee1 or
ranged3 exposure. Nominal hybrids, including destroyed extra weapon/heal parts,
are excluded from these roles. Contact means a prepared ordinary approach or
in-range combat against an observed functioning enemy weapon within5.

First replace eligible opaque fallbacks with explicit current-cell holds in a
private map. Require every currently healer-covered armed friend to retain one
SAME living pure healer within3 across ALL that healer's prepared outcomes. Other
actual healer orders retain their original envelopes: hold=current, direct
step=current/target, opaque moveTo=stay plus all in-bounds neighbours, even blocked
ones. Different healer identities cannot be stitched across possible outcomes.
If this group proof fails, retain the complete original map.

Each eligible healer then uses the existing eight-cell local retreat scanner,
retaining plain terrain, current vacancy, reservations, no melee reach and no new
ranged exposure. Also require no observed weapon exposure, no neutral/hostile
flag cell and remaining within3 of the owned rally. A candidate must strictly
improve maximum Chebyshev range to nearby contact actors, then sum of squared
distances. Equal best scores hold. Original actor order resolves successive
reservations; no ID/world-axis tie-break or global assignment is introduced.
Every candidate re-proves the whole protected group against accumulated plans.
Earlier chosen destinations reserve privately, as do actual direct/retreat plans.
A terrain exception discards ALL tentative changes, including initial holds.

The existing actuator emits `rally-healer-step` with one direct move, or
`rally-healer-hold` without a command. The unchanged contact proof subsequently
checks each admitted weapon's current/next positions against the final healer
outcomes. Independent healer/weapon move or stay therefore cannot invalidate
an ADMITTED support witness. Failed, unknown or accepted calls never imply
arrival. A changed observation is always supplied independently.

Healing allocation, attacks, retreats, membership, escort, explicit ownership,
route/cache state, timers and the TWO-pause weapon allowance are unchanged.
There is no new persistent wait counter or movement pass. Higher-priority healer
orders remain intact; newly injured allies immediately restore ordinary policy.
The earlier useful-closing option still requires injury and is incompatible.
Rejected greedy/joint healing allocation policies remain rejected.

## Bounds and evidence limits

At most14 friends/14 enemies,28 roster references,7 flags,50 known body parts and
128-character IDs. This option adds at most24 neighbour evaluations/terrain reads,
25 group proofs and7,425 support-range comparisons per call. There are at most
33 disjoint armed/pure-healer pairs, at most9 outcomes per healer, and one initial
plus24 candidate proofs. These counters do not measure all scalar operations or
Arena CPU. The contact option's existing112 cells/reads and3,969 comparisons are
ADDITIONAL; its smaller individual ceilings are unchanged. Zero path searches,
CostMatrix allocations, subsets or extra action passes are added.

The local healer hold has no new progress deadline; it is recomputed each tick
and may persist while its gates hold. Weapon pauses still exhaust at the original
limit. On exhaustion, invalid observations, injury or another bypass, ordinary
movement may lose support. The correction does not acquire unsupported friends,
promise a complete formation, prevent future enemy movement/damage, arbitrate
opaque destinations or guarantee healing, survival, progress or victory. Staying
near an owned penalized flag is not established as a globally optimal objective.

## Generated qualification

All24 new checks and676 affected checks across39 generated-only files pass.
Coverage includes actual loop/configuration and original policies, disabled gap,
healer-first staging, explicit stay/arrival observations, rejected/unknown calls,
unchanged pause exhaustion, injury release with identical healing/call traces,
uncaptured/lost ownership, incompatible configuration, current-group support,
native inherited fields, priorities, malformed inputs/flag containers, blocked/unsafe/equal
candidates, whole-map exception fallback,24-cell maximum and an independent
three-healer Cartesian outcome oracle. Existing4,096 support-outcome coverage
and adverse fixtures remain in the affected selection.

An initial five-case fixture mistakenly advanced an enemy healer. It was corrected
to advance the existing enemy ranged unit without changing bodies or weakening
gates. The FINAL three behavioral regression assertions then all fail against
the saved original executor loaded in memory; no runtime bytes were swapped.
Both original failing evidence and that fixture correction are retained.

Final review found that a non-array flag container could throw before declining.
One added regression failed before tightening the array/full-inventory guard,
then the final24-check file passed. The initial675-check run passed all39 files;
652 checks from38 unchanged files are reused because they keep the new option
disabled and the guard correction changes only its active malformed-input branch.
The24 final checks replace the original23 for676 accepted checks, not a claim
that one full676-check invocation occurred. Build/check and syntax were rerun
for the final runtime bytes; the prior passing full selection was not repeated.

Selected imports and computed source/config transports were checked first.
Only generated observations and pure diagnostic validators execute; no historical
payload suite or `npm test` ran. Build generation/check, `npm run check`, explicit
new-file syntax, task-patch whitespace and affected Markdown links pass. The
PlantUML source was checked for the depicted order; no renderer was run.

Inactive composite build:
`95006b59d0563f96c500009f27428bdf49e2c1b63878b616132d648b43e7d61c`.
It includes earlier unpublished runtime prerequisites, including retreat,
outer-rally/contact modules and diagnostics; it is not an isolated publication
candidate. Historical builds/trials and failures remain unchanged. No new match,
activation, worker, publication or Git mutation occurred. Generated success
establishes no Arena CPU, sustained combat formation or gameplay benefit.

Task-only patch, commands, before-state, bindings and preservation evidence:
`/Users/zoltanka/.local/share/pain-and-gain-evidence/rally-healer-support-20261027-ekenoa13/`.

Rollback only this task's saved hunks, preserving earlier unpublished runtime,
tests/docs, local deletions, untracked work, evidence and Git state. All new and
existing experiments remain off except the unchanged healer escort. Any later
trial needs a fresh exact build/scope and existing admission/evidence controls;
no old stopped budget is reopened by this qualification.

## One bounded live trial — 2026-10-27

Still default off. One fresh authorized test used outer rally plus contact and
this healer option, escort unchanged, in a disposable33-file runtime. Enabled
build `1516a80a7aa94013f9e49de02327a1b291dedaf1558cb311c36ce637a3937603`;
match `6ae0c80391848cdafeeaa451`, exact zGeneral v37: authenticated finished
metadata independently confirms **defeat at132**. All131 selected ticks1–131
have complete diagnostic closures and matching build, with no gaps/conflicts/
correlation issues. Terminal132 diagnostics remain unknown by predeclared scope.
The generated qualification above and its original failure evidence are unchanged.

The option emitted two holds and one direct healer step at103–104; the step's
target was observed at104. All three current-group proofs and all14 contact
steps/eight holds pass independently reconstructed conservative same-healer
outcome checks. Thirteen contact steps arrived and one stayed; all15 explicit
healer/contact cells are plain/currently vacant, with no repeated movement attempt
or duplicate explicit destination. Existing escort bypass at105 and injury/
pressure priority at106 end proactive staging. The private operation counts and
ranking were not emitted; these are observed command/proof checks, not complete
formation, healing-capacity or progress guarantees.

At105 only one friendly unit has a current attack opportunity versus four enemy
units, despite range3 healing access. Ranged4 loses all functioning ranged parts
by108 while still alive; by115 we have three functioning weapon units versus
eight enemy units. No enemy is absent through131. The owned ranged-reduction flag
from39 scores while reducing our ranged power; it becomes enemy-owned at125.
These observations motivate generated engagement-concentration work, not a
revived healing ledger or proof that changing one gate will win.

Ordinary CPU max21.957965ms/100ms, no80% sample; no differential CPU conclusion.
One metadata/two selected log responses returned200 within limits; ticket release
and helper exit were acknowledged. Reader caller/setup errors were retained before
the first admitted extraction; no endpoint or match retry. After terminal proof,
33 active pins were checked, only disposable config/build restored,33 inactive
pins/official identity checked, and the original Arena source selection restored.
No second match, worker, Git mutation, publication or old-budget reset occurred.

Keep the option off. Defeat132 versus a prior defeat120 does not establish an
improvement across unmatched matches. [Live review and evidence](/Users/zoltanka/.local/share/pain-and-gain-evidence/rally-healer-support-20261027-ekenoa13/live-trial-20261027/slot01/review.md).
