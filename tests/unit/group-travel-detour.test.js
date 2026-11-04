// Candidate step maps with real production admission/lifecycle, not a configured
// runtime integration or an Arena outcome simulator. All observations invented.
import test from 'node:test';
import assert from 'node:assert/strict';
import {presetFixture} from '../fixtures/secondary-generated-world.js';
import {planFlagContest, flagContestLimits} from '../../src/strategy/flag-raid-contest.js';
import {planGroupTravelDetour, groupDetourLimits} from '../fixtures/group-travel-detour-candidate.js';

const ids = ['medic', 'bow1', 'bow2', 'guardR2'];
const cell = p => `${p.x},${p.y}`;
const range = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
const count = (c, type) => c.body.filter(p => p.type === type && p.hits > 0).length;
function world(kind = 'wall', mirror = false) {
    const o = presetFixture(); o.tick = 1; o.creeps = [...o.myCreeps, ...o.enemies];
    o.myCreeps.forEach((c, i) => Object.assign(c, {x: 10 + i % 4, y: 80 + Math.floor(i / 4)}));
    const group = ids.map(id => o.myCreeps.find(c => c.id === id));
    const positions = kind === 'pressure' ? [[41, 40], [41, 39], [41, 41], [41, 42]] :
        kind.startsWith('support') ? [[40, 40], [43, 39], [43, 40], [43, 41]] : [[40, 40], [41, 39], [41, 40], [41, 41]];
    group.forEach((c, i) => Object.assign(c, {x: positions[i][0], y: positions[i][1]}));
    o.enemies.forEach((c, i) => Object.assign(c, {x: 90 + i % 4, y: 90 + Math.floor(i / 4)}));
    o.flags.forEach(f => {f.my = true;});
    const goal = o.flags.find(f => f.id === 'centre'); Object.assign(goal, {x: 70, y: 40, my: undefined});
    if (kind === 'pressure') Object.assign(o.enemies.find(c => count(c, 'ranged_attack')), {x: 53, y: 40});
    if (kind === 'occupancy') ['blade', 'guardM0', 'guardM1', 'guardM2', 'scout1'].forEach((id, i) =>
        Object.assign(o.myCreeps.find(c => c.id === id), {x: 42, y: 38 + i}));
    const originalCells = new Set(group.map(cell)), transform = p => mirror ? {x: 99 - p.x, y: 99 - p.y} : {...p};
    const terrain = p => kind === 'boxed' ? originalCells.has(cell(p)) ? 0 : 1 :
        kind === 'wall' && p.x === 42 && p.y >= 38 && p.y <= 42 ? 1 :
        kind.startsWith('support') && range(p, {x: 40, y: 40}) === 1 &&
            !(kind === 'support-open' && p.x === 41 && p.y === 40) ? 1 : 0;
    if (mirror) for (const p of [...o.creeps, ...o.flags]) Object.assign(p, transform(p));
    const w = {o, group, goal, transform, reserved: new Set(), read: p => terrain(transform(p)), state: null, frame: null};
    w.step = () => {
        const occupied = new Set(o.creeps.filter(c => c.hits > 0).map(cell));
        w.baseline = planFlagContest(o, w.state, w.frame, {read: w.read, occupied});
        const before = JSON.stringify(w.baseline, (_, v) => v instanceof Map ? [...v] : v);
        let reads = 0;
        w.plan = planGroupTravelDetour(o, w.baseline, {read: p => {reads++; return w.read(p);}, reserved: w.reserved});
        assert.equal(reads, w.plan.work.terrainReads, 'actual candidate terrain calls match accounting');
        assert.equal(JSON.stringify(w.baseline, (_, v) => v instanceof Map ? [...v] : v), before);
        w.state = w.baseline.state; w.frame = group.map(c => ({id: c.id, x: c.x, y: c.y}));
        for (const [k, n] of Object.entries(w.plan.work)) assert(n <= groupDetourLimits[k], `${k}=${n}`);
        if (w.baseline.diagnostic) for (const [k, n] of Object.entries(w.baseline.diagnostic.work)) assert(n <= flagContestLimits[k], k);
        if (w.plan.status === 'planned') check(w);
        else assert.deepEqual(w.plan.moves, w.baseline.moves);
        return w.plan;
    };
    w.arrive = (selected = ids) => {
        for (const c of group) if (selected.includes(c.id) && w.plan.moves.get(c.id)) Object.assign(c, w.plan.moves.get(c.id));
        o.tick++;
    };
    return w;
}
function check(w) {
    const {o, group, plan, goal} = w, used = new Set();
    let goalField;
    assert.deepEqual([...plan.moves.keys()], w.baseline.state.ids);
    for (const c of group) {
        const p = plan.moves.get(c.id); if (!p) continue;
        assert(!c.fatigue); assert.equal(range(p, c), 1); assert.equal(w.read(p), 0);
        assert(!o.creeps.some(a => a.hits > 0 && cell(a) === cell(p))); assert(!w.reserved.has(cell(p)));
        assert(!used.has(cell(p))); used.add(cell(p));
        for (const e of o.enemies.filter(c => c.hits > 0 && (count(c, 'attack') || count(c, 'ranged_attack'))))
            assert(range(p, e) - (count(e, 'ranged_attack') ? 3 : 1) - (count(e, 'move') ? 1 : 0) >= 8);
        const d = plan.distances.find(d => d.id === c.id);
        const goalManhattan = p => Math.abs(p.x - goal.x) + Math.abs(p.y - goal.y);
        const routeProgress=d.next < d.current || d.next === d.current && d.current <= 0 && goalManhattan(p) < goalManhattan(c);
        if(!routeProgress){
            goalField??=independentGoalField(w);
            assert(d.next<=d.current+1&&goalField.has(cell(p))&&goalField.has(cell(c))&&
                goalField.get(cell(p))<goalField.get(cell(c)), 'fallback strictly shortens the independently computed goal path');
        }
    }
    for (let mask = 0; mask < 16; mask++) {
        const positions = group.map((c, i) => mask & (1 << i) ? plan.moves.get(c.id) ?? c : c);
        assert(positions.slice(1).every((c, i) => range(group[i + 1], group[0]) > 3 || range(c, positions[0]) <= 3),
            `previously supported outcome ${mask} goal=${cell(goal)}`);
    }
}
// Test-side breadth layers over point/string keys, independent of the runtime's
// numeric queue and reported waypoint distances. These controls use fitted fields.
function independentGoalField({o,group,plan,goal,read,reserved}){
    const {x0,x1,y0,y1}=plan.window,memberIds=new Set(group.map(c=>c.id));
    const occupied=new Set(o.creeps.filter(c=>c.hits>0&&!memberIds.has(c.id)).map(cell));
    const threats=o.enemies.filter(c=>c.hits>0&&(count(c,'attack')||count(c,'ranged_attack')));
    const clear=p=>p.x>=x0&&p.x<=x1&&p.y>=y0&&p.y<=y1&&!occupied.has(cell(p))&&
        !reserved.has(cell(p))&&read(p)===0&&threats.every(e=>range(p,e)-
            (count(e,'ranged_attack')?3:1)-(count(e,'move')?1:0)>=8);
    assert(clear(goal));
    const distance=new Map([[cell(goal),0]]);let frontier=[goal],depth=0;
    while(frontier.length){
        const next=[];depth++;
        for(const p of frontier)for(const dx of [-1,0,1])for(const dy of [-1,0,1])if(dx||dy){
            const q={x:p.x+dx,y:p.y+dy},key=cell(q);
            if(!distance.has(key)&&clear(q)){distance.set(key,depth);next.push(q);}
        }
        frontier=next;
    }
    return distance;
}
const moving = plan => [...plan.moves].filter(([, p]) => p).map(([id]) => id);

for (const mirror of [false, true]) {
    for (const kind of ['plain', 'wall', 'occupancy']) test(`bounded field passes ${kind} and reaches flag with support mirror=${mirror}`, t => {
        const w = world(kind, mirror); let detour = false, crossed = false;
        for (let tick = 1; tick < 49; tick++) {
            w.step(); assert.equal(w.baseline.state.phase, 'active'); assert.equal(w.baseline.diagnostic.deadline, 49);
            if (tick === 1 && kind !== 'plain') {
                assert.equal(moving(w.baseline).length, 0); assert.equal(w.baseline.diagnostic.work.supportPairs, 0);
                assert(moving(w.plan).length, 'candidate discriminates the original hold'); detour = true;
            }
            if (w.group.every(c => range(c, w.goal) <= 3) && w.group.slice(1).some(c => range(c, w.goal) === 0)) {crossed = true; break;}
            assert(moving(w.plan).length, `candidate stalled at ${tick}: ${JSON.stringify({positions: w.frame, waypoint: w.plan.waypoint, distances: w.plan.distances})}`); w.arrive();
        }
        assert(crossed, 'supplied arrivals reach the flag inside original travel budget');
        t.diagnostic(`Supplied flag occupancy at tick ${w.o.tick}; ${kind}; mirror=${mirror}. No capture engine.`);
        if (kind !== 'plain') assert(detour);
        w.goal.my = true; w.arrive([]); w.step();
        assert.equal(w.baseline.diagnostic.budget, 'defense'); assert.equal(w.plan.status, 'unchanged');
    });
    test(`pressure barrier cannot be routed through mirror=${mirror}`, () => {
        const w = world('pressure', mirror); w.step();
        assert.equal(w.plan.reason, 'disconnected'); assert.equal(moving(w.plan).length, 0);
    });
    test(`boxed terrain remains unavailable mirror=${mirror}`, () => {
        const w = world('boxed', mirror); w.step(); assert.equal(w.plan.reason, 'goal-unavailable'); assert.equal(moving(w.plan).length, 0);
    });
    test(`closed healer exits hold; open exit moves healer before guns mirror=${mirror}`, () => {
        const closed = world('support', mirror); closed.step(); assert.equal(closed.plan.reason, 'disconnected'); assert.equal(moving(closed.plan).length, 0);
        const open = world('support-open', mirror); open.step(); assert.deepEqual(moving(open.plan), ['medic']);
        open.arrive(); open.step(); assert(moving(open.plan).some(id => id !== 'medic'));
    });
    test(`withheld arrivals preserve stall release and cooldown mirror=${mirror}`, () => {
        const w = world('wall', mirror);
        for (let tick = 1; tick <= 3; tick++) {w.step(); assert(moving(w.plan).length); assert.equal(w.baseline.diagnostic.deadline, 49); w.arrive([]);}
        w.step(); assert.equal(w.baseline.diagnostic.reason, 'stalled'); assert.equal(w.plan.reason, 'not-quiet-travel'); assert.equal(w.plan.moves.size, 0);
        for (let tick = 5; tick <= 8; tick++) {w.o.tick = tick; w.step(); assert.equal(w.baseline.diagnostic.phase, 'cooldown');}
        w.o.tick = 9; w.step(); assert.equal(w.baseline.diagnostic.deadline, 57); assert.equal(w.plan.status, 'planned');
    });
    test(`partial arrivals replan safely without resetting travel clock mirror=${mirror}`, () => {
        const w = world('wall', mirror);
        for (let tick = 1; tick <= 12; tick++) {w.step(); assert.equal(w.baseline.diagnostic.deadline, 49); assert(moving(w.plan).length); w.arrive(moving(w.plan).slice(0, 1));}
    });
    test(`all 16 independent first-step arrival subsets replan safely mirror=${mirror}`, () => {
        for (let mask = 0; mask < 16; mask++) {
            const w = world('wall', mirror); w.step();
            const selected = ids.filter((id, i) => mask & (1 << i)), displaced = moving(w.plan).some(id => selected.includes(id));
            w.arrive(selected); w.step(); assert.equal(w.state.phase, 'active'); assert.equal(w.state.stalls, displaced ? 0 : 1);
            assert.equal(w.baseline.diagnostic.deadline, 49);
        }
    });
    test(`new occupancy and priority reservations invalidate next steps mirror=${mirror}`, () => {
        const w = world('wall', mirror); w.step(); const next = w.plan.moves.get(moving(w.plan)[0]);
        w.reserved.add(cell(next)); w.step(); assert(![...w.plan.moves.values()].some(p => p && cell(p) === cell(next)));
        w.reserved.clear(); Object.assign(w.o.myCreeps.find(c => c.id === 'blade'), next); w.step();
        assert(![...w.plan.moves.values()].some(p => p && cell(p) === cell(next)));
    });
    test(`fatigue and fresh terrain never reuse a stale route mirror=${mirror}`, () => {
        const w = world('wall', mirror); w.step(); const id = moving(w.plan)[0], next = w.plan.moves.get(id);
        w.group.find(c => c.id === id).fatigue = 1; w.step(); assert.equal(w.plan.moves.get(id), null);
        const priorRead = w.read; w.read = p => cell(p) === cell(next) ? 1 : priorRead(p); w.group.find(c => c.id === id).fatigue = 0; w.step();
        assert(![...w.plan.moves.values()].some(p => p && cell(p) === cell(next)));
    });
    test(`fresh force and health failures release before candidate work mirror=${mirror}`, () => {
        for (const change of ['strength', 'health', 'pressure']) {
            const w = world('wall', mirror); w.step(); w.arrive();
            if (change === 'health') w.group[0].hits = 1;
            else if (change === 'strength') for (const e of w.o.enemies) Object.assign(e, {x: w.goal.x, y: w.goal.y});
            else Object.assign(w.o.enemies.find(c => count(c, 'ranged_attack')), w.transform({x: 51, y: 40}));
            w.step(); assert.equal(w.baseline.state.phase, 'cooldown'); assert.equal(w.plan.moves.size, 0);
            assert(Object.values(w.plan.work).every(n => n === 0));
        }
    });
}

test('maximum local field has exact bounded cell, threat, node and edge counts', () => {
    const w = world('plain'); Object.assign(w.goal, {x: 71, y: 70});
    for (const [i, e] of w.o.enemies.entries()) Object.assign(e, {x: i, y: 0,
        body: [{type: 'move', hits: 100}, {type: 'ranged_attack', hits: 100}]});
    let reads = 0; w.read = () => {reads++; return 0;}; w.step();
    assert.equal(w.plan.status, 'planned');
    for (const k of ['cells', 'terrainReads', 'threatChecks', 'nodes', 'edges', 'routeNeighbours']) assert.equal(w.plan.work[k], groupDetourLimits[k], k);
    assert.equal(w.plan.work.neighbours, 32); assert(reads >= 1600);
});
test('oversize window rejects before field allocation or terrain work', () => {
    // Remain inside quiet admission's arrival bound, but exceed the field cap.
    const w = world('plain'); Object.assign(w.goal, {x: 80, y: 80});
    w.o.enemies.forEach((e, i) => Object.assign(e, {x: i, y: 0})); w.step();
    assert.equal(w.plan.reason, 'window-limit'); assert(Object.values(w.plan.work).every(n => n === 0));
});
test('detours do not extend the fixed production deadline', () => {
    const w = world('wall'); w.step(); w.arrive();
    // Supplied near-deadline state/frame, not a simulated 48-tick trace.
    w.state.started = 1; w.o.tick = 49; w.step();
    assert.equal(w.baseline.diagnostic.reason, 'deadline'); assert.equal(w.plan.moves.size, 0);
    assert(Object.values(w.plan.work).every(n => n === 0));
});
test('a detour outside the local window is unavailable rather than widening work', () => {
    const w = world('plain'); w.read = p => p.x === 42 && p.y >= 30 && p.y <= 50 ? 1 : 0; w.step();
    assert.equal(w.plan.reason, 'disconnected'); assert.equal(moving(w.plan).length, 0);
    assert(w.plan.work.cells < groupDetourLimits.cells);
});
test('non-plain and occupied goal cells do not become candidate routes', () => {
    for (const kind of ['swamp', 'occupied', 'reserved']) {
        const w = world('plain');
        if (kind === 'swamp') w.read = p => cell(p) === cell(w.goal) ? 2 : 0;
        if (kind === 'occupied') Object.assign(w.o.myCreeps.find(c => c.id === 'scout1'), {x: w.goal.x, y: w.goal.y});
        if (kind === 'reserved') w.reserved.add(cell(w.goal));
        w.step(); assert.equal(w.plan.reason, 'goal-unavailable');
    }
});
test('quiet assembly uses its own field; guarded contact still bypasses entirely', () => {
    const assembly = world('plain'); assembly.group[1].x = 45; assembly.step();
    assert.equal(assembly.baseline.diagnostic.phase, 'assemble'); assert.equal(assembly.plan.reason, 'bounded-assembly-field');
    assert.deepEqual(moving(assembly.plan), ['bow1']);
    const contact = world('plain'); Object.assign(contact.goal, {x: 55, y: 40});
    const e = contact.o.enemies.find(c => count(c, 'ranged_attack'));
    Object.assign(e, {x: 55, y: 40, body: [{type: 'move', hits: 100}, {type: 'ranged_attack', hits: 100}]});
    contact.step(); assert.equal(contact.baseline.diagnostic.phase, 'engage'); assert.equal(contact.plan.reason, 'not-quiet-travel');
    assert(Object.values(contact.plan.work).every(n => n === 0));
});
test('oversize reservations reject before copying or field work', () => {
    const w = world('plain'); w.reserved = new Set(Array.from({length: 15}, (_, i) => `${i},0`)); w.step();
    assert.equal(w.plan.reason, 'input-bound'); assert(Object.values(w.plan.work).every(n => n === 0));
});
test('map-edge windows clip safely without terrain reads outside the arena', () => {
    for (const mirror of [false, true]) {
        const w = world('plain');
        for (const p of [...w.group, w.goal]) {p.x -= 40; p.y -= 39; if (mirror) {p.x = 99 - p.x; p.y = 99 - p.y;}}
        if (mirror) w.o.enemies.forEach((e, i) => Object.assign(e, {x: i, y: 0}));
        w.read = p => {assert(p.x >= 0 && p.x <= 99 && p.y >= 0 && p.y <= 99); return 0;};
        w.step(); assert.equal(w.plan.status, 'planned'); assert(moving(w.plan).length);
        assert.equal(w.plan.work.cells, 245);
    }
});

for (const transpose of [false, true]) for (const mirror of [false, true])
    test(`clipped field cannot wrap around a separating wall transpose=${transpose} mirror=${mirror}`, () => {
        const w = world('plain');
        const transform = p => {
            let {x, y} = p;
            if (transpose) [x, y] = [y, x];
            return mirror ? {x: 99 - x, y: 99 - y} : {x, y};
        };
        const inverse = p => {
            let {x, y} = mirror ? {x: 99 - p.x, y: 99 - p.y} : p;
            if (transpose) [x, y] = [y, x];
            return {x, y};
        };
        for (const p of [...w.group, w.goal]) Object.assign(p, transform({x: p.x - 40, y: p.y - 39}));
        w.o.enemies.forEach((e, i) => Object.assign(e, {x: i, y: 50}));
        let open = false;
        w.read = p => {
            assert(p.x >= 0 && p.x < 100 && p.y >= 0 && p.y < 100);
            const q = inverse(p);
            return q.x === 2 && !(open && q.y === 3) ? 1 : 0;
        };
        w.step();
        assert.equal(w.plan.reason, 'disconnected');
        // Independent rectangle counts: 35x7 window, 32x7 goal-side cells.
        assert.equal(w.plan.work.cells, 245);
        assert.equal(w.plan.work.nodes, 224);
        assert.equal(w.plan.work.edges, 224 * 8);
        open = true; w.step();
        assert.equal(w.plan.status, 'planned'); assert(moving(w.plan).length);
        // One opening joins both components; six blocked cells remain.
        assert.equal(w.plan.work.nodes, 2 * (245 - 6));
        assert.equal(w.plan.work.edges, 2 * (245 - 6) * 8);
    });
