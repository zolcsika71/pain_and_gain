// Generated local-recruitment comparison; no replay, opponent AI or damage model.
// Only the candidate arm substitutes fresh quiet admission. Runtime is unchanged.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {registerHooks} from 'node:module';
import {adoptionFlow} from '../fixtures/opening-adoption-flow-world.js';
import {setupObjectiveWorld as setup,checkRaidMovement as check} from '../fixtures/group-objective-generated-world.js';

const raidURL=new URL('../../src/strategy/flag-raid.js',import.meta.url).href;
const contestURL=new URL('../../src/strategy/flag-raid-contest.js',import.meta.url).href;
const source=fs.readFileSync(new URL(contestURL),'utf8')
    .replace("from './supported-contest.js'", `from ${JSON.stringify(new URL('../../src/strategy/supported-contest.js', import.meta.url).href)}`);
const seam='                const g = [h, ...guns];';
assert.equal(source.split(seam).length,2,'exact candidate admission seam');
const trialSource=source.replace(seam,seam+'\n                if (!contact && range(h, f) > 24) continue;')
    .replace("from './group-travel-detour.js'",`from ${JSON.stringify(new URL('../../src/strategy/group-travel-detour.js',import.meta.url).href)}`);
const candidateURL='data:text/javascript;base64,'+Buffer.from(trialSource).toString('base64');
registerHooks({resolve(s,c,next){
    if(s==='./flag-raid-contest.js'&&c.parentURL===raidURL){
        const code=`export {validFlagContestState,supportFlagWithdrawal} from ${JSON.stringify(contestURL)};
import {planFlagContest as baseline} from ${JSON.stringify(contestURL)};
import {planFlagContest as candidate} from ${JSON.stringify(candidateURL)};
export function planFlagContest(...a){return (globalThis.__adoption.localRecruitment?candidate:baseline)(...a);}`;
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
async function run(t,localRecruitment,options={}){
    const w=await adoptionFlow(t,{opening:false,probe:false,adoption:false,
        configurationOverrides:{flagRaidExperiment:true,raidGroupTravelDetourExperiment:true},
        configure:w=>setup(w,options)});
    w.localRecruitment=localRecruitment;w.policyCalls=0;
    // Scouts receive explicit unavailable reports in both arms.
    w.searchPath=()=>({path:[],incomplete:true,ops:0});
    const rows=[],episodes=[];let episode=null,previous=null;
    for(let tick=1;tick<=120;tick++){
        if(options.pressure&&tick>1&&tick<=30){
            const delta=options.mirror?-1:1;
            for(const e of w.enemies)if(count(e,'attack')||count(e,'ranged_attack')||count(e,'heal')){
                const p={x:e.x+delta,y:e.y+delta};
                if(!w.spacing.creeps.some(c=>c!==e&&cell(c)===cell(p)))Object.assign(e,p);
            }
        }
        w.step(tick);const moves=check(w),d=w.game.flagRaid.contest,s=w.raidPlan.state.contest;
        const active=s?.phase==='active',group=active?s.ids.map(id=>w.actor(id)):[];
        if(active&&(!previous||previous.started!==s.started)){
            const flag=w.flags.find(f=>f.id===s.flagId);
            episode={tick,flag:s.flagId,distance:range(group[0],flag),spread:Math.max(...group.slice(1).map(c=>range(c,group[0]))),defense:null,release:null};
            episodes.push(episode);
            if(localRecruitment&&s.mode==='travel')assert(episode.distance<=24);
        }
        if(active){
            assert.equal(d.deadline,s.defenseStarted!==null?s.defenseStarted+48:s.arrivalWait!==null?s.arrivalWait+1:s.started+48);
            if(previous?.phase==='active'){
                assert.equal(s.started,previous.started);assert.deepEqual(s.ids,previous.ids);assert.equal(s.flagId,previous.flagId);
            }
            if(s.defenseStarted!==null){
                const flag=w.flags.find(f=>f.id===s.flagId);assert.equal(flag.my,true);
                if(episode.defense===null){assert(group.every(c=>range(c,flag)<=3));episode.defense=tick;}
            }
        }else if(d?.phase==='withdraw'&&episode)episode.release={tick,reason:d.reason};
        const high=w.flags.filter(f=>f.my===true&&f.scorePerTick>=4).map(f=>f.id);
        rows.push({tick,high,defense:active&&s.defenseStarted!==null?1:0,
            income:w.flags.filter(f=>f.my===true).reduce((n,f)=>n+f.scorePerTick,0),
            armyMoves:moves.filter(p=>!p.id.startsWith('scout')).length,
            groupMoves:moves.filter(p=>group.some(c=>c.id===p.id)).length});
        const supplied=options.displacement==='none'?[]:options.displacement==='partial'?moves.filter((_,i)=>i%2===0):moves;
        w.observe(supplied);
        // Supplied capture observations, not an engine score model. Enemy captures
        // are applied only if a supplied enemy actor actually occupies the flag.
        for(const f of w.flags){
            if(w.myCreeps.some(c=>cell(c)===cell(f)))f.my=true;
            else if(w.enemies.some(c=>cell(c)===cell(f)))f.my=false;
        }
        previous=s;
    }
    assert.equal(w.policyCalls,120);
    return {episodes,firstHigh:rows.find(r=>r.high.length)?.tick??null,
        defenseTicks:rows.reduce((n,r)=>n+r.defense,0),highFlagTicks:rows.reduce((n,r)=>n+r.high.length,0),
        finalIncome:rows.at(-1).income,fixtureIncomeSum:rows.reduce((n,r)=>n+r.income,0),
        openingArmyMoves:rows[0].armyMoves,armyMoves:rows.reduce((n,r)=>n+r.armyMoves,0)};
}
for(const near of [false,true])for(const mirror of [false,true])for(const pressure of [false,true])
    test(`local recruitment pair near=${near} mirror=${mirror} pressure=${pressure}`,async t=>{
        const baseline=await run(t,false,{near,mirror,pressure});
        const candidate=await run(t,true,{near,mirror,pressure});
        assert.equal(baseline.episodes[0].tick,1);assert(candidate.episodes.length===0||candidate.episodes[0].tick>1);
        assert.equal(candidate.openingArmyMoves,12);
        // A concrete counterexample blocks promotion of the distance-only gate.
        if(near&&mirror&&pressure){
            assert(candidate.firstHigh>baseline.firstHigh);
            assert(candidate.highFlagTicks<baseline.highFlagTicks);
        }
        t.diagnostic(JSON.stringify({options:{near,mirror,pressure},baseline,candidate}));
    });
for(const kind of ['blocked','none','partial'])test(`local recruitment adverse ${kind}`,async t=>{
    const options={terrain:kind==='blocked'?'blocked':'plain',displacement:kind};
    const baseline=await run(t,false,options),candidate=await run(t,true,options);
    t.diagnostic(JSON.stringify({kind,baseline,candidate}));
});

for(const mirror of [false,true])test(`failed scout routes leave their flags available to ordinary army mirror=${mirror}`,async t=>{
    const w=await adoptionFlow(t,{opening:false,probe:false,adoption:false,
        configurationOverrides:{flagRaidExperiment:true,raidGroupTravelDetourExperiment:true},
        configure:w=>setup(w,{mirror,centreOwned:true})});
    w.localRecruitment=false;w.policyCalls=0;
    w.searchPath=()=>({path:[],incomplete:true,ops:0});
    w.step(1);check(w);const d=w.game.flagRaid;
    assert.equal(w.raidPlan.state.contest,null);assert.equal(d.work.queries,2);
    assert.equal(d.routes.length,2);assert(d.routes.every(([,status])=>status===1));
    // A failed attempt releases the claim before the other scout's query.
    assert.equal(d.targets.length,2);
    assert.equal(new Set(d.targets.map(([actor])=>actor)).size,2);
    const target=d.targets[0][1];
    assert.equal(d.targets[1][1],target);
    assert(d.armyTargets.some(([,flag])=>flag===target),
        'failed scout routing must not divert the whole army away from the reachable flag');
    const {assignments,blocked}=w.raidPlan.state;
    assert.equal(assignments.length,0);
    assert.equal(blocked.length,2);
    assert.equal(new Set(blocked.map(b=>b.actorId)).size,2);
    assert(blocked.every(b=>b.targetId===w.flags[target].id&&b.until===4));
});

for(const mirror of [false,true])test(`accepted scout routes preserve distinct targets and army separation mirror=${mirror}`,async t=>{
    const w=await adoptionFlow(t,{opening:false,probe:false,adoption:false,
        configurationOverrides:{flagRaidExperiment:true,raidGroupTravelDetourExperiment:true},
        configure:w=>setup(w,{mirror,centreOwned:true})});
    w.localRecruitment=false;w.policyCalls=0;
    w.searchPath=(origin,goal,{costMatrix})=>{
        const path=[];let p=origin;
        while(range(p,goal.pos)>goal.range){
            p={x:p.x+Math.sign(goal.pos.x-p.x),y:p.y+Math.sign(goal.pos.y-p.y)};
            assert.notEqual(costMatrix.get(p.x,p.y),255);path.push(p);assert(path.length<=8);
        }
        return {path,incomplete:false,ops:8};
    };
    w.step(1);check(w);const d=w.game.flagRaid;
    assert.equal(d.routes.length,2);assert(d.routes.every(([,status])=>status===0));
    const targets=new Set(d.targets.map(([,flag])=>flag));assert.equal(targets.size,2);
    assert.equal(w.raidPlan.state.assignments.length,2);
    assert(w.raidPlan.state.assignments.every(a=>a.next));
    assert(d.armyTargets.length>0);assert(d.armyTargets.every(([,flag])=>!targets.has(flag)));
});

for(const mirror of [false,true])for(const incomplete of [false,true])
    test(`mixed fresh and cached scout availability mirror=${mirror} incomplete=${incomplete}`,async t=>{
        const w=await adoptionFlow(t,{opening:false,probe:false,adoption:false,
            configurationOverrides:{flagRaidExperiment:true,raidGroupTravelDetourExperiment:true},
            configure:w=>setup(w,{mirror,centreOwned:true})});
        w.localRecruitment=false;w.policyCalls=0;
        w.searchPath=(origin,goal,{costMatrix})=>{
            if(origin.id==='scout2')return {path:[],incomplete,ops:0};
            // Declared safe diagonal report. No native pathfinder is simulated.
            const path=[],dx=Math.sign(goal.pos.x-origin.x),dy=Math.sign(goal.pos.y-origin.y);let p=origin;
            while(range(p,goal.pos)>goal.range){
                p={x:p.x+dx,y:p.y+dy};assert.notEqual(costMatrix.get(p.x,p.y),255);
                path.push(p);assert(path.length<=8);
            }
            return {path,incomplete:false,ops:8};
        };
        for(let tick=1;tick<=2;tick++){
            w.step(tick);const moves=check(w),d=w.game.flagRaid;
            const productive=w.raidPlan.state.assignments.find(a=>a.actorId==='scout1');assert(productive?.next);
            const flagIndex=w.flags.findIndex(f=>f.id===productive.targetId);
            assert(d.armyTargets.every(([,flag])=>flag!==flagIndex));
            const unavailable=d.targets.find(([actor])=>w.spacing.creeps[actor].id==='scout2')[1];
            assert(d.armyTargets.some(([,flag])=>flag===unavailable));
            assert.equal(new Set(d.targets.map(([,flag])=>flag)).size,2);
            if(tick===2)assert(d.routes.some(([actor,status])=>w.spacing.creeps[actor].id==='scout1'&&status===2));
            w.observe(moves);
        }
    });
