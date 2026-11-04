// Real controller/executor with generated API transport, not engine movement.
import test from 'node:test';
import assert from 'node:assert/strict';
import {adoptionFlow,moveCalls} from '../fixtures/opening-adoption-flow-world.js';
import {withoutByteRaidTerrain as reference} from '../fixtures/raid-before-paired-retreat.js';
import {TestCostMatrix} from '../fixtures/arena-cost-matrix.js';
import {validActionDecision,validActionAttempt} from '../../tools/replay-logs.js';

test('real loop preserves complete decisions with byte terrain caching and changed observations',async t=>{
    const w=await adoptionFlow(t,{opening:false,probe:false,adoption:false,
        configurationOverrides:{flagRaidExperiment:true},configure:o=>{
            o.myCreeps.forEach((c,i)=>Object.assign(c,{x:70+i%4,y:70+Math.floor(i/4),fatigue:1}));
            Object.assign(o.actor('scout1'),{x:14,y:14,fatigue:0});
            for(const e of o.enemies)if(e.id!=='foe1'){e.hits=0;e.body.forEach(p=>{p.hits=0;});}
            Object.assign(o.enemies.find(e=>e.id==='foe1'),{x:26,y:19,fatigue:100});
            o.flags.forEach(f=>{f.my=true;});
            Object.assign(o.flags.find(f=>f.id==='east'),{x:19,y:19,my:false});
            Object.assign(o.flags.find(f=>f.id==='north'),{x:14,y:24,my:false});
        }});
    let previous=null;
    for(let tick=1;tick<=2;tick++){
        if(tick===2){
            const e=w.enemies.find(e=>e.id==='foe1');
            for(const p of e.body)if(p.type==='move'){e.hits-=p.hits;p.hits=0;}
            // Supplied ownership change releases the old eligible assignment;
            // no capture is inferred from the previous accepted move command.
            w.flags.find(f=>f.id==='north').my=true;
        }
        const goal=tick===1?{pos:{x:14,y:24},range:2}:{pos:{x:19,y:19},range:0};
        const path=tick===1?Array.from({length:8},(_,i)=>({x:14,y:15+i})):
            Array.from({length:5},(_,i)=>({x:15+i,y:15+i}));
        const expected=reference({tick,myCreeps:w.myCreeps,enemies:w.enemies.filter(e=>e.hits>0),
            creeps:w.spacing.creeps,flags:w.flags},previous,{compatible:true,CostMatrix:TestCostMatrix,
            terrainAt:()=>0,search:()=>({path,incomplete:false,ops:path.length})});
        assert.equal(expected.state.phase,'active');previous=expected.state;
        assert.equal(!!expected.diagnostic.prepositioningMask,tick===1);
        let queries=0;w.searchPath=(from,actual,{costMatrix,maxOps})=>{
            queries++;assert.equal(from.id,'scout1');assert.equal(maxOps,1000);assert.deepEqual(actual,goal);
            for(const p of path)assert.notEqual(costMatrix.get(p.x,p.y),255);
            return{path,incomplete:false,ops:path.length};
        };
        w.step(tick);assert.equal(queries,1);
        assert.deepEqual(w.game.flagRaid,expected.diagnostic);
        assert.deepEqual(moveCalls(w),[{id:'scout1',method:'move',...expected.moves.get('scout1')}]);
        const decisions=w.logs.filter(r=>r.type==='action-decision'&&r.channel==='movement');
        const attempts=w.logs.filter(r=>r.type==='action-attempt'&&r.channel==='movement');
        assert.equal(decisions.length,14);assert(decisions.every(validActionDecision));
        assert.equal(attempts.length,1);assert(attempts.every(validActionAttempt));
        assert.equal(w.actor('scout1').y,14);assert.equal(w.flags.find(f=>f.id==='east').my,false);
    }
});
