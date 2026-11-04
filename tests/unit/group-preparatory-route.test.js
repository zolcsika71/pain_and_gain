// Pinned former preparatory policy against its earlier generated comparison.
// Actual configuration/loop transport is covered by group-preparatory-runtime.
import test from 'node:test';
import assert from 'node:assert/strict';
import {blockedWorld, cell, range, assignmentReason} from '../fixtures/group-step-oracle.js';
import {safety, run as earlierTravel} from '../fixtures/group-arrival-world.js';
import {planBeforePreparationContest as planFlagContest} from '../fixtures/group-before-preparation.js';
import {groupDetourLimits} from '../../src/strategy/group-travel-detour.js';
import {planBeforePreparationDetour as planGroupTravelDetour} from '../fixtures/group-before-preparation.js';
import {planBeforeClearanceContest as planPreparatoryContest, planBeforeClearanceDetour as planPreparatoryDetour} from '../fixtures/group-before-clearance.js';

function world({symmetry = 0, kind = 'baffle', started = 35} = {}) {
    const w = blockedWorld(symmetry, kind === 'baffle'); w.state.started = started;
    if (kind === 'wall') w.read = p => p.x === 53 && p.y >= 27 && p.y <= 35 ? 1 : 0;
    if (kind === 'diagonal-wall') {
        [[40,40],[41,39],[41,40],[41,41]].forEach(([x,y], i) => Object.assign(w.group[i], {x,y}));
        Object.assign(w.goal, {x:80,y:8}); w.o.tick = 1; w.state.started = 1;
        w.frame = w.group.map(({id,x,y}) => ({id,x,y:y+1}));
        w.read = p => p.x === 42 && p.y >= 38 && p.y <= 42 ? 1 : 0;
    }
    return w;
}
function run(policy, options = {}, mask = 15, {enabled = true, defenseExpiry = false} = {}) {
    const w = world(options), rows = [], originalStart = w.state.started, deadline = originalStart + 48;
    let defense = null, capture = null, release = null;
    for (; w.o.tick <= deadline + 50; w.o.tick++) {
        const p = policy(w.o, w.state, w.frame, {read:w.read, occupied:new Set(w.o.creeps.map(cell)), groupTravelDetour:enabled});
        safety(w.o, w.group, p.moves, w.read, p.diagnostic);
        const next = w.group.map(c => p.moves.get(c.id) ?? c);
        assert.equal(assignmentReason(w, next), null);
        rows.push({tick:w.o.tick,phase:p.diagnostic.phase,reason:p.diagnostic.reason,
            moves:[...p.moves],detour:p.diagnostic.detour,positions:w.group.map(({x,y}) => ({x,y}))});
        if (p.diagnostic.phase === 'withdraw') {
            release = {tick:w.o.tick, reason:p.diagnostic.reason};
            assert.equal(p.moves.size, 0); assert.equal(p.state.until, w.o.tick + 5); break;
        }
        assert.equal(p.state.started, originalStart);
        if (p.diagnostic.budget === 'defense') {
            defense ??= w.o.tick; assert.equal(p.diagnostic.deadline, defense + 48);
            if (!defenseExpiry) break;
        } else assert.equal(p.diagnostic.deadline, p.diagnostic.budget === 'capture-confirmation' ? deadline + 1 : deadline);
        w.frame = w.group.map(({id,x,y}) => ({id,x,y})); w.state = p.state;
        w.group.forEach((c,i) => {if (mask & (1 << i)) Object.assign(c, {x:next[i].x,y:next[i].y});});
        // Capture is explicitly supplied only after a member occupies the flag.
        if (w.group.some(c => range(c, w.goal) === 0)) {w.goal.my = true; capture ??= w.o.tick + 1;}
    }
    assert(defense !== null || release !== null);
    return {defense,capture,release,rows,distance:Math.max(...w.group.map(c => range(c,w.goal)))};
}
const admission = w => ({state:w.state,moves:new Map(w.group.map(c => [c.id,null])),diagnostic:{phase:'travel',budget:'travel'}});

for (let symmetry = 0; symmetry < 8; symmetry++) test(`preparatory routing reaches defense within the original clock, symmetry=${symmetry}`, () => {
    const before = run(planFlagContest, {symmetry}), after = run(planPreparatoryContest, {symmetry});
    assert.deepEqual(before.release, {tick:44,reason:'stalled'});
    assert.equal(after.defense, 82); assert.equal(after.capture, 82); assert.equal(after.release, null);
    assert.equal(after.rows[0].detour.work.cells, 1536);
    assert(after.rows[0].moves.some(([,p]) => p));
    assert.equal(after.rows[0].detour.work.routeNeighbours, 0);
    assert(after.rows[0].detour.work.nodes <= after.rows[0].detour.work.cells);
});
for (const [kind, defense] of [['plain',80],['diagonal-wall',42]]) test(`successful ${kind} control keeps its defense tick`, () => {
    assert.equal(run(planFlagContest,{kind}).defense,defense);
    assert.equal(run(planPreparatoryContest,{kind}).defense,defense);
});
test('tight plain deadline still succeeds without the earlier window-fit delay', () => {
    assert.equal(run(planPreparatoryContest,{kind:'plain',started:33}).defense,80);
});
test('the adverse wall remains unsuccessful and now releases earlier', () => {
    const before = run(planFlagContest,{kind:'wall'}), after = run(planPreparatoryContest,{kind:'wall'});
    assert.deepEqual(before.release,{tick:83,reason:'deadline'}); assert.equal(before.distance,39);
    assert.deepEqual(after.release,{tick:48,reason:'stalled'}); assert.equal(after.distance,41);
    assert.equal(after.defense,null); assert.equal(after.capture,null);
});
test('disabled policy matches the entire ordinary lifecycle and moves', () => {
    assert.deepEqual(run(planPreparatoryContest,{},15,{enabled:false}),run(planFlagContest,{},15,{enabled:false}));
});
test('successful capture keeps fixed defense expiry and complete release', () => {
    const r = run(planPreparatoryContest,{},15,{defenseExpiry:true});
    assert.equal(r.defense,82); assert.deepEqual(r.release,{tick:130,reason:'defense-deadline'});
});
for (let mask = 0; mask < 16; mask++) test(`partial supplied arrivals preserve safety and bounded release, mask=${mask}`, () => {
    const r = run(planPreparatoryContest,{},mask);
    assert(r.defense !== null ? r.defense <= 84 : r.release.tick <= 84);
    if (mask === 0) assert.deepEqual(r.release,{tick:44,reason:'stalled'});
    if (mask === 15) assert.equal(r.defense,82);
});
test('already-fitting geometry retains the exact original selector result', () => {
    const w = world({kind:'plain'}); Object.assign(w.goal,{x:70,y:30});
    const a = admission(w);
    assert.deepEqual(planPreparatoryDetour(w.o,a,{read:w.read}),planGroupTravelDetour(w.o,a,{read:w.read}));
});
test('the zero-padding 1600-cell case stays in one field and original work caps', () => {
    const w = world({kind:'plain'});
    [[40,40],[41,39],[41,40],[41,41]].forEach(([x,y],i) => Object.assign(w.group[i],{x,y}));
    Object.assign(w.goal,{x:79,y:2}); let reads = 0;
    // Declared maximal supported enemy roster, not the fixed match preset.
    w.o.enemies.forEach(c => {c.body = [{type:'move',hits:100},{type:'ranged_attack',hits:100}];});
    const p = planPreparatoryDetour(w.o,admission(w),{read:()=>{reads++;return 0;}});
    assert.equal(p.status,'planned'); assert.equal(reads,1600); assert.equal(p.work.cells,1600);
    assert.equal(p.work.threatChecks,22400);
    assert(p.work.nodes <= 1600); assert.equal(p.work.edges,8*p.work.nodes); assert.equal(p.work.routeNeighbours,0);
    for (const [k,n] of Object.entries(p.work)) assert(n <= groupDetourLimits[k],k);
    for (const c of [...w.group,w.goal]) assert(c.x >= p.window.x0 && c.x <= p.window.x1 && c.y >= p.window.y0 && c.y <= p.window.y1);
});
test('endpoints that cannot fit reject before terrain work', () => {
    const w = world({kind:'plain'}); Object.assign(w.goal,{x:99,y:99});
    const p = planPreparatoryDetour(w.o,admission(w),{read:()=>assert.fail('unfittable read')});
    assert.equal(p.reason,'window-limit'); assert(Object.values(p.work).every(n => n === 0));
});
test('goal blockage and supplied goal reservation preserve original-map fallback', () => {
    const w = world({kind:'plain'}), a = admission(w);
    for (const options of [{read:p=>cell(p) === cell(w.goal) ? 1 : 0},{read:w.read,reserved:new Set([cell(w.goal)])}]) {
        const p = planPreparatoryDetour(w.o,a,options);
        assert.equal(p.reason,'goal-unavailable'); assert.deepEqual(p.moves,a.moves);
        assert.equal(p.work.nodes,0); assert.equal(p.work.neighbours,0);
    }
});
test('priority-reserved candidate destinations are never returned', () => {
    const w = world(), a = admission(w), p = planPreparatoryDetour(w.o,a,{read:w.read});
    const reserved = new Set([...p.moves.values()].filter(Boolean).map(cell)); assert(reserved.size > 0);
    const q = planPreparatoryDetour(w.o,a,{read:w.read,reserved});
    for (const n of q.moves.values()) if (n) assert(!reserved.has(cell(n)));
    assert.equal(assignmentReason(w,w.group.map(c=>q.moves.get(c.id)??c),reserved),null);
});
for (let actor = 0; actor < 4; actor++) test(`fatigued member holds without assuming a vacancy, actor=${actor}`, () => {
    const w = world(); w.group[actor].fatigue = 1;
    const p = planPreparatoryDetour(w.o,admission(w),{read:w.read});
    assert.equal(p.moves.get(w.group[actor].id),null);
    assert.equal(assignmentReason(w,w.group.map(c=>p.moves.get(c.id)??c)),null);
});
test('fresh capability and deadline failures release before preparing a field', () => {
    for (const change of [w=>{w.group[0].hits=1;},w=>{w.o.tick=83;}]) {
        const w = world(); change(w);
        const p = planPreparatoryContest(w.o,w.state,w.frame,{read:()=>assert.fail('withdrawal terrain read'),occupied:new Set(w.o.creeps.map(cell)),groupTravelDetour:true});
        assert.equal(p.diagnostic.phase,'withdraw'); assert.equal(p.moves.size,0); assert.equal(p.diagnostic.detour,undefined);
    }
});
test('oversized assembly behavior remains unchanged', () => {
    const w = world(); Object.assign(w.group[1],{x:90,y:70}); const a = admission(w); a.diagnostic.phase='assemble';
    const p = planPreparatoryDetour(w.o,a,{read:w.read});
    assert.deepEqual(p,planGroupTravelDetour(w.o,a,{read:w.read})); assert.equal(p.reason,'window-limit');
});
for (const mirror of [false,true]) {
    test(`earlier corner regression retains the exact episode, mirror=${mirror}`, () => {
        const {transform: candidateTransform, ...after} = earlierTravel({mirror,planner:planPreparatoryContest});
        const {transform: originalTransform, ...before} = earlierTravel({mirror});
        assert.deepEqual(after,before);
        assert.deepEqual(candidateTransform({x:40,y:39}),originalTransform({x:40,y:39}));
    });
    test(`earlier long plain approach does not lose its capture deadline, mirror=${mirror}`, () => {
        const before = earlierTravel({mirror,corner:false}), after = earlierTravel({mirror,corner:false,planner:planPreparatoryContest});
        assert.equal(before.defense,82); assert(after.defense !== null && after.defense <= before.defense);
        assert.equal(after.release,null);
    });
    test(`fresh pressure retains prior admission release, mirror=${mirror}`, () => {
        const before = earlierTravel({mirror,pressure:true}), after = earlierTravel({mirror,pressure:true,planner:planPreparatoryContest});
        assert.deepEqual(after.release,before.release); assert.equal(after.release.tick,55);
    });
}
