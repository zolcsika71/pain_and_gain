// Rejected generated-only alternatives. Never imported by Arena runtime.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

export {planFlagRaid as baseline} from '../../src/strategy/flag-raid.js';
const url = new URL('../../src/strategy/flag-raid.js', import.meta.url);
const source = readFileSync(url, 'utf8');
function replaceOnce(text, from, to) {
    assert.equal(text.split(from).length, 2, 'candidate must bind one exact policy seam');
    return text.replace(from, to);
}
async function load(text) {
    // Relocate all seven current static imports; embedded text is untouched.
    for (const name of ['early-flag-priority', 'flag-raid-contest', 'paired-retreat','melee-travel-passage', 'opening-melee-cohort', 'concentrated-assault', 'group-travel-detour']) {
        text = replaceOnce(text, `from './${name}.js'`, `from '${new URL(`${name}.js`, url).href}'`);
    }
    return (await import('data:text/javascript;base64,' + Buffer.from(text).toString('base64'))).planFlagRaid;
}
export const cornerTie = await load(replaceOnce(source,
    '[Math.min(safetyMargin,safety),room,Math.min(p.x,p.y,99-p.x,99-p.y)]',
    '[Math.min(safetyMargin,safety),room,Math.min(p.x,p.y,99-p.x,99-p.y),scouts.includes(c.id)?edgeRoom(p)[1]:0]'));
export const earlierEdge = await load(replaceOnce(replaceOnce(source,
    'const safetyMargin=scouts.includes(c.id)?3:8;', 'const safetyMargin=scouts.includes(c.id)&&edgeRoom(c)[0]>=8?3:8;'),
    '!scouts.includes(c.id)&&current>=3', 'current>=3'));
