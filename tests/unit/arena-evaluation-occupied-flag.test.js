// Synthetic audit summaries and finite plan gates only; no UI/network/control events.
import test from 'node:test';import assert from 'node:assert/strict';
import {occupiedFlagApproachExercise} from '../../tools/arena-evaluation-adapter.js';
import {evaluateCandidate,validatePlan} from '../../tools/arena-evaluation.js';
const basePlan={schemaVersion:1,id:'synthetic-occupied',authority:'synthetic generated checks only',startedAt:'2026-10-31T01:24:27Z',repository:'/synthetic',clientControl:'/synthetic/client',originalSource:'/synthetic/original',limits:{hours:4,games:4,candidates:1,failedStarts:2,retries:0,operationMs:300000},variants:{baseline:{workspace:'/synthetic/baseline',build:'a'.repeat(64),pins:{}},candidate:{workspace:'/synthetic/candidate',build:'b'.repeat(64),pins:{}}},jobs:[{id:'b1',variant:'baseline',opponent:{username:'opponent0',version:1}},{id:'c1',variant:'candidate',opponent:{username:'opponent0',version:1}}],gates:{minimumOpponents:2,minimumPerArm:1,requireExercise:true,cpuStopMs:80},adapter:{executionHelpers:{a:'',b:'',c:'',d:'',e:'',f:''}},guardInspector:{},guardRegistries:[]};
function comparison(baseline,candidate,gate=true){
 const p=structuredClone(basePlan);p.gates={...p.gates,minimumOpponents:2,minimumPerArm:1,requireExercise:true,exerciseField:'occupiedFlagApproachTicks'};if(gate!==undefined)p.gates.requireTotalWinImprovement=gate;
 const jobs=[];for(const [variant,outcomes]of [['baseline',baseline],['candidate',candidate]])for(const [i,win]of outcomes.entries())jobs.push({id:variant+i,variant,opponent:{username:'opponent'+i,version:1},phase:'reviewed',review:{valid:true,metadataResult:win?'Victory':'Defeat',occupiedFlagApproachTicks:variant==='candidate'?1:0}});
 return {p,s:{jobs}};
}
for(const [label,b,c,want]of [['0=0',[false,false],[false,false],false],['1>0',[false,false],[true,false],true],['2=2',[true,true],[true,true],false]])test('strict total wins '+label,()=>{
 const {p,s}=comparison(b,c);const x=evaluateCandidate(p,s,'candidate');assert.equal(x.eligible,want);if(!want)assert.equal(x.reason,'no-total-win-improvement');
});
test('absent total gate retains legacy equal outcome behavior',()=>{const {p,s}=comparison([false,false],[false,false]);delete p.gates.requireTotalWinImprovement;assert(evaluateCandidate(p,s,'candidate').eligible)});
test('disabled total gate retains legacy behavior',()=>{const {p,s}=comparison([false,false],[false,false],false);assert(evaluateCandidate(p,s,'candidate').eligible)});
test('per-opponent regression remains binding',()=>{const {p,s}=comparison([true,false],[false,true]);assert.equal(evaluateCandidate(p,s,'candidate').reason,'observed-win-rate-regression')});
test('new exercise cannot be replaced by quiet ranged exercise',()=>{const {p,s}=comparison([false,false],[true,false]);for(const j of s.jobs){j.review.occupiedFlagApproachTicks=0;j.review.quietRangedConstraintTicks=100}assert.equal(evaluateCandidate(p,s,'candidate').reason,'candidate-unexercised')});
for(const value of [null,1,0,'true',{},[]])test('malformed total gate '+JSON.stringify(value),()=>{const {p}=comparison([false,false],[true,false]);p.gates.requireTotalWinImprovement=value;assert.throws(()=>validatePlan(p),/plan-total-win-gate/)});
test('new total gate booleans and occupied exercise accepted as plan fields',()=>{for(const v of [true,false]){const {p}=comparison([false,false],[true,false],v);assert.equal(validatePlan(p),p)}});
function metric(ids,selected=ids){return {diagnosticTicks:selected.length,rows:selected.map(t=>({tick:t})),occupiedFlagApproachTickIds:ids,occupiedFlagApproachTicks:ids.length}}
test('actual branch may qualify in opening only',()=>{assert.deepEqual(occupiedFlagApproachExercise(metric([100]),metric([]),{required:true}),{ticks:1,opening:1,tail:0,tickIds:[100]})});
test('actual branch may qualify in tail only',()=>{assert.deepEqual(occupiedFlagApproachExercise(metric([]),metric([1759]),{required:true}),{ticks:1,opening:0,tail:1,tickIds:[1759]})});
test('overlapping selected ticks count only once',()=>{assert.deepEqual(occupiedFlagApproachExercise(metric([149,150]),metric([150,151]),{required:true}),{ticks:3,opening:2,tail:2,tickIds:[149,150,151]})});
test('legacy absent summaries yield zero outside required gate',()=>{assert.equal(occupiedFlagApproachExercise({},{}).ticks,0)});
test('required summaries cannot be absent',()=>{assert.throws(()=>occupiedFlagApproachExercise({},metric([]),{required:true}),/occupied-flag-exercise-audit-missing/)});
for(const ids of [[true],[-1],[0],[2000],[1,1],[1.5]])test('malformed tick ids '+JSON.stringify(ids),()=>{assert.throws(()=>occupiedFlagApproachExercise(metric(ids),metric([]),{required:true}),/occupied-flag-exercise-audit-missing/)});
test('tick outside actual selected rows cannot qualify',()=>{assert.throws(()=>occupiedFlagApproachExercise(metric([999],[1,2]),metric([]),{required:true}))});
test('summary count must equal audited unique tick ids',()=>{const a=metric([100]);a.occupiedFlagApproachTicks=0;assert.throws(()=>occupiedFlagApproachExercise(a,metric([]),{required:true}))});
test('summary count cannot exceed diagnostic tick bound',()=>{const a=metric([100]);a.diagnosticTicks=0;assert.throws(()=>occupiedFlagApproachExercise(a,metric([]),{required:true}))});

test('strict total-win gate requires balanced per-opponent samples',()=>{const {p,s}=comparison([false,false],[false,true]);s.jobs.push({...structuredClone(s.jobs[2]),id:'candidate-extra'});assert.equal(evaluateCandidate(p,s,'candidate').reason,'unbalanced-win-comparison')});
