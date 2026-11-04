// Invented full-roster geometry and supplied observations, not an Arena engine.
import assert from 'node:assert/strict';
import {planFlagContest, validFlagContestState} from '../../src/strategy/flag-raid-contest.js';
import {presetFixture} from './secondary-generated-world.js';
import {safety} from './group-arrival-world.js';

const cell = p => `${p.x},${p.y}`;
const range = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
function world(symmetry = 0) {
    const o = presetFixture(); o.tick = 2;
    o.myCreeps.forEach((c, i) => Object.assign(c, {x: 4 + i % 4, y: 80 + Math.floor(i / 4)}));
    o.enemies.forEach((c, i) => Object.assign(c, {x: 88 + i % 4, y: 88 + Math.floor(i / 4)}));
    const actor = id => o.myCreeps.find(c => c.id === id);
    for (const [id, x, y] of [['medic',30,40], ['bow1',30,41], ['bow2',31,40],
        ['guardR2',50,40], ['guardR0',30,62], ['guardH1',85,10], ['guardH2',87,10]])
        Object.assign(actor(id), {x,y});
    Object.assign(o.enemies.find(c => c.id === 'foe1'), {x:61,y:40});
    o.flags.forEach(f => { f.my = ['centre', 'south'].includes(f.id); });
    const goal = o.flags.find(f => f.id === 'north');
    Object.assign(goal, {x:30,y:70,my:undefined});
    const project = p => {
        let {x,y} = p;
        if (symmetry & 1) [x,y] = [y,x];
        if (symmetry & 2) x = 99-x;
        if (symmetry & 4) y = 99-y;
        return {x,y};
    };
    for (const c of [...o.myCreeps, ...o.enemies, ...o.flags]) Object.assign(c, project(c));
    o.creeps = [...o.myCreeps, ...o.enemies];
    assert.equal(new Set(o.creeps.map(cell)).size, 28);
    return {o, actor, goal, expected:['medic','bow1','bow2','guardR0']};
}
function plan(w, previous = null, frame = null, detour = true, planner = planFlagContest, read = () => 0) {
    const before = JSON.stringify([w.o, previous, frame]);
    const p = planner(w.o, previous, frame, {read,
        occupied: new Set(w.o.creeps.map(cell)), groupTravelDetour: detour});
    assert.equal(JSON.stringify([w.o, previous, frame]), before);
    if (p.state?.phase === 'active') safety(w.o, p.state.ids.map(w.actor), p.moves, read, p.diagnostic);
    return p;
}

export {world as quietRecoveryWorld, plan as planQuietRecovery, cell, range};

// Supply only selected issued steps and subsequent flag ownership observations.
// There is no enemy AI, damage, pathfinder, score or native capture resolver.
export function runQuietRecovery({planner = planFlagContest, symmetry = 0,
    displacement = () => true, read = () => 0, captureObserved = true} = {}) {
    const w = world(symmetry);
    const rows = [];
    let previous = null, frame = null;
    for (let tick = 2; tick <= 51; tick++) {
        w.o.tick = tick;
        assert(validFlagContestState(previous, tick - 1, w.o.myCreeps.map(c => c.id), w.o.flags));
        const p = plan(w, previous, frame, true, planner, read);
        const group = p.state?.phase === 'active' ? p.state.ids.map(w.actor) : [];
        if (group.length) {
            assert.deepEqual(p.state.ids, w.expected);
            assert.equal(p.state.started, 2);
            assert.equal(p.diagnostic.deadline, p.state.defenseStarted !== null ? p.state.defenseStarted + 48 :
                p.state.arrivalWait !== null ? p.state.arrivalWait + 1 : 50);
            for (const gun of group.slice(1).filter(c => range(c, group[0]) <= 3))
                for (const g of [gun, p.moves.get(gun.id) ?? gun])
                    for (const h of [group[0], p.moves.get(group[0].id) ?? group[0]])
                        assert(range(g, h) <= 3, 'currently supported guns retain independent move/stay support');
        }
        rows.push({tick, state:structuredClone(p.state), diagnostic:structuredClone(p.diagnostic),
            positions:w.o.myCreeps.map(c => ({id:c.id,x:c.x,y:c.y})), moves:[...p.moves]});
        if (!p.state || p.state.phase !== 'active' || p.state.defenseStarted !== null)
            return {rows, outcome:p.state?.defenseStarted != null ? 'defense' : p.state ? 'release' : 'no-admission'};
        frame = w.o.creeps.map(c => ({id:c.id,x:c.x,y:c.y}));
        for (const [id, step] of p.moves) if (step && displacement({tick,id,index:p.state.ids.indexOf(id)}))
            Object.assign(w.actor(id), step);
        assert.equal(new Set(w.o.creeps.map(cell)).size, w.o.creeps.length);
        if (captureObserved && p.state.ids.slice(1).some(id => range(w.actor(id), w.goal) === 0)) w.goal.my = true;
        previous = p.state;
    }
    return {rows, outcome:'deadline-window-exhausted'};
}
