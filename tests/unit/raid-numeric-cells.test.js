// Declared generated worlds only; no replay, native CPU or engine simulation.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
// Compare representation at the same pre-pair/claim-release policy. New scout
// allocation has separate regressions; the frozen string-key source stays exact.
import {beforeScoutClaimRelease as planFlagRaid} from '../fixtures/raid-before-paired-retreat.js';
import {planFlagRaid as before} from '../fixtures/flag-raid-string-cells.js';
import {presetFixture} from '../fixtures/secondary-generated-world.js';
import {TestCostMatrix} from '../fixtures/arena-cost-matrix.js';

function world(seed) {
    const w=presetFixture();w.tick=1;
    for(const c of [...w.myCreeps,...w.enemies]) {
        if(seed&1)c.x=99-c.x;
        if(seed&2)c.y=99-c.y;
        if(seed&4)[c.x,c.y]=[c.y,c.x];
    }
    for(const f of w.flags) {
        if(seed&1)f.x=99-f.x;
        if(seed&2)f.y=99-f.y;
        if(seed&4)[f.x,f.y]=[f.y,f.x];
        if(seed&8)f.my=undefined;
    }
    if(seed&16) {
        // No contest admission, so the full ordinary field owns the army.
        for(const c of w.myCreeps)for(const p of c.body)if(p.type==='heal')p.type='attack';
        w.enemies=[];
    }
    w.creeps=[...w.myCreeps,...w.enemies];return w;
}
function run(policy,w,previous,seed,{fault=false}={}) {
    const reads=[],queries=[],input=JSON.stringify([w,previous]);
    const result=policy(w,previous,{compatible:true,CostMatrix:TestCostMatrix,
        earlyFlagPriority:!!(seed&8),groupTravelDetour:!!(seed&4),
        terrainAt:p=>{
            assert(p.x>=0&&p.x<100&&p.y>=0&&p.y<100);
            reads.push([p.x,p.y]);
            if(fault&&reads.length===50)return undefined;
            // Fixed obstacles/swamps; refresh seed can change on the next tick.
            const k=(p.x*31+p.y*17+seed*13)%113;
            return k<3?1:k===3?2:0;
        },search:(from,goal,options)=>{
            queries.push({from:{x:from.x,y:from.y},goal,ops:options.maxOps,matrix:[...options.costMatrix.data]});
            return {path:[],incomplete:true,ops:0};
        }});
    assert.equal(JSON.stringify([w,previous]),input);
    return {result,reads,queries};
}

test('frozen string-key planner is immutable regression evidence',()=>{
    const source=readFileSync(new URL('../fixtures/flag-raid-string-cells.js',import.meta.url));
    assert.equal(createHash('sha256').update(source).digest('hex'),'c32ebb7799d9301503b4a6760b71aa2ecefcd64e6de62b648c7ce44c373d7541');
});

for(let seed=0;seed<32;seed++)test(`numeric keys preserve complete planner outputs and read order, world=${seed}`,()=>{
    const w=world(seed);let previous=null;
    for(let step=0;step<4;step++) {
        const a=run(before,w,previous,seed+step*32),b=run(planFlagRaid,w,previous,seed+step*32);
        assert.deepEqual(b,a);assert.equal(b.result.state.phase,'active');
        // Supplied partial/non-displacement observations, not assumed execution.
        for(const [id,p]of b.result.moves)if(p&&(step+seed)%3!==0)Object.assign(w.myCreeps.find(c=>c.id===id),p);
        previous=b.result.state;w.tick++;
    }
});

for(const seed of [0,4,16,23])test(`numeric keys preserve unknown-terrain failure, world=${seed}`,()=>{
    const w=world(seed),a=run(before,w,null,seed,{fault:true}),b=run(planFlagRaid,w,null,seed,{fault:true});
    assert.deepEqual(b,a);assert.equal(b.result.state.reason,'planning-unavailable');
    assert([...b.result.moves.values()].every(p=>p===null));
});

for(const point of [{x:100,y:0},{x:0,y:-1},{x:0.5,y:1},{x:NaN,y:0}])test(`invalid coordinates cannot alias numeric keys ${String(point.x)},${point.y}`,()=>{
    const w=world(0);Object.assign(w.myCreeps[0],point);
    const a=run(before,w,null,0),b=run(planFlagRaid,w,null,0);
    assert.deepEqual(b,a);assert.equal(b.result.state.reason,'observation-unavailable');assert.equal(b.reads.length,0);
});
