// Generated production clearance regressions; historical controls are pinned separately.
import test from 'node:test';
import assert from 'node:assert/strict';
import {wallWorld} from '../fixtures/group-wall-witness.js';
import {blockedWorld, cell, range, assignmentReason} from '../fixtures/group-step-oracle.js';
import {safety, run as cornerRun} from '../fixtures/group-arrival-world.js';
import {planClearanceContest, planClearanceDetour} from '../fixtures/group-clearance-candidate.js';
import {planBeforeClearanceContest as planFlagContest,
    planBeforeClearanceDetour as planGroupTravelDetour} from '../fixtures/group-before-clearance.js';
import {groupDetourLimits} from '../../src/strategy/group-travel-detour.js';

function run({kind = 'wall', symmetry = 0, mask = 15, enabled = true,
    planner = planClearanceContest, expiry = false, started = 35} = {}) {
    const w = kind === 'wall' ? wallWorld(symmetry) : blockedWorld(symmetry, kind === 'baffle');
    w.state.started = started;
    const deadline = started + 48, rows = [];
    let defense = null, capture = null;
    for (; w.o.tick <= deadline + 50; w.o.tick++) {
        const p = planner(w.o,w.state,w.frame,{read:w.read,
            occupied:new Set(w.o.creeps.map(cell)),groupTravelDetour:enabled});
        safety(w.o,w.group,p.moves,w.read,p.diagnostic);
        const next = w.group.map(c => p.moves.get(c.id) ?? c);
        assert.equal(assignmentReason(w,next),null);
        rows.push({tick:w.o.tick,positions:w.group.map(({x,y})=>({x,y})),
            moves:[...p.moves],diagnostic:p.diagnostic});
        if (p.diagnostic.phase === 'withdraw') {
            assert.equal(p.moves.size,0); assert.equal(p.state.until,w.o.tick+5);
            return {defense,capture,release:{tick:w.o.tick,reason:p.diagnostic.reason},rows};
        }
        assert.equal(p.state.started,started);
        if (p.diagnostic.budget === 'defense') {
            defense ??= w.o.tick; assert.equal(p.diagnostic.deadline,defense+48);
            if (!expiry) return {defense,capture,release:null,rows};
        } else assert.equal(p.diagnostic.deadline,
            p.diagnostic.budget === 'capture-confirmation' ? deadline+1 : deadline);
        w.frame = w.group.map(({id,x,y})=>({id,x,y})); w.state = p.state;
        w.group.forEach((c,i) => {if (mask & (1<<i)) Object.assign(c,{x:next[i].x,y:next[i].y});});
        if (w.group.some(c=>range(c,w.goal)===0)) {w.goal.my=true;capture??=w.o.tick+1;}
    }
    assert.fail('missing bounded release');
}
const admission = w => ({state:w.state,moves:new Map(w.group.map(c=>[c.id,null])),
    diagnostic:{phase:'travel',budget:'travel'}});

for (let symmetry=0;symmetry<8;symmetry++) {
    test(`coordinated wall clearance completes on original deadline, symmetry=${symmetry}`,()=>{
        const r=run({symmetry}); assert.equal(r.defense,83); assert.equal(r.capture,82);
        assert.equal(r.release,null);
        assert.equal(r.rows[0].diagnostic.detour.work.routeNeighbours,8);
        assert(r.rows[0].diagnostic.detour.work.nodes>r.rows[0].diagnostic.detour.work.cells);
    });
    for (const [kind,tick] of [['baffle',82],['plain',80]]) {
        test(`${kind} control keeps its defense tick, symmetry=${symmetry}`,()=>{
            const r=run({kind,symmetry}); assert.equal(r.defense,tick);assert.equal(r.release,null);
        });
    }
}
for (let mask=0;mask<16;mask++) test(`partial arrivals remain safe and bounded, mask=${mask}`,()=>{
    const r=run({mask});
    assert(r.defense!==null?r.defense<=84:r.release.tick<=84);
    if(mask===0)assert.deepEqual(r.release,{tick:44,reason:'stalled'});
    if(mask===15)assert.equal(r.defense,83);
});
test('defense expiration and full release remain fixed',()=>{
    const r=run({expiry:true});assert.equal(r.defense,83);
    assert.deepEqual(r.release,{tick:131,reason:'defense-deadline'});
});
test('disabled candidate matches ordinary lifecycle and movement exactly',()=>{
    assert.deepEqual(run({enabled:false}),run({enabled:false,planner:planFlagContest}));
});
test('the tighter plain deadline is not delayed',()=>assert.equal(run({kind:'plain',started:33}).defense,80));

test('forecast exclusions never override physical reservations',()=>{
    const w=wallWorld(),a=admission(w),p=planClearanceDetour(w.o,a,{read:w.read});
    const reserved=new Set([...p.moves.values()].filter(Boolean).map(cell));
    const q=planClearanceDetour(w.o,a,{read:w.read,reserved});
    assert.equal(assignmentReason(w,w.group.map(c=>q.moves.get(c.id)??c),reserved),null);
    for(const n of q.moves.values())if(n)assert(!reserved.has(cell(n)));
});
for(let actor=0;actor<4;actor++)test(`fatigued actor stays put, actor=${actor}`,()=>{
    const w=wallWorld();w.group[actor].fatigue=1;
    const p=planClearanceDetour(w.o,admission(w),{read:w.read});
    assert.equal(p.moves.get(w.group[actor].id),null);
    assert.equal(assignmentReason(w,w.group.map(c=>p.moves.get(c.id)??c)),null);
});
test('two floods and forecast stay within existing overall work ceilings',()=>{
    const w=blockedWorld(0,false);
    [[40,40],[41,39],[41,40],[41,41]].forEach(([x,y],i)=>Object.assign(w.group[i],{x,y}));
    Object.assign(w.goal,{x:79,y:2});let reads=0;
    w.o.enemies.forEach(c=>{c.body=[{type:'move',hits:100},{type:'ranged_attack',hits:100}];});
    const p=planClearanceDetour(w.o,admission(w),{read:()=>{reads++;return 0;}});
    assert.equal(p.status,'planned');assert.equal(reads,1600);assert.equal(p.work.threatChecks,22400);
    assert.equal(p.work.routeNeighbours,8);assert(p.work.nodes>1600);
    assert.equal(p.work.edges,p.work.nodes*8);
    for(const [key,n] of Object.entries(p.work))assert(n<=groupDetourLimits[key],key);
});
test('unfittable and unavailable goals retain unchanged fallback',()=>{
    const w=wallWorld(),a=admission(w);
    const p=planClearanceDetour(w.o,a,{read:w.read,reserved:new Set([cell(w.goal)])});
    assert.equal(p.reason,'goal-unavailable');assert.deepEqual(p.moves,a.moves);
    Object.assign(w.goal,{x:99,y:99});
    const q=planClearanceDetour(w.o,a,{read:()=>assert.fail('unfittable terrain read')});
    assert.equal(q.reason,'window-limit');assert(Object.values(q.work).every(n=>n===0));
});
test('assembly with actual moves retains the original implementation result',()=>{
    const w=blockedWorld(0,false);Object.assign(w.group[1],{x:55,y:30});
    const a=admission(w);a.diagnostic.phase='assemble';
    const p=planClearanceDetour(w.o,a,{read:w.read});
    assert.equal(p.reason,'bounded-assembly-field');assert([...p.moves.values()].some(Boolean));
    assert.deepEqual(p,planGroupTravelDetour(w.o,a,{read:w.read}));
});
test('already-fitting travel retains the original complete selection',()=>{
    const w=blockedWorld(0,false);Object.assign(w.goal,{x:70,y:30});const a=admission(w);
    assert.deepEqual(planClearanceDetour(w.o,a,{read:w.read}),planGroupTravelDetour(w.o,a,{read:w.read}));
});
for(const mirror of [false,true])test(`earlier corner and pressure controls stay unchanged, mirror=${mirror}`,()=>{
    for(const pressure of [false,true]){
        const {transform:a,...after}=cornerRun({mirror,pressure,planner:planClearanceContest});
        const {transform:b,...before}=cornerRun({mirror,pressure,planner:planFlagContest});
        assert.deepEqual(after,before);assert.deepEqual(a({x:40,y:39}),b({x:40,y:39}));
    }
});
