// Comparison-only policy before paired escape and quiet melee travel. Exact
// seams keep the numeric-representation baseline comparable. Never a loop policy.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
const url=new URL('../../src/strategy/flag-raid.js',import.meta.url);
const source=readFileSync(url,'utf8');
const seam='pairEscape=selectPairEscape({friends,choices:escapeChoices,moves,reserved,contest,previousContest:previous?.contest});';
assert.equal(source.split(seam).length,2,'exact pre-pair comparison seam');
const travel='meleeTravel=prepareMeleeTravel(friends,evading,owned,moves,all,travellers,rangedSupport);';
assert.equal(source.split(travel).length,2,'exact pre-travel comparison seam');
export const beforePairSource=source.replace(seam,'pairEscape=null;').replace(travel,'meleeTravel=null;');
async function loadPolicy(text){
    for(const name of ['early-flag-priority','flag-raid-contest','paired-retreat','melee-travel-passage']){
        const from=`from './${name}.js'`;assert.equal(text.split(from).length,2);
        text=text.replace(from,`from '${new URL(`${name}.js`,url).href}'`);
    }
    for(const name of ['opening-melee-cohort','concentrated-assault','group-travel-detour']){
        const from=`from './${name}.js'`;const occurrences=text.split(from).length-1;
        assert(occurrences===0||occurrences===1,'known current-only import seam');
        if(occurrences)text=text.replace(from,`from '${new URL(`${name}.js`,url).href}'`);
    }
    return (await import('data:text/javascript;base64,'+Buffer.from(text).toString('base64'))).planFlagRaid;
}
export const beforePairedRetreat=await loadPolicy(beforePairSource);
// Preserve an uncached current-policy comparator as well as the older numeric
// policy. Absence is valid for failing-before runs; partial cache edits fail loud.
const marginCacheBlock='        let flagMargins=null;\n        const flagMargin=f=>{\n            if(!armed.length)return Infinity;\n            if(flagMargins===null)flagMargins=new Map();\n            if(!flagMargins.has(f))flagMargins.set(f,margin(f));\n            return flagMargins.get(f);\n        };\n';
function removeMarginCache(text){
    if(!text.includes(marginCacheBlock)){
        assert(!text.includes('flagMargin('),'unknown flag-margin cache seam');
        return text;
    }
    assert.equal(text.split(marginCacheBlock).length,2,'exact flag-margin cache block');
    text=text.replace(marginCacheBlock,'');
    assert.equal(text.split('flagMargin(').length,4,'three flag-margin consumers');
    return text.replaceAll('flagMargin(','margin(');
}
export const withoutFlagMarginCache=await loadPolicy(removeMarginCache(source));
// Keep current-policy comparisons separate from the frozen numeric policy.
// Accept only the exact old or new preparation/consumer pair, never half an edit.
const oldArmed="    const armed=foes.filter(c=>has(c,'attack')||has(c,'ranged_attack')).map(c=>({c,radius:(has(c,'ranged_attack')?3:1)+(has(c,'move')?1:0)}));";
const preparedArmed="    const armed=foes.filter(c=>has(c,'attack')||has(c,'ranged_attack')).map(c=>{\n        const ranged=has(c,'ranged_attack'),mobile=has(c,'move');\n        return {c,radius:(ranged?3:1)+(mobile?1:0),mobile};\n    });";
const oldArrival="armed.every(({c:e,radius})=>!has(e,'move')||range(f,e)-radius>range(c,f)+2)";
const preparedArrival="armed.every(({c:e,radius,mobile})=>!mobile||range(f,e)-radius>range(c,f)+2)";
function removePreparedMobility(text){
    const prepared=text.includes(preparedArmed);
    assert.equal(text.split(prepared?preparedArmed:oldArmed).length,2,'exact enemy reach preparation');
    assert.equal(text.split(prepared?preparedArrival:oldArrival).length,2,'matching arrival consumer');
    assert(!text.includes(prepared?oldArrival:preparedArrival),'no mixed mobility consumers');
    return prepared?text.replace(preparedArmed,oldArmed).replace(preparedArrival,oldArrival):text;
}
export const withoutPreparedRaidMobility=await loadPolicy(removePreparedMobility(source));
// Retain the exact parent terrain admission for resource/equivalence checks.
const arrayTerrainAdmission="if(![0,1,2].includes(v))throw Error('terrain-unavailable');";
const directTerrainAdmission="if(v!==0&&v!==1&&v!==2)throw Error('terrain-unavailable');";
function removeTerrainAdmission(text){
    const direct=text.includes(directTerrainAdmission);
    assert.equal(text.split(direct?directTerrainAdmission:arrayTerrainAdmission).length,2,'exact terrain admission');
    assert(!text.includes(direct?arrayTerrainAdmission:directTerrainAdmission),'no mixed terrain admission');
    return direct?text.replace(directTerrainAdmission,arrayTerrainAdmission):text;
}
export const withoutTerrainAdmissionSource=removeTerrainAdmission(source);
export const withoutDirectTerrainAdmission=await loadPolicy(withoutTerrainAdmissionSource);
// Preserve the former Map memo too. Normalize admission before matching the
// complete reader; partial or unknown seams must still fail loud.
const mapTerrainInit=',terrain=new Map(),routes=[],targets=[];';
const byteTerrainInit=',routes=[],targets=[];\n    let terrain=null;';
const mapTerrainRead="    const read=p=>{const k=cell(p);if(!terrain.has(k)){if(work.terrainReads>=flagRaidLimits.terrainReads)throw Error('terrain-limit');\n        work.terrainReads++;const v=context.terrainAt(p);if(![0,1,2].includes(v))throw Error('terrain-unavailable');terrain.set(k,v);}return terrain.get(k);};";
const byteTerrainRead="    const read=p=>{\n        // Validated map cells use one byte: zero is unread, 1..3 encode 0..2.\n        // Allocate only on demand and never retain terrain across observations.\n        const k=cell(p);if(terrain===null)terrain=new Uint8Array(10000);\n        const known=terrain[k];if(known)return known-1;\n        if(work.terrainReads>=flagRaidLimits.terrainReads)throw Error('terrain-limit');\n        work.terrainReads++;const v=context.terrainAt(p);\n        if(![0,1,2].includes(v))throw Error('terrain-unavailable');\n        terrain[k]=v+1;return v;\n    };";
function removeByteTerrain(text){
    text=removeTerrainAdmission(text);
    const bytes=text.includes(byteTerrainInit);
    assert.equal(text.split(bytes?byteTerrainInit:mapTerrainInit).length,2,'exact terrain memo initialization');
    assert.equal(text.split(bytes?byteTerrainRead:mapTerrainRead).length,2,'matching complete terrain memo reader');
    assert(!text.includes(bytes?mapTerrainRead:byteTerrainRead),'no mixed terrain memo readers');
    return bytes?text.replace(byteTerrainInit,mapTerrainInit).replace(byteTerrainRead,mapTerrainRead):text;
}
export const withoutByteTerrainSource=removeByteTerrain(source);
export const withoutByteRaidTerrain=await loadPolicy(withoutByteTerrainSource);
// Numeric/string equivalence must also retain the frozen target-claim policy.
// Undo these later changes exactly; never edit or repin the frozen source.
const frozenSource=execFileSync('git',['show','ecf4b1bbfef878ec68691cd706c2e8d03ebaffec:src/strategy/flag-raid.js'],
    {cwd:new URL('../../',import.meta.url),encoding:'utf8'});
assert.equal(createHash('sha256').update(frozenSource).digest('hex'),'299f300a4fd949ed93720a7efa070800f8d179b8e36db25a894e936d28bf45e4');
const frozenTravel='meleeTravel=prepareMeleeTravel(friends,evading,contest,moves,all,travellers);';
assert.equal(frozenSource.split(seam).length,2,'frozen pair seam');
assert.equal(frozenSource.split(frozenTravel).length,2,'frozen travel seam');
const frozenBeforePair=frozenSource.replace(seam,'pairEscape=null;').replace(frozenTravel,'meleeTravel=null;');
let numericSource=removeByteTerrain(removePreparedMobility(removeMarginCache(frozenBeforePair)));
for(const [current,previous]of [
    ["target=old&&flags.find(f=>f.id===old.targetId&&available(f));\n                // Prefer geometric progress over a boundary hold. This does\n                // not certify a route; retain that hold if no alternative fits.\n                const hasProgressRoom=f=>range(c,f)>Math.max(0,8-margin(f));\n                if(!target||!hasProgressRoom(target)){\n                    const choices=flags.filter(available).sort(rank);\n                    target=choices.find(hasProgressRoom)??target??choices[0];\n                }",
        'target=old&&flags.find(f=>f.id===old.targetId&&available(f));\n                if(!target)target=flags.filter(available).sort(rank)[0];'],
    ["if(staging)prepositioning.add(c.id);\n            if(cell(c)===cell(target))continue; // Capture needs a later ownership observation.\n            // A buffered approach may stop short of the flag. Its closest\n            // possible endpoint is at least 8-margin(target) cells away.\n            const targetRange=range(c,target),goalRange=Math.max(0,targetRange-8,staging?8-margin(target):0);\n            if(staging&&goalRange>=targetRange){claimed.delete(target.id);continue;}\n            const routeDanger=staging?wideDanger():danger;",
        'if(staging)prepositioning.add(c.id);\n            const routeDanger=staging?wideDanger():danger;\n            if(cell(c)===cell(target))continue; // Capture needs a later ownership observation.'],
    ['const goal=pos(target);','const goal=pos(target),goalRange=Math.max(0,range(c,target)-8);'],
    ["// A scout cannot take another living actor's cell. Reconsider\n            // next tick without route-failure backoff; keep its own flag hold.\n            const available=f=>f.my!==true&&(!occupied.has(cell(f))||cell(f)===cell(c))&&!claimed.has(f.id)&&margin(f)>=3&&",
        'const available=f=>f.my!==true&&!claimed.has(f.id)&&margin(f)>=3&&'],
    ['if(stalls>=3){blocked.push({actorId:c.id,targetId:target.id,until:tick+3});claimed.delete(target.id);continue;}',
        'if(stalls>=3){blocked.push({actorId:c.id,targetId:target.id,until:tick+3});continue;}'],
    ["// A failed route owns no capture attempt. Let the other scout\n                // try from its own position within its existing one-query cap.\n                if(report.incomplete||!report.path.length){blocked.push({actorId:c.id,targetId:target.id,until:tick+3});\n                    claimed.delete(target.id);routes.push([all.indexOf(c),1]);continue;}",
        'if(report.incomplete||!report.path.length){blocked.push({actorId:c.id,targetId:target.id,until:tick+3});routes.push([all.indexOf(c),1]);continue;}'],
]){
    assert.equal(numericSource.split(current).length,2,'exact pre-claim-release comparison seam');
    numericSource=numericSource.replace(current,previous);
}
export const beforeScoutClaimRelease=await loadPolicy(numericSource);
