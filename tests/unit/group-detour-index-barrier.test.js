// Generated fields and supplied observations, not Arena CPU or match evidence.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {presetFixture} from '../fixtures/secondary-generated-world.js';
import {planFlagContest} from '../../src/strategy/flag-raid-contest.js';
import {planGroupTravelDetour as runtime} from '../../src/strategy/group-travel-detour.js';

const url = new URL('../../src/strategy/group-travel-detour.js', import.meta.url);
const source = readFileSync(new URL(process.env.PAG_INDEX_BARRIER_MODULE ?? url.href), 'utf8');
// Undo only the indexed barrier. The comparison keeps every other current rule.
const seams = [
    ['const memberIndices = new Set(group.filter(c => !assembling || range(c, goal) > 3).map(index));',
        'const memberCells = new Set(group.filter(c => !assembling || range(c, goal) > 3).map(cell));'],
    ['!memberIndices.has(i)', '!memberCells.has(key)'],
    ['!memberIndices.has(j)', '!occupied.has(cell(point(j)))'],
];
let parent = source;
const indexed = source.includes('const memberIndices =');
for (const [after, before] of seams) {
    assert.equal(parent.split(indexed ? after : before).length, 2, 'exact occupancy seam');
    if (indexed) parent = parent.replace(after, before);
}
async function instrument(text) {
    for (const [before, after] of [
        ['const cell = p => `${p.x},${p.y}`;', 'const cell = p => (probe.keys++, `${p.x},${p.y}`);'],
        ['const point = i => ({x: x0 + i % width, y: y0 + Math.floor(i / width)});',
            'const point = i => (probe.points++, {x: x0 + i % width, y: y0 + Math.floor(i / width)});'],
    ]) {
        assert.equal(text.split(before).length, 2, 'exact instrumentation seam');
        text = text.replace(before, after);
    }
    return import('data:text/javascript;base64,' + Buffer.from(
        'export const probe = {points: 0, keys: 0};\n' + text).toString('base64'));
}
const old = await instrument(parent), now = await instrument(source);
const ids = ['medic', 'bow1', 'bow2', 'guardR2'];
const cell = p => `${p.x},${p.y}`;
const range = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
const living = c => c.exists !== false && c.hits > 0;
const serialize = v => JSON.stringify(v, (_, x) => x instanceof Map ? [...x] : x);
function world(kind = 'large', symmetry = 0, seed = 0) {
    const o = presetFixture(); o.tick = 2;
    o.myCreeps.forEach((c, i) => Object.assign(c, {x: 5 + i % 4, y: 80 + Math.floor(i / 4)}));
    o.enemies.forEach((c, i) => Object.assign(c, {x: 85 + i % 4, y: 5 + Math.floor(i / 4)}));
    const group = ids.map(id => o.myCreeps.find(c => c.id === id));
    const edge = kind === 'edge';
    (edge ? [[2,2], [3,1], [3,2], [3,3]] : [[40,40], [41,39], [41,40], [41,41]])
        .forEach(([x, y], i) => Object.assign(group[i], {x, y}));
    o.flags.forEach(f => { f.my = true; });
    const goal = o.flags.find(f => f.id === 'centre');
    Object.assign(goal, edge ? {x: 39, y: 38, my: undefined} :
        {x: kind === 'fitted' ? 70 : kind === 'stage' ? 90 : 74,
            y: kind === 'fitted' ? 40 : 73, my: undefined});
    if (kind === 'stage') {
        Object.assign(o.enemies.find(c => c.id === 'foe1'), {x: goal.x, y: goal.y});
        o.flags.filter(f => f.scorePerTick === 3).forEach(f => { f.my = false; });
    }
    if (kind === 'assembly') Object.assign(group[3], {x: 49, y: 40});
    const transform = p => {
        let {x, y} = p;
        if (symmetry & 1) [x, y] = [y, x];
        if (symmetry & 2) x = 99 - x;
        if (symmetry & 4) y = 99 - y;
        return {x, y};
    };
    const protectedCells = new Set([...group, goal].map(cell)), walls = new Set();
    if (seed) for (let y = 0; y < 100; y++) for (let x = 0; x < 100; x++)
        if (((x * 31 + y * 17 + seed * 13) % 113) < seed % 9 && !protectedCells.has(`${x},${y}`))
            walls.add(cell(transform({x, y})));
    o.creeps = [...o.myCreeps, ...o.enemies];
    for (const p of [...o.creeps, ...o.flags]) Object.assign(p, transform(p));
    assert.equal(new Set(o.creeps.map(cell)).size, 28);
    const read = p => walls.has(cell(p)) ? 1 : 0;
    const admission = planFlagContest(o, null, null, {read, occupied: new Set(o.creeps.map(cell))});
    assert.equal(admission.state?.phase, 'active', 'use a real admission');
    assert.deepEqual(admission.state.ids, ids);
    return {o, group, goal, read, admission, reserved: new Set()};
}
function compare(w) {
    const before = serialize([w.o, w.admission, [...w.reserved]]);
    const run = module => {
        const start = {...module.probe}, reads = [];
        const result = module.planGroupTravelDetour(w.o, w.admission,
            {reserved: w.reserved, read: p => { reads.push(cell(p)); return w.read(p); }});
        const counts = Object.fromEntries(Object.entries(module.probe).map(([k, n]) => [k, n - start[k]]));
        return {result, counts, reads};
    };
    const a = run(old), b = run(now);
    assert.deepEqual(b.result, a.result, 'complete plans and work counters');
    assert.deepEqual(b.reads, a.reads, 'ordered terrain calls');
    assert.deepEqual(runtime(w.o, w.admission, w), b.result, 'uninstrumented production helper');
    assert.equal(serialize([w.o, w.admission, [...w.reserved]]), before, 'inputs unchanged');
    return {a, b};
}
// Independent point/string BFS. Occupied members receive distances but cannot
// become transit cells. This oracle does not use the runtime index/queue code.
function checkField(w, p) {
    assert.equal(p.status, 'planned');
    const {x0, x1, y0, y1} = p.window;
    const occupied = new Set(w.o.creeps.filter(living).map(cell));
    const members = new Set(w.group.map(cell));
    const counts = (c, type) => c.body.filter(p => p.type === type && p.hits > 0).length;
    const foes = w.o.enemies.filter(c => living(c) && (counts(c, 'attack') || counts(c, 'ranged_attack')));
    const clear = q => q.x >= x0 && q.x <= x1 && q.y >= y0 && q.y <= y1 &&
        w.read(q) === 0 && !w.reserved.has(cell(q)) && (!occupied.has(cell(q)) || members.has(cell(q))) &&
        foes.every(e => range(q, e) - (counts(e, 'ranged_attack') ? 3 : 1) - (counts(e, 'move') ? 1 : 0) >= 8);
    function flood(root) {
        const distance = new Map([[cell(root), 0]]), queue = [root];
        for (let head = 0; head < queue.length; head++) {
            const q = queue[head];
            for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (dx || dy) {
                const next = {x: q.x + dx, y: q.y + dy}, key = cell(next);
                if (!clear(next) || distance.has(key)) continue;
                distance.set(key, distance.get(cell(q)) + 1);
                if (!occupied.has(key)) queue.push(next);
            }
        }
        return {distance, nodes: queue.length};
    }
    const goal = flood(w.goal), waypoint = flood(p.waypoint), remaining = goal.distance.get(cell(p.waypoint));
    assert.equal(p.work.nodes, goal.nodes + waypoint.nodes, 'occupied member transit barrier');
    assert.equal(p.work.edges, p.work.nodes * 8);
    const distance = q => goal.distance.get(cell(q)) <= remaining ?
        goal.distance.get(cell(q)) - remaining : waypoint.distance.get(cell(q));
    for (const row of p.distances) {
        const c = w.group.find(c => c.id === row.id);
        assert.equal(row.current, distance(c));
        assert.equal(row.next, distance(p.moves.get(c.id) ?? c));
    }
    for (let mask = 0; mask < 16; mask++) {
        const observed = w.group.map((c, i) => mask & (1 << i) ? p.moves.get(c.id) ?? c : c);
        assert(observed.slice(1).every(c => range(c, observed[0]) <= 3), `support outcome ${mask}`);
    }
    for (const next of p.moves.values()) if (next) {
        assert(clear(next)); assert(!occupied.has(cell(next)), 'no promised vacancy');
    }
}
for (let symmetry = 0; symmetry < 8; symmetry++) {
    test(`large field avoids flood point/key reconstruction, symmetry=${symmetry}`, t => {
        const w = world('large', symmetry), {a, b} = compare(w);
        checkField(w, b.result);
        const saved = a.counts.points - b.counts.points;
        assert(saved > 2000, 'exercise both large preparatory floods');
        assert.equal(a.counts.keys - b.counts.keys, saved + 4);
        t.diagnostic(JSON.stringify({generated: true, symmetry, counts: {parent: a.counts, current: b.counts},
            cells: b.result.work.cells, nodes: b.result.work.nodes, nativeCPU: false}));
    });
    test(`clipped map edge preserves occupied barriers, symmetry=${symmetry}`, () => {
        const w = world('edge', symmetry), {b} = compare(w); checkField(w, b.result);
        assert(b.result.window.x0 === 0 || b.result.window.y0 === 0 ||
            b.result.window.x1 === 99 || b.result.window.y1 === 99);
    });
    for (const kind of ['fitted', 'assembly', 'stage']) test(`${kind} preserves plans and construction bounds, symmetry=${symmetry}`, () => {
        const w = world(kind, symmetry), {a, b} = compare(w);
        assert.equal(b.result.status, 'planned');
        if (kind === 'stage') assert(a.counts.points > b.counts.points);
        else assert.equal(a.counts.points, b.counts.points);
    });
}
test('seeded obstacles, string reservations and fatigue preserve complete output', t => {
    let reservedCases = 0;
    for (let symmetry = 0; symmetry < 8; symmetry++) for (let seed = 1; seed <= 64; seed++) {
        const w = world('large', symmetry, seed);
        w.group[seed % 4].fatigue = seed % 3;
        const first = compare(w);
        for (const next of first.b.result.moves.values()) if (next) w.reserved.add(cell(next));
        if (w.reserved.size) reservedCases++;
        const blocked = compare(w);
        for (const next of blocked.b.result.moves.values()) if (next) assert(!w.reserved.has(cell(next)));
    }
    assert(reservedCases > 0, 'exercise the external string reservation interface');
    t.diagnostic(JSON.stringify({generated: true, layouts: 512, comparisons: 1024, reservedCases}));
});
test('occupancy and reservations refresh with supplied moves and disappearing actors', () => {
    const w = world(), first = compare(w); checkField(w, first.b.result);
    for (const [id, next] of first.b.result.moves) if (next) Object.assign(w.group.find(c => c.id === id), next);
    w.o.tick++;
    for (const next of compare(w).b.result.moves.values()) if (next) w.reserved.add(cell(next));
    compare(w);
    const other = w.o.myCreeps.find(c => !ids.includes(c.id));
    Object.assign(other, {x: 60, y: 60}); compare(w);
    other.hits = 0; compare(w);
    other.exists = false; compare(w);
});
test('prototype-backed positions preserve barriers without copying accessors', () => {
    const w = world();
    for (const c of w.o.creeps) {
        const {x, y} = c; delete c.x; delete c.y;
        Object.setPrototypeOf(c, {get x() { return x; }, get y() { return y; }});
    }
    checkField(w, compare(w).b.result);
});
test('nontravel and oversized windows return without field point construction', () => {
    const w = world(); w.admission.diagnostic.phase = 'guard';
    let c = compare(w); assert.equal(c.b.result.reason, 'not-quiet-travel');
    assert.equal(c.b.counts.points, 0); assert.equal(c.b.counts.keys, 0);
    w.admission.diagnostic.phase = 'travel'; Object.assign(w.goal, {x: 99, y: 99});
    c = compare(w); assert.equal(c.b.result.reason, 'window-limit');
    assert.equal(c.b.counts.points, 0); assert.equal(c.b.counts.keys, 0);
});
