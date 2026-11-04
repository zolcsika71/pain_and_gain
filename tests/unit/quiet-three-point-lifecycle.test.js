// Generated observations and supplied move/stay outcomes; no Arena engine,
// enemy AI, retained replay reader or performance measurement.
import test from 'node:test';
import assert from 'node:assert/strict';
import {planFlagContest, validFlagContestState} from '../../src/strategy/flag-raid-contest.js';
import {presetFixture} from '../fixtures/secondary-generated-world.js';
import {safety, cell, range} from '../fixtures/group-arrival-world.js';

const ids = ['medic', 'bow1', 'bow2', 'guardR2'];
function world(symmetry) {
    const o = presetFixture(); o.tick = 2;
    o.myCreeps.forEach((c, i) => Object.assign(c, {x:5+i%4,y:80+Math.floor(i/4)}));
    o.enemies.forEach((c, i) => Object.assign(c, {x:90+i%4,y:90+Math.floor(i/4)}));
    const group = ids.map(id => o.myCreeps.find(c => c.id === id));
    [[30,40],[30,41],[31,40],[31,41]].forEach(([x,y],i) => Object.assign(group[i], {x,y}));
    const points = {centre:[90,90,false], north:[5,5,true], south:[90,88,false],
        east:[45,40,false], west:[92,88,false], near:[94,90,false], far:[92,90,false]};
    for (const f of o.flags) { const [x,y,my] = points[f.id]; Object.assign(f, {x,y,my}); }
    const project = ({x,y}) => {
        if (symmetry & 1) [x,y] = [y,x];
        if (symmetry & 2) x = 99-x;
        if (symmetry & 4) y = 99-y;
        return {x,y};
    };
    o.creeps = [...o.myCreeps, ...o.enemies];
    for (const c of [...o.creeps, ...o.flags]) Object.assign(c, project(c));
    return {o, group, goal:o.flags.find(f => f.id === 'east'), project};
}
const frame = w => w.o.creeps.map(({id,x,y}) => ({id,x,y}));
function plan(w, previous, before, detour) {
    const inputs = JSON.stringify([w.o, previous, before]);
    const p = planFlagContest(w.o, previous, before, {read:() => 0,
        occupied:new Set(w.o.creeps.map(cell)), groupTravelDetour:detour});
    assert.equal(JSON.stringify([w.o, previous, before]), inputs);
    safety(w.o, w.group, p.moves, () => 0, p.diagnostic);
    assert(validFlagContestState(p.state, w.o.tick, w.o.myCreeps.map(c => c.id), w.o.flags));
    return p;
}
function pinned(p, tick) {
    assert.equal(p.state.phase, 'active');
    assert.equal(p.state.flagId, 'east');
    assert.deepEqual(p.state.ids, ids);
    assert.equal(p.state.started, 2, 'progress never renews travel');
    const defense = p.state.defenseStarted;
    if (defense !== null) {
        assert(tick < defense + 48, 'defense has an absolute deadline');
        assert.equal(p.diagnostic.deadline, defense + 48);
    } else if (p.state.arrivalWait !== null) {
        assert.equal(tick, 50); assert.equal(p.state.arrivalWait, 50);
        assert.equal(p.diagnostic.deadline, 51);
        assert([...p.moves.values()].every(p => p === null));
    } else {
        assert(tick < 50, 'travel cannot borrow defense time');
        assert.equal(p.diagnostic.deadline, 50);
    }
}

for (let symmetry = 0; symmetry < 8; symmetry++) for (const detour of [false, true]) {
    test(`three-point lifecycle under all 16 repeated move/stay masks, symmetry=${symmetry}, detour=${detour}`, () => {
        for (let mask = 0; mask < 16; mask++) {
            const w = world(symmetry); let state = null, before = null, defense = null, release = null;
            for (let tick = 2; tick <= 99; tick++) {
                w.o.tick = tick;
                const p = plan(w, state, before, detour);
                if (p.state.phase === 'cooldown') { release = p; break; }
                pinned(p, tick);
                if (p.state.defenseStarted !== null) {
                    defense ??= p.state.defenseStarted;
                    assert.equal(p.state.defenseStarted, defense, 'defense cannot restart');
                    assert(w.goal.my === true && w.group.every(c => range(c, w.goal) <= 3));
                }
                before = frame(w); state = p.state;
                for (const [i,c] of w.group.entries()) {
                    const next = p.moves.get(c.id);
                    if (next && mask & (1 << i)) Object.assign(c, next);
                }
                assert(w.group.slice(1).every(c => range(c, w.group[0]) <= 3));
                // Supply ownership only after an observed gun reaches the cell.
                // This is a declared observation, not simulated capture resolution.
                if (w.group.slice(1).some(c => range(c, w.goal) === 0)) w.goal.my = true;
            }
            assert(release, `mask${mask} must release by tick99`);
            assert.equal(release.moves.size, 0);
            assert.equal(release.state.until, w.o.tick + 5);
            if (mask === 0) { assert.equal(w.o.tick, 5); assert.equal(release.diagnostic.reason, 'stalled'); }
            if (mask === 15) { assert(defense !== null); assert.equal(release.diagnostic.reason, 'defense-deadline'); }
            for (let t = w.o.tick + 1; t < release.state.until; t++) {
                w.o.tick = t; const recovery = plan(w, release.state, frame(w), detour);
                assert.equal(recovery.diagnostic.phase, 'cooldown');
                assert.equal(recovery.state.until, release.state.until); assert.equal(recovery.moves.size, 0);
            }
        }
    });

    test(`distant ownership oscillation cannot replenish travel, symmetry=${symmetry}, detour=${detour}`, () => {
        const w = world(symmetry); let p = plan(w, null, null, detour);
        for (let tick = 3; tick <= 50; tick++) {
            const before = frame(w); w.o.tick = tick;
            w.goal.my = tick % 2 === 1; // External ownership observations, no group movement.
            p = plan(w, p.state, before, detour);
            if (tick < 50) { pinned(p, tick); assert.equal(p.state.defenseStarted, null); }
        }
        assert.equal(p.diagnostic.reason, 'deadline'); assert.equal(p.state.until, 55);
    });

    test(`partial arrival does not bypass current capability or pressure, symmetry=${symmetry}, detour=${detour}`, () => {
        for (const mask of [0, 7, 8, 15]) for (const fault of ['injury', 'heal', 'weapon', 'move', 'pressure', 'fatigue']) {
            const w = world(symmetry), admitted = plan(w, null, null, detour), before = frame(w);
            for (const [i,c] of w.group.entries()) {
                const next = admitted.moves.get(c.id);
                if (next && mask & (1 << i)) Object.assign(c, next);
            }
            if (fault === 'injury') w.group[1].hits = 1;
            if (['heal', 'weapon', 'move'].includes(fault)) {
                const actor = fault === 'heal' ? w.group[0] : w.group[1];
                const type = fault === 'weapon' ? 'ranged_attack' : fault;
                actor.body.filter(p => p.type === type).forEach(p => { p.hits = 0; });
            }
            if (fault === 'pressure') {
                const foe = w.o.enemies.find(c => c.body.some(p => p.type === 'ranged_attack'));
                // Supplied enemy observation, independent of its prior position/AI.
                Object.assign(foe, {x:w.group[0].x + (symmetry & 2 ? -4 : 4), y:w.group[0].y});
            }
            if (fault === 'fatigue') w.group.forEach(c => { c.fatigue = 1; });
            w.o.tick = 3; const p = plan(w, admitted.state, before, detour);
            if (fault === 'fatigue') {
                pinned(p, 3); assert([...p.moves.values()].every(p => p === null));
            } else {
                assert.equal(p.diagnostic.phase, 'withdraw', `${fault}, mask${mask}`);
                assert.equal(p.diagnostic.reason, fault === 'pressure' ? 'travel-pressure' : 'capability-or-health');
                assert.equal(p.moves.size, 0); assert.equal(p.state.until, 8);
            }
        }
    });

    test(`deadline needs observed capture and only one confirmation, symmetry=${symmetry}, detour=${detour}`, () => {
        for (const ownership of [false, true]) {
            const w = world(symmetry), admitted = plan(w, null, null, detour);
            // A bounded seam fixture retains the admitted bindings, clock and roles.
            // Supply a final-step observation at the boundary; no intervening path claimed.
            [[44,40],[45,40],[44,41],[45,41]].forEach(([x,y],i) => Object.assign(w.group[i], w.project({x,y})));
            const before = frame(w); before.find(c => c.id === ids[1]).x += 1;
            const retained = {...admitted.state,stalls:0};
            assert(validFlagContestState(retained, 49, w.o.myCreeps.map(c => c.id), w.o.flags));
            w.o.tick = 50;
            let p = plan(w, retained, before, detour);
            pinned(p, 50); assert.equal(p.diagnostic.phase, 'capture-pending');
            assert.equal(p.state.defenseStarted, null);
            w.goal.my = ownership; w.o.tick = 51;
            p = plan(w, p.state, frame(w), detour);
            if (!ownership) {
                assert.equal(p.diagnostic.reason, 'capture-unconfirmed'); assert.equal(p.moves.size, 0);
            } else {
                pinned(p, 51); assert.equal(p.state.defenseStarted, 51);
                // A separate supplied loss branch must release, never restart travel.
                w.goal.my = false; w.o.tick = 52;
                const lost = plan(w, p.state, frame(w), detour);
                assert.equal(lost.diagnostic.reason, 'territory-lost'); assert.equal(lost.moves.size, 0);
                w.goal.my = true;
                for (let tick = 52; tick <= 99; tick++) {
                    w.o.tick = tick; p = plan(w, p.state, frame(w), detour);
                    if (tick < 99) { pinned(p, tick); assert.equal(p.state.defenseStarted, 51); }
                }
                assert.equal(p.diagnostic.reason, 'defense-deadline'); assert.equal(p.state.until, 104);
            }
        }
    });
}
