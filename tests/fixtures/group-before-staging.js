// Exact inverse of the staging integration, for retained historical policy controls only.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
// Historical reconstruction input is immutable; current policy is tested separately.
let source=execFileSync('git',['show','ecf4b1bbfef878ec68691cd706c2e8d03ebaffec:src/strategy/group-travel-detour.js'],
    {cwd:new URL('../../',import.meta.url),encoding:'utf8'});
assert.equal(createHash('sha256').update(source).digest('hex'),'bd208a0e808d2cfb0cf7c42a9b4d3a195cc26195e063ac2e47cae198d9c2128c');
// Undo the current threat-preparation optimization before all older inverses.
const threatPreparationHunks = [
    [
        "const range = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));\nconst living",
        "const range = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));\nconst hasPart = (c, type) => c.body.some(p => p.type === type && p.hits > 0);\nconst living"
    ],
    [
        "    const threats = [];\n    for (const c of o.enemies) {\n        if (!living(c)) continue;\n        let armed = false, ranged = false, mobile = false;\n        for (const p of c.body) {\n            switch (p.type) {\n                case 'attack': if (!armed && p.hits > 0) armed = true; break;\n                case 'ranged_attack': if (!ranged && p.hits > 0) armed = ranged = true; break;\n                case 'move': if (!mobile && p.hits > 0) mobile = true; break;\n            }\n            // Ranged plus MOVE fixes maximum reach; melee cannot increase it.\n            if (ranged && mobile) break;\n        }\n        if (armed) threats.push({x: c.x, y: c.y, reach: (ranged ? 3 : 1) + (mobile ? 1 : 0)});\n    }\n",
        "    const threats = o.enemies.filter(living).filter(c => hasPart(c, 'attack') || hasPart(c, 'ranged_attack'))\n        .map(c => ({x: c.x, y: c.y, reach: (hasPart(c, 'ranged_attack') ? 3 : 1) + (hasPart(c, 'move') ? 1 : 0)}));\n"
    ]
];
for (const [current, previous] of threatPreparationHunks) {
    assert.equal(source.split(current).length, 2, 'exact threat-preparation inverse hunk');
    source = source.replace(current, previous);
}
// Undo the presence-scan optimization before reconstructing historical bytes.
const presenceHunks = [
    ["const hasPart = (c, type) => c.body.some(p => p.type === type && p.hits > 0);",
        "const count = (c, type) => c.body.filter(p => p.type === type && p.hits > 0).length;"],
    [".filter(c => hasPart(c, 'attack') || hasPart(c, 'ranged_attack'))",
        ".filter(c => count(c, 'attack') || count(c, 'ranged_attack'))"],
    ["reach: (hasPart(c, 'ranged_attack') ? 3 : 1) + (hasPart(c, 'move') ? 1 : 0)",
        "reach: (count(c, 'ranged_attack') ? 3 : 1) + (count(c, 'move') ? 1 : 0)"]
];
for (const [current, previous] of presenceHunks) {
    assert.equal(source.split(current).length, 2, 'exact body-presence inverse hunk');
    source = source.replace(current, previous);
}
// Preserve the historical source, including its former coordinate-copy defect.
const explicitPosition = '.map(c => ({x: c.x, y: c.y, reach:';
assert.equal(source.split(explicitPosition).length, 2, 'exact threat-coordinate inverse hunk');
source = source.replace(explicitPosition, '.map(c => ({...c, reach:');
const edits=[
  [
    "const assembling = admission.diagnostic?.phase === 'assemble';",
    "const assembling = admission.diagnostic?.phase === 'assemble';\n    const staging = s?.mode === 'stage' && !assembling;"
  ],
  [
    "s.mode !== 'travel' || !assembling",
    "s.mode !== 'travel' && !staging || !assembling"
  ],
  [
    "const goal = assembling ? group[0] : objective;",
    "let goal = assembling ? group[0] : objective;"
  ],
  [
    "const points = [...group, goal];",
    "const points = staging ? [...group,\n        {x: Math.max(0, Math.min(99, group[0].x + 24 * Math.sign(objective.x - group[0].x))),\n         y: Math.max(0, Math.min(99, group[0].y + 24 * Math.sign(objective.y - group[0].y)))}] : [...group, goal];"
  ],
  [
    "const preparatory = !assembling &&",
    "const preparatory = staging || !assembling &&"
  ],
  [
    "const root = index(goal);",
    "if (staging) {\n        // Reuse the safe-cell classification. Choose an observed vacant approach\n        // cell, never an enemy-occupied flag or a cell inside its threat buffer.\n        let best = null;\n        for (let i = 0; i < size; i++) {\n            if (!passable[i]) continue;\n            const p = point(i);\n            if (occupied.has(cell(p))) continue;\n            const distance = range(p, objective);\n            const manhattan = Math.abs(p.x - objective.x) + Math.abs(p.y - objective.y);\n            if (!best || distance < best.distance || distance === best.distance && manhattan < best.manhattan)\n                best = {p, distance, manhattan};\n        }\n        if (!best || best.distance > range(group[0], objective) ||\n            best.distance === range(group[0], objective) && best.manhattan >=\n                Math.abs(group[0].x - objective.x) + Math.abs(group[0].y - objective.y)) return unchanged('goal-unavailable');\n        goal = best.p;\n    }\n    const root = index(goal);"
  ],
  [
    "reason, moves: new Map(admission.moves)",
    "reason: staging && work.cells ? 'staging-' + reason : reason, moves: new Map(admission.moves)"
  ],
  [
    "return {status: 'planned', reason: 'bounded-field', moves, work,",
    "return {status: 'planned', reason: staging ? 'bounded-staging-field' : 'bounded-field', moves, work,"
  ]
];
for(const [before,after] of edits.reverse()){
 assert.equal(source.split(after).length,2,'exact staging inverse hunk');source=source.replace(after,before);
}
assert.equal(createHash('sha256').update(source).digest('hex'),'f5ad6f2a89bf06c1e0f1fb13ebe096df24676b0457d582d812f8b540c411bb21');
export const beforeStagingSource=source;
export const planBeforeStaging=(await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'))).planGroupTravelDetour;
