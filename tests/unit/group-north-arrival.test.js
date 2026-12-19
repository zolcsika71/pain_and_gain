// Generated root-cause/counterfactual checks, not replay or engine simulation.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {registerHooks} from 'node:module';
import {adoptionFlow} from '../fixtures/opening-adoption-flow-world.js';
import {setupObjectiveWorld,checkRaidMovement} from '../fixtures/group-objective-generated-world.js';

const raidURL=new URL('../../src/strategy/flag-raid.js',import.meta.url).href;
const contestURL=new URL('../../src/strategy/flag-raid-contest.js',import.meta.url).href;
const detourURL=new URL('../../src/strategy/group-travel-detour.js',import.meta.url).href;
const candidateURL=new URL('../fixtures/group-goal-progress-candidate.js',import.meta.url).href;
const source=fs.readFileSync(new URL(contestURL),'utf8')
    .replace("from './supported-contest.js'", `from ${JSON.stringify(new URL('../../src/strategy/supported-contest.js', import.meta.url).href)}`);
const moduleURL=code=>'data:text/javascript;base64,'+Buffer.from(code).toString('base64');
function contestWith(exportName){
    const wrapper=moduleURL(`export {groupDetourLimits,supportedGroupStep} from ${JSON.stringify(detourURL)};
import {${exportName} as plan} from ${JSON.stringify(candidateURL)};
export function planGroupTravelDetour(...a){globalThis.__adoption.detourCalls++;return plan(...a);}`);
    const seam="from './group-travel-detour.js'";assert.equal(source.split(seam).length,2);
    return moduleURL(source.replace(seam,`from ${JSON.stringify(wrapper)}`));
}
const plateauURL=contestWith('planPlateauProgressDetour'),fallbackURL=contestWith('planGroupTravelDetour');
const beforeURL=contestWith('planBeforeGoalProgressDetour');
registerHooks({resolve(s,c,next){
    if(s==='./flag-raid-contest.js'&&c.parentURL===raidURL){
        return {url:moduleURL(`export {validFlagContestState,supportFlagWithdrawal} from ${JSON.stringify(contestURL)};
import {planFlagContest as baseline} from ${JSON.stringify(beforeURL)};
import {planFlagContest as plateau} from ${JSON.stringify(plateauURL)};
import {planFlagContest as fallback} from ${JSON.stringify(fallbackURL)};
import {planFlagContest as strict} from ${JSON.stringify(contestURL)};
export function planFlagContest(...a){return ({baseline,plateau,fallback,strict}[globalThis.__adoption.variant])(...a);}`),shortCircuit:true};
    }
    if(s==='./strategy/flag-raid.js'&&c.parentURL?.includes('/src/loop.js')){
        return {url:moduleURL(`import {planFlagRaid as plan} from ${JSON.stringify(raidURL)};
export function planFlagRaid(...a){globalThis.__adoption.raidCalls++;return globalThis.__adoption.raidPlan=plan(...a);}`),shortCircuit:true};
    }
    return next(s,c);
}});
const cell=p=>`${p.x},${p.y}`,range=(a,b)=>Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y));
const count=(c,k)=>c.body.filter(p=>p.type===k&&p.hits>0).length;
async function run(t,variant,{near=false,mirror=false,partialMask=null,blocked=false}={}){
    const w=await adoptionFlow(t,{opening:false,probe:false,adoption:false,
        configurationOverrides:{flagRaidExperiment:true,raidGroupTravelDetourExperiment:true},
        configure:w=>setupObjectiveWorld(w,{near,mirror})});
    w.variant=variant;w.detourCalls=0;w.raidCalls=0;
    w.searchPath=()=>({path:[],incomplete:true,ops:0});
    const rows=[];let ids=null;
    for(let tick=1;tick<=135;tick++){
        if(tick>1&&tick<=30){
            const delta=mirror?-1:1;
            for(const e of w.enemies)if(count(e,'attack')||count(e,'ranged_attack')||count(e,'heal')){
                const p={x:e.x+delta,y:e.y+delta};
                if(!w.spacing.creeps.some(c=>c!==e&&cell(c)===cell(p)))Object.assign(e,p);
            }
        }
        if(blocked&&tick===52){const occupied=new Set(w.spacing.creeps.map(cell));w.spacing.terrainAt=p=>occupied.has(cell(p))?0:1;}
        w.step(tick);const moves=checkRaidMovement(w),s=w.raidPlan.state.contest,d=w.game.flagRaid.contest;
        if(s?.phase==='active')ids=s.ids;
        const flag=w.flags.find(f=>f.id===(near?'south':'north'));
        rows.push({tick,phase:d?.phase,reason:d?.reason,flag:s?.flagId,started:s?.started,
            defense:s?.defenseStarted,deadline:d?.deadline,
            maximumDistance:ids?Math.max(...ids.map(id=>range(w.actor(id),flag))):null,
            rear:{x:w.actor('guardR0').x,y:w.actor('guardR0').y},
            rearStep:moves.find(p=>p.id==='guardR0')?{x:moves.find(p=>p.id==='guardR0').x,y:moves.find(p=>p.id==='guardR0').y}:null,
            flagOwned:flag.my===true});
        w.observe(partialMask!==null&&tick===52?moves.filter(m=>!ids.includes(m.id)||partialMask&(1<<ids.indexOf(m.id))):moves);
        for(const f of w.flags)if(w.myCreeps.some(c=>cell(c)===cell(f)))f.my=true;
    }
    assert.equal(w.raidCalls,135);
    if(variant==='strict')assert.equal(w.detourCalls,0,'production arm uses the actual runtime policy');
    else assert(w.detourCalls>0,'candidate must actually run despite earlier module caching');
    return {rows,detourCalls:w.detourCalls};
}
// Upstream movement changes now admit north at34 and avoid the former rear
// queue in every arm. Keep this current full-journey contract separate from the
// differential step witnesses in group-goal-fallback.test.js. The dated35/83/131
// diagnosis remains historical evidence, not this source tree's expected trace.
for(const variant of ['baseline','plateau','fallback','strict'])test(`current north arrival: ${variant}`,async t=>{
    const result=await run(t,variant),at=tick=>result.rows[tick-1];
    assert.equal(at(33).flag,undefined);
    assert.equal(at(34).flag,'north');assert.equal(at(34).started,34);
    assert.equal(at(34).maximumDistance,51);assert.equal(at(34).deadline,82);
    assert.deepEqual(at(52).rear,{x:81,y:41});
    assert.deepEqual(at(52).rearStep,{x:82,y:40});
    assert.deepEqual(at(53).rearStep,{x:83,y:39});
    assert.equal(at(80).flagOwned,false);assert.equal(at(81).flagOwned,true);
    assert.equal(at(81).defense,null);assert.equal(at(81).deadline,82);
    assert.equal(at(82).maximumDistance,3);assert.equal(at(82).defense,82);
    assert.equal(at(82).deadline,130);assert.equal(at(130).reason,'defense-deadline');
    t.diagnostic(JSON.stringify({variant,detourCalls:result.detourCalls,rows:[34,52,53,80,81,82].map(at)}));
});
for(const mirror of [false,true])test(`preserve useful south arrival mirror=${mirror}`,async t=>{
    for(const variant of ['baseline','plateau','fallback','strict']){
        const result=await run(t,variant,{near:true,mirror});
        const defense=result.rows.find(r=>r.flag==='south'&&r.defense!=null);
        assert(defense);assert.equal(defense.defense,31);assert.equal(defense.deadline,79);
        assert.equal(result.rows[78].reason,'defense-deadline');
        t.diagnostic(JSON.stringify({variant,mirror,defense:31,release:79,detourCalls:result.detourCalls}));
    }
});
for(let mask=0;mask<16;mask++)test(`current north partial arrivals preserve fixed clocks mask=${mask}`,async t=>{
    const result=await run(t,'strict',{partialMask:mask});
    const rows=result.rows.filter(r=>r.flag==='north'&&r.started===34);
    assert(rows.length>0);
    assert.equal(rows[0].tick,34);
    assert(rows.every(r=>r.deadline===(r.defense??34)+48));
    assert(result.rows.slice(52).some(r=>r.phase==='withdraw'),'episode must release under its original clocks');
});
test('current north journey respects newly blocked terrain and stalls',async t=>{
    const result=await run(t,'strict',{blocked:true});
    assert.equal(result.rows[51].rearStep,null);
    assert.equal(result.rows[54].reason,'stalled');
});
