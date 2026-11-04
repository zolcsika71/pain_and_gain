// Bounded flag ranking; caller supplies validated, currently eligible observations.
// Nominal pressure/retention estimates are not predicted engine outcomes.
export function selectEarlyFlag(actor, candidates, flags, friends, enemies, tick, team = null) {
    const distance = f => Math.max(Math.abs(actor.x - f.x), Math.abs(actor.y - f.y));
    if (!candidates.length) return {target: undefined, rows: [], work: {actors: 0, parts: 0, flags: 0,
        recaptureChecks: 0, groupMoveChecks: 0, baselineComparisons: 0, pressureFlags: 0, pressurePairs: 0, healingPairs: 0, pressureComparisons: 0, sharingChecks: 0, retainedChecks: 0}};
    const work = {actors: 0, parts: 0, flags: candidates.length, recaptureChecks: 0,
        groupMoveChecks: 0, baselineComparisons: 0, pressureFlags: 0, pressurePairs: 0, healingPairs: 0, pressureComparisons: 0, sharingChecks: 0, retainedChecks: 0};
    const noncombatCapturers = [], ownUnits = [], enemyUnits = [];
    const capacities = (units, my) => {
        const base = {eff_attack_modifier: 0, eff_ranged_attack_modifier: 0, eff_heal_modifier: 0};
        for (const c of units) {
            work.actors++;
            let mobile = false, armed = false;
            const powers = {melee: 0, ranged: 0, heal: 0};
            for (const p of c.body) {
                work.parts++;
                if (p.hits <= 0 || c.hits <= 0 || c.exists === false) continue;
                if (p.type === 'attack') { base.eff_attack_modifier += 30; powers.melee += 30; }
                if (p.type === 'ranged_attack') { base.eff_ranged_attack_modifier += 10; powers.ranged += 10; }
                if (p.type === 'heal') { base.eff_heal_modifier += 12; powers.heal += 12; }
                if (p.type === 'move') mobile = true;
                if (p.type === 'attack' || p.type === 'ranged_attack') armed = true;
            }
            (my ? ownUnits : enemyUnits).push({c, ...powers, mobile});
            if (!my && mobile && !armed) noncombatCapturers.push(c);
        }
        const loss = type => type === 'eff_heal_modifier' ? 0.25 : 0.2;
        const current = Object.entries(base).reduce((n, [type, value]) => n + value *
            (1 - loss(type) * flags.filter(f => f.my === my && f.effectType === type).length), 0);
        return {base, current, loss};
    };
    const own = capacities(friends, true), enemy = capacities(enemies, false);
    const nearest = Math.min(...candidates.map(distance));
    // Explicit hypotheses, not calibrated travel time or a match-score model:
    // at most two extra Chebyshev cells, evaluated over one existing48-tick episode.
    const horizon = Math.min(48, 2000 - tick);
    const rows = candidates.filter(f => distance(f) <= nearest + 2).map(f => {
        const vulnerability = f.effectType === 'eff_damage_taken_modifier';
        const ownLoss = vulnerability ? 0 : own.base[f.effectType] * own.loss(f.effectType);
        const enemyRelief = f.my === false && !vulnerability ? enemy.base[f.effectType] * enemy.loss(f.effectType) : 0;
        const ownFactor = vulnerability ? 1 / 1.1 : own.current ? 1 - ownLoss / own.current : 1;
        const reliefFactor = f.my !== false ? 1 : vulnerability ? 1 / 1.1 : enemy.current ? 1 / (1 + enemyRelief / enemy.current) : 1;
        // Existing capture admission races armed enemies only. A mobile scout
        // or healer can still take a flag: discount that opportunity using its
        // optimistic direct arrival bound, never an assumed future retreat.
        let recaptureHorizon = horizon;
        for (const e of noncombatCapturers) {
            work.recaptureChecks++;
            recaptureHorizon = Math.min(recaptureHorizon, Math.max(Math.abs(e.x - f.x), Math.abs(e.y - f.y)));
        }
        const availableTicks = Math.max(0, recaptureHorizon - distance(f) - 1);
        const nominalIncomeSwing = availableTicks * f.scorePerTick * (f.my === false ? 2 : 1);
        return {flag: f, distance: distance(f), ownLoss, enemyRelief, ownFactor, reliefFactor,
            recaptureHorizon, availableTicks, nominalIncomeSwing, utility: nominalIncomeSwing * ownFactor * reliefFactor};
    });
    rows.sort((a, b) => b.utility - a.utility || a.distance - b.distance || b.flag.scorePerTick - a.flag.scorePerTick || a.flag.id.localeCompare(b.flag.id));
    const retained = team?.retainedTarget && candidates.find(f => {
        work.retainedChecks++; return f === team.retainedTarget;
    });
    let target = retained || rows[0].flag, deferredGroupFlag = null;
    const rankingPool = retained ? candidates.filter(f => { work.retainedChecks++; return f !== retained; }) : candidates;
    let baseline;
    const nearestSafe = () => baseline ??= rankingPool.length ? rankingPool.reduce((best, f) => {
        work.baselineComparisons++;
        const order = distance(f) - distance(best) || best.scorePerTick - f.scorePerTick || f.id.localeCompare(best.id);
        return order < 0 ? f : best;
    }) : retained;
    const group = team?.state;
    if (!retained && group?.phase === 'active' && group.stalls === 0 && group.flagId === target.id &&
        Array.isArray(group.ids) && group.ids.length === 4 && team.moves instanceof Map &&
        group.ids.some(id => { work.groupMoveChecks++; return !!team.moves.get(id); })) {
        // A plan is not arrival. Merely decline the value-based detour and use
        // the original nearest-safe choice; never exclude or reserve the flag.
        // A failed observation, release or all-held final map removes this hint.
        const baseline = nearestSafe();
        if (baseline.id !== target.id) { deferredGroupFlag = target.id; target = baseline; }
    }
    let pressureRejectedFlag = null;
    const fallback = nearestSafe();
    if (target.id !== fallback.id) {
        // Hypothetical ownership changes only: do not predict capture, issued
        // healing, or opponent movement. Include one possible enemy MOVE step.
        const modifiers = choice => {
            const m = {heal: 1, damage: 1, melee: 1, ranged: 1};
            for (const f of flags) {
                work.pressureFlags++;
                const mine = f.my === true || f.id === choice.id;
                const theirs = f.my === false && f.id !== choice.id;
                if (mine && f.effectType === 'eff_heal_modifier') m.heal -= 0.25;
                if (mine && f.effectType === 'eff_damage_taken_modifier') m.damage += 0.1;
                if (theirs && f.effectType === 'eff_attack_modifier') m.melee -= 0.2;
                if (theirs && f.effectType === 'eff_ranged_attack_modifier') m.ranged -= 0.2;
            }
            return m;
        };
        const before = modifiers(fallback), after = modifiers(target);
        const range = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
        const live = u => u.c.hits > 0 && u.c.exists !== false;
        const uses = ownUnits.map(() => 0);
        const pressure = ownUnits.map(u => {
            let melee = 0, ranged = 0, healing = 0;
            for (const e of enemyUnits) {
                work.pressurePairs++;
                if (!live(u) || !live(e)) continue;
                const d = range(u.c, e.c), step = e.mobile ? 1 : 0;
                if (d <= 1 + step) melee += e.melee;
                if (d <= 3 + step) ranged += e.ranged;
            }
            for (const [i, h] of ownUnits.entries()) {
                work.healingPairs++;
                if (!live(u) || !live(h) || !h.heal) continue;
                const d = range(u.c, h.c);
                if (d > 3) continue;
                healing += h.heal * (d <= 1 ? 1 : 1 / 3);
                if (melee + ranged > 0) uses[i]++;
            }
            return {melee, ranged, healing};
        });
        let shared = false;
        for (const n of uses) { work.sharingChecks++; if (n > 1) shared = true; }
        let worsens = false, improves = false;
        for (const p of pressure) {
            work.pressureComparisons++;
            const incoming = m => (p.melee * m.melee + p.ranged * m.ranged) * m.damage;
            const a = incoming(before), b = incoming(after);
            const difference = Math.max(0, b - p.healing * after.heal) - Math.max(0, a - p.healing * before.heal);
            // Local healing is an upper bound, not an allocation. If multiple
            // pressured actors share healers, do not spend that capacity twice
            // to justify reduced healing or increased damage exposure.
            if (difference > 1e-9 ||
                shared && b > 0 && p.healing > 0 && (after.heal < before.heal || b > a + 1e-9)) worsens = true;
            if (retained && (difference < -1e-9 ||
                shared && a > 0 && p.healing > 0 && (before.heal < after.heal || a > b + 1e-9))) improves = true;
        }
        // A cached route changes only for a dominating pressure alternative,
        // not for value/timing churn or a trade of one pressured unit for another.
        if (worsens && (!retained || !improves)) { pressureRejectedFlag = target.id; target = fallback; }
    }
    return {target, rows, work, deferredGroupFlag, pressureRejectedFlag};
}

