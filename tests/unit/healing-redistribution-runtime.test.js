// Generated observations only; the production policy is never substituted.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createHealingCoordination,healingCoordinationLimits} from '../../src/tactics/healing-coordination.js';
import {executeTactics} from '../../src/arena/execute.js';
import * as config from '../../src/config.js';
import {buildId} from '../../src/debug/build-id.js';
import {world,healer,target,duplicateWorld,heals} from '../fixtures/healing-generated-world.js';
import {front} from '../fixtures/healing-front-world.js';
import {healingOracleCases} from '../fixtures/healing-joint-cases.js';
import {runSingleHealingTick} from '../fixtures/healing-redistribution-executable.js';
import {createHealingLedger} from '../fixtures/healing-intent-ledger-candidate.js';
import {adoptionFlow} from '../fixtures/opening-adoption-flow-world.js';
import {validActionDecision,summarizeDiagnosticCoverage} from '../../tools/replay-logs.js';

const injured=w=>w.friends.filter(c=>c.hits>0&&c.hits<c.hitsMax);
const prepare=(w,order=w.friends)=>createHealingCoordination(w,order,w.enemies,injured(w));
function run(w,{order=w.friends,enabled=true,focus=false,logging=true}={}){
    const start=w.calls.length,ledger=createHealingLedger(w.friends,order,w.flags),records=[];
    const reporter={decision(d){records.push(d);return d;},attempt(d,i,a,rc){ledger.record(d.actorId,a.method,a.target.id,rc);}};
    executeTactics(order,w.enemies,injured(w),logging?reporter:null,w,focus,enabled);
    return {calls:w.calls.slice(start),records,...ledger.result()};
}
async function compare(w,options={}){
    const before=JSON.stringify(w.friends),reference=await runSingleHealingTick(w,options),actual=run(w,options);
    assert.deepEqual(actual.calls,reference.calls);assert.equal(actual.total,reference.total);
    assert.equal(JSON.stringify(w.friends),before);return actual;
}
function coordinatedCalls(w,order=w.friends){
    const p=prepare(w,order);assert(p);const start=w.calls.length,steps=[];
    for(const c of order){const d=p.select(c);if(d.action){const a=d.action;
        p.record(c.id,a.method,a.target.id,c[a.method](a.target));}steps.push(p.work);}
    return {calls:w.calls.slice(start),work:p.work,steps};
}
for(const mirror of [false,true])for(const modifiers of [0,1,2])test(`runtime healing matches all25 guarded fronts mirror=${mirror} flags=${modifiers}`,async()=>{
    for(let a=0;a<5;a++)for(let b=0;b<5;b++)await compare(front(a,b,{mirror,modifiers}));
});
test('runtime healing preserves every adversarial policy fixture and healer-target baseline',async()=>{
    for(const [,make]of healingOracleCases)await compare(make());
});
test('runtime healing disabled retains exact independent commands and all experimental defaults',()=>{
    for(const [key,value]of Object.entries(config).filter(([k])=>k.endsWith('Experiment')))assert.equal(value,key==='oneHealerEscortExperiment');
    const w=duplicateWorld(),baseline=run(w,{enabled:false}),active=run(w);
    assert.deepEqual(heals(baseline),[['h1','heal','a'],['h2','heal','a']]);assert.equal(baseline.total,4);assert.equal(active.total,8);
    const start=w.calls.length;executeTactics(w.friends,w.enemies,injured(w),null,w);
    assert.deepEqual(w.calls.slice(start),baseline.calls);
});
test('runtime healing works without a diagnostic reporter and preserves the late-failure limitation',async()=>{
    const w=world([healer('flexible',10,10),healer('constrained',11,10),target('a',10,11,10),target('b',7,10,9)],{returns:{constrained:-9}});
    const late=await compare(w);assert.equal(late.total,4);
    assert.deepEqual(run(w,{logging:false}).calls,late.calls);
    const order=[w.friends[1],w.friends[0],...w.friends.slice(2)],early=await compare(w,{order});assert.equal(early.total,10);
    assert.deepEqual(run(w,{logging:false,order}).calls,early.calls);
});
for(const rc of [undefined,null,false,'0',NaN,{},new Number(0),-9])test(`runtime healing credits only primitive numeric0: ${String(rc)}`,async()=>{
    const w=duplicateWorld({returns:{h1:rc,h2:rc}}),r=await compare(w);assert.equal(r.total,0);
    assert.equal(coordinatedCalls(w).work.solves,2);
});
test('runtime healing exact maximum is43+29+15 with one42-probe196-exposure preparation',async()=>{
    const cells=[];for(let y=9;y<=12;y++)for(let x=9;x<=12;x++)cells.push([x,y]);
    const w=world(cells.slice(0,14).map(([x,y],i)=>i<3?healer('h'+i,x,y,1,{deficit:1}):target('t'+i,x,y,1)),
        {returns:{h0:-9,h1:undefined,h2:-9},enemies:Array.from({length:14},(_,i)=>({id:'e'+i,x:70+i%7,y:70+Math.floor(i/7),parts:{move:1,ranged_attack:1}}))});
    const r=coordinatedCalls(w);assert.deepEqual(r.steps.slice(0,3).map(s=>s.assignments),[43,72,87]);
    assert.deepEqual(r.work,{baselineSelections:14,eligibilityProbes:42,exposureChecks:196,solves:3,assignments:87,searches:0,fallbacks:2});
    assert.equal(new Set(heals(r).map(a=>a[0])).size,3);assert.equal((await compare(w)).total,0);
    assert.deepEqual(healingCoordinationLimits,{healers:3,targets:14,eligibilityProbes:42,exposureChecks:196,solves:3,assignments:87,searches:0});
});
test('runtime healing retains original infeasible floors and does not retry completed actors',async()=>{
    const w=duplicateWorld({returns:{h1:-9},enemies:[{id:'e',x:9,y:11,parts:{move:1,attack:1}}]});
    const r=await compare(w);assert.deepEqual(heals(r),[['h1','heal','a'],['h2','heal','a']]);
    assert.equal(coordinatedCalls(w).work.fallbacks,1);
    const p=prepare(w),h=w.friends[0],a=p.select(h).action;
    assert.throws(()=>p.select(h),/order/);assert.throws(()=>p.record(h.id,a.method,'unobserved',0),/result/);
    p.record(h.id,a.method,a.target.id,0);assert.throws(()=>p.record(h.id,a.method,a.target.id,0),/result/);
});
test('runtime healing keeps earlier success fixed, preserves hybrids and compatible combat with ranged focus',async()=>{
    const w=world([healer('h1',10,10),{id:'mixed',x:11,y:10,parts:{move:1,ranged_attack:1,heal:1}},healer('h2',9,10),target('a',10,11,4),target('b',12,11,4)],
        {returns:{mixed:({method})=>method==='heal'?undefined:0},enemies:[{id:'e',x:11,y:12,parts:{move:1,attack:1}}]});
    const baseline=run(w,{enabled:false}),r=await compare(w),focused=run(w,{focus:true});
    const other=c=>!['heal','rangedHeal'].includes(c.method)||c.actor==='mixed';
    assert.deepEqual(r.calls.filter(other),baseline.calls.filter(other));assert.deepEqual(focused.calls,r.calls);
    assert.equal(coordinatedCalls(w).work.solves,2);
});
test('runtime healing has no zero-healer solve, success-only replan or cross-tick credit',()=>{
    assert.equal(prepare(world([target('healthy',10,10,0)])),null);
    const w=duplicateWorld(),first=coordinatedCalls(w);assert.equal(first.work.solves,1);
    w.tick++;assert.deepEqual(coordinatedCalls(w).calls,first.calls);
    const healthy=world([healer('h1',10,10)]);assert.equal(coordinatedCalls(healthy).calls.length,0);
});
test('runtime healing supports prototype-backed Arena properties without mutating or spreading observations',async()=>{
    const w=duplicateWorld(),wrap=c=>{
        const proto={};for(const k of Object.keys(c))Object.defineProperty(proto,k,{get:()=>c[k]});return Object.create(proto);
    };
    const friends=w.friends.map(wrap),enemies=w.enemies.map(wrap),observed={...w,friends,myCreeps:friends,enemies,creeps:[...friends,...enemies]};
    assert.deepEqual(Object.keys(friends[0]),[]);assert(prepare(observed));
    assert.equal(run(observed).total,8);assert.deepEqual(heals(run(observed)),heals(await runSingleHealingTick(w)));
});
test('runtime healing rejects invalid domains and falls back to ordinary execution',()=>{
    const w=duplicateWorld(),badFriend={...w.friends[0],body:[{type:'mystery',hits:100}]};
    for(const bad of [null,{}, {...w,tick:0},{...w,tick:2001},{...w,flags:[]},{...w,flags:Array(7)},
        {...w,creeps:[...w.creeps,w.creeps[0]]},{...w,myCreeps:w.friends.map(c=>({...c}))},
        {...w,enemies:Array(15)},{...w,myCreeps:[badFriend,...w.friends.slice(1)]}])
        assert.equal(createHealingCoordination(bad,w.friends,w.enemies,injured(w)),null);
    assert.equal(createHealingCoordination(w,w.friends,w.enemies,[]),null);
    assert.equal(createHealingCoordination(w,[w.friends[0],w.friends[0]],w.enemies,injured(w)),null);
    const four=world([0,1,2,3].map(i=>healer('h'+i,10+i,10)));assert.equal(prepare(four),null);
    const baseline=run(w,{enabled:false});assert.deepEqual(run({...w,flags:[]}).calls,baseline.calls);
});
test('runtime healing validates bodies, identities, ranges, modifiers and the complete observed roster',()=>{
    const w=duplicateWorld();
    for(const edit of [{id:''},{my:false},{exists:false},{x:100},{fatigue:NaN},{hits:Infinity},{hitsMax:0},
        {body:Array(51)},{body:Array(2)},{body:[{type:'unknown',hits:100}]},{body:[{type:'heal',hits:101}]},
        {effects:[{}]},{getRangeTo:undefined},{getRangeTo:()=>0},{heal:undefined},{rangedHeal:undefined}]){
        const friends=[{...w.friends[0],...edit},...w.friends.slice(1)];
        assert.equal(prepare({...w,friends,myCreeps:friends,creeps:[...friends,...w.enemies]}),null,JSON.stringify(edit));
    }
    for(const edit of [{my:null},{exists:false},{scorePerTick:999},{effectType:'unknown'},{x:100},{id:w.flags[1].id}])
        assert.equal(prepare({...w,flags:[{...w.flags[0],...edit},...w.flags.slice(1)]}),null);
    const twins=[w.friends[0],{...w.friends[1],id:w.friends[0].id},...w.friends.slice(2)];
    assert.equal(prepare({...w,friends:twins,myCreeps:twins,creeps:twins}),null);
    const overlap=[w.friends[0],{...w.friends[1],x:w.friends[0].x,y:w.friends[0].y},...w.friends.slice(2)];
    assert.equal(prepare({...w,friends:overlap,myCreeps:overlap,creeps:overlap}),null);
});

function arrange(w){
    const f=front(2,3);
    for(const c of w.myCreeps){const d=f.friends.find(a=>a.id===c.id);Object.assign(c,{x:d.x,y:d.y,hits:d.hits,hitsMax:d.hitsMax,body:d.body,exists:true,fatigue:0});}
    w.flags.forEach((flag,i)=>Object.assign(flag,{exists:true,my:f.flags[i].my}));
    w.enemies.forEach((c,i)=>Object.assign(c,{x:80+i%4,y:80+Math.floor(i/4),exists:true}));
    for(const c of [...w.myCreeps,...w.enemies])for(const method of ['heal','rangedHeal','attack','rangedAttack'])c[method]=target=>{
        w.calls.push({id:c.id,method,target:target.id});return w.returns.has(c.id)?w.returns.get(c.id):0;
    };
}
async function flow(t,options={}){
    const w=await adoptionFlow(t,{opening:false,probe:false,adoption:false,
        configurationOverrides:{flagRaidExperiment:true,raidHealingRedistributionExperiment:true,...options},configure:arrange});
    w.searchPath=()=>({path:[],ops:0,incomplete:true});return w;
}
const healingCalls=w=>w.calls.filter(c=>['heal','rangedHeal'].includes(c.method));
test('runtime healing real-loop configuration changes production healing, preserves movement and closes diagnostics',async t=>{
    const baseline=await flow(t,{raidHealingRedistributionExperiment:false});baseline.step(1);
    const candidate=await flow(t);candidate.step(1);assert.equal(candidate.game.flagRaid.phase,'active');
    assert.notDeepEqual(healingCalls(candidate),healingCalls(baseline));
    assert.deepEqual(candidate.calls.filter(c=>!['heal','rangedHeal'].includes(c.method)),baseline.calls.filter(c=>!['heal','rangedHeal'].includes(c.method)));
    const decisions=candidate.logs.filter(r=>r.type==='action-decision'&&r.reason==='healing-redistribution');assert.equal(decisions.length,1);
    assert(decisions.every(validActionDecision));assert.equal(candidate.game.buildId,buildId);
    const coverage=summarizeDiagnosticCoverage(candidate.logs.filter(r=>r.type==='game-state').map(JSON.stringify),candidate.logs.filter(r=>r.recordId).map(entry=>({entry,key:entry.recordId})));
    assert.deepEqual(coverage.completeTicks,[1]);assert.deepEqual(coverage.gaps,[]);assert.deepEqual(coverage.correlationIssues,[]);
    const calls=healingCalls(candidate);candidate.step(2);assert.deepEqual(healingCalls(candidate),calls);
});
test('runtime healing real-loop direct failed returns drive residual choices and coexist with focus',async t=>{
    const w=await flow(t,{raidRangedFocusExperiment:true});w.returns.set('medic',-9);w.step(1);
    const friends=w.myCreeps,observation={tick:1,friends,myCreeps:friends,enemies:w.enemies,creeps:[...friends,...w.enemies],flags:w.flags};
    const p=prepare(observation),expected=[];
    for(const c of friends){const d=p.select(c);if(d.action){const a=d.action;expected.push({id:c.id,method:a.method,target:a.target.id});p.record(c.id,a.method,a.target.id,w.returns.has(c.id)?w.returns.get(c.id):0);}}
    assert.deepEqual(healingCalls(w),expected);assert(p.work.solves>=2);
});
test('runtime healing releases to ordinary healing when the raid observation becomes unsupported',async t=>{
    const w=await flow(t);w.step(1);assert(w.logs.some(r=>r.reason==='healing-redistribution'));
    w.flags[0].scorePerTick=999;w.step(2);
    assert.notEqual(w.game.flagRaid.phase,'active');assert(!w.logs.some(r=>r.reason==='healing-redistribution'));
    const previous=healingCalls(w);w.calls=[];
    executeTactics(w.myCreeps,w.enemies,w.myCreeps.filter(c=>c.hits<c.hitsMax));
    assert.deepEqual(healingCalls(w),previous);
});
for(const options of [{flagRaidExperiment:false},{raidHealingRedistributionExperiment:null},{raidHealingRedistributionExperiment:'yes'},
    {raidHealingRedistributionExperiment:undefined},{openingDeploymentExperiment:true},{twoWingExperiment:true},{outerRallyExperiment:true},
    {firstContactApproachExperiment:true},{raidRangedFocusExperiment:null}])test(`runtime healing rejects configuration before queries ${JSON.stringify(options)}`,async t=>{
    const w=await flow(t,options);let searches=0;w.searchPath=()=>{searches++;throw Error('unexpected search');};w.step(1);
    assert.equal(w.game.flagRaid.reason,'incompatible-configuration');assert.equal(searches,0);
    assert(!w.logs.some(r=>r.reason==='healing-redistribution'));assert(!w.calls.some(c=>['move','moveTo'].includes(c.method)));
});
