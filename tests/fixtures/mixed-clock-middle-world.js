// Supplied observations for a late mixed-clock episode, not an Arena engine.
// Ownership changes are artificial. The first issued friendly moves are supplied;
// later displacement is withheld until unlock, then issued moves are supplied.
import assert from 'node:assert/strict';
import {localWorld, cell} from './local-flag-group-world.js';

export function mixedClockMiddleWorld(unlock = 151) {
    assert([150, 151].includes(unlock), 'declared boundary tick');
    const scene = localWorld();
    Object.assign(scene.o.myCreeps.find(c => c.id === 'guardR2'), {x: 30, y: 16});
    Object.assign(scene.goal, {x: 61, y: 40});
    const owners = new Map(scene.o.flags.map(f => [f.id, f.my]));
    return {
        unlock,
        read: scene.read,
        configure(w) {
            for (const c of w.spacing.creeps)
                Object.assign(c, structuredClone(scene.o.creeps.find(p => p.id === c.id)));
            for (const f of w.flags) Object.assign(f, scene.o.flags.find(p => p.id === f.id));
            w.spacing.terrainAt = scene.read;
            w.distinct();
        },
        beforeTick(w, tick) {
            if (tick === 2) for (const f of w.flags) f.my = true;
            if (tick === unlock) for (const f of w.flags) f.my = owners.get(f.id);
        },
        afterTick(w, tick) {
            if (tick !== 1 && tick < unlock) return;
            w.observe(w.calls.filter(c => c.method === 'move'));
            for (const f of w.flags)
                if (w.myCreeps.some(c => cell(c) === cell(f))) f.my = true;
        },
    };
}
