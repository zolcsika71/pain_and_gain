// Whole-group passage with declared geometry and supplied independent arrivals.
import test from 'node:test';
import assert from 'node:assert/strict';
import {ids, range, cell, setup, safety, run} from '../fixtures/group-arrival-world.js';
import {adoptionFlow} from '../fixtures/opening-adoption-flow-world.js';

const transforms = Array.from({length:8}, (_,i) => p => {
    let {x,y} = p;
    if (i & 1) [x,y] = [y,x];
    if (i & 2) x = 99-x;
    if (i & 4) y = 99-y;
    return {x,y};
});
for (const [i,transform] of transforms.entries()) test(`rear waypoint clears whole-group passage before deadline, symmetry=${i}`, () => {
    const result = run({transform});
    assert(result.arrival !== null && result.arrival < 84);
    assert(result.defense !== null && result.defense <= 84);
    assert.equal(result.release,null);
    assert(result.distance <= 3);
});
for (let mask=0; mask<16; mask++) test(`independent first-step outcomes preserve passage bounds, subset=${mask}`, () => {
    const result = run({firstSubset:mask});
    assert(result.defense !== null || result.release?.tick <= 84);
});
for (const displacement of ['none','partial']) test(`rear waypoint keeps ${displacement} displacement bounded`, () => {
    const result = run({displacement});
    assert.equal(result.arrival,null);
    assert(result.release.tick <= 84);
    if (displacement === 'none') assert.deepEqual(result.release,{tick:57,reason:'stalled'});
});
for (const mirror of [false,true]) {
    test(`rear waypoint preserves the long plain approach, mirror=${mirror}`, () => {
        const result = run({mirror,corner:false});
        assert.equal(result.arrival,81);
        assert.equal(result.defense,82);
        assert.equal(result.release,null);
    });
    test(`rear waypoint yields to fresh pressure, mirror=${mirror}`, () => {
        const result = run({mirror,pressure:true});
        assert.equal(result.release.tick,55);
        assert(['unfavourable-strength','travel-pressure'].includes(result.release.reason));
    });
    test(`configured runtime clears corner within30 ticks, mirror=${mirror}`, async t => {
        let layout;
        const w = await adoptionFlow(t,{opening:false,probe:false,adoption:false,
            configurationOverrides:{flagRaidExperiment:true,raidGroupTravelDetourExperiment:true},
            configure:w => {layout=setup(w,{mirror});w.spacing.terrainAt=layout.read;w.distinct();}});
        w.searchPath=()=>({path:[],incomplete:true,ops:0});
        let defense = null;
        for (let tick=1; tick<=30; tick++) {
            w.step(tick);
            const d=w.game.flagRaid.contest, moves=w.calls.filter(c=>c.method==='move');
            assert.equal(new Set(moves.map(c=>c.id)).size,moves.length);
            assert.equal(new Set(moves.map(cell)).size,moves.length);
            assert(!w.calls.some(c=>c.method==='moveTo'));
            assert(w.game.flagRaid.work.queries<=2);
            const groupMoves=moves.filter(c=>ids.includes(c.id));
            safety({creeps:w.spacing.creeps},layout.group,new Map(groupMoves.map(c=>[c.id,c])),layout.read,d);
            if (d.budget==='defense') {defense=tick;break;}
            assert.equal(d.deadline,49);
            w.observe(groupMoves);
            if (layout.group.some(c=>range(c,layout.goal)===0)) layout.goal.my=true;
        }
        assert(defense !== null && defense <= 30);
    });
}
