# Early outer rally — inactive candidate, 2026-10-27

Status: `outerRallyExperiment = false`. This is an alternative global fallback
objective, exclusive of the opening, two-wing and other movement experiments
except the separately default-off [supported local contact option](first-contact-approach-2026-10-27.md)
and its [owned-rally healer](rally-healer-support-2026-10-27.md) and
[ranged-screen compositions](ranged-screen-2026-10-27.md);
healer escort keeps its existing setting and behavior. No opponent name, ID,
version, fixed map coordinate or retained-match input enters the runtime policy.

## Selection and ownership

`src/strategy/outer-rally.js` selects once at tick1 from the complete14-member
friendly observation, at most14 enemies and seven neutral flags. It requires12
combat/healing members and observed enemy weapons. It excludes the vulnerability
flag and considers only the rules' attack/ranged/heal reduction flags with their
exact scoring rates. Require the nearest enemy weapon's geometric distance to
exceed the farthest friendly combat member's distance by at least8 cells, and
that enemy distance itself to exceed8.

Among eligible flags, minimize the whole-army geometric travel estimate, then
nominal lost attack/healing capacity per income tick, then maximize arrival
advantage. Equal best scores decline; IDs and array order do not decide a target.
The debit proxy follows the rules'20% attack/ranged or25% healing penalty and
current functioning parts. This is neither terrain arrival proof nor a combat
utility model: walls, fatigue, moving enemies and concentrated fire can defeat it.

The objective is pinned through travel and own capture. It does not chain new
captures or stack new penalties. Enemy ownership, changed effect/score binding,
missing flags, observation gaps or unavailable inputs terminate the attempt;
ordinary first-flag fallback resumes. Strict match rewind clears the private
loop state. It does not reassign production squads or command individual actors.

The loop passes the selected flag to existing fallback movement and logging.
Combat, retreat, healing/rejoin, escort and ordinary reservations still run in
their original order and can override travel. There is **no new movement owner,
path query, CostMatrix, action pass or tactical selector**. Native `moveTo` is
still navigation, not proof that the group remains supported or arrives. Existing
`selectedFlagId`, decisions/attempts and later snapshots establish actual behavior.

## Why this alternative

The immediately preceding live pincer correction removed a field-access defect:
spreading Arena objects could lose inherited `body` and position properties.
Explicit projections pass both inherited-field regressions and the actual live
assembly→approach transition. Its first corrected match then released safely on
an unavailable approach route at40 and lost at68; no live flank phase occurred.
That observation supports testing another objective, not loosening occupancy,
support or incomplete-route checks to force a pincer through an obstacle.

Earlier centre-first losses exposed fighting-force separation and scout costs.
An outer rally is a general territory/concentration hypothesis. It does not claim
that changing a flag goal fixes ordinary formation, focus fire or all opponents.
The two-wing controller and its original generated/failed live evidence remain.

## Verification and live scope

Eight generated checks cover inactive compatibility, arrival advantage, rotated/
renamed/reordered geometry, target persistence/capture/loss, invalid observations,
no useful advantage, actual-loop fallback selection and configuration rejection
before opening routes. The transport changes only actual configuration and
observations; no proposal or objective policy is substituted.

**537 affected generated checks across34 files pass**, including the35 two-wing
runtime checks with the new inherited-field regressions. Build generation/check,
`npm run check` and the new module's syntax pass. No `npm test` or historical
payload suite is used. The accepted generated results establish no Arena victory,
formation quality or CPU benefit.

Inactive composite build:
`deaed33c74190a24b594d2f9cead6748ebc89ae6a5d6d5f6e56f56e8bca40941`.
The separately pinned outer-rally trial build is
`717988c4c1409e19abc2222d5e656e427478fd2f9c6dec03207cf07cffad3832`.
It enables only this experiment, with escort unchanged. A subsequent first trial
reported defeat at104 in the platform UI, replay `6ae0a7a791848cad25eaa134`.
The evidence helper returned `authentication-failed` after0.176s, before an
identity or match-data request was recorded. Its generic failure does not prove
an HTTP rejection or identify the lower-level Steam/native cause. No metadata,
logs or complete diagnostic window was accepted from that failed attempt; its
receipt remains unchanged.

After the user recovered both applications, one separately recorded recovery
used the documented qualified Node24.19.0 and the newly started Steam/Arena
session. Authentication and exact opponent/code metadata checks passed; both
selected log responses matched the enabled build. The reader extracted all103
required ticks1–103 with complete closures and no gaps/conflicts/correlation
issues. Independent metadata confirms defeat104 (own player2, winner0). Tick104
remains the predeclared unknown terminal diagnostic boundary. The combination of
session and interpreter changes does not isolate the original authentication
cause. No endpoint retry, fallback or additional PLAY occurred in recovery;
ticket release and helper exit were acknowledged.

The flag was first observed owned at39. All fourteen friends remained present
through88; no enemy was missing through103. The combat group converged before
contact but ordinary approaches did not maintain a coordinated battle line.
Overlapping healer choices against the same observed deficit are documented,
without equating nominal allocations with resolved healing. Existing rejected
greedy/joint healing benchmarks remain rejected; the observation does not promote
them. Ordinary CPU peaked9.230718ms/100ms; no80% sample. Two moveTo calls had null
results (90/95): schema-valid, numeric outcome unknown. These are evidence limits,
not missing attempts or a victory.

The disposable source was restored to the exact inactive pins after the initial
terminal UI confirmation. Arena later recovered, and the original source
selection was restored and reconfirmed after recovery. Steam UI capture remained
unavailable through computer control, although the user confirmed both apps
visible and the bounded transport subsequently authenticated the exact account.
OS authentication was not bypassed. The stopped round's unused start remains
unused; no unchanged-code replay was launched.

The later supported-contact integration qualifies a separate inactive composite
and its own generated evidence. It changes neither this original trial's pinned
build nor its defeat. No old manifest, trial workspace or result was rewritten.

The current user authorized corrections and iterative live tests to defeat
zGeneral v37. Each revision uses a fresh exact manifest, at most two serial starts,
existing admission controls, independently verified opponent/code/build and
retained original failures. The old stopped comparison budgets remain closed.
A runtime/evidence/safety failure ends that round before a changed-code round.
No publication, worker, credential retention, cleanup or arbitrary historical
payload access is included.

For the new rounds, predeclared review is ticks1 through `min(150,T-1)` for an
independently finished T-tick game, using at most two selected opening log chunks
of8MiB each and one metadata response. Missing terminal tickT remains explicitly
unknown; no record is fabricated. Interior gaps/closures still fail. This does
not amend or relabel the earlier trial's rejected1–68 request. Whole-game outcome
comes from independent terminal metadata; early-window analysis does not explain
unreviewed late play. Any complete CPU sample reaching80% of its limit stops the
round. Source stays frozen until terminal confirmation.

Records, exact source pins, command results and per-slot evidence:
`/Users/zoltanka/.local/share/pain-and-gain-evidence/two-wing-live-correction-20261027-124f3kyb/`.
The composite includes pre-existing unpublished runtime prerequisites; its task
patch is against the saved before-state, not a publication-isolated Git tree.

## Rollback

Original checkout switches remain off. Trial source is disposable and separate.
After independently proving terminal completion, verify its active file/mode
pins; restore only its config/build to the revision's inactive pins and verify
that revision's official identity. Stop on unexpected drift. Restore the exact
freshly captured original Arena source selection before finishing when UI control
is available. Preserve evidence/workspaces; do not reset Git, overwrite older
integration snapshots or clear holds/leases. Display wake is permitted; OS
unlocking/authentication is never bypassed.
