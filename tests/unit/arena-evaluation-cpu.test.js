// Synthetic complete comparisons and audited window summaries only; no client/network/control.
import test from 'node:test';import assert from 'node:assert/strict';
import {validatePlan,evaluateCandidate} from '../../tools/arena-evaluation.js';
import {armyFieldExercise} from '../../tools/arena-evaluation-adapter.js';
function comparison(base=[40,60],candidate=[40,50],{opponents=2,minimum=1}={}){
 const p={schemaVersion:1,id:'synthetic-cpu',authority:'generated CPU gate checks',startedAt:'2026-10-31T03:34:30Z',repository:'/synthetic',clientControl:'/synthetic/client',originalSource:'/synthetic/original',limits:{hours:4,games:30,candidates:1,failedStarts:2,retries:0,operationMs:300000},variants:{baseline:{workspace:'/synthetic/b',build:'a'.repeat(64),pins:{}},candidate:{workspace:'/synthetic/c',build:'b'.repeat(64),pins:{}}},jobs:[],gates:{minimumOpponents:opponents,minimumPerArm:minimum,requireExercise:true,exerciseField:'armyFieldTicks',requireTotalWinImprovement:false,cpuStopMs:80,cpuImprovement:{medianMaxRatio:.9}},adapter:{executionHelpers:{a:'',b:'',c:'',d:'',e:'',f:''}},guardInspector:{},guardRegistries:[]};
 const jobs=[];for(const [variant,values]of [['baseline',base],['candidate',candidate]])for(const [i,cpuMaxMs]of values.entries()){const j={id:variant+i,variant,opponent:{username:'opponent'+i%opponents,version:1}};p.jobs.push(j);jobs.push({...j,phase:'reviewed',review:{valid:true,metadataResult:'Defeat',cpuMaxMs,armyFieldTicks:variant==='candidate'?1:0}})}
 return {p,s:{jobs},result(){return evaluateCandidate(p,this.s,'candidate')}};
}
test('equal wins can meet new preregistered engineering CPU gate',()=>{const c=comparison();assert.equal(validatePlan(c.p),c.p);const r=c.result();assert(r.eligible);assert.deepEqual(r.cpuEvidence,{baseline:{samples:2,medianMs:50,maximumMs:60},candidate:{samples:2,medianMs:45,maximumMs:50},requiredMedianRatio:.9})});
test('odd median uses middle game without dropping outlier',()=>{const c=comparison([30,50,70],[25,45,69],{opponents:3});assert(c.result().eligible);assert.equal(c.result().cpuEvidence.candidate.medianMs,45)});
test('median threshold rejects insufficient improvement',()=>assert.equal(comparison([40,60],[40,52]).result().reason,'cpu-median-improvement-not-met'));
test('lower median cannot hide a higher global maximum',()=>assert.equal(comparison([40,60],[10,61]).result().reason,'cpu-maximum-regression'));
test('all games enter median and maximum',()=>{const c=comparison([20,40,60,78],[10,20,30,79]);assert.equal(c.result().reason,'cpu-maximum-regression');assert.equal(c.result().cpuEvidence.candidate.samples,4)});
test('CPU gate remains subject to strict win gate when both explicitly requested',()=>{const c=comparison();c.p.gates.requireTotalWinImprovement=true;assert.equal(c.result().reason,'no-total-win-improvement')});
test('new engineering CPU gate does not override per-opponent win regression',()=>{const c=comparison();c.s.jobs[0].review.metadataResult='Victory';assert.equal(c.result().reason,'observed-win-rate-regression')});
test('CPU gate requires balanced per-version samples',()=>assert.equal(comparison([40,60,45,65],[30,40,35]).result().reason,'unbalanced-cpu-comparison'));
test('CPU gate does not lower minimum samples for validation roles',()=>{const c=comparison([40,60],[40,50],{minimum:2});c.s.jobs.forEach(j=>j.role='validation');assert.equal(c.result().reason,'sample-size')});
test('legacy absent CPU gate preserves equal outcomes and missing CPU fields',()=>{const c=comparison();delete c.p.gates.cpuImprovement;for(const j of c.s.jobs)delete j.review.cpuMaxMs;assert(c.result().eligible);assert(!Object.hasOwn(c.result(),'cpuEvidence'))});
test('legacy validation minimum remains unchanged without new gate',()=>{const c=comparison([40,60],[40,50],{minimum:2});delete c.p.gates.cpuImprovement;c.s.jobs.forEach(j=>j.role='validation');assert(c.result().eligible)});
for(const value of [undefined,null,NaN,Infinity,0,-1,80,81,'50'])test('invalid per-game CPU cannot qualify '+String(value),()=>{const c=comparison();c.s.jobs.at(-1).review.cpuMaxMs=value;assert.equal(c.result().reason,'cpu-metrics-missing-or-invalid')});
test('invalid evidence cannot enter engineering comparison',()=>{const c=comparison();c.s.jobs[0].review.valid=false;assert.equal(c.result().reason,'invalid-evidence')});
test('missing candidate branch remains unexercised',()=>{const c=comparison();for(const j of c.s.jobs)j.review.armyFieldTicks=0;assert.equal(c.result().reason,'candidate-unexercised')});
for(const value of [null,false,true,0,'0.9',{},[],{medianMaxRatio:0},{medianMaxRatio:-1},{medianMaxRatio:1.01},{medianMaxRatio:NaN},{medianMaxRatio:Infinity},{medianMaxRatio:.9,extra:true},{other:.9}])test('malformed new CPU gate rejects '+JSON.stringify(value),()=>{const c=comparison();c.p.gates.cpuImprovement=value;assert.throws(()=>validatePlan(c.p),/plan-cpu-improvement-gate/)});
function metric(ids,rows=ids){return{diagnosticTicks:rows.length,rows:rows.map(t=>({tick:t})),armyFieldTicks:ids.length,armyFieldTickIds:ids}}
test('army field opening and tail union deduplicates selected overlap',()=>assert.deepEqual(armyFieldExercise(metric([149,150]),metric([150,151]),{required:true}),{ticks:3,opening:2,tail:2,tickIds:[149,150,151]}));
test('army field branch can qualify in tail only',()=>assert.deepEqual(armyFieldExercise(metric([]),metric([1759]),{required:true}),{ticks:1,opening:0,tail:1,tickIds:[1759]}));
test('old summaries default to zero only outside required gate',()=>assert.equal(armyFieldExercise({},{}).ticks,0));
test('required missing army field summary rejects',()=>assert.throws(()=>armyFieldExercise({},metric([]),{required:true}),/army-field-exercise-audit-missing/));
for(const ids of [[true],[0],[-1],[2000],[1,1],[1.5]])test('army field malformed IDs '+JSON.stringify(ids),()=>assert.throws(()=>armyFieldExercise(metric(ids),metric([]),{required:true})));
test('army field count must match IDs and actual selected rows',()=>{const a=metric([12]);a.armyFieldTicks=2;assert.throws(()=>armyFieldExercise(a,metric([]),{required:true}));assert.throws(()=>armyFieldExercise(metric([99],[1]),metric([]),{required:true}))});
test('army field cannot borrow other mechanism counters',()=>assert.throws(()=>armyFieldExercise({diagnosticTicks:1,rows:[{tick:1}],scoutTwoStepRetentionTicks:1,scoutTwoStepRetentionTickIds:[1]},metric([]),{required:true})));

test('unmatched baseline versions cannot bias the new CPU aggregate',()=>{const c=comparison();c.s.jobs.push({id:'extra-baseline',variant:'baseline',opponent:{username:'other',version:1},phase:'reviewed',review:{valid:true,metadataResult:'Defeat',cpuMaxMs:79,armyFieldTicks:0}});assert.equal(c.result().reason,'unmatched-cpu-opponent')});
