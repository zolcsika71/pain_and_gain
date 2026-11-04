# Supported first-contact approaches — inactive, 2026-10-27

`firstContactApproachExperiment = false`. This is a bounded local correction,
not a whole-army formation controller or a demonstrated winning strategy.
It may compose with the [outer rally](outer-rally-2026-10-27.md); existing escort
stays unchanged. The separately default-off
[owned-rally healer option](rally-healer-support-2026-10-27.md) may prepare healthy
healer fallbacks BEFORE this unchanged proof; it requires both this option and
outer rally. The separately default-off [ranged screen](ranged-screen-2026-10-27.md)
may postprocess supported ranged entries/in-range holds AFTER this unchanged
selector, preserving its proof and shared pause limit. Added work and generated
evidence for each composition are separate. Other experiments,
including the earlier prepared-approach
pause-only guard, are incompatible. Opening and two-wing callers reject the
combination before their route work. Unknown enable values do not enable it.

## Mechanism and preserved priorities

The completed outer-rally review exposed ordinary actors approaching separately
while healer movement followed its own priorities. That is a hypothesis for
generated tests, not an attribution of the match outcome. Two declared generated
scenarios show melee and ranged approaches that can move from healer range3 to4.
The existing opaque `moveTo` command does not certify its first cell.

The executor reuses the existing preparation pass, evaluating ordinary plans
once in original order with private retreat reservations. A new pure helper in
`src/tactics/first-contact-approach.js` may replace only a mobile, fatigue-free,
pure melee/ranged `combat-approach`. Nominal hybrids, even with destroyed extra
parts, are excluded. It preserves the original enemy target in engagement state;
it changes only the adjacent command target. In-range combat, local/contact
waits, rejoin, retreats, objective/engagement owners, escort partners, pair
owners, healer movement, healing and attack selection remain unchanged.

For each eligible actor, inspect at most eight adjacent cells. Require plain
terrain, current vacancy, no existing reservation, no neutral/hostile flag cell,
and strictly smaller Chebyshev range to the original target. A ranged actor may
not enter observed enemy melee reach. Rank by target range then squared target
distance; equal best scores decline instead of using actor IDs or world direction.
Previously chosen explicit destinations reserve first in original execution
order. This is not observation-order-independent global assignment optimization.

One SAME living pure healer must witness the actor's current AND proposed
positions within range3 across every prepared healer outcome. The shared outcome
helper treats a hold as current only, a direct step as current/target, and opaque
`moveTo` as stay plus every in-bounds adjacent cell, including blocked cells.
No actual first path cell or vacating occupant is guessed. Different healer
identities cannot be combined to cover different outcomes. Multiple admitted
weapons can therefore independently move or stay while retaining their respective
geometric witnesses, even if a healer's command fails or stays.

The unique supported candidate issues one `move(direction)` in the existing
movement pass, reason `supported-combat-step`. When no unique candidate exists,
`await-contact-support` holds only if current-position support is certified. It
consumes the original `supportWaitTicks` allowance, now shared with ranged actors
in this option: at most TWO local/contact/prepared pauses during a continuous
engagement. Retargeting or temporary support cannot replenish it. Exhaustion
restores ordinary movement; existing disengagement, removal and match reset
semantics are unchanged. No certifiable hold means original-plan fallback.

Malformed/oversized observations or unavailable flags/terrain retain original
plans. A thrown terrain read discards all tentative helper changes before any
command. Original planner maps, input observations and healer plans are immutable.
No healing ledger, role reassignment, path cache or new persistent timer exists.

## Bounds and limits

At most14 friends,14 enemies,28 observed creeps,7 flags,50 known body parts per
actor and128-character IDs. Living cells and IDs must be distinct. Per call:
at most14 prepared records,126 healer outcome points,112 neighbour evaluations,
112 added terrain reads and3,969 support-range comparisons. Pure weapon/healer
roles are disjoint, so at most49 pairs each test current plus8 candidates against
at most9 healer cells. No path searches, CostMatrix, subset enumeration or extra
movement pass is added. The old melee-only guard retains its smaller behavior
and ceilings; only its outcome helper and original pause constant are shared.

This preserves POSSIBLE range3 healing access, not a direct-heal band, selected
healing target, restored parts, damage mitigation or survival. Only explicit
approach destinations are distinct; opaque ordinary/healer commands may collide,
and engine resolution may cancel movement. A successful call is scheduling only.
Repeated accepted but undisplaced steps may stall like ordinary movement; there
is no newly promised progress deadline. After the bounded pause budget expires,
unsupported ordinary movement is possible again. No complete formation guarantee
or correction of every first-contact loss is claimed.

The [rejected greedy healing ledger](healing-intent-ledger-test-only-2026-10-17.md)
and [joint execution benchmark](healing-joint-executable-test-only-2026-10-17.md)
retain asymmetric-reach and target-dependent failure counterexamples. Overlapping
live healing choices do not justify reviving either policy; healing code and
its capacity/compatibility rules are unchanged here.

## Qualification

The first nine generated real-loop checks ran with only the inactive option
declaration added: four passed and FIVE behavioral assertions failed against the
original loop/executor. The final28 new checks pass, covering both roles, staged
observations, four independent melee/ranged move/stay combinations, unchanged
healer retreat/tactics, failed/unknown/accepted direct calls without inferred
displacement, shared pause exhaustion/retarget/rewind, geometry rotation,
terrain/occupancy/flags/reservations, input/owner fences, exception fallback,
independent Cartesian support oracle, maximum work and real configuration.
The outer-rally composition test preserves a successfully selected objective as
enemies close by declared one-cell observations. The policy is never substituted.

648 affected generated checks across37 files are accepted: the initial run had
646 passing and one stale default-off assertion that treated existing
`twoWingMode = 'pincer'` as boolean. Its focused correction checks experimental
switches plus the unchanged mode separately; all54 checks in that file then pass.
The final28-check file was separately verified after preserving the exact preset
body/HP multiset in ranged scenarios and adding inherited-native-field coverage.
The other35 unchanged passing files were reused. The same five final-fixture
assertions also fail with the saved original loop/executor loaded in memory;
no runtime files were temporarily replaced. The selections retain the existing4,096
support-outcome cases and adverse fixtures. Static imports and computed
source/config transports were inspected before execution; no payload suite,
managed replay command or `npm test` ran.

Build generation/check, `npm run check`, new-module/test syntax, task-patch
whitespace and affected links pass. Inactive composite build:
`f4da9e53354047be6c924943dee7f0d2eebfb454d7a08db2d7f8b4d116c5f1f1`.
This includes earlier unpublished prerequisites and is not an isolated publication
candidate. All experimental switches remain off except the unchanged escort.
No match, activation, worker, commit or push occurred during generated qualification.
Generated success establishes
no Arena CPU, maintained combat formation or gameplay benefit.

Task-only patch, before-state, commands, initial failures, qualification bindings
and preservation record:
`/Users/zoltanka/.local/share/pain-and-gain-evidence/first-contact-approach-20261027-hv55orx6/`.

Rollback: restore only this task's saved hunks. Preserve earlier dirty runtime,
tests/documents, historical receipts, local deletions, untracked work and Git
state. Current disposable trial workspaces and stopped match budgets are unchanged.


## One bounded live trial — 2026-10-27

Still inactive. A separately authorized single test enabled this option plus the
same outer-rally objective, with escort unchanged, in a disposable32-file runtime.
Enabled build `074534d9d2dfdeb2df51cc8c24aedc115a1759a28365b411cea59e6b23e2bb70`;
match `6ae0b86491848c5ffaeaa2fb`, exact zGeneral v37: independent metadata confirms
**defeat at120**. All119 predeclared diagnostic ticks1–119 have complete closures,
matching build and no gaps/conflicts/correlation issues; terminal120 is unknown
at the diagnostic layer. The original generated qualification above is unchanged.

Nine supported steps and ten holds were observed. Eight steps reached their
explicit target next tick; one stayed. All19 decisions passed reconstructed
same-healer product checks, selected cells were plain/currently vacant, and no
repeated movement attempt or duplicate explicit contact destination was observed.
Contact holds did not exceed two per actor over the reviewed window. Ordinary
CPU peaked17.454643ms/100ms, below80%; this is an observed sample, not differential
CPU or gameplay benefit. Private112-cell/3,969-comparison bounds were not emitted
as live operation counters. One ordinary moveTo result at108 was null/unknown.

The known fallback boundary occurred at96: ranged2 had a healer at current range3,
but every healer had an opaque flag-fallback movement. No single current-hold
witness covered all healer outcomes, so ordinary approach remained possible.
At97, ranged2 was observed at healer range4; it was injured at98 while healers
approached it. This is outside admitted step/hold guarantees. No support proof
should be relaxed or pause allowance extended merely to hide that boundary.

Flag ownership was ours from39 and enemy at118. First friendly absence was104;
no enemy absence was observed through119. Keep this option off: local operation
and displacement were demonstrated, sustained formation and victory were not.
A longer game than a prior loss is not a matched counterfactual improvement.

One metadata/two selected log GETs returned200 within limits; no endpoint retry
or fallback. Ticket cancellation/helper exit were acknowledged. After independent
terminal confirmation,32 active pins were verified, only disposable config/build
were restored,32 inactive pins and official identity were verified, and Arena's
original source selection was restored. No extra match, worker, publication,
Git change or old stopped-budget reset occurred.

[Live review and evidence](/Users/zoltanka/.local/share/pain-and-gain-evidence/first-contact-approach-20261027-hv55orx6/live-trial-20261027/slot01/review.md).
