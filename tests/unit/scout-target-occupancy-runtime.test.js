// Real loop/planner/executor with generated API transport, not native matches.
import test from 'node:test';
import assert from 'node:assert/strict';
import {adoptionFlow,moveCalls} from '../fixtures/opening-adoption-flow-world.js';
import {validActionDecision,validActionAttempt} from '../../tools/replay-logs.js';

test('occupied scout goal is filtered before real-loop routing and execution',async t=>{
    const w=await adoptionFlow(t,{opening:false,probe:false,adoption:false,
        configurationOverrides:{flagRaidExperiment:true},configure:o=>{
            o.myCreeps.forEach((c,i)=>Object.assign(c,{x:70+i%4,y:70+Math.floor(i/4),fatigue:1}));
            Object.assign(o.actor('scout1'),{x:10,y:10,fatigue:0});
            Object.assign(o.actor('scout2'),{x:10,y:12,fatigue:0});
            for(const e of o.enemies)if(e.id!=='foe12'){e.hits=0;e.body.forEach(p=>{p.hits=0;});}
            Object.assign(o.enemies.find(e=>e.id==='foe12'),{x:11,y:10});
            o.flags.forEach(f=>{f.my=true;});
            Object.assign(o.flags.find(f=>f.id==='east'),{x:11,y:10,my:false});
            Object.assign(o.flags.find(f=>f.id==='west'),{x:14,y:12,my:undefined});
        }});
    const queries=[];
    w.searchPath=(from,goal,{costMatrix,maxOps})=>{
        queries.push(from.id);assert.equal(from.id,'scout1');assert.equal(maxOps,1000);
        assert.deepEqual(goal,{pos:{x:14,y:12},range:0});assert.equal(costMatrix.get(11,10),255);
        const path=[{x:11,y:11},{x:12,y:12},{x:13,y:12},{x:14,y:12}];
        for(const p of path)assert.notEqual(costMatrix.get(p.x,p.y),255);
        return{path,incomplete:false,ops:4};
    };
    w.step(1);assert.deepEqual(queries,['scout1']);
    assert.deepEqual(moveCalls(w),[{id:'scout1',method:'move',x:11,y:11}]);
    const raid=w.game.flagRaid;assert.equal(raid.phase,'active');assert.equal(raid.work.queries,1);
    assert.deepEqual(raid.targets,[[12,2]]);assert.deepEqual(raid.routes,[[12,0]]);
    assert.equal(raid.ownedMask,16383);
    const decisions=w.logs.filter(r=>r.type==='action-decision'&&r.channel==='movement');
    const attempts=w.logs.filter(r=>r.type==='action-attempt'&&r.channel==='movement');
    assert.equal(decisions.length,14);assert(decisions.every(validActionDecision));
    assert.equal(attempts.length,1);assert(attempts.every(validActionAttempt));
    assert.equal(w.actor('scout1').x,10);assert.equal(w.flags.find(f=>f.id==='east').my,false);
    assert.equal(w.flags.find(f=>f.id==='west').my,undefined);
});
