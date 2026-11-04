// Generated observations and JS dispatch counts, never Arena CPU/heap timings.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {presetFixture} from '../fixtures/secondary-generated-world.js';
import {TestCostMatrix} from '../fixtures/arena-cost-matrix.js';
import {withoutDirectTerrainAdmission as baseline} from '../fixtures/raid-before-paired-retreat.js';
const {planFlagRaid:current}=await import(process.env.PAG_ADMISSION_MODULE??new URL('../../src/strategy/flag-raid.js',import.meta.url).href);
const key=p=>p.y*100+p.x,point=p=>({x:p.x,y:p.y});
const range=(a,b)=>Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y));
function world(symmetry=0){
    const o=presetFixture();o.tick=1;
    for(const p of [...o.myCreeps,...o.enemies,...o.flags]){
        let{x,y}=p;if(symmetry&1)[x,y]=[y,x];if(symmetry&2)x=99-x;if(symmetry&4)y=99-y;
        Object.assign(p,{x,y});
    }
    o.creeps=[...o.myCreeps,...o.enemies];return o;
}
// Bounded generated report from the actual supplied matrix; no engine/path API.
function search(from,goal,matrix){
    const queue=[point(from)],seen=new Set([key(from)]),prior=new Map();let end;
    for(let head=0;head<queue.length&&head<400;head++){
        const p=queue[head];if(range(p,goal.pos)<=goal.range){end=p;break;}
        for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)if(dx||dy){
            const q={x:p.x+dx,y:p.y+dy};
            if(q.x<0||q.y<0||q.x>=100||q.y>=100||seen.has(key(q))||matrix.get(q.x,q.y)===255)continue;
            seen.add(key(q));prior.set(key(q),p);queue.push(q);
        }
    }
    if(!end)return{path:[],incomplete:true,ops:Math.min(400,seen.size)};
    const path=[];for(let p=end;key(p)!==key(from);p=prior.get(key(p)))path.unshift(p);
    return{path,incomplete:false,ops:Math.min(400,seen.size)};
}
function run(planner,o,previous,{terrain=()=>0,group=false}={}){
    const reads=[],queries=[];let literalChecks=0;
    const includes=Array.prototype.includes;
    // Instrument synchronous calls only, restoring the prototype before asserts.
    // Identical inherited helper calls cancel in the parent/current difference.
    Array.prototype.includes=function(...args){
        if(this.length===3&&this[0]===0&&this[1]===1&&this[2]===2)literalChecks++;
        return Reflect.apply(includes,this,args);
    };
    let result;
    try{
        result=planner(o,previous,{compatible:true,groupTravelDetour:group,CostMatrix:TestCostMatrix,
            terrainAt:p=>{reads.push(point(p));return terrain(p,reads.length);},
            search:(from,goal,opts)=>{
                queries.push([point(from),goal,opts.maxOps,createHash('sha256').update(opts.costMatrix.data).digest('hex')]);
                return search(from,goal,opts.costMatrix);
            }});
    }finally{Array.prototype.includes=includes;}
    return{result,reads,queries,literalChecks};
}
function compare(o,a=null,b=null,options={}){
    const input=JSON.stringify([o,a,b]);
    const old=run(baseline,o,a,options),now=run(current,o,b,options);
    assert.deepEqual([now.result.state,[...now.result.moves],now.result.diagnostic],
        [old.result.state,[...old.result.moves],old.result.diagnostic]);
    assert.deepEqual(now.reads,old.reads);assert.deepEqual(now.queries,old.queries);
    assert.equal(JSON.stringify([o,a,b]),input);
    return{old,now};
}
for(let symmetry=0;symmetry<8;symmetry++)for(const group of [false,true])
test(`terrain admission preserves decisions and removes read dispatch: symmetry=${symmetry}, group=${group}`,t=>{
    const o=world(symmetry);let a=null,b=null,total=0;
    const terrain=p=>{const n=(p.x*31+p.y*17)%113;return n<3?1:n===3?2:0;};
    for(let tick=1;tick<=3;tick++){
        o.tick=tick;const c=compare(o,a,b,{group,terrain});a=c.old.result.state;b=c.now.result.state;
        assert.equal(b.phase,'active');assert(c.now.reads.length>1000);
        assert.equal(c.old.literalChecks-c.now.literalChecks,c.now.reads.length,'no per-read literal includes call');
        total+=c.now.reads.length;
        const duplicate=compare(o,a,b,{group,terrain});assert.equal(duplicate.now.reads.length,0);
        assert.equal(duplicate.now.literalChecks,duplicate.old.literalChecks);
        // Supplied observations, including non-displacement at tick2.
        if(tick!==2)for(const[id,q]of c.now.result.moves)if(q)Object.assign(o.myCreeps.find(c=>c.id===id),q);
    }
    t.diagnostic(JSON.stringify({terrainReads:total,removedLiteralChecks:total,nativeCPU:false}));
});
for(const value of [0,-0,1,2])test(`numeric terrain ${Object.is(value,-0)?'-0':value} retains admission`,()=>{
    const c=compare(world(),null,null,{terrain:()=>value});assert.equal(c.now.result.state.phase,'active');
    assert(c.now.reads.length>0);assert.equal(c.now.result.diagnostic.work.terrainReads,c.now.reads.length);
});
let coercions=0;
const invalid=[undefined,null,false,true,'0','1','2',NaN,Infinity,-Infinity,-1,3,0n,new Number(0),{},[],Symbol('terrain'),
    {[Symbol.toPrimitive](){coercions++;return 0;}}];
for(const [i,value]of invalid.entries())test(`unknown terrain ${i} retains first-read failure holds`,()=>{
    const c=compare(world(),null,null,{terrain:()=>value});
    assert.equal(c.now.result.state.reason,'planning-unavailable');assert.equal(c.now.reads.length,1);
    assert.equal(c.now.result.diagnostic.work.terrainReads,1);assert([...c.now.result.moves.values()].every(p=>p===null));
    assert.equal(coercions,0,'terrain must never be coerced');
});
for(const group of [false,true])test(`late unknown terrain retains partial-work failure, group=${group}`,()=>{
    const c=compare(world(),null,null,{group,terrain:(p,n)=>n===50?undefined:0});
    assert.equal(c.now.result.state.reason,'planning-unavailable');assert.equal(c.now.reads.length,50);
    assert([...c.now.result.moves.values()].every(p=>p===null));
});
test('no-demand and invalid observations do not validate terrain',()=>{
    const o=world();o.enemies=[];o.creeps=o.myCreeps;o.flags.forEach(f=>{f.my=true;});o.myCreeps.forEach(c=>{c.fatigue=1;});
    const terrain=()=>assert.fail('terrain not needed');
    const c=compare(o,null,null,{terrain});assert.equal(c.now.reads.length,0);
    o.myCreeps[0].x=100;const bad=compare(o,null,null,{terrain});
    assert.equal(bad.now.result.state.reason,'observation-unavailable');assert.equal(bad.now.reads.length,0);
});
