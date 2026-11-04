# Ranged screening — inactive, 2026-10-27

`rangedScreenExperiment = false`. It requires the existing separately disabled
[first-contact option](first-contact-approach-2026-10-27.md), and may compose with
[outer rally](outer-rally-2026-10-27.md) and its
[healer staging option](rally-healer-support-2026-10-27.md). Other movement
experiments reject; opening/two-wing reject before route work. Unknown enable
values never enable the policy. Existing escort remains unchanged.

## Problem and scope

The prior healer trial's independently reviewed summary shows one friendly firing
opportunity versus four enemy opportunities at105, despite possible range-three
healing. The front ranged actor lost every functioning ranged part by108. This
is a hypothesis for generated tests, not an exact match reconstruction or proof
of a winning correction. No previous raw payload was read in this task.

Generated geometry uses the actual preset roster/body multiset, declared plain
terrain and independent current/adjacent observations. Existing contact preparation
admits an entry with one friendly shooter against four enemies while preserving
its SAME-healer support proof. The new option adds a bounded geometric screening
heuristic; it is not a squad assignment, damage simulation or healing allocator.
There are no opponent IDs, map coordinates or retained-match inputs in runtime.

## One preparation and execution path

`src/tactics/ranged-screen.js` runs AFTER unchanged contact preparation, using the
existing prepared map and before the original single movement pass. It modifies
only ordinary pure-ranged `supported-combat-step` and `combat-in-range` records.
Nominal weapon/heal hybrids, even with destroyed extra parts, are excluded.
Actors must be living, mobile and fatigue-free with a direct-move API. Existing
owners, excluded escort/pair members, rejoin state, adjacent melee pressure,
local/contact holds and existing retreat records retain priority. Healing and
combat selectors, medical movement, membership, objectives, routes/cache and
execution order remain unchanged.

For each observed living enemy ranged unit, a friendly pure weapon is ready only
if it can reach that SAME enemy with its weapon across ALL prepared outcomes.
Hold=current; direct move=current/target; moveTo=stay plus every in-bounds neighbour,
even blocked cells. A pure-ranged in-range hold uses this full nine-cell envelope
for readiness because this option may withdraw it later. Thus another actor's
withdrawal or newly gated hold cannot invalidate a counted readiness envelope.
Excluded/missing/unprojectable orders do not provide readiness. A peer counts
once even when it can reach several threatening enemies; healing/hybrid units
never add weapon opportunities.

At a proposed/current ranged actor cell, count observed ranged enemies within3,
and distinct friendly ready units able to reach at least one of those enemies,
plus the actor itself. A multi-shooter imbalance means at least two such enemies
and strictly fewer friendly opportunities. These are opportunities against CURRENT
enemy cells, not selected targets, distinct target coverage, damage capacity,
future enemy orders, fatigue timing, flag-adjusted strength or resolved attacks.

### Entering contact

An isolated multi-shooter supported entry may become `await-ranged-screen`, a
current-cell hold, only with the original SAME-healer range-three proof across
all actual healer outcomes. It consumes the existing `supportWaitTicks`: at most
TWO pauses across local/contact/screening holds for a continuous engagement.
Retargeting, temporary support and withdrawal do not replenish it. Exhaustion
keeps the original ordinary fallback. No second allowance or new timer exists.
The first-contact selector's own decisions and smaller ceilings are unchanged
when this option is off.

### Withdrawing while in range

An outgunned `combat-in-range` actor may take one adjacent direct
`ranged-screen-withdraw`. Reuse the original eight-neighbour scanner: bounds,
plain terrain, current vacancy, existing reservations, no current melee reach
and no new ranged shooter envelope. Also exclude neutral/enemy flag tiles.
Require a STRICT subset of the current enemy ranged exposure set, not merely
trading one shooter for another. One SAME prepared pure healer must witness
current AND proposed positions through all its actual outcomes. Use band1 when that SAME chosen witness is currently adjacent; witnesses
currently farther away use band3. This does not guarantee that every initially
adjacent healer stays adjacent or is selected to heal. Different
healer identities cannot stitch current and next coverage.

Rank valid exits by fewer shooters, then sum of squared distances to the current
living friendly weapons/healers (excluding self). A unique optimum moves; equal
optima retain the original hold. Original actor order and private reservations
keep explicit destinations distinct. Reserve existing direct/retreat destinations
and earlier withdrawals. Do not infer a vacating occupant or a first moveTo cell.
A terrain exception discards the entire tentative screening map, including prior
screening holds. Input maps/observations and healer orders are immutable.

Current-tick attacks/heals still use pre-action positions; an actor can schedule
its existing ranged attack while issuing withdrawal. Numeric0 schedules, not
proves displacement. Unknown/rejected calls do not invent arrival. A later
explicit observation establishes any movement. No new deadline guarantees that
accepted but blocked withdrawals make progress.

## Bounds

At most14 friends,14 enemies,28 exact roster references,14 prepared records,
7 contract-valid flags,50 known body parts per actor and128-character IDs. Living
cells/IDs must be distinct; malformed, oversized or missing inputs decline.
Per invocation, at most:

- 112 added neighbour evaluations and terrain reads;
- 126 readiness outcome points;
- 1,764 readiness-range comparisons (14 weapons ×14 shooters ×9 cells);
- 1,764 threat comparisons and1,764 readiness-mask unions (14 actors ×9 profiles ×14);
- 3,969 support-range comparisons (at most49 disjoint weapon/healer pairs ×9 current/candidate positions ×9 healer outcomes);
- 1,456 regroup-distance terms (112 candidate cells ×13 other friends).

These bound named work, not Arena CPU or every scalar operation. Existing contact
112-cell/3,969-comparison and optional healer24-cell/25-proof/7,425-comparison
bounds are ADDITIONAL and unchanged. Zero extra searches, CostMatrix allocations,
subsets or action passes. Runtime imports stay within src; no Node tooling enters
Arena code.

## Qualification and limits

Thirty new checks pass. The initial full run had705 passes and one failing new
continuation assertion across706 checks/40 generated-only files. It exposed an
over-strict interaction: requiring a direct-heal-band witness before even an
entry HOLD made an adjacent opaque healer order skip a valid range-three hold.
The correction applies band1 preservation to actual withdrawals; stationary
entry holds retain the original range-three proof. The final30-check file passes;
676 unchanged passing caller checks are reused because they disable the new
option and their executed branches are unchanged. This is706 ACCEPTED checks,
not a claim of a single all-passing706-check invocation.

Before implementation, two corrected behavioral assertions failed against the
original executor. The same two FINAL assertions also fail with the saved original
executor loaded in memory, keeping current configuration admission wiring; no
runtime bytes were temporarily replaced. The first baseline assertion mistakenly
expected exact range3 although its declared geometry has range2 and a full
range3 healer envelope. That fixture assertion was corrected and its original
failure retained separately.

Coverage includes the real loop/configuration with original policies, one-versus-four
entry, cohort readiness, no opaque arrival assumptions, unique safe withdrawal,
explicit stays/arrivals and failed/unknown calls, attack/healing/retreat priority,
shared pause exhaustion/retarget/rewind, direct-heal-band preservation, same-healer
products, native inherited fields, ownership/input gates, terrain/reservations/
flag/threat gates, tie rejection, whole-map exception fallback and bounded maximum
rosters. Existing4,096 support outcomes and adverse fixtures remain covered.

The adverse strength fixture intentionally retains the original entry with four
friendly opportunities versus four enemy opportunities while the active ranged
part counts are4 versus24. This exposes the heuristic's limit; it is not a power,
mitigation, restored-part or survival certificate. Enemy movement can change all
range opportunities next tick. A bounded pause can exhaust into ordinary movement;
a blocked withdrawal may stay; this is not permanent formation control.

Build generation/check, `npm run check`, new-module/test syntax, task-patch
whitespace and affected links pass. The diagram source was reviewed; no PlantUML
renderer ran. Inactive composite build:
`421cbb1bba59c8b8185a31434afb213f09fba72370a5589da23fd65626fec8f9`.
This includes earlier unpublished runtime prerequisites and is not an isolated
publication candidate. All experimental switches remain off except escort.
No activation, match, worker, Git write, publication, payload read, storage change
or cleanup occurred. Generated success establishes no Arena CPU or victory benefit.

Task-only patch, before-state, commands, failures, source bindings and preservation:
`/Users/zoltanka/.local/share/pain-and-gain-evidence/ranged-screen-generated-20261027-yzm999zh/`.
Rollback only this task's hunks; preserve earlier runtime/tests/docs, local
deletions, untracked work, evidence and Git state. Previous trial budgets remain
closed; any later changed-code trial needs fresh exact pins/admission/evidence.

## One bounded live withdrawal trial — 2026-10-27

Still default off. One fresh single-slot test enabled screening plus the same
outer-rally/contact/healer options and unchanged escort in a disposable34-file
runtime. Enabled build
`b693b6776094b49c513be964a32c60acae820de875072531b9a3668aa4642e13`;
match `6ae0d03b91848c67b3eaa51c`, exact zGeneral v37: authenticated finished metadata
independently confirms **defeat at102**. All101 predeclared ticks1–101 have complete
closures, matching build and no gaps/conflicts/correlation issues. Terminal102
diagnostics remain unknown. Generated results and original failures above remain
unchanged; no prior budget or result was reset.

Eight screening withdrawals all reach their target next tick. Their actual
current/target cells retain one SAME prepared healer witness, reduce the current
ranged exposure set strictly, and pass bounded current-cell/readiness checks.
Twelve contact steps also arrive; all20 explicit targets are plain/currently
vacant, without duplicate destination/repeated movement attempt. Contact pauses
remain within two without an observed fallback reset. No entry-screen hold occurs:
that branch remains generated-only qualified. Private ranking/work counters are
not emitted, and current enemy geometry does not predict next-tick safety.
At88, a3→0-shooter withdrawal arrives yet next observation again has3 shooters.

Local withdrawal did not preserve the whole fighting front: three melee actors
are first observed alive without weapons by87; at85 only4 friendly units can fire
versus8 enemy units. Our penalty flag remains owned from39 through101; no enemy
is absent through101. Possible healer access and surviving roster size therefore
do not certify adequate simultaneous combat/healing capacity. These observations
support generated group engagement-readiness evaluation, not a victory claim or
reviving rejected allocation ledgers.

Ordinary CPU max19.669058ms/100ms, no80% sample; no differential CPU conclusion.
One metadata/two selected logs returned200; ticket cancellation/helper exit were
acknowledged. One ordinary healer moveTo at94 has a schema-valid null return; its
numeric outcome remains unknown. After terminal proof,34 active pins were checked, only disposable
config/build restored,34 inactive pins/official identity checked. A transient
native window failure was recovered using the exact installed app path, then
Arena's original source selection was restored and visibly confirmed. No second
match, worker, Git write, publication, endpoint retry or old-budget reset occurred.
Keep the option off; the unmatched102-tick defeat does not establish improvement.
[Live review and evidence](/Users/zoltanka/.local/share/pain-and-gain-evidence/ranged-screen-generated-20261027-yzm999zh/live-trial-20261027/slot01/review.md).
