// Rectangle feasibility and adverse lifecycle comparisons on declared terrain.
// Test-only source substitution is explicit; this does not exercise configured
// candidate integration, engine capture/combat, or any historical payload.
import test from 'node:test';
import assert from 'node:assert/strict';
import {presetFixture} from '../fixtures/secondary-generated-world.js';
import {ids, range, cell, safety} from '../fixtures/group-arrival-world.js';
import {planBeforePreparationContest as planFlagContest} from '../fixtures/group-before-preparation.js';
import {groupDetourLimits} from '../../src/strategy/group-travel-detour.js';
import {planBeforePreparationDetour as planGroupTravelDetour} from '../fixtures/group-before-preparation.js';
import {planWindowFitContest, planStalledWindowFitContest, planWindowFitDetour,
    planStalledWindowFitDetour} from '../fixtures/group-window-fit-candidate.js';

const policies = {baseline: planFlagContest, fit: planWindowFitContest, stalled: planStalledWindowFitContest};
const project = i => p => {
    let {x,y}=p;
    if(i&1) [x,y]=[y,x];
    if(i&2) x=99-x;
    if(i&4) y=99-y;
    return {x,y};
};
function world({kind='plain',symmetry=0,diagonal=false,started=35}={}) {
    const o=presetFixture();o.creeps=[...o.myCreeps,...o.enemies];o.tick=diagonal?1:41;
    o.myCreeps.forEach((c,i)=>Object.assign(c,{x:5+i%4,y:80+Math.floor(i/4)}));
    o.enemies.forEach((c,i)=>Object.assign(c,{x:3+i%4,y:3+Math.floor(i/4)}));
    const group=ids.map(id=>o.myCreeps.find(c=>c.id===id));
    (diagonal?[[40,40],[41,39],[41,40],[41,41]]:[[49,30],[52,33],[51,32],[50,31]])
        .forEach(([x,y],i)=>Object.assign(group[i],{x,y}));
    o.flags.forEach(f=>{f.my=true;});const goal=o.flags.find(f=>f.id==='north');
    Object.assign(goal,{x:diagonal?80:90,y:8,my:undefined});
    const transform=project(symmetry),walls=[];
    if(kind==='wall') for(let y=diagonal?38:27;y<=(diagonal?42:35);y++) walls.push({x:diagonal?42:53,y});
    if(kind==='baffle') for(const [x,y] of [[50,29],[50,30],[49,29],[52,31],[52,32],[51,31],[51,30]]) walls.push({x,y});
    const blocked=new Set(walls.map(p=>cell(transform(p))));
    for(const c of [...o.creeps,...o.flags])Object.assign(c,transform(c));
    return {o,group,goal,read:p=>blocked.has(cell(p))?1:0,
        state:{phase:'active',mode:'travel',flagId:goal.id,ids:ids.slice(),started:diagonal?1:started,
            defenseStarted:null,arrivalWait:null,stalls:0,enemyHits:0,owner:'neutral'},
        frame:group.map(c=>({id:c.id,x:c.x,y:c.y+1}))};
}
function run(policy,options={},arrivals=15) {
    const w=world(options),rows=[];let defense=null,release=null;
    const started=w.state.started,deadline=started+48;
    while(w.o.tick<=deadline+1) {
        const p=policies[policy](w.o,w.state,w.frame,{read:w.read,occupied:new Set(w.o.creeps.map(cell)),groupTravelDetour:true});
        safety(w.o,w.group,p.moves,w.read,p.diagnostic);
        rows.push({tick:w.o.tick,phase:p.diagnostic.phase,reason:p.diagnostic.reason,detour:p.diagnostic.detour?.reason,
            cells:p.diagnostic.detour?.work.cells,positions:w.group.map(c=>({id:c.id,x:c.x,y:c.y})),moves:[...p.moves]});
        if(p.diagnostic.budget==='defense'){defense=w.o.tick;break;}
        if(p.diagnostic.phase==='withdraw'){
            release={tick:w.o.tick,reason:p.diagnostic.reason};assert.equal(p.moves.size,0);assert.equal(p.state.until,w.o.tick+5);break;
        }
        assert.equal(p.state.started,started);assert.equal(p.diagnostic.deadline,deadline);
        w.state=p.state;w.frame=w.group.map(c=>({id:c.id,x:c.x,y:c.y}));
        for(const [id,next] of p.moves)if(next&&(arrivals&(1<<ids.indexOf(id))))Object.assign(w.group.find(c=>c.id===id),next);
        if(w.group.some(c=>range(c,w.goal)===0))w.goal.my=true;
        w.o.tick++;
    }
    assert(defense!==null||release!==null);
    return {defense,release,rows,distance:Math.max(...w.group.map(c=>range(c,w.goal)))};
}
const movementCount=row=>row.moves.filter(([,p])=>p).length;

test('1700-cell summary geometry fits1536 but plain movement already works',()=>{
    const ordinary=run('baseline'),fit=run('fit'),stalled=run('stalled');
    assert.equal(ordinary.rows[0].detour,'window-limit');assert.equal(movementCount(ordinary.rows[0]),4);
    assert.equal(fit.rows[0].cells,1536);assert.equal(movementCount(fit.rows[0]),3);
    assert.equal(ordinary.defense,80);assert.equal(fit.defense,82);
    assert.deepEqual(stalled,ordinary,'no-stall control must retain exact original lifecycle/steps');
});
test('two-tick plain delay loses an otherwise attainable fixed defense deadline',()=>{
    const ordinary=run('baseline',{started:33}),fit=run('fit',{started:33}),stalled=run('stalled',{started:33});
    assert.equal(ordinary.defense,80);assert.equal(fit.defense,null);assert.deepEqual(fit.release,{tick:81,reason:'deadline'});
    assert.deepEqual(stalled,ordinary);
});
test('more wall progress still fails the original remaining travel deadline',()=>{
    const ordinary=run('baseline',{kind:'wall'}),fit=run('fit',{kind:'wall'}),stalled=run('stalled',{kind:'wall'});
    assert.equal(ordinary.distance,39);assert.equal(fit.distance,6);
    assert.deepEqual(fit.release,{tick:83,reason:'deadline'});assert.equal(fit.defense,null);
    assert.deepEqual(stalled,ordinary,'observed displacement prevents activation despite ineffective travel');
});
test('a second declared wall approach reaches defense earlier with the original policy',()=>{
    assert.equal(run('baseline',{kind:'wall',diagonal:true}).defense,42);
    assert.equal(run('fit',{kind:'wall',diagonal:true}).defense,47);
    assert.equal(run('stalled',{kind:'wall',diagonal:true}).defense,42);
});
for(let symmetry=0;symmetry<8;symmetry++) test(`baffle does not gain passage merely by fitting the field, symmetry=${symmetry}`,()=>{
    for(const policy of Object.keys(policies)) {
        const r=run(policy,{kind:'baffle',symmetry});
        assert.equal(r.defense,null);assert.deepEqual(r.release,{tick:44,reason:'stalled'});
        assert(r.rows.slice(0,-1).every(row=>movementCount(row)===0));
    }
});
for(let mask=0;mask<16;mask++)test(`all independent supplied movement subsets keep clocks and support, mask=${mask}`,()=>{
    for(const policy of ['fit','stalled']) {
        const r=run(policy,{},mask);assert(r.defense!==null||r.release.tick<=83);
        if(mask===0)assert.deepEqual(r.release,{tick:44,reason:'stalled'});
    }
});

function direct(goal={x:90,y:8},group=null) {
    const w=world();Object.assign(w.goal,goal);
    if(group)group.forEach(([x,y],i)=>Object.assign(w.group[i],{x,y}));
    const admission={state:{...w.state,stalls:1},moves:new Map(ids.map(id=>[id,null])),diagnostic:{phase:'travel',budget:'travel'}};
    return {...w,admission};
}
for(const [padding,goal,expected]of [[4,{x:71,y:70},1600],[3,{x:90,y:8},1536],[2,{x:76,y:10},1476],[1,{x:78,y:8},1476],[0,{x:79,y:2},1600]])
    test(`largest fitting padding${padding} keeps all endpoints and one bounded field`,()=>{
        const w=direct(goal,padding===3?null:[[40,40],[41,39],[41,40],[41,41]]);let reads=0;
        const read=p=>{reads++;assert(p.x>=0&&p.x<100&&p.y>=0&&p.y<100);return 0;};
        for(const selector of [planWindowFitDetour,planStalledWindowFitDetour]) {
            reads=0;const p=selector(w.o,w.admission,{read});assert.equal(p.status,'planned');
            assert.equal(p.work.cells,expected);assert.equal(reads,expected);
            for(const c of [...w.group,w.goal])assert(c.x>=p.window.x0&&c.x<=p.window.x1&&c.y>=p.window.y0&&c.y<=p.window.y1);
            for(const [k,n] of Object.entries(p.work))assert(n<=groupDetourLimits[k],k);
            assert.equal(p.work.edges,8*p.work.nodes);assert(p.work.nodes<=2*expected);
            safety(w.o,w.group,p.moves,read,{detour:p});
        }
    });
test('already-fitting travel retains the complete original result',()=>{
    const w=direct({x:70,y:30});const baseline=planGroupTravelDetour(w.o,w.admission,{read:w.read});
    for(const selector of [planWindowFitDetour,planStalledWindowFitDetour])assert.deepEqual(selector(w.o,w.admission,{read:w.read}),baseline);
});
test('an unfittable endpoint rectangle rejects with zero terrain reads',()=>{
    const w=direct({x:80,y:2},[[40,40],[41,39],[41,40],[41,41]]);
    for(const selector of [planWindowFitDetour,planStalledWindowFitDetour]) {
        const p=selector(w.o,w.admission,{read:()=>{assert.fail('oversize terrain read');}});
        assert.equal(p.reason,'window-limit');assert(Object.values(p.work).every(n=>n===0));assert.deepEqual(p.moves,w.admission.moves);
    }
});
test('unavailable fitted goal does not retry a second field',()=>{
    const w=direct();let reads=0;
    const p=planWindowFitDetour(w.o,w.admission,{read:q=>{reads++;return cell(q)===cell(w.goal)?1:0;}});
    assert.equal(p.reason,'goal-unavailable');assert.equal(reads,1536);assert.equal(p.work.nodes,0);assert.equal(p.work.neighbours,0);
    assert.deepEqual(p.moves,w.admission.moves);
});
test('assembly window behavior is unchanged, including oversize rejection',()=>{
    const w=direct();Object.assign(w.group[1],{x:90,y:70});w.admission.diagnostic.phase='assemble';
    const baseline=planGroupTravelDetour(w.o,w.admission,{read:w.read});assert.equal(baseline.reason,'window-limit');
    for(const selector of [planWindowFitDetour,planStalledWindowFitDetour])assert.deepEqual(selector(w.o,w.admission,{read:w.read}),baseline);
});
