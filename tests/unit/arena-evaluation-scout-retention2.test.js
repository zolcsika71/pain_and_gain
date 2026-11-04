// Synthetic audited-window summaries only; no gameplay/cache/control reads.
import test from 'node:test';import assert from 'node:assert/strict';
import {scoutTwoStepRetentionExercise,occupiedFlagApproachExercise} from '../../tools/arena-evaluation-adapter.js';
function metric(ids,rows=ids){return{diagnosticTicks:rows.length,rows:rows.map(t=>({tick:t})),scoutTwoStepRetentionTicks:ids.length,scoutTwoStepRetentionTickIds:ids}}
test('new retention opening only',()=>assert.deepEqual(scoutTwoStepRetentionExercise(metric([100]),metric([]),{required:true}),{ticks:1,opening:1,tail:0,tickIds:[100]}));
test('new retention tail only',()=>assert.deepEqual(scoutTwoStepRetentionExercise(metric([]),metric([1759]),{required:true}),{ticks:1,opening:0,tail:1,tickIds:[1759]}));
test('new retention overlapping windows deduplicate',()=>assert.deepEqual(scoutTwoStepRetentionExercise(metric([149,150]),metric([150,151]),{required:true}),{ticks:3,opening:2,tail:2,tickIds:[149,150,151]}));
test('new retention legacy absent summaries zero',()=>assert.equal(scoutTwoStepRetentionExercise({},{}).ticks,0));
test('new retention required summaries cannot be absent',()=>assert.throws(()=>scoutTwoStepRetentionExercise({},metric([]),{required:true}),/scout-retention2-exercise-audit-missing/));
for(const ids of [[true],[-1],[0],[2000],[1,1],[1.5]])test('new retention malformed ids '+JSON.stringify(ids),()=>assert.throws(()=>scoutTwoStepRetentionExercise(metric(ids),metric([]),{required:true})));
test('new retention cannot count outside selected rows',()=>assert.throws(()=>scoutTwoStepRetentionExercise(metric([999],[1,2]),metric([]),{required:true})));
test('old occupied counter does not borrow new retention activity',()=>assert.equal(occupiedFlagApproachExercise(metric([100]),metric([1759])).ticks,0));
test('new retention cannot borrow occupied or quiet metrics',()=>assert.throws(()=>scoutTwoStepRetentionExercise({diagnosticTicks:1,rows:[{tick:100}],occupiedFlagApproachTicks:1,occupiedFlagApproachTickIds:[100],quietRangedConstraintTicks:1},metric([]),{required:true})));

import {validatePlan,evaluateCandidate} from '../../tools/arena-evaluation.js';
// Reuse the finite synthetic plan shape used by the prior counter tests.
const p={schemaVersion:1,id:'synthetic-scout',authority:'generated checks only',startedAt:'2026-10-31T01:24:27Z',repository:'/synthetic',clientControl:'/synthetic/client',originalSource:'/synthetic/original',limits:{hours:4,games:4,candidates:1,failedStarts:2,retries:0,operationMs:300000},variants:{baseline:{workspace:'/synthetic/b',build:'a'.repeat(64),pins:{}},candidate:{workspace:'/synthetic/c',build:'b'.repeat(64),pins:{}}},jobs:[{id:'b1',variant:'baseline',opponent:{username:'opponent',version:1}},{id:'c1',variant:'candidate',opponent:{username:'opponent',version:1}},{id:'b2',variant:'baseline',opponent:{username:'opponent2',version:1}},{id:'c2',variant:'candidate',opponent:{username:'opponent2',version:1}}],gates:{minimumOpponents:2,minimumPerArm:1,requireExercise:true,exerciseField:'scoutTwoStepRetentionTicks',cpuStopMs:80,requireTotalWinImprovement:true},adapter:{executionHelpers:{a:'',b:'',c:'',d:'',e:'',f:''}},guardInspector:{},guardRegistries:[]};
function state(exercise){return{jobs:p.jobs.map(j=>({...j,phase:'reviewed',review:{valid:true,metadataResult:j.variant==='baseline'?'Defeat':'Victory',scoutTwoStepRetentionTicks:j.variant==='candidate'?exercise:0,quietRangedConstraintTicks:100,occupiedFlagApproachTicks:100}}))}}
test('plan accepts exact new retention exercise field',()=>assert.equal(validatePlan(p),p));
test('new retention gate requires its own actual branch despite other counters',()=>assert.equal(evaluateCandidate(p,state(0),'candidate').reason,'candidate-unexercised'));
test('new retention exercise plus balanced win improvement can qualify',()=>assert(evaluateCandidate(p,state(1),'candidate').eligible));
