// Actual runTick and production controller. Generated API reports/observations;
// no Arena pathfinding engine, historical payload or policy replacement.
import test from 'node:test';
import assert from 'node:assert/strict';
import {adoptionFlow} from '../fixtures/opening-adoption-flow-world.js';
import {TestCostMatrix} from '../fixtures/arena-cost-matrix.js';
import {presetFixture} from '../fixtures/secondary-generated-world.js';
import {secondaryStepSupport} from '../../src/strategy/supported-contest.js';
import {validActionDecision,validActionAttempt,summarizeDiagnosticCoverage} from '../../tools/replay-logs.js';
import * as configuration from '../../src/config.js';
import {planTwoWings} from '../../src/strategy/two-wing.js';
import {compactContactSlots,groupReadiness} from '../fixtures/group-engagement-candidate.js';

const pos=p=>({x:p.x,y:p.y}),cell=p=>`${p.x},${p.y}`;
const range=(a,b)=>Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y));
const moving=w=>w.calls.filter(c=>['move','moveTo'].includes(c.method));
const owned=w=>w.logs.filter(r=>r.type==='action-decision'&&r.channel==='movement'&&/^two-wing-/.test(r.reason));
const decision=(w,id)=>w.logs.find(r=>r.type==='action-decision'&&r.channel==='movement'&&r.actorId===id);
const semantic=x=>JSON.parse(JSON.stringify(x,(k,v)=>['recordId','sequence','actionId','decisionId'].includes(k)?undefined:v));

// A bounded plain-grid API REPORT generator, not production routing or engine
// movement. It obeys the submitted matrix, records queries and returns <=400
// visited cells. The controller must validate every result itself.
function suppliedSearch(w,origin,goal,options){
    assert.equal(options.maxOps,1000);assert.equal(goal.range,0);assert(options.costMatrix);
    w.wingRequests.push({tick:w.tick,from:pos(origin),to:pos(goal.pos),matrix:options.costMatrix});
    const queue=[pos(origin)],seen=new Set([cell(origin)]),previous=new Map();let end=null;
    const directions=w.searchDirections??[[1,0],[1,-1],[1,1],[0,-1],[0,1],[-1,0],[-1,-1],[-1,1]];
    for(let cursor=0;cursor<queue.length&&cursor<1000;cursor++){
        const p=queue[cursor];if(cell(p)===cell(goal.pos)){end=p;break;}
        for(const [dx,dy]of directions){
            const q={x:p.x+dx,y:p.y+dy};
            if(q.x<0||q.y<0||q.x>=100||q.y>=100||seen.has(cell(q))||options.costMatrix.get(q.x,q.y)===255)continue;
            seen.add(cell(q));previous.set(cell(q),p);queue.push(q);
        }
    }
    assert(seen.size<=401,'the Arena report request is bounded by its blocked rectangle');
    if(!end)return {path:[],incomplete:true,ops:seen.size};
    const path=[];for(let p=end;cell(p)!==cell(origin);p=previous.get(cell(p)))path.unshift(pos(p));
    w.wingRequests.at(-1).reportedFirst=path[0]??null;
    return {path,incomplete:false,ops:seen.size};
}
async function world(t,{enabled=true,mode='pincer',configure=null,...options}={}){
    const w=await adoptionFlow(t,{opening:false,probe:false,adoption:false,twoWings:enabled,wingMode:mode,
        configure:w=>{
            const birth=presetFixture();
            for(const c of w.myCreeps)Object.assign(c,pos(birth.myCreeps.find(b=>b.id===c.id)));
            for(const [type,x,ys]of [['attack',80,[30,32,34,36]],['ranged_attack',85,[29,31,33,35,37]],['heal',87,[30,33,36]],['scout',89,[31,35]]]){
                const list=w.enemies.filter(c=>type==='scout'?c.body.every(p=>p.type==='move'):
                    c.body.some(p=>p.type===type));
                list.forEach((c,i)=>Object.assign(c,{x,y:ys[i]}));
            }
            w.flags.forEach((f,i)=>Object.assign(f,{x:90+i,y:5,my:undefined}));
            configure?.(w);
        },...options});
    w.wingRequests=[];
    w.searchPath=(...args)=>{
        if(w.reportOverride){w.wingRequests.push({tick:w.tick,from:pos(args[0]),to:pos(args[1].pos),matrix:args[2].costMatrix});return w.reportOverride(...args);}
        return suppliedSearch(w,...args);
    };
    return w;
}
function frame(w,tick){
    const before=JSON.stringify(w.spacing.creeps.map(c=>[c.id,c.x,c.y,c.hits,c.body]));
    const queriesBefore=w.wingRequests.length;w.step(tick);
    assert.equal(JSON.stringify(w.spacing.creeps.map(c=>[c.id,c.x,c.y,c.hits,c.body])),before);
    const d=w.game.twoWing;
    if(d){
        assert(d.queries<=4&&d.ops<=4000);assert(d.work.matrixWrites<=11600&&d.work.clones<=4);
        assert(d.work.terrainReads<=10000&&d.work.footprintCells<=9600&&d.work.layouts<=16&&d.work.matchings<=2400);
        assert(d.work.supportProofs<=(['compact','staged'].includes(w.wingPlan.state.mode)?10:5));assert((d.work.approachPairs??0)<=16);assert((d.work.detourPairs??0)<=3);assert(JSON.stringify(d).length<750);
        assert.equal(w.wingRequests.length-queriesBefore,d.queries);
    }
    for(const c of w.myCreeps)assert(moving(w).filter(a=>a.id===c.id).length<=1);
    for(const r of owned(w)){
        assert(r.actorId!=='scout1'&&r.actorId!=='scout2');
        assert(r.actions.every(a=>a.method==='move'));
    }
    return d;
}
// Supply only the controller's actual emitted direct cells, or stay. Scout
// observations below are separately declared adjacent empty cells, not inferred
// from moveTo. Conflicting wing requests may remain undisplaced.
function supply(w,{scouts=false,accept=()=>true}={}){
    const steps=new Map(w.calls.filter(c=>c.method==='move'&&accept(c.id)).map(c=>[c.id,{x:c.x,y:c.y}]));
    const extra=new Map();
    // Fixed declared NE observation lines toward the distant selected flag.
    // They are inputs, not a resolver for the opaque submitted moveTo.
    if(scouts)for(const [id,startY]of [['scout1',39],['scout2',38]]){
        const line=Array.from({length:startY-5+1},(_,i)=>({x:38+i,y:startY-i}));
        const at=line.findIndex(p=>cell(p)===cell(w.actor(id))),q=line[at+1];
        if(at>=0&&q&&!w.spacing.creeps.some(c=>c.hits>0&&cell(c)===cell(q)))extra.set(id,q);
    }
    for(const [id,q]of extra){assert(moving(w).some(c=>c.id===id));assert.equal(range(w.actor(id),q),1);}
    for(const [id,q]of steps)if([...extra.values()].some(p=>cell(p)===cell(q)))steps.delete(id);
    const original=new Set(w.spacing.creeps.filter(c=>c.hits>0&&c.exists!==false).map(cell));
    for(const [id,q]of [...steps,...extra]){assert.equal(range(w.actor(id),q),1);assert(!original.has(cell(q)));}
    assert.equal(new Set([...steps.values(),...extra.values()].map(cell)).size,steps.size+extra.size);
    for(const [id,q]of [...steps,...extra])Object.assign(w.actor(id),q);
    w.distinct();
}

test('checked-in switches remain inactive and escort retains its setting',()=>{
    assert.equal(configuration.twoWingExperiment,false);assert.equal(configuration.twoWingMode,'pincer');
    assert.equal(configuration.oneHealerEscortExperiment,true);
    for(const [name,value]of Object.entries(configuration))if(name.endsWith('Experiment')&&name!=='oneHealerEscortExperiment')assert.equal(value,false,name);
});

test('real default-off loop never evaluates wings or queries its paths',async t=>{
    const w=await world(t,{enabled:false});frame(w,1);
    assert.equal(w.wingPlan,undefined);assert.equal(w.game.twoWing,undefined);assert.equal(w.wingRequests.length,0);
    assert.equal(owned(w).length,0);
});

// Invented terrain change after observed assembly. This isolates a blocked
// local waypoint; it is not either retained live match's terrain or report.
async function approachWorld(t,mode='pincer',configure=null){
    const w=await world(t,{mode,configure});let tick=1,d=frame(w,1);
    while(d.phase==='assemble'&&tick<21){supply(w,{scouts:true});d=frame(w,++tick);}
    assert.equal(d.phase,'approach');
    const request=w.wingRequests.filter(r=>r.tick===tick)[0];assert.equal(range(request.from,request.to),1);
    assert.notEqual(request.from.x,request.to.x);assert.notEqual(request.from.y,request.to.y);
    return {w,tick,request};
}
test('a blocked diagonal approach waypoint takes its unique clear component without adding queries or assuming vacating',async t=>{
    const {w,tick,request}=await approachWorld(t),side={x:request.from.x,y:request.to.y},forward={x:request.to.x,y:request.from.y};
    assert.notEqual(request.matrix.get(side.x,side.y),255);assert.notEqual(request.matrix.get(forward.x,forward.y),255);
    w.spacing.terrainAt=p=>cell(p)===cell(request.to)||cell(p)===cell(side)?1:0;
    const d=frame(w,tick+1);assert.equal(d.phase,'approach');assert.equal(d.queries,2);assert.equal(d.work.clones,2);
    assert(w.wingRequests.some(r=>r.tick===tick+1&&cell(r.from)===cell(request.from)&&cell(r.to)===cell(forward)));
    assert(d.routes.some(r=>r[1]===13));
    for(const [id,p]of w.wingPlan.moves)if(p){assert(!w.spacing.creeps.some(c=>c.hits>0&&cell(c)===cell(p)));assert.equal(range(w.actor(id),p),1);}
    for(const g of w.wingPlan.state.groups)assert(secondaryStepSupport(w.myCreeps,g.memberIds,w.wingPlan.moves));
    const ids=[...w.wingPlan.moves.keys()],at=(id,mask)=>mask&(1<<ids.indexOf(id))?w.wingPlan.moves.get(id)??w.actor(id):w.actor(id);
    for(let mask=0;mask<4096;mask++)for(const g of w.wingPlan.state.groups){
        const healers=g.memberIds.filter(id=>w.actor(id).body.some(p=>p.type==='heal'&&p.hits>0));
        for(const id of g.memberIds.filter(id=>w.actor(id).body.some(p=>['attack','ranged_attack'].includes(p.type)&&p.hits>0)))
            assert(healers.some(h=>range(at(id,mask),at(h,mask))<=3));
    }
});
test('start-blocked matrices cannot spend twelve preparations while the query counter stays zero',async t=>{
    const w=await world(t);w.Matrix=class extends TestCostMatrix{get(){return 255;}clone(){return new this.constructor();}};
    const d=frame(w,1);assert.equal(d.work.clones,4);assert.equal(d.queries,0);assert.equal(d.routeBudgetStop,true);
    assert.equal(d.routes.length,4);assert(d.routes.every(r=>r[1]===5));assert(owned(w).every(r=>r.actions.length===0));
    const cursor=w.wingPlan.state.cursor;const next=frame(w,2);assert.notEqual(w.wingPlan.state.cursor,cursor);
    assert.equal(next.work.clones,4);assert.equal(next.queries,0);
});
for(const mode of ['concentrated','compact'])test(`${mode} shares the unique blocked-waypoint correction`,async t=>{
    const {w,tick,request}=await approachWorld(t,mode),block={x:request.from.x,y:request.to.y};
    w.spacing.terrainAt=p=>[request.to,block].some(q=>cell(p)===cell(q))?1:0;
    const d=frame(w,tick+1);assert.equal(d.phase,'approach');assert(d.routes.some(r=>r[1]===13));assert.equal(d.queries,2);
});
for(const alternatives of [0,2])test(`blocked waypoint with ${alternatives} clear components releases without choosing an arbitrary route`,async t=>{
    const {w,tick,request}=await approachWorld(t),blocks=[request.to,...(alternatives===0?[{x:request.to.x,y:request.from.y},{x:request.from.x,y:request.to.y}]:[])];
    w.spacing.terrainAt=p=>blocks.some(q=>cell(p)===cell(q))?1:0;
    const d=frame(w,tick+1);assert.equal(d.reason,'approach-route-unavailable');assert.equal(owned(w).length,0);
    const row=d.routes.find(r=>r[2]===request.from.x&&r[3]===request.from.y);
    assert.equal(row[1],alternatives===2?14:6);assert.equal(row[10],alternatives===2?3:0);assert(d.queries<=1);
});
test('either component can be selected, based on matrix clearance rather than enumeration order',async t=>{
    const {w,tick,request}=await approachWorld(t),block={x:request.to.x,y:request.from.y},chosen={x:request.from.x,y:request.to.y};
    w.spacing.terrainAt=p=>[request.to,block].some(q=>cell(p)===cell(q))?1:0;
    const d=frame(w,tick+1);assert.equal(d.phase,'approach');
    assert(d.routes.some(r=>r[1]===13&&r[6]===chosen.x&&r[7]===chosen.y&&r[10]===2));
});
test('blocked-waypoint progress is geometric under a mirrored approach direction',async t=>{
    const {w,tick,request}=await approachWorld(t,'pincer',w=>{
        for(const c of [...w.spacing.creeps,...w.flags])Object.assign(c,{x:99-c.x,y:99-c.y});
        Object.assign(w.actor('scout1'),{x:5,y:5});Object.assign(w.actor('scout2'),{x:5,y:6});
    });
    assert(request.to.x<request.from.x);w.spacing.terrainAt=p=>[request.to,{x:request.from.x,y:request.to.y}].some(q=>cell(p)===cell(q))?1:0;
    const d=frame(w,tick+1);assert.equal(d.phase,'approach');assert(d.routes.some(r=>r[1]===13));
});
for(const [label,make,code]of [
    ['incomplete',(from,to)=>({incomplete:true,ops:3,path:[]}),7],
    ['operation-cap',(from,to)=>({incomplete:true,ops:1000,path:[]}),7],
    ['unknown operations',(from,to)=>({incomplete:false,path:[to.pos]}),8],
    ['bad step',(from,to)=>({incomplete:false,ops:3,path:[{x:99,y:99}]}),9],
    ['wrong endpoint',(from,to)=>({incomplete:false,ops:3,path:[{x:to.pos.x,y:from.y}]}),10],
])test(`clear-goal ${label} native rejection is diagnosed and never retried as an alternative`,async t=>{
    const {w,tick}=await approachWorld(t);w.reportOverride=make;const d=frame(w,tick+1);
    assert.equal(d.reason,'approach-route-unavailable');assert.equal(d.queries,2);assert.equal(d.routes.length,2);assert(d.routes.every(r=>r[1]===code&&r[10]===null));
    assert.equal(owned(w).length,0);
});
test('native exceptions expose only the finite gate, never exception payloads or another query',async t=>{
    const {w,tick}=await approachWorld(t);w.reportOverride=()=>{throw Error('do-not-emit-this');};const d=frame(w,tick+1);
    assert.equal(d.reason,'planning-unavailable');assert.equal(d.queries,1);assert.equal(d.routes[0][1],11);assert(!JSON.stringify(d).includes('do-not-emit-this'));
    assert.equal(owned(w).length,0);
});
for(const owner of [undefined,false])test(`unowned flag ${JSON.stringify(owner)} cannot become an alternative destination`,async t=>{
    const {w,tick,request}=await approachWorld(t),side={x:request.from.x,y:request.to.y},other={x:request.to.x,y:request.from.y};
    Object.assign(w.flags[0],other,{my:owner});w.spacing.terrainAt=p=>[request.to,side].some(q=>cell(p)===cell(q))?1:0;
    const d=frame(w,tick+1);assert.equal(d.reason,'approach-route-unavailable');assert.equal(owned(w).length,0);
});
test('a non-direct native report cannot bypass component progress even if the API mutates its private matrix',async t=>{
    const {w,tick,request}=await approachWorld(t);w.spacing.terrainAt=p=>[request.to,{x:request.from.x,y:request.to.y}].some(q=>cell(p)===cell(q))?1:0;
    w.reportOverride=(from,to,options)=>{
        if(cell(from)!==cell(request.from))return {incomplete:false,ops:1,path:[to.pos]};
        const choices=Array.from({length:9},(_,i)=>({x:from.x+i%3-1,y:from.y+Math.floor(i/3)-1}));
        const via=choices.find(p=>range(p,from)===1&&range(p,to.pos)===1&&cell(p)!==cell(to.pos));assert(via);
        // Adversarial API mutation: the validator must still demand the single
        // direct component, even when the returned path now looks matrix-clear.
        options.costMatrix.set(via.x,via.y,2);
        return {incomplete:false,ops:2,path:[via,to.pos]};
    };
    const d=frame(w,tick+1);assert.equal(d.reason,'approach-route-unavailable');assert(d.routes.some(r=>r[1]===15));assert.equal(owned(w).length,0);
});

test('compact mode reaches the actual runtime controller from birth without substituting its formation policy',async t=>{
    const w=await world(t,{mode:'compact'}),d=frame(w,1);assert.equal(d.phase,'assemble');assert.equal(w.wingPlan.state.mode,'compact');
    assert.equal(owned(w).length,12);assert.equal(d.queries,4);
    let tick=1,next=d;
    while(next.phase!=='reform'&&next.phase!=='finished'){supply(w,{scouts:true});next=frame(w,++tick);}
    assert.equal(next.phase,'reform');
    const s=w.wingPlan.state,f=s.forward,p={x:-f.y,y:f.x};
    for(const g of s.groups){
        const anchor=s.slots.find(q=>q.id===g.anchorId),members=s.slots.filter(q=>g.memberIds.includes(q.id));
        const offsets=members.map(q=>[q.type,(q.x-anchor.x)*f.x+(q.y-anchor.y)*f.y,(q.x-anchor.x)*p.x+(q.y-anchor.y)*p.y]);
        const expected=[['heal',0,0],['attack',1,-1],['attack',1,1],['ranged_attack',-1,-1],['ranged_attack',-1,1],
            members.filter(q=>q.type==='heal').length===1?['ranged_attack',-1,2]:['heal',0,2]];
        assert.deepEqual(offsets.map(JSON.stringify).sort(),expected.map(JSON.stringify).sort());
    }
});
test('compact mode assembles from birth and releases within the unchanged lifetime',async t=>{
    const w=await world(t,{mode:'compact'}),trace=[];let d;
    for(let tick=1;tick<=66;tick++){
        d=frame(w,tick);trace.push([tick,d.phase,d.reason,d.queries,owned(w).length]);
        if(d.phase==='finished')break;
        supply(w,{scouts:true});
    }
    assert(trace.some(r=>r[1]==='assemble'));assert(trace.some(r=>r[1]==='approach'),JSON.stringify(trace));
    assert(trace.some(r=>r[1]==='reform'));assert(trace.some(r=>r[1]==='concentrated'));
    assert.equal(d.phase,'finished');assert.equal(d.reason,'deadline');assert.equal(trace.at(-1)[0],65);
    assert.equal(owned(w).length,0);const queries=w.wingRequests.length;frame(w,trace.at(-1)[0]+1);assert.equal(w.wingRequests.length,queries);
    t.diagnostic(JSON.stringify({mode:'compact',trace}));
});

async function compactReform(t,options={}){
    const w=await world(t,{mode:'compact',...options});let d,tick=0;
    do{if(tick)supply(w,{scouts:true});d=frame(w,++tick);}while(d.phase!=='reform'&&d.phase!=='finished'&&tick<65);
    assert.equal(d.phase,'reform',JSON.stringify(d));return {w,tick};
}
test('compact mode with a nearer observed enemy completes reform and hands off to actual combat before the fixed deadline',async t=>{
    const w=await world(t,{mode:'compact',configure:w=>{for(const e of w.enemies)e.x-=10;}}),trace=[];
    let d,deadline=null;const membership=[];
    for(let tick=1;tick<=65;tick++){
        d=frame(w,tick);deadline??=w.wingPlan.state.deadline;assert.equal(w.wingPlan.state.deadline,deadline);
        const current=w.loop.getMembershipState().squads.map(g=>[g.id,g.memberIds]);
        if(!membership.length)membership.push(...current);else assert.deepEqual(current,membership);
        trace.push([tick,d.phase,d.reason,owned(w).length]);
        if(d.phase==='reform'){
            assert(w.calls.filter(c=>c.method==='move'&&owned(w).some(r=>r.actorId===c.id)).length<=1);
            for(const g of w.wingPlan.state.groups)assert(secondaryStepSupport(w.myCreeps,g.memberIds,w.wingPlan.moves));
        }
        if(d.phase==='finished')break;
        supply(w,{scouts:true});
    }
    assert(trace.some(r=>r[1]==='reform'));assert(trace.some(r=>r[1]==='concentrated'));
    assert.equal(d.reason,'contact-handoff',JSON.stringify(trace));assert.equal(owned(w).length,0);
    const fire=w.calls.filter(c=>c.method==='attack'||c.method==='rangedAttack');assert(fire.length>0);
    const ready=w.myCreeps.filter(c=>c.body.some(p=>p.hits>0&&['attack','ranged_attack'].includes(p.type))).filter(c=>
        w.enemies.some(e=>range(c,e)<=(c.body.some(p=>p.hits>0&&p.type==='attack')?1:3))).length;
    assert.equal(fire.length,ready);t.diagnostic(JSON.stringify({compactHandoffTick:trace.at(-1)[0],readyWeapons:ready,actualAttackAttempts:fire.length}));
    const q=w.wingRequests.length;frame(w,trace.at(-1)[0]+1);assert.equal(w.wingRequests.length,q);assert.equal(owned(w).length,0);
    t.diagnostic(JSON.stringify({compactNearerTrace:trace}));
});
test('inactive compact mode is byte-compatible at the command boundary with the original disabled mode',async t=>{
    const a=await world(t,{enabled:false,mode:'pincer'});frame(a,1);
    const b=await world(t,{enabled:false,mode:'compact'});frame(b,1);assert.deepEqual(semantic(b.calls),semantic(a.calls));
    assert.equal(b.wingPlan,undefined);assert.equal(b.wingRequests.length,0);
});
test('compact mode rejects incompatible and unknown configuration before all route work',async t=>{
    for(const name of ['openingDeploymentExperiment','secondaryObjectiveExperiment','firstContactApproachExperiment','rangedScreenExperiment']){
        const w=await world(t,{mode:'compact',configurationOverrides:{[name]:true}});const d=frame(w,1);
        assert.equal(d.reason,'incompatible-configuration');assert.equal(d.queries,0);assert.equal(owned(w).length,0);
    }
    const w=await world(t,{mode:'compact'});frame(w,1);
    const result=planTwoWings({tick:2},null,w.wingPlan.state,{compatible:true,mode:'COMPACT'});assert.equal(result.state.reason,'incompatible-configuration');assert.equal(result.moves,null);
});
test('any external map in compact mode yields before queries, including a foreign scout destination reservation',async t=>{
    const w=await world(t,{mode:'compact'});frame(w,1);const observation={tick:2,myCreeps:w.myCreeps,enemies:w.enemies,creeps:w.spacing.creeps,flags:w.flags};
    const m=w.loop.getMembershipState();
    const r=planTwoWings(observation,{...m,lastTick:2},w.wingPlan.state,{compatible:true,mode:'compact',
        search(){assert.fail('no query');},CostMatrix:TestCostMatrix,terrainAt:()=>0,externalMoves:new Map([['scout1',{x:40,y:30}]])});
    assert.equal(r.state.reason,'priority-owner');assert.equal(r.moves,null);assert.equal(r.diagnostic.queries,0);
});
for(const kind of ['injury','owner','fatigue','pressure','enemy-jump','enemy-missing','flag-cell','terrain','gap','displacement']){
    test(`compact reform releases all ownership for ${kind} and never rearms`,async t=>{
        const {w,tick}=await compactReform(t);const state=w.wingPlan.state;let next=tick+1;
        if(kind==='injury'){const c=w.actor(state.groups[0].memberIds.find(id=>w.actor(id).body.some(p=>p.type==='attack')));c.hits--;c.body[0].hits--;}
        if(kind==='fatigue')w.actor(state.groups[0].memberIds[0]).fatigue=1;
        if(kind==='owner'){
            const result=planTwoWings({...w.observation,tick:next,myCreeps:w.myCreeps,enemies:w.enemies,creeps:w.spacing.creeps,flags:w.flags},
                {...w.loop.getMembershipState(),lastTick:next},state,{compatible:true,mode:'compact',search:()=>assert.fail('query'),CostMatrix:TestCostMatrix,terrainAt:()=>0,
                    escort:{healerId:state.groups[0].anchorId,allyId:'scout1'}});
            assert.equal(result.state.reason,'priority-owner');assert.equal(result.moves,null);return;
        }
        if(kind==='pressure'){
            const c=w.actor(state.groups[0].memberIds[0]),e=w.enemies.find(c=>c.body.some(p=>p.type==='ranged_attack'));
            Object.assign(e,{x:c.x+5,y:c.y});
        }
        if(kind==='enemy-jump')w.enemies.at(-1).x+=2;
        if(kind==='enemy-missing'){const e=w.enemies.at(-1);w.enemies.pop();w.spacing.creeps.splice(w.spacing.creeps.indexOf(e),1);}
        if(kind==='flag-cell')Object.assign(w.flags[0],pos(w.actor(state.groups[0].anchorId)));
        if(kind==='terrain')w.spacing.terrainAt=()=>{throw Error('unknown');};
        if(kind==='gap')next++;
        if(kind==='displacement')w.actor(state.groups[0].anchorId).x+=2;
        const d=frame(w,next);
        if(kind==='flag-cell'){
            // A newly unowned current/goal cell must release, never become an
            // incidental combat capture or owned indefinite hold.
            assert.equal(d.phase,'finished');
        }else assert.equal(d.phase,'finished',JSON.stringify(d));
        assert.equal(owned(w).length,0);assert.equal(d.queries,0);
        const queries=w.wingRequests.length;frame(w,next+1);assert.equal(w.wingRequests.length,queries);assert.equal(owned(w).length,0);
    });
}
test('three undisplaced reform observations release; command OK cannot manufacture arrival',async t=>{
    const {w,tick}=await compactReform(t);let d;
    // Selection is one bounded planning hold; following actual proposals stay.
    for(let i=1;i<=4;i++)d=frame(w,tick+i);
    assert.equal(d.reason,'no-progress');assert.equal(owned(w).length,0);
});
test('legal one-cell enemy advances terminate compact reform before entering the assembly pressure boundary',async t=>{
    const {w,tick}=await compactReform(t),e=w.enemies.find(c=>c.body.some(p=>p.type==='attack'));let d=w.game.twoWing,at=tick;
    for(let n=0;n<12&&d.phase==='reform';n++){
        supply(w,{scouts:true});e.x--;d=frame(w,++at);
    }
    assert.equal(d.phase,'finished');assert.equal(d.reason,'assembly-pressure');assert.equal(d.queries,0);assert.equal(owned(w).length,0);
});
test('compact formed translation proves all4096 move/stay outcomes; partial displacement releases on the next tick',async t=>{
    const {w,tick}=await compactReform(t);let at=tick,d=w.game.twoWing;
    while(d.phase==='reform'){supply(w,{scouts:true});d=frame(w,++at);}
    assert.equal(d.phase,'concentrated');const groups=w.wingPlan.state.groups,moves=w.wingPlan.moves,ids=[...moves.keys()];
    assert.equal([...moves.values()].filter(Boolean).length,12);
    for(let mask=0;mask<4096;mask++){
        const selected=new Map(ids.map((id,i)=>[id,mask&(1<<i)?moves.get(id):null]));
        for(const g of groups)assert(secondaryStepSupport(w.myCreeps,g.memberIds,selected));
    }
    const actor=[...moves].find(([,p])=>p)[0];supply(w,{accept:id=>id===actor});d=frame(w,++at);
    assert.equal(d.reason,'formation-broken');assert.equal(owned(w).length,0);assert.equal(d.queries,0);
});
test('slow observed reform consumes its fixed32tick interval without extending the overall deadline',async t=>{
    const {w,tick}=await compactReform(t,{configure:w=>{for(const e of w.enemies)e.x-=10;}});
    const deadline=w.wingPlan.state.deadline,reformDeadline=w.wingPlan.state.reformDeadline;assert.equal(reformDeadline,tick+32);let d;
    for(let at=tick+1;at<=reformDeadline;at++){
        if((at-tick)%2===0)supply(w,{scouts:true});d=frame(w,at);
        assert.equal(w.wingPlan.state.deadline,deadline);assert.equal(w.wingPlan.state.reformDeadline,reformDeadline);
        if(d.phase==='finished')break;
    }
    assert.equal(d.reason,'reform-deadline');assert.equal(w.tick,reformDeadline);assert.equal(owned(w).length,0);
});
test('malformed reform routes produce only owned holds and then bounded release',async t=>{
    const {w,tick}=await compactReform(t);w.reportOverride=()=>({incomplete:false,path:[{x:99,y:99}],ops:1});let d;
    for(let i=1;i<=4;i++){
        d=frame(w,tick+i);if(d.phase!=='finished'){
            assert.equal(d.queries,4);assert.equal(owned(w).length,12);assert(owned(w).every(r=>r.actions.length===0));
        }
    }
    assert.equal(d.reason,'no-progress');assert.equal(owned(w).length,0);
});
test('reform masks and action closures correlate owned holds and its single actual direct attempt',async t=>{
    const {w,tick}=await compactReform(t);const d=frame(w,tick+1),ids=owned(w).map(r=>r.actorId);
    assert.equal(d.phase,'reform');assert.equal(ids.length,12);
    for(const [i,c]of w.spacing.creeps.entries())assert.equal(!!(d.ownedMask&(1<<i)),ids.includes(c.id));
    assert(w.logs.filter(r=>r.type==='action-decision').every(validActionDecision));assert(w.logs.filter(r=>r.type==='action-attempt').every(validActionAttempt));
    const coverage=summarizeDiagnosticCoverage(w.logs.filter(r=>r.type==='game-state').map(JSON.stringify),w.logs.filter(r=>r.recordId).map(entry=>({entry,key:entry.recordId})));
    assert.deepEqual(coverage.completeTicks,[tick+1]);assert.deepEqual(coverage.correlationIssues,[]);assert.deepEqual(coverage.gaps,[]);
    assert.equal(owned(w).flatMap(r=>r.actions).length,1);
});

test('real configuration assembles two wings from unformed starting observations and uses bounded Arena API requests',async t=>{
    const w=await world(t);const first=frame(w,1);
    assert.equal(first.phase,'assemble');assert.equal(first.queries,4);assert.equal(owned(w).length,12);
    assert(w.wingPlan.state.slots.some(s=>cell(s)!==cell(w.actor(s.id))));
    const birth=w.loop.getMembershipState(),original=birth.squads.map(g=>[g.id,[...g.memberIds]]);
    let d=first,tick=1;
    while(d.phase==='assemble'&&tick<21){supply(w,{scouts:true});d=frame(w,++tick);}
    assert.notEqual(d.phase,'finished',JSON.stringify(d));assert.notEqual(d.phase,'assemble');
    assert.deepEqual(w.loop.getMembershipState().squads.map(g=>[g.id,g.memberIds]),original);
    assert.equal(owned(w).length,12);
    t.diagnostic(JSON.stringify({tick,phase:d.phase,reason:d.reason,groups:w.wingPlan.state.groups,work:d.work}));
});

test('both comparison modes use the real runtime from birth through approach and release safely after the approach',async t=>{
    const traces=[];
    for(const mode of ['pincer','concentrated']){
        const w=await world(t,{mode}),trace=[];let d;
        for(let tick=1;tick<=66;tick++){
            d=frame(w,tick);trace.push([tick,d.phase,d.reason,d.queries,owned(w).length]);
            if(d.phase==='finished')break;
            supply(w,{scouts:true});
        }
        assert.equal(d.phase,'finished');assert(trace.some(r=>r[1]==='assemble'));assert(trace.some(r=>r[1]==='approach'));
        assert(trace.some(r=>r[1]==='routes'),JSON.stringify(trace));assert(trace.some(r=>r[1]==='stage'||r[1]==='concentrated'));
        if(mode==='pincer')assert(trace.some(r=>r[1]==='stage'),JSON.stringify(trace));
        assert(!['planning-unavailable','formation-unavailable','no-progress','assembly-deadline','deadline'].includes(d.reason),JSON.stringify(trace));
        assert.equal(owned(w).length,0);const count=w.wingRequests.length;
        frame(w,trace.at(-1)[0]+1);assert.equal(w.wingRequests.length,count);assert.equal(owned(w).length,0);
        traces.push({mode,trace});
    }
    t.diagnostic(JSON.stringify(traces));
});


for(const name of ['openingDeploymentExperiment','secondaryObjectiveExperiment','oneScoutFlagExperiment',
    'squadPairExperiment','openingRouteProbeExperiment','openingJointProposalsExperiment',
    'supportLockedEngagementExperiment','combatApproachSupportExperiment'])test(`active wings reject ${name} before any route work`,async t=>{
    const w=await world(t,{configurationOverrides:{[name]:true}});const d=frame(w,1);
    assert.equal(d.reason,'incompatible-configuration');assert.equal(d.queries,0);assert.equal(w.wingRequests.length,0);
    assert.equal(owned(w).length,0);
});

for(const mode of [null,'unknown',0])test(`unknown active wing mode ${JSON.stringify(mode)} rejects before queries`,async t=>{
    const w=await world(t,{mode});assert.equal(frame(w,1).reason,'incompatible-configuration');assert.equal(w.wingRequests.length,0);
});

test('an unknown enable value stays disabled and does not suppress ordinary movement',async t=>{
    const off=await world(t,{enabled:false});frame(off,1);const expected=semantic(off.calls);
    const unknown=await world(t,{enabled:'true'});frame(unknown,1);
    assert.equal(unknown.wingPlan,undefined);assert.deepEqual(semantic(unknown.calls),expected);
});

test('incomplete or malformed native reports cannot authorize a step or fabricate progress',async t=>{
    const bad=[{path:[],incomplete:true,ops:1},{path:[],incomplete:false,ops:1},
        {path:[{x:99,y:99}],incomplete:false,ops:1},{path:[{x:NaN,y:1}],incomplete:false,ops:1},
        {path:Array(21).fill({x:1,y:1}),incomplete:false,ops:1},
        {path:[],incomplete:false,ops:1001},{path:[],incomplete:false,ops:undefined}];
    for(const report of bad){
        const w=await world(t);w.reportOverride=()=>report;const d=frame(w,1);
        assert.equal(d.phase,'assemble');assert(owned(w).every(r=>r.reason==='two-wing-hold'));
        assert(d.queries<=4);assert.equal(d.ops,d.queries*(report.ops<=1000?report.ops:0));
    }
});

test('a thrown native search/matrix/terrain failure releases once without retry',async t=>{
    for(const type of ['search','matrix','terrain']){
        const w=await world(t);
        if(type==='search')w.reportOverride=()=>{throw Error('controlled search');};
        if(type==='matrix')w.matrixThrow=true;
        if(type==='terrain')w.spacing.terrainAt=()=>undefined;
        const d=frame(w,1);assert.equal(d.phase,'finished');assert.equal(owned(w).length,0);
        const count=w.wingRequests.length;frame(w,2);assert.equal(w.wingRequests.length,count);
    }
});

test('no observed assembly displacement exhausts its fixed stall allowance and releases original movement',async t=>{
    const w=await world(t);let d=frame(w,1),deadline=w.wingPlan.state.deadline;
    for(let tick=2;tick<=8&&d.phase!=='finished';tick++){
        d=frame(w,tick);assert.equal(w.wingPlan.state.deadline,deadline);
    }
    assert.equal(d.phase,'finished');assert.equal(d.reason,'no-progress');assert.equal(owned(w).length,0);
    assert(moving(w).some(c=>c.method==='moveTo'));
});

test('formed move/stay outcomes retain both wings and partial shape loss releases before another query',async t=>{
    const w=await world(t);let d=frame(w,1),tick=1;
    while(d.phase==='assemble'){supply(w,{scouts:true});d=frame(w,++tick);}
    assert.equal(d.phase,'approach');const plan=w.wingPlan,ids=[...plan.moves.keys()];
    for(let mask=0;mask<4096;mask++){
        const friends=w.myCreeps.map(c=>({...c,...(ids.includes(c.id)&&mask&(1<<ids.indexOf(c.id))?plan.moves.get(c.id):{})}));
        for(const g of plan.state.groups)assert(secondaryStepSupport(friends,g.memberIds,new Map()));
    }
    const withheld=ids.find(id=>plan.moves.get(id));supply(w,{accept:id=>id!==withheld});
    const next=frame(w,++tick);assert.equal(next.phase,'finished');assert.equal(next.reason,'formation-broken');
    assert.equal(next.queries,0);assert.equal(owned(w).length,0);
});

test('overall deadline is pinned despite intermittent successful movement',async t=>{
    const w=await world(t);let d=frame(w,1),tick=1;
    while(d.phase==='assemble'){supply(w,{scouts:true});d=frame(w,++tick);}
    const deadline=w.wingPlan.state.deadline;
    while(d.phase!=='finished'&&tick<=deadline){
        if(tick%2===0)supply(w,{scouts:true});d=frame(w,++tick);
        assert.equal(w.wingPlan.state.deadline,deadline);
    }
    assert.equal(d.reason,'deadline');assert.equal(tick,deadline);assert.equal(owned(w).length,0);
});

test('existing escort ownership remains unchanged and wins before wing queries',async t=>{
    const w=await world(t,{configure:w=>{
        w.flags[0].my=true;Object.assign(w.enemies.find(c=>c.body.some(p=>p.type==='attack')),{x:44,y:40});
    }});
    const d=frame(w,1);assert.equal(d.reason,'priority-owner');assert.equal(d.queries,0);
    assert(w.logs.some(r=>r.type==='action-decision'&&/^escort-/.test(r.reason)));assert.equal(owned(w).length,0);
});

test('injury releases all wing ownership while ordinary healing and movement continue',async t=>{
    const w=await world(t);frame(w,1);const c=w.actor('blade');c.hits-=10;c.body.find(p=>p.hits>=10).hits-=10;
    const d=frame(w,2);assert.equal(d.reason,'member-unavailable');assert.equal(d.queries,0);assert.equal(owned(w).length,0);
    assert(w.calls.some(c=>c.method==='heal'||c.method==='rangedHeal'));assert(moving(w).some(c=>c.method==='moveTo'));
});

test('an ordinary emergency ranged retreat keeps its original execution',async t=>{
    const w=await world(t,{configure:w=>{
        Object.assign(w.actor('guardR2'),{x:50,y:50});
        const e=w.enemies.find(c=>c.body.some(p=>p.type==='attack'));Object.assign(e,{x:49,y:50});
    }});
    const d=frame(w,1);assert.equal(d.phase,'finished');assert.equal(d.queries,0);assert.equal(owned(w).length,0);
    assert(w.logs.some(r=>r.type==='action-decision'&&r.reason==='ranged-melee-retreat'));
});

test('duplicate ticks spend no new wing work; strict rewind starts a new observed match',async t=>{
    const w=await world(t);frame(w,1);const first=w.wingPlan.state;
    const duplicate=frame(w,1);assert.equal(duplicate.reason,'duplicate');assert.equal(duplicate.queries,0);assert.equal(owned(w).length,0);
    supply(w);frame(w,2);frame(w,1);
    assert.notEqual(w.wingPlan.state,first);assert.equal(w.wingPlan.state.startedAt,1);assert.equal(w.wingPlan.state.deadline,65);
});

test('unexplained displacement and unknown/dead members do not authorize another search',async t=>{
    for(const type of ['displacement','part','missing']){
        const w=await world(t);frame(w,1);
        if(type==='displacement')w.actor('blade').x+=3;
        if(type==='part'){
            const c=w.actor('medic');for(const p of c.body.filter(p=>p.type==='heal'))p.hits=0;
            c.hits=c.body.reduce((n,p)=>n+p.hits,0);
        }
        if(type==='missing'){
            const c=w.actor('guardM0');w.myCreeps.splice(w.myCreeps.indexOf(c),1);w.spacing.creeps.splice(w.spacing.creeps.indexOf(c),1);
        }
        const d=frame(w,2);assert.equal(d.phase,'finished');assert.equal(d.queries,0);assert.equal(owned(w).length,0);
    }
});

test('planning revalidates cached footprint reports against a newly occupied future cell',async t=>{
    const w=await world(t);let d=frame(w,1),tick=1;
    while(d.phase!=='routes'&&d.phase!=='finished'){supply(w,{scouts:true});d=frame(w,++tick);}
    assert.equal(d.phase,'routes');assert(w.wingPlan.state.prepared);
    const e=w.enemies.filter(c=>c.body.some(p=>p.type==='attack')).sort((a,b)=>b.y-a.y)[0];
    const target={x:e.x-1,y:e.y+1};assert.equal(range(e,target),1);
    assert(!w.spacing.creeps.some(c=>c.hits>0&&cell(c)===cell(target)));Object.assign(e,target);
    const next=frame(w,++tick);assert.equal(next.phase,'concentrated');assert.equal(next.reason,'pincer-route-unavailable');
    assert.equal(next.queries,2);assert(owned(w).every(r=>r.reason==='two-wing-hold'));
});

test('unknown wing enablement rejects active opening before its routes and is otherwise inactive',async t=>{
    const w=await world(t,{enabled:'true',opening:true});frame(w,1);
    assert.equal(w.wingPlan,undefined);assert.equal(w.wingRequests.length,0);
    assert.equal(w.d.phase,'finished');assert.equal(owned(w).length,0);
});

test('combat wing routing never introduces capture of a neutral or hostile flag',async t=>{
    const w=await world(t,{configure:w=>Object.assign(w.flags[0],{x:42,y:38})});frame(w,1);
    for(const s of w.wingPlan.state.slots??[])assert(!w.flags.some(f=>f.my!==true&&cell(f)===cell(s)));
    for(const r of w.wingRequests)for(const f of w.flags)if(f.my!==true)assert.equal(r.matrix.get(f.x,f.y),255);
});

test('diagnostic ownership masks identify the actual actors and actual attempts remain correlated',async t=>{
    const w=await world(t);const d=frame(w,1),ids=owned(w).map(r=>r.actorId);
    assert.equal(ids.length,12);
    assert(w.logs.filter(r=>r.type==='action-decision').every(validActionDecision));
    assert(w.logs.filter(r=>r.type==='action-attempt').every(validActionAttempt));
    const coverage=summarizeDiagnosticCoverage(w.logs.filter(r=>r.type==='game-state').map(JSON.stringify),
        w.logs.filter(r=>r.recordId).map(entry=>({entry,key:entry.recordId})));
    assert.deepEqual(coverage.completeTicks,[1]);assert.deepEqual(coverage.correlationIssues,[]);assert.deepEqual(coverage.gaps,[]);
    for(const [i,c]of w.spacing.creeps.entries())assert.equal(!!(d.ownedMask&(1<<i)),ids.includes(c.id));
    for(const r of owned(w))for(const a of r.actions){
        const attempt=w.logs.find(q=>q.type==='action-attempt'&&q.actionId===a.actionId);
        assert(attempt);assert.equal(attempt.actorId,r.actorId);assert.equal(attempt.method,'move');
    }
    const c=w.actor('blade');c.hits-=10;c.body.find(p=>p.hits>10).hits-=10;
    assert.equal(frame(w,2).ownedMask,0);assert.equal(owned(w).length,0);
});


test('an aliased native matrix clone cannot contaminate a route or authorize movement',async t=>{
    const w=await world(t);w.Matrix=class extends TestCostMatrix{clone(){return this;}};
    const d=frame(w,1);assert.equal(d.reason,'planning-unavailable');assert.equal(d.queries,0);assert.equal(owned(w).length,0);
});

test('wing telemetry stays bounded with worst-length escaped actor identifiers',async t=>{
    const w=await world(t);
    for(const c of w.spacing.creeps)c.id=(c.id+'-'+String(c.my)+'-').padEnd(128,'"');
    const d=frame(w,1);assert.equal(d.phase,'assemble');assert.equal(owned(w).length,12);
    assert(JSON.stringify(d).length<750);
});


test('birth-derived formation slots are geometric under rotation and reordered observations',async t=>{
    const first=await world(t);frame(first,1);const expected=first.wingPlan.state.slots;
    const rotate=p=>({x:99-p.y,y:p.x});
    const turned=await world(t,{configure:w=>{
        for(const c of w.spacing.creeps)Object.assign(c,rotate(c));
        for(const f of w.flags)Object.assign(f,rotate(f));
        w.spacing.creeps.reverse();
    }});frame(turned,1);assert.equal(turned.wingPlan.state.phase,'assemble');
    for(const slot of expected)assert.deepEqual(pos(turned.wingPlan.state.slots.find(s=>s.id===slot.id)),rotate(slot));
});


// Arena GameObject fields may be inherited accessors rather than enumerable
// own properties. Keep the actual API references; a spread is not a Creep copy.
function inheritedFields(w,fields){
    for(const c of w.spacing.creeps){
        const values=Object.fromEntries(fields.filter(k=>Object.hasOwn(c,k)).map(k=>[k,c[k]]));
        const prototype=Object.create(Object.getPrototypeOf(c));
        for(const name of Object.keys(values)){
            delete c[name];
            Object.defineProperty(prototype,name,{get(){return values[name];},set(value){values[name]=value;},configurable:true});
        }
        Object.setPrototypeOf(c,prototype);
    }
}
for(const fields of [['body'],['id','my','x','y','hits','hitsMax','fatigue','body']]){
    test(`real loop preserves inherited Arena fields through formation approach: ${fields.join(',')}`,async t=>{
        const w=await world(t);inheritedFields(w,fields);
        assert.equal(Object.hasOwn(w.myCreeps[0],'body'),false);
        let d,approached=false,staged=false;
        for(let tick=1;tick<=66;tick++){
            d=frame(w,tick);approached ||= d.phase==='approach';staged ||= d.phase==='stage';
            assert.notEqual(d.reason,'planning-unavailable',`tick${tick}: ${JSON.stringify(d)}`);
            if(d.phase==='finished')break;
            supply(w,{scouts:true});
        }
        assert(approached);assert(staged);assert.equal(d.reason,'contact-handoff');
        assert.equal(owned(w).length,0);
    });
}

// Generated component asymmetry, not a reconstruction of the retained map.
async function convergingApproach(t,mode='compact',configure=null){
    const {w,tick}=await approachWorld(t,mode,configure);
    const request=w.wingRequests.filter(r=>r.tick===tick)[1],f=w.wingPlan.state.forward;
    const lateral={x:request.from.x+(f.y?request.to.x-request.from.x:0),
        y:request.from.y+(f.x?request.to.y-request.from.y:0)};
    const blocks=[request.to,lateral];w.spacing.terrainAt=p=>blocks.some(q=>cell(p)===cell(q))?1:0;
    const first=frame(w,tick+1);assert.equal(first.phase,'approach');assert(first.routes.some(r=>r[0]===2&&r[1]===13));
    supply(w,{scouts:true});return {w,tick:tick+2};
}
function assertWingBatch(w){
    const plan=w.wingPlan,steps=[...plan.moves.values()].filter(Boolean),original=new Set(w.spacing.creeps.filter(c=>c.hits>0).map(cell));
    assert.equal(new Set(steps.map(cell)).size,steps.length);assert(steps.every(p=>!original.has(cell(p))));
    for(const g of plan.state.groups)assert(secondaryStepSupport(w.myCreeps,g.memberIds,plan.moves));
    for(const [i,c]of w.spacing.creeps.entries())assert.equal(!!(w.game.twoWing.ownedMask&(1<<i)),plan.moves.has(c.id));
    assert.equal(owned(w).length,12);assert.equal(moving(w).filter(c=>c.method==='move').length,steps.length);
}
for(const mirrored of [false,true])test(`compact joint convergence coordinates compatible native goals: mirrored=${mirrored}`,async t=>{
    const configure=mirrored?w=>{
        for(const c of [...w.spacing.creeps,...w.flags])Object.assign(c,{x:99-c.x,y:99-c.y});
        Object.assign(w.actor('scout1'),{x:5,y:5});Object.assign(w.actor('scout2'),{x:5,y:6});
    }:null;
    const {w,tick}=await convergingApproach(t,'compact',configure),deadline=w.wingPlan.state.deadline;
    const d=frame(w,tick);assert.equal(d.phase,'approach');assert.equal(d.reason,'approach-coordinating');
    assert.equal(d.queries,2);assert.equal(d.work.clones,2);assert.equal(d.routes.length,2);assert.equal(d.work.supportProofs,4);
    const s=w.wingPlan.state,g0=s.groups[0].memberIds,g1=s.groups[1].memberIds;
    assert([...g0,...g1].every(id=>w.wingPlan.moves.get(id)));assertWingBatch(w);
    assert(g0.every(id=>w.wingPlan.moves.get(id).y===w.actor(id).y));assert(d.routes.some(r=>r[1]===16));
    // Exhaustive independent move/stay observations. Supplied inputs do not
    // resolve an Arena command or certify preserved shape after partial arrival.
    const ids=[...w.wingPlan.moves.keys()],at=(id,mask)=>mask&(1<<ids.indexOf(id))?w.wingPlan.moves.get(id)??w.actor(id):w.actor(id);
    for(let mask=0;mask<4096;mask++)for(const g of s.groups){
        const healers=g.memberIds.filter(id=>w.actor(id).body.some(p=>p.type==='heal'&&p.hits>0));
        for(const id of g.memberIds.filter(id=>w.actor(id).body.some(p=>['attack','ranged_attack'].includes(p.type)&&p.hits>0)))
            assert(healers.some(h=>range(at(id,mask),at(h,mask))<=3));
    }
    supply(w,{scouts:true});const next=frame(w,tick+1);assert.equal(next.phase,'approach',JSON.stringify(next));assertWingBatch(w);
    assert.equal(w.wingPlan.state.deadline,deadline);assert.equal(w.wingPlan.state.lastWasPlanning,false);
    const coverage=summarizeDiagnosticCoverage(w.logs.filter(r=>r.type==='game-state').map(JSON.stringify),
        w.logs.filter(r=>r.recordId).map(entry=>({entry,key:entry.recordId})));
    assert.deepEqual(coverage.completeTicks,[tick+1]);assert.deepEqual(coverage.correlationIssues,[]);
});
for(const mode of ['pincer','concentrated'])test(`${mode} preserves release and smaller ceilings on the same joint convergence`,async t=>{
    const {w,tick}=await convergingApproach(t,mode),d=frame(w,tick);
    assert.equal(d.reason,'approach-step-unavailable');assert.equal(d.ownedMask,0);assert.equal(d.work.supportProofs,1);
    assert.equal(d.queries,2);assert.equal(owned(w).length,0);
});
test('compact coordination does not repair an observed partial whole-wing translation',async t=>{
    const {w,tick}=await convergingApproach(t),d=frame(w,tick);assert.equal(d.reason,'approach-coordinating');
    const movingIds=[...w.wingPlan.moves].filter(([,q])=>q).map(([id])=>id);assert.equal(movingIds.length,12);
    supply(w,{accept:id=>id!==movingIds[0]});const next=frame(w,tick+1);
    assert.equal(next.reason,'formation-broken');assert.equal(next.queries,0);assert.equal(next.ownedMask,0);
    assert(moving(w).some(c=>c.method==='moveTo'));
});
test('compact coordination consumes the original stall budget and never rearms after release',async t=>{
    const {w,tick}=await convergingApproach(t);let d=frame(w,tick);assert.equal(d.reason,'approach-coordinating');
    const deadline=w.wingPlan.state.deadline;
    for(let n=1;n<=3;n++){d=frame(w,tick+n);assert.equal(w.wingPlan.state.deadline,deadline);}
    assert.equal(d.reason,'no-progress');assert.equal(d.queries,0);assert.equal(owned(w).length,0);
    const requests=w.wingRequests.length;frame(w,tick+4);assert.equal(w.wingRequests.length,requests);assert.equal(owned(w).length,0);
});
test('compact coordination keeps prior-owner and injury release before any route work',async t=>{
    for(const owner of ['injury','escort']){
        const {w,tick}=await convergingApproach(t);frame(w,tick);assert.equal(w.game.twoWing.reason,'approach-coordinating');supply(w);
        if(owner==='injury'){const c=w.actor('blade');c.hits-=10;c.body.find(p=>p.hits>=10).hits-=10;}
        else Object.assign(w.flags[0],{my:true});
        // Explicit current ownership is checked by the same production entry
        // with the actual preceding runtime state, not a substituted policy.
        if(owner==='escort'){
            const r=planTwoWings({tick:tick+1,creeps:w.spacing.creeps,myCreeps:w.myCreeps,enemies:w.enemies,flags:w.flags},
                {...w.loop.getMembershipState(),lastTick:tick+1},w.wingPlan.state,
                {compatible:true,mode:'compact',search:w.searchPath,CostMatrix:w.Matrix,terrainAt:w.spacing.terrainAt,
                    flag:w.flags[0],escort:{healerId:w.wingPlan.state.groups[0].anchorId}});
            assert.equal(r.state.reason,'priority-owner');assert.equal(r.diagnostic.queries,0);assert.equal(r.moves,null);
        }else{const d=frame(w,tick+1);assert.equal(d.reason,'member-unavailable');assert.equal(d.queries,0);assert.equal(d.ownedMask,0);}
    }
});
test('equal-progress compact goal pairs release before native queries rather than arbitrating a wing',async t=>{
    const {w,tick,request}=await approachWorld(t,'compact');
    w.spacing.terrainAt=p=>cell(p)===cell(request.to)?1:0;
    const d=frame(w,tick+1);assert.equal(d.reason,'approach-step-unavailable');assert.equal(owned(w).length,0);
    assert.equal(d.queries,0);assert.equal(d.routes.length,2);assert(d.routes.every(r=>r[1]===18));
    assert.equal(d.routes[0][10],3);assert.equal(d.work.supportProofs,1);
});
test('compact joint approach can own a whole-wing hold while the peer takes its validated step',async t=>{
    const {w,tick}=await convergingApproach(t),s=w.wingPlan.state,a=w.actor(s.groups[0].anchorId);
    const r=w.wingRequests.filter(r=>r.tick===tick-1)[0],dx=r.to.x-r.from.x,dy=r.to.y-r.from.y;
    const blocks=[{x:a.x+dx,y:a.y+dy},{x:a.x+dx,y:a.y},{x:a.x,y:a.y+dy}],terrain=w.spacing.terrainAt;
    w.spacing.terrainAt=p=>blocks.some(q=>cell(p)===cell(q))?1:terrain(p);
    const d=frame(w,tick);assert.equal(d.reason,'approach-coordinating');assert.equal(d.queries,1);
    assert.equal(d.routes[0][1],17);assert.equal(d.routes[0][8],null);assert.equal(d.routes[0][9],null);
    assert(s.groups[0].memberIds.every(id=>w.wingPlan.moves.get(id)===null));
    assert(s.groups[1].memberIds.every(id=>w.wingPlan.moves.get(id)));assertWingBatch(w);
    const deadline=s.deadline;let released;
    for(let n=1;n<=3;n++){supply(w,{scouts:true});released=frame(w,tick+n);}
    assert.equal(released.reason,'no-progress');assert.equal(released.queries,0);assert.equal(w.wingPlan.state.deadline,deadline);
});
for(const kind of ['incomplete','detour','endpoint'])test(`compact joint ${kind} report cannot trigger a retry or an unverified component command`,async t=>{
    const {w,tick}=await convergingApproach(t);
    w.reportOverride=(from,to)=>kind==='incomplete'?{path:[],ops:4,incomplete:true}:
        kind==='endpoint'?{path:[{x:from.x,y:from.y-1}],ops:4,incomplete:false}:
        {path:[{x:from.x+1,y:from.y-1},{x:to.pos.x+1,y:to.pos.y},to.pos],ops:4,incomplete:false};
    const d=frame(w,tick);assert.equal(d.phase,'finished');assert.equal(d.reason,'approach-route-unavailable');
    assert.equal(d.queries,2);assert.equal(d.routes.length,2);assert.equal(owned(w).length,0);
});

test('compact adjacent approach enumerates at most sixteen physical goal pairs with bounded escaped-ID diagnostics',async t=>{
    const {w,tick}=await approachWorld(t,'compact',w=>{
        const actors=new Map(w.spacing.creeps.map(c=>[c.id,c]));
        // Renamed scouts are outside the helper's separately supplied scout
        // lines, which use original action IDs; do not infer their displacement.
        Object.assign(w.actor('scout1'),{x:5,y:5});Object.assign(w.actor('scout2'),{x:5,y:6});
        for(const c of actors.values())c.id=(c.id+'-'+String(c.my)+'-').padEnd(128,'"');
        w.actor=id=>actors.get(id)??w.spacing.creeps.find(c=>c.id===id);
        w.spacing.creeps.reverse();
    });
    assert.equal(w.game.twoWing.work.approachPairs,16);assert.equal(w.game.twoWing.queries,2);assertWingBatch(w);
    assert(JSON.stringify(w.game.twoWing).length<750);supply(w,{scouts:true});frame(w,tick+1);
});

// Invented outer-edge obstacle after acquired shape. No retained map/body reads.
async function obstacleApproach(t,mode='compact',mirrored=false,mirrorReports=true){
    const {w,tick}=await approachWorld(t,mode,w=>{
        for(const e of w.enemies)e.y+=20;
        if(mirrored){
            // Explicit mirrored generated API tie order; no policy changes.
            if(mirrorReports)w.searchDirections=[[-1,0],[-1,1],[-1,-1],[0,1],[0,-1],[1,0],[1,1],[1,-1]];
            for(const c of [...w.spacing.creeps,...w.flags])Object.assign(c,{x:99-c.x,y:99-c.y});
            Object.assign(w.actor('scout1'),{x:5,y:5});Object.assign(w.actor('scout2'),{x:5,y:6});
        }
    });
    const state=w.wingPlan.state,a=w.actor(state.groups[0].anchorId),f=state.forward,p={x:-f.y,y:f.x};
    const blocks=[[1,1],[0,1],[3,0]].map(([u,v])=>({x:a.x+f.x*u+p.x*v,y:a.y+f.y*u+p.y*v}));
    assert(blocks.every(p=>!w.spacing.creeps.some(c=>c.hits>0&&cell(c)===cell(p))));
    w.spacing.terrainAt=p=>blocks.some(q=>cell(q)===cell(p))?1:0;
    const hold=frame(w,tick+1);assert.equal(hold.reason,'approach-coordinating');assert.equal(hold.routes[0][1],17);
    supply(w,{scouts:true});return {w,tick:tick+2};
}
for(const mirrored of [false,true])test(`compact obstacle detour escapes inward blockage and reaches pinned native goals: mirrored=${mirrored}`,async t=>{
    const {w,tick}=await obstacleApproach(t,'compact',mirrored),d=frame(w,tick);
    assert.equal(d.phase,'approach',JSON.stringify({d,requests:w.wingRequests.filter(r=>r.tick===tick).map(r=>({from:r.from,to:r.to,first:r.reportedFirst}))}));assert.equal(d.reason,'approach-detouring');
    assert.equal(d.queries,2);assert.equal(d.work.clones,4);assert.equal(d.routes.length,4);assert.equal(d.work.supportProofs,4);
    assert(d.routes.slice(0,2).every(r=>r[1]===19&&r[8]===null&&r[9]===null));
    assert(d.routes.slice(2).every(r=>[0,20].includes(r[1])&&r[9]>1));assertWingBatch(w);
    const goals=w.wingPlan.state.detourGoals.map(pos),deadline=w.wingPlan.state.deadline;
    let at=tick;
    for(;at<tick+20;){
        supply(w,{scouts:true});
        if(w.wingPlan.state.groups.every((g,i)=>cell(w.actor(g.anchorId))===cell(goals[i])))break;
        const next=frame(w,++at);assert.equal(next.phase,'approach',JSON.stringify(next));assert.equal(next.reason,'approach-detouring');
        assert.deepEqual(w.wingPlan.state.detourGoals,goals);assert.equal(w.wingPlan.state.deadline,deadline);
        assert(next.queries<=2&&next.work.clones<=2);assertWingBatch(w);
    }
    assert(at<tick+20,'native detour completed within the existing route bound');
    frame(w,at+1);assert.equal(w.wingPlan.state.detourGoals,null);
    assert.equal(w.wingPlan.state.deadline,deadline);t.diagnostic(JSON.stringify({mirrored,detourSelected:tick,detourArrived:at+1,deadline}));
});

async function selectedDetour(t){
    const {w,tick}=await obstacleApproach(t),d=frame(w,tick);assert.equal(d.reason,'approach-detouring');return {w,tick};
}
test('detour coordinates actual native steps and reserves both pinned destination footprints',async t=>{
    const {w,tick}=await selectedDetour(t),state=w.wingPlan.state,requests=w.wingRequests.filter(r=>r.tick===tick);
    assert.equal(requests.length,2);assert.equal(w.game.twoWing.work.detourPairs,3);
    assert(w.game.twoWing.routes.some(r=>r[1]===20&&r[8]!==null&&r[9]>0));
    for(let i=0;i<2;i++){
        assert.equal(requests[i].matrix.get(state.detourGoals[1-i].x,state.detourGoals[1-i].y),255);
        for(const id of state.groups[i].memberIds)if(w.wingPlan.moves.get(id)){
            const anchor=w.actor(state.groups[i].anchorId),first=requests[i].reportedFirst;
            assert.deepEqual(w.wingPlan.moves.get(id),{x:w.actor(id).x+first.x-anchor.x,y:w.actor(id).y+first.y-anchor.y});
        }
    }
    const ids=[...w.wingPlan.moves.keys()],at=(id,mask)=>mask&(1<<ids.indexOf(id))?w.wingPlan.moves.get(id)??w.actor(id):w.actor(id);
    for(let mask=0;mask<4096;mask++)for(const g of state.groups){
        const healers=g.memberIds.filter(id=>w.actor(id).body.some(p=>p.type==='heal'&&p.hits>0));
        for(const id of g.memberIds.filter(id=>w.actor(id).body.some(p=>['attack','ranged_attack'].includes(p.type)&&p.hits>0)))
            assert(healers.some(h=>range(at(id,mask),at(h,mask))<=3));
    }
});
test('different valid native tie ordering may release the detour on arrival skew without another attempt',async t=>{
    const {w,tick}=await obstacleApproach(t,'compact',true,false);let d=frame(w,tick),at=tick;
    while(d.phase!=='finished'&&at<tick+20){supply(w,{scouts:true});d=frame(w,++at);}
    assert.equal(d.reason,'detour-arrival-skew');assert.equal(owned(w).length,0);
    assert.equal(w.wingPlan.state.deadline,65);const q=w.wingRequests.length;frame(w,at+1);assert.equal(w.wingRequests.length,q);
});
test('detour partial observation loses shape and releases before any more native work',async t=>{
    const {w,tick}=await selectedDetour(t),first=[...w.wingPlan.moves].find(([,q])=>q)[0];supply(w,{accept:id=>id!==first});
    const d=frame(w,tick+1);assert.equal(d.reason,'formation-broken');assert.equal(d.queries,0);assert.equal(d.ownedMask,0);
});
test('detour does not replenish an already consumed per-wing stall allowance',async t=>{
    const {w,tick}=await selectedDetour(t);let d,at=tick;
    do{d=frame(w,++at);assert.equal(w.wingPlan.state.deadline,65);}while(d.phase!=='finished'&&at<tick+3);
    assert.equal(d.reason,'no-progress');assert.equal(at,tick+1);assert.equal(d.queries,0);assert.equal(owned(w).length,0);
});
for(const change of ['injury','fatigue','flag'])test(`detour ${change} releases the complete batch before query work`,async t=>{
    const {w,tick}=await selectedDetour(t);supply(w,{scouts:true});
    if(change==='injury'){const c=w.actor('blade');c.hits-=10;c.body.find(p=>p.hits>=10).hits-=10;}
    if(change==='fatigue')w.actor('blade').fatigue=1;
    if(change==='flag')Object.assign(w.flags[0],w.wingPlan.state.detourGoals[0],{my:false});
    const d=frame(w,tick+1);assert.equal(d.reason,{injury:'member-unavailable',fatigue:'member-fatigue',flag:'detour-goals-unavailable'}[change]);
    assert.equal(d.queries,0);assert.equal(d.ownedMask,0);
});
for(const kind of ['incomplete','unknown-ops','wrong-endpoint','oversize'])test(`detour ${kind} native report never authorizes a substitute step or retry`,async t=>{
    const {w,tick}=await obstacleApproach(t);
    w.reportOverride=(from,to)=>kind==='incomplete'?{path:[],incomplete:true,ops:1000}:
        kind==='unknown-ops'?{path:[{x:from.x+1,y:from.y}],incomplete:false}:
        kind==='wrong-endpoint'?{path:[{x:from.x+1,y:from.y}],incomplete:false,ops:1}:
        {path:Array.from({length:21},(_,i)=>({x:from.x+i+1,y:from.y})),incomplete:false,ops:1};
    const d=frame(w,tick);assert.equal(d.reason,'approach-route-unavailable');assert.equal(d.queries,2);
    assert.equal(d.routes.length,4);assert(d.routes.slice(0,2).every(r=>r[1]===19));assert.equal(owned(w).length,0);
});
test('unknown terrain in the extended detour rectangle fails closed before a native request',async t=>{
    const {w,tick}=await obstacleApproach(t),a=w.actor(w.wingPlan.state.groups[0].anchorId),terrain=w.spacing.terrainAt;
    w.spacing.terrainAt=p=>p.x>a.x+4?undefined:terrain(p);
    const d=frame(w,tick);assert.equal(d.reason,'planning-unavailable');assert.equal(d.queries,0);assert.equal(owned(w).length,0);
    assert(d.routes.some(r=>r[1]===11));
});

function removeObserved(w,id){
    const c=w.actor(id);assert(c);w.myCreeps.splice(w.myCreeps.indexOf(c),1);w.spacing.creeps.splice(w.spacing.creeps.indexOf(c),1);return c;
}
for(const count of [1,2])test(`compact continuation retains its twelve bound combat actors with ${count} known scouts absent`,async t=>{
    const {w,tick}=await approachWorld(t,'compact'),groups=w.wingPlan.state.groups.map(g=>[...g.memberIds]),deadline=w.wingPlan.state.deadline;
    for(const id of ['scout1','scout2'].slice(0,count))removeObserved(w,id);
    const d=frame(w,tick+1);assert.equal(d.phase,'approach');assert.equal(owned(w).length,12);assertWingBatch(w);
    assert.equal(w.loop.getMembershipState().members.filter(m=>m.role==='scout'&&m.presence==='missing').length,count);
    assert.deepEqual(w.wingPlan.state.groups.map(g=>g.memberIds),groups);assert.equal(w.wingPlan.state.deadline,deadline);
    supply(w);if(count===2)w.spacing.creeps.reverse();const next=frame(w,tick+2);assert.equal(next.phase,'approach');assertWingBatch(w);
    assert.equal(w.wingPlan.state.startedAt,1);assert.equal(w.wingPlan.state.deadline,deadline);
    const coverage=summarizeDiagnosticCoverage(w.logs.filter(r=>r.type==='game-state').map(JSON.stringify),w.logs.filter(r=>r.recordId).map(entry=>({entry,key:entry.recordId})));
    assert.deepEqual(coverage.completeTicks,[tick+2]);assert.deepEqual(coverage.correlationIssues,[]);
});

test('compact birth admission still requires both scouts and the complete fourteen-unit roster',async t=>{
    const w=await world(t,{mode:'compact',configure:w=>removeObserved(w,'scout1')}),d=frame(w,1);
    assert.equal(d.reason,'observation-unavailable');assert.equal(d.queries,0);assert.equal(d.ownedMask,0);
});
for(const mode of ['pincer','concentrated'])test(`${mode} keeps its original full-roster continuation requirement`,async t=>{
    const {w,tick}=await approachWorld(t,mode);removeObserved(w,'scout1');
    const d=frame(w,tick+1);assert.equal(d.reason,'observation-unavailable');assert.equal(d.queries,0);assert.equal(owned(w).length,0);
});
test('a known missing scout may return under unchanged membership without rearming or reshuffling',async t=>{
    const {w,tick}=await approachWorld(t,'compact'),c=removeObserved(w,'scout1'),groups=w.wingPlan.state.groups.map(g=>[...g.memberIds]);
    frame(w,tick+1);assert.equal(owned(w).length,12);supply(w);
    w.myCreeps.push(c);w.spacing.creeps.push(c);w.distinct();const d=frame(w,tick+2);
    assert.equal(d.phase,'approach');assert.equal(owned(w).length,12);assert.equal(w.wingPlan.state.deadline,65);
    const member=w.loop.getMembershipState().members.find(m=>m.id===c.id);assert.equal(member.presence,'present');assert.equal(member.late,false);
    assert.deepEqual(w.wingPlan.state.groups.map(g=>g.memberIds),groups);
});
test('a late replacement scout cannot fill a missing original scout identity',async t=>{
    const {w,tick}=await approachWorld(t,'compact'),c=removeObserved(w,'scout1');c.id='unexpected-scout';w.myCreeps.push(c);w.spacing.creeps.push(c);
    const d=frame(w,tick+1);assert.equal(d.reason,'binding-changed');assert.equal(d.queries,0);assert.equal(owned(w).length,0);
    assert.equal(w.loop.getMembershipState().members.find(m=>m.id===c.id).late,true);
});
for(const failure of ['combat-missing','combat-injury','combat-fatigue'])test(`known scout absence never bypasses ${failure}`,async t=>{
    const {w,tick}=await approachWorld(t,'compact');removeObserved(w,'scout1');
    if(failure==='combat-missing')removeObserved(w,'blade');
    if(failure==='combat-injury'){w.actor('blade').hits-=10;w.actor('blade').body.find(p=>p.hits>=10).hits-=10;}
    if(failure==='combat-fatigue')w.actor('blade').fatigue=1;
    const d=frame(w,tick+1);assert.equal(d.phase,'finished');assert.equal(d.queries,0);assert.equal(owned(w).length,0);
    assert.equal(d.reason,{'combat-missing':'composition-unavailable','combat-injury':'member-unavailable','combat-fatigue':'member-fatigue'}[failure]);
});
test('known scout absence cannot reset the original displacement stall allowance',async t=>{
    const {w,tick}=await approachWorld(t,'compact');removeObserved(w,'scout1');removeObserved(w,'scout2');let d,at=tick;
    do{d=frame(w,++at);assert.equal(w.wingPlan.state.deadline,65);}while(d.phase!=='finished'&&at<tick+4);
    assert.equal(d.reason,'no-progress');assert.equal(d.queries,0);assert.equal(owned(w).length,0);
});
test('continuing with absent scouts still rejects inconsistent observations and retained external ownership',async t=>{
    const {w,tick}=await approachWorld(t,'compact'),previous=w.wingPlan.state;
    const context={compatible:true,mode:'compact',flag:w.flags[0],search:w.searchPath,CostMatrix:w.Matrix,terrainAt:w.spacing.terrainAt};
    const observation={tick:tick+1,creeps:w.spacing.creeps,myCreeps:w.myCreeps.filter(c=>c.id!=='scout1'),enemies:w.enemies,flags:w.flags};
    const membership={...w.loop.getMembershipState(),lastTick:tick+1};
    const inconsistent=planTwoWings(observation,membership,previous,context);assert.equal(inconsistent.state.reason,'observation-unavailable');assert.equal(inconsistent.diagnostic.queries,0);
    removeObserved(w,'scout1');removeObserved(w,'scout2');frame(w,tick+1);assert.equal(owned(w).length,12);
    const owner=planTwoWings({...observation,tick:tick+2,creeps:w.spacing.creeps,myCreeps:w.myCreeps},
        {...w.loop.getMembershipState(),lastTick:tick+2},w.wingPlan.state,{...context,externalMoves:new Map([['retained-scout-reservation',null]])});
    assert.equal(owner.state.reason,'priority-owner');assert.equal(owner.diagnostic.queries,0);assert.equal(owner.moves,null);
});

test('known scout absence during initial assembly retains the original combat assignment',async t=>{
    const w=await world(t,{mode:'compact'});frame(w,1);const slots=w.wingPlan.state.slots.map(s=>[s.id,s.group]);
    removeObserved(w,'scout1');removeObserved(w,'scout2');const d=frame(w,2);
    assert.equal(d.phase,'assemble');assert.equal(owned(w).length,12);assert.equal(w.wingPlan.state.deadline,65);
    assert.deepEqual(w.wingPlan.state.slots.map(s=>[s.id,s.group]),slots);assert.equal(w.wingPlan.state.scoutIds.length,2);
});
test('known scout absence during contact reform preserves separate wing support proofs',async t=>{
    const {w,tick}=await compactReform(t);removeObserved(w,'scout1');removeObserved(w,'scout2');
    const d=frame(w,tick+1);assert.equal(d.phase,'reform');assert.equal(owned(w).length,12);
    assert(d.work.supportProofs<=10);assert.equal(w.wingPlan.state.deadline,65);
    for(const g of w.wingPlan.state.groups)assert(secondaryStepSupport(w.myCreeps,g.memberIds,w.wingPlan.moves));
});

// Invented boundary observations, not a reconstruction of a retained match.
// Translate the whole observed enemy army to isolate the two reform gates.
function placeArmedFront(w,{forwardGap=12,lateralGap=0,from=null}={}){
    const state=w.wingPlan.state,f=state.forward,p={x:-f.y,y:f.x};
    const project=(q,v)=>q.x*v.x+q.y*v.y;
    const anchors=state.groups.map(g=>w.actor(g.anchorId));
    const centre={x:(anchors[0].x+anchors[1].x)/2,y:(anchors[0].y+anchors[1].y)/2};
    const fighters=w.enemies.filter(c=>c.body.some(b=>b.hits>0&&['attack','ranged_attack'].includes(b.type)));
    const front=Math.min(...fighters.map(c=>project(c,f)));
    const lateral=fighters.reduce((n,c)=>n+project(c,p),0)/fighters.length;
    const u=project(from??centre,f)+forwardGap-front,v=project(from??centre,p)-1+lateralGap-lateral;
    assert(Number.isInteger(u)&&Number.isInteger(v));
    for(const c of w.enemies){c.x+=f.x*u+p.x*v;c.y+=f.y*u+p.y*v;}
    w.distinct();return {forwardGap,lateralGap,centre};
}
for(const mirrored of [false,true])test(`reform timing isolates lateral alignment from safe forward proximity: mirrored=${mirrored}`,async t=>{
    const configure=mirrored?w=>{
        for(const c of [...w.spacing.creeps,...w.flags])Object.assign(c,{x:99-c.x,y:99-c.y});
        Object.assign(w.actor('scout1'),{x:5,y:5});Object.assign(w.actor('scout2'),{x:5,y:6});
    }:null;
    const {w,tick}=await approachWorld(t,'compact',configure),deadline=w.wingPlan.state.deadline;
    placeArmedFront(w,{forwardGap:12,lateralGap:12});
    const d=frame(w,tick+1);
    assert.equal(d.phase,'approach',JSON.stringify(d));assert.equal(w.wingPlan.state.contactReformed,undefined);
    assert.equal(w.wingPlan.state.reformDeadline,undefined);assert.equal(owned(w).length,12);
    assert.equal(d.queries,2);assert.equal(w.wingPlan.state.deadline,deadline);assertWingBatch(w);
    assert(!w.logs.some(r=>r.type==='healer-escort'&&r.event==='assign'));
    t.diagnostic(JSON.stringify({mirrored,forwardGap:12,lateralGap:12,phase:d.phase,reason:d.reason}));
});
test('reform timing aligned control selects the existing planning hold at the same forward gap',async t=>{
    const {w,tick}=await approachWorld(t,'compact'),deadline=w.wingPlan.state.deadline;
    const members=w.wingPlan.state.groups.map(g=>[...g.memberIds]);placeArmedFront(w,{forwardGap:12,lateralGap:0});
    const d=frame(w,tick+1);assert.equal(d.phase,'reform');assert.equal(d.reason,'contact-reform-selected');
    assert.equal(d.queries,0);assert.equal(owned(w).length,12);assert(owned(w).every(r=>r.actions.length===0));
    assert.equal(w.wingPlan.state.deadline,deadline);assert.equal(w.wingPlan.state.reformDeadline,Math.min(deadline,tick+1+32));
    assert.deepEqual(w.wingPlan.state.groups.map(g=>g.memberIds),members);
});
test('reform timing real escort acquisition preempts an off-axis compact approach before route work',async t=>{
    const {w,tick}=await approachWorld(t,'compact');
    const f=w.wingPlan.state.forward,combat=w.myCreeps.filter(c=>c.body.some(b=>['attack','ranged_attack','heal'].includes(b.type)));
    const lead=combat.filter(c=>c.body.some(b=>b.type==='attack')).reduce((a,b)=>a.x*f.x+a.y*f.y>b.x*f.x+b.y*f.y?a:b);
    // A single declared boundary input, not a legal jump/engine trajectory claim.
    placeArmedFront(w,{forwardGap:5,lateralGap:7,from:lead});w.flags[0].my=true;
    assert(w.myCreeps.every(c=>c.hits===c.hitsMax&&c.fatigue===0));
    const queries=w.wingRequests.length,d=frame(w,tick+1);
    const assignment=w.logs.find(r=>r.type==='healer-escort'&&r.event==='assign');
    assert(assignment,JSON.stringify(w.logs.filter(r=>r.type==='healer-escort')));assert.equal(assignment.reason,'local-engagement');
    assert.equal(d.reason,'priority-owner');assert.equal(d.phase,'finished');assert.equal(d.queries,0);assert.equal(d.ownedMask,0);
    assert.equal(w.wingRequests.length,queries);assert.equal(owned(w).length,0);assert.equal(w.wingPlan.state.contactReformed,undefined);
    assert(decision(w,assignment.healerId).reason.startsWith('escort-'));
    frame(w,tick+2);assert.equal(w.wingRequests.length,queries);assert.equal(owned(w).length,0);
});

async function stagedReform(t,configure=null){
    const w=await world(t,{mode:'staged',configure}),trace=[];let tick=0,d;
    do{
        if(tick)supply(w,{scouts:true});d=frame(w,++tick);trace.push([tick,d.phase,d.reason]);
    }while(!['reform','finished'].includes(d.phase)&&tick<65);
    assert.equal(d.phase,'reform',JSON.stringify(trace));return {w,tick,trace};
}
test('staged preparation overlaps bounded distant travel before contact reform',async t=>{
    const w=await world(t,{mode:'staged'});let tick=0,d,anchors=null,deadline=null;
    do{
        if(tick)supply(w,{scouts:true});d=frame(w,++tick);deadline??=w.wingPlan.state.deadline;
        assert.equal(w.wingPlan.state.deadline,deadline);
        if(d.phase==='approach'){
            const f=w.wingPlan.state.forward,now=w.wingPlan.state.groups.map(g=>{const c=w.actor(g.anchorId);return c.x*f.x+c.y*f.y;});
            if(anchors)assert(now.every((u,i)=>u>=anchors[i]&&u-anchors[i]<=1),'alignment advances by at most one cell');anchors=now;
        }
    }while(!['reform','finished'].includes(d.phase)&&tick<65);
    assert.equal(d.phase,'reform');assert(tick<20);assert.equal(d.queries,0);assert.equal(owned(w).length,12);
    const f=w.wingPlan.state.forward,at=w.wingPlan.state.groups.map(g=>{const c=w.actor(g.anchorId);return c.x*f.x+c.y*f.y;});
    assert(at.every((u,i)=>u>=anchors[i]&&u-anchors[i]<=1));assert.equal(deadline,65);assert.equal(w.wingPlan.state.reformDeadline,tick+32);
    assert(owned(w).every(r=>r.actions.length===0));
    t.diagnostic(JSON.stringify({stagedReformTick:tick,forwardAnchorCoordinates:at,deadline}));
});
for(const mirrored of [false,true])test(`staged preparation completes before advancing to an actual combat handoff: mirrored=${mirrored}`,async t=>{
    const w=await world(t,{mode:'staged',configure:w=>{
        for(const e of w.enemies)e.x-=10;
        if(mirrored){
            w.searchDirections=[[-1,0],[-1,1],[-1,-1],[0,1],[0,-1],[1,0],[1,1],[1,-1]];
            for(const c of [...w.spacing.creeps,...w.flags])Object.assign(c,{x:99-c.x,y:99-c.y});
            Object.assign(w.actor('scout1'),{x:5,y:5});Object.assign(w.actor('scout2'),{x:5,y:6});
        }
    }}),trace=[];let d,reformCompleted=null,groups=null;
    for(let tick=1;tick<=65;tick++){
        d=frame(w,tick);trace.push([tick,d.phase,d.reason]);assert(d.phase!=='finished'||w.wingPlan.state.groups,JSON.stringify(d));groups??=w.wingPlan.state.groups.map(g=>g.memberIds);
        assert.deepEqual(w.wingPlan.state.groups.map(g=>g.memberIds),groups);assert.equal(w.wingPlan.state.deadline,65);
        if(d.phase==='reform'){
            const moves=w.wingPlan.moves,movers=[...moves].filter(([,q])=>q).map(([id])=>id);
            assert(movers.length<=4);
            for(let mask=0;mask<1<<movers.length;mask++)for(const g of w.wingPlan.state.groups){
                const partial=new Map([...moves].map(([id,q])=>[id,mask&(1<<movers.indexOf(id))?q:null]));
                assert(secondaryStepSupport(w.myCreeps,g.memberIds,partial));
            }
        }
        if(w.wingPlan.state.contactReformed)reformCompleted??=tick;
        if(d.phase==='finished')break;supply(w,{scouts:true});
    }
    assert(reformCompleted<35,JSON.stringify(trace));assert.equal(d.reason,'contact-handoff',JSON.stringify(trace));
    const fire=w.calls.filter(c=>['attack','rangedAttack'].includes(c.method));assert(fire.length>0);assert.equal(owned(w).length,0);
    const q=w.wingRequests.length;frame(w,w.tick+1);assert.equal(w.wingRequests.length,q);
    t.diagnostic(JSON.stringify({mirrored,trace,reformCompleted,actualAttackAttempts:fire.length}));
});

test('staged overlapping travel reaches contact before the original enemy-frame bound',async t=>{
    const outcomes={};
    for(const mode of ['compact','staged']){
        const w=await world(t,{mode,configure:w=>{for(const e of w.enemies)e.x-=10;}}),trace=[];let d,reformedAt=null;
        for(let tick=1;tick<=65;tick++){
            if(tick>1){supply(w,{scouts:true});if(tick>=12&&tick%3===0)for(const e of w.enemies)e.x--;w.distinct();}
            d=frame(w,tick);trace.push([tick,d.phase,d.reason]);if(w.wingPlan.state.contactReformed)reformedAt??=tick;
            if(d.phase==='finished')break;
        }
        outcomes[mode]={trace,reformedAt,terminalReason:d.reason,terminalTick:w.tick};
    }
    assert(outcomes.staged.reformedAt<outcomes.compact.reformedAt,JSON.stringify(outcomes));
    assert.equal(outcomes.compact.terminalReason,'contact-handoff',JSON.stringify(outcomes));
    assert.equal(outcomes.staged.terminalReason,'contact-handoff',JSON.stringify(outcomes));
    t.diagnostic(JSON.stringify(outcomes));
});
test('staged default-off operation keeps the original command stream and spends no searches',async t=>{
    const a=await world(t,{enabled:false,mode:'pincer'});frame(a,1);
    const b=await world(t,{enabled:false,mode:'staged'});frame(b,1);
    assert.deepEqual(semantic(b.calls),semantic(a.calls));assert.equal(b.wingPlan,undefined);assert.equal(b.wingRequests.length,0);
});
test('staged configuration rejects competing experiments and unknown modes before route work',async t=>{
    for(const name of ['openingDeploymentExperiment','secondaryObjectiveExperiment','firstContactApproachExperiment','rangedScreenExperiment']){
        const w=await world(t,{mode:'staged',configurationOverrides:{[name]:true}}),d=frame(w,1);
        assert.equal(d.reason,'incompatible-configuration');assert.equal(d.queries,0);assert.equal(d.ownedMask,0);
    }
    const w=await world(t,{mode:'STAGED'}),d=frame(w,1);assert.equal(d.reason,'incompatible-configuration');assert.equal(d.queries,0);
});
for(const kind of ['injury','fatigue','enemy-jump','flag-cell','gap','external-owner'])test(`staged preparation retains fail-closed ${kind} release`,async t=>{
    const {w,tick}=await stagedReform(t),state=w.wingPlan.state;let next=tick+1;
    if(kind==='injury'){w.actor('blade').hits--;w.actor('blade').body[0].hits--;}
    if(kind==='fatigue')w.actor('blade').fatigue=1;
    if(kind==='enemy-jump')w.enemies.at(-1).x+=2;
    if(kind==='flag-cell')Object.assign(w.flags[0],pos(w.actor(state.groups[0].anchorId)));
    if(kind==='gap')next++;
    if(kind==='external-owner'){
        const r=planTwoWings({tick:next,myCreeps:w.myCreeps,enemies:w.enemies,creeps:w.spacing.creeps,flags:w.flags},
            {...w.loop.getMembershipState(),lastTick:next},state,{compatible:true,mode:'staged',flag:w.flags[0],
                search:()=>assert.fail('no query'),CostMatrix:TestCostMatrix,terrainAt:()=>0,externalMoves:new Map([['scout1',null]])});
        assert.equal(r.state.reason,'priority-owner');assert.equal(r.diagnostic.queries,0);assert.equal(r.moves,null);return;
    }
    const d=frame(w,next);assert.equal(d.phase,'finished');assert.equal(d.queries,0);assert.equal(owned(w).length,0);
    assert.equal(d.reason,{injury:'member-unavailable',fatigue:'member-fatigue','enemy-jump':'enemy-observation-changed','flag-cell':'contact-slots-unavailable',gap:'observation-gap'}[kind]);
    const q=w.wingRequests.length;frame(w,next+1);assert.equal(w.wingRequests.length,q);assert.equal(owned(w).length,0);
});
test('staged reform accepts only the pinned scouts being absent and preserves production membership',async t=>{
    const {w,tick}=await stagedReform(t),groups=w.wingPlan.state.groups.map(g=>g.memberIds),membership=w.loop.getMembershipState().squads;
    removeObserved(w,'scout1');removeObserved(w,'scout2');const d=frame(w,tick+1);
    assert.equal(d.phase,'reform');assert.equal(owned(w).length,12);assert.deepEqual(w.wingPlan.state.groups.map(g=>g.memberIds),groups);
    assert.deepEqual(w.loop.getMembershipState().squads,membership);assert.equal(w.wingPlan.state.deadline,65);
    for(const g of w.wingPlan.state.groups)assert(secondaryStepSupport(w.myCreeps,g.memberIds,w.wingPlan.moves));
});
test('staged reform owned holds consume the original stall budget and cannot extend the deadline',async t=>{
    const {w,tick}=await stagedReform(t);let d;
    for(let at=tick+1;at<=tick+3;at++){d=frame(w,at);assert.equal(d.phase,'reform');assert.equal(w.wingPlan.state.deadline,65);assert.equal(owned(w).length,12);}
    d=frame(w,tick+4);assert.equal(d.reason,'no-progress');assert.equal(d.queries,0);assert.equal(owned(w).length,0);
});
test('staged formed advance proves all4096 outcomes and releases an observed partial translation',async t=>{
    const {w,tick}=await stagedReform(t);let at=tick,d=w.game.twoWing;
    while(d.phase==='reform'){supply(w,{scouts:true});d=frame(w,++at);}
    assert.equal(d.phase,'approach');assert.equal([...w.wingPlan.moves.values()].filter(Boolean).length,12);assertWingBatch(w);
    const {moves,state}=w.wingPlan,ids=[...moves.keys()];
    for(let mask=0;mask<4096;mask++)for(const g of state.groups)
        assert(secondaryStepSupport(w.myCreeps,g.memberIds,new Map(ids.map((id,i)=>[id,mask&(1<<i)?moves.get(id):null]))));
    const coverage=summarizeDiagnosticCoverage(w.logs.filter(r=>r.type==='game-state').map(JSON.stringify),w.logs.filter(r=>r.recordId).map(entry=>({entry,key:entry.recordId})));
    assert.deepEqual(coverage.completeTicks,[at]);assert.deepEqual(coverage.correlationIssues,[]);
    const selected=[...moves].find(([,q])=>q)[0];supply(w,{accept:id=>id===selected});d=frame(w,++at);
    assert.equal(d.reason,'formation-broken');assert.equal(d.queries,0);assert.equal(d.ownedMask,0);
});

test('staged alignment rejects a native forward detour at the fourteen-cell preparation boundary',async t=>{
    const w=await world(t,{mode:'staged'});let tick=0,d;
    do{if(tick)supply(w,{scouts:true});d=frame(w,++tick);}while(d.phase==='assemble'&&tick<21);
    assert.equal(d.phase,'approach');const f=w.wingPlan.state.forward;
    placeArmedFront(w,{forwardGap:14,lateralGap:12});
    w.reportOverride=(from,to)=>({incomplete:false,ops:3,path:[{x:from.x+f.x,y:from.y+f.y},{x:to.pos.x+f.x,y:to.pos.y+f.y},pos(to.pos)]});
    d=frame(w,tick+1);assert.equal(d.reason,'staging-forward-step');assert.equal(d.queries,2);assert.equal(owned(w).length,0);
});
test('staged preparation still yields to actual escort acquisition before any wing route work',async t=>{
    const w=await world(t,{mode:'staged'});let tick=0,d;
    do{if(tick)supply(w,{scouts:true});d=frame(w,++tick);}while(d.phase==='assemble'&&tick<21);
    assert.equal(d.phase,'approach');const f=w.wingPlan.state.forward;
    const lead=w.myCreeps.filter(c=>c.body.some(b=>b.type==='attack')).reduce((a,b)=>a.x*f.x+a.y*f.y>b.x*f.x+b.y*f.y?a:b);
    placeArmedFront(w,{forwardGap:5,lateralGap:7,from:lead});w.flags[0].my=true;
    d=frame(w,tick+1);const assignment=w.logs.find(r=>r.type==='healer-escort'&&r.event==='assign');assert(assignment);
    assert.equal(d.reason,'priority-owner');assert.equal(d.queries,0);assert.equal(owned(w).length,0);
    assert(decision(w,assignment.healerId).reason.startsWith('escort-'));
});

async function stagedLateralWall(t,{mirrored=false,blockedAlternative=false}={}){
    const w=await world(t,{mode:'staged',configure:w=>{
        for(const e of w.enemies)e.y+=20;
        if(mirrored){
            w.searchDirections=[[-1,0],[-1,1],[-1,-1],[0,1],[0,-1],[1,0],[1,1],[1,-1]];
            for(const c of [...w.spacing.creeps,...w.flags])Object.assign(c,{x:99-c.x,y:99-c.y});
            Object.assign(w.actor('scout1'),{x:5,y:5});Object.assign(w.actor('scout2'),{x:5,y:6});
        }
    }});let tick=0,d;
    do{if(tick)supply(w,{scouts:true});d=frame(w,++tick);}while(d.phase==='assemble'&&tick<21);
    assert.equal(d.phase,'approach');
    // Isolate the pure-lateral regime at its declared preparation boundary.
    // Distant alignment now legitimately uses a different diagonal waypoint.
    supply(w,{scouts:true});
    placeArmedFront(w,{forwardGap:14,lateralGap:20});d=frame(w,++tick);assert.equal(d.phase,'approach');
    const state=w.wingPlan.state,f=state.forward;
    const r=w.wingRequests.find(q=>q.tick===tick),root=state.slots.find(s=>s.id===state.groups[0].anchorId);
    const slot=state.slots.find(s=>s.group===0&&s.type==='ranged_attack');
    const wall={x:r.to.x+slot.x-root.x,y:r.to.y+slot.y-root.y};
    const alternative={x:r.to.x-f.x,y:r.to.y-f.y},blocks=[wall,...(blockedAlternative?[alternative]:[])];
    assert(blocks.every(p=>!w.spacing.creeps.some(c=>c.hits>0&&cell(c)===cell(p))));
    w.spacing.terrainAt=p=>blocks.some(q=>cell(q)===cell(p))?1:0;
    return {w,tick,request:r,alternative,wall};
}
for(const mirrored of [false,true])test(`staged lateral wall uses one backward-side native goal without a query retry: mirrored=${mirrored}`,async t=>{
    const {w,tick,request,alternative}=await stagedLateralWall(t,{mirrored}),before=w.wingRequests.length,d=frame(w,tick+1);
    assert.equal(d.phase,'approach',JSON.stringify(d));assert.equal(d.queries,2);assert.equal(d.work.clones,2);assert.equal(d.routes.length,2);
    const row=d.routes.find(r=>r[0]===1);assert.equal(row[1],21);assert.deepEqual(row.slice(4,6),[request.to.x,request.to.y]);
    assert.deepEqual(row.slice(6,8),[alternative.x,alternative.y]);assert.equal(row[9],1);assert.equal(row[10],null);
    const queries=w.wingRequests.slice(before);assert.equal(queries.length,2);assert.deepEqual(queries[0].to,alternative);assertWingBatch(w);
    const ids=[...w.wingPlan.moves.keys()];for(let mask=0;mask<4096;mask++)for(const g of w.wingPlan.state.groups)
        assert(secondaryStepSupport(w.myCreeps,g.memberIds,new Map(ids.map((id,i)=>[id,mask&(1<<i)?w.wingPlan.moves.get(id):null]))));
    const deadline=w.wingPlan.state.deadline;let at=tick+1,next=d;
    while(next.phase==='approach'&&at<40){supply(w,{scouts:true});next=frame(w,++at);assert.equal(w.wingPlan.state.deadline,deadline);}
    assert.equal(next.phase,'reform',JSON.stringify(next));assert.equal(deadline,65);
    t.diagnostic(JSON.stringify({mirrored,redirectAt:tick+1,reformAt:at,deadline}));
});
test('staged lateral wall and blocked backward-side footprint decline without an arbitrary forward escape',async t=>{
    const {w,tick}=await stagedLateralWall(t,{blockedAlternative:true}),d=frame(w,tick+1);
    assert.equal(d.reason,'approach-route-unavailable');assert.equal(d.routes[0][1],6);assert.equal(d.queries,1);assert.equal(owned(w).length,0);
});
for(const kind of ['incomplete','missing-ops','wrong-endpoint','two-step'])test(`staged lateral redirect rejects ${kind} reports without a second query`,async t=>{
    const {w,tick}=await stagedLateralWall(t),f=w.wingPlan.state.forward;
    w.reportOverride=(from,to)=>{
        const back={x:from.x-f.x,y:from.y-f.y};
        return kind==='incomplete'?{incomplete:true,path:[],ops:1000}:
            kind==='missing-ops'?{incomplete:false,path:[pos(to.pos)]}:
            kind==='wrong-endpoint'?{incomplete:false,path:[back],ops:1}:
            {incomplete:false,path:[back,pos(to.pos)],ops:2};
    };
    const d=frame(w,tick+1);assert.equal(d.reason,'approach-route-unavailable');assert.equal(d.queries,2);assert.equal(d.work.clones,2);
    assert.equal(d.routes[0][1],{incomplete:7,'missing-ops':8,'wrong-endpoint':10,'two-step':15}[kind]);assert.equal(owned(w).length,0);
    const q=w.wingRequests.length;frame(w,tick+2);assert.equal(w.wingRequests.length,q);
});
test('staged lateral redirect does not repair a partial formed displacement',async t=>{
    const {w,tick}=await stagedLateralWall(t);frame(w,tick+1);const id=[...w.wingPlan.moves].find(([,q])=>q)[0];
    supply(w,{accept:actor=>actor===id});const d=frame(w,tick+2);
    assert.equal(d.reason,'formation-broken');assert.equal(d.queries,0);assert.equal(d.ownedMask,0);
});
test('staged lateral redirect cannot enter an unowned flag in its backward footprint',async t=>{
    const {w,tick,alternative}=await stagedLateralWall(t);Object.assign(w.flags[0],alternative,{my:false});
    const d=frame(w,tick+1);assert.equal(d.reason,'approach-route-unavailable');assert.equal(d.routes[0][1],6);assert.equal(d.queries,1);assert.equal(owned(w).length,0);
});

for(const advancing of [false,true])test(`diagonal separation retains lifetime and movement-priority limits after overlapping travel: advancing=${advancing}`,async t=>{
    const outcomes={};
    for(const mode of ['compact','staged']){
        const w=await world(t,{mode,configure:w=>{for(const e of w.enemies)e.y+=52;}}),trace=[];let d,reformedAt=null;
        for(let tick=1;tick<=65;tick++){
            if(tick>1){supply(w,{scouts:true});if(advancing&&tick>=12&&tick%3===0)for(const e of w.enemies){e.x--;e.y--;}w.distinct();}
            d=frame(w,tick);if(!trace.length||trace.at(-1)[1]!==d.phase||trace.at(-1)[2]!==d.reason)trace.push([tick,d.phase,d.reason]);
            if(w.wingPlan.state.contactReformed)reformedAt??=tick;
            if(d.phase==='finished')break;
        }
        const ownFirstStepConflicts=[];
        for(const r of w.wingRequests.filter(q=>q.tick===w.tick&&q.reportedFirst)){
            const group=w.wingPlan.state.groups.find(g=>cell(w.actor(g.anchorId))===cell(r.from));
            if(!group)continue;
            const delta={x:r.reportedFirst.x-r.from.x,y:r.reportedFirst.y-r.from.y};
            for(const id of group.memberIds){
                const c=w.actor(id),target={x:c.x+delta.x,y:c.y+delta.y},occupant=w.myCreeps.find(q=>cell(q)===cell(target));
                if(occupant)ownFirstStepConflicts.push({actor:id,target,occupant:occupant.id});
            }
        }
        outcomes[mode]={trace,reformedAt,terminalReason:d.reason,terminalTick:w.tick,ownFirstStepConflicts};assert.equal(w.wingPlan.state.deadline,65);
        assert.equal(owned(w).length,0);const queries=w.wingRequests.length;frame(w,w.tick+1);assert.equal(w.wingRequests.length,queries);
    }
    t.diagnostic(JSON.stringify({advancing,outcomes}));
    assert.equal(outcomes.compact.terminalReason,advancing?'assembly-pressure':'deadline');
    assert.equal(outcomes.staged.terminalReason,advancing?'movement-priority':'deadline');
    assert.equal(outcomes.staged.ownFirstStepConflicts.length,0);
    assert.equal(outcomes.staged.reformedAt,advancing?49:60);
    assert(outcomes.staged.trace.some(row=>row[0]===outcomes.staged.reformedAt&&row[1]==='concentrated'));
    assert.equal(outcomes.staged.terminalTick,advancing?53:65);
});

for(const diagonal of [false,true])test(`staged formed matrices reject every immediate own-cell conflict while preserving the origin: diagonal=${diagonal}`,async t=>{
    const {w,tick}=await stagedReform(t,diagonal?w=>{for(const e of w.enemies)e.y+=52;}:null);let at=tick,d=w.game.twoWing;
    while(d.phase==='reform'){supply(w,{scouts:true});d=frame(w,++at);}
    const requests=w.wingRequests.filter(r=>r.tick===at);assert.equal(requests.length,2);let rejected=0;
    for(const request of requests){
        const group=w.wingPlan.state.groups.find(g=>cell(w.actor(g.anchorId))===cell(request.from));assert(group);
        assert.notEqual(request.matrix.get(request.from.x,request.from.y),255,'the occupied source is valid');
        const members=group.memberIds.map(id=>w.actor(id)),ownCells=new Set(members.map(cell));
        for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++)if(dx||dy){
            if(!members.some(c=>ownCells.has(cell({x:c.x+dx,y:c.y+dy}))))continue;
            rejected++;assert.equal(request.matrix.get(request.from.x+dx,request.from.y+dy),255,'first-step own occupancy must reach the native matrix');
        }
    }
    assert(rejected>0);assert.equal(d.phase,diagonal?'concentrated':'approach');assertWingBatch(w);
});

test('staged first-step masking does not reserve the same old cells along farther route guidance',async t=>{
    const {w,tick}=await stagedReform(t);let at=tick;
    while(w.game.twoWing.phase==='reform'){supply(w,{scouts:true});frame(w,++at);}
    let witnesses=0;const f=w.wingPlan.state.forward;
    for(const r of w.wingRequests.filter(q=>q.tick===at)){
        const group=w.wingPlan.state.groups.find(g=>cell(w.actor(g.anchorId))===cell(r.from)),members=group.memberIds.map(id=>w.actor(id));
        const target={x:r.from.x+f.x*2,y:r.from.y+f.y*2},cells=members.map(c=>({x:c.x+f.x*2,y:c.y+f.y*2}));
        if(!cells.some(p=>members.some(c=>cell(c)===cell(p))))continue;
        assert(!cells.some(p=>w.spacing.creeps.some(c=>!group.memberIds.includes(c.id)&&cell(c)===cell(p))));
        assert.notEqual(r.matrix.get(target.x,target.y),255);witnesses++;
    }
    assert(witnesses>0,'the mask is a first-step constraint, not a permanent trail reservation');
});
test('staged first-step occupancy is rebuilt after actual observed translation without retaining stale cells',async t=>{
    const {w,tick}=await stagedReform(t);let at=tick;
    while(w.game.twoWing.phase==='reform'){supply(w,{scouts:true});frame(w,++at);}
    const old=w.wingPlan.state.groups.map(g=>pos(w.actor(g.anchorId)));supply(w,{scouts:true});const d=frame(w,++at);
    assert.equal(d.phase,'approach');assertWingBatch(w);const requests=w.wingRequests.filter(r=>r.tick===at);assert.equal(requests.length,2);
    for(let i=0;i<2;i++){
        const r=requests[i],group=w.wingPlan.state.groups.find(g=>cell(w.actor(g.anchorId))===cell(r.from));assert.notDeepEqual(r.from,old[i]);
        const members=group.memberIds.map(id=>w.actor(id)),own=new Set(members.map(cell));
        for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++)if(dx||dy){
            const targets=members.map(c=>({x:c.x+dx,y:c.y+dy}));
            if(targets.some(q=>own.has(cell(q))))assert.equal(r.matrix.get(r.from.x+dx,r.from.y+dy),255);
        }
        assert.notEqual(r.matrix.get(r.from.x,r.from.y),255);
    }
});
test('the older compact mode keeps its original route matrix and decisions',async t=>{
    const {w,tick}=await compactReform(t);let at=tick;
    while(w.game.twoWing.phase==='reform'){supply(w,{scouts:true});frame(w,++at);}
    let unmasked=0;
    for(const r of w.wingRequests.filter(q=>q.tick===at)){
        const group=w.wingPlan.state.groups.find(g=>cell(w.actor(g.anchorId))===cell(r.from)),members=group.memberIds.map(id=>w.actor(id)),own=new Set(members.map(cell));
        for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++)if((dx||dy)&&members.some(c=>own.has(cell({x:c.x+dx,y:c.y+dy})))&&r.matrix.get(r.from.x+dx,r.from.y+dy)!==255)unmasked++;
    }
    assert(unmasked>0);assert.equal(w.wingPlan.state.mode,'compact');
});
test('a native report crossing the staged first-step mask releases rather than bypassing current-cell admission',async t=>{
    const {w,tick}=await stagedReform(t);let at=tick;
    while(w.game.twoWing.phase==='reform'){supply(w,{scouts:true});frame(w,++at);}
    w.reportOverride=(from,to,options)=>{
        const group=w.wingPlan.state.groups.find(g=>cell(w.actor(g.anchorId))===cell(from)),members=group.memberIds.map(id=>w.actor(id)),own=new Set(members.map(cell));
        for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++)if((dx||dy)&&members.some(c=>own.has(cell({x:c.x+dx,y:c.y+dy})))){
            const q={x:from.x+dx,y:from.y+dy};assert.equal(options.costMatrix.get(q.x,q.y),255);return {incomplete:false,path:[q],ops:1};
        }
        assert.fail('expected compact own-cell conflict');
    };
    const d=frame(w,at+1);assert.equal(d.reason,'approach-route-unavailable');assert.equal(d.queries,2);assert.equal(d.work.clones,2);
    assert(d.routes.every(r=>r[1]===9));assert.equal(owned(w).length,0);const q=w.wingRequests.length;frame(w,at+2);assert.equal(w.wingRequests.length,q);
});

for(const diagonal of [false,true])test(`staged compact steering geometry admits four cardinal rigid steps under own occupancy: diagonal=${diagonal}`,async t=>{
    const {w,tick}=await stagedReform(t,diagonal?w=>{for(const e of w.enemies)e.y+=52;}:null);let at=tick;
    while(w.game.twoWing.phase==='reform'){supply(w,{scouts:true});frame(w,++at);}
    const {groups,forward:f}=w.wingPlan.state,options=[];
    for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++)if(dx||dy){
        const clear=groups.map(g=>{
            const members=g.memberIds.map(id=>w.actor(id)),current=new Set(members.map(cell));
            return members.every(c=>!current.has(cell({x:c.x+dx,y:c.y+dy})));
        });
        options.push({dx,dy,clear});
    }
    const common=options.filter(o=>o.clear.every(Boolean)).map(({dx,dy})=>({x:dx,y:dy}));
    assert.deepEqual(common.map(cell).sort(),['-1,0','0,-1','0,1','1,0']);
    const ownRestricted=groups.map((g,i)=>({members:g.memberIds.length,perpendicularStepAvailable:options.some(o=>o.clear[i]&&o.dx*(-f.y)+o.dy*f.x!==0)}));
    assert(ownRestricted.every(g=>g.perpendicularStepAvailable));
    assert.equal(w.wingPlan.state.deadline,65);assert.equal(w.game.twoWing.phase,diagonal?'concentrated':'approach');assertWingBatch(w);
    t.diagnostic(JSON.stringify({diagonal,forward:f,commonOwnClearSteps:common,ownRestricted,scope:'Own current cells only; terrain/foreign occupancy/support may narrow these directions further. No engine movement or rule relaxation.'}));
});

test('staged runtime contact slots match the qualified lateral-clearance geometry while old compact keeps its template',async t=>{
    for(const mode of ['compact','staged']){
        const {w}=mode==='staged'?await stagedReform(t):await compactReform(t),state=w.wingPlan.state;
        // This reference fixture requires explicit flag existence; the loop
        // transport's generated flags omit it. Declare it only for the reference.
        const expected=compactContactSlots({friends:w.myCreeps,enemies:w.enemies,groups:state.groups,flags:w.flags.map(f=>({...f,exists:true}))},mode==='staged'?'lateral':'original');
        assert(expected);assert.deepEqual(state.slots.map(s=>[s.id,pos(s)]).sort(),[...expected].sort());
        assert.equal(state.deadline,65);assert.equal(state.mode,mode);
    }
});
test('staged runtime can use a native outward corridor around a forward obstacle without assuming vacating',async t=>{
    const {w,tick}=await stagedReform(t);let at=tick;
    while(w.game.twoWing.phase==='reform'){supply(w,{scouts:true});frame(w,++at);}
    const state=w.wingPlan.state,f=state.forward,p={x:-f.y,y:f.x},anchor=w.actor(state.groups[0].anchorId);
    // A forward footprint obstruction on the peer-facing edge leaves
    // the outward route inside the existing two-cell route margin.
    const wall={x:anchor.x+2*f.x-p.x*state.groups[0].side,y:anchor.y+2*f.y-p.y*state.groups[0].side};
    assert(!w.spacing.creeps.some(c=>c.hits>0&&cell(c)===cell(wall)));w.spacing.terrainAt=q=>cell(q)===cell(wall)?1:0;
    const before=w.wingRequests.length,d=frame(w,at+1);assert.equal(d.phase,'approach',JSON.stringify(d));
    assert.equal(d.queries,2);assert.equal(d.work.clones,2);assert.equal(w.wingRequests.length-before,2);assertWingBatch(w);
    const request=w.wingRequests[before],delta={x:request.reportedFirst.x-request.from.x,y:request.reportedFirst.y-request.from.y};
    assert.equal(delta.x*f.x+delta.y*f.y,0);assert.equal(Math.abs(delta.x*p.x+delta.y*p.y),1);
    assert.deepEqual(w.wingPlan.moves.get(state.groups[0].anchorId),request.reportedFirst);
    const ids=[...w.wingPlan.moves.keys()];for(let mask=0;mask<4096;mask++)for(const g of state.groups)
        assert(secondaryStepSupport(w.myCreeps,g.memberIds,new Map(ids.map((id,i)=>[id,mask&(1<<i)?w.wingPlan.moves.get(id):null]))));
    t.diagnostic(JSON.stringify({tick:at+1,wall,firstNativeDelta:delta,queries:d.queries,deadline:state.deadline}));
});

test('staged lateral clearance still rejects independently returned inward routes with colliding final destinations',async t=>{
    const {w,tick}=await stagedReform(t);let at=tick;
    while(w.game.twoWing.phase==='reform'){supply(w,{scouts:true});frame(w,++at);}
    const state=w.wingPlan.state,f=state.forward,p={x:-f.y,y:f.x},anchor=w.actor(state.groups[0].anchorId);
    const wall={x:anchor.x+2*f.x+p.x*state.groups[0].side,y:anchor.y+2*f.y+p.y*state.groups[0].side};
    w.spacing.terrainAt=q=>cell(q)===cell(wall)?1:0;const before=w.wingRequests.length,d=frame(w,at+1);
    assert.equal(d.reason,'approach-step-unavailable');assert.equal(d.queries,2);assert.equal(owned(w).length,0);
    const targets=[];for(const r of w.wingRequests.slice(before)){
        const g=state.groups.find(g=>cell(w.actor(g.anchorId))===cell(r.from)),delta={x:r.reportedFirst.x-r.from.x,y:r.reportedFirst.y-r.from.y};
        for(const id of g.memberIds){const c=w.actor(id);targets.push(cell({x:c.x+delta.x,y:c.y+delta.y}));}
    }
    assert(new Set(targets).size<targets.length,'the unchanged final admission prevents a future-destination collision');
    const q=w.wingRequests.length;frame(w,at+2);assert.equal(w.wingRequests.length,q);
});

async function stagedContact(t,vertical=false){
    const w=await world(t,{mode:'staged',configure:w=>{
        for(const e of w.enemies)if(vertical){e.x-=45;e.y+=40;}else e.x-=10;
    }});let tick=0,d;
    do{if(tick)supply(w,{scouts:true});d=frame(w,++tick);}while(!['concentrated','finished'].includes(d.phase)&&tick<65);
    assert.equal(d.phase,'concentrated',JSON.stringify(d));return {w,tick};
}
for(const vertical of [false,true])test(`staged contact goals follow the observed front but keep their lateral lanes: vertical=${vertical}`,async t=>{
    const {w,tick}=await stagedContact(t,vertical),state=w.wingPlan.state,f=state.forward,p={x:-f.y,y:f.x};
    const initial=state.goals.map(g=>pos(g.control)),enemy=pos(state.enemy);supply(w,{scouts:true});
    for(const e of w.enemies){e.x+=-f.x+p.x;e.y+=-f.y+p.y;}w.distinct();
    const d=frame(w,tick+1);assert.equal(d.phase,'concentrated',JSON.stringify(d));assert.equal(d.queries,2);assertWingBatch(w);
    assert.deepEqual(w.wingPlan.state.enemy,enemy);assert.equal(w.wingPlan.state.deadline,65);
    const requests=w.wingRequests.filter(q=>q.tick===tick+1);assert.equal(requests.length,2);
    for(let i=0;i<2;i++){
        const expected={x:initial[i].x-f.x,y:initial[i].y-f.y};
        assert.deepEqual(w.wingPlan.state.goals[i].control,expected);assert.deepEqual(requests[i].to,expected);
        assert.equal(expected.x*p.x+expected.y*p.y,initial[i].x*p.x+initial[i].y*p.y);
    }
});

test('staged front refresh never repins the original enemy frame or permits a third-cell advance',async t=>{
    const {w,tick}=await stagedContact(t),state=w.wingPlan.state,f=state.forward,enemy=pos(state.enemy),goals=state.goals.map(g=>pos(g.control));
    for(let n=1;n<=3;n++){
        supply(w,{scouts:true});for(const e of w.enemies){e.x-=f.x;e.y-=f.y;}w.distinct();
        const d=frame(w,tick+n);assert.equal(w.wingPlan.state.deadline,65);assert.deepEqual(w.wingPlan.state.enemy,enemy);
        if(n<3){
            assert.equal(d.phase,'concentrated');assertWingBatch(w);
            assert.deepEqual(w.wingPlan.state.goals.map(g=>g.control),goals.map(p=>({x:p.x-f.x*n,y:p.y-f.y*n})));
        }else{assert.equal(d.reason,'enemy-frame-changed');assert.equal(d.queries,0);assert.equal(owned(w).length,0);}
    }
});
test('staged refreshed goals cannot hide absent displacement or replenish stalls',async t=>{
    const {w,tick}=await stagedContact(t),f=w.wingPlan.state.forward;
    for(let n=1;n<=3;n++){
        for(const e of w.enemies){e.x-=f.x;e.y-=f.y;}
        const d=frame(w,tick+n);assert.equal(w.wingPlan.state.deadline,65);
        if(n<3){assert.equal(d.phase,'concentrated');assert.deepEqual(w.wingPlan.state.stalls,[n,n]);}
        else{assert.equal(d.reason,'no-progress');assert.equal(d.queries,0);assert.equal(owned(w).length,0);}
    }
});
test('staged current-front goals still reject neutral flags before any capture command',async t=>{
    const {w,tick}=await stagedContact(t),state=w.wingPlan.state,f=state.forward;
    supply(w,{scouts:true});for(const e of w.enemies){e.x-=f.x;e.y-=f.y;}
    Object.assign(w.flags[0],{x:state.goals[0].control.x-f.x,y:state.goals[0].control.y-f.y,my:false});
    const d=frame(w,tick+1);assert.equal(d.reason,'wing-route-unavailable');assert.equal(d.queries,2);assert.equal(owned(w).length,0);
    assert.equal(w.flags[0].my,false);assert(d.routes.some(r=>r[1]===7));
});
test('old compact contact keeps its original pinned goals under a tolerated enemy advance',async t=>{
    const w=await world(t,{mode:'compact',configure:w=>{for(const e of w.enemies)e.x-=10;}});let tick=0,d;
    do{if(tick)supply(w,{scouts:true});d=frame(w,++tick);}while(!['concentrated','finished'].includes(d.phase)&&tick<65);
    assert.equal(d.phase,'concentrated');const state=w.wingPlan.state,goals=state.goals.map(g=>pos(g.control)),f=state.forward;
    supply(w,{scouts:true});for(const e of w.enemies){e.x-=f.x;e.y-=f.y;}frame(w,tick+1);
    assert.deepEqual(w.wingPlan.state.goals.map(g=>g.control),goals);assert.deepEqual(w.wingPlan.state.enemy,state.enemy);
});

for(const mirrored of [false,true])test(`staged diagonal staging overlaps distant forward and lateral progress: mirrored=${mirrored}`,async t=>{
    const w=await world(t,{mode:'staged',configure:w=>{
        for(const e of w.enemies)e.y+=52;
        if(mirrored){
            w.searchDirections=[[-1,0],[-1,1],[-1,-1],[0,1],[0,-1],[1,0],[1,1],[1,-1]];
            for(const c of [...w.spacing.creeps,...w.flags])Object.assign(c,{x:99-c.x,y:99-c.y});
            Object.assign(w.actor('scout1'),{x:5,y:5});Object.assign(w.actor('scout2'),{x:5,y:6});
        }
    }});let tick=0,d;
    do{if(tick)supply(w,{scouts:true});d=frame(w,++tick);}while(d.phase==='assemble'&&tick<21);
    assert.equal(d.phase,'approach');assert.equal(d.queries,2);
    const state=w.wingPlan.state,f=state.forward,p={x:-f.y,y:f.x};assert.equal(state.contactReformed,undefined);
    for(const g of state.groups){
        const a=w.actor(g.anchorId),q=w.wingPlan.moves.get(a.id);
        assert.equal((q.x-a.x)*f.x+(q.y-a.y)*f.y,1,'use one distant forward cell during alignment');
        assert.equal(Math.abs((q.x-a.x)*p.x+(q.y-a.y)*p.y),1);
    }
    assertWingBatch(w);assert.equal(state.deadline,65);assert.equal(d.work.approachPairs,16);
    const ids=[...w.wingPlan.moves.keys()];
    for(let mask=0;mask<4096;mask++)for(const g of state.groups)
        assert(secondaryStepSupport(w.myCreeps,g.memberIds,new Map(ids.map((id,i)=>[id,mask&(1<<i)?w.wingPlan.moves.get(id):null]))));
});

for(const gap of [14,15])test(`staged overlapping travel preserves the fourteen-cell preparation gap: initial=${gap}`,async t=>{
    const w=await world(t,{mode:'staged'});let tick=0,d;
    do{if(tick)supply(w,{scouts:true});d=frame(w,++tick);}while(d.phase==='assemble'&&tick<21);
    placeArmedFront(w,{forwardGap:gap,lateralGap:12});
    const forward=()=>{
        const f=w.wingPlan.state.forward;
        return w.wingPlan.state.groups.map(g=>{const a=w.actor(g.anchorId),q=w.wingPlan.moves.get(a.id);return (q.x-a.x)*f.x+(q.y-a.y)*f.y;});
    };
    d=frame(w,++tick);assert.equal(d.phase,'approach');assert.deepEqual(forward(),[gap-14,gap-14]);assertWingBatch(w);
    supply(w,{scouts:true});d=frame(w,++tick);assert.equal(d.phase,'approach');assert.deepEqual(forward(),[0,0]);assertWingBatch(w);
    assert.equal(w.wingPlan.state.deadline,65);assert.equal(w.wingPlan.state.contactReformed,undefined);
});
for(const partial of [false,true])test(`staged overlapping travel releases observed ${partial?'partial':'absent'} displacement without rearming`,async t=>{
    const w=await world(t,{mode:'staged',configure:w=>{for(const e of w.enemies)e.y+=52;}});let tick=0,d;
    do{if(tick)supply(w,{scouts:true});d=frame(w,++tick);}while(d.phase==='assemble'&&tick<21);
    assertWingBatch(w);const initial=w.wingPlan.state.groups.map(g=>g.memberIds);
    if(partial){
        const id=w.wingPlan.state.groups[0].anchorId;supply(w,{accept:actor=>actor===id});d=frame(w,++tick);
    }else for(let n=0;n<3;n++)d=frame(w,++tick);
    assert.equal(d.reason,partial?'formation-broken':'no-progress');assert.equal(d.queries,0);assert.equal(d.ownedMask,0);assert.equal(owned(w).length,0);
    assert.deepEqual(w.wingPlan.state.groups.map(g=>g.memberIds),initial);assert.equal(w.wingPlan.state.deadline,65);
    const queries=w.wingRequests.length;frame(w,++tick);assert.equal(w.wingRequests.length,queries);assert.equal(owned(w).length,0);
});

test('boxed-in staged diagonal alignment releases before queries rather than borrowing the long forward detour',async t=>{
    const w=await world(t,{mode:'staged',configure:w=>{for(const e of w.enemies)e.y+=52;}});let tick=0,d;
    do{if(tick)supply(w,{scouts:true});d=frame(w,++tick);}while(d.phase==='assemble'&&tick<21);
    const occupied=new Set(w.spacing.creeps.filter(c=>c.hits>0).map(cell));
    w.spacing.terrainAt=p=>occupied.has(cell(p))?0:1;
    d=frame(w,++tick);assert.equal(d.reason,'approach-step-unavailable');assert.equal(d.queries,0);
    assert.equal(d.work.clones,2);assert.equal(d.work.approachPairs,1);assert.equal(d.ownedMask,0);assert.equal(owned(w).length,0);
    assert(d.routes.every(r=>r[1]===18));assert.equal(w.wingPlan.state.detourGoals,undefined);assert.equal(w.wingPlan.state.deadline,65);
    const queries=w.wingRequests.length;frame(w,++tick);assert.equal(w.wingRequests.length,queries);
});

for(const mirrored of [false,true])test(`staged long diagonal lower bound rules out a scheduling-only deadline fix: mirrored=${mirrored}`,async t=>{
    const w=await world(t,{mode:'staged',configure:w=>{
        for(const e of w.enemies)e.y+=52;
        if(mirrored){
            w.searchDirections=[[-1,0],[-1,1],[-1,-1],[0,1],[0,-1],[1,0],[1,1],[1,-1]];
            for(const c of [...w.spacing.creeps,...w.flags])Object.assign(c,{x:99-c.x,y:99-c.y});
            Object.assign(w.actor('scout1'),{x:5,y:5});Object.assign(w.actor('scout2'),{x:5,y:6});
        }
    }}),birth=new Map(w.myCreeps.map(c=>[c.id,pos(c)])),trace=[];
    let d,assemblySteps,lateralSteps,reformSteps,contactSteps,reformedAt;
    const project=(q,v)=>q.x*v.x+q.y*v.y;
    for(let tick=1;tick<=65;tick++){
        if(tick>1)supply(w,{scouts:true});d=frame(w,tick);
        const state=w.wingPlan.state,f=state.forward,p={x:-f.y,y:f.x};
        assemblySteps??=state.slots.reduce((n,s)=>n+range(s,birth.get(s.id)),0);
        if(d.phase==='approach'&&!state.contactReformed){
            const anchors=state.groups.map(g=>w.actor(g.anchorId));
            const centre={x:(anchors[0].x+anchors[1].x)/2,y:(anchors[0].y+anchors[1].y)/2};
            const fighters=w.enemies.filter(c=>c.body.some(b=>b.hits>0&&['attack','ranged_attack'].includes(b.type)));
            lateralSteps??=Math.ceil(Math.max(0,Math.abs(fighters.reduce((n,c)=>n+project(c,p),0)/fighters.length+1-project(centre,p))-2));
            const front=Math.min(...fighters.map(c=>project(c,f)));
            assert(front-project(centre,f)>=14);
            const next=anchors.map(a=>w.wingPlan.moves.get(a.id)??a);
            assert(front-(project(next[0],f)+project(next[1],f))/2>=14,'supplied staging steps retain the observed front floor');
        }
        if(d.reason==='contact-reform-selected'){
            reformSteps=state.slots.reduce((n,s)=>n+range(s,w.actor(s.id)),0);
            const reaches=state.groups.map(g=>{
                const anchor=state.slots.find(s=>s.id===g.anchorId);
                return Math.max(...state.slots.filter(s=>g.memberIds.includes(s.id)&&['attack','ranged_attack'].includes(s.type))
                    .map(s=>project(s,f)-project(anchor,f)+(s.type==='attack'?1:3)));
            });
            contactSteps=Math.ceil(Math.max(0,14-Math.min(...reaches)));
            assert.equal(d.queries,0);assert(owned(w).every(r=>r.actions.length===0));
        }
        if(state.contactReformed)reformedAt??=tick;
        trace.push({tick,phase:d.phase,reason:d.reason,queries:d.queries,movers:[...(w.wingPlan.moves??[])].filter(([,q])=>q).length,
            occupiedGoals:w.wingRequests.filter(q=>q.tick===tick).filter(q=>w.spacing.creeps.some(c=>c.hits>0&&cell(c)===cell(q.to))).length});
        if(d.phase==='finished')break;
    }
    // Optimistically permit four useful queries/moves on EVERY formation tick,
    // straight shortest routes, no occupancy/support delays, simultaneous forward
    // travel during every lateral tick, and immediate transitions when observed.
    // The pinned actors/slots, phase order and gap14 rule are held constant.
    const lowerBound={assembly:Math.ceil(assemblySteps/4),lateral:lateralSteps,planningHold:1,
        reform:Math.ceil(reformSteps/4),contact:contactSteps,handoffObservation:1};
    const earliestHandoff=Object.values(lowerBound).reduce((n,v)=>n+v,0);
    assert.equal(assemblySteps,25);assert.equal(reformSteps,14);
    assert.deepEqual(lowerBound,{assembly:7,lateral:40,planningHold:1,reform:4,contact:12,handoffObservation:1});
    assert.equal(earliestHandoff,65);assert(earliestHandoff>=w.wingPlan.state.deadline);
    assert.equal(d.reason,'deadline');assert.equal(w.tick,65);assert(reformedAt>=earliestHandoff-contactSteps);assert.equal(owned(w).length,0);
    const wasted=trace.filter(r=>r.phase==='assemble'||r.phase==='reform').reduce((n,r)=>n+r.occupiedGoals,0);
    t.diagnostic(JSON.stringify({mirrored,lowerBound,earliestHandoff,assemblySteps,reformSteps,reformedAt,occupiedGoalQueries:wasted,trace}));
    const q=w.wingRequests.length;frame(w,66);assert.equal(w.wingRequests.length,q);assert.equal(owned(w).length,0);
});

for(const mirrored of [false,true])test(`existing concentrated no-reform control retains its long-diagonal route rejection: mirrored=${mirrored}`,async t=>{
    const w=await world(t,{mode:'concentrated',configure:w=>{
        for(const e of w.enemies)e.y+=52;
        if(mirrored){
            w.searchDirections=[[-1,0],[-1,1],[-1,-1],[0,1],[0,-1],[1,0],[1,1],[1,-1]];
            for(const c of [...w.spacing.creeps,...w.flags])Object.assign(c,{x:99-c.x,y:99-c.y});
            Object.assign(w.actor('scout1'),{x:5,y:5});Object.assign(w.actor('scout2'),{x:5,y:6});
        }
    }}),trace=[];let d;
    for(let tick=1;tick<=65;tick++){
        if(tick>1)supply(w,{scouts:true});d=frame(w,tick);
        if(!trace.length||trace.at(-1)[1]!==d.phase||trace.at(-1)[2]!==d.reason)trace.push([tick,d.phase,d.reason]);
        assert.notEqual(d.phase,'reform');assert.equal(w.wingPlan.state.deadline,65);
        if(d.phase==='finished')break;
    }
    t.diagnostic(JSON.stringify({mirrored,noReformControl:trace,terminalTick:w.tick,reason:d.reason,routes:d.routes}));
    assert.equal(d.reason,'wing-route-unavailable');assert.equal(w.tick,60);assert.equal(owned(w).length,0);
    const queries=w.wingRequests.length;frame(w,61);assert.equal(w.wingRequests.length,queries);assert.equal(owned(w).length,0);
});

for(const mirrored of [false,true])test(`lane-preserving no-reform mode reaches long-diagonal contact within the existing deadline: mirrored=${mirrored}`,async t=>{
    const w=await world(t,{mode:'lanes',configure:w=>{
        for(const e of w.enemies)e.y+=52;
        if(mirrored){
            w.searchDirections=[[-1,0],[-1,1],[-1,-1],[0,1],[0,-1],[1,0],[1,1],[1,-1]];
            for(const c of [...w.spacing.creeps,...w.flags])Object.assign(c,{x:99-c.x,y:99-c.y});
            Object.assign(w.actor('scout1'),{x:5,y:5});Object.assign(w.actor('scout2'),{x:5,y:6});
        }
    }}),trace=[];let d,groups=null,offsets=null,proved=false,lanes=null;
    for(let tick=1;tick<=65;tick++){
        if(tick>1)supply(w,{scouts:true});d=frame(w,tick);
        if(!trace.length||trace.at(-1)[1]!==d.phase||trace.at(-1)[2]!==d.reason)trace.push([tick,d.phase,d.reason]);
        if(d.phase==='finished')break;
        const state=w.wingPlan.state;groups??=state.groups.map(g=>g.memberIds);
        const slots=state.groups.flatMap(g=>{const root=state.slots.find(s=>s.id===g.anchorId);
            return state.slots.filter(s=>g.memberIds.includes(s.id)).map(s=>[s.id,s.x-root.x,s.y-root.y]);});
        offsets??=slots;assert.deepEqual(slots,offsets);assert.deepEqual(state.groups.map(g=>g.memberIds),groups);
        assert.notEqual(d.phase,'reform');assert.equal(state.contactReformed,undefined);assert.equal(state.deadline,65);
        if(d.phase==='approach'||d.phase==='concentrated'){
            assertWingBatch(w);
            if(!proved){
                const ids=[...w.wingPlan.moves.keys()];
                for(let mask=0;mask<4096;mask++)for(const g of state.groups)
                    assert(secondaryStepSupport(w.myCreeps,g.memberIds,new Map(ids.map((id,i)=>[id,mask&(1<<i)?w.wingPlan.moves.get(id):null]))));
                proved=true;
            }
        }
        if(d.phase==='concentrated'){
            const p={x:-state.forward.y,y:state.forward.x},v=state.goals.map(g=>g.control.x*p.x+g.control.y*p.y);
            lanes??=v;assert.deepEqual(v,lanes);
        }
    }
    t.diagnostic(JSON.stringify({mirrored,laneContactTrace:trace,terminalTick:w.tick,reason:d.reason,routes:d.routes,anchors:w.wingPlan.state.groups?.map(g=>[g.anchorId,pos(w.actor(g.anchorId))])}));
    assert.equal(d.reason,'contact-handoff');assert(w.tick<65);assert(proved);assert(lanes);assert.equal(owned(w).length,0);
    const assessment=groupReadiness({friends:w.myCreeps,enemies:w.enemies,groups:w.wingPlan.state.groups,
        flags:w.flags.map(f=>({...f,exists:true}))});assert.equal(assessment.status,'assessed');assert.equal(assessment.supportProved,true);
    assert.equal(assessment.current.ownFire.ready,2);assert.equal(assessment.current.ownHealingOpportunity.directLower,0);
    assert.equal(assessment.current.ownHealingOpportunity.totalLower,72);assert.equal(assessment.runtimeAdmitted,false);
    for(const g of w.wingPlan.state.groups)assert(g.memberIds.some(id=>assessment.current.ownFire.rows.some(r=>r.id===id&&r.certainTargets.length>0)));
    t.diagnostic(JSON.stringify({mirrored,actualAttackAttempts:w.calls.filter(c=>['attack','rangedAttack'].includes(c.method)).length,
        fire:assessment.current.ownFire,healing:assessment.current.ownHealingOpportunity,runtimeAdmitted:assessment.runtimeAdmitted}));
    const queries=w.wingRequests.length;frame(w,w.tick+1);assert.equal(w.wingRequests.length,queries);assert.equal(owned(w).length,0);
});

for(let rotation=0;rotation<4;rotation++)test(`lanes acquisition keeps eight clear grid directions and independent support: rotation=${rotation}`,async t=>{
    const w=await world(t,{mode:'lanes',configure:w=>{
        for(let turn=0;turn<rotation;turn++)for(const c of [...w.spacing.creeps,...w.flags])Object.assign(c,{x:99-c.y,y:c.x});
    }});const d=frame(w,1);assert.equal(d.phase,'assemble');
    const state=w.wingPlan.state,f=state.forward,p={x:-f.y,y:f.x};assert.equal(state.compactSpan,6);
    const slots=new Map(state.slots.map(s=>[s.id,s])),ids=state.groups.flatMap(g=>g.memberIds);
    const friends=w.myCreeps.map(c=>({...pos(slots.get(c.id)??c),id:c.id,hits:c.hits,exists:true,body:c.body}));
    const occupied=new Set(state.slots.map(cell));assert.equal(occupied.size,12);
    for(const g of state.groups){
        const a=slots.get(g.anchorId),front=state.slots.filter(s=>g.memberIds.includes(s.id)&&s.type==='ranged_attack'&&
            (s.x-a.x)*f.x+(s.y-a.y)*f.y===2);assert.equal(front.length,1);
        assert.equal((front[0].x-a.x)*p.x+(front[0].y-a.y)*p.y,-2*g.side);
    }
    for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++)if(dx||dy){
        const moves=new Map(ids.map(id=>[id,{x:slots.get(id).x+dx,y:slots.get(id).y+dy}]));
        assert.equal(new Set([...moves.values()].map(cell)).size,12);assert([...moves.values()].every(q=>!occupied.has(cell(q))));
        for(const g of state.groups)assert(secondaryStepSupport(friends,g.memberIds,moves));
    }
    const moves=new Map(ids.map(id=>[id,{x:slots.get(id).x+f.x+p.x,y:slots.get(id).y+f.y+p.y}]));
    for(let mask=0;mask<4096;mask++)for(const g of state.groups)
        assert(secondaryStepSupport(friends,g.memberIds,new Map(ids.map((id,i)=>[id,mask&(1<<i)?moves.get(id):null]))));
});

test('lanes default-off configuration preserves the ordinary command stream without queries',async t=>{
    const a=await world(t,{enabled:false});frame(a,1);const b=await world(t,{enabled:false,mode:'lanes'});frame(b,1);
    assert.deepEqual(semantic(b.calls),semantic(a.calls));assert.equal(b.wingPlan,undefined);assert.equal(b.wingRequests.length,0);
});
test('lanes preflight rejects every competing experiment and unknown spelling before any route work',async t=>{
    const competing=Object.keys(configuration).filter(k=>k.endsWith('Experiment')&&!['twoWingExperiment','oneHealerEscortExperiment'].includes(k));
    for(const name of competing){
        const w=await world(t,{mode:'lanes',configurationOverrides:{[name]:true}}),d=frame(w,1);
        assert.equal(d.reason,'incompatible-configuration',name);assert.equal(d.queries,0);assert.equal(d.ownedMask,0);
    }
    const w=await world(t,{mode:'LANES'}),d=frame(w,1);assert.equal(d.reason,'incompatible-configuration');assert.equal(d.queries,0);
});
async function laneContact(t){
    const w=await world(t,{mode:'lanes'});let tick=0,d;
    do{if(tick)supply(w,{scouts:true});d=frame(w,++tick);}while(!['concentrated','finished'].includes(d.phase)&&tick<65);
    assert.equal(d.phase,'concentrated',JSON.stringify(d));assertWingBatch(w);return {w,tick};
}
for(const partial of [false,true])test(`lanes contact releases ${partial?'partial':'absent'} displacement without replenishing progress`,async t=>{
    const {w,tick}=await laneContact(t);let at=tick,d;
    if(partial){const id=w.wingPlan.state.groups[0].anchorId;supply(w,{accept:actor=>actor===id});d=frame(w,++at);}
    else for(let n=0;n<3;n++)d=frame(w,++at);
    assert.equal(d.reason,partial?'formation-broken':'no-progress');assert.equal(d.queries,0);assert.equal(d.ownedMask,0);assert.equal(owned(w).length,0);
    const queries=w.wingRequests.length;frame(w,++at);assert.equal(w.wingRequests.length,queries);assert.equal(owned(w).length,0);
});
for(const kind of ['incomplete','missing-ops','multi-step','wrong-endpoint','nonadjacent','repeated-cell'])test(`lanes contact rejects ${kind} native reports without retry`,async t=>{
    const {w,tick}=await laneContact(t),f=w.wingPlan.state.forward,p={x:-f.y,y:f.x};
    w.reportOverride=(from,to)=>{
        const side={x:from.x+p.x,y:from.y+p.y},end=pos(to.pos);
        return kind==='incomplete'?{incomplete:true,ops:1000,path:[]}:
            kind==='missing-ops'?{incomplete:false,path:[end]}:
            {incomplete:false,ops:3,path:kind==='multi-step'?[side,end]:kind==='wrong-endpoint'?[side]:
                kind==='nonadjacent'?[{x:from.x+2*f.x,y:from.y+2*f.y},end]:[end,end]};
    };
    const d=frame(w,tick+1);assert.equal(d.reason,'wing-route-unavailable');assert.equal(d.queries,2);assert.equal(d.work.clones,2);
    const codes={incomplete:7,'missing-ops':8,'multi-step':15,'wrong-endpoint':10,nonadjacent:9,'repeated-cell':9};
    assert(d.routes.every(r=>r[1]===codes[kind]));assert.equal(d.ownedMask,0);assert.equal(owned(w).length,0);
    const q=w.wingRequests.length;frame(w,tick+2);assert.equal(w.wingRequests.length,q);
});
for(const kind of ['terrain','neutral-flag','foreign-scout'])test(`lanes contact respects current ${kind} footprint blockers`,async t=>{
    const {w,tick}=await laneContact(t),next=[...w.wingPlan.moves.values()].find(Boolean);assert(next);
    assert(!w.spacing.creeps.some(c=>c.hits>0&&cell(c)===cell(next)));
    if(kind==='terrain')w.spacing.terrainAt=p=>cell(p)===cell(next)?1:0;
    if(kind==='neutral-flag')Object.assign(w.flags[0],next,{my:undefined});
    if(kind==='foreign-scout'){Object.assign(w.actor('scout1'),next);w.distinct();}
    const d=frame(w,tick+1);assert.equal(d.reason,'wing-route-unavailable');assert.equal(d.ownedMask,0);assert.equal(owned(w).length,0);
});
for(const kind of ['injury','fatigue','enemy-jump'])test(`lanes contact retains ${kind} release before queries`,async t=>{
    const {w,tick}=await laneContact(t),state=w.wingPlan.state;
    if(kind==='injury'){w.actor(state.groups[0].anchorId).hits--;w.actor(state.groups[0].anchorId).body[0].hits--;}
    if(kind==='fatigue')w.actor(state.groups[0].anchorId).fatigue=1;
    if(kind==='enemy-jump')for(const e of w.enemies){e.x+=3*state.forward.x;e.y+=3*state.forward.y;}
    const d=frame(w,tick+1);assert.equal(d.reason,{injury:'member-unavailable',fatigue:'member-fatigue','enemy-jump':'enemy-frame-changed'}[kind]);
    assert.equal(d.queries,0);assert.equal(d.ownedMask,0);assert.equal(owned(w).length,0);
});
test('lanes contact yields to existing external ownership including an ordinary scout hold',async t=>{
    const {w,tick}=await laneContact(t),state=w.wingPlan.state;
    const r=planTwoWings({tick:tick+1,myCreeps:w.myCreeps,enemies:w.enemies,creeps:w.spacing.creeps,flags:w.flags},
        {...w.loop.getMembershipState(),lastTick:tick+1},state,{compatible:true,mode:'lanes',flag:w.flags[0],
            search:()=>assert.fail('priority must precede queries'),CostMatrix:TestCostMatrix,terrainAt:()=>0,externalMoves:new Map([['scout1',null]])});
    assert.equal(r.state.reason,'priority-owner');assert.equal(r.diagnostic.queries,0);assert.equal(r.moves,null);
});
test('lanes travel yields to actual escort acquisition before route work',async t=>{
    const w=await world(t,{mode:'lanes'});let tick=0,d;
    do{if(tick)supply(w,{scouts:true});d=frame(w,++tick);}while(d.phase==='assemble'&&tick<21);
    const f=w.wingPlan.state.forward,lead=w.myCreeps.filter(c=>c.body.some(b=>b.type==='attack')).reduce((a,b)=>a.x*f.x+a.y*f.y>b.x*f.x+b.y*f.y?a:b);
    placeArmedFront(w,{forwardGap:5,lateralGap:7,from:lead});w.flags[0].my=true;
    d=frame(w,tick+1);const escort=w.logs.find(r=>r.type==='healer-escort'&&r.event==='assign');assert(escort);
    assert.equal(d.reason,'priority-owner');assert.equal(d.queries,0);assert.equal(d.ownedMask,0);
    assert(decision(w,escort.healerId).reason.startsWith('escort-'));
});
test('lanes intermittent displacement cannot extend the original lifetime or rearm after deadline',async t=>{
    const w=await world(t,{mode:'lanes'});let d,formed=false,paused=0;
    for(let tick=1;tick<=65;tick++){
        if(tick>1){if(!formed||paused===2){supply(w,{scouts:true});paused=0;}else paused++;}
        d=frame(w,tick);formed||=d.phase!=='assemble';assert.equal(w.wingPlan.state.deadline,65);
        if(d.phase==='finished')break;
    }
    assert.equal(d.reason,'deadline');assert.equal(w.tick,65);assert.equal(d.queries,0);assert.equal(d.ownedMask,0);
    const queries=w.wingRequests.length;frame(w,66);assert.equal(w.wingRequests.length,queries);assert.equal(owned(w).length,0);
});
test('lanes refresh forward contact goals without drifting lateral lanes or repinning the enemy frame',async t=>{
    const {w,tick}=await laneContact(t),state=w.wingPlan.state,f=state.forward,p={x:-f.y,y:f.x},enemy=pos(state.enemy),initial=state.goals.map(g=>pos(g.control));
    for(let n=1;n<=3;n++){
        supply(w,{scouts:true});for(const e of w.enemies){e.x-=f.x;e.y-=f.y;}w.distinct();const d=frame(w,tick+n);
        assert.deepEqual(w.wingPlan.state.enemy,enemy);assert.equal(w.wingPlan.state.deadline,65);
        if(n===3){assert.equal(d.reason,'enemy-frame-changed');assert.equal(d.queries,0);assert.equal(d.ownedMask,0);break;}
        assert.equal(d.phase,'concentrated');assertWingBatch(w);
        w.wingPlan.state.goals.forEach((g,i)=>{
            assert.equal(g.control.x*p.x+g.control.y*p.y,initial[i].x*p.x+initial[i].y*p.y);
            assert.deepEqual(g.control,{x:initial[i].x-n*f.x,y:initial[i].y-n*f.y});
        });
        for(const q of w.wingRequests.filter(q=>q.tick===tick+n)){assert.equal(range(q.from,q.to),1);assert.equal((q.to.x-q.from.x)*p.x+(q.to.y-q.from.y)*p.y,0);}
    }
});

test('lanes contact retains pinned known-scout absence without changing combat membership',async t=>{
    const {w,tick}=await laneContact(t),groups=w.wingPlan.state.groups.map(g=>g.memberIds),birth=w.loop.getMembershipState().squads;
    removeObserved(w,'scout1');removeObserved(w,'scout2');const d=frame(w,tick+1);
    assert.equal(d.phase,'concentrated');assertWingBatch(w);assert.deepEqual(w.wingPlan.state.groups.map(g=>g.memberIds),groups);
    assert.deepEqual(w.loop.getMembershipState().squads,birth);assert.equal(w.wingPlan.state.deadline,65);
    const incomplete=await world(t,{mode:'lanes',configure:w=>removeObserved(w,'scout1')}),first=frame(incomplete,1);
    assert.equal(first.phase,'finished');assert.equal(first.queries,0);assert.equal(first.ownedMask,0);
});
test('lanes contact rejects declared remaining-distance skew before adjacent queries can hide it',async t=>{
    const {w,tick}=await laneContact(t),state=w.wingPlan.state,f=state.forward;
    // Declared boundary observation/state, not an engine trajectory: both wings
    // retain their internal offsets, but one is three forward cells behind.
    for(const id of state.groups[0].memberIds){const c=w.actor(id);c.x-=3*f.x;c.y-=3*f.y;}w.distinct();
    const previous={...state,frame:Object.fromEntries(w.myCreeps.filter(c=>state.groups.some(g=>g.memberIds.includes(c.id))).map(c=>[c.id,pos(c)])),proposed:{},stalls:[0,0]};
    const r=planTwoWings({tick:tick+1,myCreeps:w.myCreeps,enemies:w.enemies,creeps:w.spacing.creeps,flags:w.flags},
        {...w.loop.getMembershipState(),lastTick:tick+1},previous,{compatible:true,mode:'lanes',flag:w.flags[0],
            search:()=>assert.fail('remaining-distance skew precedes queries'),CostMatrix:TestCostMatrix,terrainAt:()=>0});
    assert.equal(r.state.reason,'arrival-skew');assert.equal(r.diagnostic.queries,0);assert.equal(r.moves,null);
});

for(const mirrored of [false,true])test(`lanes advancing long-diagonal comparison coordinates contact within release guards: mirrored=${mirrored}`,async t=>{
    const w=await world(t,{mode:'lanes',configure:w=>{
        for(const e of w.enemies)e.y+=52;
        if(mirrored){
            w.searchDirections=[[-1,0],[-1,1],[-1,-1],[0,1],[0,-1],[1,0],[1,1],[1,-1]];
            for(const c of [...w.spacing.creeps,...w.flags])Object.assign(c,{x:99-c.x,y:99-c.y});
            Object.assign(w.actor('scout1'),{x:5,y:5});Object.assign(w.actor('scout2'),{x:5,y:6});
        }
    }}),trace=[];let d;
    for(let tick=1;tick<=65;tick++){
        if(tick>1){supply(w,{scouts:true});if(tick>=12&&tick%3===0)for(const e of w.enemies){e.x+=mirrored?1:-1;e.y+=mirrored?1:-1;}w.distinct();}
        d=frame(w,tick);if(!trace.length||trace.at(-1)[1]!==d.phase||trace.at(-1)[2]!==d.reason)trace.push([tick,d.phase,d.reason]);
        assert.equal(w.wingPlan.state.deadline,65);assert.notEqual(d.phase,'reform');if(d.phase==='finished')break;
        if(d.phase!=='assemble')assertWingBatch(w);
    }
    t.diagnostic(JSON.stringify({mirrored,advancingLanes:trace,tick:w.tick,reason:d.reason,attacks:w.calls.filter(c=>['attack','rangedAttack'].includes(c.method)).length}));
    assert.equal(d.reason,'contact-handoff');assert.equal(w.tick,mirrored?47:46);assert.equal(owned(w).length,0);
    const contact=w.wingPlan.state.groups.map(g=>g.memberIds.some(id=>{const c=w.actor(id);return w.enemies.some(e=>
        c.body.some(b=>b.hits>0&&b.type==='attack')&&range(c,e)<=1||c.body.some(b=>b.hits>0&&b.type==='ranged_attack')&&range(c,e)<=3);}));
    assert.equal(contact.filter(Boolean).length,2);assert.equal(w.calls.filter(c=>['attack','rangedAttack'].includes(c.method)).length,2);
    const q=w.wingRequests.length;frame(w,w.tick+1);assert.equal(w.wingRequests.length,q);assert.equal(owned(w).length,0);
});

for(const mirrored of [false,true])test(`lanes coordinate observed firing margins before an advancing enemy reaches contact: mirrored=${mirrored}`,async t=>{
    const w=await world(t,{mode:'lanes',configure:w=>{
        for(const e of w.enemies)e.y+=52;
        if(mirrored){
            w.searchDirections=[[-1,0],[-1,1],[-1,-1],[0,1],[0,-1],[1,0],[1,1],[1,-1]];
            for(const c of [...w.spacing.creeps,...w.flags])Object.assign(c,{x:99-c.x,y:99-c.y});
            Object.assign(w.actor('scout1'),{x:5,y:5});Object.assign(w.actor('scout2'),{x:5,y:6});
        }
    }}),trace=[],holds=[];let d,proved=false;
    for(let tick=1;tick<=65;tick++){
        if(tick>1){supply(w,{scouts:true});if(tick>=12&&tick%3===0)for(const e of w.enemies){e.x+=mirrored?1:-1;e.y+=mirrored?1:-1;}w.distinct();}
        d=frame(w,tick);if(!trace.length||trace.at(-1)[1]!==d.phase||trace.at(-1)[2]!==d.reason)trace.push([tick,d.phase,d.reason]);
        assert.equal(w.wingPlan.state.deadline,65);if(d.phase==='finished')break;
        if(d.phase==='concentrated'){
            assertWingBatch(w);const state=w.wingPlan.state,counts=state.groups.map(g=>g.memberIds.filter(id=>w.wingPlan.moves.get(id)).length);
            if(counts.some(n=>n===0)&&counts.some(n=>n===6)){
                holds.push(tick);assert.equal(d.queries,1);assert.equal(d.work.clones,1);assert.equal(owned(w).filter(r=>r.actions.length===0).length,6);
                assert(d.routes.some(r=>r[1]===1&&r[2]===r[4]&&r[3]===r[5]));
                if(!proved){
                    const ids=[...w.wingPlan.moves.keys()];for(let mask=0;mask<4096;mask++)for(const g of state.groups)
                        assert(secondaryStepSupport(w.myCreeps,g.memberIds,new Map(ids.map((id,i)=>[id,mask&(1<<i)?w.wingPlan.moves.get(id):null]))));
                    proved=true;
                }
            }
        }
    }
    t.diagnostic(JSON.stringify({mirrored,coordinatedTrace:trace,holds,reason:d.reason,tick:w.tick}));
    assert.equal(d.reason,'contact-handoff');assert(w.tick<65);assert(holds.length>0);assert(proved);assert.equal(owned(w).length,0);
    const fighters=w.enemies.filter(c=>c.body.some(b=>b.hits>0&&['attack','ranged_attack'].includes(b.type)));
    for(const g of w.wingPlan.state.groups)assert(g.memberIds.some(id=>{const c=w.actor(id);return fighters.some(e=>
        c.body.some(b=>b.hits>0&&b.type==='attack')&&range(c,e)<=1||c.body.some(b=>b.hits>0&&b.type==='ranged_attack')&&range(c,e)<=3);}));
    assert(w.calls.filter(c=>['attack','rangedAttack'].includes(c.method)).length>=2);
    const q=w.wingRequests.length;frame(w,w.tick+1);assert.equal(w.wingRequests.length,q);assert.equal(owned(w).length,0);
});

async function laneHold(t){
    const w=await world(t,{mode:'lanes',configure:w=>{for(const e of w.enemies)e.y+=52;}});let d;
    for(let tick=1;tick<65;tick++){
        if(tick>1){supply(w,{scouts:true});if(tick>=12&&tick%3===0)for(const e of w.enemies){e.x--;e.y--;}w.distinct();}
        d=frame(w,tick);assert.notEqual(d.phase,'finished',JSON.stringify(d));
        if(d.phase==='concentrated'&&[...w.wingPlan.moves.values()].filter(Boolean).length===6){assertWingBatch(w);return {w,tick};}
    }
    assert.fail('fixture must reach the observed-margin coordination hold');
}
test('lanes equal observed contact margins continue both wings without a coordination hold',async t=>{
    const {w,tick}=await laneContact(t);assert.equal([...w.wingPlan.moves.values()].filter(Boolean).length,12);
    const d=frame(w,tick+1);assert.equal(d.phase,'concentrated');assert.equal(d.queries,2);assert.equal(d.work.clones,2);assertWingBatch(w);
    assert.equal(owned(w).filter(r=>r.actions.length===0).length,0);
});
test('lanes coordinated holds spend the original no-displacement budget and cannot replenish it',async t=>{
    const {w,tick}=await laneHold(t);let d;
    for(let n=1;n<=3;n++){d=frame(w,tick+n);assert.equal(w.wingPlan.state.deadline,65);if(n<3){assert.equal(d.phase,'concentrated');assertWingBatch(w);}}
    assert.equal(d.reason,'no-progress');assert.equal(d.queries,0);assert.equal(d.ownedMask,0);assert.equal(owned(w).length,0);
    const q=w.wingRequests.length;frame(w,tick+4);assert.equal(w.wingRequests.length,q);assert.equal(owned(w).length,0);
});
test('lanes coordinated hold cannot hide partial translation of the advancing wing',async t=>{
    const {w,tick}=await laneHold(t),id=[...w.wingPlan.moves].find(([id,q])=>q&&w.actor(id).body.some(b=>b.type==='ranged_attack'))[0];
    supply(w,{accept:actor=>actor===id});const d=frame(w,tick+1);assert.equal(d.reason,'formation-broken');assert.equal(d.queries,0);assert.equal(d.ownedMask,0);
});
for(const kind of ['terrain','neutral-flag','foreign-scout'])test(`lanes coordinated batch cancels the held wing too when its peer meets ${kind}`,async t=>{
    const {w,tick}=await laneHold(t),next=[...w.wingPlan.moves.values()].find(Boolean);
    if(kind==='terrain')w.spacing.terrainAt=p=>cell(p)===cell(next)?1:0;
    if(kind==='neutral-flag')Object.assign(w.flags[0],next,{my:undefined});
    if(kind==='foreign-scout'){Object.assign(w.actor('scout1'),next);w.distinct();}
    const d=frame(w,tick+1);assert.equal(d.reason,'wing-route-unavailable');assert.equal(d.queries,1);assert.equal(d.ownedMask,0);assert.equal(owned(w).length,0);
    assert(d.routes.some(r=>r[1]===1));assert(d.routes.some(r=>r[1]===7));
});
for(const kind of ['incomplete','multi-step','missing-ops'])test(`lanes coordinated batch rejects ${kind} peer reports without retry or partial ownership`,async t=>{
    const {w,tick}=await laneHold(t),f=w.wingPlan.state.forward,p={x:-f.y,y:f.x};
    w.reportOverride=(from,to)=>kind==='incomplete'?{incomplete:true,ops:1000,path:[]}:
        kind==='missing-ops'?{incomplete:false,path:[pos(to.pos)]}:
            {incomplete:false,ops:2,path:[{x:from.x+p.x,y:from.y+p.y},pos(to.pos)]};
    const d=frame(w,tick+1);assert.equal(d.reason,'wing-route-unavailable');assert.equal(d.queries,1);assert.equal(d.work.clones,1);
    assert(d.routes.some(r=>r[1]==={incomplete:7,'multi-step':15,'missing-ops':8}[kind]));assert.equal(d.ownedMask,0);assert.equal(owned(w).length,0);
});
test('lanes coordinated hold gives up both wings to an existing priority owner',async t=>{
    const {w,tick}=await laneHold(t),state=w.wingPlan.state,held=state.groups.find(g=>g.memberIds.every(id=>!w.wingPlan.moves.get(id)));
    const r=planTwoWings({tick:tick+1,myCreeps:w.myCreeps,enemies:w.enemies,creeps:w.spacing.creeps,flags:w.flags},
        {...w.loop.getMembershipState(),lastTick:tick+1},state,{compatible:true,mode:'lanes',flag:w.flags[0],
            search:()=>assert.fail('priority precedes queries'),CostMatrix:TestCostMatrix,terrainAt:()=>0,escort:{healerId:held.anchorId}});
    assert.equal(r.state.reason,'priority-owner');assert.equal(r.diagnostic.queries,0);assert.equal(r.moves,null);
});
test('lanes coordination never absorbs already unsynchronized current contact',async t=>{
    const {w,tick}=await laneHold(t),state=w.wingPlan.state,f=state.forward,p={x:-f.y,y:f.x};
    const held=state.groups.find(g=>g.memberIds.every(id=>!w.wingPlan.moves.get(id))),anchor=w.actor(held.anchorId);
    const ranged=held.memberIds.map(id=>w.actor(id)).find(c=>c.body.some(b=>b.type==='ranged_attack')&&(c.x-anchor.x)*f.x+(c.y-anchor.y)*f.y===2);
    const foe=w.enemies.find(c=>c.body.some(b=>b.type==='ranged_attack'));
    Object.assign(foe,{x:ranged.x+3*f.x+3*held.side*p.x,y:ranged.y+3*f.y+3*held.side*p.y});w.distinct();
    const d=frame(w,tick+1);assert.equal(d.reason,'contact-unsynchronized');assert.equal(d.queries,0);assert.equal(d.ownedMask,0);assert.equal(owned(w).length,0);
});
test('lanes coordination cannot keep an owned hold under incoming fire',async t=>{
    const {w,tick}=await laneHold(t),state=w.wingPlan.state,f=state.forward,p={x:-f.y,y:f.x};
    const held=state.groups.find(g=>g.memberIds.every(id=>!w.wingPlan.moves.get(id))),anchor=w.actor(held.anchorId);
    const melee=held.memberIds.map(id=>w.actor(id)).find(c=>c.body.some(b=>b.type==='attack')&&(c.x-anchor.x)*p.x+(c.y-anchor.y)*p.y===2*held.side);
    const foe=w.enemies.find(c=>c.body.some(b=>b.type==='ranged_attack'));Object.assign(foe,{x:melee.x+3*f.x,y:melee.y+3*f.y});w.distinct();
    const d=frame(w,tick+1);assert.equal(d.reason,'waiting-under-fire');assert.equal(d.ownedMask,0);assert.equal(owned(w).length,0);
});

test('lanes motion guidance expires after two stationary observations without resetting the contact frame',async t=>{
    const {w,tick}=await laneHold(t),motion={...w.wingPlan.state.enemyMotion},enemy=pos(w.wingPlan.state.enemy);assert.equal(motion.tick,tick);
    for(let n=1;n<=3;n++){
        supply(w,{scouts:true});const d=frame(w,tick+n);assert.equal(d.phase,'concentrated');assert.equal(w.wingPlan.state.deadline,65);
        assert.deepEqual(w.wingPlan.state.enemy,enemy);
        assert.deepEqual(w.wingPlan.state.enemyMotion,n<3?motion:null);
    }
});
for(const kind of ['incoherent','roster-change','two-cell-step'])test(`lanes motion guidance clears on ${kind} observations`,async t=>{
    const {w,tick}=await laneHold(t),f=w.wingPlan.state.forward;assert(w.wingPlan.state.enemyMotion);
    if(kind==='incoherent')w.enemies.find(c=>c.body.some(b=>b.hits>0&&['attack','ranged_attack'].includes(b.type))).x++;
    if(kind==='roster-change'){
        const c=w.enemies.find(c=>c.body.some(b=>['attack','ranged_attack'].includes(b.type)));
        for(const b of c.body)if(['attack','ranged_attack'].includes(b.type)){c.hits-=b.hits;b.hits=0;}
    }
    if(kind==='two-cell-step')for(const e of w.enemies){e.x+=2*f.x;e.y+=2*f.y;}
    w.distinct();const d=frame(w,tick+1);assert.equal(d.phase,'concentrated');assert.equal(w.wingPlan.state.enemyMotion,null);
    const fighters=w.enemies.filter(c=>c.body.some(b=>b.hits>0&&['attack','ranged_attack'].includes(b.type)));
    assert.equal(Object.keys(w.wingPlan.state.enemyObservation).length,fighters.length);
    for(const c of fighters)assert.deepEqual(w.wingPlan.state.enemyObservation[c.id],pos(c));
});
test('lanes forecast without a target in both lanes falls back to the current observed geometry',async t=>{
    const {w,tick}=await laneHold(t),state=w.wingPlan.state,f=state.forward,p={x:-f.y,y:f.x};
    const anchors=state.groups.map(g=>w.actor(g.anchorId)),centre={x:(anchors[0].x+anchors[1].x)/2,y:(anchors[0].y+anchors[1].y)/2};
    const fighters=w.enemies.filter(c=>c.body.some(b=>b.hits>0&&['attack','ranged_attack'].includes(b.type)));
    // Declared contact boundary, not a claimed trajectory: targets lie exactly
    // on the shared lateral reach edge; one further lateral step loses a lane.
    fighters.forEach((c,i)=>Object.assign(c,{x:centre.x+f.x*(12+2*i)+p.x*2,y:centre.y+f.y*(12+2*i)+p.y*2}));w.distinct();
    const enemy={x:fighters.reduce((n,c)=>n+c.x,0)/fighters.length,y:fighters.reduce((n,c)=>n+c.y,0)/fighters.length};
    const previous={...state,enemy,enemyObservation:Object.fromEntries(fighters.map(c=>[c.id,{x:c.x-p.x,y:c.y-p.y}])),enemyMotion:null};let calls=0;
    const r=planTwoWings({tick:tick+1,myCreeps:w.myCreeps,enemies:w.enemies,creeps:w.spacing.creeps,flags:w.flags},
        {...w.loop.getMembershipState(),lastTick:tick+1},previous,{compatible:true,mode:'lanes',flag:w.flags[0],CostMatrix:TestCostMatrix,terrainAt:()=>0,
            search:(from,to,options)=>{calls++;assert.equal(range(from,to.pos),1);assert.notEqual(options.costMatrix.get(to.pos.x,to.pos.y),255);return {incomplete:false,ops:1,path:[pos(to.pos)]};}});
    assert.equal(r.state.phase,'concentrated');assert.deepEqual(r.state.enemyMotion,{...p,tick:tick+1});assert.equal(calls,2);
    assert.equal([...r.moves.values()].filter(Boolean).length,12);
    for(const g of state.groups)assert(secondaryStepSupport(w.myCreeps,g.memberIds,r.moves));
});

test('lanes coherent direction updates never repin the original enemy frame',async t=>{
    const {w,tick}=await laneHold(t),f=w.wingPlan.state.forward,enemy=pos(w.wingPlan.state.enemy);
    assert.notDeepEqual({x:w.wingPlan.state.enemyMotion.x,y:w.wingPlan.state.enemyMotion.y},f);
    for(let n=1;n<=3;n++){
        supply(w,{scouts:true});for(const e of w.enemies){e.x+=f.x;e.y+=f.y;}w.distinct();const d=frame(w,tick+n);
        assert.deepEqual(w.wingPlan.state.enemy,enemy);assert.equal(w.wingPlan.state.deadline,65);
        assert.deepEqual(w.wingPlan.state.enemyMotion,{...f,tick:tick+n});
        if(n<3)assert.equal(d.phase,'concentrated');
        else{assert.equal(d.reason,'enemy-frame-changed');assert.equal(d.queries,0);assert.equal(d.ownedMask,0);}
    }
});

for(const mirrored of [false,true])test(`ranged-first initial assembly reaches generated contact without reform: mirrored=${mirrored}`,async t=>{
    const w=await world(t,{mode:'ranged',configure:w=>{
        for(const e of w.enemies)e.y+=52;
        if(mirrored){
            w.searchDirections=[[-1,0],[-1,1],[-1,-1],[0,1],[0,-1],[1,0],[1,1],[1,-1]];
            for(const c of [...w.spacing.creeps,...w.flags])Object.assign(c,{x:99-c.x,y:99-c.y});
            Object.assign(w.actor('scout1'),{x:5,y:5});Object.assign(w.actor('scout2'),{x:5,y:6});
        }
    }}),trace=[];let d;
    for(let tick=1;tick<=65;tick++){
        if(tick>1)supply(w,{scouts:true});d=frame(w,tick);
        if(!trace.length||trace.at(-1)[1]!==d.phase||trace.at(-1)[2]!==d.reason)trace.push([tick,d.phase,d.reason]);
        assert.notEqual(d.phase,'reform');assert.equal(w.wingPlan.state.deadline,65);
        if(d.phase==='finished')break;if(d.phase!=='assemble')assertWingBatch(w);
    }
    const attacks=w.calls.filter(c=>['attack','rangedAttack'].includes(c.method)).length;
    t.diagnostic(JSON.stringify({mirrored,rangedFirstTrace:trace,terminalTick:w.tick,reason:d.reason,attacks}));
    assert.equal(d.reason,'contact-handoff');assert.equal(w.tick,59);assert.equal(attacks,3);assert.equal(owned(w).length,0);
});

for(let rotation=0;rotation<4;rotation++)test(`ranged-first acquisition preserves eight clear directions and all4096 support outcomes: rotation=${rotation}`,async t=>{
    const w=await world(t,{mode:'ranged',configure:w=>{
        for(let n=0;n<rotation;n++)for(const c of [...w.spacing.creeps,...w.flags])Object.assign(c,{x:99-c.y,y:c.x});
    }});const d=frame(w,1);assert.equal(d.phase,'assemble');
    const state=w.wingPlan.state,f=state.forward,slots=new Map(state.slots.map(s=>[s.id,s])),ids=state.groups.flatMap(g=>g.memberIds);
    assert.equal(state.compactSpan,6);const occupied=new Set(state.slots.map(cell));assert.equal(occupied.size,12);
    const friends=w.myCreeps.map(c=>({...pos(slots.get(c.id)??c),id:c.id,hits:c.hits,exists:true,body:c.body}));
    for(const g of state.groups){
        const anchor=slots.get(g.anchorId),offset=s=>(s.x-anchor.x)*f.x+(s.y-anchor.y)*f.y;
        const members=state.slots.filter(s=>g.memberIds.includes(s.id));
        assert(members.filter(s=>s.type==='ranged_attack').every(s=>offset(s)===2));
        assert(members.filter(s=>s.type==='attack').every(s=>offset(s)<=0));
    }
    for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++)if(dx||dy){
        const moves=new Map(ids.map(id=>[id,{x:slots.get(id).x+dx,y:slots.get(id).y+dy}]));
        assert([...moves.values()].every(p=>!occupied.has(cell(p))));assert.equal(new Set([...moves.values()].map(cell)).size,12);
        for(const g of state.groups)assert(secondaryStepSupport(friends,g.memberIds,moves));
    }
    const p={x:-f.y,y:f.x},moves=new Map(ids.map(id=>[id,{x:slots.get(id).x+f.x+p.x,y:slots.get(id).y+f.y+p.y}]));
    for(let mask=0;mask<4096;mask++){
        const outcomes=new Map(ids.map((id,i)=>[id,mask&(1<<i)?moves.get(id):null]));
        for(const g of state.groups)assert(secondaryStepSupport(friends,g.memberIds,outcomes));
        assert.equal(new Set(friends.map(c=>cell(outcomes.get(c.id)??c))).size,14);
    }
});
test('ranged-first default-off mode preserves ordinary commands and unknown/competing modes decline before wing queries',async t=>{
    const a=await world(t,{enabled:false});frame(a,1);const b=await world(t,{enabled:false,mode:'ranged'});frame(b,1);
    assert.deepEqual(semantic(b.calls),semantic(a.calls));assert.equal(b.wingPlan,undefined);assert.equal(b.wingRequests.length,0);
    for(const mode of ['RANGED','range',null]){
        const w=await world(t,{mode}),d=frame(w,1);assert.equal(d.reason,'incompatible-configuration');assert.equal(d.queries,0);assert.equal(d.ownedMask,0);
    }
    const competing=Object.keys(configuration).filter(k=>k.endsWith('Experiment')&&!['twoWingExperiment','oneHealerEscortExperiment'].includes(k));
    for(const name of competing){
        const w=await world(t,{mode:'ranged',configurationOverrides:{[name]:true}}),d=frame(w,1);
        assert.equal(d.reason,'incompatible-configuration',name);assert.equal(d.queries,0);assert.equal(d.ownedMask,0);
    }
});
async function rangedApproach(t){
    const w=await world(t,{mode:'ranged'});let tick=0,d;
    do{if(tick)supply(w,{scouts:true});d=frame(w,++tick);}while(d.phase==='assemble'&&tick<21);
    assert.equal(d.phase,'approach');assertWingBatch(w);return {w,tick};
}
for(const mode of ['lanes','ranged'])test(`ranged-first actual escort boundary retains firing and original ownership: ${mode}`,async t=>{
    const w=await world(t,{mode});let tick=0,d;
    do{if(tick)supply(w,{scouts:true});d=frame(w,++tick);}while(d.phase==='assemble'&&tick<21);
    assert.equal(d.phase,'approach');const f=w.wingPlan.state.forward;
    const lead=w.myCreeps.filter(c=>c.body.some(b=>b.type==='attack')).reduce((a,b)=>a.x*f.x+a.y*f.y>b.x*f.x+b.y*f.y?a:b);
    placeArmedFront(w,{forwardGap:5,lateralGap:0,from:lead});w.flags[0].my=true;
    d=frame(w,tick+1);const escort=w.logs.find(r=>r.type==='healer-escort'&&r.event==='assign');assert(escort);
    assert.equal(d.reason,'priority-owner');assert.equal(d.queries,0);assert.equal(d.ownedMask,0);assert.equal(owned(w).length,0);
    assert(decision(w,escort.healerId).reason.startsWith('escort-'));
    const fire=w.calls.filter(c=>['attack','rangedAttack'].includes(c.method));assert.equal(fire.length>0,mode==='ranged');
    t.diagnostic(JSON.stringify({mode,escortAt:w.tick,attacks:fire.length,escortAlly:escort.allyId,remainingWingQueries:d.queries}));
});
test('ranged-first assembly admits ordinary scout departure without taking scout ownership or altering membership',async t=>{
    const w=await world(t,{mode:'ranged'}),initialScouts=['scout1','scout2'].map(id=>pos(w.actor(id)));frame(w,1);
    const birth=JSON.stringify(w.loop.getMembershipState().squads),groups=JSON.stringify(w.wingPlan.state.groups);let d;
    for(let tick=2;tick<=12;tick++){
        supply(w,{scouts:true});d=frame(w,tick);assert.notEqual(d.phase,'finished');assert.notEqual(d.phase,'reform');
        assert.equal(JSON.stringify(w.loop.getMembershipState().squads),birth);assert.equal(JSON.stringify(w.wingPlan.state.groups),groups);
        for(const id of ['scout1','scout2']){assert(!w.wingPlan.moves.has(id));assert(!decision(w,id).reason.startsWith('two-wing-'));}
    }
    assert.notDeepEqual(['scout1','scout2'].map(id=>pos(w.actor(id))),initialScouts);assert.equal(d.phase,'approach');
});
async function rangedContact(t){
    const w=await world(t,{mode:'ranged'});let tick=0,d;
    do{if(tick)supply(w,{scouts:true});d=frame(w,++tick);}while(!['concentrated','finished'].includes(d.phase)&&tick<65);
    assert.equal(d.phase,'concentrated',JSON.stringify(d));assertWingBatch(w);return {w,tick};
}
for(const partial of [false,true])test(`ranged-first contact preserves ${partial?'partial':'absent'} displacement release`,async t=>{
    const {w,tick}=await rangedContact(t);let at=tick,d;
    if(partial){const id=w.wingPlan.state.groups[0].anchorId;supply(w,{accept:actor=>actor===id});d=frame(w,++at);}
    else for(let n=0;n<3;n++)d=frame(w,++at);
    assert.equal(d.reason,partial?'formation-broken':'no-progress');assert.equal(d.queries,0);assert.equal(d.ownedMask,0);
    const q=w.wingRequests.length;frame(w,++at);assert.equal(w.wingRequests.length,q);assert.equal(owned(w).length,0);
});
for(const kind of ['incomplete','missing-ops','multi-step'])test(`ranged-first contact rejects ${kind} native report without retry`,async t=>{
    const {w,tick}=await rangedContact(t),f=w.wingPlan.state.forward,p={x:-f.y,y:f.x};
    w.reportOverride=(from,to)=>kind==='incomplete'?{incomplete:true,ops:1000,path:[]}:
        kind==='missing-ops'?{incomplete:false,path:[pos(to.pos)]}:
            {incomplete:false,ops:3,path:[{x:from.x+p.x,y:from.y+p.y},pos(to.pos)]};
    const d=frame(w,tick+1);assert.equal(d.reason,'wing-route-unavailable');assert.equal(d.queries,2);assert.equal(d.ownedMask,0);
    const q=w.wingRequests.length;frame(w,tick+2);assert.equal(w.wingRequests.length,q);assert.equal(owned(w).length,0);
});
for(const kind of ['terrain','neutral-flag','foreign-scout'])test(`ranged-first contact retains current ${kind} blocker`,async t=>{
    const {w,tick}=await rangedContact(t),next=[...w.wingPlan.moves.values()].find(Boolean);assert(next);
    if(kind==='terrain')w.spacing.terrainAt=p=>cell(p)===cell(next)?1:0;
    if(kind==='neutral-flag')Object.assign(w.flags[0],next,{my:undefined});
    if(kind==='foreign-scout'){Object.assign(w.actor('scout1'),next);w.distinct();}
    const d=frame(w,tick+1);assert.equal(d.reason,'wing-route-unavailable');assert.equal(d.ownedMask,0);assert.equal(owned(w).length,0);
});
for(const kind of ['injury','fatigue','enemy-jump'])test(`ranged-first contact preserves ${kind} release before queries`,async t=>{
    const {w,tick}=await rangedContact(t),state=w.wingPlan.state;
    if(kind==='injury'){w.actor(state.groups[0].anchorId).hits--;w.actor(state.groups[0].anchorId).body[0].hits--;}
    if(kind==='fatigue')w.actor(state.groups[0].anchorId).fatigue=1;
    if(kind==='enemy-jump')for(const e of w.enemies){e.x+=3*state.forward.x;e.y+=3*state.forward.y;}
    const d=frame(w,tick+1);assert.equal(d.reason,{injury:'member-unavailable',fatigue:'member-fatigue','enemy-jump':'enemy-frame-changed'}[kind]);
    assert.equal(d.queries,0);assert.equal(d.ownedMask,0);assert.equal(owned(w).length,0);
});
test('ranged-first contact retains known-scout absence and rejects external ownership before routes',async t=>{
    const {w,tick}=await rangedContact(t),state=w.wingPlan.state,groups=JSON.stringify(state.groups),birth=JSON.stringify(w.loop.getMembershipState().squads);
    removeObserved(w,'scout1');removeObserved(w,'scout2');const d=frame(w,tick+1);
    assert.equal(d.phase,'concentrated');assertWingBatch(w);assert.equal(JSON.stringify(w.wingPlan.state.groups),groups);assert.equal(JSON.stringify(w.loop.getMembershipState().squads),birth);
    const r=planTwoWings({tick:tick+2,myCreeps:w.myCreeps,enemies:w.enemies,creeps:w.spacing.creeps,flags:w.flags},
        {...w.loop.getMembershipState(),lastTick:tick+2},w.wingPlan.state,{compatible:true,mode:'ranged',flag:w.flags[0],
            search:()=>assert.fail('priority precedes queries'),CostMatrix:TestCostMatrix,terrainAt:()=>0,externalMoves:new Map([['scout1',null]])});
    assert.equal(r.state.reason,'priority-owner');assert.equal(r.diagnostic.queries,0);assert.equal(r.moves,null);
});
test('ranged-first intermittent progress cannot extend the lifetime or rearm',async t=>{
    const w=await world(t,{mode:'ranged'});let d,formed=false,paused=0;
    for(let tick=1;tick<=65;tick++){
        if(tick>1){if(!formed||paused===2){supply(w,{scouts:true});paused=0;}else paused++;}
        d=frame(w,tick);formed||=d.phase!=='assemble';assert.equal(w.wingPlan.state.deadline,65);assert.notEqual(d.phase,'reform');
        if(d.phase==='finished')break;
    }
    assert.equal(w.tick,65);assert.equal(d.reason,'deadline');assert.equal(d.ownedMask,0);
    const q=w.wingRequests.length;frame(w,66);assert.equal(w.wingRequests.length,q);assert.equal(owned(w).length,0);
});

for(const mirrored of [false,true])test(`ranged-first direct assembly handles declared advancing long-diagonal enemies: mirrored=${mirrored}`,async t=>{
    const w=await world(t,{mode:'ranged',configure:w=>{
        for(const e of w.enemies)e.y+=52;
        if(mirrored){
            w.searchDirections=[[-1,0],[-1,1],[-1,-1],[0,1],[0,-1],[1,0],[1,1],[1,-1]];
            for(const c of [...w.spacing.creeps,...w.flags])Object.assign(c,{x:99-c.x,y:99-c.y});
            Object.assign(w.actor('scout1'),{x:5,y:5});Object.assign(w.actor('scout2'),{x:5,y:6});
        }
    }}),trace=[];let d;
    for(let tick=1;tick<=65;tick++){
        if(tick>1){supply(w,{scouts:true});if(tick>=12&&tick%3===0)for(const e of w.enemies){e.x+=mirrored?1:-1;e.y+=mirrored?1:-1;}w.distinct();}
        d=frame(w,tick);if(!trace.length||trace.at(-1)[1]!==d.phase||trace.at(-1)[2]!==d.reason)trace.push([tick,d.phase,d.reason]);
        assert.equal(w.wingPlan.state.deadline,65);assert.notEqual(d.phase,'reform');
        if(d.phase==='finished')break;if(d.phase!=='assemble')assertWingBatch(w);
    }
    const fire=w.calls.filter(c=>['attack','rangedAttack'].includes(c.method)).length;
    t.diagnostic(JSON.stringify({mirrored,advancingRangedTrace:trace,tick:w.tick,reason:d.reason,attacks:fire}));
    assert.equal(d.reason,'contact-handoff');assert.equal(w.tick,45);assert.equal(fire,5);assert.equal(d.ownedMask,0);
});
test('ranged-first owned masks, route reports and action closures retain the established diagnostic schema',async t=>{
    const {w}=await rangedContact(t);const d=w.game.twoWing;assertWingBatch(w);
    for(const row of w.logs.filter(r=>r.type==='action-decision'))assert(validActionDecision(row));
    for(const row of w.logs.filter(r=>r.type==='action-attempt'))assert(validActionAttempt(row));
    const coverage=summarizeDiagnosticCoverage(w.logs.filter(r=>r.type==='game-state').map(JSON.stringify),
        w.logs.filter(r=>r.recordId).map(entry=>({entry,key:entry.recordId})));
    assert.deepEqual(coverage.completeTicks,[w.tick]);assert.deepEqual(coverage.correlationIssues,[]);assert.deepEqual(coverage.gaps,[]);
    assert(d.routes.every(r=>[0,1].includes(r[1])));assert.equal(d.work.clones,d.queries);
});


// Baseline Recovery Cycle 1: the raw adaptive switch must be strictly false.
// This includes false-like malformed exports: the derived adaptive gate is
// already false when wings are requested and cannot enforce this exclusion.
for (const mode of ['pincer','concentrated','compact','staged','lanes','ranged']) {
    for (const [label, value] of [['true',true],['undefined',undefined],['null',null],
        ['zero',0],['one',1],['empty string',''],['false string','false'],
        ['true string','true'],['array',[]],['object',{}]]) {
        test(`raw adaptive ${label} excludes ${mode} before wing work and preserves fallback`,async t=>{
            const options={mode,configurationOverrides:{adaptiveCombatPositioningExperiment:value}};
            const rejected=await world(t,options),d=frame(rejected,1);
            assert.equal(d.reason,'incompatible-configuration');
            assert.equal(d.queries,0);assert.equal(d.ownedMask,0);
            assert.equal(rejected.matrices,0);assert.equal(rejected.wingRequests.length,0);
            assert.equal(rejected.wingPlan.moves,null);assert.equal(owned(rejected).length,0);
            for(const value of Object.values(d.work))assert.equal(value,0);
            assert(!rejected.logs.some(r=>r.type==='action-decision'&&r.channel==='movement'&&/^two-wing-/.test(r.reason)));
            const calls=structuredClone(rejected.calls);
            const decisions=semantic(rejected.logs.filter(r=>r.type==='action-decision'||r.type==='action-attempt'));
            t.mock.restoreAll();
            const ordinary=await world(t,{...options,enabled:false,
                configurationOverrides:{adaptiveCombatPositioningExperiment:false}});
            frame(ordinary,1);
            assert.deepEqual(calls,ordinary.calls);
            assert.deepEqual(decisions,semantic(ordinary.logs.filter(r=>r.type==='action-decision'||r.type==='action-attempt')));
        });
    }
    test(`strict-false adaptive retains valid ${mode} admission`,async t=>{
        const w=await world(t,{mode,configurationOverrides:{adaptiveCombatPositioningExperiment:false}});
        const d=frame(w,1);
        assert.equal(d.phase,'assemble');assert.equal(d.reason,'forming');
        assert(w.matrices>0);assert(w.wingRequests.length>0);assert(w.wingPlan.moves instanceof Map);
    });
}
