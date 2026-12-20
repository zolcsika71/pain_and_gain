# ADR 0003: Evaluate replay-informed strategy proposals

Status: Proposed strategy evaluation. The original combat-positioning and narrow engagement-boundary changes were committed separately; range-six retention was not exercised live, and the user accepted that residual uncertainty for the checkpoint. A focused reactive healer-positioning rule is implemented and its approach into healing range was observed in a build-identified replay. A bounded, disabled-by-default one-scout flag-allocation experiment and a separate pre-injury one-healer escort experiment are implemented. Live replays exercised the original escort policy, but did not establish healing effectiveness or strategic benefit. A narrower continuation rule for distant unrelated injuries is prepared with synthetic coverage and remains live-unvalidated.

The flag-allocation implementation is a disabled experimental checkpoint. Replay `replay-ref-104` identified the enabled build and showed no available-console errors, but did not confirm an allocation command, its target, or a strategic benefit. Its enabled live-behavior verdict remains inconclusive; the user accepted that limitation for this checkpoint.

## Context

Four validated response chunks from replays `replay-ref-005` (ticks 1–105) and `replay-ref-006` (ticks 1–139) were reviewed with their explicitly associated, checksum-validated maps. The maps share ScoreFlag objects but differ at 1,785 terrain cells. [The review report](../architecture/replay-review-2026-09-27.md) preserves response fingerprints, observed positions and health, coverage, and limitations before managed JSONL cleanup. Snapshots precede actions and do not establish the exact code revision or action causality.

## Proposed evaluation order

1. **Healer support positioning — reactive rule implemented; pre-injury escort active, benefit unverified.** Damaged `pg_player1_melee_1` is four or more tiles from every functioning healer at older-replay ticks 47–52 and newer-replay ticks 113–114, outside ranged-heal distance three. A build-identified later replay has an injured `pg_player1_melee_4` four or five tiles from all three pure healers at tick 46. The reactive rule makes pure healers approach the nearest living damaged ally at range four or five, hold when one is within three and none is farther within five, and otherwise use the first flag. The separate escort experiment may retain one healthy pure healer with one healthy engaging pure melee ally for up to 12 ticks, holding within range two and approaching at range three to five. Any injury blocks acquisition. Once assigned, either partner's injury or another injured friendly within five tiles of the healer returns it to reactive movement; a more distant unrelated injury alone does not. Mixed-role creeps retain combat movement; healing-action selection is unchanged. Replay `replay-ref-105` motivates the experiment, while later live evidence motivates the refined release boundary; neither proves earlier movement would prevent damage or improve an outcome. Test support-range availability and friendly survival without unacceptable healer exposure or flag loss; local selector tests and counterfactual objectives alone are insufficient.
2. **Stable local combat targets — narrow rule implemented.** Newer-replay `pg_player1_ranged_5` moves between (49,48), (50,47), and (49,48) at ticks 113–115 while enemy range crosses the five-tile cutoff. The committed rule keeps the previous living target for one tick at range six only when no enemy is within five; range seven, a second outside tick, target loss, or weapon loss releases it. Normal nearest-target selection inside five tiles remains unchanged. This can remove one approach/flag/approach decision cycle in a same-target range-5 → 6 → 5 scenario, but the old capture is no longer available for full re-evaluation, congestion may explain the observed step, and issued commands were not logged. Compare actual range-three access, target switches, CPU cost, and outcomes in new code-provenance matches before claiming a benefit.
3. **Post-capture flag allocation — optional experiment, default off.** At tick 100 both earlier replays still select an already owned first flag while other flags are neutral or enemy-owned. Build-identified replay `replay-ref-106` independently shows first-flag selection through tick 159 after ownership at tick 39, with six other flags never ours. The local experiment may send one full-health MOVE-only scout to a neutral attack-reduction flag only with a nearby combat defender, no local threat, a complete bounded route, and a five-step estimated lead over enemies. It ends on capture, danger, invalidation, or timeout, without chaining; combat and healer movement remain unchanged. A captured attack-reduction flag adds three points per tick but imposes a 20% army-wide melee penalty while held, even after the scout returns. Compare enabled and disabled builds on flag uptime, net score, first-flag retention, casualties, and outcomes across matches; capture alone is not improvement. [Policy and limitations](../architecture/combat-positioning-validation.md#one-scout-flag-allocation-experiment--2026-09-28).

## Consequences

These are evidence-backed hypotheses, not established strategic improvements. Their order reflects the immediate observed loss of heal access, then possible movement switching, then a scoring tradeoff. The pure-healer rule is implemented, not a verified strategic improvement. Replay `replay-ref-107` identifies the prior build and shows a single tick of healer separation. New build-identified replay `replay-ref-106` shows a pure healer move from range five to range two of an injured ally over ticks 117–120, while moving farther from the first flag; this supports live execution of the positioning rule but does not log commands or attribute a healing action. The user's earlier checkpoint acceptance of unexercised range-six retention did not establish strategic benefit or waive validation for this new candidate.

## First-loss review amendment — 2026-11-30

### Decision

Close the Golden Eagle v247 first-loss review. Leave the command-44 melee
movement proposal unimplemented. Keep the separate heal-part protection
experiment parked and off by default in the retained trial integration.

### Rationale

The paired offline review reproduced 2,670 ordered attempts. Both first-loss
windows were complete, with losses between command 46 and observation 47. In
off match `replay-ref-108`, the modeled step saved `melee_4` HP but
left it with zero functioning ATTACK parts at command 46. In enabled match
`replay-ref-109`, the extra 90 melee damage from `melee_3` at
command 46 was a conditional replay projection with recorded enemy movement and
inferred hostile attacks. One legal hostile step erased that gain. The review
demonstrated no recurring next-command attack or healing benefit.
First-loss review receipt (local record)

All 248 accepted heals in the enabled capture retained their original targets.
The guard review accounted for every keep across commands 1–136. Native heal
redirect execution and its effects remain unverified.
Heal-part protection guard receipt (local record)

### Consequences

The command-44 proposal adds no runtime movement branch. Heal-part protection
stays available in the retained experimental build with
`healPartProtectionEnabled = false` by default. This amendment closes these
two reviews and leaves the earlier proposals and their evidence limits in place.
No follow-up experiment is assigned.
[Architecture status](../architecture/project-layout.md#closed-first-loss-review)
