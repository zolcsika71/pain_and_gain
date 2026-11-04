import {planGroupTravelDetour, groupDetourLimits, supportedGroupStep} from './group-travel-detour.js';
// A small, temporary territory group. Inputs are validated by flag-raid.js.
// Nominal strength is an admission heuristic, never a damage/survival proof.
export const flagContestLimits = Object.freeze({ members: 4, assessments: 27,
    neighbours: 32, supportPairs: 192, withdrawalSubsets: 16, lifetime: 48, defenseTicks: 48, captureWait: 1, stalls: 3, cooldown: 5 });
const range = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
const cell = p => `${p.x},${p.y}`;
const has = (c, type) => c.body.some(p => p.type === type && p.hits > 0);
const pure = (c, type) => has(c, type) && !c.body.some(p =>
    ['attack', 'ranged_attack', 'heal'].includes(p.type) && p.type !== type);
const living = c => c.exists !== false && c.hits > 0;
const health = c => living(c) && c.hits >= c.hitsMax * 0.8 && has(c, 'move');
const order = (a, b) => a.id.localeCompare(b.id);
const own = f => f.my === true ? 'own' : f.my === false ? 'enemy' : 'neutral';
const localRoles = (group, isPure = pure) => group.length === 4 && isPure(group[0], 'heal') &&
    group.slice(1, 3).every(c => isPure(c, 'ranged_attack')) && isPure(group[3], 'attack');

export function validFlagContestState(s, previousTick, roster, flags, allowLocalGroup = false) {
    if (s == null) return true;
    if (s.localMixed !== undefined && s.localMixed !== true ||
        s.localMixed === true && (allowLocalGroup !== true || s.phase === 'active' && s.mode !== 'travel')) return false;
    if (s.phase === 'cooldown') return Number.isSafeInteger(s.until) && s.until > previousTick && s.until <= previousTick + 5 &&
        (s.stalledFlagId === undefined || flags.some(f => f.id === s.stalledFlagId)) &&
        (s.defendedFlagId === undefined || flags.some(f => f.id === s.defendedFlagId)) &&
        (s.ids === undefined || Array.isArray(s.ids) && s.ids.length === 4 && new Set(s.ids).size === 4 &&
            Array.from(s.ids).every(id => roster.includes(id)));
    if (!Number.isSafeInteger(s.started) || s.started < 1 || s.started > previousTick) return false;
    const budgetValid = s.defenseStarted === null ? s.arrivalWait === null ?
        previousTick - s.started < flagContestLimits.lifetime :
        s.arrivalWait === s.started + flagContestLimits.lifetime && s.arrivalWait === previousTick && s.owner !== 'own' :
        Number.isSafeInteger(s.defenseStarted) && s.defenseStarted >= s.started && s.defenseStarted <= previousTick &&
        s.defenseStarted <= s.started + flagContestLimits.lifetime + flagContestLimits.captureWait &&
        previousTick - s.defenseStarted < flagContestLimits.defenseTicks && s.arrivalWait === null && s.owner === 'own';
    return s.phase === 'active' && ['travel', 'contest', 'stage'].includes(s.mode) && flags.some(f => f.id === s.flagId) &&
        (s.mode !== 'stage' || s.started > 1 && s.defenseStarted === null && s.arrivalWait === null) &&
        Array.isArray(s.ids) && s.ids.length === 4 && new Set(s.ids).size === 4 &&
        Array.from(s.ids).every(id => roster.includes(id)) &&
        budgetValid &&
        Number.isInteger(s.stalls) && s.stalls >= 0 && s.stalls < flagContestLimits.stalls &&
        Number.isFinite(s.enemyHits) && s.enemyHits >= 0 && s.enemyHits <= 70000 &&
        ['own', 'enemy', 'neutral'].includes(s.owner);
}

export function planFlagContest(o, previous, previousFrame, { read, occupied, groupTravelDetour = false, localGroup = false }) {
    const work = { assessments: 0, neighbours: 0, supportPairs: 0, withdrawalSubsets: 0 };
    let localMixed = previous?.localMixed === true;
    const { tick, flags } = o;
    // Cooldown needs current income, not per-creep strength preparation.
    const income = [true, false].map(my => flags.filter(f => f.my === my).reduce((n, f) => n + f.scorePerTick, 0));
    const none = () => ({ state: null, moves: new Map(), diagnostic: null });
    const withdraw = reason => ({ state: { phase: 'cooldown', until: tick + flagContestLimits.cooldown,
        ...(reason === 'stalled' && previous?.phase === 'active' ? { stalledFlagId: previous.flagId } : {}),
        ...(reason === 'defense-deadline' && previous?.phase === 'active' ? { defendedFlagId: previous.flagId } : {}),
        ...(previous?.phase === 'active' ? { ids: previous.ids.slice() } : {}),
        ...(localMixed ? { localMixed: true } : {}) }, moves: new Map(),
        diagnostic: { phase: 'withdraw', reason, income, work, ...(localMixed ? { localMixed: true } : {}) } });
    if (localMixed && (!localGroup || !groupTravelDetour)) return withdraw('local-group-disabled');
    if (previous?.phase === 'cooldown' && tick < previous.until) return { state: { ...previous }, moves: new Map(),
        diagnostic: { phase: 'cooldown', reason: 'recovery', income, work, ...(localMixed ? { localMixed: true } : {}) } };
    const friends = o.myCreeps.filter(living), foes = o.enemies.filter(living);
    const parts = new Map([...friends, ...foes].map(c => {
        const counts = { attack: 0, ranged: 0, heal: 0, move: 0, nominalRole: null };
        for (const p of c.body) {
            const type = p.type;
            // Destroyed off-role combat parts still disqualify a pure role.
            if (type === 'attack' || type === 'ranged_attack' || type === 'heal')
                counts.nominalRole = counts.nominalRole === null || counts.nominalRole === type ? type : 'hybrid';
            if (p.hits > 0) switch (type) {
                case 'attack': counts.attack++; break;
                case 'ranged_attack': counts.ranged++; break;
                case 'heal': counts.heal++; break;
                case 'move': counts.move++; break;
            }
        }
        return [c.id, counts];
    }));
    const health = c => living(c) && c.hits >= c.hitsMax * 0.8 && parts.get(c.id).move > 0;
    const pure = (c, type) => {
        const counts = parts.get(c.id);
        return counts.nominalRole === type && counts[type === 'ranged_attack' ? 'ranged' : type] > 0;
    };
    const weapon = c => parts.get(c.id).attack || parts.get(c.id).ranged;
    const closedSupport = group => !friends.some(c => weapon(c) && range(c, group[0]) <= 3 && !group.includes(c));
    const modifiers = (my, captured = null) => {
        const n = type => flags.filter(f => (f === captured ? true : f.my) === my && f.effectType === type).length;
        return { attack: 1 - 0.2 * n('eff_attack_modifier'), ranged: 1 - 0.2 * n('eff_ranged_attack_modifier'),
            heal: 1 - 0.25 * n('eff_heal_modifier'), damage: 1 + 0.1 * n('eff_damage_taken_modifier') };
    };
    const me = modifiers(true), enemy = modifiers(false);
    const armed = foes.filter(weapon);
    // This is queried throughout admission and neighbour selection. Reduce in
    // place instead of allocating an enemy-distance array for every query.
    const margin = p => {
        let nearest = Infinity;
        for (const e of armed) {
            const body = parts.get(e.id);
            nearest = Math.min(nearest, range(p, e) - (body.ranged ? 3 : 1) - (body.move ? 1 : 0));
        }
        return nearest;
    };
    // A fresh quiet capture needs an ownership observation and scoring time.
    // This is an optimistic geometric lower bound, not a route guarantee.
    const captureFits = (flag, group) => {
        if (flag.my === true) return true;
        let closest = Infinity;
        for (const c of group) closest = Math.min(closest, range(c, flag));
        return tick + closest + 1 < 2000;
    };
    const atOwnedFlag = (flag, group) => flag.my === true && group.every(c => range(c, flag) <= 3) &&
        group.slice(1).every(c => range(c, group[0]) <= 3);
    const strength = (group, opposition, ownPower = me, foePower = enemy) => {
        const outgoing = group.slice(1).reduce((n, c) => n + parts.get(c.id).ranged * 10 * ownPower.ranged * foePower.damage, 0);
        const incoming = opposition.reduce((n, e) => n + (parts.get(e.id).attack * 30 * foePower.attack +
            parts.get(e.id).ranged * 10 * foePower.ranged) * ownPower.damage, 0);
        const healing = opposition.reduce((n, e) => n + parts.get(e.id).heal * 12 * foePower.heal, 0);
        return { strength: [outgoing, incoming, healing], favourable: outgoing > 1.25 * (incoming + healing) };
    };
    const assess = (flag, group, defending = false) => {
        work.assessments++;
        // Include reserve defenders and units that can threaten this group, not
        // just the unit standing on the objective. No distant allies are counted.
        // Defense covers the travel-pressure boundary (up to 11 cells), nearby
        // range-three support and one reserve step, before permitting contact.
        const memberRadius = defending || atOwnedFlag(flag, group) ? 15 : 6;
        const opposition = foes.filter(e => range(e, flag) <= 12 || group.some(c => range(c, e) <= memberRadius));
        const assessment = strength(group, opposition);
        assessment.opposition = opposition;
        return assessment;
    };
    const guarded = f => armed.some(e => range(e, f) <= 6);
    const ownsTerritory = flags.some(f => f.my === true);
    let flag, group, assessment, mode = 'contest', started = tick, stalls = 0, defenseStarted = null, arrivalWait = null;
    if (previous?.phase === 'active') {
        flag = flags.find(f => f.id === previous.flagId);
        group = previous.ids.map(id => friends.find(c => c.id === id));
        if (!group.every(c => c && health(c)) || !pure(group[0], 'heal') ||
            (localMixed ? !localRoles(group, pure) || previous.mode !== 'travel' : !group.slice(1).every(c => pure(c, 'ranged_attack'))))
            return withdraw('capability-or-health');
        if (localMixed && group.every(c => margin(c) >= 8) && !closedSupport(group)) {
            // Safe closure loss owns this observation's holds even when a stall
            // or strength check would also release. Urgent escape still wins.
            const released = withdraw('outside-support');
            released.moves = new Map(group.map(c => [c.id, null]));
            return released;
        }
        started = previous.started;
        mode = previous.mode;
        defenseStarted = previous.defenseStarted;
        arrivalWait = previous.arrivalWait;
        assessment = assess(flag, group, defenseStarted !== null);
        if (!assessment.favourable) return withdraw('unfavourable-strength');
        // Staging never enters pressure to earn contact admission. Require an
        // observed supported assembly before handing off, on the same clock.
        if (mode === 'stage') {
            if (group.some(c => margin(c) < 8)) return withdraw('travel-pressure');
            if (!guarded(flag)) mode = 'travel';
            else if (ownsTerritory && range(group[0], flag) <= 24 && group.slice(1).every(c => range(c, group[0]) <= 3))
                mode = 'contest';
        }
        // Only an established local defense may hand off before a flag guard
        // arrives. Ordinary travel keeps its original contact gate and buffer.
        const localDefense = defenseStarted !== null && atOwnedFlag(flag, group);
        if (!localMixed && mode === 'travel' && (ownsTerritory && guarded(flag) && range(group[0], flag) <= 24 ||
            localDefense && group.some(c => margin(c) < 8)))
            mode = 'contest';
        const progressed = group.some(c => { const p = previousFrame?.find(p => p.id === c.id); return p && range(c, p) > 0; }) ||
            assessment.opposition.reduce((n, e) => n + e.hits, 0) < previous.enemyHits || own(flag) !== previous.owner;
        // Holding a defended flag while an assessed force approaches is useful
        // work, bounded by the unchanged defense clock. Contact still stalls.
        const guarding = flag.my === true && group.slice(1).every(c => range(c, flag) <= 3) &&
            (!assessment.opposition.some(weapon) || localDefense && !guarded(flag));
        stalls = progressed || guarding ? 0 : previous.stalls + 1;
        if (stalls >= flagContestLimits.stalls) return withdraw('stalled');
    } else {
        // Reserve a small group before independent flag travel disperses it.
        // Quiet travel is allowed from tick one; contact retains its old gates.
        const healers = friends.filter(c => health(c) && pure(c, 'heal')).sort(order);
        const ranged = friends.filter(c => health(c) && pure(c, 'ranged_attack'));
        const defendedFlagId = previous?.phase === 'cooldown' ? previous.defendedFlagId : undefined;
        const choices = [], objectives = flags.filter(f => f.scorePerTick >= 4 &&
            (guarded(f) || f.my !== true || f.id === defendedFlagId && income[0] >= income[1]));
        // Explain failed ordinary three-ranged admission without retaining a
        // candidate trace or doing another assessment. Count its first failed
        // gate only; the optional mixed fallback has its own admission policy.
        const ordinaryRejections = {};
        const reject = reason => { ordinaryRejections[reason] = (ordinaryRejections[reason] ?? 0) + 1; };
        const collectChoices = (targets, assembledOnly = false) => {
            for (const f of targets) {
                const contact = guarded(f);
                const localDefense = !contact && f.my === true;
                if (contact ? !ownsTerritory : margin(f) < 8) { reject('target'); continue; }
                if (!healers.length) { reject('healer'); continue; }
                const capturedPower = !contact && f.my !== true ? [modifiers(true, f), modifiers(false, f)] : null;
                for (const h of healers) {
                    const quietRecovery = contact && tick > 1 && income[0] < income[1] && margin(h) >= 8;
                    if (contact && range(h, f) > 24 && !quietRecovery) { reject('recovery'); continue; }
                    // Deficit recovery may stage outside contact's local gates,
                    // with the quiet buffer and the existing bounded recruitment.
                    const recruitmentRange = !contact && tick > 1 || quietRecovery ? 24 : 8;
                    const recruits = ranged.filter(c => range(c, h) <= recruitmentRange).sort((a, b) => range(a, h) - range(b, h) || order(a, b));
                    let guns = recruits.slice(0, 3);
                    // Quiet deficit recovery must not let a pressured nearer gun
                    // hide a safe reserve. Contact keeps its original unassembled
                    // recovery scope; strength is assessed once for the chosen group.
                    const quietTravelRecovery = !contact && tick > 1 && income[0] < income[1];
                    if ((quietTravelRecovery || quietRecovery && guns.some(c => range(c, h) > 3)) &&
                        guns.some(c => margin(c) < 8)) {
                        const safe = recruits.filter(c => margin(c) >= 8).slice(0, 3);
                        if (safe.length === 3) guns = safe;
                    }
                    if (guns.length !== 3) { reject('recruitment'); continue; }
                    if (assembledOnly && guns.some(c => range(c, h) > 3)) { reject('support'); continue; }
                    const g = [h, ...guns];
                    const staging = contact && (range(h, f) > 24 || guns.some(c => range(c, h) > 8));
                    if (staging) {
                        // Assembly holds the healer. The later range-24 handoff
                        // must still fit the same clock, even with ideal steps.
                        const assembly = Math.max(0, ...guns.map(c => range(c, h) - 3));
                        const approach = Math.max(0, range(h, f) - 24);
                        if (assembly + approach > flagContestLimits.lifetime) { reject('clock'); continue; }
                    }
                    if (!contact && !captureFits(f, g)) { reject('clock'); continue; }
                    // Even perfect one-cell steps must bring every member within
                    // three cells before the fixed travel clock expires. This is
                    // only an optimistic bound, not a route or capture guarantee.
                    if (!contact && g.some(c => range(c, f) > flagContestLimits.lifetime + 3)) { reject('clock'); continue; }
                    if (!contact) {
                        // The healer holds until every gun is within range three.
                        // Assembly and healer travel spend the same fixed clock;
                        // even ideal one-cell steps cannot overlap these phases.
                        const assembly = Math.max(0, ...guns.map(c => range(c, h) - 3));
                        const travel = Math.max(0, range(h, f) - 3);
                        if (assembly + travel > flagContestLimits.lifetime) { reject('clock'); continue; }
                    }
                    // A completed defense may be admitted anew only from observed
                    // local support, after cooldown. It is not a distant return trip.
                    if (localDefense && !atOwnedFlag(f, g)) { reject('support'); continue; }
                    if (work.assessments >= flagContestLimits.assessments) { reject('work'); continue; }
                    const a = assess(f, g);
                    if (staging && !quietRecovery) { reject('recovery'); continue; }
                    if (staging && g.some(c => margin(c) < 8)) { reject('pressure'); continue; }
                    if (!a.favourable) { reject('strength'); continue; }
                    if (margin(h) < 1 || guns.some(c => range(c, h) > 3) && g.some(c => margin(c) < 8)) { reject('pressure'); continue; }
                    if (!contact && g.some(c => margin(c) < 8)) { reject('pressure'); continue; }
                    // Any quiet capture can weaken our army and lift an enemy
                    // penalty. Keep the same observed opposition and strict
                    // margin after that single ownership change as well.
                    if (capturedPower && !strength(g, a.opposition, ...capturedPower).favourable) { reject('capture-strength'); continue; }
                    choices.push({ flag: f, group: g, assessment: a, mode: staging ? 'stage' : contact ? 'contest' : 'travel',
                        localDefense,
                        swing: f.scorePerTick * (f.my === undefined ? 1 : 2), distance: range(h, f),
                        spread: Math.max(...guns.map(c => range(c, h))) });
                }
            }
        };
        collectChoices(objectives);
        if (!choices.length && localGroup && groupTravelDetour && tick > 1 && income[0] < income[1]) {
            // Keep original three-ranged/healer choices first. Local recovery
            // takes the complete already-supported weapon neighborhood instead
            // of importing a distant third ranged unit or stranding a follower.
            const groups = healers.map(h => {
                const guns = ranged.filter(c => range(c, h) <= 3).sort(order);
                const melee = friends.filter(c => health(c) && pure(c, 'attack') && range(c, h) <= 3).sort(order);
                const g = [h, ...guns, ...melee];
                if (guns.length !== 2 || melee.length !== 1 || !closedSupport(g) || g.some(c => margin(c) < 8)) return null;
                const thirdRange = ranged.reduce((nearest, c) => guns.includes(c) ? nearest : Math.min(nearest, range(c, h)), Infinity);
                return { group: g, assembly: thirdRange <= 24 ? thirdRange - 3 : null };
            }).filter(Boolean);
            for (const f of objectives) {
                if (f.my === true || guarded(f) || margin(f) < 8) continue;
                const capturedPower = [modifiers(true, f), modifiers(false, f)];
                for (const {group: g, assembly} of groups) {
                    // With two local guns, even the nearest possible third must
                    // assemble before healer travel. A feasible original trio
                    // keeps this fallback closed, including equality at48.
                    if (assembly !== null && assembly + Math.max(0, range(g[0], f) - 3) <= flagContestLimits.lifetime) continue;
                    if (!captureFits(f, g)) continue;
                    if (g.some(c => range(c, f) > flagContestLimits.lifetime + 3) ||
                        work.assessments >= flagContestLimits.assessments) continue;
                    // Existing ranged-only strength gives the melee member zero
                    // stand-off damage credit. No contact permission is added.
                    const a = assess(f, g);
                    if (!a.favourable || !strength(g, a.opposition, ...capturedPower).favourable) continue;
                    choices.push({flag: f, group: g, assessment: a, mode: 'travel', localMixed: true,
                        localDefense: false, swing: f.scorePerTick * (f.my === undefined ? 1 : 2),
                        distance: range(g[0], f), spread: Math.max(...g.slice(1).map(c => range(c, g[0])))});
                }
            }
        }
        // Recover small quiet objectives only after every original ranged or
        // local-group choice fails. Require current range-three support rather
        // than starting another assembly. Reuse strength and fixed clocks;
        // a three-point flag never grants new contact or defense admission.
        if (!choices.length && tick > 1 && income[0] < income[1]) {
            collectChoices(flags.filter(f => f.scorePerTick === 3 && f.my !== true && !guarded(f)), true);
        }
        choices.sort((a, b) => Number(a.localDefense) - Number(b.localDefense) ||
            (a.mode === 'stage') - (b.mode === 'stage') || (b.mode === 'contest') - (a.mode === 'contest') ||
            (a.mode === 'contest' ? b.swing - a.swing || a.distance - b.distance :
                a.spread - b.spread || a.distance - b.distance || b.swing - a.swing) ||
            order(a.flag, b.flag) || order(a.group[0], b.group[0]));
        if (!choices.length) return objectives.length ? { state: null, moves: new Map(),
            diagnostic: { phase: 'raid', reason: 'no-supported-advantage', income, work, ordinaryRejections } } : none();
        // After a stalled episode, try an already eligible alternative once.
        // Keep ordinary ranking within that set and retry the original if alone.
        const selected = previous?.phase === 'cooldown' && previous.stalledFlagId !== undefined ?
            choices.find(c => c.flag.id !== previous.stalledFlagId) ?? choices[0] : choices[0];
        ({ flag, group, assessment, mode, localMixed = false } = selected);
    }
    if (mode === 'contest' && group.some(c => range(c, flag) > 32)) return withdraw('objective-leash');
    const healer = group[0], guns = group.slice(1), assembled = guns.every(c => range(c, healer) <= 3);
    if (mode !== 'contest' && group.some(c => margin(c) < 8)) return withdraw('travel-pressure');
    if (guns.some(c => armed.some(e => parts.get(e.id).attack && range(c, e) <= 1 + (parts.get(e.id).move ? 1 : 0))))
        return withdraw('melee-contact');
    if (margin(healer) < 1 || !assembled && group.some(c => margin(c) < 8)) return withdraw('unsafe-assembly');
    // Only observed local arrival can hand travel over to a fixed defense budget.
    // A successful move proposal or a distant scout capture cannot renew travel.
    const arrived = assembled && group.every(c => range(c, flag) <= 3);
    if (defenseStarted !== null) {
        if (tick - defenseStarted >= flagContestLimits.defenseTicks) return withdraw('defense-deadline');
        if (flag.my !== true) return withdraw('territory-lost');
    } else if (arrived && flag.my === true) {
        defenseStarted = tick;
        arrivalWait = null;
    } else if (arrivalWait !== null) {
        return withdraw('capture-unconfirmed');
    } else if (tick - started >= flagContestLimits.lifetime) {
        if (tick !== started + flagContestLimits.lifetime || !arrived || !group.some(c => range(c, flag) === 0))
            return withdraw('deadline');
        // Capture can be visible one observation after standing on the flag.
        // Hold once; do not start defense until ownership is actually reported.
        arrivalWait = tick;
    }
    const guards = assessment.opposition.filter(e => weapon(e) && range(e, flag) <= 6)
        .sort((a, b) => range(a, healer) - range(b, healer) || order(a, b));
    const focus = guards[0] ?? flag;
    // A flag capture alone does not establish this mixed quartet's local
    // arrival. Keep its travel phase/helper until the actual defense handoff.
    const phase = arrivalWait !== null ? 'capture-pending' : !assembled ? 'assemble' : mode === 'stage' ||
        mode === 'travel' && (flag.my !== true || localMixed && defenseStarted === null) ? 'travel' :
        guards.length ? 'engage' : flag.my === true ? 'guard' : 'capture';
    const state = { phase: 'active', mode, flagId: flag.id, ids: group.map(c => c.id), started, defenseStarted, arrivalWait, stalls,
        enemyHits: assessment.opposition.reduce((n, e) => n + e.hits, 0), owner: own(flag),
        ...(localMixed ? { localMixed: true } : {}) };
    const diagnostic = { phase, reason: 'territory', flag: flags.indexOf(flag),
        budget: defenseStarted !== null ? 'defense' : arrivalWait !== null ? 'capture-confirmation' : 'travel',
        deadline: defenseStarted !== null ? defenseStarted + flagContestLimits.defenseTicks :
            arrivalWait !== null ? arrivalWait + flagContestLimits.captureWait : started + flagContestLimits.lifetime,
        members: group.map(c => o.creeps.indexOf(c)), income, strength: assessment.strength, work,
        ...(localMixed ? { localMixed: true } : {}) };
    let moves = new Map(group.map(c => [c.id, null]));
    const reserved = new Set();
    const detour = groupTravelDetour ? planGroupTravelDetour(o, {state, moves, diagnostic}, {read}) : null;
    if (detour) {
        diagnostic.detour = {status: detour.status, reason: detour.reason, work: detour.work};
        if (Object.entries(detour.work).some(([key, value]) => value > groupDetourLimits[key])) return withdraw('work-limit');
    }
    const supported = (actor, next) => {
        if (!assembled) return range(actor, healer) > 3 || range(next, healer) <= 3;
        return supportedGroupStep(actor, next, group, moves, work);
    };
    // Stage the healer first, then let guns follow only into observed vacancies.
    // The same pair proof covers every independent move/stay outcome.
    if (detour?.status === 'planned') {
        moves = detour.moves;
        work.neighbours = detour.work.neighbours;
        work.supportPairs = detour.work.supportPairs;
    } else for (const c of mode === 'stage' && assembled ? group : [...guns, healer]) {
        if (arrivalWait !== null || c.fatigue || c === healer && !assembled) continue;
        const target = !assembled ? healer : focus;
        const desired = !assembled ? 3 : c === healer ? guards.length ? 5 : 1 : guards.length ? 3 : flag.my === true ? 3 : 0;
        const current = Math.max(0, range(c, target) - desired);
        const currentManhattan = Math.abs(c.x - target.x) + Math.abs(c.y - target.y);
        if (!current) continue;
        let best = null;
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (dx || dy) {
            work.neighbours++;
            const p = { x: c.x + dx, y: c.y + dy }, distance = Math.max(0, range(p, target) - desired);
            const manhattan = Math.abs(p.x - target.x) + Math.abs(p.y - target.y);
            if (p.x < 0 || p.x > 99 || p.y < 0 || p.y > 99 || (distance > current || distance === current && manhattan >= currentManhattan) || occupied.has(cell(p)) || reserved.has(cell(p)) || read(p) !== 0) continue;
            if (!assembled || mode !== 'contest' ? margin(p) < 8 : c === healer ? margin(p) < 1 :
                armed.some(e => parts.get(e.id).attack && range(p, e) <= 1 + (parts.get(e.id).move ? 1 : 0))) continue;
            // Check the changing pair only; earlier pairs were already certified.
            if (!supported(c, p)) continue;
            if (!best || distance < best.distance || distance === best.distance && manhattan < best.manhattan) best = { p, distance, manhattan };
        }
        if (best) { moves.set(c.id, best.p); reserved.add(cell(best.p)); }
    }
    if (Object.entries(work).some(([key, value]) => value > flagContestLimits[key])) return withdraw('work-limit');
    return { state, moves, diagnostic };
}

// Filter existing independent escapes only. No alternative cells, queries or
// renewed episode: partial displacement is certified within the old cooldown.
export function supportFlagWithdrawal(o, contest, escapes, margin) {
    if (contest.state?.phase !== 'cooldown' || !contest.state.ids) return;
    const ids = contest.state.ids, group = ids.map(id => o.myCreeps.find(c => c.id === id));
    const release = () => { delete contest.state.ids; };
    if (!group.every(c => c && health(c) && !c.fatigue) || !pure(group[0], 'heal') ||
        (contest.state.localMixed === true ? !localRoles(group) : !group.slice(1).every(c => pure(c, 'ranged_attack'))) ||
        !group.slice(1).every(c => range(c, group[0]) <= 3)) return release();
    const current = group.map(margin), next = group.map(c => escapes.get(c.id) ?? c), after = next.map(margin);
    // Reuse the army's buffered-escape boundary. Below it, every actor keeps its
    // independent urgent escape. Current margin is not a survival prediction.
    if (current.some(n => n < 3) || current.every(n => n >= 8) || after.some((n, i) => n < current[i]) ||
        contest.diagnostic.work.supportPairs !== 0) return release();
    let best = null;
    for (let mask = 0; mask < flagContestLimits.withdrawalSubsets; mask++) {
        contest.diagnostic.work.withdrawalSubsets++;
        const proposed = group.map((c, i) => mask & (1 << i) ? next[i] : c);
        let supported = true;
        for (let i = 1; i < group.length; i++) for (const gun of [group[i], proposed[i]])
            for (const healer of [group[0], proposed[0]]) {
                contest.diagnostic.work.supportPairs++;
                if (range(gun, healer) > 3) supported = false;
            }
        const moving = proposed.filter((p, i) => cell(p) !== cell(group[i])).length;
        const gain = proposed.reduce((n, p, i) => n + (cell(p) !== cell(group[i]) ? after[i] - current[i] : 0), 0);
        // Do not replace independent movement with an all-hold deadlock or a
        // sideways-only formation shuffle. Equal choices retain stable mask order.
        if (supported && gain > 0 && (!best || moving > best.moving || moving === best.moving && gain > best.gain))
            best = { proposed, moving, gain };
    }
    if (!best) return release();
    contest.moves = new Map(group.map((c, i) => [c.id, cell(best.proposed[i]) === cell(c) ? null :
        { x: best.proposed[i].x, y: best.proposed[i].y }]));
    Object.assign(contest.diagnostic, { withdrawal: 'supported', withdrawalUntil: contest.state.until,
        members: group.map(c => o.creeps.indexOf(c)) });
}
