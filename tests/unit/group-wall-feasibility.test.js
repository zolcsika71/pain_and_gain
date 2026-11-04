// Supplied generated path: proves feasibility, not production route selection.
import test from 'node:test';
import assert from 'node:assert/strict';
import {wallWorld, wallWitness} from '../fixtures/group-wall-witness.js';
import {assignmentReason, cell, range} from '../fixtures/group-step-oracle.js';
import {planFlagContest} from '../../src/strategy/flag-raid-contest.js';

const frame = w => w.group.map(({id,x,y}) => ({id,x,y}));
const positions = (w, row) => row.map(([x,y]) => w.transform({x,y}));
const plan = w => planFlagContest(w.o, w.state, w.frame, {
    read:w.read, occupied:new Set(w.o.creeps.map(cell)), groupTravelDetour:true,
});

for (let symmetry = 0; symmetry < 8; symmetry++) {
    test(`wall witness reaches defense before original deadline with independent support, symmetry=${symmetry}`, () => {
        const w = wallWorld(symmetry);
        assert.equal(wallWitness.length, 42);
        assert.deepEqual(positions(w, wallWitness[0]), w.group.map(({x,y}) => ({x,y})));
        let captureTick = null;
        for (let step = 0; step < wallWitness.length - 1; step++) {
            const p = plan(w), next = positions(w, wallWitness[step + 1]);
            assert.equal(p.diagnostic.phase, 'travel');
            assert.equal(p.state.started, 35);
            assert.equal(p.diagnostic.deadline, 83);
            // The supplied witness is deliberately not p.moves. It is separately
            // certified against fresh observed occupancy, terrain and pressure.
            assert.equal(assignmentReason(w, next), null, `edge ${step}`);
            for (let mask = 0; mask < 16; mask++) {
                const actual = next.map((n,i) => mask & (1 << i) ? n : w.group[i]);
                assert(actual.slice(1).every(g => range(g, actual[0]) <= 3));
                assert.equal(new Set(actual.map(cell)).size, 4);
            }
            w.frame = frame(w); w.state = p.state;
            w.group.forEach((c,i) => Object.assign(c, next[i]));
            w.o.tick++;
            if (w.group.slice(1).some(c => range(c, w.goal) === 0)) {
                w.goal.my = true; captureTick ??= w.o.tick;
            }
        }
        assert.equal(w.o.tick, 82);
        assert.equal(captureTick, 82);
        assert(w.group.every(c => range(c, w.goal) <= 3));
        for (; w.o.tick <= 130; w.o.tick++) {
            const p = plan(w);
            if (w.o.tick === 130) {
                assert.equal(p.diagnostic.reason, 'defense-deadline');
                assert.equal(p.diagnostic.phase, 'withdraw');
                assert.equal(p.moves.size, 0);
                assert.equal(p.state.until, 135);
            } else {
                assert.equal(p.diagnostic.budget, 'defense');
                assert.equal(p.diagnostic.deadline, 130);
                assert.equal(p.state.defenseStarted, 82);
                assert.equal(p.state.started, 35);
                w.frame = frame(w); w.state = p.state;
            }
        }
    });
}

test('a physically safe witness cannot override an expired travel lease', () => {
    const w = wallWorld(); w.state.started = 33;
    for (let step = 0; step < 40; step++) {
        const p = plan(w), next = positions(w, wallWitness[step + 1]);
        assert.equal(p.diagnostic.phase, 'travel');
        assert.equal(p.diagnostic.deadline, 81);
        assert.equal(assignmentReason(w, next), null);
        w.frame = frame(w); w.state = p.state;
        w.group.forEach((c,i) => Object.assign(c,next[i])); w.o.tick++;
    }
    const p = plan(w);
    assert.equal(w.o.tick, 81);
    assert.equal(p.diagnostic.reason, 'deadline');
    assert.equal(p.moves.size, 0);
    assert.equal(p.state.until, 86);
});

test('witness requires fresh terrain, reservation and capability checks', () => {
    for (const kind of ['terrain','reservation','fatigue','occupancy','unsupported']) {
        const w = wallWorld(), next = positions(w, wallWitness[1]), reserved = new Set();
        if (kind === 'terrain') {const read = w.read; w.read = p => cell(p) === cell(next[0]) ? 1 : read(p);}
        if (kind === 'reservation') reserved.add(cell(next[0]));
        if (kind === 'fatigue') w.group[0].fatigue = 1;
        if (kind === 'occupancy') Object.assign(w.o.myCreeps.find(c => !w.group.includes(c)), next[0]);
        if (kind === 'unsupported') next[0] = {x:48,y:30};
        assert.equal(assignmentReason(w,next,reserved), {
            terrain:'terrain',reservation:'reserved',fatigue:'capability',occupancy:'occupied',unsupported:'support',
        }[kind]);
    }
});

test('missing displacement cannot be replaced by advancing the witness clock', () => {
    const w = wallWorld();
    for (; w.o.tick <= 44; w.o.tick++) {
        const p = plan(w);
        if (w.o.tick === 44) {
            assert.equal(p.diagnostic.reason, 'stalled');
            assert.equal(p.moves.size, 0);
            assert.equal(p.state.until, 49);
        } else {
            assert.equal(p.state.started, 35);
            w.state = p.state; w.frame = frame(w);
        }
    }
});
