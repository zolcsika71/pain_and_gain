// Generated observations and matrix reports; no replay/native CPU measurement.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {presetFixture} from '../fixtures/secondary-generated-world.js';
import {TestCostMatrix} from '../fixtures/arena-cost-matrix.js';
import {withoutFlagMarginCache as uncached} from '../fixtures/raid-before-paired-retreat.js';
const url=process.env.PAG_FLAG_MARGIN_MODULE??new URL('../../src/strategy/flag-raid.js',import.meta.url).href;
const {planFlagRaid:current,flagRaidLimits}=await import(url);
const pos=p=>({x:p.x,y:p.y}),key=p=>`${p.x},${p.y}`;
const gap=(a,b)=>Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y));
function world(symmetry=0) {
    const o=presetFixture();o.tick=1;
    o.myCreeps.forEach((c,i)=>Object.assign(c,{x:70+i%4,y:70+Math.floor(i/4),fatigue:1}));
    const a=o.myCreeps.find(c=>c.id==='scout1'),b=o.myCreeps.find(c=>c.id==='scout2');
    Object.assign(a,{x:14,y:14,fatigue:0});Object.assign(b,{x:14,y:13,fatigue:0});
    o.flags.forEach(f=>{f.my=true;});
    Object.assign(o.flags.find(f=>f.id==='east'),{x:19,y:19,my:false});
    Object.assign(o.flags.find(f=>f.id==='north'),{x:14,y:24,my:false});
    const enemy=o.enemies[1];Object.assign(enemy,{x:26,y:19});o.enemies=[enemy];
    const transform=p=>{let{x,y}=p;if(symmetry&1)[x,y]=[y,x];if(symmetry&2)x=99-x;if(symmetry&4)y=99-y;return{x,y};};
    for(const p of [...o.myCreeps,...o.enemies,...o.flags])Object.assign(p,transform(p));
    o.creeps=[...o.myCreeps,...o.enemies];return{o,a,b,enemy};
}
// Reports are generated from the actual matrix, never movement arbitration.
function search(from,goal,{costMatrix,maxOps}) {
    assert.equal(maxOps,1000);const queue=[pos(from)],seen=new Set([key(from)]),prior=new Map();let end;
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
const normalize=p=>[p.state,[...p.moves],{...p.diagnostic,work:{...p.diagnostic.work,threatChecks:0}}];
function compare(w,old=null,now=null) {
    const input=JSON.stringify([w.o,old,now]);
    const run=(policy,previous)=>{
        const reads=[],queries=[];
        const p=policy(w.o,previous,{compatible:true,CostMatrix:TestCostMatrix,
            terrainAt:q=>{reads.push([q.x,q.y]);return 0;},search:(from,goal,opts)=>{
                queries.push([from.id,pos(from),goal,opts.maxOps,createHash('sha256').update(opts.costMatrix.data).digest('hex')]);
                return search(from,goal,opts);
            }});
        assert.equal(p.state.phase,'active');
        for(const[k,n]of Object.entries(p.diagnostic.work))assert(n<=(k==='ops'?2000:flagRaidLimits[k]),k);
        return{p,reads,queries};
    };
    const a=run(uncached,old),b=run(current,now);
    assert.deepEqual(normalize(b.p),normalize(a.p));assert.deepEqual(b.reads,a.reads);assert.deepEqual(b.queries,a.queries);
    assert(b.p.diagnostic.work.threatChecks<=a.p.diagnostic.work.threatChecks);
    assert.equal(JSON.stringify([w.o,old,now]),input);
    return{a,b,saved:a.p.diagnostic.work.threatChecks-b.p.diagnostic.work.threatChecks};
}
for(let symmetry=0;symmetry<8;symmetry++)test(`shared flag metrics preserve ordered behavior and traces, symmetry=${symmetry}`,t=>{
    const w=world(symmetry);let a=null,b=null,saved=0,before=0,after=0;
    for(let tick=1;tick<=6;tick++) {
        w.o.tick=tick;const c=compare(w,a,b);a=c.a.p.state;b=c.b.p.state;saved+=c.saved;
        before+=c.a.p.diagnostic.work.threatChecks;after+=c.b.p.diagnostic.work.threatChecks;
        const duplicate=compare(w,a,b);assert.equal(duplicate.a.queries.length,0);assert.equal(duplicate.b.reads.length,0);
        for(const[id,q]of c.b.p.moves)if(q)Object.assign(w.o.myCreeps.find(c=>c.id===id),q);
    }
    t.diagnostic(JSON.stringify({kind:'flag-margin-cache',symmetry,frames:6,duplicates:6,before,after,saved,nativeCPU:false}));
    assert(saved>0,'repeated flag threat comparisons must be shared');
});
for(const armyEvades of [false,true])test(`maximum flag-metric reuse, armyEvades=${armyEvades}`,t=>{
    const w=world();Object.assign(w.a,{x:12,y:12});Object.assign(w.b,{x:12,y:11});
    for(const c of w.o.myCreeps)for(const p of c.body)if(p.type==='heal'){c.hits-=p.hits;p.hits=0;}
    if(armyEvades)w.o.myCreeps.filter(c=>c!==w.a&&c!==w.b).forEach((c,i)=>Object.assign(c,{x:21+i%3,y:17+Math.floor(i/3),fatigue:0}));
    const places=[[17,14],[17,15],[17,16],[18,14],[18,15],[19,14],[19,15]];
    w.o.flags.forEach((f,i)=>Object.assign(f,{x:places[i][0],y:places[i][1],my:false}));
    w.o.enemies=presetFixture().enemies;
    w.o.enemies.forEach((e,i)=>Object.assign(e,{x:26+i%4,y:19+Math.floor(i/4),hits:5000,hitsMax:5000,
        body:Array.from({length:50},(_,j)=>({type:j%2?'move':'ranged_attack',hits:100}))}));
    w.o.creeps=[...w.o.myCreeps,...w.o.enemies];let a=null,b=null,last;
    for(let tick=1;tick<=3;tick++) {
        w.o.tick=tick;last=compare(w,a,b);a=last.a.p.state;b=last.b.p.state;
        if(tick<3)for(const[id,q]of last.b.p.moves)if(q)Object.assign(w.o.myCreeps.find(c=>c.id===id),q);
    }
    t.diagnostic(JSON.stringify({kind:'maximum-flag-margin-cache',armyEvades,before:last.a.p.diagnostic.work.threatChecks,
        after:last.b.p.diagnostic.work.threatChecks,saved:last.saved,nativeCPU:false}));
    assert(last.saved>0);
});
test('flag metrics refresh after observed enemy movement on the next tick',()=>{
    const w=world();Object.assign(w.a,{x:13,y:14});w.b.fatigue=1;
    const first=compare(w);assert.equal(first.b.p.state.assignments[0].targetId,'east');
    // Supply non-displacement and an enemy's one-cell move, not a future forecast.
    w.o.tick=2;w.enemy.x=25;const next=compare(w,first.a.p.state,first.b.p.state);
    assert.equal(next.b.p.state.assignments[0].targetId,'north');
});
for(const control of ['all flags owned','scouts unavailable','no armed enemies'])test(`no extra threat work: ${control}`,()=>{
    const w=world();
    if(control==='all flags owned')w.o.flags.forEach(f=>{f.my=true;});
    if(control==='scouts unavailable'){w.a.fatigue=1;w.b.fatigue=1;}
    if(control==='no armed enemies'){w.o.enemies=[];w.o.creeps=w.o.myCreeps;}
    const c=compare(w);assert.equal(c.saved,0);assert.equal(c.b.p.diagnostic.work.threatChecks,c.a.p.diagnostic.work.threatChecks);
});
