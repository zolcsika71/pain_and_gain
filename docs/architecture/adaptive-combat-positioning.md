# Adaptive combat positioning

**Disabled. Native testing remains on HOLD.** The 23 December comparison
examined one possible pause after a retreat. The switch
`adaptiveCombatPositioningExperiment` defaults to false. The ordinary profile
allows healer escort. All other experiments must be off. The candidate
uses the existing movement pass, engagement state and retreat scan.

Only a successful retreat request can start a check. On the following tick the
injured pure ranged unit must be at the requested destination and holding in
range. Record mobile melee contacts at five. On the very next observation,
consider only an ordinary approach from that same cell to a recorded melee
target now at four. Continuing its observed step must lead to an open plain
cell at three. A stationary or withdrawing target retains ordinary pursuit.
A gap, new ownership, reset or displacement invalidates the opportunity.

A functioning healer within two can retain range-three access even after one
step. The hold must survive the nominal reachable ranged volley at 11 per part
without healing credit. Mobile shooters reach four in this conservative model.
The old cell must be open and exposed to current fire. A spare exit must remain,
and every open plain step into range of the target must strictly add reachable
shooters. The local scan excludes occupied cells and earlier reservations.
It uses at most eight terrain reads plus one for the projected enemy step.
The planner never assumes a particular first step from `moveTo`.
`await-closing-melee` consumes the single opportunity. Next tick uses the
ordinary selector, including emergency retreat and re-engagement.
Current-position healing and attacks still run independently.

Run `node --test tests/unit/adaptive-combat-positioning.test.js` with Node
24.22.1. Generated continued pressure retained two shots and two heals while
avoiding one adjacent melee exposure and two ranged exposures. An unexpected
enemy stop cost one next-tick shot. On identical archived observations the
enabled comparison changed one approach in 233 and retained all 33 escapes.
The three retreat / approach / retreat order sequences became two when ignoring
intervening holds. This comparison restores recorded positions each tick.
At the changed decision the next recorded enemy positions still permit fire
from the hold tile. An ally occupies that tile a tick later. Longer trajectories,
survival benefit and Arena CPU remain unresolved. Keep the experiment disabled.

## Matched enemy responses

**HOLD for native testing.** No one-step choice met both requirements in
[this generated comparison](../../tests/unit/adaptive-combat-positioning.test.js).
The runtime and default-off switch are unchanged.

All five branches start with the same accepted retreat, observed arrival,
in-range hold and melee approach from range five to four. At the decision,
the actor at (10,10) cannot fire. The test compares staying and all eight
open neighbours, including newly exposed pursuit endpoints. It supplies
(10,9) for a successful ordinary return. After the first supplied displacement,
ordinary movement and tactics run on each observation. If a pursuit is issued
on the first follow-up, the test supplies a legal distance-reducing step
with least horizontal movement, breaking ties in scan order. Actual `moveTo`
displacement is unknown.

Each cell below gives shots, nominal outgoing damage, melee exposure and
ranged exposure over two subsequent observations. Each weapon has one active
part. Both policies retain two ranged heals with eight total nominal power.

| Enemy response | Hold once | Ordinary return |
| --- | --- | --- |
| Continued approach | 2 / 20 / 0 / 0 | 2 / 20 / 30 / 20 |
| Sudden stop | 1 / 10 / 0 / 10 | 2 / 20 / 0 / 20 |
| Withdrawal | 1 / 10 / 0 / 10 | 2 / 20 / 0 / 20 |
| Lateral movement | 1 / 10 / 0 / 10 | 2 / 20 / 0 / 20 |
| Stop then renew approach | 1 / 10 / 0 / 10 | 2 / 20 / 0 / 20 |

Shots count any enemy in range. Under pressure the hold avoids both the
return and a second retreat. In the other four cases it delays the return by
one tick. These are supplied geometric outcomes without combat resolution.

Only the three cells at y=9 can fire immediately after a stop. Each raises
the one-step reachable ranged envelope from 10 to 20 and encounters melee
under continued pressure. The diagonal (9,9) avoids immediate ranged fire
but loses a shot on withdrawal. The decisions must be identical before the
enemy responses diverge. Later observations cannot recover a missed shot.

The archived tick-52 decision shows the same conflict at different powers.
Of seven available positions including hold, only (44,48) and (45,48)
allow fire against a stationary line. Both raise reachable ranged exposure
from 66 to 198. These bounds describe potential exposure. The historical
successor permits fire from the hold cell, and ally occupancy diverges at
tick 54. No longer-term survival or native CPU conclusion follows.
