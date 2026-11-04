// Actual loop/configuration transport; no substitution of raid, contest or detour.
// Invented observations and supplied arrivals, not an Arena outcome engine.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as config from '../../src/config.js';
import {buildId} from '../../src/debug/build-id.js';
import {planFlagRaid, flagRaidLimits} from '../../src/strategy/flag-raid.js';
import {planFlagContest, flagContestLimits} from '../../src/strategy/flag-raid-contest.js';
import {groupDetourLimits} from '../../src/strategy/group-travel-detour.js';
import {adoptionFlow} from '../fixtures/opening-adoption-flow-world.js';
import {validActionDecision, summarizeDiagnosticCoverage} from '../../tools/replay-logs.js';
const ids = ['medic', 'bow1', 'bow2', 'guardR2'];
const cell = p => `${p.x},${p.y}`, range = (a,b) => Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y));
const parts = (c,k) => c.body.filter(p => p.type === k && p.hits > 0).length;
function arrange(w, kind, mirror) {
    w.myCreeps.forEach((c,i) => Object.assign(c,{x:10+i%4,y:80+Math.floor(i/4)}));
    const positions = kind === 'pressure' ? [[41,40],[41,39],[41,41],[41,42]] : [[40,40],[41,39],[41,40],[41,41]];
    ids.forEach((id,i) => Object.assign(w.actor(id),{x:positions[i][0],y:positions[i][1]}));
    w.enemies.forEach((c,i) => Object.assign(c,{x:90+i%4,y:90+Math.floor(i/4)}));
    w.flags.forEach(f => {f.my=true;}); w.goal=w.flags.find(f => f.id==='centre'); Object.assign(w.goal,{x:70,y:40,my:undefined});
    if(kind==='pressure')Object.assign(w.enemies.find(c=>parts(c,'ranged_attack')),{x:53,y:40});
    if(kind==='occupancy')['blade','guardM0','guardM1','guardM2','scout1'].forEach((id,i)=>Object.assign(w.actor(id),{x:42,y:38+i}));
    if(kind==='maximum'){
        Object.assign(w.goal,{x:71,y:70});
        w.enemies.forEach((c,i)=>Object.assign(c,{x:i,y:0,body:[{type:'move',hits:100},{type:'ranged_attack',hits:100}]}));
    }
    // A feasible diagonal approach can still exceed the 1,600-cell window.
    if(kind==='oversize'){Object.assign(w.goal,{x:80,y:80});w.enemies.forEach((c,i)=>Object.assign(c,{x:i,y:0}));}
    const groupCells=new Set(ids.map(id=>cell(w.actor(id))));
    w.transform=p=>mirror?{x:99-p.x,y:99-p.y}:{...p};
    if(mirror)for(const p of [...w.spacing.creeps,...w.flags])Object.assign(p,w.transform(p));
    w.spacing.terrainAt=p=>{const q=w.transform(p);return kind==='boxed'?groupCells.has(cell(q))?0:1:
        kind==='wall'&&q.x===42&&q.y>=38&&q.y<=42?1:0;};w.distinct();
}
async function flow(t,{kind='wall',mirror=false,enabled=true,overrides={},configure}={}){
    const w=await adoptionFlow(t,{opening:false,probe:false,adoption:false,
        configurationOverrides:{flagRaidExperiment:true,raidGroupTravelDetourExperiment:enabled,...overrides},
        configure:w=>{arrange(w,kind,mirror);configure?.(w);}});
    w.queries=[];w.searchPath=()=>{w.queries.push(w.tick);return{path:[],incomplete:true,ops:0};};
    const step=w.step;w.step=tick=>{w.queryStart=w.queries.length;return step(tick);};return w;
}
const steps=w=>w.calls.filter(c=>c.method==='move'),groupSteps=w=>steps(w).filter(c=>ids.includes(c.id));
function check(w){
    const d=w.game.flagRaid;assert.equal(d.phase,'active');assert.equal(d.ownedMask,16383);assert.equal(w.game.buildId,buildId);
    for(const[k,n]of Object.entries(d.work))if(k in flagRaidLimits)assert(n<=flagRaidLimits[k],k);
    for(const[k,n]of Object.entries(d.contest?.work??{}))assert(n<=flagContestLimits[k],k);
    const detour=d.contest?.detour;
    if(detour)for(const[k,n]of Object.entries(detour.work))assert(n<=groupDetourLimits[k],k);
    assert(d.work.fieldCells+(detour?.work.nodes??0)<=13200);
    assert(d.work.fieldEdges+(detour?.work.edges??0)<=105600);
    assert.equal(d.work.queries,w.queries.length-w.queryStart);assert(!w.calls.some(c=>c.method==='moveTo'));
    assert.equal(new Set(steps(w).map(c=>c.id)).size,steps(w).length);assert.equal(new Set(steps(w).map(cell)).size,steps(w).length);
    for(const p of steps(w)){assert.equal(range(p,w.actor(p.id)),1);assert(!w.spacing.creeps.some(c=>c.hits>0&&cell(c)===cell(p)));}
    if(d.contest?.members){
        assert.deepEqual(new Set(d.contest.members.map(i=>w.spacing.creeps[i].id)),new Set(ids));
        const moves=new Map(groupSteps(w).map(c=>[c.id,c])),group=ids.map(id=>w.actor(id));
        for(let mask=0;mask<16;mask++){
            const p=group.map((c,i)=>mask&(1<<i)?moves.get(c.id)??c:c);assert(p.slice(1).every(c=>range(c,p[0])<=3));
        }
        if(detour?.status==='planned')for(const p of groupSteps(w))for(const e of w.enemies.filter(c=>parts(c,'attack')||parts(c,'ranged_attack')))
            assert(range(p,e)-(parts(e,'ranged_attack')?3:1)-(parts(e,'move')?1:0)>=8);
    }
    const decisions=w.logs.filter(r=>r.type==='action-decision');assert.equal(decisions.length,42);assert(decisions.every(validActionDecision));
    const coverage=summarizeDiagnosticCoverage(w.logs.filter(r=>r.type==='game-state').map(JSON.stringify),
        w.logs.filter(r=>r.recordId).map(entry=>({entry,key:entry.recordId})));
    assert.deepEqual(coverage.completeTicks,[w.tick]);assert.deepEqual(coverage.gaps,[]);assert.deepEqual(coverage.correlationIssues,[]);
}
for(const mirror of [false,true])test(`enabled configuration detours through actual runtime mirror=${mirror}`,async t=>{
    const baseline=await flow(t,{mirror,enabled:false});baseline.step(1);check(baseline);
    assert.equal(groupSteps(baseline).length,0);assert.equal(baseline.game.flagRaid.contest.work.supportPairs,0);
    assert.equal(baseline.game.flagRaid.contest.detour,undefined);
    const w=await flow(t,{mirror});w.step(1);check(w);assert.equal(w.game.flagRaid.contest.detour.status,'planned');assert(groupSteps(w).length);
    assert.equal(w.queries.length,baseline.queries.length);
});
for(const mirror of [false,true])for(const kind of ['plain','wall','occupancy'])test(`runtime supplied arrivals reach flag and retain defense/release ${kind} mirror=${mirror}`,async t=>{
    const w=await flow(t,{kind,mirror});let arrival;
    for(let tick=1;tick<49;tick++){
        w.step(tick);check(w);assert.equal(w.game.flagRaid.contest.deadline,49);
        if(ids.every(id=>range(w.actor(id),w.goal)<=3)&&ids.slice(1).some(id=>range(w.actor(id),w.goal)===0)){arrival=tick;break;}
        assert(groupSteps(w).length);w.observe(groupSteps(w));
    }
    assert.equal(arrival,kind==='plain'?30:35);w.goal.my=true;
    const defense=arrival+1;w.step(defense);check(w);assert.equal(w.game.flagRaid.contest.budget,'defense');
    assert.equal(w.game.flagRaid.contest.detour.status,'unchanged');
    for(let tick=defense+1;tick<=defense+48;tick++){w.observe(groupSteps(w));w.step(tick);check(w);}
    assert.equal(w.game.flagRaid.contest.reason,'defense-deadline');assert.equal(w.game.flagRaid.contest.detour,undefined);
});
for(const mirror of [false,true])test(`non-arrival releases at original stall limit then cooldown mirror=${mirror}`,async t=>{
    const w=await flow(t,{mirror});
    for(let tick=1;tick<=3;tick++){w.step(tick);check(w);assert(groupSteps(w).length);assert.equal(w.game.flagRaid.contest.deadline,49);}
    w.step(4);check(w);assert.equal(w.game.flagRaid.contest.reason,'stalled');assert.equal(w.game.flagRaid.contest.detour,undefined);
    for(let tick=5;tick<=8;tick++){w.step(tick);check(w);assert.equal(w.game.flagRaid.contest.phase,'cooldown');}
    w.step(9);check(w);assert.equal(w.game.flagRaid.contest.deadline,57);assert.equal(w.game.flagRaid.contest.detour.status,'planned');
});
for(const mask of Array.from({length:16},(_,i)=>i))test(`actual loop accepts independent detour arrival subset ${mask}`,async t=>{
    const w=await flow(t);w.step(1);check(w);w.observe(groupSteps(w).filter(c=>mask&(1<<ids.indexOf(c.id))));
    w.step(2);check(w);assert.equal(w.game.flagRaid.contest.phase,'travel');assert.equal(w.game.flagRaid.contest.deadline,49);
});
for(const kind of ['pressure','boxed','oversize'])test(`unavailable ${kind} retains original safe map`,async t=>{
    const off=await flow(t,{kind,enabled:false});off.step(1);check(off);
    const w=await flow(t,{kind});w.step(1);check(w);assert.equal(w.game.flagRaid.contest.detour.status,'unchanged');
    assert.deepEqual(steps(w),steps(off));assert.deepEqual(w.game.flagRaid.contest.work,off.game.flagRaid.contest.work);
});
test('real-loop maximum fields retain shared unique terrain/query and selector ceilings',async t=>{
    const w=await flow(t,{kind:'maximum'});w.step(1);check(w);const d=w.game.flagRaid.contest;
    for(const k of ['cells','terrainReads','threatChecks','nodes','edges','routeNeighbours'])assert.equal(d.detour.work[k],groupDetourLimits[k],k);
    assert.equal(d.work.neighbours,32);assert.equal(d.work.supportPairs,d.detour.work.supportPairs);
});
test('duplicate observation does no detour/query work; fresh tick revalidates changed terrain',async t=>{
    const w=await flow(t);w.step(1);check(w);const next=groupSteps(w)[0];assert(next);
    w.step(1);check(w);assert.equal(w.game.flagRaid.contest,undefined);assert.equal(steps(w).length,0);
    const old=w.spacing.terrainAt;w.spacing.terrainAt=p=>cell(p)===cell(next)?1:old(p);
    w.step(2);check(w);assert(!steps(w).some(p=>cell(p)===cell(next)));
});
test('loss of health releases group before any field or pair work',async t=>{
    const w=await flow(t);w.step(1);w.observe(groupSteps(w));w.actor('medic').hits=1;
    w.step(2);check(w);assert.equal(w.game.flagRaid.contest.reason,'capability-or-health');assert.equal(w.game.flagRaid.contest.detour,undefined);
});
test('all switches remain off except existing escort; raid-off behavior stays ordinary',async t=>{
    for(const[k,v]of Object.entries(config).filter(([k])=>k.endsWith('Experiment')))assert.equal(v,k==='oneHealerEscortExperiment');
    const w=await flow(t,{enabled:false,overrides:{flagRaidExperiment:false}});w.step(1);assert(!w.game.flagRaid);assert.equal(w.queries.length,0);
});
const permitted=['flagRaidExperiment','raidGroupTravelDetourExperiment','raidRangedFocusExperiment','raidHealingRedistributionExperiment','raidEarlyFlagPriorityExperiment','raidLocalGroupExperiment','oneHealerEscortExperiment'];
const invalid=[...[undefined,null,1,'true'].map(v=>({raidGroupTravelDetourExperiment:v})),
    {flagRaidExperiment:false},{flagRaidExperiment:undefined},{raidRangedFocusExperiment:null},{raidHealingRedistributionExperiment:undefined},{raidEarlyFlagPriorityExperiment:null},
    ...Object.keys(config).filter(k=>k.endsWith('Experiment')&&!permitted.includes(k)).map(k=>({[k]:true}))];
for(const overrides of invalid)test(`configuration rejects before route work ${JSON.stringify(overrides)}`,async t=>{
    const w=await flow(t,{overrides});w.step(1);assert.equal(w.game.flagRaid.reason,'incompatible-configuration');assert.equal(w.queries.length,0);
    assert.equal(w.game.flagRaid.contest,undefined);assert.equal(steps(w).length,0);
});
for(const groupTravelDetour of [null,1,'true'])test(`planner rejects unknown detour context ${groupTravelDetour}`,()=>{
    assert.equal(planFlagRaid(null,null,{compatible:true,groupTravelDetour}).state.reason,'incompatible-configuration');
});
test('detour coexists with all compatible raid options',async t=>{
    const w=await flow(t,{overrides:{raidEarlyFlagPriorityExperiment:true,raidRangedFocusExperiment:true,raidHealingRedistributionExperiment:true,raidLocalGroupExperiment:true}});
    w.step(1);check(w);assert.equal(w.game.flagRaid.contest.detour.status,'planned');assert(groupSteps(w).length);
    assert.equal(w.game.flagRaid.contest.localMixed,undefined);
});
test('priority escape cancels a conflicting certified detour into an owned hold',async t=>{
    const exit={x:42,y:37};
    const w=await flow(t,{kind:'plain',configure:w=>{
        Object.assign(w.goal,{x:70,y:20});Object.assign(w.actor('bow1'),{x:41,y:38});
        Object.assign(w.actor('guardR2'),{x:41,y:39});
        Object.assign(w.actor('blade'),{x:43,y:38});
        Object.assign(w.enemies.find(c=>parts(c,'ranged_attack')),{x:54,y:38});
        w.spacing.terrainAt=p=>p.x===42&&(p.y===38||p.y===39)?1:0;w.distinct();
    }});
    // Inspect the uncancelled production proposal; do not install it in the loop.
    const observation={tick:1,myCreeps:w.myCreeps,enemies:w.enemies,creeps:w.spacing.creeps,flags:w.flags};
    const unmerged=planFlagContest(observation,null,null,{read:w.spacing.terrainAt,
        occupied:new Set(w.spacing.creeps.map(cell)),groupTravelDetour:true});
    assert.equal(unmerged.diagnostic.detour.status,'planned');
    const contender=[...unmerged.moves].find(([,p])=>p&&cell(p)===cell(exit))?.[0];assert(contender);
    w.step(1);check(w);assert(steps(w).some(p=>p.id==='blade'&&cell(p)===cell(exit)));
    assert(!groupSteps(w).some(p=>cell(p)===cell(exit)));
    const hold=w.logs.find(d=>d.type==='action-decision'&&d.channel==='movement'&&d.actorId===contender);
    assert.equal(hold.reason,'flag-raid-route-hold');assert.deepEqual(hold.actions,[]);
});
