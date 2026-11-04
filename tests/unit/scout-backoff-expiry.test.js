// Generated observations and route reports; no replay, engine or client.
import test from 'node:test';
import assert from 'node:assert/strict';
import {planFlagRaid} from '../../src/strategy/flag-raid.js';
import {presetFixture} from '../fixtures/secondary-generated-world.js';
import {TestCostMatrix} from '../fixtures/arena-cost-matrix.js';

function world(success = false) {
    const o = presetFixture(); o.tick = 1;
    o.myCreeps.forEach((c,i)=>Object.assign(c,{x:70+i%4,y:70+Math.floor(i/4),fatigue:1}));
    Object.assign(o.myCreeps.find(c=>c.id==='scout1'),{x:10,y:10,fatigue:0});
    Object.assign(o.myCreeps.find(c=>c.id==='scout2'),{x:20,y:20,fatigue:0});
    o.flags.forEach(f=>{f.my=true;});
    Object.assign(o.flags.find(f=>f.id==='east'),{x:11,y:10,my:undefined});
    o.creeps=[...o.myCreeps,...o.enemies];
    const w={o,success,calls:[],terrain:0};
    w.context={compatible:true,CostMatrix:TestCostMatrix,terrainAt:()=>{w.terrain++;return 0;},
        search:from=>{w.calls.push(from.id);return w.success&&from.id==='scout1'?
            {path:[{x:11,y:10}],incomplete:false,ops:1}:{path:[],incomplete:true,ops:1};}};
    return w;
}
const plan=(w,previous=null)=>planFlagRaid(w.o,previous,w.context);
const block=p=>p.state.blocked.find(b=>b.actorId==='scout1'&&b.targetId==='east');
const invalid=[
    ['past',t=>t-1],['already expired',t=>t],['four ticks',t=>t+4],
    ['rest of match',t=>t+2000],['maximum integer',()=>Number.MAX_SAFE_INTEGER],
    ['minimum integer',()=>Number.MIN_SAFE_INTEGER],['negative',()=>-1],
    ['fraction',t=>t+1.5],['NaN',()=>NaN],['infinity',()=>Infinity],
    ['string',()=> '4'],['BigInt',()=>4n],['Symbol',()=>Symbol('until')],
    ['null',()=>null],['missing',()=>undefined],
];
for(const [label,make]of invalid)for(const duplicate of [false,true]) {
    test(`invalid ${label} expiry fails closed, duplicate=${duplicate}`,()=>{
        const w=world(),first=plan(w);assert.equal(first.state.phase,'active');assert.equal(block(first).until,4);
        const previous=structuredClone(first.state);previous.blocked[0].until=make(previous.lastTick);
        w.o.tick=duplicate?1:2;w.calls=[];w.terrain=0;
        const p=plan(w,previous);
        assert.equal(p.state.phase,'finished');assert.equal(p.state.reason,'state-unavailable');
        assert.equal(p.moves.size,14);assert([...p.moves.values()].every(q=>q===null));
        assert.equal(p.diagnostic.contest,undefined);assert.equal(p.diagnostic.work.queries,0);
        assert.deepEqual(w.calls,[]);assert.equal(w.terrain,0);
    });
}
for(const lastTick of [1,1999])for(const remaining of [1,2,3])for(const duplicate of [false,true]) {
    test(`valid expiry offset=${remaining}, previous=${lastTick}, duplicate=${duplicate}`,()=>{
        const w=world(),first=plan(w),previous=structuredClone(first.state);
        // Either scout may now try the unavailable flag. Rebase every emitted
        // block when supplying a late clock, not only the first actor's timer.
        previous.lastTick=lastTick;for(const b of previous.blocked)b.until=lastTick+remaining;
        w.o.tick=duplicate?lastTick:lastTick+1;w.calls=[];w.terrain=0;w.success=true;
        const p=plan(w,previous);assert.equal(p.state.phase,'active');
        if(duplicate) {assert.deepEqual(w.calls,[]);assert.equal(block(p).until,lastTick+remaining);}
        else if(remaining===1) {assert(w.calls.includes('scout1'));assert.equal(block(p),undefined);assert(p.moves.get('scout1'));}
        else {assert(!w.calls.includes('scout1'));assert.equal(block(p).until,lastTick+remaining);}
    });
}
test('natural incomplete-route backoff expires at tick4 without extending the first block',()=>{
    const w=world();let p=plan(w);assert.equal(block(p).until,4);w.success=true;
    for(let tick=2;tick<=4;tick++) {
        w.o.tick=tick;w.calls=[];p=plan(w,p.state);assert.equal(p.state.phase,'active');
        if(tick<4){assert.equal(block(p).until,4);assert(!w.calls.includes('scout1'));}
        else {assert.equal(block(p),undefined);assert(w.calls.includes('scout1'));assert(p.moves.get('scout1'));}
    }
});
test('three supplied non-displacements still cause a three-tick backoff and fresh retry',()=>{
    const w=world(true);let p=plan(w);assert(p.moves.get('scout1'));
    for(let tick=2;tick<=7;tick++) {
        w.o.tick=tick;w.calls=[];p=plan(w,p.state);assert.equal(p.state.phase,'active');
        if(tick<4){assert.equal(p.state.assignments.find(a=>a.actorId==='scout1').stalls,tick-1);}
        else if(tick<7){assert.equal(block(p).until,7);assert(!p.moves.get('scout1'));}
        else {assert.equal(block(p),undefined);assert(w.calls.includes('scout1'));assert(p.moves.get('scout1'));}
    }
});
