// Generated-only feasibility candidate. No runtime caller or activation.
// Replace only rectangle arithmetic; reuse production fields, selection, proofs
// and lifecycle. A fitted but unavailable field does not try another rectangle.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {beforePreparationSource} from './group-before-preparation.js';

export function windowFitSource(source, {afterStall = false} = {}) {
    const original = `    const points = [...group, goal];
    const x0 = Math.max(0, Math.min(...points.map(p => p.x)) - 4), x1 = Math.min(99, Math.max(...points.map(p => p.x)) + 4);
    const y0 = Math.max(0, Math.min(...points.map(p => p.y)) - 4), y1 = Math.min(99, Math.max(...points.map(p => p.y)) + 4);
    const width = x1 - x0 + 1, height = y1 - y0 + 1, size = width * height;`;
    assert.equal(source.split(original).length, 2, 'exact rectangle-only seam');
    return source.replace(original, `    const points = [...group, goal];
    const minX = Math.min(...points.map(p => p.x)), maxX = Math.max(...points.map(p => p.x));
    const minY = Math.min(...points.map(p => p.y)), maxY = Math.max(...points.map(p => p.y));
    let x0, x1, y0, y1, width, height, size;
    // At most five arithmetic probes before any allocation/terrain read.
    // Keep every member and the actual goal; assembly is deliberately unchanged.
    for (let padding = 4; padding >= 0; padding--) {
        x0 = Math.max(0, minX - padding); x1 = Math.min(99, maxX + padding);
        y0 = Math.max(0, minY - padding); y1 = Math.min(99, maxY + padding);
        width = x1 - x0 + 1; height = y1 - y0 + 1; size = width * height;
        if (size <= groupDetourLimits.cells || assembling${afterStall ? ' || s.stalls === 0' : ''}) break;
    }`);
}
const data = source => 'data:text/javascript;base64,' + Buffer.from(source).toString('base64');
const source = beforePreparationSource; // Preserve the rejected policy comparison exactly.
const url = data(windowFitSource(source));
export const planWindowFitDetour = (await import(url)).planGroupTravelDetour;
const contest = fs.readFileSync(new URL('../../src/strategy/flag-raid-contest.js', import.meta.url), 'utf8')
    .replace("from './supported-contest.js'", `from ${JSON.stringify(new URL('../../src/strategy/supported-contest.js', import.meta.url).href)}`);
assert.equal(contest.split("'./group-travel-detour.js'").length, 2);
export const planWindowFitContest = (await import(data(contest.replace("'./group-travel-detour.js'", JSON.stringify(url))))).planFlagContest;
const stalledUrl = data(windowFitSource(source, {afterStall: true}));
export const planStalledWindowFitDetour = (await import(stalledUrl)).planGroupTravelDetour;
export const planStalledWindowFitContest = (await import(data(contest.replace("'./group-travel-detour.js'", JSON.stringify(stalledUrl))))).planFlagContest;
