// Actual loop/planner/executor with generated configuration/API transport only.
import test from 'node:test';
import assert from 'node:assert/strict';
import {adoptionFlow,moveCalls} from '../fixtures/opening-adoption-flow-world.js';
import {validActionDecision,validActionAttempt} from '../../tools/replay-logs.js';

test('a progressing alternative passes through real-loop routing and the single executor',async t=>{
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
    let calls=0;w.searchPath=(from,goal,{costMatrix,maxOps})=>{
        calls++;assert.equal(from.id,'scout1');assert.equal(maxOps,1000);
        assert.deepEqual(goal,{pos:{x:14,y:24},range:2});
        const path=Array.from({length:8},(_,i)=>({x:14,y:15+i}));
        for(const p of path)assert.notEqual(costMatrix.get(p.x,p.y),255);
        return{path,incomplete:false,ops:8};
    };
    w.step(1);assert.equal(calls,1);
    assert.deepEqual(moveCalls(w),[{id:'scout1',method:'move',x:14,y:15}]);
    assert.equal(w.game.flagRaid.phase,'active');assert.deepEqual(w.game.flagRaid.targets,[[12,3]]);
    assert.equal(w.game.flagRaid.prepositioningMask,1<<12);assert.equal(w.game.flagRaid.work.queries,1);
    const ds=w.logs.filter(r=>r.type==='action-decision'&&r.channel==='movement');
    const attempts=w.logs.filter(r=>r.type==='action-attempt'&&r.channel==='movement');
    assert.equal(ds.length,14);assert(ds.every(validActionDecision));
    assert.equal(attempts.length,1);assert(attempts.every(validActionAttempt));
    assert.equal(w.actor('scout1').y,14);assert.equal(w.flags.find(f=>f.id==='north').my,false);
});
