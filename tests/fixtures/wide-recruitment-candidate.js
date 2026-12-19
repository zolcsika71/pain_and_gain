// Local Node-only hypothesis. Never imported by Arena; no feature is activated.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {planFlagContest} from '../../src/strategy/flag-raid-contest.js';

const url = new URL('../../src/strategy/flag-raid-contest.js', import.meta.url);
const source = fs.readFileSync(url, 'utf8')
    .replace("from './supported-contest.js'", `from ${JSON.stringify(new URL('../../src/strategy/supported-contest.js', import.meta.url).href)}`);
const rangeSeam = 'const recruitmentRange = !contact && tick > 1 || quietRecovery ? 24 : 8;';
const healerSeam = '            for (const h of healers) {';
assert.equal(source.split(rangeSeam).length, 2);
assert.equal(source.split(healerSeam).length, 2);
// Baseline choices get first refusal. This second, bounded selector considers
// only missing-trio pairs; none could have reached baseline strength assessment.
const trial = source.replace(rangeSeam, 'const recruitmentRange = 29;')
    .replace(healerSeam, healerSeam + `
                if (contact || f.my === true || ranged.filter(c => range(c, h) <= 24).length >= 3) continue;`)
    .replace("from './group-travel-detour.js'",
        `from ${JSON.stringify(new URL('../../src/strategy/group-travel-detour.js', import.meta.url).href)}`);
const wider = (await import('data:text/javascript;base64,' + Buffer.from(trial).toString('base64'))).planFlagContest;

function withFallback(wider, extendedAssembly = false) { return function(o, previous, frame, context) {
    const mark = p => extendedAssembly && p.state?.phase === 'active'
        ? {...p, state: {...p.state, wideRecruitment: true}} : p;
    // This fixture-only marker pins the new episode's field policy through
    // assembly. Existing unmarked episodes still use the original planner.
    if (extendedAssembly && previous?.phase === 'active' && previous.wideRecruitment === true)
        return mark(wider(o, previous, frame, context));
    const baseline = planFlagContest(o, previous, frame, context);
    if (previous?.phase === 'active' || previous?.phase === 'cooldown' || baseline.state !== null ||
        baseline.diagnostic?.reason !== 'no-supported-advantage' || o.tick <= 1 ||
        baseline.diagnostic.income[0] >= baseline.diagnostic.income[1]) return baseline;
    const candidate = wider(o, previous, frame, context);
    const selected = candidate.state === null ? baseline : candidate;
    // Preserve actual combined work even when the wider attempt finds no group.
    const work = Object.fromEntries(Object.keys(baseline.diagnostic.work).map(k =>
        [k, baseline.diagnostic.work[k] + (candidate.diagnostic?.work[k] ?? 0)]));
    return mark({...selected, diagnostic: {...selected.diagnostic, work}});
}; }

export const planWideRecruitment = withFallback(wider);

// Second local hypothesis: one extra padding cell only for the new, dispersed
// assembly. Choose its rectangle before the single field; never retry a flood.
// If five-cell padding exceeds the old cap, retain the original four-cell field.
const detourURL = new URL('../../src/strategy/group-travel-detour.js', import.meta.url);
const detourSource = fs.readFileSync(detourURL, 'utf8');
const loopSeam = '    for (let padding = approachGuard ? 10 : 4; padding >= 0; padding--) {';
const fitSeam = 'if (size <= groupDetourLimits.cells || assembling) break;';
assert.equal(detourSource.split(loopSeam).length, 2);
assert.equal(detourSource.split(fitSeam).length, 2);
const expanded = detourSource.replace(loopSeam, `    const wideAssembly = assembling && !approachGuard;
    for (let padding = approachGuard ? 10 : wideAssembly ? 5 : 4; padding >= 0; padding--) {`)
    .replace(fitSeam, 'if (size <= groupDetourLimits.cells || assembling && (!wideAssembly || padding === 4)) break;');
const expandedURL = 'data:text/javascript;base64,' + Buffer.from(expanded).toString('base64');
const widerAssembly = (await import('data:text/javascript;base64,' + Buffer.from(trial.replace(
    JSON.stringify(detourURL.href), JSON.stringify(expandedURL))).toString('base64'))).planFlagContest;
export const planWideAssemblyRecruitment = withFallback(widerAssembly, true);
