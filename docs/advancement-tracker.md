# Pain and Gain advancement tracker

Current administrative task (2026-12-19): [worktree consolidation](architecture/worktree-consolidation-2026-12-19.md).
The strategy decisions and proposed next tasks below retain their original scope;
this integration selects no new gameplay candidate and authorizes no native trial.


1 December 2026 · Season 4

## Finish lines

**Competitive goal.** Complete a personal sweep of the six human players from the 1 December Basic Fame series. One documented Season 4 Pain and Gain Basic Fame or Rating win counts per player across all code versions. System and Test matches are excluded.

**Arena access:** if “advance” means opening Pain and Gain (Advanced), the published rule requires Basic unlocked and an Advanced Key. The Season 4 announcement confirms seasonal components. The 1 December client panel confirms the Advanced Key recipe below.

## Milestones and execution

| Milestone | Status | Observable completion criterion |
|---|---|---|
| 1. Identify the progression rules | Personal sweep rule and roster defined. | Record the arena, season, roster, qualifying modes, and how opponent versions count. |
| 2. Build the starting scoreboard | Reconciled against retained records. The 1 December baseline was two verified wins across six players. | Record the qualifying mode, opponent version, and match ID for each verified win. |
| 3. Win the first outstanding matchup | Stock v55 earned verified Fame wins over (ฅ´ω`ฅ)喵~ and Golden Eagle on 3 December. The Golden Eagle v223 hold and DillyDally v39 scout diagnostic remain parked. | On a retained loss, identify a reproducible score swing and one feasible decision-time alternative. Verify the candidate in replay, then record a win in the target mode with opponent, version, match ID and build. |
| 4. Sweep the remaining opponents | DillyDally and felixnightshade are outstanding. | Repeat milestone 3 for each outstanding opponent. Keep a control from a previously won matchup when adjusting strategy. Close the sweep when all required rows have verified wins. |
| 5. Unlock and verify Advanced, if that is the intended level | The client confirmed the recipe on 1 December and 185 of 300 fragments on 3 December. Crafting and unlocking remain pending and can proceed independently of the sweep. | Earn the remaining components through Fame rewards, craft the Advanced Key, and verify Pain and Gain (Advanced) is selectable. If the client already shows it available, record completion immediately. |

## Personal Basic sweep scoreboard

Roster source is the completed 1 December Basic Fame series `replay-ref-015`. **Verified total is 4 of 6 as of 3 December.** The status reflects the available retained Fame and Rating records.

| Player | Sweep status | Qualifying win |
|---|---|---|
| ``(ฅ´ω`ฅ)喵~`` | Verified win | Fame, v75, `replay-ref-016` |
| Brac | Verified win | Fame, v24, `replay-ref-017` |
| ramdeif | Verified win | Fame, v9, `replay-ref-018` |
| DillyDally | no verified win found | |
| Golden Eagle | Verified win | Fame, v284, `replay-ref-019` |
| felixnightshade | no verified win found | |

### Golden Eagle v223 scout-hold closeout

The review covered command 66 through observation 100 of the Golden Eagle v223 Fame loss `replay-ref-020` on v55 (`377f7d8c`). At command 66, the full-health, unfatigued friendly `scout_1` was on friendly attack reduction B at `(31,67)` and issued a move to `(30,68)` toward heal reduction B. Observation 67 confirmed the move. Attack reduction B flipped from friendly at observation 76 to enemy at 77, and the friendly income rate fell from 9 to 6 points per tick. The same scout captured heal reduction B, confirmed at observation 90.

**Inconclusive. The 12-command hold is parked.** Stock reproduced a +152 cumulative flag-income margin across observations 66–100. The hold scored +126 to +252 across modeled enemy responses, losing 44 points from the delayed heal reduction B capture. With the other flags matching stock, it beat +152 only if attack reduction B stayed friendly through observation 84. The opposing scout's response to the occupied flag remains unknown. Durable receipt (local record) · Verified reproduction packet (local record)

### Next offline review — DillyDally v39 command 55

December 1 Fame loss `replay-ref-021`, v55 (`377f7d8c`). The retained `/log/100` response binds the map, pre-action observations and complete action diagnostics for commands 1–100 to the frozen build. Rendered replay frames cover ticks 0–200. Match metadata reports 1,431 ticks. Retained command log (local record)

At command 55, `scout_2` held at `(47,61)` after an incomplete staging search toward neutral attack reduction B. The search asked for a cell within eight of the flag, and the closest reachable cell in that command's matrix was 12 away. Stock put attack reduction B on backoff, then sent the scout toward enemy-owned vulnerability at command 56. This scout first confirmed friendly attack reduction B at observation 100, raising income from 4 to 7 points per tick.

Test a single legal progress step on an incomplete staging search before applying backoff. At 55 the scout was unfatigued with a functioning MOVE part. Southwest to `(46,62)` was plain, unoccupied and unreserved in the frozen search matrix, with safety margin 11 against the staging minimum of 8. It reduced Chebyshev distance from 16 to 15. Use only a strictly closer legal neighbor, breaking equal Chebyshev distances by remaining Manhattan distance. Continuing toward B forgoes the next command's vulnerability approach. Keep emergency movement and the existing capture-admission checks active.

**Offline pass criterion.** Confirm friendly attack reduction B by observation 99 and gain at least three points in cumulative flag-income margin through observation 100. Preserve the stock heal reduction B capture at observation 94 and the stock functioning combat-part counts through 100. The earlier capture is a test target.

### felixnightshade v23 command-73 closeout

**FAIL through observation 100.** In Fame match `replay-ref-022` on v55 (`377f7d8c`), releasing the unused staging claim moved the modeled Vulnerability capture from observation 87 to 85 and improved cumulative flag-income margin from −194 to −174. The stock planner then sent `scout_2` west toward attack reduction B. At observation 89 it was at `(45,53)`. Eleven remaining moves could take it at most to `x=56`, still 29 cells from ranged attack reduction B against a limit of 27. The rendered tick-131 capture is stock evidence only. Verified receipt (local record)

### Round 2 offline selection — melee retreat at command 408

The Fame loss to (ฅ´ω`ฅ)喵~ v6, match `replay-ref-023`, used frozen v55 (`377f7d8c`). Complete build-bound diagnostics cover commands 1–500. Rendered frames cover ticks 0–600, with tick 0 and ticks 501–600 available only as rendered frames. Metadata records 1,346 ticks. The last retained score was 7,707–5,470 in v55’s favor at tick 600. The terminal cause and final score are unknown. Match metadata (local record) · Last rendered segment (local record)

At command 408, unfatigued `melee_1` evaded west from `(63,48)` to `(62,48)`, landing at observation 409. Two enemy ranged units attacked it on command 409. By observation 410 it had lost 110 HP and one of its eight functioning ATTACK parts. Test one southeast step to `(64,49)`. It was plain, empty and unreserved, and kept the same minimum safety margin of 0 while cutting the number of enemies within move-plus-weapon reach from two to one. Keep `melee_4`’s reserved retreat step to `(64,48)`. The alternative may forgo `melee_1`’s command-410 attack, which removed one enemy ATTACK part in stock. Command diagnostics (local record) · Rendered exchange (local record)

**Offline pass criterion.** Replay observations 408–411. Retain all eight ATTACK parts on `melee_1` at observation 410, then beat stock’s friendly-minus-enemy functioning combat-part margin of −26 at 411 while preserving stock’s cumulative flag-income margin of +4. The team margin charges the alternative for any lost follow-up attack or damage redirected onto an ally.

## Historical opponent ledger

| Opponent | Evidence available | Challenge credit | Treatment |
|---|---|---|---|
| Geodafence v5 | Project README records a rated victory at tick 1624 | Unverified | First verified competitive win; retain as a regression reference. |
| Golden Eagle v247 | Basic Test defeats 6b080467… and 6b0804fe… | Unknown | Diagnostic losses. The ordinary flag-raid review is closed. |
| temik911 v207 | Diagnostic defeats include replay-ref-024 and replay-ref-025 | Unknown | The attack-reduction-A review closed without a feasible earlier recapture. |
| zGeneral v45 | Native baseline loss replay-ref-026; candidate diagnostic loss replay-ref-027 | Unknown | Command-164 guard passed offline; native qualification remains parked. |

The Geodafence v5 rated win is a verified competitive result outside this roster. The Test results remain diagnostic references.

## Historical crafting baseline

The 17 November crafting screenshot displays the **Basic Key** recipe and the following Season 4 inventory. The **Advanced Key** targets come from the published recipe. Earlier-season items are excluded. Today's counts may differ.

| Season 4 resource | 17 November | Published target | Historical shortfall |
|---|---:|---:|---:|
| Key fragments | 156 | 300 | 144 |
| Red upgrades | 3 | 10 | 7 |
| Green upgrades | 3 | 10 | 7 |
| Blue upgrades | 6 | 10 | 4 |

## 1 December crafting screenshot

The selected **Advanced Key** panel in the 1 December client confirms the recipe and inventory below. The **Create** button is disabled. Crafting and unlocking remain pending.

| Season 4 resource | Owned on 1 December | Required for Advanced Key | Remaining |
|---|---:|---:|---:|
| Key fragments | 156 | 300 | 144 |
| Red upgrades | 3 | 10 | 7 |
| Green upgrades | 3 | 10 | 7 |
| Blue upgrades | 6 | 10 | 4 |
| Dust | 400 | | |

The selected **Basic Key** panel shows `156 / 100` fragments, confirming a cost of **100 fragments**.

## 1 December Basic Fame series

Series `replay-ref-015` ran v55, build `377f7d8c333ff5e3b7bb0688d3ab7ee3f202ee6e38c95dcc3e47c83d9f5c88d4`, with No Fame Modifier. The client recorded **3 wins, 7 losses and 21 Fame Points**. The wins were System (`replay-ref-028`), Brac v24 (`replay-ref-017`) and ramdeif v9 (`replay-ref-018`). Official challenge credit remains unknown.

The client confirmed the claimed reward of **11 Season 4 Key Fragments, 1 Strike and 11 Aquamarine Paint**. The post-claim fragment count is **167 calculated** (156 + 11), with **133 calculated remaining** toward the 300-fragment Advanced Key requirement. The crafting snapshot above records the pre-claim inventory.

### Golden Eagle replay comparison

The four named Fame replays have complete, build-bound opening commands 1–100 in their cached `/log/100` responses. The frozen v55 loop reproduced the recorded decisions and calls in all four windows using the recorded terrain and scout steps. Only the opening windows were reviewed. Golden Eagle v247's ordinary flag-raid review stays closed.

| Opponent | Match ID | Observed decision and consequence |
|---|---|---|
| Golden Eagle v157 | `replay-ref-029` | Withdrew from neutral vulnerability at command 27 on strength, then admitted heal reduction A at 32. The quartet's ordinary steps at 28–31 already matched immediate admission toward A. |
| Golden Eagle v223 | `replay-ref-020` | Same withdrawal at 27 and admission at 32. Immediate admission at 28–31 also reproduced the ordinary steps. |
| Golden Eagle v295 | `replay-ref-030` | Withdrew from friendly vulnerability at 84 on strength, then used ordinary travel at 85–88 before readmitting the quartet toward heal reduction A at 89. At 85, `healer_3` stepped northwest from `(50,47)` to `(49,46)`. Observation 86 confirmed the step and the quartet's farthest member remained 42 cells from A. |
| Golden Eagle v302 | `replay-ref-031` | Withdrew from friendly vulnerability at 84 on strength, then used ordinary travel toward ranged reduction A at 85–88 before readmitting the quartet toward heal reduction B at 89. At 85, `ranged_3` stepped to `(47,48)` and `ranged_4` to `(49,48)`. Observation 86 confirmed both steps and the quartet's farthest member remained 42 cells from B. |

**Initial one-command check.** The variant kept the command-84 withdrawal and let the normal planner reassess admission on the first recovery observation. At command 85 the original `healer_3` and `ranged_3` through `ranged_5` were at full health, unfatigued, and assembled in both games. With only cooldown bypassed on that frame, the frozen loop chose A against v295 and B against v302 with nominal strength `[144, 0, 0]` in both cases. The scout targets and every action outside the quartet matched the recorded decisions. With all proposed moves landing and other actors following their recorded movements, the farthest quartet member was 41 cells from the new flag at modeled observation 86 in both games. Frozen contest planner (local record)

**INCONCLUSIVE through observation 89. Candidate parked.** Both arms started from the same command-85 state and carried their own positions and planner state through commands 85–88. With recorded opposing arrivals and scout steps supplied, the farthest-member Chebyshev distance went from 41 stock to 38 early against v295 and from 43 stock to 38 early against v302. Legal, uncontested friendly steps were modeled as landing. The healer support and emergency-movement checks passed. Both arms kept the 48-command limit, with deadline 133 early and 137 stock. The rule stayed inactive in the v157 and v223 neutral-withdrawal controls, preserving all stock actions, cooldown through command 31, and the command-32 admissions. Durable comparison receipt (local record) · Reproduction and retained evidence (local record)

Early admission changed `scout_2`'s search inputs at command 86 against v295 and command 87 against v302. The stock steps were `(46,50)` and `(54,47)`. Equally short legal alternatives on the changed inputs started at `(46,52)` and `(54,46)`, respectively. Those modeled alternatives kept the distance lead while changing the scout route. Reopen this comparison only if evidence resolves the scout's selected step on the changed search inputs and verifies both routes through observation 89.

## 2 December Basic Fame series

Series `replay-ref-032` ran verified v55 (`377f7d8c`) with No Fame Modifier. The client recorded **2 wins, 8 losses and 2 Fame Points**. The wins were System (`replay-ref-033`) and Bai Quan v7 (`replay-ref-034`). The personal sweep stood at **2 of 6** after this series.

The client confirmed the claimed level-1 reward of **9 Season 4 Key Fragments, 1 Dodge and 11 Bright Purple Paint**. The post-claim fragment total is **176 calculated** (167 + 9), with **124 calculated remaining** toward the 300-fragment Advanced Key requirement.

### DillyDally v39 scout candidate replay

Round 5 loss `replay-ref-035` ended at 1,541 ticks. The retained v55 command diagnostics cover **1–100**, and rendered frames cover **0–200**. This opening used different terrain from 1 December. At command 55, `scout_2` was at `(48,52)` and used a cached step toward attack reduction B. The 1 December incomplete-search decision was at `(47,61)`.

**Unexercised through command 100.** Frozen stock reproduced the logged decisions, actions and raid diagnostics. Enabled build `a0d575f9` issued the same actions. There were zero valid incomplete search reports. At the only withdrawal, command 28, both scout steps were cached and the withdrawal lacked the supported marker. Neither rule was eligible. At 61 both arms reproduced the `route-report-unavailable` stop with the same rejection witnesses. The native pathfinder payload is unavailable. The native diagnostic stays parked. Verified replay receipt (local record) · Reproduction and retained evidence (local record)

## 3 December Basic Fame series

Series `replay-ref-036` ran stock v55 (`377f7d8c`) with No Fame Modifier and finished with **5 wins, 5 losses and 5 Fame Points**. The wins were System (`replay-ref-037`), Obtruce v2 (`replay-ref-038`), (ฅ´ω`ฅ)喵~ v75 in round 3 (`replay-ref-016`), and Golden Eagle v284 in round 5 (`replay-ref-019`) and v153 in round 6 (`replay-ref-039`). The two Golden Eagle wins count once for the personal sweep.

The completed Fame screen displayed **9 Season 4 Key Fragments, 1 Strike and 10 Orange Paint** under “Your rewards.” It showed no **TAKE** button. After “Finish and leave,” the Inventory screen verified **185 Season 4 Key Fragments**, matching the prior calculated 176 plus the displayed 9. **115 fragments remain** toward the 300-fragment Advanced Key requirement. Inventory also showed **6 Strike** and **21 Orange Paint** in total. The individual credits from this series remain unverified without pre-series counts for those two items.

### Verified losses

Replay labels identify cases within these notes.

| Round | Opponent | Version | Match label | Evidence |
|---:|---|---|---|---|
| 4 | White | v10 | `replay-ref-040` | Match metadata (local record) |
| 7 | zGeneral | v22 | `replay-ref-041` | Match metadata (local record) |
| 8 | Odiodin | v57 | `replay-ref-042` | Match metadata (local record) |
| 9 | felixnightshade | v38 | `replay-ref-043` | Match metadata (local record) |
| 10 | Odiodin | v87 | `replay-ref-044` | Match metadata (local record) |

Round 9 was the only loss to an outstanding sweep opponent. DillyDally did not appear in the series. The personal sweep remains **4 of 6**, with DillyDally and felixnightshade outstanding.

### Round 9 replay review — felixnightshade v38

**Closed. Stock v55 retained.** Command diagnostics 1–100 (local record) · Rendered frames 1–100 (local record)

- **Command 47.** `scout_1` could safely wait briefly on ranged attack reduction B. The evidence did not establish that holding it would deny the later armed capture. The review closed without a hold replay.
- **Command 64.** Diverting `ranged_2` toward Vulnerability immediately took it outside healer coverage and off the heal reduction B raid. The modeled gain of 60 cumulative income-margin points depended on defenders vacating Vulnerability, other units following their recorded movements and the remaining flags retaining their recorded owners.
- **Commands 68–79.** At 76, `ranged_2` had a safe, healer-covered step toward Vulnerability. The flag’s safety margin was 5 against the required 8. From all three tested positions close enough to save a move, the command-79 selector recruited `ranged_3` instead. Command 79 was the first eligible assignment for `ranged_2`. Stock covered 13 cells in 13 moves, landed at frame 91 and secured ownership at frame 92. The review established no earlier capture or extra income attributable to `ranged_2`.

## Evidence

- [Rated victory in the project README](https://github.com/zolcsika71/pain_and_gain/blob/main/README.md#L15-L19)
- [Season 4 announcement](https://steamcommunity.com/app/1137320/allnews/)
- [Published Fame and crafting rules](https://steamdb.info/patchnotes/8363283/)
- The 17 November inventory screenshot records the earlier fragment total.
- [Competitive roadmap with December closeouts](competitive-milestones.md)
