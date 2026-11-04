// Rejected test-only experiment. Preserve production admission, proofs, fields
// and clocks; reserve a sole geometric healer exit before choosing ranged steps.
// The exit is not certified until the original support proof runs. A reservation
// can therefore be unused. This must never be imported by Arena runtime code.
import assert from 'node:assert/strict';

export function sharedExitCandidateSource(source) {
    const start = '    for (const c of [...guns, healer]) {';
    const neighbours = '        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (dx || dy) {\n' +
        '            work.neighbours++; const p = {x: c.x + dx, y: c.y + dy}, i = index(p), key = cell(p);';
    assert.equal(source.split(start).length, 2, 'exact selection-order seam');
    assert.equal(source.split(neighbours).length, 2, 'exact neighbour-enumeration seam');
    return source.replace(start, `    const candidates = c => {
        if (c.fatigue || range(c, goal) <= (c === healer ? 1 : 0)) return [];
        const current = distances[index(c)], rows = [];
        const currentGoalManhattan = Math.abs(c.x - goal.x) + Math.abs(c.y - goal.y);
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (dx || dy) {
            work.neighbours++;
            const p = {x: c.x + dx, y: c.y + dy}, i = index(p), key = cell(p);
            if (i < 0 || goalDistances[i] < 0 || distances[i] > current ||
                distances[i] === current && (goalDistances[index(c)] > remaining ||
                    Math.abs(p.x - goal.x) + Math.abs(p.y - goal.y) >= currentGoalManhattan) ||
                occupied.has(key) || reserved.has(key)) continue;
            rows.push({p, i, key});
        }
        return rows;
    };
    // Enumerate healer neighbours once and reuse them: total remains32, not40.
    const healerCandidates = candidates(healer);
    const exit = healerCandidates.length === 1 ? healerCandidates[0].key : null;
    if (exit) destinations.add(exit);
${start}`).replace(neighbours, `        if (c === healer && exit) destinations.delete(exit);
        for (const {p, i, key} of c === healer ? healerCandidates : candidates(c)) {`);
}
