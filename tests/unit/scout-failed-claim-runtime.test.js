// Actual loop/planner/executor with generated API transport only; no engine game.
import test from 'node:test';
import assert from 'node:assert/strict';
import {adoptionFlow,moveCalls} from '../fixtures/opening-adoption-flow-world.js';
import {validActionDecision,validActionAttempt} from '../../tools/replay-logs.js';

test('released scout claim reaches the single movement executor and public diagnostics',async t=>{
    const w=await adoptionFlow(t,{opening:false,probe:false,adoption:false,
        configurationOverrides:{flagRaidExperiment:true},configure:o=>{
            o.tick=1;o.myCreeps.forEach((c,i)=>Object.assign(c,{x:70+i%4,y:70+Math.floor(i/4),fatigue:1}));
            Object.assign(o.actor('scout1'),{x:10,y:10,fatigue:0});
            Object.assign(o.actor('scout2'),{x:12,y:10,fatigue:0});
            for(const e of o.enemies){e.hits=0;e.body.forEach(p=>{p.hits=0;});}
            o.flags.forEach(f=>{f.my=true;});Object.assign(o.flags.find(f=>f.id==='east'),{x:15,y:10,my:undefined});
            o.spacing.terrainAt=p=>Math.max(Math.abs(p.x-10),Math.abs(p.y-10))===1?1:0;
        }});
    const queries=[];
    w.searchPath=(from,goal,{costMatrix,maxOps})=>{
        queries.push(from.id);assert.equal(maxOps,1000);assert.deepEqual(goal,{pos:{x:15,y:10},range:0});
        if(from.id==='scout1') {
            for(let y=9;y<=11;y++)for(let x=9;x<=11;x++)if(x!==10||y!==10)assert.equal(costMatrix.get(x,y),255);
            return {path:[],incomplete:true,ops:1};
        }
        assert.equal(from.id,'scout2');const path=[{x:13,y:10},{x:14,y:10},{x:15,y:10}];
        for(const p of path)assert.notEqual(costMatrix.get(p.x,p.y),255);
        return {path,incomplete:false,ops:3};
    };
    w.step(1);
    assert.deepEqual(queries,['scout1','scout2']);
    assert.deepEqual(moveCalls(w),[{id:'scout2',method:'move',x:13,y:10}]);
    assert.equal(w.game.flagRaid.phase,'active');assert.equal(w.game.flagRaid.work.queries,2);
    assert.deepEqual(w.game.flagRaid.targets,[[12,1],[13,1]]);
    assert.deepEqual(w.game.flagRaid.routes,[[12,1],[13,0]]);
    const decisions=w.logs.filter(r=>r.type==='action-decision'&&r.channel==='movement');
    assert.equal(decisions.length,14);assert(decisions.every(validActionDecision));
    assert.equal(decisions.find(r=>r.actorId==='scout1').reason,'flag-raid-route-hold');
    assert.equal(decisions.find(r=>r.actorId==='scout2').reason,'flag-raid-route-step');
    const attempts=w.logs.filter(r=>r.type==='action-attempt'&&r.channel==='movement');
    assert.equal(attempts.length,1);assert(attempts.every(validActionAttempt));
    assert.equal(w.actor('scout2').x,12);assert.equal(w.flags.find(f=>f.id==='east').my,undefined);
});
