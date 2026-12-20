// Generated comparison, not replay reconstruction or live qualification.
// Explicit counterfactual: pre-correction admission with outer-first ranking.
// Runtime-policy tests below do not substitute the proposal implementation.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {registerHooks} from 'node:module';
import {adoptionFlow} from '../fixtures/opening-adoption-flow-world.js';
import {planFlagContest,flagContestLimits} from '../../src/strategy/flag-raid-contest.js';
import {openingWorld} from '../fixtures/opening-secondary-generated-world.js';
import {setupObjectiveWorld as setup,checkRaidMovement as check} from '../fixtures/group-objective-generated-world.js';

const raidURL=new URL('../../src/strategy/flag-raid.js',import.meta.url).href;
const contestURL=new URL('../../src/strategy/flag-raid-contest.js',import.meta.url).href;
const source=fs.readFileSync(new URL(contestURL),'utf8')
    .replace("from './supported-contest.js'", `from ${JSON.stringify(new URL('../../src/strategy/supported-contest.js', import.meta.url).href)}`);
const needle='choices.sort((a, b) => Number(a.localDefense) - Number(b.localDefense) ||';
assert.equal(source.split(needle).length,2,'comparison must match one known ranking seam');
const budgetGuard='                    if (!contact && g.some(c => range(c, f) > flagContestLimits.lifetime + 3)) { reject(\'clock\'); continue; }';
assert.equal(source.split(budgetGuard).length,2,'counterfactual must remove exactly the new admission guard');
// This historical pre-budget counterfactual must omit the later sequential
// assembly guard too. Its impossible outer journey is intentionally preserved.
const assemblyGuard=`                    if (!contact) {
                        // The healer holds until every gun is within range three.
                        // Assembly and healer travel spend the same fixed clock;
                        // even ideal one-cell steps cannot overlap these phases.
                        const assembly = Math.max(0, ...guns.map(c => range(c, h) - 3));
                        const travel = Math.max(0, range(h, f) - 3);
                        if (assembly + travel > flagContestLimits.lifetime) { reject('clock'); continue; }
                    }`;
assert.equal(source.split(assemblyGuard).length,2,'counterfactual must remove exactly the sequential admission guard');
const trialSource=source.replace(budgetGuard,'').replace(assemblyGuard,'').replace(needle,`choices.sort((a, b) =>
    (tick === 1 && a.mode === 'travel' && b.mode === 'travel' ?
        Number(b.flag.scorePerTick === 4) - Number(a.flag.scorePerTick === 4) : 0) ||
    Number(a.localDefense) - Number(b.localDefense) ||`)
    .replace("from './group-travel-detour.js'",`from ${JSON.stringify(new URL('../../src/strategy/group-travel-detour.js',import.meta.url).href)}`);
const candidateURL='data:text/javascript;base64,'+Buffer.from(trialSource).toString('base64');
registerHooks({resolve(s,c,next){
    if(s==='./flag-raid-contest.js'&&c.parentURL===raidURL){
        const code=`export {validFlagContestState,supportFlagWithdrawal} from ${JSON.stringify(contestURL)};
import {planFlagContest as baseline} from ${JSON.stringify(contestURL)};
import {planFlagContest as candidate} from ${JSON.stringify(candidateURL)};
export function planFlagContest(...a){return (globalThis.__adoption.outerFirst?candidate:baseline)(...a);}`;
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
async function run(t,outerFirst,options={}){
    const w=await adoptionFlow(t,{opening:false,probe:false,adoption:false,
        configurationOverrides:{flagRaidExperiment:true,raidGroupTravelDetourExperiment:true},
        configure:w=>setup(w,options)});
    w.outerFirst=outerFirst;w.policyCalls=0;
    // Declined scout reports isolate group/ordinary-army travel, not scout success.
    w.searchPath=()=>({path:[],incomplete:true,ops:0});
    const rows=[];let initial=null;
    for(let tick=1;tick<=50;tick++){
        if(options.pressure&&tick>1){
            // Supplied enemy marching observations; no opponent AI/HP resolution.
            const delta=options.mirror?-1:1;
            for(const e of w.enemies)if(count(e,'attack')||count(e,'ranged_attack')||count(e,'heal')){
                const p={x:e.x+delta,y:e.y+delta};
                if(tick<=30&&!w.spacing.creeps.some(c=>c!==e&&cell(c)===cell(p)))Object.assign(e,p);
            }
        }
        w.step(tick);const moves=check(w),d=w.game.flagRaid.contest;
        if(tick===1){
            const s=w.raidPlan.state.contest;assert.equal(s.phase,'active');initial={flag:s.flagId,ids:s.ids.slice(),deadline:d.deadline};
            const group=s.ids.map(id=>w.actor(id)),flag=w.flags.find(f=>f.id===s.flagId);
            // Even capture by a separate scout cannot beat this local-arrival bound.
            initial.minimumLocalSteps=Math.max(...group.map(c=>Math.max(0,range(c,flag)-3)));
            initial.minimumGunCaptureSteps=Math.min(...group.slice(1).map(c=>range(c,flag)));
        }
        rows.push({tick,phase:d?.phase,reason:d?.reason,flag:d?.flag,deadline:d?.deadline,
            initialGroupNear:initial.ids.every(id=>range(w.actor(id),w.flags.find(f=>f.id===initial.flag))<=3),
            income:w.flags.filter(f=>f.my===true).reduce((s,f)=>s+f.scorePerTick,0),moves:moves.length});
        const supplied=options.displacement==='none'?[]:options.displacement==='partial'?moves.filter((_,i)=>i%2===0):moves;
        w.observe(supplied);
        for(const f of w.flags)if(w.myCreeps.some(c=>cell(c)===cell(f)))f.my=true;
    }
    assert.equal(w.policyCalls,50);
    return {initial,firstRelease:rows.find(r=>r.phase==='withdraw'),firstArrival:rows.find(r=>r.initialGroupNear)?.tick??null,
        finalIncome:rows.at(-1).income,scoreProxy:rows.reduce((s,r)=>s+r.income,0),rows};
}
for(const mirror of [false,true])for(const pressure of [false,true])test(`corner opening pair mirror=${mirror} pressure=${pressure}`,async t=>{
    const baseline=await run(t,false,{mirror,pressure}),outer=await run(t,true,{mirror,pressure});
    assert.equal(baseline.initial.flag,'centre');assert.notEqual(outer.initial.flag,'centre');
    assert(outer.initial.minimumLocalSteps>48);assert.equal(outer.initial.deadline,49);assert.equal(outer.firstArrival,null);
    assert(outer.firstRelease.tick<=49);assert.equal(outer.firstRelease.reason,'deadline');
    t.diagnostic(JSON.stringify({baseline:{...baseline,rows:undefined},outer:{...outer,rows:undefined}}));
});
for(const mirror of [false,true])test(`nearer outer objective remains a feasible control mirror=${mirror}`,async t=>{
    const outer=await run(t,false,{near:true,mirror});
    assert(outer.initial.minimumLocalSteps<48);assert.notEqual(outer.initial.flag,'centre');
    assert(outer.firstArrival!==null&&outer.firstArrival<49);
    t.diagnostic(JSON.stringify({...outer,rows:undefined}));
});
for(const kind of ['blocked','none','partial'])test(`outer-first preserves adverse release: ${kind}`,async t=>{
    const outer=await run(t,true,{terrain:kind==='blocked'?'blocked':'plain',displacement:kind});
    assert.equal(outer.initial.deadline,49);assert(outer.firstRelease.tick<=49);assert.equal(outer.firstArrival,null);
    if(kind!=='partial')assert.equal(outer.firstRelease.reason,'stalled');
    t.diagnostic(JSON.stringify({...outer,rows:undefined}));
});

for(const mirror of [false,true])test(`unreachable quiet group falls back to ordinary army movement mirror=${mirror}`,async t=>{
    const w=await adoptionFlow(t,{opening:false,probe:false,adoption:false,
        configurationOverrides:{flagRaidExperiment:true,raidGroupTravelDetourExperiment:true},
        configure:w=>setup(w,{mirror,centreOwned:true})});
    w.outerFirst=false;w.policyCalls=0;w.searchPath=()=>({path:[],incomplete:true,ops:0});
    w.step(1);const moves=check(w);
    assert.equal(w.raidPlan.state.contest,null);
    assert.equal(w.game.flagRaid.contest.reason,'no-supported-advantage');
    assert.equal(moves.filter(p=>count(w.actor(p.id),'attack')||count(w.actor(p.id),'ranged_attack')||count(w.actor(p.id),'heal')).length,12);
    assert.equal(w.policyCalls,1);
});

for(const mirror of [false,true])for(const distance of [50,51,52])for(const farGunOnly of [false,true])
    test(`optimistic arrival boundary distance=${distance} farGunOnly=${farGunOnly} mirror=${mirror}`,()=>{
        const w=openingWorld();setup(w);
        w.myCreeps.forEach((c,i)=>Object.assign(c,{x:2+i%4,y:20+Math.floor(i/4)}));
        for(const f of w.flags)f.my=true;
        Object.assign(w.flags.find(f=>f.id==='south'),{x:90,y:50,my:undefined});
        const ids=['guardH2','guardR0','guardR1','guardR2'];
        ids.forEach((id,i)=>Object.assign(w.actor(id),{x:90-(farGunOnly&&i!==3?48:distance),y:48+i}));
        if(mirror)for(const p of [...w.spacing.creeps,...w.flags])Object.assign(p,{x:99-p.x,y:99-p.y});
        w.distinct();w.creeps=w.spacing.creeps;w.tick=17;
        let reads=0;
        const p=planFlagContest(w,null,null,{read:()=>{reads++;return 0;},occupied:new Set(w.spacing.creeps.map(cell))});
        if(distance>51){
            assert.equal(p.state,null);assert.equal(p.moves.size,0);assert.equal(reads,0);
            assert.equal(p.diagnostic.reason,'no-supported-advantage');
        }else{
            assert.equal(p.state.phase,'active');assert.equal(p.state.started,17);
            assert.equal(p.state.flagId,'south');assert.equal(p.diagnostic.deadline,65);
            assert.equal(p.state.defenseStarted,null);assert.equal(p.state.arrivalWait,null);
        }
        for(const[k,v]of Object.entries(p.diagnostic.work))assert(v<=flagContestLimits[k]);
    });
