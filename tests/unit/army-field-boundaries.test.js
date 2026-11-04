// Invented disconnected edge pockets; no match, replay or outcome simulator.
import test from 'node:test';
import assert from 'node:assert/strict';
import {planFlagRaid,flagRaidLimits} from '../../src/strategy/flag-raid.js';
import {presetFixture} from '../fixtures/secondary-generated-world.js';
import {TestCostMatrix} from '../fixtures/arena-cost-matrix.js';

for(let symmetry=0;symmetry<8;symmetry++)test(`army field cannot wrap map edges, symmetry=${symmetry}`,()=>{
    const transform=p=>{let{x,y}=p;if(symmetry&1)[x,y]=[y,x];if(symmetry&2)x=99-x;if(symmetry&4)y=99-y;return{x,y};};
    const key=p=>`${p.x},${p.y}`,o=presetFixture();o.tick=1;o.enemies=[];o.creeps=o.myCreeps;
    // Keep two nominal scouts; remove healing admission so this isolates the
    // ordinary army field, without substituting the raid or contest policy.
    for(const c of o.myCreeps){c.fatigue=1;for(const p of c.body)if(p.type==='heal')p.type='attack';}
    const actor=o.myCreeps.find(c=>c.id==='bow1');Object.assign(actor,{x:0,y:50,fatigue:0});
    for(const f of o.flags)f.my=true;
    const goal=o.flags[0];Object.assign(goal,{x:99,y:49,my:undefined});
    const open=new Set();for(let y=48;y<=51;y++)for(let x=98;x<=99;x++)open.add(key(transform({x,y})));
    // This cell must not become adjacent to the right edge of the previous row.
    open.add(key(transform({x:0,y:49})));
    for(const p of [...o.creeps,...o.flags])Object.assign(p,transform(p));
    const run=()=>{
        const reads=[];const p=planFlagRaid(o,null,{compatible:true,CostMatrix:TestCostMatrix,
            search:()=>assert.fail('fatigued scouts must not search'),terrainAt:q=>{
                assert(q.x>=0&&q.x<100&&q.y>=0&&q.y<100);reads.push(key(q));return open.has(key(q))?0:1;
            }});
        assert.equal(p.state.phase,'active');assert.equal(p.moves.get(actor.id),null);
        assert.equal(p.diagnostic.work.queries,0);assert.equal(new Set(reads).size,reads.length);
        for(const[k,v]of Object.entries(p.diagnostic.work))assert(v<=(k==='ops'?2*flagRaidLimits.maxOps:flagRaidLimits[k]),k);
        return p;
    };
    const initial=run();assert.equal(initial.diagnostic.work.fieldCells,8);assert.equal(initial.diagnostic.work.fieldEdges,64);
    open.delete(key(transform({x:98,y:48})));
    const changed=run();assert.equal(changed.diagnostic.work.fieldCells,7);assert.equal(changed.diagnostic.work.fieldEdges,56);
});
