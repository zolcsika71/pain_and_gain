// Generated ablation: ordinary army versus current group allocation.
// No opponent AI, damage resolution or runtime configuration qualification.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {registerHooks} from 'node:module';
import {adoptionFlow} from '../fixtures/opening-adoption-flow-world.js';
import {setupObjectiveWorld,checkRaidMovement} from '../fixtures/group-objective-generated-world.js';

const raidURL=new URL('../../src/strategy/flag-raid.js',import.meta.url).href;
const contestURL=new URL('../../src/strategy/flag-raid-contest.js',import.meta.url).href;
const source=fs.readFileSync(new URL(contestURL),'utf8')
    .replace("from './supported-contest.js'", `from ${JSON.stringify(new URL('../../src/strategy/supported-contest.js', import.meta.url).href)}`);
const seam='const choices = [], objectives = flags.filter(f => f.scorePerTick >= 4 &&';
assert.equal(source.split(seam).length,2);
// Remove new group admission only. Existing episodes/withdrawal and ordinary
// movement keep their actual implementation. This is a test control, not a fix.
const ablationSource=source.replace(seam,'const choices = [], objectives = flags.filter(f => false && f.scorePerTick >= 4 &&')
    .replace("from './group-travel-detour.js'",`from ${JSON.stringify(new URL('../../src/strategy/group-travel-detour.js',import.meta.url).href)}`);
const ablationURL='data:text/javascript;base64,'+Buffer.from(ablationSource).toString('base64');
registerHooks({resolve(s,c,next){
    if(s==='./flag-raid-contest.js'&&c.parentURL===raidURL){
        const code=`export {validFlagContestState,supportFlagWithdrawal} from ${JSON.stringify(contestURL)};
import {planFlagContest as baseline} from ${JSON.stringify(contestURL)};
import {planFlagContest as ordinary} from ${JSON.stringify(ablationURL)};
export function planFlagContest(...a){return (globalThis.__adoption.ordinaryOnly?ordinary:baseline)(...a);}`;
        return {url:'data:text/javascript,'+encodeURIComponent(code),shortCircuit:true};
    }
    if(s==='./strategy/flag-raid.js'&&c.parentURL?.includes('/src/loop.js')){
        const code=`import {planFlagRaid as plan} from ${JSON.stringify(raidURL)};
export function planFlagRaid(...a){const w=globalThis.__adoption;w.policyCalls++;return w.raidPlan=plan(...a);}`;
        return {url:'data:text/javascript,'+encodeURIComponent(code),shortCircuit:true};
    }
    return next(s,c);
}});
const cell=p=>`${p.x},${p.y}`,range=(a,b)=>Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y));
const count=(c,k)=>c.body.filter(p=>p.type===k&&p.hits>0).length;
async function run(t,ordinaryOnly,options={}){
    const w=await adoptionFlow(t,{opening:false,probe:false,adoption:false,
        configurationOverrides:{flagRaidExperiment:true,raidGroupTravelDetourExperiment:true},
        configure:w=>setupObjectiveWorld(w,options)});
    w.ordinaryOnly=ordinaryOnly;w.policyCalls=0;
    // Both arms receive identical unavailable scout reports.
    w.searchPath=()=>({path:[],incomplete:true,ops:0});
    const result={incomeProxy:0,finalIncome:0,groupUnitTicks:0,defenseUnitTicks:0,
        rangedWithoutHealerTicks:0,pressuredRangedWithoutHealerTicks:0,
        captures:[],episodes:[],releases:[],openingArmyMoves:0};
    let lastStarted=null;
    for(let tick=1;tick<=100;tick++){
        if(options.pressure&&tick>1&&tick<=30){
            const delta=options.mirror?-1:1;
            for(const e of w.enemies)if(count(e,'attack')||count(e,'ranged_attack')||count(e,'heal')){
                const p={x:e.x+delta,y:e.y+delta};
                if(!w.spacing.creeps.some(c=>c!==e&&cell(c)===cell(p)))Object.assign(e,p);
            }
        }
        const armed=w.enemies.filter(c=>count(c,'attack')||count(c,'ranged_attack'));
        const margin=p=>Math.min(Infinity,...armed.map(e=>range(e,p)-(count(e,'ranged_attack')?3:1)-(count(e,'move')?1:0)));
        const healers=w.myCreeps.filter(c=>count(c,'heal'));
        for(const c of w.myCreeps.filter(c=>count(c,'ranged_attack')))if(!healers.some(h=>range(c,h)<=3)){
            result.rangedWithoutHealerTicks++;
            if(margin(c)<8)result.pressuredRangedWithoutHealerTicks++;
        }
        w.step(tick);const moves=checkRaidMovement(w),s=w.raidPlan.state.contest,d=w.game.flagRaid.contest;
        const groupIds=s?.phase==='active'?s.ids:[];
        if(ordinaryOnly){assert.equal(s,null);assert.equal(d,undefined);}
        if(tick===1)result.openingArmyMoves=moves.filter(p=>!p.id.startsWith('scout')).length;
        if(groupIds.length){
            result.groupUnitTicks+=groupIds.length;
            assert.equal(d.deadline,(s.defenseStarted??s.arrivalWait??s.started)+(s.defenseStarted!==null?48:s.arrivalWait!==null?1:48));
            if(s.defenseStarted!==null)result.defenseUnitTicks+=groupIds.length;
            if(lastStarted!==s.started){
                result.episodes.push({tick,flag:s.flagId,members:s.ids.slice()});lastStarted=s.started;
            }
        }
        if(d?.phase==='withdraw')result.releases.push({tick,reason:d.reason});
        // Unowned army travel keeps its existing wide envelope. This does not
        // claim that ordinary movement provides the group's support guarantee.
        for(const move of moves)if(!move.id.startsWith('scout')&&!groupIds.includes(move.id)&&margin(w.actor(move.id))>=8)
            assert(margin(move)>=8);
        result.finalIncome=w.flags.filter(f=>f.my===true).reduce((n,f)=>n+f.scorePerTick,0);
        result.incomeProxy+=result.finalIncome;
        const supplied=options.displacement==='none'?[]:options.displacement==='partial'?moves.filter((_,i)=>i%2===0):moves;
        w.observe(supplied);
        for(const f of w.flags){
            const actor=w.myCreeps.find(c=>cell(c)===cell(f));
            if(f.my!==true&&actor){
                f.my=true;
                // Ownership becomes observable next tick, not at command issue.
                if(tick<100)result.captures.push({tick:tick+1,flag:f.id,actor:actor.id,group:groupIds.includes(actor.id)});
            }
        }
    }
    assert.equal(w.policyCalls,100);
    if(ordinaryOnly){assert.equal(result.groupUnitTicks,0);assert.equal(result.episodes.length,0);}
    return result;
}
for(const near of [false,true])for(const mirror of [false,true])for(const pressure of [false,true])
    test(`group contribution near=${near} mirror=${mirror} pressure=${pressure}`,async t=>{
        const options={near,mirror,pressure};
        const grouped=await run(t,false,options),ordinary=await run(t,true,options);
        assert.equal(grouped.episodes[0].tick,1);assert(grouped.groupUnitTicks>0);
        assert.equal(ordinary.openingArmyMoves,12);
        assert(grouped.captures.length>0);assert(ordinary.captures.length>0);
        const captured=(result,flag)=>result.captures.find(c=>c.flag===flag);
        if(!near){
            // Ordinary travel acquires this peripheral flag in either arm.
            // The current group allocation costs one observation here.
            const groupedFar=captured(grouped,'far'),ordinaryFar=captured(ordinary,'far');
            assert.deepEqual([groupedFar.tick,ordinaryFar.tick],[42,41]);
            assert.equal(groupedFar.group,false);
            assert.equal(ordinaryFar.group,false);
        }
        if(!near&&!mirror&&pressure){
            assert(ordinary.incomeProxy>grouped.incomeProxy);
            assert(ordinary.finalIncome>grouped.finalIncome);
            // The updated north journey reaches ownership at 81, with
            // capture now attributable to the group in this comparison.
            assert.deepEqual(grouped.captures.filter(c=>c.group).map(({flag,tick})=>({flag,tick})),
                [{flag:'north',tick:81}]);
            assert(ordinary.rangedWithoutHealerTicks>grouped.rangedWithoutHealerTicks);
        }
        if(near&&mirror){
            // The group still brings south income forward and keeps more
            // ranged units near healing. In these current traces, ordinary
            // travel gains more aggregate income from the other flags.
            const groupedSouth=captured(grouped,'south'),ordinarySouth=captured(ordinary,'south');
            assert.equal(groupedSouth.group,true);
            assert.deepEqual([groupedSouth.tick,ordinarySouth.tick],[31,36]);
            assert(grouped.rangedWithoutHealerTicks<ordinary.rangedWithoutHealerTicks);
            assert.deepEqual([grouped.incomeProxy,ordinary.incomeProxy],pressure?[949,971]:[1272,1350]);
        }
        t.diagnostic(JSON.stringify({options,grouped,ordinary}));
    });
for(const kind of ['blocked','none','partial'])test(`group contribution adverse ${kind}`,async t=>{
    const options={terrain:kind==='blocked'?'blocked':'plain',displacement:kind};
    const grouped=await run(t,false,options),ordinary=await run(t,true,options);
    assert(grouped.releases[0].tick<=49);
    if(kind!=='partial'){
        assert.equal(grouped.releases[0].reason,'stalled');
        assert.equal(grouped.incomeProxy,0);assert.equal(ordinary.incomeProxy,0);
    }
    t.diagnostic(JSON.stringify({options,grouped,ordinary}));
});
