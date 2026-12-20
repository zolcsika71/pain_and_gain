// Invented barriers and supplied arrivals. No retained payloads or combat engine.
import test from 'node:test';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {world} from '../fixtures/concentrated-assault-world.js';
const {planQuietAssembly,groupDetourLimits}=await import(process.env.PAG_ASSEMBLY_BASELINE
    ?pathToFileURL(process.env.PAG_ASSEMBLY_BASELINE):new URL('../../src/strategy/group-travel-detour.js',import.meta.url));
const cell=p=>`${p.x},${p.y}`;
const range=(a,b)=>Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y));
function scene(symmetry=0){
    const w=world(symmetry);
    [[52,22],[51,20],[52,24],[51,25],[40,61]].forEach(([x,y],i)=>Object.assign(w.group[i],w.project({x,y})));
    w.o.enemies.forEach((c,i)=>Object.assign(c,w.project({x:90+i%4,y:85+Math.floor(i/4)})));
    const walls=new Set();
    for(let x=28;x<=64;x++)walls.add(cell(w.project({x,y:40})));
    w.read=p=>walls.has(cell(p))?1:0;return w;
}
function plan(w,options={}){
    const before=JSON.stringify(w.o),reads=[];
    const p=planQuietAssembly(w.o,w.group,{read:q=>{reads.push(cell(q));return w.read(q);},remoteRoute:true,...options});
    assert.equal(JSON.stringify(w.o),before);assert.equal(new Set(reads).size,reads.length);
    assert.equal(reads.length,p.work.terrainReads);
    for(const[k,cap]of Object.entries(groupDetourLimits))assert(p.work[k]<=cap,k);
    for(const c of w.group.slice(0,4))assert.equal(p.moves.get(c.id)??null,null);
    for(const[id,q]of p.moves)if(q){
        assert.equal(id,w.group[4].id);assert.equal(range(w.group[4],q),1);
        assert.equal(w.read(q),0);assert(!w.o.creeps.some(c=>cell(c)===cell(q)));
        for(const e of w.o.enemies){
            const has=k=>e.body.some(p=>p.type===k&&p.hits>0);
            if(has('attack')||has('ranged_attack'))assert(range(q,e)-(has('ranged_attack')?3:1)-Number(has('move'))>=8);
        }
    }
    return p;
}
for(let symmetry=0;symmetry<8;symmetry++)test(`single remote melee routes around an out-of-window barrier orientation=${symmetry}`,()=>{
    const w=scene(symmetry),held=w.group.slice(0,4).map(cell);
    const old=plan(w,{remoteRoute:false});assert.equal(old.reason,'disconnected');
    let distance=null,steps=0;
    while(range(w.group[4],w.group[0])>3&&steps<100){
        const p=plan(w);assert.equal(p.status,'planned');assert.equal(p.reason,'bounded-assembly-route');
        if(distance!==null)assert.equal(p.distances[0].current,distance-1);
        distance=p.distances[0].current;Object.assign(w.group[4],p.moves.get(w.group[4].id));steps++;
        assert.deepEqual(w.group.slice(0,4).map(cell),held);
    }
    assert(steps>36);assert(range(w.group[4],w.group[0])<=3);
});
test('failed arrivals repeat the same safe first step without moving support',()=>{
    const w=scene(),first=plan(w);assert.equal(first.status,'planned');
    for(let i=0;i<5;i++)assert.deepEqual(plan(w),first);
});
test('reserved first step is never used and all currently occupied cells block routes',()=>{
    const w=scene(),first=plan(w),q=first.moves.get(w.group[4].id);assert(q);
    const p=plan(w,{reserved:new Set([cell(q)])});assert.equal(p.status,'planned');assert.notDeepEqual(p.moves.get(w.group[4].id),q);
    const blocker=w.o.myCreeps.find(c=>!w.group.includes(c));Object.assign(blocker,q);
    assert.notDeepEqual(plan(w).moves.get(w.group[4].id),q);
});
test('fresh threat covering a previously selected step cancels that route',()=>{
    const w=scene(),first=plan(w),q=first.moves.get(w.group[4].id);assert(q);
    Object.assign(w.o.enemies.find(c=>c.body.some(p=>p.type==='ranged_attack')),q);
    const p=plan(w);assert.equal(p.status,'unchanged');assert.equal(p.moves.size,0);
});
test('a sealed destination exhausts at most 1600 cell classifications and never emits a partial route',()=>{
    const w=scene();w.read=p=>range(p,w.group[0])===4?1:0;
    const p=plan(w);assert.equal(p.status,'unchanged');assert.equal(p.reason,'route-limit');
    assert.equal(p.work.cells,1600);assert.equal(p.moves.size,0);
});
test('blocked start and fatigued remote actor hold',()=>{
    const w=scene();w.group[4].fatigue=1;assert.equal(plan(w).moves.size,0);
    w.group[4].fatigue=0;w.read=()=>1;assert.equal(plan(w).moves.size,0);
});
test('quartets and multiple outsiders retain the existing field',()=>{
    const w=scene();w.group.pop();Object.assign(w.group[3],{x:40,y:61});
    assert.deepEqual(plan(w),plan(w,{remoteRoute:false}));
    const v=scene();Object.assign(v.group[3],{x:42,y:59});
    assert.deepEqual(plan(v),plan(v,{remoteRoute:false}));
});

// An independent exhaustive BFS oracle checks heap ordering/decrease-key on
// generated uneven obstacles. This full-map work is test-only.
for(let seed=1;seed<=8;seed++)test(`complete route length agrees with independent BFS seed=${seed}`,()=>{
    const w=scene();let random=seed;
    const occupied=new Set(w.o.creeps.map(cell)),walls=new Set();
    for(let y=15;y<=65;y++)for(let x=25;x<=60;x++){
        random=(Math.imul(random,1664525)+1013904223)>>>0;
        if(random%7===0&&!occupied.has(`${x},${y}`))walls.add(`${x},${y}`);
    }
    w.read=p=>walls.has(cell(p))?1:0;
    const clear=p=>p.x>=0&&p.x<100&&p.y>=0&&p.y<100&&!walls.has(cell(p))&&!occupied.has(cell(p))&&
        w.o.enemies.every(e=>{
            const has=k=>e.body.some(p=>p.type===k&&p.hits>0);
            return !has('attack')&&!has('ranged_attack')||range(p,e)-(has('ranged_attack')?3:1)-Number(has('move'))>=8;
        });
    const distance=new Map(),queue=[];
    for(let y=0;y<100;y++)for(let x=0;x<100;x++)if(range({x,y},w.group[0])<=3&&clear({x,y})){
        distance.set(`${x},${y}`,0);queue.push({x,y});
    }
    occupied.delete(cell(w.group[4]));
    for(let i=0;i<queue.length;i++){
        const c=queue[i];
        for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)if(dx||dy){
            const p={x:c.x+dx,y:c.y+dy};
            if(clear(p)&&!distance.has(cell(p))){distance.set(cell(p),distance.get(cell(c))+1);queue.push(p);}
        }
    }
    const p=plan(w);assert.equal(p.status,'planned');
    assert.equal(p.distances[0].current,distance.get(cell(w.group[4])));
    assert.equal(distance.get(cell(p.moves.get(w.group[4].id))),p.distances[0].current-1);
});
