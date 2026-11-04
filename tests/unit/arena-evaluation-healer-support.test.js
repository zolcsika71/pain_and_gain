import test from 'node:test';
import assert from 'node:assert/strict';
import {quietHealerEscapeHoldExercise} from '../../tools/arena-evaluation-adapter.js';
import {evaluationDefaults,validatePlan,evaluateCandidate} from '../../tools/arena-evaluation.js';

const metric=(ids,selected=ids)=>({diagnosticTicks:selected.length,rows:selected.map(tick=>({tick})),
    quietHealerEscapeHoldTicks:ids.length,quietHealerEscapeHoldTickIds:ids});
test('healer hold exercise deduplicates overlapping selected windows',()=>{
    assert.deepEqual(quietHealerEscapeHoldExercise(metric([120,150]),metric([150,151]),{required:true}),
        {ticks:3,opening:2,tail:2,tickIds:[120,150,151]});
});
test('legacy metrics may omit the optional mechanism but a declared gate cannot',()=>{
    assert.equal(quietHealerEscapeHoldExercise({},{}).ticks,0);
    assert.throws(()=>quietHealerEscapeHoldExercise({},metric([]),{required:true}),/quiet-healer-hold-exercise/);
});
for(const value of [-1,0.5,true,null,'1',NaN])test('malformed healer hold count cannot qualify: '+String(value),()=>{
    const m=metric([1]);m.quietHealerEscapeHoldTicks=value;
    assert.throws(()=>quietHealerEscapeHoldExercise(m,metric([]),{required:true}));
});
for(const ids of [[1,1],[0],[2000],[1.5],[true]])test('invalid healer hold tick IDs reject: '+JSON.stringify(ids),()=>{
    assert.throws(()=>quietHealerEscapeHoldExercise(metric(ids),metric([]),{required:true}));
});
test('an audited tick from a different window cannot be borrowed',()=>{
    assert.throws(()=>quietHealerEscapeHoldExercise(metric([151],[1]),metric([]),{required:true}));
});
test('other travel mechanisms cannot substitute for the new audit',()=>{
    assert.throws(()=>quietHealerEscapeHoldExercise({diagnosticTicks:1,rows:[{tick:1}],armyFieldTicks:1,
        quietRangedConstraintTicks:1,passagePlannedTicks:1},metric([]),{required:true}));
});
function comparison(){
    const p={schemaVersion:1,id:'generated-healer-hold',authority:'synthetic only',startedAt:new Date(0).toISOString(),
        repository:'/repo',clientControl:'/client',originalSource:'/original',limits:{...evaluationDefaults},
        variants:{baseline:{workspace:'/baseline',build:'a'.repeat(64),pins:{}},candidate:{workspace:'/candidate',build:'b'.repeat(64),pins:{}}},
        adapter:{executionHelpers:Object.fromEntries(Array.from({length:6},(_,i)=>[i,'x']))},guardInspector:{},guardRegistries:[],
        gates:{minimumOpponents:2,minimumPerArm:1,requireExercise:true,exerciseField:'quietHealerEscapeHoldTicks',requireTotalWinImprovement:true,cpuStopMs:80},
        jobs:['one','two'].flatMap(username=>['baseline','candidate'].map(variant=>({id:username+'-'+variant,variant,opponent:{username,version:1}})))};
    validatePlan(p);
    const s={jobs:p.jobs.map(j=>({...j,phase:'reviewed',review:{valid:true,metadataResult:j.variant==='baseline'?'Defeat':'Victory',
        quietHealerEscapeHoldTicks:j.variant==='baseline'?100:0,quietRangedConstraintTicks:100}}))};
    return {p,s};
}
test('candidate exercise cannot borrow baseline or older quiet-support activity',()=>{
    const {p,s}=comparison();assert.equal(evaluateCandidate(p,s,'candidate').reason,'candidate-unexercised');
    s.jobs.find(j=>j.variant==='candidate').review.quietHealerEscapeHoldTicks=1;
    assert(evaluateCandidate(p,s,'candidate').eligible);
});
test('geometry exercise never replaces strict competitive or validity gates',()=>{
    const {p,s}=comparison();s.jobs.filter(j=>j.variant==='candidate').forEach(j=>Object.assign(j.review,{quietHealerEscapeHoldTicks:1,metadataResult:'Defeat'}));
    assert.equal(evaluateCandidate(p,s,'candidate').reason,'no-total-win-improvement');
    s.jobs[0].review.valid=false;assert.equal(evaluateCandidate(p,s,'candidate').reason,'invalid-evidence');
});
