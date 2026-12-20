// Configured-loop boundary regression. Exact frozen-source/collector execution is
// qualified separately; these overrides and CPU stubs are not a native build load.
import test from 'node:test';
import assert from 'node:assert/strict';
import {adoptionFlow} from '../fixtures/opening-adoption-flow-world.js';
import {mixedClockMiddleWorld} from '../fixtures/mixed-clock-middle-world.js';
import {checkLocalGroupPublicFrame as proof} from '../fixtures/local-flag-group-public-proof.js';
import {range} from '../fixtures/local-flag-group-world.js';
import {buildId as build} from '../../src/debug/build-id.js';

for (const unlock of [150, 151]) test(`real late admission across the middle boundary, unlock=${unlock}`, async t => {
    const scene = mixedClockMiddleWorld(unlock);
    const w = await adoptionFlow(t, {opening: false, probe: false, adoption: false,
        configurationOverrides: {flagRaidExperiment: true, raidRangedFocusExperiment: true,
            raidHealingRedistributionExperiment: true, raidEarlyFlagPriorityExperiment: true,
            raidGroupTravelDetourExperiment: true, raidLocalGroupExperiment: true},
        configure: scene.configure});
    w.searchPath = () => ({path: [], incomplete: true, ops: 0});
    let birth, stationary, admission, defense, firstArmyMoves;
    const active = [], middle = [], opening = [];
    for (let tick = 1; tick <= 250; tick++) {
        scene.beforeTick(w, tick);
        w.step(tick);
        birth ??= structuredClone(w.game);
        const checked = proof(w.logs, {build, birth, read: scene.read, enabled: true});
        assert.equal(w.game.creeps.length, 28);
        assert(w.game.creeps.every(c => c.hits === c.hitsMax));
        const positions = w.game.creeps.map(({id, x, y}) => ({id, x, y}));
        if (tick === 1) firstArmyMoves = w.calls.filter(c => c.method === 'move' && !c.id.startsWith('scout')).length;
        if (tick === 2) stationary = positions;
        if (tick >= 2 && tick <= unlock) assert.deepEqual(positions, stationary, 'no invented displacement before unlock');
        if (checked.exercise === 1) {
            active.push(tick);
            (tick <= 150 ? opening : middle).push(tick);
            const c = w.game.flagRaid.contest;
            if (admission === undefined) {
                admission = tick;
                assert.equal(c.budget, 'travel');
                assert.equal(c.deadline, unlock + 48);
                const healer = w.game.creeps[c.members[0]], flag = w.game.flags[c.flag];
                const third = w.game.creeps.find(u => u.id === 'guardR2');
                assert.equal(range(healer, third), 24);
                assert.equal(range(healer, third) - 3 + Math.max(0, range(healer, flag) - 3), 50);
            }
            if (c.budget === 'defense') defense ??= tick;
            assert.equal(c.phase, c.budget === 'defense' ? 'guard' : c.budget === 'travel' ? 'travel' : 'capture-pending');
        }
        scene.afterTick(w, tick);
    }
    assert.equal(firstArmyMoves, 12);
    assert.equal(admission, unlock);
    assert.equal(defense, unlock + 31);
    assert.deepEqual(active, Array.from({length: 60}, (_, i) => unlock + i));
    assert.equal(opening.length, unlock === 150 ? 1 : 0);
    assert.deepEqual(middle, Array.from({length: unlock === 150 ? 59 : 60}, (_, i) => 151 + i));
    const tail = active.filter(tick => tick >= 201);
    assert.equal(tail.length, unlock === 150 ? 9 : 10);
    assert.equal(new Set([...opening, ...middle, ...tail]).size, 60);
    t.diagnostic(JSON.stringify({generated: true, unlock, admission, defense,
        opening: opening.length, middle: middle.length, tail: tail.length}));
});
