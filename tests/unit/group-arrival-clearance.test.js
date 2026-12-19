// Declared geometry and supplied outcomes, not an Arena replay or capture engine.
// Reordering candidates below are explicitly test-only. Real-loop cases use the
// production policy unchanged; no historical payload reader is imported.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {ids, range, cell, setup, safety, run as generatedRun} from '../fixtures/group-arrival-world.js';
import {adoptionFlow} from '../fixtures/opening-adoption-flow-world.js';
import {sharedExitCandidateSource} from '../fixtures/group-shared-exit-candidate.js';
import {beforePreparationSource} from '../fixtures/group-before-preparation.js';

const data = s => 'data:text/javascript;base64,' + Buffer.from(s).toString('base64');
const contestURL = new URL('../../src/strategy/flag-raid-contest.js', import.meta.url);
// Historical adverse comparisons pin the former healer anchor explicitly.
// Real-loop controls below still exercise the current runtime without substitution.
const rearAnchor = `    for (let i = 1; i < group.length; i++) {
        const member = index(group[i]);
        if (distances[member] > distances[waypoint]) waypoint = member;
    }
`;
const currentDetourSource = beforePreparationSource;
assert.equal(currentDetourSource.split(rearAnchor).length, 2);
const detourSource = currentDetourSource.replace(rearAnchor, '');
const contestSource = fs.readFileSync(contestURL, 'utf8')
    .replace("from './supported-contest.js'", `from ${JSON.stringify(new URL('../../src/strategy/supported-contest.js', import.meta.url).href)}`);
const seam = 'for (const c of [...guns, healer]) {';
assert.equal(detourSource.split(seam).length, 2);
const candidates = {};
candidates.baseline = (await import(data(contestSource.replace("'./group-travel-detour.js'",
    JSON.stringify(data(detourSource)))))).planFlagContest;
const run = options => generatedRun({planner:candidates.baseline,...options});
for (const [name, order] of [['healerFirst', 'group'],
    ['frontFirst', '[...guns].sort((a,b)=>range(a,goal)-range(b,goal)).concat(healer)']]) {
    const source = detourSource.replace(seam, `for (const c of ${order}) {`);
    candidates[name] = (await import(data(contestSource.replace("'./group-travel-detour.js'",
        JSON.stringify(data(source)))))).planFlagContest;
}
candidates.sharedExit = (await import(data(contestSource.replace("'./group-travel-detour.js'",
    JSON.stringify(data(sharedExitCandidateSource(detourSource))))))).planFlagContest;

for (const mirror of [false,true]) {
    test(`plain approach reaches defense before the fixed deadline, mirror=${mirror}`, () => {
        const result = run({mirror,corner:false});
        assert.equal(result.arrival,81); assert.equal(result.defense,82); assert.equal(result.release,null);
        assert.equal(result.rows[0].phase,'assemble');
    });
    test(`narrow corner queue consumes remaining arrival budget, mirror=${mirror}`, () => {
        const r = run({mirror});
        assert.equal(r.arrival,null); assert.deepEqual(r.release,{tick:84,reason:'deadline'});
        assert.equal(r.distance,3);
        const escape = r.transform({x:40,y:39});
        assert.equal(new Map(r.rows[0].moves).get(ids[0]),null);
        assert.deepEqual(new Map(r.rows[0].moves).get('guardR2'),escape);
        assert(r.rows.slice(0,4).every(row => new Map(row.moves).get(ids[0]) === null));
    });
    test(`blanket healer-first worsens corner progress, mirror=${mirror}`, () => {
        const baseline = run({mirror}), candidate = run({mirror,planner:candidates.healerFirst});
        assert(new Map(candidate.rows[0].moves).get(ids[0]));
        assert.equal(candidate.arrival,null); assert.deepEqual(candidate.release,baseline.release);
        assert(candidate.distance > baseline.distance + 10);
    });
    test(`front-first order does not resolve the corner deadline, mirror=${mirror}`, () => {
        const baseline = run({mirror}), candidate = run({mirror,planner:candidates.frontFirst});
        assert.equal(candidate.arrival,null); assert.deepEqual(candidate.release,baseline.release);
        assert.equal(candidate.distance,baseline.distance);
    });
    test(`sole healer exit reservation improves one step but worsens the episode, mirror=${mirror}`, () => {
        const baseline = run({mirror}), candidate = run({mirror,planner:candidates.sharedExit});
        const exit = candidate.transform({x:40,y:39});
        assert.deepEqual(new Map(candidate.rows[0].moves).get(ids[0]),exit);
        assert.equal(new Map(candidate.rows[0].moves).get('guardR2'),null);
        assert.equal(new Map(baseline.rows[0].moves).get(ids[0]),null);
        assert.equal(candidate.arrival,null); assert.equal(candidate.defense,null);
        assert.deepEqual(candidate.release,{tick:84,reason:'deadline'});
        assert(candidate.distance > baseline.distance + 10,
            'local healer progress must not be reported as improved group arrival');
    });
    test(`shared-exit candidate preserves the plain approach control, mirror=${mirror}`, () => {
        const baseline = run({mirror,corner:false});
        const candidate = run({mirror,corner:false,planner:candidates.sharedExit});
        assert.equal(candidate.arrival,baseline.arrival); assert.equal(candidate.defense,baseline.defense);
        assert.equal(candidate.release,null);
    });
    for (const displacement of ['none','partial']) test(`shared exit keeps ${displacement} displacement bounded, mirror=${mirror}`, () => {
        const candidate = run({mirror,planner:candidates.sharedExit,displacement});
        assert.equal(candidate.arrival,null); assert(candidate.release.tick <= 84);
        if (displacement === 'none') assert.deepEqual(candidate.release,{tick:57,reason:'stalled'});
    });
    test(`shared-exit reservation yields to fresh pressure, mirror=${mirror}`, () => {
        const candidate = run({mirror,planner:candidates.sharedExit,pressure:true});
        assert.equal(candidate.release.tick,55);
        assert(['unfavourable-strength','travel-pressure'].includes(candidate.release.reason));
    });
    for (const displacement of ['none','partial']) test(`unobserved ${displacement} moves never renew time, mirror=${mirror}`, () => {
        const r = run({mirror,displacement});
        assert.equal(r.arrival,null); assert(r.release.tick <= 84);
        if (displacement === 'none') assert.deepEqual(r.release,{tick:57,reason:'stalled'});
    });
    test(`fresh pressure releases the corner group, mirror=${mirror}`, () => {
        const r = run({mirror,pressure:true});
        assert.equal(r.release.tick,55); assert(['unfavourable-strength','travel-pressure'].includes(r.release.reason));
    });
    test(`configured real loop preserves corner safety and supplied capture, mirror=${mirror}`, async t => {
        let layout;
        const w = await adoptionFlow(t,{opening:false,probe:false,adoption:false,
            configurationOverrides:{flagRaidExperiment:true,raidGroupTravelDetourExperiment:true},
            configure:w=>{layout=setup(w,{mirror});w.spacing.terrainAt=layout.read;w.distinct();}});
        w.searchPath=()=>({path:[],incomplete:true,ops:0});
        let captured=false;
        for (let tick=1;tick<=48;tick++) {
            w.step(tick);
            const d=w.game.flagRaid.contest, moves=w.calls.filter(c=>c.method==='move');
            assert.equal(new Set(moves.map(c=>c.id)).size,moves.length);
            assert.equal(new Set(moves.map(cell)).size,moves.length);
            assert(!w.calls.some(c=>c.method==='moveTo'));assert(w.game.flagRaid.work.queries<=2);
            const grouped=moves.filter(c=>ids.includes(c.id));
            safety({creeps:w.spacing.creeps},layout.group,new Map(grouped.map(c=>[c.id,{x:c.x,y:c.y}])),layout.read,d);
            if (layout.goal.my===true && d.budget==='defense') {captured=true;break;}
            assert.equal(d.deadline,49);
            // Only group outcomes are supplied; other actors remain obstacles.
            w.observe(grouped);
            if (layout.group.some(c=>range(c,layout.goal)===0)) layout.goal.my=true;
        }
        assert(captured);
    });
}
