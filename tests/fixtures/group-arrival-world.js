// Declared geometry and supplied outcomes only; no capture engine or payload reader.
import assert from 'node:assert/strict';
import {presetFixture} from './secondary-generated-world.js';
import {planFlagContest, flagContestLimits} from '../../src/strategy/flag-raid-contest.js';
import {groupDetourLimits} from '../../src/strategy/group-travel-detour.js';
export const ids = ['medic', 'bow1', 'bow2', 'guardR2'];
export const range = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
export const cell = p => `${p.x},${p.y}`;

export function setup(o, {mirror = false, corner = true, transform = p => mirror ? {x:99-p.x,y:99-p.y} : {x:p.x,y:p.y}} = {}) {
    o.myCreeps.forEach((c, i) => Object.assign(c, {x: 10 + i % 4, y: 80 + Math.floor(i / 4)}));
    o.enemies.forEach((c, i) => Object.assign(c, {x: 5 + i % 4, y: 5 + Math.floor(i / 4)}));
    const group = ids.map(id => o.myCreeps.find(c => c.id === id));
    const positions = corner ? [[40,40],[38,42],[41,38],[39,40]] : [[55,53],[53,56],[52,51],[51,53]];
    positions.forEach(([x,y], i) => Object.assign(group[i], {x,y}));
    o.flags.forEach(f => {f.my = true;});
    const goal = o.flags.find(f => f.id === 'north');
    Object.assign(goal, corner ? {x:65,y:11,my:undefined} : {x:90,y:8,my:undefined});
    for (const c of [...o.myCreeps, ...o.enemies, ...o.flags]) Object.assign(c, transform(c));
    const walls = new Set([39,40,41].map(y => cell(transform({x:41,y}))));
    const read = p => corner && walls.has(cell(p)) ? 1 : 0;
    return {group, goal, read, transform};
}

export function safety(o, group, moves, read, diagnostic) {
    const selected = [...moves].filter(([, p]) => p);
    assert.equal(new Set(selected.map(([,p]) => cell(p))).size, selected.length);
    for (const [id, p] of selected) {
        assert.equal(range(group.find(c => c.id === id), p), 1);
        assert.equal(read(p), 0);
        assert(!o.creeps.some(c => c.hits > 0 && cell(c) === cell(p)));
    }
    if (group.slice(1).every(c => range(c, group[0]) <= 3)) for (let mask = 0; mask < 16; mask++) {
        const outcomes = group.map((c,i) => mask & (1 << i) ? moves.get(c.id) ?? c : c);
        assert(outcomes.slice(1).every(c => range(c, outcomes[0]) <= 3));
    }
    for (const [k,n] of Object.entries(diagnostic?.work ?? {})) assert(n <= flagContestLimits[k], k);
    for (const [k,n] of Object.entries(diagnostic?.detour?.work ?? {})) assert(n <= groupDetourLimits[k], k);
}

export function run({mirror = false, corner = true, planner = planFlagContest, displacement = 'all', pressure = false, transform, firstSubset = 15} = {}) {
    const o = presetFixture(); o.creeps = [...o.myCreeps, ...o.enemies];
    const {group, goal, read, transform: project} = setup(o, {mirror, corner, transform});
    const start = corner ? 54 : 36;
    // A declared valid retained episode has 30 ticks left. No clock reset.
    let state = corner ? {phase:'active',mode:'travel',flagId:goal.id,ids:ids.slice(),started:36,
        defenseStarted:null,arrivalWait:null,stalls:0,enemyHits:0,owner:'neutral'} : null;
    let frame = group.map(c => ({id:c.id,x:c.x,y:c.y+(mirror ? -1 : 1)}));
    let arrival = null, defense = null, release = null;
    const rows = [];
    for (let tick = start; tick <= 86; tick++) {
        o.tick = tick;
        if (pressure && tick === start + 1) Object.assign(o.enemies.find(c => c.body.some(p => p.type === 'ranged_attack')),
            {x:group[0].x+4*(mirror?-1:1),y:group[0].y});
        const p = planner(o, state, frame, {read,occupied:new Set(o.creeps.map(cell)),groupTravelDetour:true});
        safety(o, group, p.moves, read, p.diagnostic);
        rows.push({tick, positions:group.map(c => ({x:c.x,y:c.y})), moves:[...p.moves], phase:p.diagnostic?.phase,
            reason:p.diagnostic?.reason, deadline:p.diagnostic?.deadline});
        if (group.slice(1).some(c => range(c, goal) === 0)) arrival ??= tick;
        if (p.state?.defenseStarted != null) defense ??= tick;
        if (p.diagnostic?.phase === 'withdraw') {
            release = {tick, reason:p.diagnostic.reason};
            assert.equal(p.state.until, tick + 5); assert.equal(p.moves.size, 0); break;
        }
        if (p.state?.phase === 'active') {
            assert.equal(p.state.started, 36);
            assert.deepEqual(new Set(p.state.ids), new Set(ids));
            assert.equal(p.diagnostic.deadline, defense === null ? 84 : defense + 48);
        }
        frame = o.creeps.map(c => ({id:c.id,x:c.x,y:c.y})); state = p.state;
        let selected = [...p.moves].filter(([,p]) => p);
        if (tick === start) selected = selected.filter(([id]) => firstSubset & (1 << ids.indexOf(id)));
        if (displacement === 'none') selected = [];
        if (displacement === 'partial') selected = selected.filter(([id]) => id !== ids[0]);
        for (const [id,pos] of selected) Object.assign(group.find(c => c.id === id), pos);
        // Explicitly supplied ownership only after an observed member arrival.
        if (group.some(c => range(c, goal) === 0)) goal.my = true;
    }
    return {arrival, defense, release, rows, distance:Math.max(...group.map(c => range(c,goal))),transform:project};
}

