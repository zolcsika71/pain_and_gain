// Generated policy assessment, not a replay reconstruction or combat simulator.
// Candidates substitute only initial admission/ranking; production stays unchanged.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {registerHooks} from 'node:module';
import {adoptionFlow} from '../fixtures/opening-adoption-flow-world.js';
import {setupObjectiveWorld,checkRaidMovement} from '../fixtures/group-objective-generated-world.js';
import {openingWorld} from '../fixtures/opening-secondary-generated-world.js';
import {planFlagContest} from '../../src/strategy/flag-raid-contest.js';

const raidURL=new URL('../../src/strategy/flag-raid.js',import.meta.url).href;
const contestURL=new URL('../../src/strategy/flag-raid-contest.js',import.meta.url).href;
const source=fs.readFileSync(new URL(contestURL),'utf8')
    .replace("from './supported-contest.js'", `from ${JSON.stringify(new URL('../../src/strategy/supported-contest.js', import.meta.url).href)}`);
const ranking="a.spread - b.spread || a.distance - b.distance || b.swing - a.swing";
const admission='flags.filter(f => f.scorePerTick >= 4 &&';
const budget="if (!contact && g.some(c => range(c, f) > flagContestLimits.lifetime + 3)) { reject('clock'); continue; }";
for(const seam of [ranking,admission,budget])assert.equal(source.split(seam).length,2);
function candidate(score,expand=false){
    let code=source.replace(ranking,`(tick === 1 && a.mode === 'travel' && b.mode === 'travel' ?
        Number(b.flag.scorePerTick === ${score}) - Number(a.flag.scorePerTick === ${score}) : 0) || ${ranking}`);
    if(expand)code=code.replace(admission,
        "flags.filter(f => (f.scorePerTick >= 4 || tick === 1 && f.scorePerTick === 3 && !guarded(f)) &&");
    assert(code.includes(budget),'optimistic arrival admission must remain intact');
    code=code.replace("from './group-travel-detour.js'",`from ${JSON.stringify(new URL('../../src/strategy/group-travel-detour.js',import.meta.url).href)}`);
    return 'data:text/javascript;base64,'+Buffer.from(code).toString('base64');
}
const rankURL=candidate(4),peripheralURL=candidate(3,true);
registerHooks({resolve(s,c,next){
    if(s==='./flag-raid-contest.js'&&c.parentURL===raidURL){
        const code=`export {validFlagContestState,supportFlagWithdrawal} from ${JSON.stringify(contestURL)};
import {planFlagContest as baseline} from ${JSON.stringify(contestURL)};
import {planFlagContest as rank} from ${JSON.stringify(rankURL)};
import {planFlagContest as peripheral} from ${JSON.stringify(peripheralURL)};
export function planFlagContest(...a){return ({baseline,rank,peripheral}[globalThis.__adoption.variant])(...a);}`;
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
async function run(t,variant,options={}){
    const w=await adoptionFlow(t,{opening:false,probe:false,adoption:false,
        configurationOverrides:{flagRaidExperiment:true,raidGroupTravelDetourExperiment:true},
        configure:w=>setupObjectiveWorld(w,options)});
    w.variant=variant;w.policyCalls=0;
    // No scout route is manufactured. Supplied observations are not resolved effects.
    w.searchPath=()=>({path:[],incomplete:true,ops:0});
    const rows=[];let initial;
    for(let tick=1;tick<=100;tick++){
        if(options.pressure&&tick>1){
            const delta=options.mirror?-1:1;
            for(const e of w.enemies)if(count(e,'attack')||count(e,'ranged_attack')||count(e,'heal')){
                const p={x:e.x+delta,y:e.y+delta};
                if(tick<=30&&!w.spacing.creeps.some(c=>c!==e&&cell(c)===cell(p)))Object.assign(e,p);
            }
        }
        w.step(tick);const moves=checkRaidMovement(w),d=w.game.flagRaid.contest,s=w.raidPlan.state.contest;
        if(tick===1){
            assert.equal(s.phase,'active');
            const flag=w.flags.find(f=>f.id===s.flagId);
            initial={flag:s.flagId,ids:s.ids.slice(),deadline:d.deadline,
                minimumLocalSteps:Math.max(...s.ids.map(id=>Math.max(0,range(w.actor(id),flag)-3)))};
            assert(initial.minimumLocalSteps<=48);assert.equal(initial.deadline,49);
        }
        const flag=w.flags.find(f=>f.id===initial.flag);
        rows.push({tick,phase:d?.phase,reason:d?.reason,flag:d?.flag,deadline:d?.deadline,
            initialDefense:s?.phase==='active'&&s.started===1?s.defenseStarted:null,
            initialGroupNear:initial.ids.every(id=>range(w.actor(id),flag)<=3),
            initialOwned:flag.my===true,
            income:w.flags.filter(f=>f.my===true).reduce((n,f)=>n+f.scorePerTick,0),
            owned:w.flags.filter(f=>f.my===true).map(f=>f.id),
            moves:moves.map(p=>({id:p.id,x:p.x,y:p.y})),work:w.game.flagRaid.work});
        const supplied=options.displacement==='none'?[]:options.displacement==='partial'?moves.filter((_,i)=>i%2===0):moves;
        w.observe(supplied);
        for(const f of w.flags)if(w.myCreeps.some(c=>cell(c)===cell(f)))f.my=true;
    }
    assert.equal(w.policyCalls,100);
    const firstRelease=rows.find(r=>r.phase==='withdraw');
    assert(firstRelease,'initial group must release within travel + defense + confirmation limits');
    assert(firstRelease.tick<=98);
    return {initial,firstRelease:{tick:firstRelease.tick,reason:firstRelease.reason},
        firstArrival:rows.find(r=>r.initialGroupNear)?.tick??null,
        firstOwnership:rows.find(r=>r.initialOwned)?.tick??null,
        firstDefense:rows.find(r=>r.initialDefense!==null)?.initialDefense??null,
        finalIncome:rows.at(-1).income,scoreProxy:rows.reduce((n,r)=>n+r.income,0),rows};
}
const brief=r=>({...r,rows:undefined});
for(const mirror of [false,true])for(const pressure of [false,true])
    test(`reachable peripheral opening mirror=${mirror} pressure=${pressure}`,async t=>{
        const options={mirror,pressure};
        const baseline=await run(t,'baseline',options),rank=await run(t,'rank',options),peripheral=await run(t,'peripheral',options);
        assert.deepEqual(rank,baseline,'ranking alone cannot make unreachable healer flags admissible');
        assert.equal(baseline.initial.flag,'centre');assert.equal(peripheral.initial.flag,'far');
        assert(peripheral.firstArrival!==null&&peripheral.firstArrival<49);
        assert(peripheral.firstOwnership!==null&&peripheral.firstDefense!==null);
        assert.equal(peripheral.firstRelease.tick,peripheral.firstDefense+48);
        assert.equal(peripheral.firstRelease.reason,'defense-deadline');
        t.diagnostic(JSON.stringify({options,baseline:brief(baseline),peripheral:brief(peripheral)}));
    });
for(const kind of ['blocked','none','partial'])test(`peripheral admission retains adverse release: ${kind}`,async t=>{
    const options={terrain:kind==='blocked'?'blocked':'plain',displacement:kind};
    const baseline=await run(t,'baseline',options),peripheral=await run(t,'peripheral',options);
    assert.equal(peripheral.firstArrival,null);assert(peripheral.firstRelease.tick<=49);
    if(kind!=='partial')assert.equal(peripheral.firstRelease.reason,'stalled');
    t.diagnostic(JSON.stringify({options,baseline:brief(baseline),peripheral:brief(peripheral)}));
});

for(const kind of ['later','nearby-threat','owned','out-of-budget'])
    test(`initial peripheral candidate preserves admission: ${kind}`,async()=>{
        const w=openingWorld();setupObjectiveWorld(w);w.creeps=w.spacing.creeps;w.tick=kind==='later'?2:1;
        const low=w.flags.filter(f=>f.scorePerTick===3);
        if(kind==='owned')for(const f of low)f.my=true;
        if(kind==='out-of-budget')low.forEach((f,i)=>Object.assign(f,{x:2+i*3,y:65}));
        if(kind==='nearby-threat'){
            const armed=w.enemies.filter(c=>count(c,'attack')||count(c,'ranged_attack'));
            low.forEach((f,i)=>Object.assign(armed[i],{x:f.x+1,y:f.y}));
        }
        w.distinct();
        const context={read:()=>0,occupied:new Set(w.spacing.creeps.map(cell)),groupTravelDetour:true};
        const {planFlagContest:peripheral}=await import(peripheralURL);
        const actual=planFlagContest(w,null,null,context),trial=peripheral(w,null,null,context);
        assert.equal(trial.state?.flagId,actual.state?.flagId);
        assert.deepEqual(trial.moves,actual.moves);
        if(kind!=='out-of-budget')assert.deepEqual(trial,actual);
    });
