// Generated observations/reports; body getter counts are not Arena CPU timings.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {presetFixture} from '../fixtures/secondary-generated-world.js';
import {TestCostMatrix} from '../fixtures/arena-cost-matrix.js';
import {withoutPreparedRaidMobility as reference} from '../fixtures/raid-before-paired-retreat.js';
const url=process.env.PAG_RAID_MOBILITY_MODULE??new URL('../../src/strategy/flag-raid.js',import.meta.url).href;
const {planFlagRaid:current,flagRaidLimits}=await import(url);
const pos=p=>({x:p.x,y:p.y}),key=p=>p.y*100+p.x;
const gap=(a,b)=>Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y));
function world(kind='preset',moveLast=false){
    const o=presetFixture();o.tick=1;
    o.myCreeps.forEach((c,i)=>{
        Object.assign(c,{x:70+i%4,y:70+Math.floor(i/4),fatigue:1});
        for(const p of c.body)if(p.type==='heal'){c.hits-=p.hits;p.hits=0;}
    });
    const a=o.myCreeps.find(c=>c.id==='scout1'),b=o.myCreeps.find(c=>c.id==='scout2');
    Object.assign(a,{x:10,y:10,fatigue:0});Object.assign(b,{x:10,y:12,fatigue:0});
    const places=[[14,10],[14,12],[16,10],[16,12],[18,10],[18,12],[20,11]];
    o.flags.forEach((f,i)=>Object.assign(f,{x:places[i][0],y:places[i][1],my:false}));
    if(kind!=='preset')for(const e of o.enemies){
        e.body=Array.from({length:50},(_,j)=>({type:j===(moveLast?49:0)?'move':
            kind==='unarmed'?'tough':kind==='mobile-melee'?'attack':kind==='hybrid'&&j%2?'attack':'ranged_attack',hits:100}));
        if(kind==='immobile-ranged')e.body.find(p=>p.type==='move').hits=0;
        if(kind==='damaged-ranged'){
            e.body.find(p=>p.type==='ranged_attack').type='attack';
            e.body.forEach(p=>{if(p.type==='ranged_attack')p.hits=0;});
        }
        e.hits=e.body.reduce((sum,p)=>sum+p.hits,0);e.hitsMax=5000;
    }
    o.creeps=[...o.myCreeps,...o.enemies];
    const counts={friend:{type:0,hits:0},enemy:{type:0,hits:0}};
    for(const c of o.creeps)c.body=c.body.map(p=>{
        const type=p.type;let hits=p.hits;const n=counts[c.my?'friend':'enemy'];
        return {get type(){n.type++;return type;},get hits(){n.hits++;return hits;},set hits(value){hits=value;}};
    });
    return{o,a,b,counts};
}
// Independent bounded BFS over the supplied matrix. No engine arbitration.
function search(from,goal,{costMatrix,maxOps}){
    assert.equal(maxOps,1000);const queue=[pos(from)],seen=new Set([key(from)]),prior=new Map();let end;
    for(let head=0;head<queue.length&&head<400;head++){
        const p=queue[head];if(gap(p,goal.pos)<=goal.range){end=p;break;}
        for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)if(dx||dy){
            const q={x:p.x+dx,y:p.y+dy};
            if(q.x<0||q.y<0||q.x>=100||q.y>=100||seen.has(key(q))||costMatrix.get(q.x,q.y)===255)continue;
            seen.add(key(q));prior.set(key(q),p);queue.push(q);
        }
    }
    if(!end)return{path:[],incomplete:true,ops:Math.min(400,seen.size)};
    const path=[];for(let p=end;key(p)!==key(from);p=prior.get(key(p)))path.unshift(p);
    return{path,incomplete:false,ops:Math.min(400,seen.size)};
}
function compare(w,old=null,now=null){
    const input=JSON.stringify([w.o,old,now]);
    const run=(policy,previous)=>{
        const start=structuredClone(w.counts),terrain=[],queries=[];
        const p=policy(w.o,previous,{compatible:true,CostMatrix:TestCostMatrix,
            terrainAt:q=>{terrain.push(pos(q));return 0;},search:(from,goal,opts)=>{
                queries.push([from.id,pos(from),goal,opts.maxOps,createHash('sha256').update(opts.costMatrix.data).digest('hex')]);
                return search(from,goal,opts);
            }});
        const reads={};for(const side of ['friend','enemy'])reads[side]=Object.fromEntries(
            ['type','hits'].map(k=>[k,w.counts[side][k]-start[side][k]]));
        assert.equal(p.state.phase,'active');
        for(const[k,n]of Object.entries(p.diagnostic.work))assert(n<=(k==='ops'?2000:flagRaidLimits[k]),k);
        return{p,terrain,queries,reads};
    };
    const a=run(reference,old),b=run(current,now);
    assert.deepEqual([b.p.state,[...b.p.moves],b.p.diagnostic],[a.p.state,[...a.p.moves],a.p.diagnostic]);
    assert.deepEqual(b.terrain,a.terrain);assert.deepEqual(b.queries,a.queries);
    assert.deepEqual(b.reads.friend,a.reads.friend);
    for(const k of ['type','hits'])assert(b.reads.enemy[k]<=a.reads.enemy[k]);
    assert.equal(JSON.stringify([w.o,old,now]),input);
    return{a,b};
}
for(const kind of ['mobile-ranged','mobile-melee','immobile-ranged','damaged-ranged','hybrid','unarmed'])
    for(const moveLast of [false,true])test(`arrival reuses enemy mobility: ${kind}, MOVE last=${moveLast}`,t=>{
        const w=world(kind,moveLast);let a=null,b=null,before=0,after=0;
        for(let tick=1;tick<=3;tick++){
            w.o.tick=tick;const c=compare(w,a,b);a=c.a.p.state;b=c.b.p.state;
            before+=c.a.reads.enemy.type;after+=c.b.reads.enemy.type;
            if(kind!=='unarmed')assert(c.b.reads.enemy.hits<c.a.reads.enemy.hits,'skip repeated MOVE hits reads');
            const duplicate=compare(w,a,b);assert.equal(duplicate.b.queries.length,0);assert.equal(duplicate.b.terrain.length,0);
            assert.deepEqual(duplicate.a.reads,duplicate.b.reads);
            for(const[id,q]of c.b.p.moves)if(q)Object.assign(w.o.myCreeps.find(c=>c.id===id),q);
        }
        t.diagnostic(JSON.stringify({kind,moveLast,observations:3,duplicates:3,enemyTypeReads:{before,after},nativeCPU:false}));
        if(kind==='unarmed')assert.equal(after,before);else assert(after<before,'skip repeated enemy MOVE scans');
    });
test('ordinary preset bodies also avoid repeated MOVE scans',t=>{
    const c=compare(world());assert(c.b.reads.enemy.type<c.a.reads.enemy.type);
    t.diagnostic(JSON.stringify({kind:'preset',before:c.a.reads.enemy,after:c.b.reads.enemy,nativeCPU:false}));
});
function nearWorld(){
    const w=world('mobile-ranged');Object.assign(w.a,{x:14,y:14});w.b.fatigue=1;
    w.o.flags.forEach(f=>{f.my=true;});
    Object.assign(w.o.flags.find(f=>f.id==='east'),{x:19,y:19,my:false});
    Object.assign(w.o.flags.find(f=>f.id==='north'),{x:14,y:24,my:false});
    Object.assign(w.o.enemies[0],{x:26,y:19});return w;
}
test('next observation refreshes destroyed MOVE and switches from approach to capture',()=>{
    const w=nearWorld(),first=compare(w);assert.equal(first.b.p.state.assignments[0].targetId,'north');
    assert(first.b.p.diagnostic.prepositioningMask);
    w.o.tick=2;const e=w.o.enemies[0];e.hits-=100;e.body.find(p=>p.type==='move').hits=0;
    // An observed ownership change releases the retained north assignment.
    // Damage alone need not override a still-eligible retained target.
    w.o.flags.find(f=>f.id==='north').my=true;
    const next=compare(w,first.a.p.state,first.b.p.state);
    assert.equal(next.b.p.state.assignments[0].targetId,'east');assert(!next.b.p.diagnostic.prepositioningMask);
    assert.equal(next.b.queries[0][2].range,0);
});
test('fatigued armed enemies keep the conservative mobile arrival envelope',()=>{
    const w=nearWorld();w.o.enemies[0].fatigue=100;const c=compare(w);
    assert.equal(c.b.p.state.assignments[0].targetId,'north');assert(c.b.p.diagnostic.prepositioningMask);
    assert.equal(c.b.queries[0][2].range,2);
});
test('dead enemies in the full observation add no preparation or arrival scans',()=>{
    const w=world();w.o.enemies.forEach(e=>{e.hits=0;e.body.forEach(p=>{p.hits=0;});});w.o.enemies=[];
    const c=compare(w);assert.deepEqual(c.a.reads,c.b.reads);assert.equal(c.b.p.diagnostic.work.threatChecks,0);
});
for(const control of ['all flags owned','scouts fatigued'])test(`no added body scans without arrival demand: ${control}`,()=>{
    const w=world('mobile-ranged',true);
    if(control==='all flags owned')w.o.flags.forEach(f=>{f.my=true;});
    else {w.a.fatigue=1;w.b.fatigue=1;}
    const c=compare(w);assert.deepEqual(c.a.reads,c.b.reads);assert.equal(c.b.queries.length,0);
});
