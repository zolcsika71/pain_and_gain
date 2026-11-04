// Real loop and uncached current-policy reference; generated API transport only.
import test from 'node:test';
import assert from 'node:assert/strict';
import {adoptionFlow,moveCalls} from '../fixtures/opening-adoption-flow-world.js';
import {withoutFlagMarginCache as uncached} from '../fixtures/raid-before-paired-retreat.js';
import {TestCostMatrix} from '../fixtures/arena-cost-matrix.js';
import {validActionDecision,validActionAttempt} from '../../tools/replay-logs.js';

test('shared flag metrics reduce real-loop work without changing the public decision',async t=>{
    const w=await adoptionFlow(t,{opening:false,probe:false,adoption:false,
        configurationOverrides:{flagRaidExperiment:true},configure:o=>{
            o.myCreeps.forEach((c,i)=>Object.assign(c,{x:70+i%4,y:70+Math.floor(i/4),fatigue:1}));
            Object.assign(o.actor('scout1'),{x:14,y:14,fatigue:0});
            for(const e of o.enemies)if(e.id!=='foe1'){e.hits=0;e.body.forEach(p=>{p.hits=0;});}
            Object.assign(o.enemies.find(e=>e.id==='foe1'),{x:26,y:19});
            o.flags.forEach(f=>{f.my=true;});
            Object.assign(o.flags.find(f=>f.id==='east'),{x:19,y:19,my:false});
            Object.assign(o.flags.find(f=>f.id==='north'),{x:14,y:24,my:false});
        }});
    const path=Array.from({length:8},(_,i)=>({x:14,y:15+i}));
    const reference=uncached({tick:1,myCreeps:w.myCreeps,enemies:w.enemies.filter(e=>e.hits>0),
        creeps:w.spacing.creeps,flags:w.flags},null,{compatible:true,CostMatrix:TestCostMatrix,
        terrainAt:()=>0,search:()=>({path,incomplete:false,ops:8})});
    assert.equal(reference.state.phase,'active');
    let calls=0;w.searchPath=(from,goal,{costMatrix,maxOps})=>{
        calls++;assert.equal(from.id,'scout1');assert.equal(maxOps,1000);
        assert.deepEqual(goal,{pos:{x:14,y:24},range:2});
        for(const p of path)assert.notEqual(costMatrix.get(p.x,p.y),255);
        return{path,incomplete:false,ops:8};
    };
    w.step(1);assert.equal(calls,1);
    const d=w.game.flagRaid;assert(d.work.threatChecks<reference.diagnostic.work.threatChecks);
    assert.deepEqual({...d,work:{...d.work,threatChecks:0}},
        {...reference.diagnostic,work:{...reference.diagnostic.work,threatChecks:0}});
    assert.deepEqual(moveCalls(w),[{id:'scout1',method:'move',...reference.moves.get('scout1')}]);
    const ds=w.logs.filter(r=>r.type==='action-decision'&&r.channel==='movement');
    const attempts=w.logs.filter(r=>r.type==='action-attempt'&&r.channel==='movement');
    assert.equal(ds.length,14);assert(ds.every(validActionDecision));
    assert.equal(attempts.length,1);assert(attempts.every(validActionAttempt));
    assert.equal(w.actor('scout1').y,14);assert.equal(w.flags.find(f=>f.id==='north').my,false);
});
