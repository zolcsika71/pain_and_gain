// Invented finite graphs only. This oracle is not Arena searchPath/moveTo.
import test from 'node:test';
import assert from 'node:assert/strict';
import {routeChoices} from '../fixtures/generated-route-oracle.js';
import {trackEnemies,buildThreatMatrix} from '../fixtures/enemy-threat-matrix-candidate.js';
import {TestCostMatrix} from '../fixtures/arena-cost-matrix.js';
import {secondaryStepSupport} from '../../src/strategy/supported-contest.js';

const point=p=>({x:p.x,y:p.y}),cell=p=>`${p.x},${p.y}`;
const range=(a,b)=>Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y));
const stepSet=steps=>new Set(steps.map(cell));
const unit=(id,x,y,types,my=false)=>({id,x,y,my,exists:true,fatigue:0,hits:100*types.length,hitsMax:100*types.length,
    body:types.map(type=>({type,hits:100}))});
const layers=()=>Object.fromEntries(['melee','ranged','possibleMelee','possibleRanged'].map(k=>[k,new Uint16Array(10000)]));
const row=(x1,x2,y)=>Array.from({length:x2-x1+1},(_,i)=>({x:x1+i,y}));
const column=(x,y1,y2)=>Array.from({length:y2-y1+1},(_,i)=>({x,y:y1+i}));

function scenario({creeps,open,bounds,goals,swamps=[]}){
    const cells=new Set([...open,...creeps].map(cell)),wet=new Set(swamps.map(cell));
    const terrainAt=p=>!cells.has(cell(p))?1:wet.has(cell(p))?2:0;
    const enemies=creeps.filter(c=>!c.my),state=trackEnemies({tick:1,enemies,complete:true}).state;
    assert(state);
    return {creeps,enemies,state,terrainAt,bounds,goals};
}
function compare(w,id,role,state=w.state){
    const actor=w.creeps.find(c=>c.id===id),goal=w.goals[id];
    const build=buildThreatMatrix({state,tick:state.tick,complete:true,creeps:w.creeps,actorId:id,role,
        terrainAt:w.terrainAt,CostMatrix:TestCostMatrix});
    assert.equal(build.reason,'ready');
    const baselineMatrix=new TestCostMatrix();
    for(const c of w.creeps)if(c.id!==id&&c.exists&&c.hits>0)baselineMatrix.set(c.x,c.y,255);
    const options={origin:actor,goal,bounds:w.bounds,terrainAt:w.terrainAt,layers:build.layers};
    return {baseline:routeChoices({...options,matrix:baselineMatrix}),candidate:routeChoices({...options,matrix:build.matrix}),build};
}
function corridors({support=false,upper=10,lower=25,direct=true}={}){
    const creeps=[unit('weapon',11,16,support?['attack','move']:['move'],true),unit('enemy',16,17,['ranged_attack','move'])];
    const open=[...row(11,23,upper),...column(11,upper,support?lower:16),...column(23,upper,support?lower:16),
        ...(direct?row(11,23,16):[])];
    if(support){creeps.push(unit('healer',11,19,['heal','move'],true));open.push(...row(11,23,19),...row(11,23,lower));}
    return scenario({creeps,open,bounds:{minX:10,minY:8,maxX:24,maxY:27},goals:{
        weapon:{pos:{x:23,y:16},range:0},healer:{pos:{x:23,y:19},range:0}}});
}

// Independent exhaustive SIMPLE paths on six cells; positive costs mean no
// optimum needs a cycle. Does not call the oracle's shortest-path internals.
function brute({origin,goal,bounds,costs,terrain,fields}){
    const points=[];for(let y=bounds.minY;y<=bounds.maxY;y++)for(let x=bounds.minX;x<=bounds.maxX;x++)points.push({x,y});
    const routes=[];let best=Infinity;
    function visit(p,seen,cost,path,metrics){
        if(cost>best)return;
        if(range(p,goal.pos)<=goal.range){
            if(cost<best){best=cost;routes.length=0;}
            routes.push({path,metrics});return;
        }
        for(const q of points){
            const key=cell(q),price=costs.get(key);
            if(seen.has(key)||range(p,q)!==1||!Number.isFinite(price))continue;
            const index=q.y*100+q.x;
            const additions=[1,terrain.get(key),Number(fields.melee[index]>0||fields.ranged[index]>0),
                Number(fields.possibleMelee[index]>0||fields.possibleRanged[index]>0)];
            visit(q,new Set([...seen,key]),cost+price,[...path,q],metrics.map((m,i)=>m+additions[i]));
        }
    }
    visit(origin,new Set([cell(origin)]),0,[],[0,0,0,0]);
    return {cost:best,firstSteps:new Set(routes.filter(r=>r.path.length).map(r=>cell(r.path[0]))),
        ranges:routes.length?Object.fromEntries(['steps','terrainCost','currentExposure','possibleExposure'].map((key,i)=>
            [key,[Math.min(...routes.map(r=>r.metrics[i])),Math.max(...routes.map(r=>r.metrics[i]))]])):null};
}

test('exact oracle matches exhaustive routes, ties and metric ranges on small weighted graphs',()=>{
    const bounds={minX:10,minY:10,maxX:12,maxY:11},origin={x:10,y:10};
    for(let mask=0;mask<16;mask++)for(let variant=0;variant<3;variant++){
        const m=new TestCostMatrix(),costs=new Map(),terrain=new Map(),fields=layers();
        const cells=[...row(10,12,10),...row(10,12,11)],interior=cells.filter(p=>cell(p)!=='10,10'&&cell(p)!=='12,11');
        for(const [i,p]of cells.entries()){
            const blocked=interior.some((q,j)=>cell(p)===cell(q)&&!!(mask&(1<<j)));
            const wet=(i+variant)%3===0,custom=blocked?255:variant===1?i+1:0;
            m.set(p.x,p.y,custom);terrain.set(cell(p),wet?10:2);
            costs.set(cell(p),blocked?Infinity:custom||terrain.get(cell(p)));
            fields.melee[p.y*100+p.x]=Number(i%2===0);fields.possibleRanged[p.y*100+p.x]=Number(i%3===0);
        }
        for(const goal of [{pos:{x:12,y:11},range:0},{pos:{x:12,y:11},range:1}]){
            const options={origin,goal,bounds,terrainAt:p=>terrain.get(cell(p))===10?2:0,matrix:m,layers:fields};
            const got=routeChoices(options),expected=brute({origin,goal,bounds,costs,terrain,fields});
            assert.equal(got.status,Number.isFinite(expected.cost)?'complete':'unreachable');
            if(got.status==='complete'){
                assert.equal(got.cost,expected.cost);assert.deepEqual(stepSet(got.firstSteps),expected.firstSteps);
                assert.deepEqual(got.ranges,expected.ranges);
            }
        }
    }
});

test('oracle reports all tied first steps instead of an arbitrary preferred direction',()=>{
    const m=new TestCostMatrix(),bounds={minX:10,minY:10,maxX:14,maxY:14};
    const result=routeChoices({origin:{x:10,y:12},goal:{pos:{x:14,y:12},range:0},bounds,terrainAt:()=>0,matrix:m});
    assert.deepEqual(stepSet(result.firstSteps),new Set(['11,11','11,12','11,13']));
    assert.equal(result.cost,8);assert.deepEqual(result.ranges.steps,[4,4]);
    assert.equal(result.ranges.currentExposure,null);assert.equal(result.ranges.possibleExposure,null);
});

test('invalid and unreachable inputs never masquerade as a complete route',()=>{
    const good={origin:{x:10,y:10},goal:{pos:{x:12,y:10},range:0},bounds:{minX:10,minY:10,maxX:12,maxY:10},
        terrainAt:()=>0,matrix:new TestCostMatrix()};
    for(const options of [{origin:{x:9,y:10}},{goal:{pos:{x:12,y:10},range:-1}},
        {bounds:{minX:0,minY:0,maxX:20,maxY:20}},{terrainAt:()=>undefined},{matrix:{get:()=>NaN}},
        {layers:{}}])assert.equal(routeChoices({...good,...options}).status,'invalid');
    const block=good.matrix.clone();block.set(11,10,255);
    assert.equal(routeChoices({...good,matrix:block}).status,'unreachable');
    assert.equal(routeChoices({...good,terrainAt:p=>p.x===11?1:0}).status,'unreachable');
    const occupied=good.matrix.clone();occupied.set(12,10,255);
    assert.equal(routeChoices({...good,matrix:occupied}).status,'unreachable');
    const already=routeChoices({...good,goal:{pos:{x:10,y:10},range:0}});
    assert.equal(already.cost,0);assert.deepEqual(already.firstSteps,[]);assert.deepEqual(already.ranges.steps,[0,0]);
});

test('finite oracle work stays bounded on the declared maximum four-hundred-cell graph',()=>{
    const result=routeChoices({origin:{x:10,y:10},goal:{pos:{x:29,y:29},range:0},bounds:{minX:10,minY:10,maxX:29,maxY:29},
        terrainAt:()=>0,matrix:new TestCostMatrix()});
    assert.equal(result.cost,38);assert.equal(result.work.cells,400);assert.equal(result.work.distanceRuns,2);
    assert(result.work.settled<=800&&result.work.scans<=320000&&result.work.relaxations<=6400&&result.work.metricEdges<=3200);
});

test('scout chooses a longer zero-exposure corridor instead of the exposed short route',t=>{
    const w=corridors(),r=compare(w,'weapon','scout');
    t.diagnostic(JSON.stringify({scenario:'scout-detour',baseline:r.baseline,candidate:r.candidate}));
    assert.equal(r.baseline.status,'complete');assert.equal(r.candidate.status,'complete');
    assert(r.candidate.ranges.steps[0]>r.baseline.ranges.steps[1]);
    assert.equal(r.candidate.ranges.currentExposure[1],0);assert(r.baseline.ranges.currentExposure[0]>0);
    assert.deepEqual(stepSet(r.baseline.firstSteps),new Set(['12,16']));
    assert.deepEqual(stepSet(r.candidate.firstSteps),new Set(['11,15']));
});

test('chokepoint danger remains traversable when no safe alternative exists',t=>{
    const w=scenario({creeps:[unit('ours',11,16,['move'],true),unit('enemy',16,17,['ranged_attack','move'])],
        open:row(11,23,16),bounds:{minX:10,minY:15,maxX:24,maxY:18},goals:{ours:{pos:{x:23,y:16},range:0}}});
    const r=compare(w,'ours','scout');t.diagnostic(JSON.stringify({scenario:'forced-exposure',baseline:r.baseline,candidate:r.candidate}));
    assert.equal(r.candidate.status,'complete');assert.deepEqual(r.candidate.ranges,r.baseline.ranges);
    assert(r.candidate.ranges.currentExposure[0]>0);assert(r.candidate.cost>r.baseline.cost);
});

for(const [role,distance]of [['melee',1],['ranged',3]])test(`${role} can reach its firing/contact range without entering the occupied enemy cell`,t=>{
    const w=scenario({creeps:[unit('ours',11,16,[role==='melee'?'attack':'ranged_attack','move'],true),
        unit('enemy',20,16,['attack','move'])],open:row(11,20,16),bounds:{minX:10,minY:15,maxX:21,maxY:17},
        goals:{ours:{pos:{x:20,y:16},range:distance}}});
    const r=compare(w,'ours',role);assert.equal(r.candidate.status,'complete');
    assert.deepEqual(r.candidate.ranges.steps,[9-distance,9-distance]);
    assert.equal(r.build.matrix.get(20,16),255);t.diagnostic(JSON.stringify({scenario:role+'-access',candidate:r.candidate}));
});

test('independent weapon and healer detours can break support that the short routes retain',t=>{
    const w=corridors({support:true}),weapon=compare(w,'weapon','melee'),healer=compare(w,'healer','healer');
    const friends=w.creeps.filter(c=>c.my),ids=['weapon','healer'];
    const support=(p,q)=>secondaryStepSupport(friends,ids,new Map([['weapon',p],['healer',q]]));
    assert(support(null,null));
    for(const p of weapon.baseline.firstSteps)for(const q of healer.baseline.firstSteps)assert(support(p,q));
    assert(weapon.candidate.firstSteps.length&&healer.candidate.firstSteps.length);
    const front=friends.find(c=>c.id==='weapon'),medic=friends.find(c=>c.id==='healer');
    const p=weapon.candidate.firstSteps[0],q=healer.candidate.firstSteps[0];
    assert.deepEqual([range(front,medic),range(p,medic),range(front,q),range(p,q)],[3,4,4,5]);
    for(const p of weapon.candidate.firstSteps)for(const q of healer.candidate.firstSteps)assert.equal(support(p,q),false);
    t.diagnostic(JSON.stringify({scenario:'support-regression',weapon:{baseline:weapon.baseline,candidate:weapon.candidate},healer:{baseline:healer.baseline,candidate:healer.candidate}}));
});

test('successive supplied enemy positions rebuild route preferences without a directional prediction or anti-oscillation claim',t=>{
    const bounds={minX:10,minY:11,maxX:24,maxY:21},ours=unit('ours',11,16,['move'],true);
    const open=[...row(11,23,12),...row(11,23,20),...column(11,12,20),...column(23,12,20)];
    let previous=null;const choices=[];
    for(const [tick,y]of [15,16,17,16,15].map((y,i)=>[i+1,y])){
        const enemy=unit('enemy',16,y,['ranged_attack','move']);
        const w=scenario({creeps:[ours,enemy],open,bounds,goals:{ours:{pos:{x:23,y:16},range:0}}});
        const state=trackEnemies({tick,enemies:[enemy],complete:true},previous).state;
        const r=compare(w,'ours','scout',state);assert.equal(r.candidate.status,'complete');
        choices.push([...stepSet(r.candidate.firstSteps)].sort());previous=state;
    }
    assert.notDeepEqual(choices[0],choices[2]);assert.deepEqual(choices[0],choices[4]);
    assert(choices[1].length>1&&choices[3].length>1,'equal-cost alternatives stay explicit');
    t.diagnostic(JSON.stringify({scenario:'reversal',choices}));
});


test('no-threat role matrices preserve the terrain/occupancy optimum and avoid the swamp shortcut',()=>{
    const w=scenario({creeps:[unit('ours',11,10,['move'],true)],open:[...row(11,15,10),...row(11,15,11)],
        swamps:row(12,14,10),bounds:{minX:10,minY:9,maxX:16,maxY:12},goals:{ours:{pos:{x:15,y:10},range:0}}});
    for(const role of ['scout','healer','ranged','melee']){
        const r=compare(w,'ours',role);assert.equal(r.candidate.cost,8);
        assert.deepEqual(r.candidate,r.baseline);assert.deepEqual(stepSet(r.candidate.firstSteps),new Set(['12,11']));
        assert.deepEqual(r.candidate.ranges.terrainCost,[8,8]);assert.deepEqual(r.candidate.ranges.currentExposure,[0,0]);
    }
});
