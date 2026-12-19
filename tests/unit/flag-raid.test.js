// Invented territory/pressure observations; no payload or movement/HP engine.
import test from 'node:test';
import assert from 'node:assert/strict';
import {planFlagRaid,flagRaidLimits} from '../../src/strategy/flag-raid.js';
import {flagContestLimits} from '../../src/strategy/flag-raid-contest.js';
import {presetFixture} from '../fixtures/secondary-generated-world.js';
import {adaptOpeningWorld} from '../fixtures/opening-secondary-generated-world.js';
import {TestCostMatrix} from '../fixtures/arena-cost-matrix.js';
import {adoptionFlow} from '../fixtures/opening-adoption-flow-world.js';
import * as config from '../../src/config.js';
import {validActionDecision,validActionAttempt,summarizeDiagnosticCoverage} from '../../tools/replay-logs.js';
const pos=c=>({x:c.x,y:c.y}),cell=c=>`${c.x},${c.y}`;
const range=(a,b)=>Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y));
const has=(c,k)=>c.body.some(p=>p.type===k&&p.hits>0);
function arrange(w){
    const birth=presetFixture();for(const c of w.myCreeps){const p=birth.myCreeps.find(a=>a.id===c.id);Object.assign(c,{x:p.x-28,y:p.y-28});}
    w.flags.forEach(f=>Object.assign(f,{my:undefined,exists:true}));
    const positions={centre:[50,50],east:[19,10],west:[10,20],north:[80,10],south:[10,80],near:[20,30],far:[80,65]};
    for(const f of w.flags)[f.x,f.y]=positions[f.id];
    for(let i=0;i<w.enemies.length;i++)Object.assign(w.enemies[i],{x:80+i%4,y:80+Math.floor(i/4)});
    w.tick=1;return w;
}
function world(){const w=arrange(presetFixture());adaptOpeningWorld(w);w.creeps=w.spacing.creeps;w.api=[];return w;}
function report(w,from,goal,options){
    assert.equal(options.maxOps,1000);assert(Number.isInteger(goal.range)&&goal.range>=0);const matrix=options.costMatrix;
    w.api.push({from:pos(from),to:pos(goal.pos),matrix});const queue=[pos(from)],seen=new Set([cell(from)]),previous=new Map();let end;
    for(let i=0;i<queue.length&&i<400;i++){
        const p=queue[i];if(range(p,goal.pos)<=goal.range){end=p;break;}
        for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)if(dx||dy){const q={x:p.x+dx,y:p.y+dy};
            if(q.x<0||q.y<0||q.x>=100||q.y>=100||seen.has(cell(q))||matrix.get(q.x,q.y)===255)continue;
            seen.add(cell(q));previous.set(cell(q),p);queue.push(q);
        }
    }
    assert(seen.size<=400);if(!end)return {path:[],incomplete:true,ops:seen.size};
    const path=[];for(let p=end;cell(p)!==cell(from);p=previous.get(cell(p)))path.unshift(pos(p));
    return {path,incomplete:false,ops:seen.size};
}
const context=w=>({compatible:true,CostMatrix:TestCostMatrix,terrainAt:p=>w.spacing.terrainAt(p),search:(...a)=>report(w,...a)});
function plan(w,previous=null,extra={}){
    const before=JSON.stringify([w.creeps,w.flags,previous]),p=planFlagRaid(w,previous,{...context(w),...extra});assert.equal(JSON.stringify([w.creeps,w.flags,previous]),before);
    for(const[k,limit]of Object.entries(flagRaidLimits))if(k in p.diagnostic.work)assert(p.diagnostic.work[k]<=limit,`${k}: ${p.diagnostic.work[k]}`);
    if(p.diagnostic.contest)for(const [k,n]of Object.entries(p.diagnostic.contest.work))assert(n<=flagContestLimits[k],`contest ${k}: ${n}`);
    if(p.moves){const steps=[...p.moves.values()].filter(Boolean);assert.equal(new Set(steps.map(cell)).size,steps.length);
        for(const [id,q]of p.moves)if(q){assert.equal(range(w.actor(id),q),1);assert(!w.creeps.some(c=>c.hits>0&&cell(c)===cell(q)));}}
    return p;
}
function supply(w,p,{displace=true,capture=false}={}){
    if(displace)for(const[id,q]of p.moves??[])if(q)Object.assign(w.actor(id),q);
    if(capture)for(const f of w.flags)if(w.myCreeps.some(c=>c.hits>0&&cell(c)===cell(f)))f.my=true;
    w.tick++;w.distinct();
}
async function loopWorld(t,enabled=true,overrides={}){
    const w=await adoptionFlow(t,{opening:false,probe:false,adoption:false,configurationOverrides:{flagRaidExperiment:enabled,...overrides},configure:arrange});
    w.api=[];w.searchPath=(...a)=>report(w,...a);return w;
}
test('flag raid remains default off, with original escort configuration unchanged',()=>{
    assert.equal(config.flagRaidExperiment,false);assert.equal(config.oneHealerEscortExperiment,true);
});
test('two scouts select distinct safe flags while the army travels toward other safe flags',()=>{
    const w=world(),p=plan(w);assert.equal(p.state.phase,'active');assert.equal(p.diagnostic.work.queries,2);assert.equal(p.moves.size,14);
    assert.equal(new Set(p.state.assignments.map(a=>a.targetId)).size,2);assert(p.state.assignments.every(a=>a.actorId.startsWith('scout')));
    assert.equal(p.diagnostic.armyTargets.length,7); // Goal-aligned ties free one supported step; one owned hold remains.
    assert(p.diagnostic.meleeTravel.pairs.length>0);
    for(const[h,f]of p.diagnostic.meleeTravel.pairs)
        for(const hp of [w.creeps[h],p.moves.get(w.creeps[h].id)??w.creeps[h]])
            for(const fp of [w.creeps[f],p.moves.get(w.creeps[f].id)??w.creeps[f]])assert(range(hp,fp)<=3);
    assert.equal(p.state.contest.ids.length,4);
    assert(p.diagnostic.armyTargets.every(([slot])=>!p.state.contest.ids.includes(w.creeps[slot].id)));
    const scoutFlags=new Set(p.diagnostic.targets.map(([,slot])=>slot));
    assert(p.diagnostic.armyTargets.every(([,slot])=>!scoutFlags.has(slot)));
    assert.equal(p.diagnostic.targets.length,2);
});
test('cached routes are detached, reused on actual arrival and revalidated against fresh occupancy',()=>{
    const w=world(),a=plan(w);supply(w,a);const b=plan(w,a.state);assert.equal(b.diagnostic.work.queries,0);assert(b.diagnostic.routes.every(r=>r[1]===2));
    const c=w.actor('guardM0'),next=[...b.moves.values()].find(Boolean);Object.assign(c,next);w.distinct();
    // Make a fresh complete input, rather than pretending an uncommanded move was observed.
    w.tick=1;const blocked=plan(w);assert(![...blocked.moves.values()].some(q=>q&&cell(q)===cell(next)));
});
test('declared capture observations reassign scouts; all seven flags can be chained without extra actors',t=>{
    const w=world();w.enemies=[];w.creeps=w.spacing.creeps=w.myCreeps;let previous=null,p,queries=0;
    for(let n=0;n<300&&w.flags.some(f=>f.my!==true);n++){
        p=plan(w,previous);assert.equal(p.state.phase,'active');queries+=p.diagnostic.work.queries;supply(w,p,{capture:true});previous=p.state;
    }
    assert(w.flags.every(f=>f.my===true));p=plan(w,previous);assert.equal(p.diagnostic.targets.length,0);assert([...p.moves.values()].every(q=>q===null));
    t.diagnostic(JSON.stringify({declaredOwnedFlags:7,observations:w.tick,totalQueries:queries,engineCapture:false}));
});
test('enemy reach and arrival screen deny a threatened flag without privileging centre',()=>{
    const w=world(),r=w.enemies.find(c=>has(c,'ranged_attack'));Object.assign(r,{x:25,y:10});w.distinct();
    const p=plan(w);assert(!p.state.assignments.some(a=>a.targetId==='east'));assert(p.diagnostic.work.queries<=2);
});
test('armed pursuit causes non-worsening individual evasion with unique current-empty destinations',()=>{
    const w=world();w.enemies.forEach((e,i)=>{e.body=[{type:'move',hits:100},{type:'ranged_attack',hits:100}];Object.assign(e,{x:14+i%5,y:16+Math.floor(i/5)});});w.distinct();
    const p=plan(w),margin=c=>Math.min(...w.enemies.map(e=>range(c,e)-4));assert.equal(p.diagnostic.work.neighbours,112);
    assert.equal(p.diagnostic.work.threatCells,2366);assert.equal(p.diagnostic.work.queries,0);assert(p.diagnostic.evadingMask);
    for(const[id,q]of p.moves)if(q)assert(margin(q)>=margin(w.actor(id)));assert([...p.moves.values()].some(Boolean));
});
test('matrix construction stays bounded with fourteen armed enemies and two independent scout requests',()=>{
    const w=world();for(const e of w.enemies)e.body=[{type:'move',hits:100},{type:'ranged_attack',hits:100}];
    const p=plan(w);assert.equal(p.diagnostic.work.threatCells,2366);assert.equal(p.diagnostic.work.queries,2);assert.equal(p.diagnostic.work.clones,2);
    assert(p.diagnostic.work.matrixWrites>10000);assert(p.diagnostic.work.matrixWrites<=10802);
    for(const q of w.api){assert.equal(q.matrix.get(q.from.x,q.from.y),0);assert.equal(q.matrix.get(99,0),255);}
});
for(const kind of ['incomplete','no-ops','over-ops','empty','long','wrong-end','jump','repeat','blocked'])test(`scout route handles ${kind} reports without extra query or guessed step`,()=>{
    const w=world();const p=plan(w,null,{search:(c,goal,opts)=>{
        const r=report(w,c,goal,opts);if(kind==='incomplete')return {path:[],ops:1000,incomplete:true};
        if(kind==='empty')return {path:[],ops:0,incomplete:false};if(kind==='no-ops')delete r.ops;
        if(kind==='over-ops')r.ops=1001;if(kind==='long')r.path=Array(21).fill(pos(goal.pos));
        if(kind==='wrong-end')r.path[r.path.length-1]={x:98,y:98};if(kind==='jump')r.path[0]={x:c.x+2,y:c.y};
        if(kind==='repeat')r.path=[pos(c),...r.path];if(kind==='blocked')r.path[0]=pos(w.actor('guardM0'));return r;
    }});
    if(['incomplete','empty'].includes(kind)){assert.equal(p.state.phase,'active');assert.equal(p.state.blocked.length,2);}
    else assert.equal(p.state.reason,'route-report-unavailable');
    if(['incomplete','empty'].includes(kind)){
        assert.equal(p.moves.get('scout1'),null);assert.equal(p.moves.get('scout2'),null);
        assert(p.diagnostic.armyTargets.length>0); // An unavailable scout route no longer parks the army.
    }else assert([...p.moves.values()].every(q=>q===null));
    assert(p.diagnostic.work.queries<=2);
});
test('fatigue and destroyed MOVE never manufacture displacement; stalled scout targets enter bounded backoff',()=>{
    const w=world(),a=plan(w);let previous=a.state;supply(w,a,{displace:false});
    for(let i=0;i<3;i++){const p=plan(w,previous);supply(w,p,{displace:false});previous=p.state;}
    assert.equal(previous.blocked.length,2);
    const z=world();z.actor('scout1').fatigue=1;for(const p of z.actor('scout2').body)if(p.type==='move')p.hits=0;
    const p=plan(z);assert.equal(p.diagnostic.work.queries,0);assert.equal(p.moves.get('scout1'),null);assert.equal(p.moves.get('scout2'),null);
    assert(p.diagnostic.armyTargets.length>0);
});
test('missing scouts are not replaced by weapons, and a fully owned map causes no routes',()=>{
    const w=world(),a=plan(w);supply(w,a);const gone=w.actor('scout1');w.myCreeps=w.myCreeps.filter(c=>c!==gone);w.creeps=w.spacing.creeps=w.creeps.filter(c=>c!==gone);
    const p=plan(w,a.state);assert.equal(p.state.phase,'active');assert(p.state.assignments.every(a=>a.actorId==='scout2'));
    const owned=world();owned.flags.forEach(f=>f.my=true);assert.equal(plan(owned).diagnostic.work.queries,0);
});
test('duplicate, gap, changed flag binding and malformed private state fail closed without route replay',()=>{
    const w=world(),a=plan(w),duplicate=plan(w,a.state);assert.equal(duplicate.diagnostic.work.queries,0);assert([...duplicate.moves.values()].every(q=>q===null));
    for(const state of [{...a.state,assignments:Array(1)},{...a.state,roster:['unknown']},{...a.state,frame:[null]},{...a.state,blocked:Array(1)}])
        assert.equal(plan(w,state).state.reason,'state-unavailable');
    w.tick=3;assert.equal(plan(w,a.state).state.reason,'observation-gap');w.tick=2;w.flags[0].x--;
    assert.equal(plan(w,a.state).state.reason,'flag-binding-changed');
});
test('incomplete/unknown observations and unavailable APIs stop without movement or exceptions',()=>{
    for(const alter of [w=>w.myCreeps.push(w.myCreeps[0]),w=>w.creeps.push(w.creeps[0]),w=>w.flags.pop(),
        w=>w.flags[0].effectType='unknown',w=>w.myCreeps[0].body=Array(51).fill({type:'move',hits:100}),w=>w.myCreeps[0].x=NaN]){
        const w=world();alter(w);const p=planFlagRaid(w,null,context(w));assert.equal(p.state.phase,'finished');assert(!p.moves||[...p.moves.values()].every(q=>q===null));
    }
    const w=world();assert.equal(plan(w,null,{CostMatrix:null}).state.reason,'api-unavailable');
    assert.equal(plan(w,null,{terrainAt:()=>{throw Error('unavailable');}}).state.reason,'planning-unavailable');
});
test('new complete worlds and inherited Arena fields yield the same plan without leaking input references',()=>{
    const a=world(),b=world();b.myCreeps=b.myCreeps.map(c=>Object.create(c));b.enemies=b.enemies.map(c=>Object.create(c));b.creeps=b.spacing.creeps=[...b.myCreeps,...b.enemies];
    const x=plan(a),y=plan(b);assert.deepEqual([...x.moves],[...y.moves]);assert.deepEqual(x.state.assignments,y.state.assignments);
    const old=x.state.assignments[0].path[0];a.api[0].to.x=99;assert.deepEqual(x.state.assignments[0].path[0],old);
});
test('real default-off loop retains ordinary commands, escort and absence of raid diagnostics',async t=>{
    const a=await loopWorld(t,false);a.step(1);assert.equal(a.game.flagRaid,undefined);assert.equal(a.api.length,0);
    assert(a.calls.some(c=>c.method==='moveTo'));assert(!a.logs.some(r=>r.reason?.startsWith('flag-raid')));
});
test('real-loop raid configuration reaches actual planner and the existing single direct movement pass',async t=>{
    const w=await loopWorld(t);w.step(1);assert.equal(w.game.flagRaid.phase,'active');assert.equal(w.api.length,2);
    const decisions=w.logs.filter(r=>r.type==='action-decision'&&r.channel==='movement');assert.equal(decisions.length,14);
    assert(decisions.every(r=>r.reason.startsWith('flag-raid-route-')));assert(!w.calls.some(c=>c.method==='moveTo'));
    assert.equal(w.logs.filter(r=>r.type==='healer-escort').length,0);
    for(const c of w.myCreeps)assert(w.calls.filter(a=>a.id===c.id&&['move','moveTo'].includes(a.method)).length<=1);
    const owned=decisions.map(r=>r.actorId);for(const[i,c]of w.spacing.creeps.entries())assert.equal(!!(w.game.flagRaid.ownedMask&(1<<i)),owned.includes(c.id));
});
test('real-loop raid evasion suppresses combat closing while retaining defensive fire and healing',async t=>{
    const w=await loopWorld(t,true,{ });const e=w.enemies.find(c=>has(c,'ranged_attack'));Object.assign(e,{x:15,y:14});w.actor('guardM0').hits-=20;w.actor('guardM0').body[0].hits-=20;w.distinct();w.step(1);
    assert.equal(w.game.flagRaid.phase,'active');assert(w.game.flagRaid.evadingMask);assert(!w.calls.some(c=>c.method==='moveTo'));
    assert(w.calls.some(c=>['attack','rangedAttack'].includes(c.method)));assert(w.calls.some(c=>['heal','rangedHeal'].includes(c.method)));
    assert(!w.logs.some(r=>r.type==='healer-escort'&&r.event==='assign'));
});
test('real-loop incompatible alternatives reject before any route and do not acquire escort',async t=>{
    const w=await loopWorld(t,true,{twoWingExperiment:true});w.step(1);assert.equal(w.game.flagRaid.reason,'incompatible-configuration');assert.equal(w.api.length,0);
    assert.equal(w.game.twoWing.reason,'incompatible-configuration');assert.equal(w.game.twoWing.queries,0);assert(!w.calls.some(c=>['move','moveTo'].includes(c.method)));
});

test('plain-only routing respects walls and swamps; a completely boxed army holds instead of claiming escape',()=>{
    const w=world();w.spacing.terrainAt=()=>1;const p=plan(w);assert.equal(p.state.phase,'active');assert([...p.moves.values()].every(q=>q===null));
    const swamp=world();swamp.spacing.terrainAt=()=>2;assert([...plan(swamp).moves.values()].every(q=>q===null));
    const trapped=world(),e=trapped.enemies.find(c=>has(c,'ranged_attack'));Object.assign(e,{x:15,y:10});trapped.spacing.terrainAt=()=>1;trapped.distinct();
    const t=plan(trapped);assert(t.diagnostic.evadingMask);assert([...t.moves.values()].every(q=>q===null));
});
test('corner evasion can move tangentially without stepping closer to the pursuer or leaving bounds',()=>{
    const w=world(),c=w.actor('scout1'),e=w.enemies.find(c=>has(c,'ranged_attack'));Object.assign(c,{x:0,y:0});Object.assign(e,{x:6,y:0});w.distinct();
    const p=plan(w),next=p.moves.get(c.id);assert(next);assert.equal(range(next,e),6);assert(next.x>=0&&next.y>=0);assert.equal(next.x,0);
});
test('newly functioning enemy weapons invalidate cached travel and trigger evasion on the next observation',()=>{
    const w=world(),e=w.enemies.find(c=>has(c,'ranged_attack')),weapons=e.body.filter(p=>p.type==='ranged_attack');
    Object.assign(e,{x:16,y:10});for(const p of weapons){e.hits-=p.hits;p.hits=0;}w.distinct();const a=plan(w);assert.equal(a.state.phase,'active');supply(w,a);
    for(const p of weapons){p.hits=100;e.hits+=100;}const p=plan(w,a.state),c=w.actor('scout1');assert(p.diagnostic.evadingMask&(1<<w.creeps.indexOf(c)));
    const next=p.moves.get(c.id);if(next)assert(range(next,e)>=range(c,e));assert(!p.state.assignments.some(a=>a.actorId===c.id));
});
test('sparse route/roster/private paths and unavailable matrix implementations fail closed',()=>{
    const a=world();delete a.myCreeps[2];assert.equal(planFlagRaid(a,null,context(a)).state.reason,'observation-unavailable');
    const b=world();assert.equal(plan(b,null,{search:()=>({path:Array(2),ops:1,incomplete:false})}).state.reason,'route-report-unavailable');
    const c=world(),r=plan(c),bad={...r.state,assignments:r.state.assignments.map((a,i)=>i?a:{...a,path:Array(2)})};
    assert.equal(plan(c,bad).state.reason,'state-unavailable');
    assert.equal(plan(world(),null,{CostMatrix:class{set(){throw Error('unavailable');}}}).state.reason,'planning-unavailable');
});
test('returned direct destinations cannot mutate the separately retained cached route or expected observation',()=>{
    const w=world(),p=plan(w),a=p.state.assignments[0],next=p.moves.get(a.actorId),before=JSON.stringify(p.state);
    next.x=99;assert.equal(JSON.stringify(p.state),before);
});
test('all competing runtime experiments reject before raid or competing native route work',async t=>{
    // Ranged focus is an optional part of raid, not a competing movement owner.
    const names=Object.keys(config).filter(k=>k.endsWith('Experiment')&&!['flagRaidExperiment','raidRangedFocusExperiment','raidHealingRedistributionExperiment','raidEarlyFlagPriorityExperiment','raidGroupTravelDetourExperiment','oneHealerEscortExperiment'].includes(k));
    for(const name of names){const w=await loopWorld(t,true,{[name]:true});w.step(1);
        assert.equal(w.game.flagRaid.reason,'incompatible-configuration',name);assert.equal(w.api.length,0,name);
        assert(!w.calls.some(c=>['move','moveTo'].includes(c.method)),name);
    }
});
test('strict rewind starts a fresh raid; duplicate ticks issue no second movement or native query',async t=>{
    const w=await loopWorld(t);w.step(1);const initial=w.api.length;w.step(1);assert.equal(w.api.length,initial);assert(!w.calls.some(c=>['move','moveTo'].includes(c.method)));
    w.step(2);assert.equal(w.game.flagRaid.phase,'active');w.step(1);assert.equal(w.game.flagRaid.phase,'active');assert(w.api.length>initial);
});

test('an unowned flag never blocks the only non-worsening escape cell',()=>{
    const w=world(),c=w.actor('scout1'),e=w.enemies.find(c=>has(c,'ranged_attack'));
    Object.assign(c,{x:5,y:5});Object.assign(e,{x:11,y:5});const next={x:5,y:6};Object.assign(w.flags[0],next);
    w.spacing.terrainAt=p=>cell(p)===cell(next)?0:1;w.distinct();const p=plan(w);assert.deepEqual(p.moves.get(c.id),next);
    assert.equal(w.flags[0].my,undefined); // A command/escape is not a capture observation.
});

test('raid snapshot ownership and current-cell holds retain complete action/CPU evidence closures',async t=>{
    const w=await loopWorld(t);w.actor('guardM0').fatigue=1;w.step(1);
    assert(w.logs.filter(r=>r.type==='action-decision').every(validActionDecision));
    assert(w.logs.filter(r=>r.type==='action-attempt').every(validActionAttempt));
    const coverage=summarizeDiagnosticCoverage(w.logs.filter(r=>r.type==='game-state').map(JSON.stringify),
        w.logs.filter(r=>r.recordId).map(entry=>({entry,key:entry.recordId})));
    assert.deepEqual(coverage.completeTicks,[1]);assert.deepEqual(coverage.gaps,[]);assert.deepEqual(coverage.correlationIssues,[]);
    const holds=w.logs.filter(r=>r.type==='action-decision'&&r.reason==='flag-raid-route-hold');
    assert(holds.some(r=>r.actorId==='guardM0'));assert(holds.every(r=>r.actions.length===0));
    const groupIds=w.game.flagRaid.contest.members.map(slot=>w.game.creeps[slot].id);
    const supportedIds=w.game.flagRaid.meleeTravel.pairs.flat().map(slot=>w.game.creeps[slot].id);
    assert(holds.every(r=>r.actorId==='guardM0'||groupIds.includes(r.actorId)||supportedIds.includes(r.actorId)));
    assert.equal(w.game.flagRaid.targets.length,2);assert.equal(JSON.stringify(w.game.flagRaid).length<1000,true);
});

// Invented separation scenarios, not a reconstruction or HP simulation of the live loss.
function earlyPressure(w){
    const c=w.actor('guardM0'),e=w.enemies.find(c=>has(c,'ranged_attack'));
    Object.assign(c,{x:40,y:40});Object.assign(e,{x:51,y:40});
    w.flags.forEach(f=>f.my=true);w.distinct();return {c,e};
}
test('early army disengagement starts outside the scout envelope without spending a route query',()=>{
    const w=world(),{c,e}=earlyPressure(w),p=plan(w),next=p.moves.get(c.id);
    assert.equal(range(c,e),11);assert(next);assert(range(next,e)>range(c,e));
    assert(p.diagnostic.evadingMask&(1<<w.creeps.indexOf(c)));assert.equal(p.diagnostic.work.queries,0);
});
test('early army disengagement preserves scout distance and holds at the new army boundary',()=>{
    const w=world(),{c,e}=earlyPressure(w),s=w.actor('scout1');Object.assign(e,{x:51,y:50});Object.assign(s,{x:40,y:60});w.distinct();
    const p=plan(w);assert.equal(range(c,e),11);assert.equal(range(s,e),11);
    assert(p.moves.get(c.id));assert.equal(p.moves.get(s.id),null);
    assert(!(p.diagnostic.evadingMask&(1<<w.creeps.indexOf(s))));
    Object.assign(c,{x:39,y:40});w.tick=1;const boundary=plan(w);assert.equal(range(c,e),12);
    assert.equal(boundary.moves.get(c.id),null);assert(!(boundary.diagnostic.evadingMask&(1<<w.creeps.indexOf(c))));
});
test('early army disengagement maintains separation through declared pursuit observations',()=>{
    const w=world(),{c,e}=earlyPressure(w);let previous=null;
    for(let i=0;i<12;i++){
        const p=plan(w,previous),next=p.moves.get(c.id);assert(next);assert(range(next,e)>=11);
        supply(w,p);e.x+=Math.sign(c.x-e.x);e.y+=Math.sign(c.y-e.y);w.distinct();previous=p.state;
        assert(range(c,e)>=10);assert.equal(p.diagnostic.work.queries,0);
    }
});
test('early army disengagement retains fatigue, lost capability and plain empty exit gates',()=>{
    for(const kind of ['fatigue','no-move','blocked','one-exit','disarmed']){
        const w=world(),{c,e}=earlyPressure(w);
        if(kind==='fatigue')c.fatigue=1;
        if(kind==='no-move')for(const part of c.body)if(part.type==='move')part.hits=0;
        if(kind==='disarmed')for(const part of e.body)if(['attack','ranged_attack'].includes(part.type))part.hits=0;
        if(kind==='blocked')w.spacing.terrainAt=()=>1;
        const exit={x:39,y:40};if(kind==='one-exit')w.spacing.terrainAt=p=>cell(p)===cell(exit)?0:1;
        const p=plan(w);assert.equal(p.state.phase,'active');assert.equal(p.diagnostic.work.queries,0);
        if(kind==='one-exit')assert.deepEqual(p.moves.get(c.id),exit);else assert.equal(p.moves.get(c.id),null,kind);
    }
});
test('early army disengagement also protects healers and nominal combatants with lost weapons',()=>{
    for(const name of ['medic','guardM0']){
        const w=world(),{c}=earlyPressure(w),actor=w.actor(name);
        if(actor!==c){Object.assign(c,{x:30,y:30});Object.assign(actor,{x:40,y:40});}
        for(const part of actor.body)if(['attack','ranged_attack'].includes(part.type))part.hits=0;
        w.distinct();const p=plan(w);assert(p.moves.get(actor.id));assert(p.diagnostic.evadingMask&(1<<w.creeps.indexOf(actor)));
    }
});
test('early army disengagement reaches the real loop with current-slot masks and one direct pass',async t=>{
    const w=await loopWorld(t),{c}=earlyPressure(w);w.step(1);
    assert.equal(w.game.flagRaid.phase,'active');assert(w.game.flagRaid.evadingMask&(1<<w.spacing.creeps.indexOf(c)));
    assert.equal(w.api.length,0);assert.equal(w.calls.filter(a=>a.id===c.id&&a.method==='move').length,1);
    assert(!w.calls.some(a=>a.method==='moveTo'));
    assert.equal(w.logs.filter(r=>r.type==='action-decision'&&r.channel==='movement'&&r.actorId===c.id).length,1);
    assert(w.logs.some(r=>r.type==='action-decision'&&r.actorId===c.id&&r.reason==='flag-raid-route-step'));
});

function progressWorld(w){
    w.enemies=[];w.creeps=w.spacing.creeps=w.myCreeps;
    const c=w.actor('scout1'),f=w.flags.find(f=>f.id==='east');Object.assign(c,{x:40,y:40});Object.assign(f,{x:70,y:40});
    w.flags.forEach(a=>a.my=a!==f?true:undefined);w.actor('scout2').fatigue=1;w.distinct();return {c,f};
}
test('progress route can pass a blocked geometric waypoint through another safe endpoint',()=>{
    const w=world(),{c,f}=progressWorld(w);w.spacing.terrainAt=p=>p.x===48&&p.y===40?1:0;
    const p=plan(w),a=p.state.assignments.find(a=>a.actorId===c.id);assert(p.moves.get(c.id));assert(a);
    assert(range(a.path.at(-1),f)<=range(c,f)-8);assert(a.path.every(q=>!(q.x===48&&q.y===40)));
    assert.equal(p.diagnostic.work.queries,1);assert.equal(p.diagnostic.routes[0][1],0);
});
test('progress route rejects complete reports that make less than the requested progress',()=>{
    const w=world(),{c}=progressWorld(w);const p=plan(w,null,{search:()=>({path:Array.from({length:7},(_,i)=>({x:c.x+i+1,y:c.y})),incomplete:false,ops:7})});
    assert.equal(p.state.reason,'route-report-unavailable');assert([...p.moves.values()].every(q=>q===null));assert.equal(p.diagnostic.work.queries,1);
});
test('progress route stays unavailable when every progress endpoint is blocked, without another query',()=>{
    const w=world(),{c}=progressWorld(w);w.spacing.terrainAt=p=>p.x>=48?1:0;const p=plan(w);
    assert.equal(p.state.phase,'active');assert.equal(p.moves.get(c.id),null);assert.equal(p.diagnostic.work.queries,1);
    assert.equal(p.diagnostic.routes[0][1],1);assert.equal(p.state.blocked.length,1);
});
test('progress route still requires the exact flag cell on the final approach',()=>{
    const w=world(),{c,f}=progressWorld(w);f.x=47;const p=plan(w),a=p.state.assignments.find(a=>a.actorId===c.id);
    assert.deepEqual(a.path.at(-1),pos(f));assert.equal(f.my,undefined);assert.equal(p.diagnostic.work.queries,1);
    assert.equal(w.api[0].to.x,f.x); // A route does not manufacture a capture.
});
test('progress route configuration reaches the actual loop around a blocked waypoint',async t=>{
    const w=await loopWorld(t),{c}=progressWorld(w);w.spacing.terrainAt=p=>p.x===48&&p.y===40?1:0;w.step(1);
    assert.equal(w.game.flagRaid.phase,'active');assert.equal(w.api.length,1);
    assert.equal(w.calls.filter(a=>a.id===c.id&&a.method==='move').length,1);assert(!w.calls.some(a=>a.method==='moveTo'));
    assert.equal(w.game.flagRaid.routes[0][1],0);
});

test('active army opening moves at least half the army on tick1 and every member within six observations',t=>{
    const w=world(),army=w.myCreeps.filter(c=>!c.id.startsWith('scout')),moved=new Set();let previous=null;
    for(let i=0;i<6;i++){
        const p=plan(w,previous),steps=army.filter(c=>p.moves.get(c.id));
        if(!i){assert(steps.length>=6,`army opening steps: ${steps.length}`);t.diagnostic(`tick1ArmySteps=${steps.length}`);}
        steps.forEach(c=>moved.add(c.id));assert.equal(p.diagnostic.evadingMask,0);
        supply(w,p,{capture:true});previous=p.state;
    }
    assert.equal(moved.size,12); // Supplied positions, not an engine survival test.
});
test('active army opening uses a shared field to leave a wall dead end instead of greedy straight-line holds',()=>{
    const w=world(),{c,f}=progressWorld(w);
    // Only the army may travel; the runner helper supplies the declared flag.
    const actor=w.actor('guardM0');Object.assign(actor,{x:40,y:40});Object.assign(c,{x:30,y:30});c.fatigue=1;
    w.spacing.terrainAt=p=>p.x===41&&p.y<=45?1:0;let previous=null;
    for(let i=0;i<12;i++){
        const p=plan(w,previous),next=p.moves.get(actor.id);assert(next);
        if(!i){assert(next.y>actor.y);assert(next.x<=40);}
        assert.equal(p.diagnostic.work.queries,0);supply(w,p);previous=p.state;
    }
    assert(actor.x>41);assert(range(actor,f)<30);
});
test('active army opening preserves fatigue, missing MOVE and owned holds while other members travel',()=>{
    const w=world(),a=w.actor('guardM0'),b=w.actor('medic');a.fatigue=1;
    for(const part of b.body)if(part.type==='move')part.hits=0;
    const p=plan(w);assert(p.moves.has(a.id)&&p.moves.has(b.id));assert.equal(p.moves.get(a.id),null);assert.equal(p.moves.get(b.id),null);
    assert(w.myCreeps.some(c=>!c.id.startsWith('scout')&&p.moves.get(c.id)));
});
test('active army opening retains wide enemy separation and never routes to a covered flag',()=>{
    const w=world(),{c,f}=progressWorld(w);Object.assign(c,{x:30,y:30});c.fatigue=1;
    const e=presetFixture().enemies.find(c=>has(c,'ranged_attack'));e.my=false;Object.assign(e,{x:60,y:61});
    w.enemies=[e];w.creeps=w.spacing.creeps=[...w.myCreeps,e];Object.assign(f,{x:60,y:60});w.distinct();const p=plan(w);
    assert.equal(p.diagnostic.work.queries,0);assert([...p.moves.values()].every(q=>q===null));
    assert.equal(p.diagnostic.work.fieldCells,0);
});
test('active army opening field remains bounded, shares terrain and does not add native queries',()=>{
    const w=world(),p=plan(w);assert(p.diagnostic.work.fieldCells>9000);assert(p.diagnostic.work.fieldEdges<=80000);
    assert(p.diagnostic.work.terrainReads<=10000);assert.equal(p.diagnostic.work.queries,2);assert.equal(p.diagnostic.work.clones,2);
    assert(p.diagnostic.armyTargets.length<=12);assert(p.diagnostic.armyTargets.length>=6);
    const ids=p.diagnostic.armyTargets.map(([slot])=>w.creeps[slot].id);assert.equal(new Set(ids).size,ids.length);
    assert(ids.every(id=>!id.startsWith('scout')));
});
test('active army opening uses neither a field nor pointless travel when all flags are owned or blocked',()=>{
    for(const kind of ['owned','blocked']){
        const w=world();if(kind==='owned')w.flags.forEach(f=>f.my=true);else w.spacing.terrainAt=()=>1;
        const p=plan(w);assert([...p.moves.values()].every(q=>q===null));assert.equal(p.diagnostic.work.fieldCells,0);
    }
});
test('active army opening real loop emits army travel before contact with one movement pass',async t=>{
    const w=await loopWorld(t);w.step(1);const army=w.myCreeps.filter(c=>!c.id.startsWith('scout'));
    assert(army.filter(c=>w.calls.some(a=>a.id===c.id&&a.method==='move')).length>=6);
    assert(w.game.flagRaid.armyTargets.length>=6);assert.equal(w.game.flagRaid.evadingMask,0);assert.equal(w.api.length,2);
    assert(w.game.flagRaid.work.fieldCells>0);assert(!w.calls.some(a=>a.method==='moveTo'));
    for(const c of w.myCreeps)assert(w.calls.filter(a=>a.id===c.id&&a.method==='move').length<=1);
    assert(w.logs.filter(r=>r.type==='action-decision').every(validActionDecision));
});
test('active army opening also moves from the opposite spawn orientation',()=>{
    const w=world();for(const p of [...w.creeps,...w.flags])Object.assign(p,{x:99-p.x,y:99-p.y});w.distinct();
    const p=plan(w);assert.equal(p.state.phase,'active');assert(w.myCreeps.filter(c=>!c.id.startsWith('scout')&&p.moves.get(c.id)).length>=6);
    assert.equal(p.diagnostic.evadingMask,0);assert.equal(p.diagnostic.work.queries,2);
});
test('active army opening reserves a shared choke and holds the other contender without assuming vacating',()=>{
    const w=world(),{c,f}=progressWorld(w),a=w.actor('guardM0'),b=w.actor('guardM1');
    c.fatigue=1;Object.assign(c,{x:30,y:30});Object.assign(a,{x:38,y:40});Object.assign(b,{x:40,y:40});Object.assign(f,{x:39,y:70});
    w.spacing.terrainAt=p=>p.x===39&&p.y>=41&&p.y<=70||cell(p)===cell(a)||cell(p)===cell(b)?0:1;w.distinct();
    const p=plan(w),steps=[p.moves.get(a.id),p.moves.get(b.id)].filter(Boolean);assert.equal(steps.length,1);
    assert.deepEqual(steps[0],{x:39,y:41});assert.equal(p.diagnostic.work.queries,0);
});

// Selective contest: generated local numerical advantage, not an engine fight.
function contestWorld(w,{distant=false,owned=false}={}){
    const positions={medic:[40,40],bow1:[41,39],bow2:[41,40],guardR2:[41,41]};
    for(const [id,[x,y]]of Object.entries(positions))Object.assign(w.actor(id),{x,y});
    for(const f of w.flags)f.my=f.scorePerTick===3?true:false;
    const flag=w.flags.find(f=>f.id==='north');Object.assign(flag,{x:distant?55:47,y:40,my:owned});
    const foe=w.enemies.find(c=>has(c,'ranged_attack'));Object.assign(foe,{x:flag.x,y:flag.y});
    w.distinct();return {flag,foe,healer:w.actor('medic'),bows:['bow1','bow2','guardR2'].map(id=>w.actor(id))};
}
test('selective contest advances a supported ranged group on a guarded high-income flag instead of evading',()=>{
    const w=world(),{flag,foe,bows}=contestWorld(w),p=plan(w);
    assert.equal(p.diagnostic.contest?.phase,'engage');assert.equal(p.diagnostic.contest.flag,w.flags.indexOf(flag));
    assert(bows.some(c=>p.moves.get(c.id)&&range(p.moves.get(c.id),foe)<range(c,foe)));
    for(const c of bows)assert(!(p.diagnostic.evadingMask&(1<<w.creeps.indexOf(c))));
    assert.equal(p.moves.size,14);assert(p.diagnostic.work.queries<=2);
});
test('selective contest defends an owned valuable flag and retains a bounded garrison after the guard leaves',()=>{
    const w=world(),{flag,foe,bows}=contestWorld(w,{owned:true});let p=plan(w);assert.equal(p.diagnostic.contest?.phase,'engage');
    supply(w,p);Object.assign(foe,{x:96,y:95});
    for(let n=0;n<16;n++){p=plan(w,p.state);assert.notEqual(p.diagnostic.contest?.phase,'withdraw',JSON.stringify({tick:w.tick,c:p.diagnostic.contest,positions:w.myCreeps.filter(c=>['medic','bow1','bow2','guardR2'].includes(c.id)).map(c=>[c.id,c.x,c.y])}));supply(w,p,{capture:true});}
    assert.equal(flag.my,true);assert.equal(p.diagnostic.contest.phase,'guard');assert(bows.every(c=>range(c,flag)<=3));
});
test('selective contest approaches firing range and actual loop issues compatible attacks without a second movement pass',async t=>{
    const w=await loopWorld(t),{foe,bows}=contestWorld(w);let fired=false;
    for(let tick=1;tick<=8;tick++){
        w.step(tick);assert.equal(w.game.flagRaid.phase,'active');assert.equal(w.game.flagRaid.contest?.phase,'engage');
        for(const c of w.myCreeps)assert(w.calls.filter(a=>a.id===c.id&&a.method==='move').length<=1);
        if(w.calls.some(a=>bows.some(c=>c.id===a.id)&&a.method==='rangedAttack')){fired=true;break;}
        const decisions=w.logs.filter(r=>r.type==='action-decision'&&r.channel==='movement');
        for(const r of decisions){const action=r.actions[0];if(action?.target)Object.assign(w.actor(r.actorId),{x:action.target.x,y:action.target.y});}
        // The transport exposes movement arguments in action-decision targets.
        if(!fired&&tick===1)assert(bows.some(c=>range(c,foe)<7),'supplied movement should advance');
    }
    assert(fired);assert(!w.calls.some(a=>a.method==='moveTo'));assert(w.logs.filter(r=>r.type==='action-decision').every(validActionDecision));
});
test('selective contest assembles at a safe healer before authorizing contact',()=>{
    const w=world(),{bows}=contestWorld(w,{distant:true});Object.assign(bows[1],{x:35,y:40});w.distinct();let p=plan(w);
    assert.equal(p.diagnostic.contest?.phase,'assemble');assert(p.moves.get(bows[1].id));
    for(let n=0;n<8&&p.diagnostic.contest.phase==='assemble';n++){supply(w,p);p=plan(w,p.state);}
    assert.equal(p.diagnostic.contest.phase,'engage');
});
test('selective contest rechecks reinforcement, injury, support and functioning parts before allowing contact',()=>{
    for(const kind of ['reinforcement','injury','lost-heal','lost-weapon']){
        const w=world(),{healer,bows,foe}=contestWorld(w);const a=plan(w);assert.equal(a.diagnostic.contest?.phase,'engage');supply(w,a);
        if(kind==='reinforcement')for(const [i,e]of w.enemies.filter(e=>e!==foe).entries())Object.assign(e,{x:50+i%4,y:43+Math.floor(i/4)});
        if(kind==='injury')bows[0].hits=Math.floor(bows[0].hitsMax*0.6);
        if(kind==='lost-heal')for(const part of healer.body)if(part.type==='heal')part.hits=0;
        if(kind==='lost-weapon')for(const part of bows[0].body)if(part.type==='ranged_attack')part.hits=0;
        w.distinct();const p=plan(w,a.state);assert.equal(p.diagnostic.contest?.phase,'withdraw',kind);
        assert(p.diagnostic.evadingMask);assert.equal(p.state.phase,'active');
    }
});
test('selective contest does not count distant allied strength or ignore nearby enemy healing',()=>{
    for(const kind of ['distant','enemy-heal']){
        const w=world(),{bows,foe}=contestWorld(w);
        if(kind==='distant')Object.assign(bows[2],{x:10,y:60});
        else {const h=w.enemies.find(c=>has(c,'heal'));Object.assign(h,{x:foe.x+1,y:foe.y});}
        w.distinct();const p=plan(w);assert.notEqual(p.diagnostic.contest?.phase,'engage');assert(p.diagnostic.evadingMask);
    }
});
test('selective contest withdraws after three observations without movement, damage progress or capture',()=>{
    const w=world();contestWorld(w);let p=plan(w);assert.equal(p.diagnostic.contest?.phase,'engage');
    for(let n=0;n<3;n++){supply(w,p,{displace:false});p=plan(w,p.state);}
    assert.equal(p.diagnostic.contest.phase,'withdraw');assert.equal(p.diagnostic.contest.reason,'stalled');
    supply(w,p);assert.equal(plan(w,p.state).diagnostic.contest.phase,'cooldown');
});
test('selective contest accounts for stacked flag damage, healing and vulnerability modifiers',()=>{
    for(const penalized of [false,true]){
        const w=world(),{foe}=contestWorld(w);const other=w.enemies.find(c=>has(c,'ranged_attack')&&c!==foe);
        Object.assign(other,{x:48,y:40});
        // Two 60-power defenders: 180 > 1.25*120, but 108 is not.
        for(const f of w.flags)if(f.effectType==='eff_ranged_attack_modifier')f.my=penalized?true:undefined;
        w.distinct();const p=plan(w);assert.equal(p.diagnostic.contest?.phase==='engage',!penalized);
        if(!penalized)assert.deepEqual(p.diagnostic.contest.strength,[198,120,0]); // Enemy centre vulnerability applies.
    }
});
test('selective contest ranks score swing above a nearer lower-value flag without opponent identifiers',()=>{
    const w=world(),{foe,flag}=contestWorld(w);const centre=w.flags.find(f=>f.id==='centre');Object.assign(centre,{x:48,y:47});
    const e=w.enemies.find(c=>has(c,'ranged_attack')&&c!==foe);Object.assign(e,{x:centre.x,y:centre.y});
    for(const c of [foe,e])c.body=[{type:'ranged_attack',hits:100},{type:'move',hits:100}];
    w.distinct();const p=plan(w);assert.equal(p.diagnostic.contest?.flag,w.flags.indexOf(centre));
    assert(range(w.actor('medic'),centre)>range(w.actor('medic'),flag));
});
test('selective contest preserves healer access for every independent move/stay outcome',()=>{
    const w=world();contestWorld(w);let p=plan(w);
    for(let tick=0;tick<5;tick++){
        assert.equal(p.diagnostic.contest?.phase,'engage');const ids=p.state.contest.ids;
        for(let mask=0;mask<16;mask++){
            const positions=ids.map((id,i)=>mask&(1<<i)?p.moves.get(id)??w.actor(id):w.actor(id));
            for(const gun of positions.slice(1))assert(range(gun,positions[0])<=3);
        }
        for(const id of ids)if(p.moves.get(id))assert.equal(w.spacing.terrainAt(p.moves.get(id)),0);
        assert(p.diagnostic.contest.work.neighbours<=32);assert(p.diagnostic.contest.work.supportPairs<=192);
        supply(w,p);p=plan(w,p.state);
    }
});
test('selective contest waits on fatigue, blocked exits and partial displacement without a second owner',()=>{
    for(const kind of ['fatigue','wall','partial']){
        const w=world(),{bows}=contestWorld(w);if(kind==='fatigue')bows[0].fatigue=1;
        if(kind==='wall')w.spacing.terrainAt=()=>1;let p=plan(w);assert.equal(p.diagnostic.contest?.phase,'engage');
        if(kind==='fatigue')assert.equal(p.moves.get(bows[0].id),null);
        if(kind==='wall')assert([...p.moves.values()].every(q=>q===null));
        if(kind==='partial'){
            const id=p.state.contest.ids[1],next=p.moves.get(id);assert(next);Object.assign(w.actor(id),next);w.tick++;
            p=plan(w,p.state);assert.equal(p.state.phase,'active');assert.equal(p.diagnostic.contest.phase,'engage');
        }
    }
});
test('selective contest captures an evacuated objective then guards within its separate fixed defense budget',()=>{
    const w=world(),{foe,flag}=contestWorld(w);let p=plan(w);supply(w,p);Object.assign(foe,{x:96,y:95});
    for(let n=0;n<20&&flag.my!==true;n++){p=plan(w,p.state);assert.equal(p.state.phase,'active');supply(w,p,{capture:true});}
    assert.equal(flag.my,true);p=plan(w,p.state);assert.equal(p.diagnostic.contest?.phase,'guard');
    const start=p.state.contest.defenseStarted;assert.equal(start,w.tick);
    // Forward only through actual supplied steps; no tick jump or forged expiry.
    while(w.tick<start+47){supply(w,p,{capture:true});p=plan(w,p.state);assert.equal(p.state.contest.defenseStarted,start);}
    supply(w,p);p=plan(w,p.state);
    assert.equal(p.diagnostic.contest.phase,'withdraw');assert.equal(p.diagnostic.contest.reason,'defense-deadline');
});
test('selective contest rejects malformed private bindings, with no surviving contact diagnostic on fatal failure',()=>{
    const w=world();contestWorld(w);const a=plan(w);supply(w,a);
    for(const alter of [s=>s.ids=['unknown'],s=>s.ids=Array(4),s=>s.stalls=-1,s=>s.started=999,s=>s.enemyHits=NaN,s=>s.owner='unknown']){
        const state=structuredClone(a.state);alter(state.contest);const p=plan(w,state);assert.equal(p.state.reason,'state-unavailable');
        assert.equal(p.diagnostic.contest,undefined);assert([...p.moves.values()].every(q=>q===null));
    }
});
test('selective contest accepts restored capability only after its cooldown, not in the failed tick',()=>{
    const w=world(),{healer}=contestWorld(w);let p=plan(w);supply(w,p);const original=healer.body.filter(p=>p.type==='heal');original.forEach(p=>p.hits=0);p=plan(w,p.state);assert.equal(p.diagnostic.contest.phase,'withdraw');
    original.forEach(p=>p.hits=100);const until=p.state.contest.until;
    for(;w.tick<until-1;){supply(w,p);p=plan(w,p.state);assert.equal(p.diagnostic.contest.phase,'cooldown');}
    supply(w,p);p=plan(w,p.state);assert.equal(p.state.phase,'active');assert.notEqual(p.diagnostic.contest?.phase,'cooldown');
});
test('selective contest remains opt-in through the actual loop and retains complete diagnostic closures',async t=>{
    const w=await loopWorld(t);contestWorld(w);w.step(1);
    assert.equal(w.game.flagRaid.contest.phase,'engage');assert.equal(w.game.flagRaid.contest.members.length,4);
    assert(w.game.flagRaid.contest.members.every(slot=>w.game.flagRaid.ownedMask&(1<<slot)));
    const coverage=summarizeDiagnosticCoverage(w.logs.filter(r=>r.type==='game-state').map(JSON.stringify),
        w.logs.filter(r=>r.recordId).map(entry=>({entry,key:entry.recordId})));
    assert.deepEqual(coverage.completeTicks,[1]);assert.deepEqual(coverage.gaps,[]);assert.deepEqual(coverage.correlationIssues,[]);
});
test('selective contest has at most 27 group/objective assessments and adds no native query',()=>{
    const w=world(),army=w.myCreeps.filter(c=>!c.id.startsWith('scout'));
    army.forEach((c,i)=>{c.body=[{type:'move',hits:100},...Array.from({length:6},()=>({type:i<9?'heal':'ranged_attack',hits:100}))];
        c.hits=c.hitsMax=700;Object.assign(c,{x:38+i%4,y:38+Math.floor(i/4)});});
    const valuable=w.flags.filter(f=>f.scorePerTick>=4);valuable.forEach((f,i)=>Object.assign(f,{x:50,y:38+i*2,my:false}));
    w.flags.filter(f=>f.scorePerTick===3).forEach(f=>f.my=true);
    const foe=w.enemies[0];foe.body=[{type:'move',hits:100},{type:'ranged_attack',hits:100}];Object.assign(foe,{x:50,y:40});w.distinct();
    const p=plan(w);assert.equal(p.diagnostic.contest.work.assessments,27);assert.equal(p.diagnostic.contest.phase,'engage');
    assert(p.diagnostic.work.queries<=2);assert(p.diagnostic.contest.work.neighbours<=32);assert(p.diagnostic.contest.work.supportPairs<=192);
});
test('selective contest does not pursue a departing guard away from its flag or send scouts into combat',()=>{
    const w=world(),{foe,flag}=contestWorld(w);let p=plan(w);assert(p.state.contest.ids.every(id=>!id.startsWith('scout')));
    supply(w,p);Object.assign(foe,{x:60,y:40});p=plan(w,p.state);assert.equal(p.diagnostic.contest.phase,'capture');
    assert.equal(p.diagnostic.contest.flag,w.flags.indexOf(flag));assert(p.state.contest.ids.every(id=>!id.startsWith('scout')));
});
test('selective contest supports mirrored geometry and changed actor names',()=>{
    const w=world();contestWorld(w);for(const p of [...w.creeps,...w.flags])Object.assign(p,{x:99-p.x,y:99-p.y});
    for(const c of w.creeps)c.id='different-'+c.id;w.distinct();const p=planFlagRaid(w,null,context(w));
    assert.equal(p.diagnostic.contest?.phase,'engage');assert.equal(p.state.contest.ids.length,4);
    const h=w.myCreeps.find(c=>c.id===p.state.contest.ids[0]);
    for(const id of p.state.contest.ids.slice(1))assert(range(p.moves.get(id)??w.myCreeps.find(c=>c.id===id),h)<=3);
});
test('selective contest yields a proposed destination to a scout emergency escape',()=>{
    const w=world();contestWorld(w);const s=w.actor('scout1'),exit={x:42,y:40};Object.assign(s,{x:43,y:40});
    w.spacing.terrainAt=p=>cell(p)===cell(exit)?0:1;w.distinct();const p=plan(w);
    assert.equal(p.diagnostic.contest?.phase,'engage');assert.deepEqual(p.moves.get(s.id),exit);
    assert(!p.state.contest.ids.some(id=>p.moves.get(id)&&cell(p.moves.get(id))===cell(exit)));
});
test('selective contest withdraws ranged members from mobile melee contact even with numerical superiority',()=>{
    const w=world(),{foe}=contestWorld(w);foe.body=[{type:'move',hits:100},{type:'attack',hits:100}];Object.assign(foe,{x:43,y:40});w.distinct();
    const p=plan(w);assert.equal(p.diagnostic.contest?.phase,'withdraw');assert.equal(p.diagnostic.contest.reason,'melee-contact');
    assert(p.diagnostic.evadingMask);assert(p.moves.get('bow2'));
});
test('selective contest values preventing an owned flag transfer as well as taking an enemy flag',()=>{
    const w=world(),{foe}=contestWorld(w),centre=w.flags.find(f=>f.id==='centre');Object.assign(centre,{x:47,y:45,my:true});
    foe.body=[{type:'move',hits:100},{type:'ranged_attack',hits:100}];w.distinct();
    const p=plan(w);assert.equal(p.diagnostic.contest?.flag,w.flags.indexOf(centre));
});

// Proactive group: invented neutral opening, never a reconstruction of a replay.
function travellingWorld(w){
    const flag=w.flags.find(f=>f.id==='centre');Object.assign(flag,{x:35,y:20});
    return flag;
}
function assertIndependentSupport(w,p){
    const ids=p.state.contest.ids,healer=w.actor(ids[0]);
    if(!ids.slice(1).every(id=>range(w.actor(id),healer)<=3))return;
    for(let mask=0;mask<16;mask++){
        const positions=ids.map((id,i)=>mask&(1<<i)?p.moves.get(id)??w.actor(id):w.actor(id));
        for(const gun of positions.slice(1))assert(range(gun,positions[0])<=3);
    }
}
test('preformed group pins four members before any flag is owned and leaves other raiders moving',()=>{
    const w=world(),flag=travellingWorld(w),p=plan(w);
    assert.equal(p.state.contest?.mode,'travel');assert.equal(p.state.contest.flagId,flag.id);
    const ids=p.state.contest.ids;assert.equal(ids.length,4);assert(!ids.some(id=>id.startsWith('scout')));
    assert(has(w.actor(ids[0]),'heal'));assert(ids.slice(1).every(id=>has(w.actor(id),'ranged_attack')));
    assert(ids.some(id=>p.moves.get(id)));assert(w.myCreeps.filter(c=>!ids.includes(c.id)&&p.moves.get(c.id)).length>=6);
    assert.equal(p.diagnostic.work.queries,2);assertIndependentSupport(w,p);
});
test('preformed group reaches a valuable flag with pinned members and independent move-stay support',()=>{
    const w=world(),flag=travellingWorld(w);let p=plan(w);assert(p.state.contest);const ids=[...p.state.contest.ids];
    let steps=0;
    for(let n=0;n<40&&(flag.my!==true||ids.some(id=>range(w.actor(id),flag)>3));n++){
        assert.deepEqual(p.state.contest.ids,ids);assertIndependentSupport(w,p);
        steps+=ids.filter(id=>p.moves.get(id)).length;
        supply(w,p,{capture:true});p=plan(w,p.state);
    }
    assert.equal(flag.my,true);assert(steps>20);assert.deepEqual(p.state.contest.ids,ids);
    assert(ids.every(id=>range(w.actor(id),flag)<=3),'the group must actually reach the flag, even if another raider captured it first');
    assert.equal(p.diagnostic.contest.phase,'guard');
});
test('preformed group can begin a long approach beyond the contact admission distance and leash',()=>{
    const w=world(),p=plan(w);assert.equal(p.state.contest?.mode,'travel');
    const f=w.flags.find(f=>f.id===p.state.contest.flagId);assert(range(w.actor(p.state.contest.ids[0]),f)>32);
    assert(p.state.contest.ids.some(id=>p.moves.get(id)));assertIndependentSupport(w,p);
});
test('preformed group retains its IDs and original deadline when a favourable guard arrives',()=>{
    const w=world(),flag=travellingWorld(w);let p=plan(w);assert(p.state.contest);const original=structuredClone(p.state.contest);
    for(let n=0;n<8;n++){supply(w,p);p=plan(w,p.state);}
    supply(w,p);w.flags.find(f=>f.scorePerTick===3).my=true;
    const foe=w.enemies.find(c=>has(c,'ranged_attack'));Object.assign(foe,{x:flag.x,y:flag.y});
    foe.body=[{type:'move',hits:100},{type:'ranged_attack',hits:100}];w.distinct();p=plan(w,p.state);
    assert.equal(p.state.contest.mode,'contest');assert.deepEqual(p.state.contest.ids,original.ids);
    assert.equal(p.state.contest.started,original.started);assert.equal(p.diagnostic.contest.phase,'engage');assertIndependentSupport(w,p);
});
test('preformed group releases to ordinary evasion for overwhelming pressure instead of forcing a contest',()=>{
    const w=world();travellingWorld(w);const a=plan(w);assert(a.state.contest);supply(w,a);
    const h=w.actor(a.state.contest.ids[0]);w.enemies.forEach((e,i)=>Object.assign(e,{x:h.x+5+i%4,y:h.y+5+Math.floor(i/4)}));w.distinct();
    const p=plan(w,a.state);assert.equal(p.diagnostic.contest.phase,'withdraw');assert(p.diagnostic.evadingMask);
    assert.equal(p.state.contest.phase,'cooldown');assert.equal(p.moves.size,14);
});
test('preformed group keeps the original stall and lifetime limits without resetting on travel',()=>{
    for(const kind of ['stall','deadline']){
        const w=world();if(kind==='stall')travellingWorld(w);else deadlineWorld(w,{distance:49});let p=plan(w);assert(p.state.contest);
        const end=kind==='stall'?4:49;
        while(w.tick<end){supply(w,p,{displace:kind!=='stall'});p=plan(w,p.state);}
        assert.equal(p.diagnostic.contest.phase,'withdraw');assert.equal(p.diagnostic.contest.reason,kind==='stall'?'stalled':'deadline');
    }
});
test('preformed group validates its mode and withdraws on health or member loss',()=>{
    for(const kind of ['mode','injury','loss']){
        const w=world();travellingWorld(w);const a=plan(w);assert(a.state.contest);supply(w,a);
        if(kind==='mode')a.state.contest.mode='teleport';
        if(kind==='injury')w.actor(a.state.contest.ids[1]).hits=1;
        if(kind==='loss')w.actor(a.state.contest.ids[1]).hits=0;
        const p=plan(w,a.state);
        if(kind==='mode')assert.equal(p.state.reason,'state-unavailable');else assert.equal(p.diagnostic.contest.phase,'withdraw');
    }
});
test('preformed group real loop uses runtime configuration and emits one owned movement pass from tick one',async t=>{
    const w=await loopWorld(t);travellingWorld(w);w.step(1);
    assert.equal(w.game.flagRaid.contest?.phase,'travel');assert.equal(w.game.flagRaid.contest.members.length,4);
    assert(w.calls.filter(a=>a.method==='move').length>=6);assert(!w.calls.some(a=>a.method==='moveTo'));
    const coverage=summarizeDiagnosticCoverage(w.logs.filter(r=>r.type==='game-state').map(JSON.stringify),
        w.logs.filter(r=>r.recordId).map(entry=>({entry,key:entry.recordId})));
    assert.deepEqual(coverage.completeTicks,[1]);assert.deepEqual(coverage.correlationIssues,[]);
});
test('preformed group travel preserves support with fatigue and supplied partial movement',()=>{
    for(const kind of ['fatigue','partial']){
        const w=world();travellingWorld(w);let p=plan(w);const ids=[...p.state.contest.ids];
        if(kind==='fatigue')w.actor(ids[0]).fatigue=1;
        if(kind==='partial'){
            const id=ids.find(id=>p.moves.get(id));Object.assign(w.actor(id),p.moves.get(id));w.tick++;
            p=plan(w,p.state);
        }else p=plan(w);
        assert.equal(p.state.contest.mode,'travel');assert.deepEqual(p.state.contest.ids,ids);assertIndependentSupport(w,p);
        if(kind==='fatigue')assert.equal(p.moves.get(ids[0]),null);
    }
});
test('preformed group never uses an absent territory observation to authorize guarded contact',()=>{
    const w=world(),flag=travellingWorld(w);let p=plan(w);supply(w,p);
    const h=w.actor(p.state.contest.ids[0]),foe=w.enemies.find(c=>has(c,'ranged_attack'));
    foe.body=[{type:'move',hits:100},{type:'ranged_attack',hits:100}];Object.assign(foe,{x:h.x+7,y:h.y});w.distinct();
    p=plan(w,p.state);assert.equal(p.diagnostic.contest.phase,'withdraw');assert.equal(p.diagnostic.contest.reason,'travel-pressure');
    assert.equal(flag.my,undefined);assert(p.diagnostic.evadingMask);
});
test('preformed group travel respects plain terrain and releases when its exits are blocked',()=>{
    const w=world();travellingWorld(w);w.spacing.terrainAt=()=>1;let p=plan(w);
    assert.equal(p.state.contest.mode,'travel');assert(p.state.contest.ids.every(id=>p.moves.get(id)===null));
    for(let n=0;n<3;n++){supply(w,p);p=plan(w,p.state);}
    assert.equal(p.diagnostic.contest.reason,'stalled');assert.equal(p.state.contest.phase,'cooldown');
});
test('preformed group selection supports mirrored coordinates and renamed actors',()=>{
    const w=world();travellingWorld(w);
    for(const p of [...w.creeps,...w.flags])Object.assign(p,{x:99-p.x,y:99-p.y});
    for(const c of w.creeps)c.id='other-'+c.id;w.distinct();const p=planFlagRaid(w,null,context(w));
    assert.equal(p.state.contest.mode,'travel');assert(p.state.contest.ids.every(id=>id.startsWith('other-')));
    const group=p.state.contest.ids.map(id=>w.myCreeps.find(c=>c.id===id));
    for(let mask=0;mask<16;mask++){
        const positions=group.map((c,i)=>mask&(1<<i)?p.moves.get(c.id)??c:c);
        for(const gun of positions.slice(1))assert(range(gun,positions[0])<=3);
    }
});
test('preformed group quiet recruitment remains within 27 assessments without an extra search',()=>{
    const w=world(),army=w.myCreeps.filter(c=>!c.id.startsWith('scout'));
    army.forEach((c,i)=>{c.body=[{type:'move',hits:100},...Array.from({length:6},()=>({type:i<9?'heal':'ranged_attack',hits:100}))];
        c.hits=c.hitsMax=700;Object.assign(c,{x:12+i%4,y:12+Math.floor(i/4)});});
    // All three objectives must fit the optimistic arrival budget to assess
    // every healer/objective pair; keep the exact maximum-work assertion.
    Object.assign(w.flags.find(f=>f.id==='north'),{x:50,y:20});
    Object.assign(w.flags.find(f=>f.id==='south'),{x:20,y:50});
    w.distinct();const p=plan(w);assert.equal(p.diagnostic.contest.work.assessments,27);
    assert.equal(p.state.contest.mode,'travel');assert(p.diagnostic.work.queries<=2);assertIndependentSupport(w,p);
});
test('preformed group is not fabricated when fewer than three healthy nearby ranged units exist',()=>{
    const w=world();travellingWorld(w);const guns=w.myCreeps.filter(c=>has(c,'ranged_attack'));
    for(const c of guns.slice(2))c.hits=1;
    const p=plan(w);assert.equal(p.state.contest,null);assert(w.myCreeps.filter(c=>p.moves.get(c.id)).length>=6);
    assert.equal(p.state.phase,'active');
});

// Declared plain-terrain journey: 48 supplied steps, no engine or replay input.
function deadlineWorld(w,{distance=48}={}){
    const group=contestWorld(w);
    w.flags.forEach(f=>f.my=true);
    Object.assign(group.flag,{x:41+distance,my:undefined});
    Object.assign(group.foe,{x:96,y:95});w.distinct();return group;
}
function atTravelDeadline(w){
    let p=plan(w);const ids=[...p.state.contest.ids];
    while(w.tick<48){assert.deepEqual(p.state.contest.ids,ids);assertIndependentSupport(w,p);supply(w,p);p=plan(w,p.state);}
    supply(w,p);return p;
}
test('capture defense holds an actual deadline arrival once, then retains a fixed observed-ownership budget',()=>{
    const w=world(),{flag}=deadlineWorld(w),previous=atTravelDeadline(w),ids=[...previous.state.contest.ids];
    assert.equal(w.tick,49);assert(ids.some(id=>range(w.actor(id),flag)===0));
    let p=plan(w,previous.state);assert.equal(p.diagnostic.contest.phase,'capture-pending');
    assert(ids.every(id=>p.moves.get(id)===null));assert.equal(p.state.contest.defenseStarted,null);
    assert.equal(p.state.contest.arrivalWait,49);assertIndependentSupport(w,p);
    supply(w,p,{capture:true});p=plan(w,p.state);assert.equal(w.tick,50);
    assert.equal(p.state.contest.defenseStarted,50);assert.equal(p.state.contest.arrivalWait,null);
    assert.equal(p.diagnostic.contest.deadline,98);assert.equal(p.diagnostic.contest.budget,'defense');
    while(w.tick<97){assert.deepEqual(p.state.contest.ids,ids);assert.equal(p.state.contest.started,1);
        assert.equal(p.state.contest.defenseStarted,50);assertIndependentSupport(w,p);supply(w,p);p=plan(w,p.state);}
    assert.equal(p.diagnostic.contest.phase,'guard');supply(w,p);p=plan(w,p.state);
    assert.equal(p.diagnostic.contest.reason,'defense-deadline');assert.equal(p.state.contest.phase,'cooldown');
});
test('capture defense cannot renew an unconfirmed capture or grant grace to a proposed arrival',()=>{
    for(const distance of [48,49]){
        const w=world();deadlineWorld(w,{distance});const previous=atTravelDeadline(w);let p=plan(w,previous.state);
        if(distance===48){assert.equal(p.diagnostic.contest.phase,'capture-pending');supply(w,p);p=plan(w,p.state);
            assert.equal(p.diagnostic.contest.reason,'capture-unconfirmed');}
        else assert.equal(p.diagnostic.contest.reason,'deadline');
        assert.equal(p.state.contest.phase,'cooldown');
    }
});
test('capture defense admits observed ownership on the exact deadline without a confirmation wait',()=>{
    const w=world(),{flag}=deadlineWorld(w),previous=atTravelDeadline(w);flag.my=true;
    const p=plan(w,previous.state);assert.equal(p.state.contest.defenseStarted,49);
    assert.equal(p.state.contest.arrivalWait,null);assert.equal(p.diagnostic.contest.deadline,97);
});
test('capture defense requires local supported arrival even when another raider already owns the flag',()=>{
    // Initially feasible, but two supplied non-arrivals consume the margin.
    // The distant ownership report must not extend the original clock.
    const w=world(),{flag}=deadlineWorld(w,{distance:50});let p=plan(w);supply(w,p);flag.my=true;
    while(w.tick<49){p=plan(w,p.state);assert.equal(p.state.contest.defenseStarted,null);
        assert.equal(p.state.contest.started,1);supply(w,p,{displace:w.tick!==12&&w.tick!==24});}
    p=plan(w,p.state);assert.equal(p.diagnostic.contest.reason,'deadline');
});
test('capture defense does not assume partial or unsuccessful final movement reaches the flag',()=>{
    const w=world();deadlineWorld(w);let p=plan(w);
    while(w.tick<48){supply(w,p);p=plan(w,p.state);}
    const healer=p.state.contest.ids[0],q=p.moves.get(healer);if(q)Object.assign(w.actor(healer),q);
    w.tick++;w.distinct();p=plan(w,p.state);assert.equal(p.diagnostic.contest.reason,'deadline');
});
for(const kind of ['injury','reinforcement','melee'])test(`capture defense preserves ${kind} release at arrival`,()=>{
    const w=world(),{flag,bows,foe}=deadlineWorld(w),previous=atTravelDeadline(w);
    if(kind==='injury')bows[0].hits=1;
    if(kind==='reinforcement')w.enemies.forEach((e,i)=>Object.assign(e,{x:90+i%4,y:44+Math.floor(i/4)}));
    if(kind==='melee'){foe.body=[{type:'move',hits:100},{type:'attack',hits:100}];Object.assign(foe,{x:flag.x+1,y:flag.y});}
    w.distinct();const p=plan(w,previous.state);assert.equal(p.diagnostic.contest.phase,'withdraw');
    assert.equal(p.diagnostic.contest.reason,kind==='injury'?'capability-or-health':kind==='reinforcement'?'unfavourable-strength':'melee-contact');
});
test('capture defense releases lost territory instead of resetting a capture clock',()=>{
    const w=world(),{flag}=deadlineWorld(w),previous=atTravelDeadline(w);flag.my=true;let p=plan(w,previous.state);
    assert.equal(p.state.contest.defenseStarted,49);supply(w,p);flag.my=false;p=plan(w,p.state);
    assert.equal(p.diagnostic.contest.reason,'territory-lost');supply(w,p);flag.my=true;p=plan(w,p.state);
    assert.equal(p.diagnostic.contest.phase,'cooldown');
});
test('capture defense rejects missing, contradictory and out-of-bound private timers',()=>{
    const w=world();deadlineWorld(w);const a=plan(w);supply(w,a);
    for(const alter of [s=>delete s.defenseStarted,s=>s.defenseStarted=NaN,s=>s.defenseStarted=2,
        s=>s.arrivalWait=1,s=>{s.arrivalWait=49;s.defenseStarted=1;}]){
        const state=structuredClone(a.state);alter(state.contest);assert.equal(plan(w,state).state.reason,'state-unavailable');
    }
});
test('capture defense real loop retains ownership and one movement pass through deadline handoff',async t=>{
    const w=await loopWorld(t),{flag}=deadlineWorld(w);let members;
    for(let tick=1;tick<=51;tick++){
        if(tick===50)flag.my=true;
        w.step(tick);const c=w.game.flagRaid.contest;
        if(tick===1)members=[...c.members];assert.deepEqual(c.members,members);
        if(tick===49)assert.equal(c.phase,'capture-pending');
        if(tick>=50){assert.equal(c.phase,'guard');assert.equal(c.deadline,98);assert.equal(c.budget,'defense');}
        assert(c.members.every(slot=>w.game.flagRaid.ownedMask&(1<<slot)));
        const rows=w.logs.filter(r=>r.type==='action-decision'&&r.channel==='movement');
        assert.equal(rows.length,14);assert(rows.every(validActionDecision));
        const destinations=rows.flatMap(r=>r.actions[0]?.target?[cell(r.actions[0].target)]:[]);
        assert.equal(new Set(destinations).size,destinations.length);
        for(const creep of w.myCreeps)assert(w.calls.filter(a=>a.id===creep.id&&a.method==='move').length<=1);
        const coverage=summarizeDiagnosticCoverage(w.logs.filter(r=>r.type==='game-state').map(JSON.stringify),
            w.logs.filter(r=>r.recordId).map(entry=>({entry,key:entry.recordId})));
        assert.deepEqual(coverage.completeTicks,[tick]);assert.deepEqual(coverage.gaps,[]);assert.deepEqual(coverage.correlationIssues,[]);
        for(const r of rows){const q=r.actions[0]?.target;if(q)Object.assign(w.actor(r.actorId),{x:q.x,y:q.y});}
    }
});
test('capture defense keeps its deadline through contact and still releases against reinforcements',()=>{
    const w=world(),{flag,foe}=deadlineWorld(w,{distance:6});let p=plan(w);
    while(p.state.contest.defenseStarted===null){supply(w,p,{capture:true});p=plan(w,p.state);assert(w.tick<20);}
    const start=p.state.contest.defenseStarted;assert.equal(p.state.contest.mode,'travel');supply(w,p);
    foe.body=[{type:'move',hits:100},{type:'ranged_attack',hits:100}];Object.assign(foe,{x:flag.x+5,y:flag.y});w.distinct();
    p=plan(w,p.state);assert.equal(p.state.contest.mode,'contest');assert.equal(p.state.contest.defenseStarted,start);
    assert.equal(p.diagnostic.contest.deadline,start+48);assertIndependentSupport(w,p);supply(w,p);
    w.enemies.forEach((e,i)=>Object.assign(e,{x:flag.x+5+i%4,y:flag.y+2+Math.floor(i/4)}));w.distinct();
    p=plan(w,p.state);assert.equal(p.diagnostic.contest.reason,'unfavourable-strength');
});
test('capture defense validates retained confirmation and defense bounds before doing route work',()=>{
    const w=world(),{flag}=deadlineWorld(w);let p=plan(w,atTravelDeadline(w).state);supply(w,p);
    for(const alter of [s=>s.arrivalWait++,s=>s.arrivalWait=null,s=>s.owner='own']){
        const state=structuredClone(p.state);alter(state.contest);const q=plan(w,state);
        assert.equal(q.state.reason,'state-unavailable');assert.equal(q.diagnostic.work.queries,0);
    }
    flag.my=true;p=plan(w,p.state);assert.equal(p.state.contest.defenseStarted,50);supply(w,p);
    for(const alter of [s=>s.defenseStarted=51,s=>s.defenseStarted=1,s=>s.arrivalWait=49,s=>s.owner='enemy']){
        const state=structuredClone(p.state);alter(state.contest);const q=plan(w,state);
        assert.equal(q.state.reason,'state-unavailable');assert.equal(q.diagnostic.work.queries,0);
    }
});

// Generated defense-pressure regressions; declared observations, not a match replay.
function settledDefense(w,mirror=false){
    const {flag,foe}=deadlineWorld(w,{distance:6});
    // Keep a clear healer lane so this fixture isolates pressure, not congestion.
    Object.assign(w.actor('medic'),{x:42,y:40});
    if(mirror)for(const c of [...w.creeps,...w.flags])Object.assign(c,{x:99-c.x,y:99-c.y});
    w.distinct();let p=plan(w);
    // Declare a remote capture while the pinned group is still travelling.
    // Guard destinations can then settle at range3 rather than all on the flag.
    supply(w,p);flag.my=true;p=plan(w,p.state);
    while(p.state.contest.defenseStarted===null||p.state.contest.ids.some(id=>p.moves.get(id))){
        supply(w,p,{capture:true});p=plan(w,p.state);assert(w.tick<20);
    }
    const ids=[...p.state.contest.ids],guns=ids.slice(1).map(id=>w.actor(id));
    const edge=guns.reduce((a,b)=>(mirror?b.x>a.x:b.x<a.x)?b:a);
    return {w,flag,foe,p,ids,edge,outward:mirror?1:-1};
}
function approachObservation(f,gap,ranged=1){
    f.foe.body=[{type:'move',hits:100},...Array.from({length:ranged},()=>({type:'ranged_attack',hits:100}))];
    Object.assign(f.foe,{x:f.edge.x+f.outward*gap,y:f.edge.y});f.w.distinct();
}
for(const mirror of [false,true])test(`defense contact handoff retains favourable local defenders with mirrored=${mirror}`,t=>{
    const f=settledDefense(world(),mirror),{w,flag,ids}=f,start=f.p.state.contest.defenseStarted;
    supply(w,f.p);approachObservation(f,12);let p=plan(w,f.p.state);
    assert.equal(p.state.contest.mode,'travel');assert.equal(p.diagnostic.contest.budget,'defense');
    assert.equal(p.diagnostic.contest.deadline,start+48);assertIndependentSupport(w,p);
    assert(ids.every(id=>p.moves.get(id)===null));assert.equal(range(f.edge,f.foe)-4,8);
    supply(w,p);approachObservation(f,11);const flagRange=range(f.foe,flag);
    assert(flagRange>6);assert.equal(range(f.edge,f.foe)-4,7);
    const q=plan(w,p.state);assert.equal(q.state.contest.mode,'contest');
    assert.equal(q.diagnostic.contest.phase,'guard');assert.equal(q.diagnostic.contest.deadline,start+48);
    assert(ids.every(id=>!(q.diagnostic.evadingMask&(1<<w.creeps.indexOf(w.actor(id))))));
    assert(ids.every(id=>q.moves.get(id)===null));assertIndependentSupport(w,q);
    assert.equal(q.diagnostic.work.queries,0);assert.equal(q.moves.size,14);
    t.diagnostic(JSON.stringify({mirror,flagRange,memberMargin:7,defenseDeadline:start+48,handoffTick:w.tick}));
});
test('defense contact strength screen includes approaching weapons before admitting a handoff',()=>{
    const f=settledDefense(world()),{w,flag}=f;supply(w,f.p);approachObservation(f,12,30);
    assert(range(f.foe,flag)>12);assert(f.ids.every(id=>range(w.actor(id),f.foe)>6));
    // Reserve strength stays visible during a quiet hold; it still vetoes contact.
    const hold=plan(w,f.p.state);assert.equal(hold.diagnostic.contest.reason,'quiet-defense');
    assert.equal(hold.state.contest.mode,'travel');assert(f.ids.every(id=>hold.moves.get(id)===null));
    assert(hold.diagnostic.contest.strength[1]>hold.diagnostic.contest.strength[0]);
    supply(w,hold);approachObservation(f,11,30);
    const p=plan(w,hold.state);assert.equal(p.diagnostic.contest.reason,'unfavourable-strength');
    assert.equal(p.state.contest.phase,'cooldown');
});
test('raid merge preserves quiet holds beside a healthy outsider and releases if it needs healing',()=>{
    const f=settledDefense(world()),{w}=f;supply(w,f.p);approachObservation(f,12,30);
    const healer=w.actor(f.ids[0]);
    const outsider=w.myCreeps.find(c=>!f.ids.includes(c.id)&&c.body.some(p=>p.type==='attack'));
    const position=[-1,0,1].flatMap(dx=>[-1,0,1].map(dy=>({x:healer.x+dx,y:healer.y+dy})))
        .find(p=>!w.creeps.some(c=>cell(c)===cell(p))&&range(p,f.foe)-4>=8);
    assert(position);Object.assign(outsider,position);w.distinct();
    // Supply an alternate generated prior observation with this outsider
    // already stationary here; do not claim an uncommanded teleport occurred.
    const previous=structuredClone(f.p.state);
    Object.assign(previous.frame.find(c=>c.id===outsider.id),position);
    previous.proposed.find(c=>c.id===outsider.id).next=null;
    const hold=plan(w,previous);assert.equal(hold.diagnostic.contest.reason,'quiet-defense');
    assert(f.ids.every(id=>hold.moves.has(id)&&hold.moves.get(id)===null));
    assert.equal(hold.state.contest.defenseStarted,f.p.state.contest.defenseStarted);
    outsider.hits--;const released=plan(w,previous);
    assert.equal(released.diagnostic.contest.reason,'unfavourable-strength');
    assert.equal(released.state.contest.phase,'cooldown');
});
test('quiet defense real loop owns four holds then yields to unsafe-pressure escape',async t=>{
    const w=await loopWorld(t),{flag,foe}=deadlineWorld(w,{distance:6});let ids,edge,deadline,held=false,released=false;
    // Start outsiders far from the quartet; subsequent positions come only
    // from emitted movement decisions, preserving displacement validation.
    w.myCreeps.filter(c=>!['medic','bow1','bow2','guardR2'].includes(c.id))
        .forEach((c,i)=>Object.assign(c,{x:70+i%4,y:70+Math.floor(i/4)}));w.distinct();
    for(let tick=1;tick<=24;tick++){
        if(edge){
            foe.body=[{type:'move',hits:100},...Array.from({length:30},()=>({type:'ranged_attack',hits:100}))];
            Object.assign(foe,{x:edge.x-(held?11:12),y:edge.y});w.distinct();
        }
        w.step(tick);const c=w.game.flagRaid.contest;
        const rows=w.logs.filter(r=>r.type==='action-decision'&&r.channel==='movement');
        assert.equal(rows.length,14);assert(rows.every(validActionDecision));
        assert(!w.calls.some(a=>a.method==='moveTo'));
        for(const actor of w.myCreeps)assert(w.calls.filter(a=>a.id===actor.id&&a.method==='move').length<=1);
        if(edge&&!held){
            assert.equal(c.reason,'quiet-defense');assert.equal(c.deadline,deadline);
            assert(ids.every(id=>rows.find(r=>r.actorId===id).actions.length===0));
            assert(!w.calls.some(a=>ids.includes(a.id)&&a.method==='move'));held=true;
        }else if(edge&&held){
            assert.equal(c.reason,'unfavourable-strength');assert(w.game.flagRaid.evadingMask);
            assert(w.calls.some(a=>ids.includes(a.id)&&a.method==='move'));released=true;break;
        }
        if(!edge&&c.budget==='defense'){
            ids=c.members.map(slot=>w.spacing.creeps[slot].id);deadline=c.deadline;
            if(ids.every(id=>rows.find(r=>r.actorId===id).actions.length===0))
                edge=ids.map(id=>w.actor(id)).reduce((a,b)=>b.x<a.x?b:a);
        }
        for(const row of rows){const q=row.actions[0]?.target;if(q)Object.assign(w.actor(row.actorId),{x:q.x,y:q.y});}
        if(w.myCreeps.some(u=>cell(u)===cell(flag)))flag.my=true;
    }
    assert(held&&released);
});
test('defense handoff boundary near-guard control admits favourable contact without resetting defense',()=>{
    const f=settledDefense(world()),{w,flag,foe}=f;supply(w,f.p);
    foe.body=[{type:'move',hits:100},{type:'ranged_attack',hits:100}];Object.assign(foe,{x:flag.x+6,y:flag.y});w.distinct();
    const p=plan(w,f.p.state);assert.equal(p.state.contest.mode,'contest');assert.equal(p.diagnostic.contest.phase,'engage');
    assert.equal(p.state.contest.defenseStarted,f.p.state.contest.defenseStarted);assert.deepEqual(p.state.contest.ids,f.ids);
    assertIndependentSupport(w,p);assert.equal(p.diagnostic.work.queries,0);
});
test('defense handoff boundary near-guard control still rejects overwhelming strength',()=>{
    const f=settledDefense(world()),{w,flag,foe}=f;supply(w,f.p);
    foe.body=[{type:'move',hits:100},...Array.from({length:30},()=>({type:'ranged_attack',hits:100}))];
    Object.assign(foe,{x:flag.x+6,y:flag.y});w.distinct();
    const p=plan(w,f.p.state);assert.equal(p.diagnostic.contest.reason,'unfavourable-strength');
    assert.equal(p.state.contest.phase,'cooldown');assert(p.diagnostic.evadingMask);
});
test('defense contact real loop hands off with complete owned movement diagnostics',async t=>{
    const w=await loopWorld(t),{flag,foe}=deadlineWorld(w,{distance:6});let ids,edge,deadline,handoff=false;
    for(let tick=1;tick<=20;tick++){
        if(edge){foe.body=[{type:'move',hits:100},{type:'ranged_attack',hits:100}];Object.assign(foe,{x:edge.x-11,y:edge.y});w.distinct();}
        w.step(tick);const c=w.game.flagRaid.contest;
        const rows=w.logs.filter(r=>r.type==='action-decision'&&r.channel==='movement');
        assert.equal(rows.length,14);assert(rows.every(validActionDecision));
        assert(!w.calls.some(a=>a.method==='moveTo'));
        for(const actor of w.myCreeps)assert(w.calls.filter(a=>a.id===actor.id&&a.method==='move').length<=1);
        const coverage=summarizeDiagnosticCoverage(w.logs.filter(r=>r.type==='game-state').map(JSON.stringify),
            w.logs.filter(r=>r.recordId).map(entry=>({entry,key:entry.recordId})));
        assert.deepEqual(coverage.completeTicks,[tick]);assert.deepEqual(coverage.gaps,[]);assert.deepEqual(coverage.correlationIssues,[]);
        if(edge){assert.equal(c.phase,'guard');assert.equal(c.budget,'defense');assert.equal(c.deadline,deadline);assert(range(foe,flag)>6);
            assert(ids.every(id=>!(w.game.flagRaid.evadingMask&(1<<w.spacing.creeps.indexOf(w.actor(id))))));handoff=true;break;}
        if(c.budget==='defense'){
            ids=c.members.map(slot=>w.spacing.creeps[slot].id);deadline=c.deadline;
            if(ids.every(id=>rows.find(r=>r.actorId===id).actions.length===0))
                edge=ids.slice(1).map(id=>w.actor(id)).reduce((a,b)=>b.x<a.x?b:a);
        }
        for(const row of rows){const q=row.actions[0]?.target;if(q)Object.assign(w.actor(row.actorId),{x:q.x,y:q.y});}
        if(w.myCreeps.some(u=>cell(u)===cell(flag)))flag.my=true;
    }
    assert(handoff,'real policy must reach defense and retain its supported group under favourable approaching pressure');
});

for(const kind of ['healer','reserve'])test(`defense contact rejects approaching force with nearby ${kind}`,()=>{
    const f=settledDefense(world()),{w}=f;supply(w,f.p);approachObservation(f,11,6);
    const alone=plan(w,f.p.state);assert.equal(alone.state.contest.mode,'contest');
    const ally=w.enemies.find(c=>c.id!==f.foe.id);
    ally.body=[{type:'move',hits:100},...Array.from({length:6},()=>({type:kind==='healer'?'heal':'ranged_attack',hits:100}))];
    Object.assign(ally,{x:f.foe.x+f.outward*3,y:f.foe.y});w.distinct();
    assert.equal(range(ally,f.foe),3);assert(f.ids.every(id=>range(w.actor(id),ally)>6));
    const p=plan(w,f.p.state);assert.equal(p.diagnostic.contest.reason,'unfavourable-strength');
    assert.equal(p.state.contest.phase,'cooldown');
});
test('defense contact holds against a favourable distant approach only until the original defense deadline',()=>{
    const f=settledDefense(world()),{w,ids}=f,deadline=f.p.diagnostic.contest.deadline;
    supply(w,f.p);approachObservation(f,11);let p=plan(w,f.p.state),holds=0;
    while(w.tick<deadline){
        assert.equal(p.state.contest.mode,'contest');assert.equal(p.diagnostic.contest.phase,'guard');
        assert.deepEqual(p.state.contest.ids,ids);assert.equal(p.diagnostic.contest.deadline,deadline);
        assert.equal(p.state.contest.started,f.p.state.contest.started);assert.equal(p.state.contest.stalls,0);
        assert(ids.every(id=>p.moves.get(id)===null));assertIndependentSupport(w,p);holds++;
        supply(w,p);p=plan(w,p.state);
    }
    assert(holds>3);assert.equal(p.diagnostic.contest.reason,'defense-deadline');
    assert.equal(p.state.contest.phase,'cooldown');assert.equal(p.state.contest.until,deadline+5);
});
test('defense contact still releases after three blocked contact observations',()=>{
    const f=settledDefense(world()),{w,flag,foe}=f;supply(w,f.p);approachObservation(f,11);
    let p=plan(w,f.p.state);assert.equal(p.state.contest.mode,'contest');
    Object.assign(foe,{x:flag.x+6,y:flag.y});w.distinct();
    for(let n=1;n<=3;n++){
        supply(w,p,{displace:false});p=plan(w,p.state,{terrainAt:()=>1});
        if(n<3){assert.equal(p.state.contest.stalls,n);assert.equal(p.diagnostic.contest.phase,'engage');assertIndependentSupport(w,p);}
    }
    assert.equal(p.diagnostic.contest.reason,'stalled');assert.equal(p.state.contest.phase,'cooldown');
});
for(const gap of [15,16])test(`defense contact assessment has a bounded member radius at gap ${gap}`,()=>{
    const f=settledDefense(world()),{w,flag}=f;supply(w,f.p);approachObservation(f,gap);
    assert(range(f.foe,flag)>12);const p=plan(w,f.p.state);
    assert.equal(p.state.contest.mode,'travel');assert.equal(p.diagnostic.contest.work.assessments,1);
    assert.equal(p.diagnostic.contest.strength[1]>0,gap===15);assertIndependentSupport(w,p);
});
test('defense contact handoff still releases on health loss and territory loss',()=>{
    for(const kind of ['health','territory']){
        const f=settledDefense(world()),{w,flag}=f;supply(w,f.p);approachObservation(f,11);
        let p=plan(w,f.p.state);assert.equal(p.state.contest.mode,'contest');supply(w,p);
        if(kind==='health')w.actor(f.ids[0]).hits=1;else flag.my=false;
        p=plan(w,p.state);assert.equal(p.diagnostic.contest.reason,kind==='health'?'capability-or-health':'territory-lost');
        assert.equal(p.state.contest.phase,'cooldown');
    }
});

// Invented 12-versus-13 territory split. Declared army fatigue isolates scout
// opportunity selection; these enemy positions and ownership are not a replay.
function recaptureWorld(w,mirror=false){
    const positions={centre:[50,50],north:[50,40],south:[50,60],east:[10,10],west:[10,20],near:[20,10],far:[20,20]};
    for(const f of w.flags)Object.assign(f,{x:positions[f.id][0],y:positions[f.id][1],my:f.scorePerTick===3});
    let i=0;for(const c of w.myCreeps){
        if(c.id.startsWith('scout'))Object.assign(c,{x:25,y:c.id==='scout1'?40:60,fatigue:0});
        else{Object.assign(c,{x:5+i%4,y:80+Math.floor(i/4),fatigue:1});i++;}
    }
    const initial=w.enemies.map((c,i)=>({c,x:50+i%3,y:48+Math.floor(i/3)}));
    if(mirror)for(const c of [...w.myCreeps,...w.flags])Object.assign(c,{x:99-c.x,y:99-c.y});
    const depart=offset=>{for(const {c,x,y}of initial)Object.assign(c,{x:mirror?99-x-offset:x+offset,y:mirror?99-y:y});w.distinct();};
    depart(0);return {w,depart,flags:w.flags.filter(f=>f.scorePerTick===4),scouts:['scout1','scout2'].map(id=>w.actor(id))};
}
const raidMargin=(w,p)=>Math.min(Infinity,...w.enemies.filter(c=>c.hits>0&&(has(c,'attack')||has(c,'ranged_attack')))
    .map(e=>range(p,e)-(has(e,'ranged_attack')?3:1)-(has(e,'move')?1:0)));
const incomeRates=w=>[true,false].map(my=>w.flags.filter(f=>f.my===my).reduce((n,f)=>n+f.scorePerTick,0));
test('recapture opportunity remains closed while the valuable flags are covered',()=>{
    const f=recaptureWorld(world()),{w,scouts}=f;
    Object.assign(f.flags[0],{y:45});Object.assign(f.flags[1],{y:55});w.distinct();let p=plan(w);
    for(let n=0;n<5;n++){
        assert.deepEqual(incomeRates(w),[12,13]);assert.equal(p.diagnostic.targets.length,0);
        assert.equal(p.diagnostic.work.queries,0);assert(scouts.every(c=>p.moves.get(c.id)===null));
        supply(w,p);p=plan(w,p.state);assert.equal(p.state.phase,'active');
    }
});
test('recapture opportunity uses safe prepositioning while the arrival race remains unproven',t=>{
    const f=recaptureWorld(world()),{w,scouts,flags}=f;f.depart(20);const p=plan(w);
    for(const c of scouts){
        const flag=flags.find(f=>f.y===c.y);assert(raidMargin(w,flag)>=3);
        for(let x=c.x;x<=flag.x;x++)assert(raidMargin(w,{x,y:c.y})>=3);
        assert(w.enemies.some(e=>has(e,'move')&&(has(e,'attack')||has(e,'ranged_attack'))&&
            range(flag,e)-(has(e,'ranged_attack')?3:1)-1<=range(c,flag)+2));
        assert(p.moves.get(c.id));assert(raidMargin(w,p.moves.get(c.id))>=8);
    }
    assert.equal(p.diagnostic.targets.length,2);assert.equal(p.diagnostic.work.queries,2);assert(p.diagnostic.prepositioningMask);
    t.diagnostic('Prepositioning is not capture admission; the arrival screen remains unproven.');
});
for(const mirror of [false,true])test(`recapture opportunity opens after sufficient departure with mirrored=${mirror}`,t=>{
    const f=recaptureWorld(world(),mirror),{w,scouts,flags}=f;let p=plan(w),queries=0;
    for(let n=1;n<=36;n++){
        supply(w,p);f.depart(n);p=plan(w,p.state);queries+=p.diagnostic.work.queries;
        for(const c of scouts)if(p.moves.get(c.id))assert(raidMargin(w,p.moves.get(c.id))>=3);
    }
    assert(scouts.every(c=>p.moves.get(c.id)||w.flags.some(f=>f.my!==true&&cell(f)===cell(c))));assert.equal(new Set(p.diagnostic.targets.map(([,slot])=>slot)).size,2);
    for(let n=0;n<40&&w.flags.some(f=>f.my!==true);n++){
        supply(w,p,{capture:true});p=plan(w,p.state);queries+=p.diagnostic.work.queries;
        assert.equal(p.state.phase,'active');
        for(const c of scouts)if(p.moves.get(c.id))assert(raidMargin(w,p.moves.get(c.id))>=3);
    }
    assert(flags.every(f=>f.my===true));assert.deepEqual(incomeRates(w),[25,0]);
    t.diagnostic(JSON.stringify({mirror,declaredCaptureTick:w.tick,queries,ownershipSupplied:true}));
});
test('recapture opportunity closes on reversal without consuming the cached route',()=>{
    const f=recaptureWorld(world()),{w,scouts}=f;f.depart(36);const p=plan(w);
    assert.equal(p.state.assignments.length,2);assert(scouts.every(c=>p.moves.get(c.id)));
    supply(w,p);f.depart(-16);const q=plan(w,p.state);
    assert.equal(q.state.phase,'active');assert.equal(q.state.assignments.length,0);
    assert.equal(q.diagnostic.work.queries,0);assert.equal(q.diagnostic.routes.length,0);
    assert(scouts.every(c=>q.moves.get(c.id)===null));assert.deepEqual(incomeRates(w),[12,13]);
});
test('recapture opportunity does not turn an arrival estimate into passage through a wall',()=>{
    const f=recaptureWorld(world()),{w,flags,scouts}=f;f.depart(36);w.spacing.terrainAt=p=>p.x===35?1:0;
    let p=plan(w),unavailable=0;
    for(let n=0;n<20;n++){
        unavailable+=p.diagnostic.routes.filter(([,code])=>code===1).length;
        for(const c of scouts)assert(c.x<35);
        supply(w,p,{capture:true});p=plan(w,p.state);assert.equal(p.state.phase,'active');
    }
    assert(unavailable>0);assert(flags.every(f=>f.my===false));assert.deepEqual(incomeRates(w),[12,13]);
});
test('recapture opportunity reaches the real loop without replacing the proposal policy',async t=>{
    const w=await loopWorld(t),f=recaptureWorld(w);let firstStep=null,finished=null;
    for(let tick=1;tick<=65;tick++){
        f.depart(tick<=5?0:tick<=10?20:36);w.step(tick);
        const rows=w.logs.filter(r=>r.type==='action-decision'&&r.channel==='movement');
        assert.equal(rows.length,14);assert(rows.every(validActionDecision));assert(!w.calls.some(a=>a.method==='moveTo'));
        for(const c of w.myCreeps)assert(w.calls.filter(a=>a.id===c.id&&a.method==='move').length<=1);
        const coverage=summarizeDiagnosticCoverage(w.logs.filter(r=>r.type==='game-state').map(JSON.stringify),
            w.logs.filter(r=>r.recordId).map(entry=>({entry,key:entry.recordId})));
        assert.deepEqual(coverage.completeTicks,[tick]);assert.deepEqual(coverage.gaps,[]);assert.deepEqual(coverage.correlationIssues,[]);
        for(const c of f.scouts){const q=rows.find(r=>r.actorId===c.id).actions[0]?.target;
            if(w.game.flagRaid.prepositioningMask&(1<<w.spacing.creeps.indexOf(c)))if(q)assert(raidMargin(w,q)>=8);
            if(q){firstStep??=tick;assert(raidMargin(w,q)>=3);}
        }
        if(w.flags.every(f=>f.my===true)){finished=tick;break;}
        for(const row of rows){const q=row.actions[0]?.target;if(q)Object.assign(w.actor(row.actorId),pos(q));}
        for(const flag of w.flags)if(f.scouts.some(c=>cell(c)===cell(flag)))flag.my=true;
        w.distinct();
    }
    assert.equal(firstStep,1);assert(finished);assert.deepEqual(incomeRates(w),[25,0]);
    t.diagnostic(JSON.stringify({firstStep,declaredCaptureObserved:finished,engineCapture:false}));
});

test('scout preposition approaches an unproven capture with the wider separation buffer',()=>{
    const f=recaptureWorld(world()),{w,scouts}=f;f.depart(20);const p=plan(w);
    assert.equal(p.diagnostic.prepositioningMask,scouts.reduce((m,c)=>m|(1<<w.creeps.indexOf(c)),0));
    assert.equal(p.diagnostic.work.queries,2);assert.equal(p.diagnostic.work.clones,2);
    for(const c of scouts){assert(p.moves.get(c.id));assert(raidMargin(w,c)>=8);assert(raidMargin(w,p.moves.get(c.id))>=8);}
    assert.deepEqual(incomeRates(w),[12,13]);
});
test('scout preposition switches to capture only after the unchanged arrival screen passes',t=>{
    const f=recaptureWorld(world()),{w,scouts}=f;f.depart(20);let p=plan(w),staged=0,captured=0;
    assert(p.moves.get(scouts[0].id));
    for(let n=0;n<70&&w.flags.some(f=>f.my!==true);n++){
        for(const [actorSlot,flagSlot]of p.diagnostic.targets){
            const c=w.creeps[actorSlot],flag=w.flags[flagSlot],stage=!!(p.diagnostic.prepositioningMask&(1<<actorSlot));
            const race=w.enemies.filter(e=>has(e,'move')&&(has(e,'attack')||has(e,'ranged_attack')))
                .every(e=>range(flag,e)-(has(e,'ranged_attack')?3:1)-1>range(c,flag)+2);
            assert.equal(stage,!race);
            if(stage){staged++;assert(raidMargin(w,c)>=8);if(p.moves.get(c.id))assert(raidMargin(w,p.moves.get(c.id))>=8);}
            else captured++;
        }
        supply(w,p,{capture:true});p=plan(w,p.state);assert.equal(p.state.phase,'active');
    }
    assert(staged>0);assert(captured>0);assert.deepEqual(incomeRates(w),[25,0]);
    t.diagnostic(JSON.stringify({staged,captureAdmitted:captured,declaredCaptureTick:w.tick,engineCapture:false}));
});
test('scout preposition yields an old approach to a newly admitted capture',()=>{
    const f=recaptureWorld(world()),{w}=f;f.depart(20);const a=plan(w);assert(a.diagnostic.prepositioningMask);
    supply(w,a);w.flags.find(f=>f.id==='east').my=false;const b=plan(w,a.state),c=w.actor('scout1');
    assert.equal(b.state.assignments.find(a=>a.actorId===c.id).targetId,'east');
    assert(!(b.diagnostic.prepositioningMask&(1<<w.creeps.indexOf(c))));assert(b.moves.get(c.id));
});
test('scout preposition rechecks the wider buffer before consuming a cached step',()=>{
    const f=recaptureWorld(world()),{w}=f;f.depart(20);const a=plan(w);supply(w,a);
    const c=w.actor('scout1'),next=a.state.assignments.find(a=>a.actorId===c.id).path[1];assert(next);
    const foe=w.enemies.find(e=>has(e,'ranged_attack'));Object.assign(foe,{x:c.x+12,y:c.y});w.distinct();
    assert(raidMargin(w,c)>=8);assert(raidMargin(w,next)<8);
    const b=plan(w,a.state),step=b.moves.get(c.id);
    assert(!step||raidMargin(w,step)>=8);assert(!step||cell(step)!==cell(next));assert.equal(b.state.phase,'active');
});
test('scout preposition shares one wide danger field with army travel at maximum enemy count',()=>{
    for(const armyTravels of [false,true]){
        const f=recaptureWorld(world()),{w}=f;f.depart(20);
        for(const e of w.enemies)e.body=[{type:'move',hits:100},{type:'ranged_attack',hits:100}];
        if(armyTravels)for(const c of w.myCreeps)c.fatigue=0;
        const p=plan(w);assert(p.diagnostic.prepositioningMask);assert.equal(p.diagnostic.work.queries,2);
        assert.equal(p.diagnostic.work.armyThreatCells,7406);assert.equal(p.diagnostic.work.threatCells,2366);
        assert.equal(p.diagnostic.work.clones,2);assert(p.diagnostic.work.matrixWrites<=10802);
        if(armyTravels)assert(p.diagnostic.work.fieldCells>0);
    }
});
test('scout preposition retains three-proposal backoff under non-displacement',()=>{
    const f=recaptureWorld(world()),{w}=f;f.depart(20);let p=plan(w);
    for(let n=0;n<3;n++){supply(w,p,{displace:false});p=plan(w,p.state);}
    assert(p.state.blocked.some(b=>b.actorId==='scout1'));assert.equal(p.moves.get('scout1'),null);
    assert(p.diagnostic.work.queries<=2);assert.equal(p.state.phase,'active');
});
test('scout preposition clears its intent mask and owns holds after a malformed report',()=>{
    const f=recaptureWorld(world()),{w}=f;f.depart(20);
    const p=plan(w,null,{search:()=>({path:[{x:100,y:0}],ops:1,incomplete:false})});
    assert.equal(p.state.phase,'finished');assert.equal(p.state.reason,'route-report-unavailable');
    assert.equal(p.diagnostic.prepositioningMask,undefined);assert.equal(p.diagnostic.targets.length,0);
    assert([...p.moves.values()].every(p=>p===null));assert.equal(p.diagnostic.work.queries,1);
});

// Invented dispersed recovery geometry; no replay terrain or path reconstruction.
function regroupWorld(w,{furthest=22}={}){
    const ids=['medic','bow1','bow2','guardR2'];
    w.myCreeps.filter(c=>!ids.includes(c.id)).forEach((c,i)=>Object.assign(c,{x:3+i,y:75}));
    for(const [id,x,y]of [['medic',30,30],['bow1',31,30],['bow2',48,30],['guardR2',30+furthest,31]])Object.assign(w.actor(id),{x,y});
    w.enemies.forEach((c,i)=>Object.assign(c,{x:90+i%4,y:85+Math.floor(i/4)}));
    w.flags.forEach(f=>f.my=true);const flag=w.flags.find(f=>f.id==='north');Object.assign(flag,{x:45,y:45,my:undefined});
    w.distinct();return {ids,flag,healer:w.actor('medic')};
}
function startRegroup(w){const first=plan(w);assert.equal(first.state.contest,null);supply(w,first,{displace:false});return plan(w,first.state);}
test('quiet regroup keeps opening recruitment small then assembles dispersed survivors without resetting travel',()=>{
    const w=world(),{ids,healer}=regroupWorld(w);let p=startRegroup(w);assert.equal(p.diagnostic.contest.phase,'assemble');
    assert.deepEqual(p.state.contest.ids,ids);assert.equal(p.moves.get(healer.id),null);const started=p.state.contest.started;
    for(let n=0;n<24&&p.diagnostic.contest.phase==='assemble';n++){
        assertIndependentSupport(w,p);assert.equal(p.state.contest.started,started);
        assert.equal(p.diagnostic.contest.deadline,started+48);supply(w,p);p=plan(w,p.state);
    }
    assert.equal(p.diagnostic.contest.phase,'travel');assert.deepEqual(p.state.contest.ids,ids);assertIndependentSupport(w,p);
});
test('quiet regroup admits distance24 but rejects distance25 without extending contact recruitment',()=>{
    for(const furthest of [24,25]){const w=world();regroupWorld(w,{furthest});const p=startRegroup(w);
        assert.equal(!!p.state.contest,furthest===24);if(p.state.contest)assert.equal(p.diagnostic.contest.phase,'assemble');}
    const w=world(),{flag}=regroupWorld(w);Object.assign(w.enemies.find(e=>has(e,'ranged_attack')),{x:flag.x,y:flag.y});w.distinct();const p=startRegroup(w);
    assert.equal(p.state.contest,null);assert.equal(p.diagnostic.contest.reason,'no-supported-advantage');
});
test('quiet regroup rejects unsafe or incapable distant recruits and ignores no threat to manufacture advantage',()=>{
    for(const kind of ['injury','lost-move','pressure','strong-flag-reserve']){
        const w=world(),{flag}=regroupWorld(w),c=w.actor('guardR2');
        if(kind==='injury')c.hits=1;
        if(kind==='lost-move')for(const part of c.body)if(part.type==='move')part.hits=0;
        if(kind==='pressure')Object.assign(w.enemies.find(e=>has(e,'ranged_attack')),{x:c.x+11,y:c.y});
        if(kind==='strong-flag-reserve')for(const [i,e]of w.enemies.entries())Object.assign(e,{x:flag.x+12,y:flag.y+i%4});
        // Only the reserve case needs distinct cells for all enemies.
        if(kind==='strong-flag-reserve')w.enemies.forEach((e,i)=>Object.assign(e,{x:flag.x+12+i%2,y:flag.y+Math.floor(i/2)}));
        w.distinct();const p=startRegroup(w);assert.equal(p.state.contest,null,kind);
    }
});
test('quiet regroup releases blocked assembly at the unchanged three-stall limit',()=>{
    const w=world();regroupWorld(w);w.spacing.terrainAt=()=>1;let p=startRegroup(w);assert.equal(p.diagnostic.contest.phase,'assemble');
    const started=p.state.contest.started;
    for(let n=0;n<3;n++){supply(w,p,{displace:false});p=plan(w,p.state);}
    assert.equal(w.tick,started+3);assert.equal(p.diagnostic.contest.reason,'stalled');assert.equal(p.state.contest.until,w.tick+5);
});
test('quiet regroup yields to fresh pressure then respects the entire cooldown before reacquiring',()=>{
    const w=world(),{healer}=regroupWorld(w);let p=startRegroup(w);assert.equal(p.diagnostic.contest.phase,'assemble');
    supply(w,p,{displace:false});const foe=w.enemies.find(e=>has(e,'ranged_attack'));Object.assign(foe,{x:healer.x+11,y:healer.y});w.distinct();
    p=plan(w,p.state);assert.equal(p.diagnostic.contest.phase,'withdraw');assert.equal(p.diagnostic.contest.reason,'travel-pressure');
    const until=p.state.contest.until;Object.assign(foe,{x:98,y:98});
    while(w.tick<until-1){supply(w,p,{displace:false});p=plan(w,p.state);assert.equal(p.diagnostic.contest.phase,'cooldown');}
    supply(w,p,{displace:false});p=plan(w,p.state);assert.equal(w.tick,until);assert.equal(p.diagnostic.contest.phase,'assemble');assert.equal(p.state.contest.started,until);
});
test('quiet regroup retains initial fatigue support and all independent outcomes once assembled',()=>{
    const w=world(),{healer}=regroupWorld(w);w.actor('bow2').fatigue=1;let p=startRegroup(w);
    assert.equal(p.diagnostic.contest.phase,'assemble');assert.equal(p.moves.get('bow2'),null);assert.equal(p.moves.get(healer.id),null);
    supply(w,p);w.actor('bow2').fatigue=0;p=plan(w,p.state);
    for(let n=0;n<25&&p.diagnostic.contest.phase==='assemble';n++){assertIndependentSupport(w,p);supply(w,p);p=plan(w,p.state);}
    assert.equal(p.diagnostic.contest.phase,'travel');assertIndependentSupport(w,p);
});
test('quiet regroup is mirrored and remains within the original native and group work ceilings',()=>{
    const w=world();regroupWorld(w);for(const c of [...w.creeps,...w.flags])Object.assign(c,{x:99-c.x,y:99-c.y});w.distinct();
    const p=startRegroup(w);assert.equal(p.diagnostic.contest.phase,'assemble');assert.equal(p.state.contest.ids.length,4);
    assert(p.diagnostic.contest.work.assessments<=27);assert(p.diagnostic.contest.work.neighbours<=32);assert(p.diagnostic.contest.work.supportPairs<=192);assert(p.diagnostic.work.queries<=2);
});
test('quiet regroup real loop uses the runtime policy after opening and emits exactly one owned movement decision per actor',async t=>{
    const w=await loopWorld(t);regroupWorld(w);w.step(1);assert.equal(w.game.flagRaid.contest.members,undefined);
    w.step(2);assert.equal(w.game.flagRaid.contest.phase,'assemble');assert.equal(w.game.flagRaid.contest.members.length,4);
    const decisions=w.logs.filter(r=>r.type==='action-decision'&&r.channel==='movement');assert.equal(decisions.length,14);
    assert.equal(new Set(decisions.map(r=>r.actorId)).size,14);assert(!w.calls.some(c=>c.method==='moveTo'));
    for(const c of w.myCreeps)assert(w.calls.filter(a=>a.id===c.id&&a.method==='move').length<=1);
    const coverage=summarizeDiagnosticCoverage(w.logs.filter(r=>r.type==='game-state').map(JSON.stringify),w.logs.filter(r=>r.recordId).map(entry=>({entry,key:entry.recordId})));
    assert.deepEqual(coverage.completeTicks,[2]);assert.deepEqual(coverage.correlationIssues,[]);
});
test('quiet regroup maximum dispersed recruitment still performs only27 assessments and two scout queries',()=>{
    const w=world(),army=w.myCreeps.filter(c=>!c.id.startsWith('scout'));
    // Keep all27 groups inside both arrival lower bounds while preserving
    // dispersed (>8) recruitment, so this still exercises the assessment ceiling.
    army.forEach((c,i)=>{c.body=[{type:'move',hits:100},...Array.from({length:6},()=>({type:i<9?'heal':'ranged_attack',hits:100}))];
        c.hits=c.hitsMax=700;Object.assign(c,{x:i<9?40+i%3:54,y:i<9?40+Math.floor(i/3):40+i-9});});
    w.distinct();const p=startRegroup(w);assert.equal(p.diagnostic.contest.phase,'assemble');
    assert.equal(p.diagnostic.contest.work.assessments,27);assert(p.diagnostic.contest.work.neighbours<=32);
    assert(p.diagnostic.contest.work.supportPairs<=192);assert(p.diagnostic.work.queries<=2);assert.equal(p.moves.size,14);
});

// Invented edge pocket and lateral corridor; not copied replay terrain/trajectories.
function edgeEscapeWorld(w,{turns=0,actor='bow1',margin=7,pocket=true}={}){
    const rotate=p=>{let {x,y}=p;for(let i=0;i<turns;i++)[x,y]=[99-y,x];return {x,y};};
    w.myCreeps.forEach((c,i)=>Object.assign(c,rotate({x:10+i,y:60})));
    w.enemies.forEach((c,i)=>{c.body=[{type:'move',hits:100}];Object.assign(c,rotate({x:10+i,y:80}));});
    const c=w.actor(actor),foe=w.enemies[0];Object.assign(c,rotate({x:95,y:14}));
    foe.body.push({type:'ranged_attack',hits:100});Object.assign(foe,rotate({x:95-margin-4,y:14}));
    w.flags.forEach(f=>f.my=true);
    const walls=new Set((pocket?[[95,12],[95,13],[96,12],[96,14],[96,15],[97,12],[97,13],[97,14]]:[]).map(([x,y])=>cell(rotate({x,y}))));
    w.spacing.terrainAt=p=>walls.has(cell(p))?1:0;w.distinct();return {c,foe,rotate,walls};
}
for(let turns=0;turns<4;turns++)test(`edge escape takes a non-worsening lateral corridor instead of a higher-margin pocket, rotation${turns}`,()=>{
    const w=world(),{c,foe,rotate}=edgeEscapeWorld(w,{turns});const p=plan(w);
    assert.deepEqual(p.moves.get(c.id),rotate({x:95,y:15}));assert.equal(range(p.moves.get(c.id),foe)-4,7);
    assert.equal(p.diagnostic.work.neighbours,8);assert.equal(p.diagnostic.work.queries,0);
    // A stationary-enemy certificate only: every supplied corridor hop is plain,
    // current-empty and nondecreasing in reach margin, ending away from the edge.
    const route=[];for(let y=15;y<=26;y++)route.push(rotate({x:95,y}));for(let x=94;x>=91;x--)route.push(rotate({x,y:26}));
    let from=c;for(const q of route){assert.equal(range(from,q),1);assert.equal(w.spacing.terrainAt(q),0);
        assert(!w.creeps.some(u=>u.hits>0&&cell(u)===cell(q)));assert(range(q,foe)>=range(from,foe));from=q;}
    assert(Math.min(from.x,from.y,99-from.x,99-from.y)>=8);
    // The rejected pocket has no non-worsening exit under this declared terrain.
    const trap=rotate({x:96,y:13});assert.equal(range(trap,foe)-4,8);
    const exits=[];for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)if(dx||dy){const q={x:trap.x+dx,y:trap.y+dy};
        if(q.x>=0&&q.y>=0&&q.x<100&&q.y<100&&w.spacing.terrainAt(q)===0&&range(q,foe)>=range(trap,foe))exits.push(q);}
    assert.deepEqual(exits,[]);
});
test('edge escape never trades away its minimum current threat margin to gain inward room',()=>{
    const w=world(),{c,foe}=edgeEscapeWorld(w);const p=plan(w);
    assert(range(p.moves.get(c.id),foe)>=range(c,foe));
    assert.equal(p.moves.get(c.id).x,95); // x94 would improve edge clearance but worsen margin.
});
test('edge escape keeps immediate-danger and scout separation priorities unchanged',()=>{
    for(const actor of ['bow1','scout1'])for(const margin of [0,1,2]){
        const w=world(),{c,rotate}=edgeEscapeWorld(w,{actor,margin});const p=plan(w);
        assert.deepEqual(p.moves.get(c.id),rotate({x:96,y:13}));
    }
});
test('edge escape blocks occupied, swamp and reserved destinations rather than assuming vacating',()=>{
    for(const kind of ['occupied','swamp','wall']){
        const w=world(),{c,walls}=edgeEscapeWorld(w);
        if(kind==='occupied')Object.assign(w.actor('guardM0'),{x:95,y:15});
        else w.spacing.terrainAt=p=>cell(p)==='95,15'?(kind==='swamp'?2:1):walls.has(cell(p))?1:0;
        w.distinct();const p=plan(w);assert.notDeepEqual(p.moves.get(c.id),{x:95,y:15});
    }
    const w=world();edgeEscapeWorld(w,{pocket:false});Object.assign(w.actor('bow2'),{x:95,y:16});w.distinct();
    const p=plan(w),steps=[...p.moves.values()].filter(Boolean);assert.equal(new Set(steps.map(cell)).size,steps.length);
});
test('edge escape preserves fatigue, destroyed MOVE, non-displacement and duplicate-tick guards',()=>{
    for(const kind of ['fatigue','move']){
        const w=world(),{c}=edgeEscapeWorld(w);if(kind==='fatigue')c.fatigue=1;else for(const part of c.body)if(part.type==='move')part.hits=0;
        assert.equal(plan(w).moves.get(c.id),null);
    }
    const w=world(),{c}=edgeEscapeWorld(w);let p=plan(w);const step=p.moves.get(c.id);supply(w,p,{displace:false});p=plan(w,p.state);
    assert.deepEqual(p.moves.get(c.id),step);const duplicate=plan(w,p.state);assert([...duplicate.moves.values()].every(q=>q===null));
    assert.equal(duplicate.diagnostic.work.neighbours,0);
});
test('edge escape real loop retains one movement pass and complete ownership diagnostics',async t=>{
    const w=await loopWorld(t),{c}=edgeEscapeWorld(w);w.step(1);
    const decisions=w.logs.filter(r=>r.type==='action-decision'&&r.channel==='movement');assert.equal(decisions.length,14);
    assert.deepEqual(pos(decisions.find(r=>r.actorId===c.id).actions[0].target),{x:95,y:15});
    assert.equal(w.calls.filter(r=>r.id===c.id&&r.method==='move').length,1);assert(!w.calls.some(r=>r.method==='moveTo'));
    assert.equal(w.game.flagRaid.work.queries,0);assert.equal(w.game.flagRaid.ownedMask,16383);
    const coverage=summarizeDiagnosticCoverage(w.logs.filter(r=>r.type==='game-state').map(JSON.stringify),w.logs.filter(r=>r.recordId).map(entry=>({entry,key:entry.recordId})));
    assert.deepEqual(coverage.completeTicks,[1]);assert.deepEqual(coverage.correlationIssues,[]);
});
test('edge escape reaches a safe flag through the lateral corridor with supplied displacement',()=>{
    for(const turns of [0,2]){
        const w=world(),{c,rotate}=edgeEscapeWorld(w,{turns});Object.assign(w.flags.find(f=>f.id==='north'),rotate({x:91,y:26}),{my:undefined});
        let previous=null,arrived=false;
        for(let n=0;n<20;n++){
            const p=plan(w,previous);assert.equal(p.state.phase,'active');supply(w,p,{capture:true});previous=p.state;
            if(cell(c)===cell(rotate({x:91,y:26}))){arrived=true;break;}
        }
        assert(arrived);assert.equal(w.flags.find(f=>f.id==='north').my,true);
    }
});
test('edge escape applies only inside the eight-cell edge band and at margin three or more',()=>{
    for(const [edge,margin,inward]of [[4,3,true],[4,2,false],[8,7,false]]){
        const w=world(),{c,foe,walls}=edgeEscapeWorld(w,{margin});const shift=4-edge;
        if(shift){c.x+=shift;foe.x+=shift;const shifted=new Set([...walls].map(k=>{const [x,y]=k.split(',').map(Number);return `${x+shift},${y}`;}));w.spacing.terrainAt=p=>shifted.has(cell(p))?1:0;}
        const p=plan(w);assert.deepEqual(p.moves.get(c.id),inward?{x:c.x,y:15}:{x:c.x+1,y:13});
    }
});
test('edge escape leaves an admitted near-boundary supported contest in control',()=>{
    const w=world();edgeEscapeWorld(w,{pocket:false});
    for(const [id,x,y]of [['medic',95,14],['bow1',94,13],['bow2',94,14],['guardR2',94,15]])Object.assign(w.actor(id),{x,y});
    Object.assign(w.flags.find(f=>f.id==='north'),{x:90,y:14,my:false});w.distinct();
    const p=plan(w);assert.equal(p.diagnostic.contest.phase,'engage');assertIndependentSupport(w,p);
    for(const id of p.state.contest.ids)assert.equal(p.diagnostic.evadingMask&(1<<w.creeps.findIndex(c=>c.id===id)),0);
});
test('edge escape maximum pressure retains112 neighbours and the original threat/terrain budgets',()=>{
    const w=world();w.flags.forEach(f=>f.my=true);
    w.myCreeps.filter(c=>!c.id.startsWith('scout')).forEach((c,i)=>Object.assign(c,{x:95,y:20+i}));
    for(const [i,id]of ['scout1','scout2'].entries())Object.assign(w.actor(id),{x:87,y:18+i});
    w.enemies.forEach((c,i)=>{Object.assign(c,{x:83+i%3,y:20+Math.floor(i/3)});c.body=[{type:'move',hits:100},{type:'ranged_attack',hits:100}];});
    w.spacing.terrainAt=()=>0;w.distinct();const p=plan(w);assert.equal(p.diagnostic.work.neighbours,112);
    assert.equal(p.diagnostic.work.queries,0);assert.equal(p.diagnostic.work.threatCells,2366);
    assert(p.diagnostic.work.threatChecks<=4096);assert(p.diagnostic.work.terrainReads<=10000);
    for(const [id,q]of p.moves)if(q){const margin=a=>Math.min(...w.enemies.map(e=>range(a,e)-4));assert(margin(q)>=margin(w.actor(id)));}
});

// Invented two-cell edge pocket; supplied displacement, not a replay or HP engine.
function edgeProgressWorld(w,{turns=0,actor='bow1',start=[97,3],next=[97,4],enemy=[90,3]}={}){
    const {c,foe,rotate}=edgeEscapeWorld(w,{turns,actor,pocket:false});
    Object.assign(c,rotate({x:start[0],y:start[1]}));Object.assign(foe,rotate({x:enemy[0],y:enemy[1]}));
    const open=new Set([start,next].map(([x,y])=>cell(rotate({x,y})))),zone=new Set();
    for(let x=94;x<100;x++)for(let y=0;y<9;y++)zone.add(cell(rotate({x,y})));
    w.spacing.terrainAt=p=>zone.has(cell(p))&&!open.has(cell(p))?1:0;w.distinct();return {c,foe,rotate,open};
}
for(let turns=0;turns<4;turns++)test(`edge progress holds after the inward step instead of reversing, rotation${turns}`,()=>{
    const w=world(),{c,rotate}=edgeProgressWorld(w,{turns});let p=plan(w);
    assert.deepEqual(p.moves.get(c.id),rotate({x:97,y:4}));supply(w,p);
    for(let n=0;n<20;n++){
        p=plan(w,p.state);assert.equal(p.state.phase,'active');assert.equal(p.moves.get(c.id),null);
        assert.equal(p.diagnostic.work.neighbours,8);assert.equal(p.diagnostic.work.queries,0);
        assert(p.diagnostic.evadingMask&(1<<w.creeps.indexOf(c)));supply(w,p);
    }
    assert.deepEqual(pos(c),rotate({x:97,y:4}));
});
test('edge progress permits an outward step when it strictly improves threat separation',()=>{
    const w=world(),{c,foe}=edgeProgressWorld(w,{start:[97,4],next:[98,4],enemy:[90,10]});
    const p=plan(w);assert.deepEqual(p.moves.get(c.id),{x:98,y:4});assert.equal(range(c,foe)-4,3);assert.equal(range(p.moves.get(c.id),foe)-4,4);
});
test('edge progress resumes when a fresh inward cell opens without caching the hold',()=>{
    const w=world(),{c,open}=edgeProgressWorld(w);let p=plan(w);supply(w,p);p=plan(w,p.state);
    assert.equal(p.moves.get(c.id),null);supply(w,p);open.add('97,5');p=plan(w,p.state);
    assert.deepEqual(p.moves.get(c.id),{x:97,y:5});assert.equal(p.diagnostic.work.queries,0);
});
test('edge progress releases its hold to immediate-danger escape on fresh enemy approach',()=>{
    const w=world(),{c,foe}=edgeProgressWorld(w);let p=plan(w);supply(w,p);p=plan(w,p.state);
    assert.equal(p.moves.get(c.id),null);supply(w,p);foe.x++;
    p=plan(w,p.state);assert.equal(range(c,foe)-4,2);assert.deepEqual(p.moves.get(c.id),{x:97,y:3});
});
test('edge progress does not block scout escape or a fatigue/lost-MOVE hold',()=>{
    const w=world(),{c}=edgeProgressWorld(w,{actor:'scout1',start:[97,4],next:[97,3],enemy:[91,3]});
    assert.deepEqual(plan(w).moves.get(c.id),{x:97,y:3});
    for(const kind of ['fatigue','move']){
        const w=world(),{c}=edgeProgressWorld(w);if(kind==='fatigue')c.fatigue=1;else for(const part of c.body)if(part.type==='move')part.hits=0;
        assert.equal(plan(w).moves.get(c.id),null);
    }
});
test('edge progress never moves inward by reducing margin and cannot assume occupancy vacates',()=>{
    const w=world(),{c,open}=edgeProgressWorld(w,{start:[97,4],next:[97,3]});open.add('96,4');
    // x96 gains edge clearance but loses one cell of reach margin.
    assert.equal(plan(w).moves.get(c.id),null);
    open.add('97,5');Object.assign(w.actor('guardM0'),{x:97,y:5});w.distinct();
    const p=plan(w);assert.equal(p.moves.get(c.id),null);
    assert(![...p.moves.values()].some(q=>q&&cell(q)===cell(c)));
});
test('edge progress preserves non-displacement retry, duplicate holds and conflicting-observation stop',()=>{
    const w=world(),{c}=edgeProgressWorld(w);let p=plan(w);supply(w,p,{displace:false});p=plan(w,p.state);
    assert.deepEqual(p.moves.get(c.id),{x:97,y:4});const duplicate=plan(w,p.state);
    assert([...duplicate.moves.values()].every(q=>q===null));assert.equal(duplicate.diagnostic.work.neighbours,0);
    c.hits--;assert.equal(plan(w,p.state).state.reason,'conflicting-duplicate');
});
test('edge progress real loop emits owned holds without fallback and resumes on fresh pressure',async t=>{
    const w=await loopWorld(t),{c,foe}=edgeProgressWorld(w);w.step(1);Object.assign(c,{x:97,y:4});w.step(2);
    const d=w.logs.find(r=>r.type==='action-decision'&&r.channel==='movement'&&r.actorId===c.id);
    assert.equal(d.reason,'flag-raid-route-hold');assert.equal(d.actions.length,0);
    assert(!w.calls.some(r=>r.id===c.id&&['move','moveTo'].includes(r.method)));
    assert.equal(w.game.flagRaid.ownedMask,16383);assert(w.game.flagRaid.evadingMask&(1<<w.game.creeps.findIndex(u=>u.id===c.id)));
    const coverage=summarizeDiagnosticCoverage(w.logs.filter(r=>r.type==='game-state').map(JSON.stringify),w.logs.filter(r=>r.recordId).map(entry=>({entry,key:entry.recordId})));
    assert.deepEqual(coverage.completeTicks,[2]);assert.deepEqual(coverage.correlationIssues,[]);
    foe.x++;w.step(3);assert.equal(w.calls.filter(r=>r.id===c.id&&r.method==='move').length,1);
    assert(!w.calls.some(r=>r.method==='moveTo'));
});
test('edge progress clears evasion when fresh enemy separation reaches the existing safety buffer',()=>{
    const w=world(),{c,foe}=edgeProgressWorld(w);let p=plan(w);supply(w,p);p=plan(w,p.state);
    assert.equal(p.moves.get(c.id),null);supply(w,p);foe.x=85;p=plan(w,p.state);
    assert.equal(range(c,foe)-4,8);assert.equal(p.diagnostic.evadingMask&(1<<w.creeps.indexOf(c)),0);
    assert.equal(p.state.phase,'active');assert.equal(p.state.reason,'waiting-safe');
});

// Generated territory-deficit controls. No retained map, trajectory or private
// state is reconstructed; vary one admission gate in otherwise safe geometry.
function recoveryAdmissionWorld(w,{healerX=20,gunGap=1,mirror=false}={}){
    const ids=['medic','bow1','bow2','guardR2'];
    w.myCreeps.filter(c=>!ids.includes(c.id)).forEach((c,i)=>Object.assign(c,{x:5+i,y:80,fatigue:0}));
    Object.assign(w.actor('medic'),{x:healerX,y:30});
    for(const [i,id]of ids.slice(1).entries())Object.assign(w.actor(id),{x:healerX-gunGap,y:29+i});
    const positions={centre:[70,70],north:[50,30],south:[70,50],east:[5,5],west:[5,15],near:[15,5],far:[15,15]};
    for(const f of w.flags)Object.assign(f,{x:positions[f.id][0],y:positions[f.id][1],my:f.scorePerTick===3});
    w.enemies.forEach((c,i)=>Object.assign(c,{x:70+i%4,y:70+Math.floor(i/4)}));
    const foe=w.enemies[0],other=w.enemies[1];Object.assign(foe,{x:50,y:30,body:[{type:'move',hits:100},{type:'ranged_attack',hits:100}]});
    Object.assign(other,{x:70,y:50,body:[{type:'move',hits:100},{type:'ranged_attack',hits:100}]});
    w.spacing.terrainAt=()=>0;
    if(mirror)for(const c of [...w.spacing.creeps,...w.flags])Object.assign(c,{x:99-c.x,y:99-c.y});
    w.distinct();return {ids,healer:w.actor('medic'),guns:ids.slice(1).map(id=>w.actor(id)),flag:w.flags.find(f=>f.id==='north'),foe};
}
for(const mirror of [false,true])test(`recovery admission keeps opening gates then stages healthy survivors after known losses, mirror=${mirror}`,()=>{
    const w=world();recoveryAdmissionWorld(w,{mirror});let p=plan(w);
    assert.equal(p.state.reason,'waiting-safe');assert.equal(p.diagnostic.contest.work.assessments,0);
    // Declared loss of two unrelated known actors after valid14-unit admission.
    supply(w,p);for(const id of ['guardM0','guardR0']){const c=w.actor(id);w.myCreeps.splice(w.myCreeps.indexOf(c),1);w.spacing.creeps.splice(w.spacing.creeps.indexOf(c),1);}
    for(let n=0;n<6;n++){
        p=plan(w,p.state);assert.equal(p.state.phase,'active');assert.equal(p.state.contest.mode,'stage');
        assert.equal(p.moves.size,12);assert([...p.moves.values()].some(Boolean));assert.deepEqual(incomeRates(w),[12,13]);
        assert.equal(p.diagnostic.contest.reason,'territory');assertIndependentSupport(w,p);
        assert.equal(p.diagnostic.work.queries,0);assert(w.myCreeps.every(c=>raidMargin(w,c)>=8));
        supply(w,p);
    }
});
test('recovery admission isolates the guarded-flag healer24 boundary from combat strength',()=>{
    for(const [healerX,expected]of [[25,false],[26,true]]){
        const w=world(),g=recoveryAdmissionWorld(w,{healerX});const p=plan(w);
        assert.equal(range(g.healer,g.flag),50-healerX);assert.equal(!!p.state.contest,expected);
        assert.equal(p.diagnostic.contest.work.assessments,expected?1:0);
        if(expected){assert.equal(p.diagnostic.contest.phase,'engage');assert.deepEqual(p.state.contest.ids,g.ids);assertIndependentSupport(w,p);}
    }
});
test('recovery admission keeps contact recruitment8 and stages safe distant guns after opening',()=>{
    for(const gap of [8,9]){
        const w=world(),g=recoveryAdmissionWorld(w,{healerX:26,gunGap:gap});let p=plan(w);supply(w,p,{displace:false});p=plan(w,p.state);
        assert(g.guns.every(c=>range(c,g.healer)===gap&&raidMargin(w,c)>=8));
        assert.equal(p.state.contest.mode,gap===8?'contest':'stage');assert(p.diagnostic.contest.work.assessments>0);
        assert.equal(p.diagnostic.contest.phase,'assemble');
    }
});
test('recovery admission opens quiet regrouping only after the target itself clears the threat buffer',()=>{
    for(const enemyX of [61,62]){
        const w=world(),g=recoveryAdmissionWorld(w,{healerX:26,gunGap:9});Object.assign(g.foe,{x:enemyX,y:30});w.distinct();
        let p=plan(w);supply(w,p,{displace:false});p=plan(w,p.state);
        assert.equal(raidMargin(w,g.flag),enemyX-54);
        assert.equal(p.state.contest.flagId,enemyX===62?'north':'south');
        assert.equal(p.state.contest.mode,enemyX===62?'travel':'stage');
        assert.equal(p.diagnostic.contest.phase,'assemble');
    }
});
test('recovery admission distinguishes strength rejection after assessment from earlier zero-work gates',()=>{
    const w=world(),g=recoveryAdmissionWorld(w,{healerX:26});
    g.foe.body=[{type:'move',hits:100},...Array.from({length:6},()=>({type:'ranged_attack',hits:100}))];
    const healer=w.enemies[2];Object.assign(healer,{x:50,y:31,body:[{type:'move',hits:100},...Array.from({length:6},()=>({type:'heal',hits:100}))]});
    w.distinct();const p=plan(w);assert.equal(p.state.contest,null);assert.equal(p.diagnostic.contest.work.assessments,1);
    assert.equal(p.diagnostic.contest.reason,'no-supported-advantage');assert([...p.moves.values()].every(q=>q===null));
});
test('recovery admission has a generated supported staging corridor outside the current target leash',t=>{
    const w=world(),g=recoveryAdmissionWorld(w);const initial=plan(w);assert.equal(initial.state.contest,null);
    // Feasibility only: the runtime does NOT issue these supplied stages. The
    // healer moves first; guns wait for observed vacancy instead of assuming it.
    for(let n=0;n<6;n++)for(const movers of [[g.healer.id],g.ids.slice(1)]){
        const moves=new Map(g.ids.map(id=>{const c=w.actor(id);return [id,movers.includes(id)?{x:c.x+1,y:c.y}:null];}));
        const steps=[...moves.values()].filter(Boolean);assert.equal(new Set(steps.map(cell)).size,steps.length);
        for(const q of steps){assert(!w.creeps.some(c=>cell(c)===cell(q)));assert.equal(w.spacing.terrainAt(q),0);assert(raidMargin(w,q)>=8);}
        assertIndependentSupport(w,{state:{contest:{ids:g.ids}},moves});for(const[id,q]of moves)if(q)Object.assign(w.actor(id),q);
    }
    assert.equal(range(g.healer,g.flag),24);w.tick=1;const eligible=plan(w);assert.equal(eligible.diagnostic.contest.phase,'engage');
    t.diagnostic('Twelve independently checked static stages gain six cells to the admission boundary; not runtime-issued movement, capture or dynamic safety.');
});
test('recovery admission real loop emits opening owned holds with complete closures before any route query',async t=>{
    const w=await loopWorld(t);recoveryAdmissionWorld(w);
    for(const tick of [1]){
        w.step(tick);assert.equal(w.game.flagRaid.reason,'waiting-safe');assert.equal(w.game.flagRaid.contest.work.assessments,0);
        assert.equal(w.game.flagRaid.work.queries,0);assert.equal(w.game.flagRaid.ownedMask,16383);
        const d=w.logs.filter(z=>z.type==='action-decision'&&z.channel==='movement');assert.equal(d.length,14);
        assert(d.every(z=>z.reason==='flag-raid-route-hold'&&!z.actions.length));assert(!w.calls.some(z=>['move','moveTo'].includes(z.method)));
        const coverage=summarizeDiagnosticCoverage(w.logs.filter(r=>r.type==='game-state').map(JSON.stringify),w.logs.filter(r=>r.recordId).map(entry=>({entry,key:entry.recordId})));
        assert.deepEqual(coverage.completeTicks,[tick]);assert.deepEqual(coverage.correlationIssues,[]);
    }
});

function startQuietStaging(w){const p=plan(w);assert.equal(p.state.contest,null);supply(w,p,{displace:false});return plan(w,p.state);}
for(const mirror of [false,true])test(`quiet staging approaches a guarded flag before contact admission, mirror=${mirror}`,()=>{
    const w=world(),g=recoveryAdmissionWorld(w,{mirror});let p=startQuietStaging(w);assert.equal(p.state.contest.mode,'stage');
    assert.equal(p.diagnostic.contest.work.neighbours,32);
    const started=p.state.contest.started;let steps=0;
    for(let n=0;n<30&&p.state.contest.mode==='stage';n++){
        assert.equal(p.diagnostic.contest.phase,'travel');assertIndependentSupport(w,p);
        for(const id of g.ids){const q=p.moves.get(id);if(q){assert(raidMargin(w,q)>=8);steps++;}}
        assert.equal(p.diagnostic.work.queries,0);assert.equal(p.state.contest.started,started);
        supply(w,p);p=plan(w,p.state);assert.equal(p.state.phase,'active');
    }
    assert(steps>0);assert.equal(p.state.contest.mode,'contest');assert.equal(p.state.contest.started,started);
    assert(range(g.healer,g.flag)<=24);assert(g.guns.every(c=>range(c,g.healer)<=3));assertIndependentSupport(w,p);
});
test('quiet staging recruits at24 but not25 and assembles before contact without resetting its deadline',()=>{
    for(const gap of [24,25]){
        const w=world(),g=recoveryAdmissionWorld(w,{healerX:35,gunGap:gap});let p=startQuietStaging(w);
        if(gap===25){assert.equal(p.state.contest,null);continue;}
        assert.equal(p.state.contest.mode,'stage');assert.equal(p.diagnostic.contest.phase,'assemble');const started=p.state.contest.started;
        for(let n=0;n<30&&p.state.contest.mode==='stage';n++){
            assert.equal(p.diagnostic.contest.deadline,started+48);assert.equal(p.moves.get(g.healer.id),null);
            for(const id of g.ids){const q=p.moves.get(id);if(q)assert(raidMargin(w,q)>=8);}
            supply(w,p);p=plan(w,p.state);
        }
        assert.equal(p.state.contest.mode,'contest');assert(g.guns.every(c=>range(c,g.healer)<=3));assert.equal(p.state.contest.started,started);
    }
});
test('quiet staging keeps opening, no-deficit and unsafe dispersed recruitment closed',()=>{
    for(const kind of ['opening','income','pressure','health','move']){
        const w=world(),g=recoveryAdmissionWorld(w);
        if(kind==='income'){w.flags.find(f=>f.id==='centre').my=true;}
        if(kind==='pressure')Object.assign(g.foe,{x:g.healer.x+11,y:g.healer.y});
        if(kind==='health')g.guns[0].hits=1;
        if(kind==='move')for(const part of g.guns[0].body)if(part.type==='move')part.hits=0;
        w.distinct();let p=plan(w);assert.equal(p.state.contest,null,kind);
        if(kind!=='opening'){supply(w,p,{displace:false});p=plan(w,p.state);assert.equal(p.state.contest,null,kind);}
    }
});
test('quiet staging skips a strong target and refuses admission when all guarded targets are too strong',()=>{
    const w=world(),g=recoveryAdmissionWorld(w);g.foe.body=[{type:'move',hits:100},...Array.from({length:6},()=>({type:'ranged_attack',hits:100}))];
    Object.assign(w.enemies[2],{x:50,y:31,body:[{type:'move',hits:100},...Array.from({length:6},()=>({type:'heal',hits:100}))]});
    w.distinct();const alternative=startQuietStaging(w);assert.equal(alternative.state.contest.flagId,'south');assert.equal(alternative.state.contest.mode,'stage');
    w.tick=1;w.enemies[1].body=structuredClone(g.foe.body);
    Object.assign(w.enemies[3],{x:70,y:51,body:structuredClone(w.enemies[2].body)});w.distinct();
    const p=startQuietStaging(w);assert.equal(p.state.contest,null);assert(p.diagnostic.contest.work.assessments>0);
});
test('quiet staging yields on fresh pressure and preserves the full cooldown',()=>{
    const w=world(),g=recoveryAdmissionWorld(w);let p=startQuietStaging(w);assert.equal(p.state.contest.mode,'stage');
    supply(w,p,{displace:false});Object.assign(g.foe,{x:g.healer.x+11,y:g.healer.y});w.distinct();p=plan(w,p.state);
    assert.equal(p.diagnostic.contest.reason,'travel-pressure');const until=p.state.contest.until;Object.assign(g.foe,{x:g.flag.x,y:g.flag.y});
    while(w.tick<until-1){supply(w,p,{displace:false});p=plan(w,p.state);assert.equal(p.diagnostic.contest.phase,'cooldown');}
    supply(w,p,{displace:false});p=plan(w,p.state);assert.equal(p.state.contest.mode,'stage');assert.equal(p.state.contest.started,until);
});
test('quiet staging releases on three stalls and respects48 ticks despite supplied enemy-HP progress',()=>{
    for(const progress of [false,true]){
        const w=world(),g=recoveryAdmissionWorld(w,{healerX:26,gunGap:9});let p=startQuietStaging(w);assert.equal(p.state.contest.mode,'stage');
        const started=w.tick,limit=progress?48:3;
        for(let n=0;n<limit;n++){supply(w,p,{displace:false});if(progress)g.foe.hits--;p=plan(w,p.state);}
        assert.equal(w.tick,started+limit);assert.equal(p.diagnostic.contest.reason,progress?'deadline':'stalled');
        assert.equal(p.state.contest.phase,'cooldown');assert.equal(p.state.contest.until,w.tick+5);
    }
});
test('quiet staging retains support under partial displacement and never assumes vacancy',()=>{
    const w=world(),g=recoveryAdmissionWorld(w);let p=startQuietStaging(w);assert.equal(p.state.contest.mode,'stage');assertIndependentSupport(w,p);
    const q=p.moves.get(g.healer.id);assert(q);Object.assign(g.healer,q);w.tick++;w.distinct();p=plan(w,p.state);
    assert.equal(p.state.contest.mode,'stage');assertIndependentSupport(w,p);
    const duplicate=plan(w,p.state);assert([...duplicate.moves.values()].every(q=>q===null));assert.equal(duplicate.diagnostic.work.neighbours,0);
});
test('quiet staging releases to quiet travel if a guard departs without renewing the episode',()=>{
    const w=world(),g=recoveryAdmissionWorld(w);let p=startQuietStaging(w);const started=p.state.contest.started;
    supply(w,p);Object.assign(g.foe,{x:70,y:30});w.distinct();p=plan(w,p.state);
    assert.equal(p.state.contest.mode,'travel');assert.equal(p.state.contest.started,started);assert.equal(p.diagnostic.contest.deadline,started+48);
});
test('quiet staging rejects malformed private lifecycle fields',()=>{
    const w=world();recoveryAdmissionWorld(w);const p=startQuietStaging(w);assert.equal(p.state.contest.mode,'stage');supply(w,p,{displace:false});
    for(const change of [s=>s.mode='unknown',s=>s.started=1,s=>s.defenseStarted=s.started,s=>s.arrivalWait=s.started+48]){
        const bad=structuredClone(p.state);change(bad.contest);assert.equal(plan(w,bad).state.reason,'state-unavailable');
    }
});
test('quiet staging real loop reaches the production policy and emits supported movement once per actor',async t=>{
    const w=await loopWorld(t),g=recoveryAdmissionWorld(w);w.step(1);assert.equal(w.game.flagRaid.contest.members,undefined);w.step(2);
    assert.equal(w.game.flagRaid.contest.phase,'travel');assert.equal(w.game.flagRaid.contest.members.length,4);
    assert.equal(w.game.flagRaid.work.queries,0);assert.equal(w.game.flagRaid.ownedMask,16383);
    const d=w.logs.filter(r=>r.type==='action-decision'&&r.channel==='movement');assert.equal(d.length,14);
    assert(w.calls.some(c=>c.method==='move'&&g.ids.includes(c.id)));assert(!w.calls.some(c=>c.method==='moveTo'));
    for(const id of g.ids)assert(w.calls.filter(c=>c.method==='move'&&c.id===id).length<=1);
    const coverage=summarizeDiagnosticCoverage(w.logs.filter(r=>r.type==='game-state').map(JSON.stringify),w.logs.filter(r=>r.recordId).map(entry=>({entry,key:entry.recordId})));
    assert.deepEqual(coverage.completeTicks,[2]);assert.deepEqual(coverage.correlationIssues,[]);
});
test('quiet staging maximum recruitment stays within27 assessments and adds no native queries',()=>{
    const w=world();recoveryAdmissionWorld(w);const army=w.myCreeps.filter(c=>!c.id.startsWith('scout'));
    army.forEach((c,i)=>{c.body=[{type:'move',hits:100},...Array.from({length:6},()=>({type:i<9?'heal':'ranged_attack',hits:100}))];
        c.hits=c.hitsMax=700;Object.assign(c,{x:i<9?10+i%3:30,y:i<9?30+Math.floor(i/3):30+i-9});});
    w.flags.filter(f=>f.scorePerTick>=4).forEach((f,i)=>Object.assign(f,{x:60,y:30+i*2}));
    Object.assign(w.enemies[0],{x:60,y:32});Object.assign(w.enemies[1],{x:75,y:60});w.distinct();
    const p=startQuietStaging(w);assert.equal(p.state.contest.mode,'stage');assert.equal(p.diagnostic.contest.phase,'assemble');
    assert.equal(p.diagnostic.contest.work.assessments,27);assert.equal(p.diagnostic.work.queries,0);assert.equal(p.moves.size,14);
});
test('quiet staging rechecks strength and health before contact handoff',()=>{
    for(const kind of ['strength','health']){
        const w=world(),g=recoveryAdmissionWorld(w);let p=startQuietStaging(w);
        for(let n=0;n<20&&range(g.healer,g.flag)>24;n++){
            supply(w,p);if(range(g.healer,g.flag)>24)p=plan(w,p.state);
        }
        assert.equal(range(g.healer,g.flag),24);assert.equal(p.state.contest.mode,'stage');
        if(kind==='strength')w.enemies.slice(2,8).forEach((c,i)=>Object.assign(c,{x:50+i%3,y:31+Math.floor(i/3)}));
        else g.guns[0].hits=1;
        w.distinct();p=plan(w,p.state);assert.equal(p.state.contest.phase,'cooldown');
        assert.equal(p.diagnostic.contest.reason,kind==='strength'?'unfavourable-strength':'capability-or-health');
    }
});

// Generated withdrawal controls, not a replay reconstruction or damage simulation.
function withdrawalWorld(w,mirrored=false){
    const g=contestWorld(w);Object.assign(g.flag,{x:50,y:40});Object.assign(g.foe,{x:50,y:40});
    g.bows.forEach((c,i)=>Object.assign(c,{x:43,y:39+i}));
    const reinforcement=w.enemies.find(c=>c!==g.foe&&has(c,'ranged_attack'));
    if(mirrored)for(const c of [...w.creeps,...w.flags])Object.assign(c,{x:99-c.x,y:99-c.y});
    w.distinct();return {...g,reinforcement,ids:[g.healer.id,...g.bows.map(c=>c.id)],direction:mirrored?1:-1};
}
function withdrawWithReinforcement(w,g){
    const admitted=plan(w);assert.equal(admitted.state.contest.phase,'active');
    assert.deepEqual(new Set(admitted.state.contest.ids),new Set(g.ids));
    g.previous=admitted.state;supply(w,admitted,{displace:false});
    Object.assign(g.reinforcement,{x:g.foe.x,y:g.foe.y+(g.direction===-1?2:-2)});w.distinct();
    const released=plan(w,admitted.state);assert.equal(released.diagnostic.contest.reason,'unfavourable-strength');
    assert.equal(released.state.contest.phase,'cooldown');assert.equal(released.state.contest.until,w.tick+5);return released;
}
function independentWithdrawal(w,g){
    const previous=structuredClone(g.previous);previous.contest={phase:'cooldown',until:w.tick+4};
    return plan(w,previous);
}
for(const mirrored of [false,true])test(`supported withdrawal owns quiet member holds against ordinary travel mirrored=${mirrored}`,()=>{
    const w=world(),g=withdrawalWorld(w,mirrored),quiet=g.bows[0];
    Object.assign(quiet,mirrored?{x:61,y:60}:{x:38,y:39});w.distinct();
    const admitted=plan(w);assert.equal(admitted.state.contest.phase,'active');
    supply(w,admitted,{displace:false});
    Object.assign(g.reinforcement,{x:g.foe.x,y:g.foe.y+(mirrored?-2:2)});
    w.flags.find(f=>f.id==='east').my=false;w.distinct();
    const p=plan(w,admitted.state);
    assert.equal(p.diagnostic.contest.withdrawal,'supported');
    assert.equal(raidMargin(w,quiet),8);
    assert.equal(p.state.contest.until,w.tick+5);
    assert.equal(p.moves.get(quiet.id),null,'quiet withdrawal hold must survive ordinary flag travel');
    assert(p.diagnostic.armyTargets.every(([slot])=>!g.ids.includes(w.creeps[slot].id)));
    assert.deepEqual(withdrawalSupportFailures(w,g.ids,p.moves),[]);
    assertWithdrawalSteps(w,g.ids,p.moves);
    const released=structuredClone(p.state);delete released.contest.ids;
    supply(w,p,{displace:false});
    const continued=plan(w,p.state),independent=plan(w,released);
    assert.equal(continued.diagnostic.contest.withdrawal,'supported');
    assert.equal(continued.state.contest.until,p.state.contest.until);
    assert.equal(continued.moves.get(quiet.id),null);
    assert(independent.moves.get(quiet.id),'released member has an ordinary travel step');
});
function withdrawalSupportFailures(w,ids,moves){
    const failures=[];
    for(let mask=0;mask<16;mask++){
        const ps=ids.map((id,i)=>mask&(1<<i)?moves.get(id)??w.actor(id):w.actor(id));
        if(ps.slice(1).some(c=>range(c,ps[0])>3))failures.push(mask);
    }
    return failures;
}
function assertWithdrawalSteps(w,ids,moves){
    const reserved=new Set();
    for(const id of ids){const c=w.actor(id),q=moves.get(id);if(!q)continue;
        assert(!c.fatigue&&has(c,'move'));assert.equal(range(c,q),1);
        assert(q.x>=0&&q.y>=0&&q.x<100&&q.y<100);assert.equal(w.spacing.terrainAt(q),0);
        assert(!w.creeps.some(c=>c.hits>0&&cell(c)===cell(q)));assert(!reserved.has(cell(q)));reserved.add(cell(q));
        assert(raidMargin(w,q)>=raidMargin(w,c));
    }
}
for(const mirrored of [false,true])test(`withdrawal comparison independent cooldown escape loses partial-outcome support mirrored=${mirrored}`,t=>{
    const w=world(),g=withdrawalWorld(w,mirrored);withdrawWithReinforcement(w,g);const p=independentWithdrawal(w,g);
    assertWithdrawalSteps(w,g.ids,p.moves);
    assert(g.ids.every(id=>p.moves.get(id)));assert(g.ids.every(id=>raidMargin(w,p.moves.get(id))>raidMargin(w,w.actor(id))));
    const failures=withdrawalSupportFailures(w,g.ids,p.moves);assert(failures.length>0);
    assert(failures.includes(1),'healer-only displacement breaks support');
    assert(!failures.includes(15),'all-displaced success alone hides the broken certificate');
    t.diagnostic(JSON.stringify({unsupportedMasks:failures,engineDisplacement:false}));
});
for(const mirrored of [false,true])test(`withdrawal comparison staged retreat preserves all16 outcomes mirrored=${mirrored}`,()=>{
    const w=world(),g=withdrawalWorld(w,mirrored);withdrawWithReinforcement(w,g);const baseline=independentWithdrawal(w,g);
    // Explicit candidate steps only: this is not a replacement proposal policy.
    for(let cycle=0;cycle<2;cycle++){
        const gunsFirst=new Map(g.ids.map(id=>[id,id===g.healer.id?null:{x:w.actor(id).x+g.direction,y:w.actor(id).y}]));
        assertWithdrawalSteps(w,g.ids,gunsFirst);assert.deepEqual(withdrawalSupportFailures(w,g.ids,gunsFirst),[]);
        for(const c of g.bows)assert(raidMargin(w,gunsFirst.get(c.id))>raidMargin(w,c));
        if(cycle===0)assert(raidMargin(w,baseline.moves.get(g.healer.id))>raidMargin(w,g.healer),'holding sacrifices healer separation progress');
        for(const[id,q]of gunsFirst)if(q)Object.assign(w.actor(id),q);
        const healerNext=new Map([[g.healer.id,{x:g.healer.x+g.direction,y:g.healer.y}]]);
        assertWithdrawalSteps(w,g.ids,healerNext);assert.deepEqual(withdrawalSupportFailures(w,g.ids,healerNext),[]);
        Object.assign(g.healer,healerNext.get(g.healer.id));w.distinct();
    }
    // These supplied positions were never fed back as observations of runtime commands.
});
test('withdrawal comparison strict cohesion can obstruct the only immediate healer escape',()=>{
    const w=world(),g=withdrawalWorld(w);const a=plan(w);supply(w,a,{displace:false});
    Object.assign(g.foe,{x:40,y:44});Object.assign(g.reinforcement,{x:45,y:44});
    const exit={x:39,y:39};w.spacing.terrainAt=p=>cell(p)===cell(exit)?0:1;w.distinct();
    const p=plan(w,a.state);assert.equal(p.diagnostic.contest.phase,'withdraw');assert.equal(raidMargin(w,g.healer),0);
    assert.deepEqual(p.moves.get(g.healer.id),exit);assert(raidMargin(w,exit)>raidMargin(w,g.healer));
    assertWithdrawalSteps(w,g.ids,p.moves);assert(withdrawalSupportFailures(w,g.ids,p.moves).includes(1));
    assert(g.bows.every(c=>p.moves.get(c.id)===null),'blocked guns cannot follow');
});
test('withdrawal comparison blocked or fatigued members invalidate the supplied staged step',()=>{
    for(const kind of ['terrain','occupancy','fatigue','no-move']){
        const w=world(),g=withdrawalWorld(w),gun=g.bows[0],q={x:gun.x-1,y:gun.y};
        if(kind==='terrain')w.spacing.terrainAt=p=>cell(p)===cell(q)?1:0;
        if(kind==='occupancy')Object.assign(w.actor('scout1'),q);
        if(kind==='fatigue')gun.fatigue=1;
        if(kind==='no-move')gun.body.filter(p=>p.type==='move').forEach(p=>p.hits=0);
        assert.throws(()=>assertWithdrawalSteps(w,g.ids,new Map([[gun.id,q]])),assert.AssertionError);
    }
});
test('withdrawal comparison actual loop withdraws without duplicate movement and retains bounded support',async t=>{
    const w=await loopWorld(t),g=withdrawalWorld(w);w.step(1);
    Object.assign(g.reinforcement,{x:50,y:42});w.distinct();w.step(2);
    assert.equal(w.game.flagRaid.contest.phase,'withdraw');assert.equal(w.game.flagRaid.contest.reason,'unfavourable-strength');
    assert.equal(w.game.flagRaid.ownedMask,16383);
    assert.equal(w.logs.filter(r=>r.type==='action-decision'&&r.channel==='movement').length,14);
    assert(!w.calls.some(c=>c.method==='moveTo'));for(const id of g.ids)assert(w.calls.filter(c=>c.method==='move'&&c.id===id).length<=1);
    assert.equal(w.game.flagRaid.contest.withdrawal,'supported');
    w.step(3);assert.equal(w.game.flagRaid.contest.phase,'cooldown');assert.equal(w.game.flagRaid.contest.members.length,4);
    assert.equal(w.game.flagRaid.contest.withdrawal,'supported');
    const coverage=summarizeDiagnosticCoverage(w.logs.filter(r=>r.type==='game-state').map(JSON.stringify),w.logs.filter(r=>r.recordId).map(entry=>({entry,key:entry.recordId})));
    assert.deepEqual(coverage.completeTicks,[3]);assert.deepEqual(coverage.correlationIssues,[]);
});
test('supported withdrawal quiet hold reaches the executor without an ordinary travel command',async t=>{
    const w=await loopWorld(t),g=withdrawalWorld(w),quiet=g.bows[0];
    Object.assign(quiet,{x:38,y:39});w.distinct();w.step(1);
    Object.assign(g.reinforcement,{x:50,y:42});w.flags.find(f=>f.id==='east').my=false;w.distinct();
    for(const tick of [2,3]){
        w.step(tick);
        const raid=w.game.flagRaid;
        assert.equal(raid.contest.withdrawal,'supported');assert.equal(raid.contest.withdrawalUntil,7);
        assert(!raid.armyTargets.some(([slot])=>raid.contest.members.includes(slot)));
        assert(!w.calls.some(c=>c.id===quiet.id&&(c.method==='move'||c.method==='moveTo')));
        const decisions=w.logs.filter(r=>r.type==='action-decision'&&r.channel==='movement');
        assert.equal(decisions.length,14);assert.equal(decisions.filter(r=>r.actorId===quiet.id).length,1);
        for(const id of g.ids)assert(w.calls.filter(c=>c.method==='move'&&c.id===id).length<=1);
        assert(w.calls.some(c=>g.ids.includes(c.id)&&c.method==='move'),'threatened members still escape');
    }
});

for(const mirrored of [false,true])test(`supported withdrawal keeps buffered escape support mirrored=${mirrored}`,()=>{
    const w=world(),g=withdrawalWorld(w,mirrored),p=withdrawWithReinforcement(w,g);
    assert.equal(p.diagnostic.contest.withdrawal,'supported');
    assert.deepEqual(p.state.contest.ids,g.ids);assert.deepEqual(withdrawalSupportFailures(w,g.ids,p.moves),[]);
    assertWithdrawalSteps(w,g.ids,p.moves);assert.equal(p.moves.get(g.healer.id),null);assert(g.bows.every(c=>p.moves.get(c.id)));
    assert.equal(p.diagnostic.contest.work.withdrawalSubsets,16);assert.equal(p.diagnostic.contest.work.supportPairs,192);
    assert.equal(p.diagnostic.contest.work.neighbours,0);
});
test('supported withdrawal rejects malformed retained cooldown IDs before route work',()=>{
    const w=world(),g=withdrawalWorld(w),p=withdrawWithReinforcement(w,g);supply(w,p,{displace:false});
    for(const ids of [[],g.ids.slice(1),[...g.ids.slice(0,3),g.ids[0]],[...g.ids.slice(0,3),'unknown'],Array(4),'not-an-array']){
        const bad=structuredClone(p.state);bad.contest.ids=ids;
        const result=plan(w,bad);assert.equal(result.state.reason,'state-unavailable');assert.equal(result.diagnostic.work.queries,0);
    }
});
test('supported withdrawal retains the original five-tick cooldown without renewing on non-displacement',()=>{
    const w=world(),g=withdrawalWorld(w);let p=withdrawWithReinforcement(w,g);const until=p.state.contest.until;
    while(w.tick<until){
        assert.equal(p.state.contest.until,until);assert.equal(p.diagnostic.contest.withdrawal,'supported');
        assert.deepEqual(withdrawalSupportFailures(w,g.ids,p.moves),[]);supply(w,p,{displace:false});p=plan(w,p.state);
    }
    assert.equal(w.tick,until);assert.notEqual(p.state.contest?.phase,'cooldown');assert.equal(p.diagnostic.contest.withdrawal,undefined);
});
test('supported withdrawal revalidates all16 independent displacement outcomes without extending its deadline',()=>{
    for(let mask=0;mask<16;mask++){
        const w=world(),g=withdrawalWorld(w),p=withdrawWithReinforcement(w,g),until=p.state.contest.until;
        const previous=structuredClone(p.state);
        for(let i=0;i<g.ids.length;i++){const id=g.ids[i],q=p.moves.get(id);if(q&&(mask&(1<<i)))Object.assign(w.actor(id),q);}
        w.tick++;w.distinct();const next=plan(w,p.state);assert.deepEqual(p.state,previous);
        assert.equal(next.state.contest.until,until);assert.equal(next.diagnostic.contest.withdrawal,'supported');
        assert.deepEqual(withdrawalSupportFailures(w,g.ids,next.moves),[]);assertWithdrawalSteps(w,g.ids,next.moves);
        const duplicate=plan(w,next.state);assert([...duplicate.moves.values()].every(q=>q===null));assert.equal(duplicate.diagnostic.work.neighbours,0);
    }
});
test('supported withdrawal immediately yields below the buffer and never reacquires during that cooldown',()=>{
    for(const x of [47,48,49]){
        const w=world(),g=withdrawalWorld(w);let p=withdrawWithReinforcement(w,g);const until=p.state.contest.until;
        supply(w,p,{displace:false});Object.assign(g.foe,{x});Object.assign(g.reinforcement,{x});w.distinct();
        const prior=p.state,control=structuredClone(prior);delete control.contest.ids;
        p=plan(w,prior);const independent=plan(w,control);
        assert.equal(p.diagnostic.contest.withdrawal,undefined);assert.equal(p.state.contest.ids,undefined);
        assert.deepEqual([...p.moves],[...independent.moves]);assert.equal(p.state.contest.until,until);
        supply(w,p,{displace:false});Object.assign(g.foe,{x:50});Object.assign(g.reinforcement,{x:50});w.distinct();
        p=plan(w,p.state);assert.equal(p.diagnostic.contest.withdrawal,undefined);assert.equal(p.state.contest.until,until);
    }
});
test('supported withdrawal releases on capability health fatigue or member loss with exact independent fallback',()=>{
    for(const kind of ['injury','heal','ranged','move','fatigue','loss']){
        const w=world(),g=withdrawalWorld(w),p=withdrawWithReinforcement(w,g);supply(w,p,{displace:false});
        if(kind==='injury')g.healer.hits=1;
        if(kind==='heal')g.healer.body.filter(p=>p.type==='heal').forEach(p=>p.hits=0);
        if(kind==='ranged')g.bows[0].body.filter(p=>p.type==='ranged_attack').forEach(p=>p.hits=0);
        if(kind==='move')g.bows[0].body.filter(p=>p.type==='move').forEach(p=>p.hits=0);
        if(kind==='fatigue')g.healer.fatigue=1;
        if(kind==='loss')g.bows[0].hits=0;
        const control=structuredClone(p.state);delete control.contest.ids;
        const result=plan(w,p.state),independent=plan(w,control);
        assert.equal(result.state.contest.ids,undefined);assert.equal(result.diagnostic.contest.withdrawal,undefined);
        assert.deepEqual([...result.moves],[...independent.moves]);assert.equal(result.diagnostic.contest.work.withdrawalSubsets,0);
    }
});
test('supported withdrawal releases rather than owning an all-hold obstruction',()=>{
    const w=world(),g=withdrawalWorld(w),p=withdrawWithReinforcement(w,g);supply(w,p,{displace:false});
    w.spacing.terrainAt=()=>1;const blocked=plan(w,p.state);
    assert.equal(blocked.state.contest.ids,undefined);assert.equal(blocked.diagnostic.contest.withdrawal,undefined);
    assert(g.ids.every(id=>blocked.moves.get(id)===null));assert.equal(blocked.diagnostic.contest.work.withdrawalSubsets,16);
    assert.equal(blocked.diagnostic.contest.work.supportPairs,192);
});
test('supported withdrawal preserves every other actor escape and adds no neighbour scans or route queries',()=>{
    const w=world(),g=withdrawalWorld(w),p=withdrawWithReinforcement(w,g),independent=independentWithdrawal(w,g);
    for(const c of w.myCreeps.filter(c=>!g.ids.includes(c.id)))assert.deepEqual(p.moves.get(c.id),independent.moves.get(c.id));
    assert.equal(p.diagnostic.work.neighbours,independent.diagnostic.work.neighbours);
    assert.equal(p.diagnostic.work.queries,independent.diagnostic.work.queries);
    assert(p.diagnostic.work.threatChecks<=flagRaidLimits.threatChecks);
    assert.equal(p.diagnostic.contest.work.supportPairs,192);assert.equal(p.diagnostic.contest.work.withdrawalSubsets,16);
});
test('supported withdrawal releases to ordinary movement once every member has the quiet buffer',()=>{
    const w=world(),g=withdrawalWorld(w),p=withdrawWithReinforcement(w,g);supply(w,p,{displace:false});
    Object.assign(g.foe,{x:65});Object.assign(g.reinforcement,{x:65});w.distinct();
    const control=structuredClone(p.state);delete control.contest.ids;
    const result=plan(w,p.state);assert.equal(result.state.contest.ids,undefined);
    assert.deepEqual([...result.moves],[...plan(w,control).moves]);assert.equal(result.diagnostic.contest.work.withdrawalSubsets,0);
});
test('supported withdrawal maximum enemy observations preserve the existing work ceilings',()=>{
    const w=world(),g=withdrawalWorld(w);
    for(const c of w.enemies)c.body=[{type:'move',hits:100},...Array.from({length:6},()=>({type:'ranged_attack',hits:100}))];
    let p=withdrawWithReinforcement(w,g);supply(w,p,{displace:false});
    w.enemies.forEach((c,i)=>Object.assign(c,{x:50+i%4,y:34+2*Math.floor(i/4)}));w.distinct();
    p=plan(w,p.state);assert.equal(p.diagnostic.contest.withdrawal,'supported');
    assert.equal(p.diagnostic.work.threatCells,2366);assert.equal(p.diagnostic.contest.work.supportPairs,192);
    assert.equal(p.diagnostic.contest.work.withdrawalSubsets,16);assert.deepEqual(withdrawalSupportFailures(w,g.ids,p.moves),[]);
    assert(p.diagnostic.work.threatChecks<=4096);assert(p.diagnostic.work.neighbours<=112);assert(p.diagnostic.work.queries<=2);
});
test('supported withdrawal scout emergency reserves before group filtering',()=>{
    const w=world(),g=withdrawalWorld(w),scout=w.actor('scout1');Object.assign(scout,{x:43,y:37});w.distinct();
    let p=withdrawWithReinforcement(w,g);supply(w,p,{displace:false});
    const melee=w.enemies.find(c=>has(c,'attack'));Object.assign(melee,{x:44,y:34});w.distinct();
    const control=structuredClone(p.state);delete control.contest.ids;
    p=plan(w,p.state);const independent=plan(w,control);
    assert.equal(p.diagnostic.contest.withdrawal,'supported');assert(p.moves.get(scout.id));
    assert.deepEqual(p.moves.get(scout.id),independent.moves.get(scout.id));
    assert(g.ids.every(id=>!p.moves.get(id)||cell(p.moves.get(id))!==cell(p.moves.get(scout.id))));
    assert.deepEqual(withdrawalSupportFailures(w,g.ids,p.moves),[]);assertWithdrawalSteps(w,g.ids,p.moves);
});

// Invented safe-recruit control. Summary distances motivate the case; this is
// not the retained map, enemy layout or private rejection cause.
function safeRecruitWorld(w,{mirror=false}={}){
    const g=recoveryAdmissionWorld(w),pressured=g.guns[2],reserve=w.actor('guardR0');
    Object.assign(pressured,{x:40,y:30});Object.assign(reserve,{x:20,y:52});
    if(mirror)for(const c of [...w.creeps,...w.flags])Object.assign(c,{x:99-c.x,y:99-c.y});
    w.distinct();return {...g,pressured,reserve,expected:[g.healer.id,g.guns[0].id,g.guns[1].id,reserve.id]};
}
for(const mirror of [false,true])test(`safe recovery recruits skip a pressured nearer gun for a quiet reserve mirror=${mirror}`,()=>{
    const w=world(),g=safeRecruitWorld(w,{mirror});const p=startQuietStaging(w);
    assert.equal(range(g.pressured,g.healer),20);assert.equal(range(g.reserve,g.healer),22);
    assert(raidMargin(w,g.pressured)<8);assert(raidMargin(w,g.reserve)>=8);
    assert.equal(p.state.contest?.mode,'stage');assert.equal(p.diagnostic.contest.phase,'assemble');
    assert.deepEqual(p.state.contest.ids,g.expected);assert.equal(p.moves.get(g.healer.id),null);assert(p.moves.get(g.reserve.id));
    assert(g.expected.every(id=>raidMargin(w,w.actor(id))>=8));assert.equal(p.diagnostic.work.queries,0);
});
test('safe recovery recruits actual loop reaches the runtime selector and preserves individual escape',async t=>{
    const w=await loopWorld(t),g=safeRecruitWorld(w);w.step(1);w.step(2);
    const c=w.game.flagRaid.contest;assert.equal(c.phase,'assemble');
    assert.deepEqual(c.members.map(i=>w.game.creeps[i].id),g.expected);
    assert(w.calls.some(c=>c.method==='move'&&c.id===g.reserve.id));assert(w.calls.some(c=>c.method==='move'&&c.id===g.pressured.id));
    assert.equal(w.game.flagRaid.ownedMask,16383);assert(!w.calls.some(c=>c.method==='moveTo'));
    for(const c of w.myCreeps)assert(w.calls.filter(a=>a.method==='move'&&a.id===c.id).length<=1);
    const coverage=summarizeDiagnosticCoverage(w.logs.filter(r=>r.type==='game-state').map(JSON.stringify),w.logs.filter(r=>r.recordId).map(entry=>({entry,key:entry.recordId})));
    assert.deepEqual(coverage.completeTicks,[2]);assert.deepEqual(coverage.correlationIssues,[]);
});
test('safe recovery recruits assemble through observed steps and retain IDs through contact handoff',()=>{
    const w=world(),g=safeRecruitWorld(w);let p=startQuietStaging(w);const started=p.state.contest.started;let assembled=false;
    for(let n=0;n<40&&p.state.contest?.mode==='stage';n++){
        assert.deepEqual(p.state.contest.ids,g.expected);assert.equal(p.state.contest.started,started);
        assert.equal(p.diagnostic.contest.deadline,started+48);assertIndependentSupport(w,p);
        for(const id of g.expected){const q=p.moves.get(id);if(q)assert(raidMargin(w,q)>=8);}
        if(g.expected.slice(1).every(id=>range(w.actor(id),g.healer)<=3))assembled=true;
        supply(w,p);p=plan(w,p.state);
    }
    assert(assembled);assert.equal(p.state.contest.mode,'contest');assert.deepEqual(p.state.contest.ids,g.expected);
    assert.equal(p.state.contest.started,started);assertIndependentSupport(w,p);
});
test('safe recovery recruits preserve the exact24 radius and margin8 boundaries',()=>{
    for(const gap of [24,25]){
        const w=world(),g=safeRecruitWorld(w);g.reserve.y=g.healer.y+gap;w.distinct();const p=startQuietStaging(w);
        assert.equal(!!p.state.contest,gap===24);if(gap===24)assert(p.state.contest.ids.includes(g.reserve.id));
    }
    for(const enemyX of [51,52]){
        const w=world(),g=safeRecruitWorld(w);g.foe.x=enemyX;w.distinct();const p=startQuietStaging(w);
        assert.equal(raidMargin(w,g.pressured),enemyX-44);assert.equal(p.state.contest.ids.includes(g.pressured.id),enemyX===52);
        assert.equal(p.state.contest.ids.includes(g.reserve.id),enemyX===51);
    }
});
test('safe recovery recruits keep opening no-deficit and unhealthy reserve admission closed',()=>{
    for(const kind of ['opening','income','health','move','ranged']){
        const w=world(),g=safeRecruitWorld(w);
        if(kind==='income')w.flags.find(f=>f.id==='centre').my=true;
        if(kind==='health')g.reserve.hits=1;
        if(kind==='move'||kind==='ranged')g.reserve.body.filter(p=>p.type===(kind==='move'?'move':'ranged_attack')).forEach(p=>p.hits=0);
        let p=plan(w);assert.equal(p.state.contest,null,kind);
        if(kind!=='opening'){supply(w,p,{displace:false});p=plan(w,p.state);assert.equal(p.state.contest,null,kind);}
    }
});
test('safe recovery recruits still reject overwhelming guard strength after selecting safe actors',()=>{
    const w=world(),g=safeRecruitWorld(w);
    for(const [i,x,y]of [[0,50,30],[1,70,50]])Object.assign(w.enemies[i],{x,y,body:[{type:'move',hits:100},...Array.from({length:6},()=>({type:'ranged_attack',hits:100}))]});
    for(const [i,x,y]of [[2,50,31],[3,70,51]])Object.assign(w.enemies[i],{x,y,body:[{type:'move',hits:100},...Array.from({length:6},()=>({type:'heal',hits:100}))]});
    w.distinct();const p=startQuietStaging(w);assert.equal(p.state.contest,null);assert(p.diagnostic.contest.work.assessments>0);
    assert.equal(p.diagnostic.contest.reason,'no-supported-advantage');assert.equal(p.moves.get(g.reserve.id),null);
});
test('safe recovery recruits stay pinned on non-displacement and release on original stall limit',()=>{
    const w=world(),g=safeRecruitWorld(w);let p=startQuietStaging(w);const until=w.tick+3;
    while(w.tick<until){assert.deepEqual(p.state.contest.ids,g.expected);supply(w,p,{displace:false});p=plan(w,p.state);}
    assert.equal(p.diagnostic.contest.reason,'stalled');assert.equal(p.state.contest.phase,'cooldown');
});
test('safe recovery recruits release on fresh assembly pressure without replacing a pinned member',()=>{
    const w=world(),g=safeRecruitWorld(w);let p=startQuietStaging(w);supply(w,p,{displace:false});
    Object.assign(g.foe,{x:g.reserve.x+11,y:g.reserve.y});w.distinct();p=plan(w,p.state);
    assert.equal(p.diagnostic.contest.phase,'withdraw');assert.equal(p.diagnostic.contest.reason,'travel-pressure');
    assert.equal(p.state.contest.phase,'cooldown');assert.equal(p.diagnostic.contest.withdrawal,undefined);
});

// Generated strength controls, not the retained terrain or private match state.
// Three identical garrisons isolate force balance from target ranking/recruitment.
function recoveryStrengthWorld(w,{assembled=false,mirror=false}={}){
    const g=recoveryAdmissionWorld(w);
    for(const c of w.myCreeps)if(!g.ids.includes(c.id))c.hits=1;
    g.guns.forEach((c,i)=>Object.assign(c,{x:19+i,y:assembled?32:50}));
    const bodies=[['attack',8],['ranged_attack',6],['ranged_attack',6],['heal',6]];
    const guards=[];
    for(const [j,id]of ['north','south','centre'].entries()){
        const flag=w.flags.find(f=>f.id===id),group=w.enemies.slice(j*4,j*4+4);guards.push(group);
        group.forEach((c,i)=>{
            const [type,n]=bodies[i];c.body=[{type:'move',hits:100},...Array.from({length:n},()=>({type,hits:100}))];
            c.hits=c.hitsMax=c.body.length*100;Object.assign(c,{x:flag.x+i%2,y:flag.y+Math.floor(i/2)});
        });
    }
    w.enemies.slice(12).forEach((c,i)=>Object.assign(c,{x:90+i,y:90,body:[{type:'move',hits:100}],hits:100,hitsMax:100}));
    if(mirror)for(const c of [...w.creeps,...w.flags])Object.assign(c,{x:99-c.x,y:99-c.y});
    w.distinct();return {...g,guards};
}
function reduceRecoveryGuard(group,{ranged=6,heal=6}={}){
    group.forEach((c,i)=>{
        c.body=[{type:'move',hits:100},...Array.from({length:i===1?ranged:i===3?heal:0},()=>({type:i===1?'ranged_attack':'heal',hits:100}))];
        c.hits=c.hitsMax=c.body.length*100;
    });
}
for(const mirror of [false,true])test(`recovery strength full garrisons reject both dispersed and assembled safe groups mirror=${mirror}`,()=>{
    for(const assembled of [false,true]){
        const w=world(),g=recoveryStrengthWorld(w,{assembled,mirror}),p=startQuietStaging(w);
        assert.deepEqual(incomeRates(w),[12,13]);assert(g.ids.every(id=>raidMargin(w,w.actor(id))>=8));
        assert(g.guns.every(c=>range(c,g.healer)<=24));assert.equal(p.state.contest,null);
        assert.equal(p.diagnostic.contest.reason,'no-supported-advantage');assert.equal(p.diagnostic.contest.work.assessments,3);
        assert.equal(p.diagnostic.contest.work.neighbours,0);assert.equal(p.diagnostic.work.queries,0);
        // Independent contract arithmetic: strongest three full ranged units,
        // with both ranged penalties and enemy vulnerability, cannot beat a
        // melee+two-ranged+healer garrison (enemy healing is halved).
        assert(118.8 < 1.25*(360+36));
    }
});
test('recovery strength isolates owned ranged penalties at a ranged-plus-healer boundary',()=>{
    for(const penalties of [1,2]){
        const w=world(),g=recoveryStrengthWorld(w);reduceRecoveryGuard(g.guards[0]);
        // Counterfactual observation, not an available abandon-flag action.
        if(penalties===1)w.flags.find(f=>f.id==='near').my=undefined;
        const p=startQuietStaging(w);assert.equal(!!p.state.contest,penalties===1);
        if(penalties===1){assert.equal(p.state.contest.flagId,'north');assert.equal(p.state.contest.mode,'stage');
            assert(Math.abs(p.diagnostic.contest.strength[0]-158.4)<1e-9);assert.deepEqual(p.diagnostic.contest.strength.slice(1),[60,36]);assertIndependentSupport(w,p);}
        else assert.equal(p.diagnostic.contest.reason,'no-supported-advantage');
    }
});
test('recovery strength uses functioning enemy parts and rechecks restored opposition',()=>{
    const w=world(),g=recoveryStrengthWorld(w);reduceRecoveryGuard(g.guards[0]);
    let p=startQuietStaging(w);assert.equal(p.state.contest,null);
    const part=g.guards[0][1].body.find(p=>p.type==='ranged_attack');part.hits=0;g.guards[0][1].hits-=100;
    supply(w,p,{displace:false});p=plan(w,p.state);assert.equal(p.state.contest.flagId,'north');
    assert(Math.abs(p.diagnostic.contest.strength[0]-118.8)<1e-9);assert.deepEqual(p.diagnostic.contest.strength.slice(1),[50,36]);
    assertIndependentSupport(w,p);supply(w,p,{displace:false});part.hits=100;g.guards[0][1].hits+=100;
    p=plan(w,p.state);assert.equal(p.diagnostic.contest.reason,'unfavourable-strength');assert.equal(p.state.contest.until,w.tick+5);
});
test('recovery strength includes a reserve healer at12 and excludes it at13 from the objective',()=>{
    for(const distance of [12,13]){
        const w=world(),g=recoveryStrengthWorld(w);reduceRecoveryGuard(g.guards[0]);
        Object.assign(g.guards[0][3],{x:g.flag.x+distance,y:g.flag.y});w.distinct();
        const p=startQuietStaging(w);assert.equal(!!p.state.contest,distance===13);
        if(distance===13){assert.equal(p.state.contest.flagId,'north');assert.deepEqual(p.diagnostic.contest.strength.slice(1),[60,0]);assertIndependentSupport(w,p);}
    }
});
test('recovery strength does not credit distant healthy allies or bypass guarded targets for an income deficit',()=>{
    const w=world(),g=recoveryStrengthWorld(w);
    for(const c of w.myCreeps)if(!g.ids.includes(c.id))c.hits=c.hitsMax;
    const p=startQuietStaging(w);assert.equal(p.state.contest,null);assert.deepEqual(incomeRates(w),[12,13]);
    assert.equal(p.diagnostic.contest.reason,'no-supported-advantage');assert(p.diagnostic.contest.work.assessments>=3);
    assert.equal(p.diagnostic.contest.work.neighbours,0);
});
test('recovery strength real loop rejects intact garrisons then admits a weakened target without policy substitution',async t=>{
    const w=await loopWorld(t),g=recoveryStrengthWorld(w);w.step(1);w.step(2);
    assert.equal(w.game.flagRaid.contest.reason,'no-supported-advantage');assert.equal(w.game.flagRaid.contest.work.assessments,3);
    reduceRecoveryGuard(g.guards[0],{ranged:6,heal:0});w.step(3);
    assert.equal(w.game.flagRaid.contest.phase,'assemble');assert.equal(w.game.flags[w.game.flagRaid.contest.flag].id,'north');
    assert.deepEqual(new Set(w.game.flagRaid.contest.members.map(i=>w.game.creeps[i].id)),new Set(g.ids));
    assert(g.guns.some(c=>w.calls.some(a=>a.id===c.id&&a.method==='move')));
    assert(!w.calls.some(c=>c.method==='moveTo'));for(const c of w.myCreeps)assert(w.calls.filter(a=>a.id===c.id&&a.method==='move').length<=1);
    const coverage=summarizeDiagnosticCoverage(w.logs.filter(r=>r.type==='game-state').map(JSON.stringify),w.logs.filter(r=>r.recordId).map(entry=>({entry,key:entry.recordId})));
    assert.deepEqual(coverage.completeTicks,[3]);assert.deepEqual(coverage.correlationIssues,[]);
});

// Supplied non-displacement exposes repeated objective selection, not live causality.
function stalledObjectiveWorld(w,mirror=false){
    const failed=travellingWorld(w),alternative=w.flags.find(f=>f.id==='north');
    for(const f of w.flags)f.my=true;
    Object.assign(failed,{my:false});Object.assign(alternative,{x:60,y:20,my:false});
    if(mirror)for(const c of [...w.creeps,...w.flags])Object.assign(c,{x:99-c.x,y:99-c.y});
    w.distinct();return {failed,alternative};
}
function stalledObjectiveCooldown(w,failed){
    let p=plan(w);assert.equal(p.state.contest.flagId,failed.id);
    for(let i=0;i<3;i++){supply(w,p,{displace:false});p=plan(w,p.state);}
    assert.equal(p.diagnostic.contest.reason,'stalled');const until=p.state.contest.until;
    while(w.tick<until-1){supply(w,p,{displace:false});p=plan(w,p.state);assert.equal(p.state.contest.phase,'cooldown');assert.equal(p.state.contest.until,until);}
    supply(w,p,{displace:false});return p.state;
}
for(const mirror of [false,true])test(`stalled objective prefers a qualified alternative after the complete cooldown mirror=${mirror}`,()=>{
    const w=world(),{failed,alternative}=stalledObjectiveWorld(w,mirror),previous=stalledObjectiveCooldown(w,failed);
    const p=plan(w,previous);assert.equal(p.state.contest.flagId,alternative.id);assert.equal(p.state.contest.started,w.tick);
    assert(p.state.contest.ids.some(id=>p.moves.get(id)));assertIndependentSupport(w,p);
});
test('stalled objective actual loop selects an alternative without replacing the proposal policy',async t=>{
    const w=await loopWorld(t),{failed,alternative}=stalledObjectiveWorld(w);
    w.step(1);assert.equal(w.game.flagRaid.contest.flag,w.flags.indexOf(failed));
    for(let tick=2;tick<=9;tick++)w.step(tick);
    assert.equal(w.game.flagRaid.contest.flag,w.flags.indexOf(alternative));
    assert.equal(w.game.flagRaid.contest.phase,'travel');
    for(const c of w.myCreeps)assert(w.calls.filter(x=>x.id===c.id&&['move','moveTo'].includes(x.method)).length<=1);
});
test('stalled objective retries the original when no alternative passes existing admission',()=>{
    for(const kind of ['owned','overwhelming']){
        const w=world(),{failed,alternative}=stalledObjectiveWorld(w),previous=stalledObjectiveCooldown(w,failed);
        if(kind==='owned')alternative.my=true;
        else {const foe=w.enemies.find(c=>has(c,'attack'));Object.assign(foe,pos(alternative));w.distinct();}
        const p=plan(w,previous);assert.equal(p.state.contest.flagId,failed.id,kind);
        assert.equal(p.state.contest.stalledFlagId,undefined);
    }
});
test('stalled objective validates retained flag binding before route work and accepts legacy cooldown',()=>{
    const w=world(),{failed}=stalledObjectiveWorld(w),previous=stalledObjectiveCooldown(w,failed);
    assert.equal(previous.contest.stalledFlagId,failed.id);
    for(const bad of ['unknown',null,12,{}]){
        const state=structuredClone(previous);state.contest.stalledFlagId=bad;
        const p=plan(w,state);assert.equal(p.state.reason,'state-unavailable');assert.equal(p.diagnostic.work.queries,0);
    }
    const legacy=structuredClone(previous);delete legacy.contest.stalledFlagId;
    assert.equal(plan(w,legacy).state.contest.flagId,failed.id);
});
test('stalled objective preference expires with one selection and does not replace pinned membership',()=>{
    const w=world(),{failed,alternative}=stalledObjectiveWorld(w),previous=stalledObjectiveCooldown(w,failed);
    let p=plan(w,previous);assert.equal(p.state.contest.flagId,alternative.id);const ids=p.state.contest.ids.slice(),started=p.state.contest.started;
    supply(w,p);p=plan(w,p.state);assert.equal(p.state.contest.flagId,alternative.id);assert.deepEqual(p.state.contest.ids,ids);assert.equal(p.state.contest.started,started);
    assert.equal(p.state.contest.stalledFlagId,undefined);
});

function expiredLocalDefense(mirror=false){
    const f=settledDefense(world(),mirror),{w}=f;let p=f.p;const deadline=p.diagnostic.contest.deadline;
    while(w.tick<deadline){supply(w,p,{displace:false});p=plan(w,p.state);}
    assert.equal(p.diagnostic.contest.reason,'defense-deadline');const until=p.state.contest.until;
    while(w.tick<until-1){supply(w,p,{displace:false});p=plan(w,p.state);assert.equal(p.state.contest.phase,'cooldown');assert.equal(p.state.contest.until,until);}
    supply(w,p,{displace:false});return {...f,previous:p.state,expiredDeadline:deadline};
}
for(const mirror of [false,true])test(`defense readmission accepts a fresh local owned defense only after cooldown mirror=${mirror}`,()=>{
    const {w,flag,previous,expiredDeadline}=expiredLocalDefense(mirror),p=plan(w,previous);
    assert.equal(p.state.contest?.flagId,flag.id);assert.equal(p.diagnostic.contest.phase,'guard');
    assert.equal(w.tick,expiredDeadline+5);assert.equal(p.state.contest.started,w.tick);assert.equal(p.state.contest.defenseStarted,w.tick);
    assert.equal(p.diagnostic.contest.deadline,w.tick+48);assertIndependentSupport(w,p);
});
test('defense readmission actual loop preserves expiry and cooldown before fresh admission',async t=>{
    const w=await loopWorld(t),{flag}=deadlineWorld(w,{distance:6});Object.assign(w.actor('medic'),{x:42,y:40});w.distinct();let deadline,until,readmitted=false;
    for(let tick=1;tick<80&&!readmitted;tick++){
        if(tick===2)flag.my=true;
        w.step(tick);const c=w.game.flagRaid.contest;
        if(c?.budget==='defense'&&!deadline)deadline=c.deadline;
        if(deadline&&tick===deadline){assert.equal(c.reason,'defense-deadline');until=tick+5;}
        if(until&&tick>deadline&&tick<until)assert.equal(c.phase,'cooldown');
        if(tick===until){assert.equal(c?.phase,'guard');assert.equal(c.flag,w.flags.indexOf(flag));assert.equal(c.deadline,tick+48);readmitted=true;}
        for(const d of w.logs.filter(r=>r.type==='action-decision'&&r.channel==='movement')){
            const q=d.actions[0]?.target;if(q)Object.assign(w.actor(d.actorId),pos(q));
        }
    }
    assert(readmitted);
});
test('defense readmission remains a fallback behind an eligible capture',()=>{
    const {w,previous,flag}=expiredLocalDefense(),other=w.flags.find(f=>f.id!==flag.id&&f.scorePerTick>=4);
    other.my=false;w.distinct();const p=plan(w,previous);
    assert.equal(p.state.contest.flagId,other.id);assert.equal(p.state.contest.defenseStarted,null);
});
test('defense readmission refuses a quiet owned fallback while losing on income',()=>{
    const {w,previous,flag}=expiredLocalDefense();for(const f of w.flags)if(f!==flag)f.my=false;
    const p=plan(w,previous);assert.notEqual(p.state.contest?.flagId,flag.id);
});
test('defense readmission rejects new pressure health loss and remote groups',()=>{
    for(const kind of ['pressure','health','remote']){
        const {w,previous,flag,ids,foe}=expiredLocalDefense();
        if(kind==='pressure'){foe.body=[{type:'move',hits:100},{type:'ranged_attack',hits:100}];const h=w.actor(ids[0]);Object.assign(foe,{x:h.x-10,y:h.y});assert(range(foe,flag)>6);}
        if(kind==='health')for(const c of w.myCreeps)if(has(c,'ranged_attack'))c.hits=1;
        if(kind==='remote'){
            // Supplied stationary history for a remote complete observation.
            for(const c of ids.map(id=>w.actor(id))){c.x-=20;const frame=previous.frame.find(x=>x.id===c.id);Object.assign(frame,pos(c));previous.proposed.find(x=>x.id===c.id).next=null;}
        }
        w.distinct();const p=plan(w,previous);assert.equal(p.state.phase,'active',kind);assert.notEqual(p.state.contest?.flagId,flag.id,kind);
    }
});
test('defense readmission validates its flag binding and legacy cooldown has no quiet-defense grant',()=>{
    const {w,previous,flag}=expiredLocalDefense();assert.equal(previous.contest.defendedFlagId,flag.id);
    for(const bad of ['unknown',null,5,{}]){const state=structuredClone(previous);state.contest.defendedFlagId=bad;const p=plan(w,state);assert.equal(p.state.reason,'state-unavailable');assert.equal(p.diagnostic.work.queries,0);}
    const legacy=structuredClone(previous);delete legacy.contest.defendedFlagId;assert.equal(plan(w,legacy).state.contest,null);
});
test('defense readmission starts a fixed new budget and still releases under overwhelming reinforcement',()=>{
    const {w,previous,flag,foe}=expiredLocalDefense();let p=plan(w,previous);const deadline=p.diagnostic.contest.deadline;
    for(let i=0;i<3;i++){supply(w,p,{displace:false});p=plan(w,p.state);assert.equal(p.diagnostic.contest.deadline,deadline);}
    supply(w,p,{displace:false});Object.assign(foe,{x:flag.x+8,y:flag.y});foe.body=[{type:'move',hits:100},...Array.from({length:30},()=>({type:'ranged_attack',hits:100}))];w.distinct();
    const rejected=plan(w,p.state);assert.equal(rejected.diagnostic.contest.reason,'unfavourable-strength');assert.equal(rejected.state.contest.defendedFlagId,undefined);
});

// Generated asymmetric garrison: one exposed healer flag, two covered valuable
// flags. Supplied captures/displacement are observations, not an engine model.
function scoringAccessWorld(mirror=false,{sealed=false}={}){
    const f=recaptureWorld(world()),{w}=f;
    Object.assign(w.flags.find(f=>f.id==='north'),{x:50,y:20});
    Object.assign(w.flags.find(f=>f.id==='south'),{x:50,y:55});
    Object.assign(w.actor('scout1'),{x:25,y:20});
    Object.assign(w.actor('scout2'),{x:25,y:55});
    if(mirror)for(const c of [...w.creeps,...w.flags])Object.assign(c,{x:99-c.x,y:99-c.y});
    const original=p=>mirror?{x:99-p.x,y:99-p.y}:p;
    w.spacing.terrainAt=p=>{const q=original(p);return q.x===35&&(sealed||q.y!==22)?1:0;};
    w.distinct();return {w,original,flag:w.flags.find(f=>f.id==='north'),scouts:f.scouts};
}
for(const mirror of [false,true])test(`scoring access captures exposed value around a wall while the other garrison remains mirror=${mirror}`,t=>{
    const {w,flag,original,scouts}=scoringAccessWorld(mirror),enemyBefore=JSON.stringify(w.enemies);
    assert.deepEqual(incomeRates(w),[12,13]);let previous=null,crossed=false,firstCapture=null;
    for(let n=0;n<90&&flag.my!==true;n++){
        const p=plan(w,previous);assert.equal(p.state.phase,'active');
        for(const c of scouts){const q=p.moves.get(c.id);if(q){assert.equal(w.spacing.terrainAt(q),0);assert(raidMargin(w,q)>=3);if(original(q).x===35){assert.equal(original(q).y,22);crossed=true;}}}
        supply(w,p,{capture:true});previous=p.state;if(flag.my===true)firstCapture=w.tick;
    }
    assert(crossed);assert(firstCapture);assert.deepEqual(incomeRates(w),[16,9]);
    assert.equal(w.flags.find(f=>f.id==='centre').my,false);assert.equal(w.flags.find(f=>f.id==='south').my,false);
    assert.equal(JSON.stringify(w.enemies),enemyBefore);assert.equal(w.myCreeps.filter(c=>c.hits>0).length,14);
    t.diagnostic(JSON.stringify({mirror,declaredCaptureObserved:firstCapture,income:[16,9],enemyDeparture:false,engineCapture:false}));
});
for(const displace of [false,true])test(`scoring access revalidates capture after supplied displacement=${displace}`,()=>{
    const {w,scouts}=scoringAccessWorld(),a=plan(w);assert(a.moves.get('scout1'));
    assert.equal(a.moves.get('scout2'),null);
    if(displace)Object.assign(w.actor('scout1'),a.moves.get('scout1'));
    w.tick++;w.distinct();const b=plan(w,a.state);assert.equal(b.state.phase,'active');assert.deepEqual(incomeRates(w),[12,13]);
    for(const c of scouts){const q=b.moves.get(c.id);if(q){assert.equal(range(c,q),1);assert(raidMargin(w,q)>=3);assert.equal(w.spacing.terrainAt(q),0);}}
});
test('scoring access does not invent passage through a sealed wall',()=>{
    const {w,flag,original,scouts}=scoringAccessWorld(false,{sealed:true});let previous=null,unavailable=0;
    for(let n=0;n<30;n++){
        const p=plan(w,previous);assert.equal(p.state.phase,'active');unavailable+=p.diagnostic.routes.filter(([,code])=>code===1).length;
        supply(w,p,{capture:true});previous=p.state;assert(scouts.every(c=>original(c).x<35));
    }
    assert(unavailable>0);assert.equal(flag.my,false);assert.deepEqual(incomeRates(w),[12,13]);
});
test('scoring access abandons the exposed capture on fresh pursuit without crediting cached safety',()=>{
    const {w,scouts}=scoringAccessWorld(),a=plan(w);supply(w,a);
    // New observed threat, not a prediction of the opponent's movement policy.
    for(const [i,e]of w.enemies.entries())Object.assign(e,{x:30+i%4,y:18+Math.floor(i/4)});
    w.distinct();const b=plan(w,a.state);assert.equal(b.state.phase,'active');
    assert(!b.state.assignments.some(a=>a.actorId==='scout1'&&a.targetId==='north'));
    assert(b.diagnostic.evadingMask&(1<<w.creeps.indexOf(w.actor('scout1'))));
    for(const c of scouts){const q=b.moves.get(c.id);if(q){
        const evading=b.diagnostic.evadingMask&(1<<w.creeps.indexOf(c));
        assert(raidMargin(w,q)>=(evading?raidMargin(w,c):3));
    }}
    assert.deepEqual(incomeRates(w),[12,13]);
});

// Two-front opportunity control. Enemy translations and captures below are
// explicitly supplied outcomes, not an opponent model, collision/HP engine or
// proof that presenting a scout causes the enemy to commit to that scout.
function dualPressureWorld(mirror=false,{oneScout=false,split=false}={}){
    const {w,scouts}=recaptureWorld(world());
    Object.assign(w.flags.find(f=>f.id==='north'),{x:50,y:40});
    Object.assign(w.flags.find(f=>f.id==='south'),{x:50,y:60});
    scouts.forEach((c,i)=>Object.assign(c,{x:25,y:i?60:40,fatigue:oneScout&&i?1:0}));
    w.enemies.forEach((c,i)=>Object.assign(c,split?
        {x:50+i%3,y:(i<7?39:59)+Math.floor((i%7)/3)}:
        {x:50+i%4,y:48+Math.floor(i/4)}));
    if(mirror)for(const c of [...w.creeps,...w.flags])Object.assign(c,{x:99-c.x,y:99-c.y});
    w.guardHomes=[pos(w.enemies[0]),pos(w.enemies[7])];
    w.distinct();return {w,scouts};
}
function supplyDefenderTranslation(w,scouts,policy){
    if(policy==='split')return 0;
    const packs=policy==='mobile-guard'?[w.enemies.slice(0,7),w.enemies.slice(7)]:[w.enemies];
    let moved=0;
    for(const [i,pack]of packs.entries()){
        const lead=pack[0],target=policy==='mobile-guard'?[...scouts].sort((a,b)=>range(lead,a)-range(lead,b)||a.id.localeCompare(b.id))[0]:scouts[0];
        let dx=Math.sign(target.x-lead.x),dy=Math.sign(target.y-lead.y);
        if(policy==='mobile-guard'&&range({x:lead.x+dx,y:lead.y+dy},w.guardHomes[i])>2){
            dx=Math.sign(w.guardHomes[i].x-lead.x);dy=Math.sign(w.guardHomes[i].y-lead.y);
        }
        const next=pack.map(e=>({x:e.x+dx,y:e.y+dy}));
        if(next.some(p=>p.x<0||p.x>=100||p.y<0||p.y>=100||w.creeps.some(c=>!pack.includes(c)&&cell(c)===cell(p))))continue;
        pack.forEach((e,j)=>{assert(range(e,next[j])<=1);Object.assign(e,next[j]);});
        if(dx||dy)moved++;
    }
    // Ownership changes only on a supplied occupied flag cell, never on intent.
    for(const f of w.flags)if(w.enemies.some(e=>cell(e)===cell(f)))f.my=false;
    w.distinct();return moved?1:0;
}
function runDualPressure({mirror=false,oneScout=false,policy='commit',ticks=64}={}){
    const {w,scouts}=dualPressureWorld(mirror,{oneScout,split:policy==='split'||policy==='mobile-guard'});
    const originalHp=w.creeps.map(c=>[c.id,c.hits]),captures=[],traces=[];
    let previous=null,movedDefenderTicks=0,netSuppliedIncome=0;
    for(let n=0;n<ticks;n++){
        const p=plan(w,previous);assert.equal(p.state.phase,'active');
        assert(p.state.assignments.length<=2);
        assert.equal(new Set(p.state.assignments.map(a=>a.targetId)).size,p.state.assignments.length);
        for(const c of scouts){const q=p.moves.get(c.id);if(q){
            const evading=p.diagnostic.evadingMask&(1<<w.creeps.indexOf(c));
            assert(raidMargin(w,q)>=(evading?raidMargin(w,c):3));
            assert.equal(w.spacing.terrainAt(q),0);
        }}
        if(oneScout)assert.equal(p.moves.get('scout2'),null);
        const before=new Set(w.flags.filter(f=>f.my===true).map(f=>f.id));
        supply(w,p,{capture:true});previous=p.state;
        for(const f of w.flags)if(f.my===true&&!before.has(f.id))captures.push({tick:w.tick,flag:f.id});
        movedDefenderTicks+=supplyDefenderTranslation(w,scouts,policy);
        const income=incomeRates(w);netSuppliedIncome+=income[0]-income[1];
        traces.push({tick:w.tick,income,targets:p.state.assignments.map(a=>[a.actorId,a.targetId])});
    }
    assert.deepEqual(w.creeps.map(c=>[c.id,c.hits]),originalHp);
    return {captures,movedDefenderTicks,netSuppliedIncome,finalIncome:incomeRates(w),traces};
}
test('dual pressure roster cannot duplicate the existing three-gun territory group',()=>{
    const w=world(),guns=w.myCreeps.filter(c=>has(c,'ranged_attack')),healers=w.myCreeps.filter(c=>has(c,'heal'));
    assert.equal(guns.length,5);assert.equal(healers.length,3);assert.equal(flagContestLimits.members,4);
    assert(guns.length<2*3); // A two-gun group would require new admission/support qualification.
});
for(const mirror of [false,true])test(`dual pressure committed moving defenders compare one scout with two mirror=${mirror}`,t=>{
    const serial=runDualPressure({mirror,oneScout:true}),parallel=runDualPressure({mirror});
    assert(serial.movedDefenderTicks>0);assert(parallel.movedDefenderTicks>0);
    assert.equal(serial.captures.length,0);assert.deepEqual(serial.finalIncome,[12,13]);
    assert.deepEqual(parallel.captures.map(c=>c.flag),['south','centre','north']);
    assert.deepEqual(parallel.finalIncome,[25,0]);assert(parallel.netSuppliedIncome>serial.netSuppliedIncome);
    assert(parallel.traces.some(r=>r.income[0]===16&&r.income[1]===9));
    const compact=r=>({captures:r.captures,movedDefenderTicks:r.movedDefenderTicks,netSuppliedIncome:r.netSuppliedIncome,finalIncome:r.finalIncome});
    t.diagnostic(JSON.stringify({mirror,serial:compact(serial),parallel:compact(parallel),enemyCommitmentSupplied:true,engineResolved:false}));
});
for(const mirror of [false,true])test(`dual pressure split stationary guards retain the adverse control mirror=${mirror}`,t=>{
    const r=runDualPressure({mirror,policy:'split'});
    assert.equal(r.movedDefenderTicks,0);assert.equal(r.captures.length,0);assert.deepEqual(r.finalIncome,[12,13]);
    t.diagnostic(JSON.stringify({mirror,captures:r.captures,finalIncome:r.finalIncome}));
});
for(const mirror of [false,true])test(`dual pressure split mobile guards decline prolonged chase mirror=${mirror}`,t=>{
    const r=runDualPressure({mirror,policy:'mobile-guard'});assert(r.movedDefenderTicks>0);
    assert.equal(r.captures.length,0);assert.deepEqual(r.finalIncome,[12,13]);
    t.diagnostic(JSON.stringify({mirror,captures:r.captures,movedDefenderTicks:r.movedDefenderTicks,finalIncome:r.finalIncome,defenderPolicySupplied:true}));
});
for(const displace of [false,true])test(`dual pressure fresh guard reversal cancels unsafe targets after displacement=${displace}`,()=>{
    const {w,scouts}=dualPressureWorld();
    // Supply an exposed layout, then a return toward both flags. No stale route
    // may override current threat even when our preceding move did not arrive.
    for(const e of w.enemies)e.x+=35;
    const p=plan(w);assert(p.state.assignments.length>0);
    supply(w,p,{displace});
    for(const [i,e]of w.enemies.entries())Object.assign(e,{x:50+i%3,y:(i<7?39:59)+Math.floor((i%7)/3)});
    w.distinct();const q=plan(w,p.state);
    for(const a of q.state.assignments.filter(a=>['north','south'].includes(a.targetId))){
        // Assignment records have no mode field; the public staging mask is the
        // distinction between admitted capture and buffered prepositioning.
        assert(q.diagnostic.prepositioningMask&(1<<w.creeps.indexOf(w.actor(a.actorId))));
        const next=q.moves.get(a.actorId);if(next)assert(raidMargin(w,next)>=8);
    }
    assert.deepEqual(incomeRates(w),[12,13]);
    for(const c of scouts){const next=q.moves.get(c.id);if(next)assert(raidMargin(w,next)>=3);}
});
