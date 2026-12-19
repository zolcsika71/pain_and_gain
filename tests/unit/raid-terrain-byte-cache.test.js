// Generated worlds only. Counters measure JS container work, not Arena CPU.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {presetFixture} from '../fixtures/secondary-generated-world.js';
import {TestCostMatrix} from '../fixtures/arena-cost-matrix.js';
import {withoutByteTerrainSource} from '../fixtures/raid-before-paired-retreat.js';
const root=new URL('../../src/strategy/flag-raid.js',import.meta.url);
const target=new URL(process.env.PAG_TERRAIN_MODULE??root.href);
// Instrument only this module's lexical containers. Other Maps use actor/flag
// keys; its numeric Map keys belong to the terrain memo. Native helpers stay real.
async function instrument(source,url){
    for(const name of ['early-flag-priority','flag-raid-contest','paired-retreat','melee-travel-passage']){
        const from=`from './${name}.js'`;assert.equal(source.split(from).length,2);
        source=source.replace(from,`from '${new URL(`${name}.js`,url).href}'`);
    }
    for(const name of ['opening-melee-cohort','concentrated-assault','group-travel-detour']){
        const from=`from './${name}.js'`;assert.equal(source.split(from).length,2);
        source=source.replace(from,`from '${new URL(`${name}.js`,url).href}'`);
    }
    const probe=`export const probe={has:0,get:0,set:0,allocations:0,bytes:0};
class Map extends globalThis.Map {
 has(k){if(typeof k==='number')probe.has++;return super.has(k);}
 get(k){if(typeof k==='number')probe.get++;return super.get(k);}
 set(k,v){if(typeof k==='number')probe.set++;return super.set(k,v);}
}
class Uint8Array extends globalThis.Uint8Array {
 constructor(n){super(n);probe.allocations++;probe.bytes+=this.byteLength;}
}
`;
    return import('data:text/javascript;base64,'+Buffer.from(probe+source).toString('base64'));
}
const baseline=await instrument(withoutByteTerrainSource,root);
const current=await instrument(readFileSync(target,'utf8'),target);
const pos=p=>({x:p.x,y:p.y}),key=p=>p.y*100+p.x,gap=(a,b)=>Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y));
function world(symmetry=0){
    const o=presetFixture();o.tick=1;
    const transform=p=>{let{x,y}=p;if(symmetry&1)[x,y]=[y,x];if(symmetry&2)x=99-x;if(symmetry&4)y=99-y;return{x,y};};
    for(const p of [...o.myCreeps,...o.enemies,...o.flags])Object.assign(p,transform(p));
    o.creeps=[...o.myCreeps,...o.enemies];return o;
}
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
const defaultTerrain=p=>{const k=(p.x*31+p.y*17)%113;return k<3?1:k===3?2:0;};
function compare(o,a=null,b=null,{group=false,terrain=defaultTerrain,active=true}={}){
    const input=JSON.stringify([o,a,b]);
    const run=(module,previous)=>{
        const reads=[],queries=[],start={...module.probe};
        const result=module.planFlagRaid(o,previous,{compatible:true,CostMatrix:TestCostMatrix,groupTravelDetour:group,
            terrainAt:p=>{assert(Number.isInteger(p.x)&&Number.isInteger(p.y)&&p.x>=0&&p.y>=0&&p.x<100&&p.y<100);
                reads.push(pos(p));return terrain(p,reads.length);},search:(from,goal,opts)=>{
                queries.push([from.id,pos(from),goal,opts.maxOps,createHash('sha256').update(opts.costMatrix.data).digest('hex')]);
                return search(from,goal,opts);
            }});
        const work=Object.fromEntries(Object.entries(module.probe).map(([k,n])=>[k,n-start[k]]));
        if(active)assert.equal(result.state.phase,'active');
        assert.equal(new Set(reads.map(key)).size,reads.length,'terrain is read once per cell even when plain=0');
        for(const[k,n]of Object.entries(result.diagnostic.work))assert(n<=(k==='ops'?2000:module.flagRaidLimits[k]),k);
        return{result,reads,queries,work};
    };
    const old=run(baseline,a),now=run(current,b);
    assert.deepEqual([now.result.state,[...now.result.moves],now.result.diagnostic],
        [old.result.state,[...old.result.moves],old.result.diagnostic]);
    assert.deepEqual(now.reads,old.reads);assert.deepEqual(now.queries,old.queries);
    assert.equal(JSON.stringify([o,a,b]),input);return{old,now};
}
for(let symmetry=0;symmetry<8;symmetry++)for(const group of [false,true])
    test(`byte terrain memo preserves complete outputs/traces: symmetry=${symmetry}, group=${group}`,t=>{
        const o=world(symmetry);let a=null,b=null,oldCalls=0,cells=0;
        for(let tick=1;tick<=3;tick++){
            o.tick=tick;const c=compare(o,a,b,{group});a=c.old.result.state;b=c.now.result.state;
            assert(c.old.work.set>1000,'dense field must exercise the old per-cell Map');
            oldCalls+=c.old.work.has+c.old.work.get+c.old.work.set;cells+=c.old.work.set;
            assert.equal(c.now.work.has+c.now.work.get+c.now.work.set,0,'no per-cell Map operations');
            assert.equal(c.now.work.allocations,1);assert.equal(c.now.work.bytes,10000);
            const duplicate=compare(o,a,b,{group});assert.equal(duplicate.now.reads.length,0);
            assert.equal(duplicate.now.work.allocations,0);assert.equal(duplicate.now.queries.length,0);
            if(tick!==2)for(const[id,q]of c.now.result.moves)if(q)Object.assign(o.myCreeps.find(c=>c.id===id),q);
        }
        t.diagnostic(JSON.stringify({kind:'byte-terrain-memo',symmetry,group,observations:3,duplicates:3,
            oldMapCalls:oldCalls,oldEntriesAcrossCalls:cells,newMapCalls:0,cacheBytesPerReadCall:10000,nativeCPU:false}));
    });
test('plain, wall and swamp values refresh after the next observation',()=>{
    const o=world();let changed=null;
    const first=compare(o,null,null,{terrain:()=>0});
    changed=[...first.now.result.moves.values()].find(Boolean);assert(changed);
    o.tick=2;const second=compare(o,first.old.result.state,first.now.result.state,{terrain:p=>key(p)===key(changed)?1:0});
    assert(second.now.reads.some(p=>key(p)===key(changed)));
    o.tick=3;const third=compare(o,second.old.result.state,second.now.result.state,{terrain:p=>key(p)===key(changed)?2:0});
    assert(third.now.reads.some(p=>key(p)===key(changed)));
});
test('sparse pressure keeps the same escape decisions with one bounded cache',t=>{
    const o=world();o.myCreeps.forEach((c,i)=>Object.assign(c,{x:70+i%4,y:70+Math.floor(i/4)}));
    o.enemies.forEach((c,i)=>Object.assign(c,{x:80+i%4,y:70+Math.floor(i/4)}));
    o.flags.forEach(f=>{f.my=true;});const c=compare(o,null,null,{terrain:()=>0});
    assert(c.now.reads.length>0&&c.now.reads.length<200);assert.equal(c.now.work.bytes,10000);
    assert.equal(c.now.work.has+c.now.work.get+c.now.work.set,0);
    t.diagnostic(JSON.stringify({kind:'sparse-byte-terrain',reads:c.now.reads.length,oldMapCalls:c.old.work.has+c.old.work.get+c.old.work.set,
        newCacheBytes:c.now.work.bytes,nativeCPU:false}));
});
test('no terrain demand allocates no byte cache',()=>{
    const o=world();o.enemies=[];o.creeps=o.myCreeps;o.myCreeps.forEach(c=>{c.fatigue=1;});o.flags.forEach(f=>{f.my=true;});
    const c=compare(o,null,null,{terrain:()=>assert.fail('no terrain demand')});assert.equal(c.now.work.allocations,0);
});
test('both extreme map keys preserve wall and swamp values',()=>{
    const o=world();o.enemies=[];o.creeps=o.myCreeps;
    const c=compare(o,null,null,{terrain:p=>key(p)===0?1:key(p)===9999?2:0});
    for(const k of [0,9999])assert(c.now.reads.some(p=>key(p)===k),'extreme map key must be exercised');
});
for(const failAt of [1,50])test(`unknown terrain preserves the existing failure hold, read=${failAt}`,()=>{
    const c=compare(world(),null,null,{active:false,terrain:(p,n)=>n===failAt?undefined:0});
    assert.equal(c.now.result.state.reason,'planning-unavailable');assert([...c.now.result.moves.values()].every(p=>p===null));
});
test('invalid observations reject before terrain allocation',()=>{
    const o=world();o.myCreeps[0].x=100;
    const c=compare(o,null,null,{active:false,terrain:()=>assert.fail('invalid input')});
    assert.equal(c.now.result.state.reason,'observation-unavailable');assert.equal(c.now.work.allocations,0);
});
