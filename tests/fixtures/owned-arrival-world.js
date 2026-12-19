// Invented complete roster and plain queue geometry, not a replay reconstruction.
import {presetFixture} from './secondary-generated-world.js';
export const ownedArrivalIds = ['medic', 'bow1', 'bow2', 'guardR2'];
export const cell = p => `${p.x},${p.y}`;
export const range = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
export function ownedArrivalWorld(symmetry = 0) {
    const o = presetFixture(); o.tick = 1;
    o.myCreeps.forEach((c, i) => Object.assign(c, {x: 10 + i % 4, y: 80 + Math.floor(i / 4)}));
    o.enemies.forEach((c, i) => Object.assign(c, {x: 90 + i % 4, y: 90 + Math.floor(i / 4)}));
    const group = ownedArrivalIds.map(id => o.myCreeps.find(c => c.id === id));
    [[30,40], [31,39], [31,40], [31,41]].forEach(([x, y], i) => Object.assign(group[i], {x, y}));
    o.flags.forEach(f => { f.my = true; });
    const goal = o.flags.find(f => f.id === 'centre'); Object.assign(goal, {x: 34, y: 40, my: undefined});
    const project = p => {
        let {x, y} = p;
        if (symmetry & 1) [x, y] = [y, x];
        if (symmetry & 2) x = 99 - x;
        if (symmetry & 4) y = 99 - y;
        return {x, y};
    };
    o.creeps = [...o.myCreeps, ...o.enemies];
    for (const c of [...o.creeps, ...o.flags]) Object.assign(c, project(c));
    return {o, group, goal, project, read: () => 0};
}
