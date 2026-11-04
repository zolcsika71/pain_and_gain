// Invented terrain and supplied observations; no native movement/capture engine.
import test from 'node:test';
import assert from 'node:assert/strict';
import {presetFixture} from '../fixtures/secondary-generated-world.js';
import {TestCostMatrix} from '../fixtures/arena-cost-matrix.js';
const moduleUrl = process.env.PAG_FAILED_CLAIM_MODULE ?? new URL('../../src/strategy/flag-raid.js', import.meta.url).href;
const {planFlagRaid, flagRaidLimits} = await import(moduleUrl);
const key = p => `${p.x},${p.y}`;
const gap = (a,b) => Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y));
const point = p => ({x:p.x,y:p.y});
function arrange(o, symmetry=0) {
    const transform = p => {
        let {x,y}=p; if(symmetry&1)[x,y]=[y,x];
        if(symmetry&2)x=99-x; if(symmetry&4)y=99-y; return {x,y};
    };
    o.tick=1;
    o.myCreeps.forEach((c,i)=>Object.assign(c,{x:70+i%4,y:70+Math.floor(i/4),fatigue:1}));
    Object.assign(o.myCreeps.find(c=>c.id==='scout1'),{x:10,y:10,fatigue:0});
    Object.assign(o.myCreeps.find(c=>c.id==='scout2'),{x:12,y:10,fatigue:0});
    o.flags.forEach(f=>{f.my=true;});
    Object.assign(o.flags.find(f=>f.id==='east'),{x:15,y:10,my:undefined});
    for(const p of [...o.myCreeps,...o.enemies,...o.flags])Object.assign(p,transform(p));
    const walls=new Set();
    for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)if(dx||dy)walls.add(key(transform({x:10+dx,y:10+dy})));
    return walls;
}
// Bounded test search over the ACTUAL supplied matrix, including blocked cells.
// It supplies reports only; it does not resolve commands or move any actor.
function report(from,goal,{costMatrix,maxOps}) {
    assert.equal(maxOps,1000);
    const queue=[point(from)],seen=new Set([key(from)]),prior=new Map(); let end;
    for(let head=0;head<queue.length&&head<400;head++) {
        const p=queue[head]; if(gap(p,goal.pos)<=goal.range){end=p;break;}
        for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)if(dx||dy) {
            const q={x:p.x+dx,y:p.y+dy};
            if(q.x<0||q.y<0||q.x>=100||q.y>=100||seen.has(key(q))||costMatrix.get(q.x,q.y)===255)continue;
            seen.add(key(q));prior.set(key(q),p);queue.push(q);
        }
    }
    if(!end)return {path:[],incomplete:true,ops:Math.min(seen.size,400)};
    const path=[];for(let p=end;key(p)!==key(from);p=prior.get(key(p)))path.unshift(p);
    return {path,incomplete:false,ops:Math.min(seen.size,400)};
}
function world(symmetry=0,{boxed=true,empty=false}={}) {
    const o=presetFixture(),walls=arrange(o,symmetry);o.enemies=[];o.creeps=o.myCreeps;
    const w={o,walls,calls:[],boxed,empty,reads:0};
    w.context={compatible:true,CostMatrix:TestCostMatrix,
        terrainAt:p=>{w.reads++;return w.boxed&&walls.has(key(p))?1:0;},
        search:(from,goal,opts)=>{
            w.calls.push(from.id);
            return w.empty&&from.id==='scout1'?{path:[],incomplete:false,ops:0}:report(from,goal,opts);
        }};
    return w;
}
function plan(w,previous=null) {
    const input=JSON.stringify([w.o,previous]),p=planFlagRaid(w.o,previous,w.context);
    assert.equal(JSON.stringify([w.o,previous]),input);assert.equal(p.state.phase,'active');
    for(const [k,n]of Object.entries(p.diagnostic.work))assert(n<=(k==='ops'?2000:flagRaidLimits[k]),k);
    const steps=[...p.moves.values()].filter(Boolean);assert.equal(new Set(steps.map(key)).size,steps.length);
    for(const [id,q]of p.moves)if(q) {
        const c=w.o.myCreeps.find(c=>c.id===id);assert.equal(gap(c,q),1);
        assert(!w.o.creeps.some(a=>a.hits>0&&key(a)===key(q)));
        assert(!(w.boxed&&w.walls.has(key(q))));
    }
    assert.equal(new Set(p.state.assignments.map(a=>a.targetId)).size,p.state.assignments.length);
    return p;
}
for(let symmetry=0;symmetry<8;symmetry++)for(const failure of ['incomplete','empty','stalled']) {
    test(`failed scout claim releases reachable flag: ${failure}, symmetry=${symmetry}`,t=>{
        const w=world(symmetry,{boxed:failure==='incomplete',empty:failure==='empty'});
        let p=plan(w);
        if(failure==='stalled') {
            assert(p.moves.get('scout1'));assert.equal(p.moves.get('scout2'),null);
            for(let tick=2;tick<=4;tick++){w.o.tick=tick;w.calls=[];p=plan(w,p.state);}
        }
        if(symmetry===0)t.diagnostic(JSON.stringify({failure,tick:w.o.tick,queries:w.calls,
            moves:[...p.moves].filter(([,q])=>q),blocked:p.state.blocked,targets:p.diagnostic.targets}));
        assert.equal(p.moves.get('scout1'),null);
        assert(p.moves.get('scout2'),'the reachable second scout must receive a step in the same call');
        assert.deepEqual(w.calls,failure==='stalled'?['scout2']:['scout1','scout2']);
        assert.deepEqual(p.state.assignments.map(a=>a.actorId),['scout2']);
        assert(p.state.blocked.some(b=>b.actorId==='scout1'&&b.targetId==='east'&&b.until===w.o.tick+3));
        assert.equal(w.o.flags.find(f=>f.id==='east').my,undefined);
        const queries=w.calls.length,reads=w.reads,duplicate=plan(w,p.state);
        assert.strictEqual(duplicate.state,p.state);assert([...duplicate.moves.values()].every(q=>q===null));
        assert.equal(w.calls.length,queries);assert.equal(w.reads,reads);
    });
}
test('successful first route keeps its claim against the second scout',()=>{
    const w=world(0,{boxed:false}),p=plan(w);
    assert(p.moves.get('scout1'));assert.equal(p.moves.get('scout2'),null);
    assert.deepEqual(w.calls,['scout1']);assert.equal(p.state.blocked.length,0);
});
test('scout already standing on an unowned flag keeps the claim without a route',()=>{
    const w=world(0,{boxed:false});Object.assign(w.o.myCreeps.find(c=>c.id==='scout1'),{x:15,y:10});
    const p=plan(w);assert([...p.moves.values()].every(q=>q===null));assert.deepEqual(w.calls,[]);
    assert.equal(w.o.flags.find(f=>f.id==='east').my,undefined);
});
test('two successful routes retain distinct flag assignments',()=>{
    const w=world(0,{boxed:false});Object.assign(w.o.flags.find(f=>f.id==='west'),{x:15,y:15,my:false});
    const p=plan(w);assert.equal(p.state.assignments.length,2);assert.equal(new Set(p.state.assignments.map(a=>a.targetId)).size,2);
    assert.deepEqual(w.calls,['scout1','scout2']);
});
test('second unavailable route holds and backs off both actors without retry',()=>{
    const w=world();w.context.search=from=>{w.calls.push(from.id);return {path:[],incomplete:true,ops:0};};
    const p=plan(w);assert([...p.moves.values()].every(q=>q===null));assert.equal(p.state.blocked.length,2);
    assert.deepEqual(w.calls,['scout1','scout2']);
});
test('malformed first report still stops all actors without a second query',()=>{
    const w=world();w.context.search=from=>{w.calls.push(from.id);return {path:[{x:99,y:99}],incomplete:false,ops:1};};
    const p=planFlagRaid(w.o,null,w.context);assert.equal(p.state.reason,'route-report-unavailable');
    assert([...p.moves.values()].every(q=>q===null));assert.deepEqual(w.calls,['scout1']);
});
test('a malformed second report after release still stops the complete plan',()=>{
    const w=world(),search=w.context.search;
    w.context.search=(from,...args)=>from.id==='scout1'?search(from,...args):
        (w.calls.push(from.id),{path:[{x:99,y:99}],incomplete:false,ops:1});
    const p=planFlagRaid(w.o,null,w.context);assert.equal(p.state.reason,'route-report-unavailable');
    assert([...p.moves.values()].every(q=>q===null));assert.deepEqual(w.calls,['scout1','scout2']);
});
test('release follows observed scout order rather than names',()=>{
    const w=world();
    const a=w.o.myCreeps.find(c=>c.id==='scout1'),b=w.o.myCreeps.find(c=>c.id==='scout2');
    [a.id,b.id]=[b.id,a.id];const p=plan(w);
    assert.equal(p.moves.get('scout2'),null);assert(p.moves.get('scout1'));
    assert.deepEqual(w.calls,['scout2','scout1']);
});
test('enemy-owned flags use the same route-release rule',()=>{
    const w=world();w.o.flags.find(f=>f.id==='east').my=false;
    const p=plan(w);assert(p.moves.get('scout2'));assert.equal(w.o.flags.find(f=>f.id==='east').my,false);
});
test('fatigued second scout receives no new route or step',()=>{
    const w=world();w.o.myCreeps.find(c=>c.id==='scout2').fatigue=1;
    const p=plan(w);assert([...p.moves.values()].every(q=>q===null));assert.deepEqual(w.calls,['scout1']);
});
test('releasing a failed claim preserves the second scout\'s still-valid different assignment',()=>{
    const w=world(0,{boxed:false});Object.assign(w.o.flags.find(f=>f.id==='west'),{x:15,y:12,my:false});
    const first=plan(w);assert.equal(first.state.assignments.find(a=>a.actorId==='scout2').targetId,'west');
    w.boxed=true;w.o.tick=2;w.calls=[];
    const p=plan(w,first.state);assert.equal(p.state.assignments.find(a=>a.actorId==='scout2').targetId,'west');
    assert.deepEqual(w.calls,['scout1']);assert(p.moves.get('scout2'));
});
for(let symmetry=0;symmetry<8;symmetry++)test(`boxed scout retries cannot interrupt reachable scout progress, symmetry=${symmetry}`,t=>{
    const w=world(symmetry),c=w.o.myCreeps.find(c=>c.id==='scout2'),f=w.o.flags.find(f=>f.id==='east');
    let previous=null,arrival=null;const steps=[];
    for(let tick=1;tick<=8;tick++) {
        w.o.tick=tick;
        if(key(c)===key(f)){arrival=tick;break;}
        w.calls=[];const p=plan(w,previous),q=p.moves.get(c.id);
        steps.push({tick,queries:[...w.calls],next:q});
        // Supply the chosen legal step as the next observation. This is not
        // native movement arbitration, a capture observation or a score model.
        if(q)Object.assign(c,q);previous=p.state;
    }
    if(symmetry===0)t.diagnostic(JSON.stringify({suppliedArrivalTick:arrival,steps,native:false}));
    assert.equal(arrival,4);assert.equal(f.my,undefined);
    assert.deepEqual(steps.map(s=>s.queries),[['scout1','scout2'],[],[]]);
});
