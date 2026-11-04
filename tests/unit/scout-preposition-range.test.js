// Generated geometry and supplied observations only; no engine or replay.
import test from 'node:test';
import assert from 'node:assert/strict';
import {presetFixture} from '../fixtures/secondary-generated-world.js';
import {TestCostMatrix} from '../fixtures/arena-cost-matrix.js';
const url=process.env.PAG_PREPOSITION_RANGE_MODULE??new URL('../../src/strategy/flag-raid.js',import.meta.url).href;
const {planFlagRaid,flagRaidLimits}=await import(url);
const key=p=>`${p.x},${p.y}`,pos=p=>({x:p.x,y:p.y});
const gap=(a,b)=>Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y));
const has=(c,type)=>c.body.some(p=>p.type===type&&p.hits>0);
function margin(w,p) {
    return Math.min(...w.o.enemies.filter(e=>has(e,'attack')||has(e,'ranged_attack'))
        .map(e=>gap(p,e)-(has(e,'ranged_attack')?3:1)-(has(e,'move')?1:0)));
}
// A bounded search over the actual matrix supplies reports, never movement.
function search(from,goal,{costMatrix,maxOps}) {
    assert.equal(maxOps,1000);
    const queue=[pos(from)],seen=new Set([key(from)]),prior=new Map();let end;
    for(let head=0;head<queue.length&&head<400;head++) {
        const p=queue[head];if(gap(p,goal.pos)<=goal.range){end=p;break;}
        for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)if(dx||dy) {
            const q={x:p.x+dx,y:p.y+dy};
            if(q.x<0||q.y<0||q.x>=100||q.y>=100||seen.has(key(q))||costMatrix.get(q.x,q.y)===255)continue;
            seen.add(key(q));prior.set(key(q),p);queue.push(q);
        }
    }
    if(!end)return{path:[],incomplete:true,ops:Math.min(400,seen.size)};
    const path=[];for(let p=end;key(p)!==key(from);p=prior.get(key(p)))path.unshift(p);
    return{path,incomplete:false,ops:Math.min(400,seen.size)};
}
function world(symmetry=0,flagMargin=3) {
    const o=presetFixture();o.tick=1;
    // Fatigue isolates one scout's requests; these are supplied API-shaped
    // observations, not a claim about native opening fatigue or dynamics.
    o.myCreeps.forEach((c,i)=>Object.assign(c,{x:70+i%4,y:70+Math.floor(i/4),fatigue:1}));
    const scout=o.myCreeps.find(c=>c.id==='scout1');Object.assign(scout,{x:12,y:12,fatigue:0});
    o.flags.forEach(f=>{f.my=true;});const flag=o.flags.find(f=>f.id==='east');Object.assign(flag,{x:19,y:19,my:false});
    const enemy=o.enemies[1];Object.assign(enemy,{x:23+flagMargin,y:19});o.enemies=[enemy];
    const transform=p=>{let{x,y}=p;if(symmetry&1)[x,y]=[y,x];if(symmetry&2)x=99-x;if(symmetry&4)y=99-y;return{x,y};};
    for(const p of [...o.myCreeps,...o.enemies,...o.flags])Object.assign(p,transform(p));o.creeps=[...o.myCreeps,...o.enemies];
    const w={o,scout,flag,enemy,transform,calls:[],reads:0};
    w.context={compatible:true,CostMatrix:TestCostMatrix,terrainAt:()=>{w.reads++;return 0;},
        search:(from,goal,opts)=>{w.calls.push({goal:pos(goal.pos),range:goal.range,flagCost:opts.costMatrix.get(goal.pos.x,goal.pos.y)});return search(from,goal,opts);}};
    return w;
}
function plan(w,previous=null) {
    const input=JSON.stringify([w.o,previous]),p=planFlagRaid(w.o,previous,w.context);
    assert.equal(JSON.stringify([w.o,previous]),input);assert.equal(p.state.phase,'active');
    for(const[k,n]of Object.entries(p.diagnostic.work))assert(n<=(k==='ops'?2000:flagRaidLimits[k]),k);
    const steps=[...p.moves.values()].filter(Boolean);assert.equal(new Set(steps.map(key)).size,steps.length);
    for(const[id,q]of p.moves)if(q) {
        assert.equal(gap(w.o.myCreeps.find(c=>c.id===id),q),1);
        assert(!w.o.creeps.some(c=>c.hits>0&&key(c)===key(q)));
        if(id===w.scout.id&&p.diagnostic.prepositioningMask)assert(margin(w,q)>=8);
    }
    return p;
}
for(let symmetry=0;symmetry<8;symmetry++)for(let m=3;m<=7;m++)test(`safe partial preposition: flag margin=${m}, symmetry=${symmetry}`,t=>{
    const w=world(symmetry,m),p=plan(w);assert.equal(margin(w,w.flag),m);
    if(!symmetry&&m===3)t.diagnostic(JSON.stringify({calls:w.calls,step:p.moves.get(w.scout.id),blocked:p.state.blocked}));
    assert(p.diagnostic.prepositioningMask&(1<<w.o.creeps.indexOf(w.scout)));
    assert(p.moves.get(w.scout.id));assert.equal(w.calls.length,1);assert.equal(w.calls[0].range,8-m);
    const a=p.state.assignments.find(a=>a.actorId===w.scout.id);assert.equal(a.path.length,m-1);
    assert.equal(gap(a.path.at(-1),w.flag),8-m);assert(a.path.every(q=>margin(w,q)>=8));
    assert.equal(w.calls[0].flagCost,255);assert.equal(p.state.blocked.length,0);assert.equal(w.flag.my,false);
});
for(let symmetry=0;symmetry<8;symmetry++)test(`already at safe approach boundary holds without search/backoff, symmetry=${symmetry}`,()=>{
    const w=world(symmetry);Object.assign(w.scout,w.transform({x:14,y:14}));assert.equal(margin(w,w.scout),8);
    const p=plan(w);assert.equal(p.moves.get(w.scout.id),null);assert.equal(w.calls.length,0);
    assert.equal(p.diagnostic.work.matrixWrites,0);assert.equal(p.diagnostic.work.clones,0);assert.equal(p.state.blocked.length,0);
    const reads=w.reads,duplicate=plan(w,p.state);assert.strictEqual(duplicate.state,p.state);
    assert.equal(w.calls.length,0);assert.equal(w.reads,reads);
});
for(let symmetry=0;symmetry<8;symmetry++)test(`supplied approach settles at boundary without retry churn, symmetry=${symmetry}`,t=>{
    const w=world(symmetry);let previous=null,boundaryTick=null,queries=0;
    for(let tick=1;tick<=6;tick++) {
        w.o.tick=tick;if(margin(w,w.scout)===8)boundaryTick??=tick;
        w.calls=[];const p=plan(w,previous);queries+=w.calls.length;
        const q=p.moves.get(w.scout.id);if(q)Object.assign(w.scout,q);previous=p.state;
    }
    t.diagnostic(JSON.stringify({kind:'preposition-boundary',symmetry,boundaryTick,queries,finalFlagDistance:gap(w.scout,w.flag),native:false}));
    assert.equal(boundaryTick,3);assert.equal(queries,1);assert.equal(gap(w.scout,w.flag),5);assert.equal(w.flag.my,false);
});
test('observed enemy departure enables capture only after the original arrival screen passes',()=>{
    const w=world();Object.assign(w.scout,{x:14,y:14});let previous=null;
    for(let tick=1;tick<=4;tick++) {
        w.o.tick=tick;w.enemy.x=25+tick;w.calls=[];const p=plan(w,previous);
        const race=margin(w,w.flag)>gap(w.scout,w.flag)+2;
        assert.equal(!!(p.diagnostic.prepositioningMask&(1<<w.o.creeps.indexOf(w.scout))),!race);
        if(tick===4){assert(race);assert.equal(w.calls[0].range,0);assert(p.moves.get(w.scout.id));}
        const q=p.moves.get(w.scout.id);if(q)Object.assign(w.scout,q);previous=p.state;
    }
    assert.equal(w.flag.my,false);
});
test('admitted capture still requires the exact nearby flag',()=>{
    const w=world();for(const p of w.enemy.body)if(p.type==='move'){w.enemy.hits-=p.hits;p.hits=0;}
    const p=plan(w);assert.equal(p.diagnostic.prepositioningMask,undefined);assert.equal(w.calls[0].range,0);
    assert.deepEqual(p.state.assignments[0].path.at(-1),pos(w.flag));
});
test('distant preposition still requests eight cells of net progress',()=>{
    const w=world();Object.assign(w.scout,{x:0,y:0});const p=plan(w);
    assert.equal(w.calls[0].range,11);assert.equal(p.state.assignments[0].path.length,8);
});
test('the matrix retains both enemy envelopes at the shorter goal',()=>{
    const w=world(),e=presetFixture().enemies[2];Object.assign(e,{x:19,y:26});w.o.enemies.push(e);w.o.creeps.push(e);
    const p=plan(w);assert(p.moves.get(w.scout.id));assert.equal(w.calls[0].range,5);
    assert(p.state.assignments[0].path.every(q=>margin(w,q)>=8));
});
for(const unsafe of [false,true])test(`shorter goal still rejects ${unsafe?'unsafe path':'insufficient progress'}`,()=>{
    const w=world();w.context.search=()=>({path:unsafe?[{x:13,y:13},{x:14,y:14},{x:15,y:15}]:[{x:13,y:13}],incomplete:false,ops:3});
    const p=planFlagRaid(w.o,null,w.context);assert.equal(p.state.reason,'route-report-unavailable');
    assert([...p.moves.values()].every(q=>q===null));assert.equal(p.diagnostic.prepositioningMask,undefined);
});
test('a boxed partial approach keeps ordinary route-failure backoff',()=>{
    const w=world();w.context.terrainAt=p=>key(p)===key(w.scout)?0:1;
    const p=plan(w);assert.equal(p.moves.get(w.scout.id),null);assert.equal(w.calls.length,1);
    assert.equal(p.state.blocked[0].until,4);
});
test('a boundary hold releases its claim to a scout with an admitted capture',()=>{
    const w=world(0,4),other=w.o.myCreeps.find(c=>c.id==='scout2');
    Object.assign(w.scout,{x:15,y:15});Object.assign(other,{x:18,y:18,fatigue:0});
    const p=plan(w);assert.equal(p.moves.get(w.scout.id),null);
    assert.deepEqual(p.moves.get(other.id),pos(w.flag));
    assert.deepEqual(p.state.assignments.map(a=>a.actorId),[other.id]);
    assert.equal(p.state.blocked.some(b=>b.actorId===other.id),false);
});
