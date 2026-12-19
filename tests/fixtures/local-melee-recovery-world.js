// Invented complete preset roster/terrain, not a replay or combat engine.
import {presetFixture} from './secondary-generated-world.js';
export const meleeIds = ['medic', 'blade', 'guardM0', 'guardM1'];
export const cell = p => `${p.x},${p.y}`;
export const range = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
export function meleeRecoveryWorld(symmetry = 0) {
    const o = presetFixture(); o.tick = 200;
    o.myCreeps.forEach((c, i) => Object.assign(c, {x: 10 + i % 4, y: 80 + Math.floor(i / 4)}));
    o.enemies.forEach((c, i) => Object.assign(c, {x: 90 + i % 4, y: 85 + Math.floor(i / 4)}));
    const group = meleeIds.map(id => o.myCreeps.find(c => c.id === id));
    [[30,40],[29,39],[31,40],[29,41]].forEach(([x,y],i) => Object.assign(group[i], {x,y}));
    o.flags.forEach(f => f.my = !['centre','north','south'].includes(f.id));
    const goal = o.flags.find(f => f.id === 'centre'); Object.assign(goal, {x:50,y:40});
    const north = o.flags.find(f => f.id === 'north'), south = o.flags.find(f => f.id === 'south');
    Object.assign(north,{x:90,y:8});Object.assign(south,{x:8,y:90});
    const guard = o.enemies.find(c => c.id === 'foe3'); Object.assign(guard,{x:50,y:40});
    Object.assign(o.enemies.find(c => c.id === 'foe4'),{x:90,y:8});
    Object.assign(o.enemies.find(c => c.id === 'foe5'),{x:8,y:90});
    const project = p => {let {x,y}=p;if(symmetry&1)[x,y]=[y,x];if(symmetry&2)x=99-x;if(symmetry&4)y=99-y;return {x,y};};
    o.creeps = [...o.myCreeps,...o.enemies];
    for(const c of [...o.creeps,...o.flags])Object.assign(c,project(c));
    return {o,group,goal,guard,project,read:()=>0};
}
