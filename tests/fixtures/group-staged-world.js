// Declared plain-terrain pressure/support geometry, not a replay reconstruction.
// No historical inputs, opponent AI, damage engine or substituted runtime policy.
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {adoptionFlow} from './opening-adoption-flow-world.js';
import {checkRaidMovement} from './group-objective-generated-world.js';

const raidURL = new URL('../../src/strategy/flag-raid.js', import.meta.url).href;
registerHooks({resolve(s, c, next) {
    if (s === './strategy/flag-raid.js' && c.parentURL?.includes('/src/loop.js')) {
        const source = `import {planFlagRaid as plan} from ${JSON.stringify(raidURL)};
export function planFlagRaid(...args) {const w=globalThis.__adoption;w.policyCalls++;return w.raidPlan=plan(...args);}`;
        return {url: 'data:text/javascript,' + encodeURIComponent(source), shortCircuit: true};
    }
    return next(s, c);
}});
export const ids = ['medic', 'bow1', 'bow2', 'guardR2'];
export const cell = p => `${p.x},${p.y}`;
export const range = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
export const parts = (c, k) => c.body.filter(p => p.type === k && p.hits > 0).length;
export const transforms = Array.from({length: 8}, (_, i) => p => {
    let {x, y} = p;
    if (i & 1) [x, y] = [y, x];
    if (i & 2) x = 99 - x;
    if (i & 4) y = 99 - y;
    return {x, y};
});

export async function world(t, transform, {clearance = false, detour = true, guarded = false} = {}) {
    const w = await adoptionFlow(t, {opening: false, probe: false, adoption: false,
        configurationOverrides: {flagRaidExperiment: true, raidGroupTravelDetourExperiment: detour},
        configure(w) {
            w.myCreeps.forEach((c, i) => Object.assign(c, {x: 80 + i % 4, y: 45 + Math.floor(i / 4)}));
            if (guarded) w.myCreeps.forEach((c, i) => Object.assign(c, {x: 10 + i % 4, y: 80 + Math.floor(i / 4)}));
            [[22, 79], [25, 79], [19, 76], [19, 77]].forEach(([x, y], i) => Object.assign(w.actor(ids[i]), {x, y}));
            w.enemies.forEach((c, i) => Object.assign(c, {x: 88 + i % 4, y: 88 + Math.floor(i / 4)}));
            Object.assign(w.enemies.find(c => c.id === 'foe1'), {x: 31, y: clearance ? 66 : 67});
            Object.assign(w.enemies.find(c => c.id === 'foe2'), {x: 90, y: 8});
            Object.assign(w.enemies.find(c => c.id === 'foe0'), {x: 89, y: 9});
            if (guarded) for (const [id, x, y] of [['foe7', 13, 49], ['foe8', 85, 49], ['foe9', 67, 31]])
                Object.assign(w.enemies.find(c => c.id === id), {x, y});
            const points = {centre: [90, 90], north: [90, 8], south: [8, 90],
                east: [67, 31], west: [31, 67], near: [13, 49], far: [85, 49]};
            for (const f of w.flags) Object.assign(f, {x: points[f.id][0], y: points[f.id][1], my: f.id === 'south'});
            for (const p of [...w.spacing.creeps, ...w.flags]) Object.assign(p, transform(p));
            w.spacing.terrainAt = () => 0;
            w.distinct();
        }});
    w.policyCalls = 0;
    // Declined scout reports; unrelated actors' later observations remain fixed.
    w.searchPath = () => ({path: [], incomplete: true, ops: 0});
    w.step(1); checkRaidMovement(w);
    assert.equal(w.raidPlan.state.contest, null, 'distant staging is unavailable at birth');
    return w;
}
export const groupMoves = w => w.calls.filter(c => c.method === 'move' && ids.includes(c.id));

