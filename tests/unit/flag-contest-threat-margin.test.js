// Generated complete rosters and static observations; no replay or game engine.
import test from 'node:test';
import assert from 'node:assert/strict';
import {planFlagContest} from '../../src/strategy/flag-raid-contest.js';
import {presetFixture} from '../fixtures/secondary-generated-world.js';
import {safety, cell} from '../fixtures/group-arrival-world.js';

const ids = ['medic', 'bow1', 'bow2', 'guardR2'];
function world(type, mobile, distance, symmetry = 0) {
    const o = presetFixture(); o.tick = 2;
    o.myCreeps.forEach((c,i) => Object.assign(c, {x:5+i%4,y:80+Math.floor(i/4)}));
    o.enemies.forEach((c,i) => Object.assign(c, {x:90+i%4,y:90+Math.floor(i/4)}));
    const group = ids.map(id => o.myCreeps.find(c => c.id === id));
    group.forEach((c,i) => Object.assign(c, {x:40,y:40+i}));
    o.flags.forEach(f => {f.my = true;});
    const goal = o.flags.find(f => f.id === 'north');
    Object.assign(goal, {x:40,y:44,my:undefined});
    const enemy = o.enemies.find(c => c.body.some(p => p.type === type));
    let weapon = false;
    for (const p of enemy.body) {
        if (p.type === type && !weapon) weapon = true;
        else if (p.type !== 'move' || !mobile) {p.hits = 0; enemy.hits -= 100;}
    }
    Object.assign(enemy, {x:40-distance,y:40});
    const project = ({x,y}) => {
        if (symmetry & 1) [x,y] = [y,x];
        if (symmetry & 2) x = 99-x;
        if (symmetry & 4) y = 99-y;
        return {x,y};
    };
    o.creeps = [...o.myCreeps, ...o.enemies];
    for (const c of [...o.creeps, ...o.flags]) Object.assign(c, project(c));
    assert.equal(new Set(o.creeps.map(cell)).size, 28);
    return {o,group,goal,enemy,project};
}
function plan(w, detour) {
    const before = JSON.stringify(w.o);
    const p = planFlagContest(w.o,null,null,{read:() => 0,
        occupied:new Set(w.o.creeps.map(cell)),groupTravelDetour:detour});
    assert.equal(JSON.stringify(w.o), before);
    safety(w.o,w.group,p.moves,() => 0,p.diagnostic);
    return p;
}

for (let symmetry = 0; symmetry < 8; symmetry++) for (const detour of [false,true]) {
    test(`quiet margin keeps exact weapon/MOVE boundaries, symmetry=${symmetry}, detour=${detour}`, () => {
        for (const type of ['attack','ranged_attack']) for (const mobile of [false,true]) {
            const boundary = (type === 'attack' ? 1 : 3) + Number(mobile) + 8;
            for (const eligible of [false,true]) {
                const w = world(type,mobile,boundary-Number(!eligible),symmetry);
                const p = plan(w,detour);
                if (eligible) {
                    assert.equal(p.state?.flagId,w.goal.id);
                    assert.deepEqual(p.state.ids,ids);
                    assert.equal(p.diagnostic.deadline,50);
                } else {
                    assert.equal(p.state,null);
                    assert.equal(p.moves.size,0);
                }
            }
        }
    });
}
test('no functioning enemy weapons leave quiet travel eligible', () => {
    for (const detour of [false,true]) {
        const w = world('ranged_attack',true,12);
        for (const c of w.o.enemies) for (const p of c.body) if (['attack','ranged_attack'].includes(p.type)) {
            c.hits -= p.hits; p.hits = 0;
        }
        assert.equal(plan(w,detour).state?.flagId,w.goal.id);
    }
});
test('nearest unsafe enemy wins regardless of observation order', () => {
    for (const reverse of [false,true]) for (const detour of [false,true]) {
        const w = world('ranged_attack',true,13);
        const second = w.o.enemies.find(c => c !== w.enemy && c.body.some(p => p.type === 'ranged_attack'));
        Object.assign(second,{x:29,y:40});
        if (reverse) w.o.enemies.reverse();
        assert.equal(plan(w,detour).state,null);
    }
});
test('prototype-backed coordinates and fatigued mobile threats keep their envelope', () => {
    for (const distance of [11,12]) for (const detour of [false,true]) {
        const w = world('ranged_attack',true,distance);
        const {x,y} = w.enemy;
        delete w.enemy.x; delete w.enemy.y;
        Object.setPrototypeOf(w.enemy,{get x() {return x;},get y() {return y;}});
        w.enemy.fatigue = 10;
        assert.equal(plan(w,detour).state?.flagId ?? null,distance === 12 ? w.goal.id : null);
    }
});
