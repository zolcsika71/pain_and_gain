// Real loop/planner/executor with generated API/config transport; no engine game.
import test from 'node:test';
import assert from 'node:assert/strict';
import {adoptionFlow,moveCalls} from '../fixtures/opening-adoption-flow-world.js';
import {validActionDecision,validActionAttempt} from '../../tools/replay-logs.js';

test('partial approach executes once per tick, consumes cache, then holds at the same buffer',async t=>{
    const w=await adoptionFlow(t,{opening:false,probe:false,adoption:false,
        configurationOverrides:{flagRaidExperiment:true},configure:o=>{
            o.myCreeps.forEach((c,i)=>Object.assign(c,{x:70+i%4,y:70+Math.floor(i/4),fatigue:1}));
            Object.assign(o.actor('scout1'),{x:12,y:12,fatigue:0});
            for(const e of o.enemies)if(e.id!=='foe1'){e.hits=0;e.body.forEach(p=>{p.hits=0;});}
            Object.assign(o.enemies.find(e=>e.id==='foe1'),{x:26,y:19});
            o.flags.forEach(f=>{f.my=true;});Object.assign(o.flags.find(f=>f.id==='east'),{x:19,y:19,my:false});
        }});
    let queries=0;
    w.searchPath=(from,goal,{costMatrix,maxOps})=>{
        queries++;assert.equal(from.id,'scout1');assert.equal(maxOps,1000);
        assert.deepEqual(goal,{pos:{x:19,y:19},range:5});
        assert.equal(costMatrix.get(19,19),255);assert.equal(costMatrix.get(15,15),255);
        const path=[{x:13,y:13},{x:14,y:14}];for(const p of path)assert.notEqual(costMatrix.get(p.x,p.y),255);
        return{path,incomplete:false,ops:2};
    };
    for(let tick=1;tick<=3;tick++) {
        if(tick>1)Object.assign(w.actor('scout1'),{x:11+tick,y:11+tick});
        w.step(tick);assert.equal(w.game.flagRaid.phase,'active');assert.equal(queries,1);
        assert.equal(w.game.flagRaid.prepositioningMask,1<<12);
        assert.equal(w.game.flagRaid.work.queries,tick===1?1:0);
        assert.deepEqual(moveCalls(w),tick===3?[]:[{id:'scout1',method:'move',x:12+tick,y:12+tick}]);
        const ds=w.logs.filter(r=>r.type==='action-decision'&&r.channel==='movement');
        const attempts=w.logs.filter(r=>r.type==='action-attempt'&&r.channel==='movement');
        assert.equal(ds.length,14);assert(ds.every(validActionDecision));
        assert.equal(attempts.length,tick===3?0:1);assert(attempts.every(validActionAttempt));
        assert.equal(w.flags.find(f=>f.id==='east').my,false);
    }
});
