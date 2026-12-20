// Pin the pre-preparation policy for historical generated comparisons only.
// Undo only this integration's exact hunks; assert the complete old source hash.
// No copied runtime core, payload reader or Arena import of this fixture.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {beforeClearanceSource} from './group-before-clearance.js';
let source = beforeClearanceSource;
const reverseHunks = [
    [
        "    // Fit oversized quiet travel by shrinking padding before any terrain reads.\n    // Assembly retains four-cell padding; unfittable endpoints still reject.\n",
        "    // Four-cell padding is an explicit completeness limit, not a promise that a\n    // route outside this rectangle does not exist. Reject oversize before reads.\n"
    ],
    [
        "    const minX = Math.min(...points.map(p => p.x)), maxX = Math.max(...points.map(p => p.x));\n    const minY = Math.min(...points.map(p => p.y)), maxY = Math.max(...points.map(p => p.y));\n    let x0, x1, y0, y1, width, height, size;\n    // At most five arithmetic probes before any allocation/terrain read.\n    // Keep every member and the actual goal; assembly is deliberately unchanged.\n    for (let padding = 4; padding >= 0; padding--) {\n        x0 = Math.max(0, minX - padding); x1 = Math.min(99, maxX + padding);\n        y0 = Math.max(0, minY - padding); y1 = Math.min(99, maxY + padding);\n        width = x1 - x0 + 1; height = y1 - y0 + 1; size = width * height;\n        if (size <= groupDetourLimits.cells || assembling) break;\n    }\n",
        "    const x0 = Math.max(0, Math.min(...points.map(p => p.x)) - 4), x1 = Math.min(99, Math.max(...points.map(p => p.x)) + 4);\n    const y0 = Math.max(0, Math.min(...points.map(p => p.y)) - 4), y1 = Math.min(99, Math.max(...points.map(p => p.y)) + 4);\n    const width = x1 - x0 + 1, height = y1 - y0 + 1, size = width * height;\n"
    ],
    [
        "    const preparatory = !assembling &&\n        (Math.min(99, maxX + 4) - Math.max(0, minX - 4) + 1) *\n        (Math.min(99, maxY + 4) - Math.max(0, minY - 4) + 1) > groupDetourLimits.cells;\n",
        ""
    ],
    [
        "                distances[j] = distances[i] + 1; if (!preparatory || !occupied.has(cell(point(j)))) queue[tail++] = j;\n",
        "                distances[j] = distances[i] + 1; queue[tail++] = j;\n"
    ],
    [
        "    for (let n = 0; !preparatory && n < 3 && distances[waypoint] > 0; n++) {\n",
        "    for (let n = 0; n < 3 && distances[waypoint] > 0; n++) {\n"
    ],
    [
        "    if (preparatory) waypoint = root;\n",
        ""
    ],
    [
        "    if (!preparatory) flood([waypoint]);\n",
        "    flood([waypoint]);\n"
    ]
];
for (const [current, previous] of reverseHunks) {
    assert.equal(source.split(current).length, 2, 'exact pre-preparation hunk');
    source = source.replace(current, previous);
}
assert.equal(createHash('sha256').update(source).digest('hex'), '7a047ba1a8dbb8da7fe3659a2ac1ffd5b26bbfa5320d4c098ad2f236c3b3cac7');
export const beforePreparationSource = source;
const data = s => 'data:text/javascript;base64,' + Buffer.from(s).toString('base64');
const url = data(source);
export const planBeforePreparationDetour = (await import(url)).planGroupTravelDetour;
const contest = fs.readFileSync(new URL('../../src/strategy/flag-raid-contest.js', import.meta.url), 'utf8')
    .replace("from './supported-contest.js'", `from ${JSON.stringify(new URL('../../src/strategy/supported-contest.js', import.meta.url).href)}`);
assert.equal(contest.split("'./group-travel-detour.js'").length, 2);
export const planBeforePreparationContest = (await import(data(contest.replace("'./group-travel-detour.js'", JSON.stringify(url))))).planFlagContest;
