// Offline, partial public-record checks. No source registration or native acceptance.
// Callers must separately qualify source, map, admission, tactics and full raid audit.
const range = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
const point = p => p && Number.isInteger(p.x) && Number.isInteger(p.y) && p.x >= 0 && p.y >= 0 && p.x < 100 && p.y < 100;
const part = (c, k) => c.activeBodyParts?.[k] ?? 0;
const cell = c => `${c.x},${c.y}`;
const live = c => c.hits > 0;
const needsSupport = c => c.hits < c.hitsMax || part(c, 'attack') || part(c, 'ranged_attack');
const bounds = {
    assemble: {cells: 1600, terrainReads: 1600, threatChecks: 22400, nodes: 3200, edges: 25600, routeNeighbours: 24, neighbours: 32, supportPairs: 192},
    approach: {neighbours: 40, supportPairs: 256, cells: 49, nodes: 49, edges: 392},
    withdraw: {neighbours: 40, supportPairs: 256, cells: 0, nodes: 0, edges: 0},
    finished: {neighbours: 0, supportPairs: 0, cells: 0, nodes: 0, edges: 0},
};

export function auditAssaultRecords({buildId, frames}) {
    if (!/^[a-f0-9]{64}$/.test(buildId) || !Array.isArray(frames) || !frames.length || frames.length > 2000) throw new Error('assault-input');
    const issues = [], observed = [], gaps = [];
    let previous = null, previousTick = 0, spent = false;
    const problem = (tick, code) => issues.push({tick, code});
    for (const {state: z, records} of frames) {
        const tick = z?.tick;
        if (!Number.isInteger(tick) || tick <= previousTick || tick > 2000) throw new Error('assault-tick-order');
        const consecutive = tick === previousTick + 1;
        if (!consecutive) gaps.push([previousTick + 1, tick - 1]);
        const a = z.flagRaid?.assault;
        try {
            const need = (condition, code) => { if (!condition) throw new Error(code); };
            need(z.type === 'game-state' && z.phase === 'before-actions' && z.buildId === buildId &&
                Array.isArray(records) && records.length <= 512 && records.every(r => r.buildId === buildId && r.tick === tick), 'record-identity');
            if (!a) {
                need(!consecutive || !previous || previous.phase === 'finished', 'assault-marker-lost');
                previous = null; previousTick = tick; continue;
            }
            const cs = z.creeps;
            need(Array.isArray(cs) && cs.length <= 28 && new Set(cs.map(c => c.id)).size === cs.length &&
                cs.every(c => typeof c.id === 'string' && typeof c.my === 'boolean' && point(c) && Number.isFinite(c.hits) &&
                    Number.isFinite(c.hitsMax) && c.hitsMax > 0 && c.hits >= 0 && c.hits <= c.hitsMax &&
                    Number.isInteger(c.fatigue) && c.fatigue >= 0 && c.activeBodyParts &&
                    Object.values(c.activeBodyParts).every(n => Number.isInteger(n) && n >= 0 && n <= 50)), 'creep-shape');
            need(['active', 'withdraw', 'finished'].includes(a.phase) && typeof a.reason === 'string', 'assault-phase');
            need(z.flagRaid.phase === 'active', 'raid-ownership-phase');
            const mode = a.phase === 'active' ? a.reason : a.phase, caps = bounds[mode];
            need(caps && a.work && Object.keys(a.work).length === Object.keys(caps).length &&
                Object.entries(caps).every(([k, cap]) => Number.isInteger(a.work[k]) && a.work[k] >= 0 && a.work[k] <= cap), 'assault-work');
            need(Array.isArray(a.members), 'assault-members');
            if (a.phase === 'finished') {
                need(a.members.length === 0 && a.deadline === null && a.fallback === 'raid-evasion', 'terminal-shape');
                if (consecutive && previous?.phase === 'withdraw') {
                    need(a.reason !== 'withdrawal-deadline' || tick === previous.deadline, 'withdrawal-expiry');
                }
                spent = true; observed.push({tick, phase: 'finished', reason: a.reason});
                previous = {...a, ids: []}; previousTick = tick; continue;
            }
            need(!spent, 'assault-rearmed');
            need(a.members.length === 5 && new Set(a.members).size === 5 &&
                a.members.every(i => Number.isInteger(i) && i >= 0 && i < cs.length), 'assault-members');
            const group = a.members.map(i => cs[i]), h = group[0], ids = group.map(c => c.id), foes = cs.filter(c => !c.my && live(c));
            need(group.every(c => c.my && live(c)) && part(h, 'heal') > 0 && !part(h, 'attack') && !part(h, 'ranged_attack') &&
                group.slice(1).every(c => !part(c, 'heal') && !part(c, 'ranged_attack')), 'current-roles');
            need(a.fallback === null && Number.isInteger(a.deadline) && a.deadline > tick && a.deadline <= 2001, 'assault-deadline');
            if (consecutive && previous && previous.phase !== 'finished') {
                need(JSON.stringify(ids) === JSON.stringify(previous.ids), 'assault-roster-changed');
                if (previous.phase === a.phase) need(a.deadline === previous.deadline &&
                    (a.phase !== 'withdraw' || a.reason === previous.reason), 'assault-clock-reset');
                else need(previous.phase === 'active' && a.phase === 'withdraw' && a.deadline === Math.min(tick + 5, 2001), 'assault-transition');
            } else if (consecutive) need(a.phase === 'active' && tick > 1 && a.deadline === tick + 48, 'assault-admission-clock');
            else need(a.deadline - tick <= (a.phase === 'active' ? 48 : 5), 'assault-window-clock');
            const moves = records.filter(r => r.type === 'action-decision' && r.channel === 'movement');
            const next = new Map(), destinations = new Set();
            const mask = cs.reduce((m, c, i) => c.my && live(c) ? m | (1 << i) : m, 0);
            need(z.flagRaid.ownedMask === mask, 'raid-owned-mask');
            for (const c of group) {
                const selected = moves.filter(r => r.actorId === c.id);
                need(selected.length === 1, 'assault-movement-ownership');
                const d = selected[0], calls = records.filter(r => r.type === 'action-attempt' && r.channel === 'movement' && r.actorId === c.id);
                need(Array.isArray(d.actions) && d.actions.length <= 1, 'assault-movement-shape');
                let target = c;
                if (!d.actions.length) need(d.outcome === 'hold' && d.reason === 'flag-raid-route-hold' && !calls.length, 'assault-owned-hold');
                else {
                    const action = d.actions[0]; target = action.target;
                    need(d.outcome === 'selected' && d.reason === 'flag-raid-route-step' && action.method === 'move' &&
                        point(target) && range(c, target) === 1 && part(c, 'move') > 0 && c.fatigue === 0, 'assault-owned-step');
                    need(!cs.some(u => live(u) && cell(u) === cell(target)) && !destinations.has(cell(target)), 'assault-occupied-step');
                    destinations.add(cell(target));
                    need(typeof d.decisionId === 'string' && d.decisionId.length > 0 &&
                        typeof action.actionId === 'string' && action.actionId.length > 0 &&
                        calls.length === 1 && calls[0].decisionId === d.decisionId && calls[0].actionId === action.actionId &&
                        calls[0].method === 'move' && point(calls[0].target) && cell(calls[0].target) === cell(target) &&
                        Number.isInteger(calls[0].returnCode), 'assault-move-attempt');
                }
                next.set(c.id, target);
            }
            const outside = cs.filter(c => c.my && live(c) && !ids.includes(c.id) && needsSupport(c) && range(c, h) <= 3);
            if (a.phase === 'active') need(!outside.length && group.every(c => part(c, 'move') > 0) &&
                group.slice(1).every(c => part(c, 'attack') > 0), 'active-support-capability');
            else if (outside.length) need(cell(next.get(h.id)) === cell(h), 'dependent-healer-moved');
            if (mode === 'assemble') {
                const margin = p => Math.min(Infinity, ...foes.filter(e => part(e, 'attack') || part(e, 'ranged_attack')).map(e =>
                    range(p, e) - (part(e, 'ranged_attack') ? 3 : 1) - (part(e, 'move') ? 1 : 0)));
                need(cell(next.get(h.id)) === cell(h) && group.every(c => margin(c) >= 8 && margin(next.get(c.id)) >= 8), 'assembly-pressure');
                need(group.slice(1).every(c => range(next.get(c.id), h) <= Math.max(3, range(c, h))), 'assembly-support');
            } else {
                for (const c of group.slice(1)) {
                    const limit = a.phase === 'withdraw' && c.hits < c.hitsMax && range(c, h) <= 1 ? 1 : 3;
                    need([c, next.get(c.id)].every(p => [h, next.get(h.id)].every(q => range(p, q) <= limit)), 'independent-support');
                }
            }
            if (consecutive && previous?.next) for (const c of group) {
                const before = previous.positions.get(c.id), proposed = previous.next.get(c.id);
                need(before && (cell(c) === cell(before) || cell(c) === cell(proposed)), 'observed-move-binding');
            }
            observed.push({tick, phase: a.phase, reason: a.reason, ids, deadline: a.deadline});
            previous = {...a, ids, next, positions: new Map(group.map(c => [c.id, {x: c.x, y: c.y}]))};
        } catch (e) {
            problem(tick, e.message); previous = null;
        }
        previousTick = tick;
    }
    return {buildId, checksPassed: issues.length === 0, nativeAcceptance: false, issues, observed, gaps,
        limitations: 'Partial public-record checks only. No exact source, nominal birth-role, map, admission strength, combat/healing, CPU or full-raid qualification. Gaps are unknown; attempts do not prove resolved effects or match performance.'};
}
