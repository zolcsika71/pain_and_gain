// Bounded quiet assembly/travel selector after fresh contest admission. No native
// search, persistent route, lifecycle authority or movement execution.
export const groupDetourLimits = Object.freeze({cells: 1600, terrainReads: 1600,
    threatChecks: 22400, nodes: 3200, edges: 25600, routeNeighbours: 24, neighbours: 32, supportPairs: 192});
const cell = p => `${p.x},${p.y}`;
const range = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
const living = c => c.exists !== false && c.hits > 0;
const inside = p => Number.isInteger(p.x) && Number.isInteger(p.y) && p.x >= 0 && p.x < 100 && p.y >= 0 && p.y < 100;

// `admission` must be the unmodified planFlagContest result for this observation.
// Only the step map is a candidate. Admission, IDs, clock and release stay with
// production; callers must still merge higher-priority reservations and execute.
export function planGroupTravelDetour(o, admission, {read, reserved = new Set()}) {
    const work = Object.fromEntries(Object.keys(groupDetourLimits).map(k => [k, 0]));
    const unchanged = reason => ({status: 'unchanged', reason: staging && work.cells ? 'staging-' + reason : reason, moves: new Map(admission.moves), work});
    const s = admission.state;
    const assembling = admission.diagnostic?.phase === 'assemble';
    const staging = s?.mode === 'stage' && !assembling;
    if (s?.phase !== 'active' || s.mode !== 'travel' && !staging || !assembling && admission.diagnostic?.phase !== 'travel' ||
        admission.diagnostic.budget !== 'travel') return unchanged('not-quiet-travel');
    if (o.myCreeps.length > 14 || o.enemies.length > 14 || !(reserved instanceof Set) || reserved.size > 14 ||
        s.ids.length !== 4 || new Set(s.ids).size !== 4)
        return unchanged('input-bound');
    const group = s.ids.map(id => o.myCreeps.find(c => c.id === id)), objective = o.flags.find(f => f.id === s.flagId);
    if (!objective || !inside(objective) || group.some(c => !c || !living(c) || !inside(c)) ||
        !assembling && group.slice(1).some(c => range(c, group[0]) > 3)) return unchanged('not-assembled');
    let goal = assembling ? group[0] : objective;
    // Fit oversized quiet travel by shrinking padding before any terrain reads.
    // Assembly retains four-cell padding; unfittable endpoints still reject.
    const points = staging ? [...group,
        {x: Math.max(0, Math.min(99, group[0].x + 24 * Math.sign(objective.x - group[0].x))),
         y: Math.max(0, Math.min(99, group[0].y + 24 * Math.sign(objective.y - group[0].y)))}] : [...group, goal];
    const minX = Math.min(...points.map(p => p.x)), maxX = Math.max(...points.map(p => p.x));
    const minY = Math.min(...points.map(p => p.y)), maxY = Math.max(...points.map(p => p.y));
    let x0, x1, y0, y1, width, height, size;
    // At most five arithmetic probes before any allocation/terrain read.
    // Keep every member and the actual goal; assembly is deliberately unchanged.
    for (let padding = 4; padding >= 0; padding--) {
        x0 = Math.max(0, minX - padding); x1 = Math.min(99, maxX + padding);
        y0 = Math.max(0, minY - padding); y1 = Math.min(99, maxY + padding);
        width = x1 - x0 + 1; height = y1 - y0 + 1; size = width * height;
        if (size <= groupDetourLimits.cells || assembling) break;
    }
    if (size > groupDetourLimits.cells) return unchanged('window-limit');
    const preparatory = staging || !assembling &&
        (Math.min(99, maxX + 4) - Math.max(0, minX - 4) + 1) *
        (Math.min(99, maxY + 4) - Math.max(0, minY - 4) + 1) > groupDetourLimits.cells;
    const index = p => p.x < x0 || p.x > x1 || p.y < y0 || p.y > y1 ? -1 : (p.y - y0) * width + p.x - x0;
    const point = i => ({x: x0 + i % width, y: y0 + Math.floor(i / width)});
    const occupied = new Set([...o.myCreeps, ...o.enemies].filter(living).map(cell));
    // During assembly the healer and already-supported guns cannot vacate.
    // Treat them as obstacles in the heuristic as well as in actual steps.
    const memberCells = new Set(group.filter(c => !assembling || range(c, goal) > 3).map(cell));
    const threats = [];
    for (const c of o.enemies) {
        if (!living(c)) continue;
        let armed = false, ranged = false, mobile = false;
        for (const p of c.body) {
            switch (p.type) {
                case 'attack': if (!armed && p.hits > 0) armed = true; break;
                case 'ranged_attack': if (!ranged && p.hits > 0) armed = ranged = true; break;
                case 'move': if (!mobile && p.hits > 0) mobile = true; break;
            }
            // Ranged plus MOVE fixes maximum reach; melee cannot increase it.
            if (ranged && mobile) break;
        }
        if (armed) threats.push({x: c.x, y: c.y, reach: (ranged ? 3 : 1) + (mobile ? 1 : 0)});
    }
    const passable = new Uint8Array(size), distances = new Int16Array(size).fill(-1), queue = new Int16Array(size);
    for (let i = 0; i < size; i++) {
        work.cells++; const p = point(i), key = cell(p);
        work.terrainReads++;
        if (read(p) !== 0 || reserved.has(key) || occupied.has(key) && !memberCells.has(key)) continue;
        let safe = true;
        for (const e of threats) {work.threatChecks++; if (range(p, e) - e.reach < 8) {safe = false; break;}}
        if (safe) passable[i] = 1;
    }
    const flood = roots => {
        distances.fill(-1);
        let head = 0, tail = 0;
        for (const root of roots) {queue[tail++] = root; distances[root] = 0;}
        while (head < tail) {
            // Stay in local numeric coordinates during expansion. Creating a
            // point for every node/edge added up to 28,800 temporary objects.
            const i = queue[head++], x = i % width, y = Math.floor(i / width); work.nodes++;
            for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (dx || dy) {
                work.edges++;
                // Check each axis before flattening: a valid array index alone
                // would let the right edge wrap into the next row's left edge.
                const nx = x + dx, ny = y + dy;
                if (nx < 0 || nx >= width || ny < 0 || ny >= height) continue;
                const j = ny * width + nx;
                if (!passable[j] || distances[j] !== -1) continue;
                distances[j] = distances[i] + 1; if (!preparatory || !occupied.has(cell(point(j)))) queue[tail++] = j;
            }
        }
    };
    if (assembling) {
        // One reverse field to observed vacant support cells. The held healer
        // never moves to make a proposal safe, and already-supported guns hold.
        // Strict field descent may initially increase geometric healer distance.
        const roots = [];
        for (let y = Math.max(y0, goal.y - 3); y <= Math.min(y1, goal.y + 3); y++)
            for (let x = Math.max(x0, goal.x - 3); x <= Math.min(x1, goal.x + 3); x++) {
                const i = index({x, y}); if (passable[i]) roots.push(i);
            }
        if (!roots.length) return unchanged('goal-unavailable');
        flood(roots);
        const outsiders = group.slice(1).filter(c => range(c, goal) > 3);
        if (outsiders.some(c => distances[index(c)] < 0)) return unchanged('disconnected');
        const moves = new Map(group.map(c => [c.id, null])), destinations = new Set(reserved);
        for (const c of outsiders) {
            if (c.fatigue) continue;
            const current = distances[index(c)]; let best = null;
            for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (dx || dy) {
                work.neighbours++; const p = {x: c.x + dx, y: c.y + dy}, i = index(p), key = cell(p);
                if (i < 0 || distances[i] < 0 || distances[i] >= current || occupied.has(key) || destinations.has(key)) continue;
                const manhattan = Math.abs(p.x - goal.x) + Math.abs(p.y - goal.y);
                if (!best || distances[i] < best.distance || distances[i] === best.distance && manhattan < best.manhattan)
                    best = {p, distance: distances[i], manhattan};
            }
            if (best) {moves.set(c.id, best.p); destinations.add(cell(best.p));}
        }
        return {status: 'planned', reason: 'bounded-assembly-field', moves, work,
            window: {x0, y0, x1, y1}, distances: outsiders.map(c => ({id: c.id, current: distances[index(c)],
                next: distances[index(moves.get(c.id) ?? c)]}))};
    }
    if (staging) {
        // Reuse the safe-cell classification. Choose an observed vacant approach
        // cell, never an enemy-occupied flag or a cell inside its threat buffer.
        let best = null;
        for (let i = 0; i < size; i++) {
            if (!passable[i]) continue;
            const p = point(i);
            if (occupied.has(cell(p))) continue;
            const distance = range(p, objective);
            const manhattan = Math.abs(p.x - objective.x) + Math.abs(p.y - objective.y);
            if (!best || distance < best.distance || distance === best.distance && manhattan < best.manhattan)
                best = {p, distance, manhattan};
        }
        if (!best || best.distance > range(group[0], objective) ||
            best.distance === range(group[0], objective) && best.manhattan >=
                Math.abs(group[0].x - objective.x) + Math.abs(group[0].y - objective.y)) return unchanged('goal-unavailable');
        goal = best.p;
    }
    const root = index(goal);
    if (!passable[root]) return unchanged('goal-unavailable');
    flood([root]);
    if (group.some(c => distances[index(c)] < 0)) return unchanged('disconnected');
    // A shared short waypoint prevents opposite individual shortest paths from
    // pulling an otherwise supported group around both ends of an obstruction.
    // Already-fitting travel starts at the rear of the whole group. Oversized
    // travel coordinates around the nearest member's next field step instead;
    // independent goal routes can otherwise split around an obstruction. Keep
    // member order for ties and rebuild from observations without renewing clocks.
    let waypoint = index(group[0]);
    for (let i = 1; i < group.length; i++) {
        const member = index(group[i]);
        if (preparatory ? distances[member] < distances[waypoint] : distances[member] > distances[waypoint]) waypoint = member;
    }
    for (let n = 0; n < (preparatory ? 1 : 3) && distances[waypoint] > 0; n++) {
        const p = point(waypoint); let best = null;
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (dx || dy) {
            work.routeNeighbours++; const q = {x: p.x + dx, y: p.y + dy}, j = index(q);
            if (j < 0 || distances[j] < 0 || distances[j] !== distances[waypoint] - 1) continue;
            const manhattan = Math.abs(q.x - goal.x) + Math.abs(q.y - goal.y);
            if (!best || manhattan < best.manhattan) best = {j, manhattan};
        }
        waypoint = best.j;
    }
    const target = point(waypoint), goalDistances = distances.slice(), remaining = distances[waypoint];
    flood([waypoint]);
    // Members reaching/passing the waypoint must clear it for followers. Continue
    // on the goal field once at least as far along that field as the waypoint;
    // elsewhere approach the shared waypoint. Never assume a vacated cell.
    for (let i = 0; i < size; i++) if (goalDistances[i] >= 0 && goalDistances[i] <= remaining)
        distances[i] = goalDistances[i] - remaining;
    const healer = group[0], guns = group.slice(1), moves = new Map(group.map(c => [c.id, null]));
    const destinations = new Set(reserved);
    const supported = (actor, next) => supportedGroupStep(actor, next, group, moves, work);
    let forecast = null;
    for (const c of preparatory ? [healer, ...guns] : [...guns, healer]) {
        if (c.fatigue || range(c, goal) <= (c === healer ? 1 : 0)) continue;
        const current = distances[index(c)];
        const currentGoalManhattan = Math.abs(c.x - goal.x) + Math.abs(c.y - goal.y);
        let best = null;
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (dx || dy) {
            work.neighbours++; const p = {x: c.x + dx, y: c.y + dy}, i = index(p), key = cell(p);
            // Group current cells were allowed in the distance heuristic only.
            // A proposal never uses an occupied cell, including a planned vacancy.
            // At/past the waypoint, a goal-distance plateau can clear a queue
            // without advancing beyond healer support. Require strict secondary
            // progress toward the goal; never allow sideways wandering/backtracking.
            const routeProgress = distances[i] < current || distances[i] === current &&
                goalDistances[index(c)] <= remaining && Math.abs(p.x - goal.x) + Math.abs(p.y - goal.y) < currentGoalManhattan;
            const goalProgress = goalDistances[i] < goalDistances[index(c)] && distances[i] <= current + 1;
            if (i < 0 || goalDistances[i] < 0 || !routeProgress && !goalProgress || occupied.has(key) ||
                destinations.has(key) || c !== healer && key === forecast || !supported(c, p)) continue;
            const manhattan = Math.abs(p.x - target.x) + Math.abs(p.y - target.y);
            if (!best || Number(routeProgress) > Number(best.routeProgress) || routeProgress === best.routeProgress &&
                (distances[i] < best.distance || distances[i] === best.distance && manhattan < best.manhattan))
                best = {p, distance: distances[i], manhattan, routeProgress};
        }
        if (best) {moves.set(c.id, best.p); destinations.add(cell(best.p));}
        if (preparatory && c === healer && best) {
            // A one-cell directional forecast is only an exclusion heuristic.
            // It grants no future vacancy, movement or support certificate.
            const f = {x: best.p.x + Math.sign(target.x - best.p.x),
                y: best.p.y + Math.sign(target.y - best.p.y)}, j = index(f);
            if (j >= 0 && passable[j] && !occupied.has(cell(f))) forecast = cell(f);
        }
    }
    return {status: 'planned', reason: staging ? 'bounded-staging-field' : 'bounded-field', moves, work,
        window: {x0, y0, x1, y1}, waypoint: target, distances: group.map(c => ({id: c.id, current: distances[index(c)],
            next: distances[index(moves.get(c.id) ?? c)]}))};
}

// Shared by ordinary contest steps and detours. Current cells and each selected
// destination are independent outcomes; a scheduled step never proves arrival.
export function supportedGroupStep(actor, next, group, moves, work) {
    const healer = group[0], guns = group.slice(1), outcomes = c => [c, moves.get(c.id) ?? c];
    for (const gun of actor === healer ? guns : [actor])
        for (const p of gun === actor ? [gun, next] : outcomes(gun))
            for (const q of healer === actor ? [healer, next] : outcomes(healer)) {
                work.supportPairs++; if (range(p, q) > 3) return false;
            }
    return true;
}
