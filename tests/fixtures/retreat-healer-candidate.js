// Generated comparison only; not imported by Arena. Preserve every existing
// escape score component, then break exact ties by observed healer distance.
import assert from 'node:assert/strict';
import {beforePairSource} from './raid-before-paired-retreat.js';
export {beforePairedRetreat as baseline} from './raid-before-paired-retreat.js';
const url = new URL('../../src/strategy/flag-raid.js', import.meta.url);
let text = beforePairSource;
function replaceOnce(from, to) {
    assert.equal(text.split(from).length, 2, 'exact candidate seam');
    text = text.replace(from, to);
}
replaceOnce('\n            let best=null;', `\n            const healers=has(c,'attack')||has(c,'ranged_attack')?
                friends.filter(h=>h!==c&&live(h)&&has(h,'heal')&&h.hits*5>=h.hitsMax*4):[];
            let best=null;`);
replaceOnce('if(!best||compare(score,best.score)>0)best={p,score};',
    `if(healers.length)score.push(-Math.min(...healers.map(h=>range(p,h))));
                if(!best||compare(score,best.score)>0)best={p,score};`);
// These are the seven static imports in the copied planner; preserve runtime
// helpers and gates, replacing neither support nor path admission.
for (const name of ['early-flag-priority', 'flag-raid-contest', 'paired-retreat','melee-travel-passage', 'opening-melee-cohort', 'concentrated-assault', 'group-travel-detour'])
    replaceOnce(`from './${name}.js'`, `from '${new URL(`${name}.js`, url).href}'`);
export const healerTie = (await import('data:text/javascript;base64,' +
    Buffer.from(text).toString('base64'))).planFlagRaid;
