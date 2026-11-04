// Generated-only prototype. No runtime imports, searches, commands or global state.
const size = 100, maxEnemies = 14, maxCreeps = 28;
const types = new Set(['move', 'attack', 'ranged_attack', 'heal', 'tough', 'work', 'carry']);
const roles = Object.freeze({
    scout: Object.freeze([24, 12, 8, 4]),
    healer: Object.freeze([24, 10, 8, 4]),
    ranged: Object.freeze([16, 6, 6, 2]),
    melee: Object.freeze([2, 4, 1, 1]),
});
const point = p => p && Number.isInteger(p.x) && Number.isInteger(p.y) &&
    p.x >= 0 && p.y >= 0 && p.x < size && p.y < size;
const identifier = id => typeof id === 'string' && id.length > 0 && id.length <= 128;
const tickKnown = tick => Number.isSafeInteger(tick) && tick >= 1;
const range = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
const cell = p => p.y * size + p.x;
const factKeys = ['id', 'x', 'y', 'attack', 'ranged', 'move', 'fatigue'];
const sameFacts = (a, b) => factKeys.every(key => a[key] === b[key]);
const knownMotion = m => m === null || m && Number.isInteger(m.dx) && Number.isInteger(m.dy) &&
    Math.abs(m.dx) <= 1 && Math.abs(m.dy) <= 1;

function readCreeps(creeps, limit, work) {
    if (!Array.isArray(creeps) || creeps.length > limit) return null;
    const ids = new Set(), result = [];
    for (const c of creeps) {
        work.observations++;
        if (!identifier(c?.id) || ids.has(c.id) || !point(c) || typeof c.my !== 'boolean' ||
            typeof c.exists !== 'boolean' || !Number.isInteger(c.hits) || c.hits < 0 ||
            !Number.isInteger(c.hitsMax) || c.hitsMax <= 0 || c.hits > c.hitsMax ||
            !Number.isSafeInteger(c.fatigue) || c.fatigue < 0 ||
            !Array.isArray(c.body) || c.body.length < 1 || c.body.length > 50) return null;
        ids.add(c.id);
        const counts = { attack: 0, ranged: 0, move: 0 };
        for (const part of c.body) {
            work.bodyParts++;
            if (!part || !types.has(part.type) || !Number.isFinite(part.hits) || part.hits < 0 || part.hits > 100) return null;
            if (part.hits > 0) {
                if (part.type === 'attack') counts.attack++;
                if (part.type === 'ranged_attack') counts.ranged++;
                if (part.type === 'move') counts.move++;
            }
        }
        result.push({ id: c.id, x: c.x, y: c.y, ...counts, fatigue: c.fatigue,
            my: c.my, alive: c.exists && c.hits > 0 });
    }
    return result;
}

function knownState(state) {
    return state?.version === 1 && tickKnown(state.tick) && Array.isArray(state.enemies) &&
        state.enemies.length <= maxEnemies && new Set(state.enemies.map(e => e?.id)).size === state.enemies.length &&
        Array.from(state.enemies).every(e => identifier(e?.id) && point(e) &&
            ['attack', 'ranged', 'move'].every(k => Number.isInteger(e[k]) && e[k] >= 0 && e[k] <= 50) &&
            e.attack + e.ranged + e.move <= 50 && Number.isSafeInteger(e.fatigue) && e.fatigue >= 0 && knownMotion(e.motion));
}
const enemyFacts = rows => rows.filter(c => !c.my && c.alive).map(c =>
    Object.fromEntries(factKeys.map(k => [k, c[k]]))).sort((a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0);

export function trackEnemies({ tick, enemies, complete } = {}, previous = null) {
    const work = { observations: 0, bodyParts: 0 };
    const finish = (reason, state = null) => ({ reason, state, work });
    if (!tickKnown(tick) || complete !== true) return finish('observation-unavailable');
    const rows = readCreeps(enemies, maxEnemies, work);
    if (!rows || rows.some(c => c.my)) return finish('observation-unavailable');
    const current = enemyFacts(rows), priorKnown = knownState(previous);
    if (priorKnown && tick === previous.tick) {
        if (current.length !== previous.enemies.length || current.some((e, i) => !sameFacts(e, previous.enemies[i])))
            return finish('duplicate-conflict');
        return finish('duplicate', { version: 1, tick, enemies: previous.enemies.map(e =>
            ({ ...e, motion: e.motion && { ...e.motion } })) });
    }
    const consecutive = priorKnown && tick === previous.tick + 1;
    const old = new Map(consecutive ? previous.enemies.map(e => [e.id, e]) : []);
    const state = { version: 1, tick, enemies: current.map(e => {
        const p = old.get(e.id), dx = p ? e.x - p.x : null, dy = p ? e.y - p.y : null;
        return { ...e, motion: p && Math.abs(dx) <= 1 && Math.abs(dy) <= 1 ? { dx, dy } : null };
    }) };
    return finish(!priorKnown ? previous === null ? 'initial' : 'previous-unavailable'
        : tick < previous.tick ? 'reset' : consecutive ? 'observed' : 'gap', state);
}

// Classification is relative to a caller-supplied fixed reference cell, never
// an inferred enemy objective or a promise that its last direction continues.
export function relativeEnemyMotion(enemy, reference) {
    if (!point(enemy) || !point(reference) || !knownMotion(enemy.motion) || !enemy.motion) return 'unknown';
    const { dx, dy } = enemy.motion;
    if (dx === 0 && dy === 0) return 'stationary';
    const prior = { x: enemy.x - dx, y: enemy.y - dy };
    if (!point(prior)) return 'unknown';
    const delta = range(enemy, reference) - range(prior, reference);
    return delta < 0 ? 'closing' : delta > 0 ? 'opening' : 'lateral';
}

export function buildThreatMatrix({ state, tick, complete, creeps, actorId, role, terrainAt, CostMatrix } = {}) {
    const work = { observations: 0, bodyParts: 0, enemyCells: 0, terrainReads: 0,
        matrixAllocations: 0, matrixWrites: 0, searches: 0 };
    const fail = reason => ({ reason, matrix: null, layers: null, work });
    if (!knownState(state) || state.tick !== tick || complete !== true || !Object.hasOwn(roles, role) ||
        typeof terrainAt !== 'function' || typeof CostMatrix !== 'function') return fail('input-unavailable');
    const rows = readCreeps(creeps, maxCreeps, work);
    if (!rows || rows.filter(c => c.my).length > 14 || rows.filter(c => !c.my).length > 14) return fail('observation-unavailable');
    const current = enemyFacts(rows), actor = rows.find(c => c.id === actorId && c.my && c.alive);
    if (!actor || current.length !== state.enemies.length ||
        current.some((e, i) => !sameFacts(e, state.enemies[i]))) return fail('binding-mismatch');
    // Four independent part-count layers, not damage estimates. Possible layers
    // contain only the EXTRA ring beyond CURRENT reach, never double-count it.
    const layers = Object.fromEntries(['melee', 'ranged', 'possibleMelee', 'possibleRanged']
        .map(k => [k, new Uint16Array(size * size)]));
    for (const e of state.enemies) {
        if (!e.attack && !e.ranged) continue;
        const mobile = e.move > 0 && e.fatigue === 0;
        const radius = e.ranged ? 3 + Number(mobile) : 1 + Number(mobile);
        for (let y = Math.max(0, e.y - radius); y <= Math.min(99, e.y + radius); y++)
            for (let x = Math.max(0, e.x - radius); x <= Math.min(99, e.x + radius); x++) {
                work.enemyCells++;
                const distance = range({ x, y }, e), index = y * size + x;
                if (distance <= 1) layers.melee[index] += e.attack;
                else if (mobile && distance === 2) layers.possibleMelee[index] += e.attack;
                if (distance <= 3) layers.ranged[index] += e.ranged;
                else if (mobile && distance === 4) layers.possibleRanged[index] += e.ranged;
            }
    }
    // Full observed occupancy; no predicted vacating, swaps or permanent trails.
    const occupied = new Set(rows.filter(c => c.alive && c.id !== actorId).map(cell));
    const weights = roles[role];
    let matrix;
    try {
        work.matrixAllocations++;
        matrix = new CostMatrix();
        if (typeof matrix.set !== 'function' || typeof matrix.get !== 'function') return fail('matrix-unavailable');
        for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
            work.terrainReads++;
            const terrain = terrainAt({ x, y }), index = y * size + x;
            if (![0, 1, 2].includes(terrain)) return fail('terrain-unavailable');
            const penalty = weights[0] * layers.melee[index] + weights[1] * layers.ranged[index] +
                weights[2] * layers.possibleMelee[index] + weights[3] * layers.possibleRanged[index];
            // Nonzero values REPLACE terrain costs: add the plain2/swamp10
            // base explicitly, and keep255 exclusively for actual obstacles.
            const cost = terrain === 1 || occupied.has(index) ? 255
                : penalty ? Math.min(254, (terrain === 2 ? 10 : 2) + penalty) : 0;
            work.matrixWrites++;
            matrix.set(x, y, cost);
        }
    } catch {
        return fail('matrix-or-terrain-threw');
    }
    return { reason: 'ready', matrix, layers, work };
}
