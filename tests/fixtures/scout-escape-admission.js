// Test-only conservative capture/return witness. Not a runtime planner or engine.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const point = p => Number.isInteger(p?.x) && Number.isInteger(p?.y) && p.x >= 0 && p.x < 100 && p.y >= 0 && p.y < 100;
const key = p => p.y * 100 + p.x;
const range = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
const has = (c, type) => c.body.some(p => p.type === type && p.hits > 0);

export function captureReturnWitness(actor, flag, observation, terrainAt) {
    const work = {cells: 0, edges: 0, threatChecks: 0};
    const result = (status, path = []) => ({status, path, work});
    if (!point(actor) || !point(flag)) return result('invalid');
    const startTerrain = terrainAt(actor);
    if (![0, 1, 2].includes(startTerrain)) return result('terrain-unavailable');
    if (startTerrain !== 0) return result('unreachable');
    const minX = Math.max(0, Math.min(80, actor.x - 9)), minY = Math.max(0, Math.min(80, actor.y - 9));
    const inside = p => point(p) && p.x >= minX && p.x < minX + 20 && p.y >= minY && p.y < minY + 20;
    if (!inside(flag)) return result('outside-window');
    const occupied = new Set(observation.creeps.filter(c => c.id !== actor.id && c.hits > 0).map(key));
    const queue = [{x: actor.x, y: actor.y}], previous = new Map([[key(actor), null]]);
    let end;
    for (let i = 0; i < queue.length; i++) {
        const p = queue[i]; work.cells++;
        if (key(p) === key(flag)) {end = p; break;}
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (dx || dy) {
            work.edges++;
            const q = {x: p.x + dx, y: p.y + dy};
            if (!inside(q) || previous.has(key(q)) || occupied.has(key(q))) continue;
            const tile = terrainAt(q);
            if (![0, 1, 2].includes(tile)) return result('terrain-unavailable');
            if (tile !== 0) continue;
            previous.set(key(q), p); queue.push(q);
        }
    }
    if (!end) return result('unreachable');
    const outward = [];
    for (let p = end; p; p = previous.get(key(p))) outward.unshift(p);
    // Include one capture-confirmation hold, then return to this departure cell.
    // This is ONE shortest terrain witness, not all paths or a permanent refuge.
    const path = [...outward.slice(1), {...flag}, ...outward.slice(0, -1).reverse()].map(p => ({x: p.x, y: p.y}));
    if (path.length > 21) return result('horizon');
    for (let i = 0; i < path.length; i++) for (const enemy of observation.enemies) {
        const radius = has(enemy, 'ranged_attack') ? 3 : has(enemy, 'attack') ? 1 : 0;
        if (!radius) continue;
        work.threatChecks++;
        // Any functioning MOVE is conservatively allowed one step per future tick.
        // An extra step covers the observation/action boundary. No predicted heading.
        if (range(path[i], enemy) <= radius + (has(enemy, 'move') ? i + 2 : 0)) return result('no-witness');
    }
    return result('witness', path);
}

const url = new URL('../../src/strategy/flag-raid.js', import.meta.url);
let source = readFileSync(url, 'utf8');
const seam = '!blocked.some(b=>b.actorId===c.id&&b.targetId===f.id);';
assert.equal(source.split(seam).length, 2);
source = source.replace(seam, seam.replace(';', '&&context.escapeAdmission(c,f);'));
for (const name of ['early-flag-priority', 'flag-raid-contest', 'paired-retreat','melee-travel-passage', 'opening-melee-cohort', 'concentrated-assault', 'group-travel-detour']) {
    const from = `from './${name}.js'`; assert.equal(source.split(from).length, 2);
    source = source.replace(from, `from '${new URL(`${name}.js`, url).href}'`);
}
export const withEscapeAdmission = (await import('data:text/javascript;base64,' + Buffer.from(source).toString('base64'))).planFlagRaid;
