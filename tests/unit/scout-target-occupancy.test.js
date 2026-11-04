// Invented current occupancy and supplied route reports; no match/capture engine.
import test from 'node:test';
import assert from 'node:assert/strict';
import {presetFixture} from '../fixtures/secondary-generated-world.js';
import {TestCostMatrix} from '../fixtures/arena-cost-matrix.js';
const url=process.env.PAG_SCOUT_OCCUPANCY_MODULE??new URL('../../src/strategy/flag-raid.js',import.meta.url).href;
const {planFlagRaid,flagRaidLimits}=await import(url);
const point=p=>({x:p.x,y:p.y}),key=p=>`${p.x},${p.y}`;
const gap=(a,b)=>Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y));
function world(symmetry=0,type='enemy-scout') {
    const o=presetFixture();o.tick=1;
    o.myCreeps.forEach((c,i)=>Object.assign(c,{x:70+i%4,y:70+Math.floor(i/4),fatigue:1}));
    const scout=o.myCreeps.find(c=>c.id==='scout1'),other=o.myCreeps.find(c=>c.id==='scout2');
    Object.assign(scout,{x:10,y:10,fatigue:0});Object.assign(other,{x:10,y:12,fatigue:0});
    o.flags.forEach(f=>{f.my=true;});
    const occupied=o.flags.find(f=>f.id==='east'),free=o.flags.find(f=>f.id==='west');
    Object.assign(occupied,{x:11,y:10,my:false});Object.assign(free,{x:14,y:12,my:undefined});
    const occupant=type==='friend'?o.myCreeps.find(c=>c.id==='guardM0'):
        o.enemies.find(c=>c.id===(type==='enemy-healer'?'foe10':'foe12'));
    Object.assign(occupant,point(occupied));o.enemies=type==='friend'?[]:[occupant];
    const transform=p=>{let{x,y}=p;if(symmetry&1)[x,y]=[y,x];if(symmetry&2)x=99-x;if(symmetry&4)y=99-y;return{x,y};};
    for(const p of [...o.myCreeps,...o.enemies,...o.flags])Object.assign(p,transform(p));
    o.creeps=[...o.myCreeps,...o.enemies];
    const w={o,scout,other,occupant,occupied,free,calls:[],transform,reads:0};
    w.context={compatible:true,CostMatrix:TestCostMatrix,terrainAt:()=>{w.reads++;return 0;},
        search:(from,goal,opts)=>{
            w.calls.push({actor:from.id,goal:point(goal.pos)});assert.equal(opts.maxOps,1000);
            // Exact occupied goals have no complete path through this matrix.
            if(goal.range===0&&opts.costMatrix.get(goal.pos.x,goal.pos.y)===255)return{path:[],incomplete:true,ops:1};
            const path=[];let p=point(from);
            while(gap(p,goal.pos)>goal.range) {
                p={x:p.x+Math.sign(goal.pos.x-p.x),y:p.y+Math.sign(goal.pos.y-p.y)};
                if(opts.costMatrix.get(p.x,p.y)===255)return{path:[],incomplete:true,ops:1};
                path.push(p);assert(path.length<=20);
            }
            return{path,incomplete:false,ops:path.length};
        }};
    return w;
}
function plan(w,previous=null) {
    const input=JSON.stringify([w.o,previous]),p=planFlagRaid(w.o,previous,w.context);
    assert.equal(JSON.stringify([w.o,previous]),input);assert.equal(p.state.phase,'active');
    for(const[k,n]of Object.entries(p.diagnostic.work))assert(n<=(k==='ops'?2000:flagRaidLimits[k]),k);
    const destinations=[...p.moves.values()].filter(Boolean);assert.equal(new Set(destinations.map(key)).size,destinations.length);
    for(const[id,q]of p.moves)if(q) {
        assert.equal(gap(w.o.myCreeps.find(c=>c.id===id),q),1);
        assert(!w.o.creeps.some(c=>c.exists!==false&&c.hits>0&&key(c)===key(q)));
    }
    return p;
}
for(let symmetry=0;symmetry<8;symmetry++)test(`occupied flag cannot starve a vacant target, symmetry=${symmetry}`,t=>{
    const w=world(symmetry),p=plan(w);
    if(!symmetry)t.diagnostic(JSON.stringify({queries:w.calls,moves:[...p.moves].filter(([,q])=>q),blocked:p.state.blocked}));
    assert(p.moves.get(w.scout.id));assert.deepEqual(p.state.assignments.map(a=>a.targetId),['west']);
    assert.equal(w.calls.length,1);assert.deepEqual(w.calls[0].goal,point(w.free));assert.equal(p.state.blocked.length,0);
    assert.equal(w.occupied.my,false);assert.equal(w.free.my,undefined);
});
for(let symmetry=0;symmetry<8;symmetry++)test(`vacated goal is eligible next tick without an artificial backoff, symmetry=${symmetry}`,t=>{
    const w=world(symmetry);w.free.my=true;
    const first=plan(w),initialQueries=w.calls.length;
    Object.assign(w.occupant,w.transform({x:12,y:10}));w.o.tick=2;w.calls=[];
    const p=plan(w,first.state);
    if(!symmetry)t.diagnostic(JSON.stringify({initialQueries,initialBlocked:first.state.blocked,nextQueries:w.calls,nextMove:p.moves.get(w.scout.id)}));
    assert.equal(initialQueries,0);assert.equal(first.state.blocked.length,0);
    assert.deepEqual(p.moves.get(w.scout.id),point(w.occupied));assert.equal(w.calls.length,1);
    assert.equal(w.occupied.my,false);
    const reads=w.reads,calls=w.calls.length,duplicate=plan(w,p.state);
    assert.strictEqual(duplicate.state,p.state);assert([...duplicate.moves.values()].every(q=>q===null));
    assert.equal(w.reads,reads);assert.equal(w.calls.length,calls);
});
for(let symmetry=0;symmetry<8;symmetry++)test(`newly occupied cached target is reselected, symmetry=${symmetry}`,()=>{
    const w=world(symmetry);Object.assign(w.occupied,w.transform({x:14,y:10}));
    Object.assign(w.free,w.transform({x:10,y:16}));Object.assign(w.occupant,w.transform({x:14,y:11}));
    Object.assign(w.other,{...w.transform({x:75,y:75}),fatigue:1});
    const first=plan(w);assert.equal(first.state.assignments[0].targetId,'east');
    Object.assign(w.scout,first.moves.get(w.scout.id));Object.assign(w.occupant,point(w.occupied));
    w.o.tick=2;w.calls=[];const p=plan(w,first.state);
    assert.equal(p.state.assignments[0].targetId,'west');assert.equal(p.state.assignments[0].madeAt,2);
    assert.equal(w.calls.length,1);assert.deepEqual(w.calls[0].goal,point(w.free));assert(p.moves.get(w.scout.id));
});
for(const type of ['enemy-healer','friend'])test(`current ${type} occupancy also excludes the target`,()=>{
    const w=world(0,type),p=plan(w);assert(p.moves.get(w.scout.id));
    assert.deepEqual(p.state.assignments.map(a=>a.targetId),['west']);assert.equal(w.calls.length,1);
});
test('a scout already on an unowned flag keeps its own capture hold',()=>{
    const w=world();Object.assign(w.occupant,{x:90,y:90});Object.assign(w.scout,point(w.occupied));
    const p=plan(w);assert.equal(p.moves.get(w.scout.id),null);assert.equal(p.diagnostic.targets[0][1],w.o.flags.indexOf(w.occupied));
    assert.equal(p.state.assignments[0].actorId,w.other.id);assert.equal(p.state.assignments[0].targetId,'west');
    assert.equal(w.calls.length,1);assert.equal(w.occupied.my,false);
});
for(const absent of ['dead','missing'])test(`${absent} occupants do not block flags`,()=>{
    const w=world();if(absent==='dead'){w.occupant.hits=0;w.occupant.body.forEach(p=>{p.hits=0;});}
    else w.occupant.exists=false;
    w.o.enemies=[];w.free.my=true;
    const p=plan(w);assert.deepEqual(p.moves.get(w.scout.id),point(w.occupied));assert.equal(w.calls.length,1);
});
test('neutral ownership does not make another actor\'s occupied flag available',()=>{
    const w=world();w.occupied.my=undefined;const p=plan(w);
    assert.equal(p.state.assignments[0].targetId,'west');assert.equal(w.calls.length,1);
});
test('an exclusively occupied target causes holds without route queries or backoff',()=>{
    const w=world();w.free.my=true;const p=plan(w);
    assert([...p.moves.values()].every(q=>q===null));assert.equal(w.calls.length,0);assert.equal(p.state.blocked.length,0);
});
test('a distant occupied goal defers to a vacant alternative too',()=>{
    const w=world();Object.assign(w.occupied,{x:20,y:10});Object.assign(w.occupant,point(w.occupied));
    Object.assign(w.free,{x:10,y:25});Object.assign(w.other,{x:75,y:75,fatigue:1});
    const p=plan(w);assert.equal(p.state.assignments[0].targetId,'west');assert.equal(w.calls.length,1);
});
test('early value ranking receives the same vacant candidates',()=>{
    const w=world();w.context.earlyFlagPriority=true;const p=plan(w);
    assert.equal(p.state.assignments[0].targetId,'west');assert.equal(w.calls.length,1);
});
test('vacancy does not admit an armed-threatened alternative',()=>{
    const w=world(),e=presetFixture().enemies[1];Object.assign(e,{x:20,y:12});
    w.o.enemies.push(e);w.o.creeps.push(e);const p=plan(w);
    assert.equal(w.calls.length,0);assert.equal(p.state.assignments.length,0);assert([...p.moves.values()].every(q=>q===null));
});
test('two vacant targets still receive distinct scout assignments',()=>{
    const w=world();Object.assign(w.occupant,{x:90,y:90});const p=plan(w);
    assert.equal(p.state.assignments.length,2);assert.equal(new Set(p.state.assignments.map(a=>a.targetId)).size,2);
    assert.equal(w.calls.length,2);
});
for(let symmetry=0;symmetry<8;symmetry++)test(`vacant flag journey bypasses occupied-goal retries, symmetry=${symmetry}`,t=>{
    const w=world(symmetry);let previous=null,arrivalTick=null,queryCount=0;
    for(let tick=1;tick<=8;tick++) {
        w.o.tick=tick;if(key(w.scout)===key(w.free)){arrivalTick=tick;break;}
        w.calls=[];const p=plan(w,previous);queryCount+=w.calls.length;
        // Supply proposed legal steps only. No native arbitration, ownership,
        // scoring, damage, opponent behavior or engine capture is resolved.
        for(const[id,q]of p.moves)if(q)Object.assign(w.o.myCreeps.find(c=>c.id===id),q);
        previous=p.state;
    }
    t.diagnostic(JSON.stringify({kind:'occupied-journey',symmetry,arrivalTick,queryCount,native:false}));
    assert.equal(arrivalTick,5);assert.equal(queryCount,1);assert.equal(w.free.my,undefined);
});
