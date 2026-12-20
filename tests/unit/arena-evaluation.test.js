import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {evaluationDefaults,validatePlan,initialState,transition,sessionReport,evaluateCandidate,initialize,command} from '../../tools/arena-evaluation.js';
import {generateBuildId} from '../../tools/build-id.js';
import {openingCohortExercise} from '../../tools/arena-evaluation-adapter.js';

const start=1000000,clock=start+1000;
function plan(){
    const variant={workspace:'/candidate',build:'a'.repeat(64),pins:{}};
    return {schemaVersion:1,id:'synthetic',authority:'explicit synthetic fixture',startedAt:new Date(start).toISOString(),
        repository:'/repo',clientControl:'/client',originalSource:'/original',limits:{...evaluationDefaults},
        gates:{minimumOpponents:2,minimumPerArm:1,requireExercise:true,cpuStopMs:80},
        variants:{baseline:variant,candidate:{...variant,workspace:'/other',build:'b'.repeat(64)}},
        jobs:[['a','baseline','one'],['b','candidate','one'],['c','baseline','two'],['d','candidate','two']]
            .map(([id,variant,username])=>({id,variant,opponent:{username,version:1},role:'tuning'})),
        adapter:{executionHelpers:Object.fromEntries(Array.from({length:6},(_,i)=>[i,'x']))},guardInspector:{},guardRegistries:[]};
}
const prepare=(s,p,job='a')=>transition(s,{type:'prepare',job},p,clock);
const reserve=(s,p,job='a')=>transition(s,{type:'reserve',job,source:p.variants[s.jobs.find(j=>j.id===job).variant].workspace+'/src',
    opponent:s.jobs.find(j=>j.id===job).opponent,observation:'synthetic exact source and sole opponent observation'},p,clock);
function completed(s,p,job,matchId='1'.repeat(24),valid=true){
    s=reserve(prepare(s,p,job),p,job);s=transition(s,{type:'terminal',job,matchId,result:'Victory',ticks:100},p,clock);
    s=transition(s,{type:'restored',job,source:p.originalSource,observation:'original source observed'},p,clock);
    s=transition(s,{type:'collecting',job},p,clock);
    return transition(s,{type:'reviewed',job,review:{matchId,build:p.variants[s.jobs.find(j=>j.id===job).variant].build,
        metadataResult:'Victory',valid,opponentBinding:{id:s.jobs.find(j=>j.id===job).opponent.username},passagePlannedTicks:1}},p,clock);
}
test('finite continuation ends with independently reviewed comparison and no current operation',()=>{
    const p=plan();let s=initialState(p,start);
    for(const[i,j]of p.jobs.entries())s=completed(s,p,j.id,String(i+1).repeat(24));
    assert.equal(s.attempts,4);assert.equal(sessionReport(p,s,clock).next,'comparison-complete');
    assert(evaluateCandidate(p,s,'candidate').eligible);
    s=transition(s,{type:'decide',variant:'candidate',decision:'retain',reason:'predeclared gates met'},p,clock);
    assert.equal(s.decisions.candidate.decision,'retain');
});
for(const field of ['hours','games','candidates','failedStarts','retries','operationMs'])
test(`invalid ${field} configuration cannot admit a session`,()=>{const p=plan();p.limits[field]=NaN;assert.throws(()=>validatePlan(p));});
test('missing authority and widened limits are rejected',()=>{
    const p=plan();p.authority='';assert.throws(()=>validatePlan(p));p.authority='scope';p.limits.games=31;assert.throws(()=>validatePlan(p));
});
test('expiry and exhausted games prevent preparation without budget renewal',()=>{
    const p=plan(),s=initialState(p,start);assert.throws(()=>transition(s,{type:'prepare',job:'a'},p,s.deadline));
    s.attempts=p.limits.games;assert.throws(()=>prepare(s,p));
});
test('launch intent survives serialization and prevents duplicate dispatch',()=>{
    const p=plan();let s=reserve(prepare(initialState(p,start),p),p);s=JSON.parse(JSON.stringify(s));
    assert.equal(s.jobs[0].phase,'launch-intent');assert.throws(()=>reserve(s,p));assert.throws(()=>prepare(s,p,'b'));
    assert.equal(s.attempts,1);assert.equal(sessionReport(p,s,clock).next,'reconcile a');
});
test('selection interruption requires restoration but consumes no game attempt',()=>{
    const p=plan();let s=prepare(initialState(p,start),p);assert.equal(s.current,'a');assert.equal(s.attempts,0);
    s=transition(s,{type:'restored',job:'a',source:p.originalSource,observation:'restored picker selection'},p,clock);
    assert.equal(s.current,null);assert.equal(s.jobs[0].phase,'ready');assert.equal(s.attempts,0);
});
test('source/opponent mismatch and unverified selection stop before counting a start',()=>{
    const p=plan(),s=prepare(initialState(p,start),p),base={type:'reserve',job:'a',source:'/candidate/src',opponent:p.jobs[0].opponent,observation:'verified'};
    for(const edit of [{source:'/wrong'},{opponent:{username:'other',version:1}},{observation:''}])assert.throws(()=>transition(s,{...base,...edit},p,clock));
    assert.equal(s.attempts,0);
});
test('failed starts retain consumed attempts, enforce retry limits and keep restoration mandatory',()=>{
    const p=plan();let s=reserve(prepare(initialState(p,start),p),p);
    s=transition(s,{type:'failed-start',job:'a',reason:'client explicitly rejected start'},p,clock);
    assert.equal(s.failedStarts,1);assert.equal(s.attempts,1);assert.throws(()=>prepare(s,p,'b'));
    s=transition(s,{type:'restored',job:'a',source:p.originalSource,observation:'restored'},p,clock);s=prepare(s,p,'b');
    assert.throws(()=>transition(s,{type:'reserve',job:'b',retryOf:'a',source:'/other/src',opponent:p.jobs[1].opponent,observation:'selected'},p,clock),/retry-limit/);
});
test('review requires restoration, exact build and metadata outcome',()=>{
    const p=plan();let s=reserve(prepare(initialState(p,start),p),p);
    s=transition(s,{type:'terminal',job:'a',matchId:'1'.repeat(24),result:'Victory',ticks:100},p,clock);
    assert.throws(()=>transition(s,{type:'collecting',job:'a'},p,clock));
    s=transition(s,{type:'restored',job:'a',source:p.originalSource,observation:'restored'},p,clock);s=transition(s,{type:'collecting',job:'a'},p,clock);
    const review={matchId:'1'.repeat(24),build:p.variants.baseline.build,valid:true,metadataResult:'Victory'};
    for(const edit of [{build:'bad'},{metadataResult:'Defeat'}])assert.throws(()=>transition(s,{type:'reviewed',job:'a',review:{...review,...edit}},p,clock));
});
test('failed acceptance cannot be retained and is not counted as a valid win',()=>{
    const p=plan();let s=completed(initialState(p,start),p,'a');s=completed(s,p,'b','2'.repeat(24),false);
    assert.throws(()=>transition(s,{type:'decide',variant:'candidate',decision:'retain',reason:'worker succeeded'},p,clock));
    assert.equal(sessionReport(p,s,clock).coverage.find(x=>x.variant==='candidate').wins,0);
    assert.throws(()=>prepare(s,p,'c'),/failed-acceptance-needs-decision/);
    s=transition(s,{type:'decide',variant:'candidate',decision:'reject',reason:'independent acceptance failed'},p,clock);
    assert.throws(()=>prepare(s,p,'d'));
});
test('invalid baseline acceptance blocks every subsequent launch',()=>{
    const p=plan(),s=completed(initialState(p,start),p,'a','1'.repeat(24),false);
    assert.throws(()=>prepare(s,p,'b'),/failed-acceptance-needs-decision/);
});
test('repeated old match IDs cannot bind another game',()=>{
    const p=plan();let s=completed(initialState(p,start),p,'a');s=reserve(prepare(s,p,'b'),p,'b');
    assert.throws(()=>transition(s,{type:'terminal',job:'b',matchId:'1'.repeat(24),result:'Victory',ticks:100},p,clock));
});
function fixture(t){
    const root=fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(),'pag-eval-test-')));t.after(()=>fs.rmSync(root,{recursive:true}));
    const p=plan(),h=f=>createHash('sha256').update(fs.readFileSync(f)).digest('hex');
    p.repository=root;p.clientControl=path.join(root,'client');fs.mkdirSync(p.clientControl);
    p.originalSource=path.join(root,'original');fs.mkdirSync(p.originalSource);fs.writeFileSync(path.join(p.originalSource,'main.mjs'),'original');p.originalPins={'main.mjs':h(path.join(p.originalSource,'main.mjs'))};
    p.workflowPins={};
    for(const[name,v]of Object.entries(p.variants)){
        v.workspace=path.join(root,name);fs.mkdirSync(path.join(v.workspace,'src'),{recursive:true});fs.mkdirSync(path.join(v.workspace,'src/debug'));
        fs.writeFileSync(path.join(v.workspace,'src/main.mjs'),'export function loop(){return '+JSON.stringify(name)+';}');
        fs.writeFileSync(path.join(v.workspace,'src/config.js'),'export const enabled=false;');v.inactiveBuild=generateBuildId(v.workspace);
        v.inactive=path.join(root,name+'-inactive');v.profiles=path.join(root,name+'-trial');
        for(const d of [v.inactive,v.profiles])fs.mkdirSync(path.join(d,'src/debug'),{recursive:true});
        const files=['src/main.mjs','src/config.js','src/debug/build-id.js'];v.inactivePins=Object.fromEntries(files.map(f=>[f,h(path.join(v.workspace,f))]));
        for(const f of files.slice(1))fs.copyFileSync(path.join(v.workspace,f),path.join(v.inactive,f));
        fs.writeFileSync(path.join(v.workspace,'src/config.js'),'export const enabled=true;');v.build=generateBuildId(v.workspace);
        v.pins=Object.fromEntries(files.map(f=>[f,h(path.join(v.workspace,f))]));
        for(const f of files.slice(1))fs.copyFileSync(path.join(v.workspace,f),path.join(v.profiles,f));
        v.profilePins=Object.fromEntries(files.slice(1).map(f=>[f,h(path.join(v.profiles,f))]));v.inactiveProfilePins=Object.fromEntries(files.slice(1).map(f=>[f,h(path.join(v.inactive,f))]));
        for(const f of files.slice(1))fs.copyFileSync(path.join(v.inactive,f),path.join(v.workspace,f));
    }
    const session=path.join(root,'session');fs.mkdirSync(session);return {p,session,guard:async()=>{}};
}
test('durable restart resumes collection without another launch and restores exact inactive bytes',async t=>{
    const {p,session,guard}=fixture(t);await initialize(session,p,start,guard);
    const opts={now:clock,guard};await command(session,{type:'prepare',job:'a'},opts);
    await command(session,{type:'reserve',job:'a',source:p.variants.baseline.workspace+'/src',opponent:p.jobs[0].opponent,observation:'real interface fixture'},opts);
    await command(session,{type:'terminal',job:'a',matchId:'1'.repeat(24),result:'Victory',ticks:100},opts);
    await command(session,{type:'restored',job:'a',source:p.originalSource,observation:'original verified'},opts);
    const body={matchId:'1'.repeat(24),build:p.variants.baseline.build,valid:true,metadataResult:'Victory',opponentBinding:{id:'one'}};
    let calls=0;await assert.rejects(command(session,{type:'collect',job:'a'},{...opts,collect:async()=>{calls++;throw Error('injected interruption');}}));
    const r=await command(session,{type:'collect',job:'a'},{...opts,collect:async()=>{calls++;return body;}});
    assert.equal(r.attempts,1);assert.equal(calls,2);assert.equal(r.current,null);
    assert.deepEqual(fs.readFileSync(path.join(p.variants.baseline.workspace,'src/config.js')),fs.readFileSync(path.join(p.variants.baseline.inactive,'src/config.js')));
    await command(session,{type:'close'},opts);
});
test('foreign client ownership blocks a second session and own close cannot clear it',async t=>{
    const {p,session,guard}=fixture(t);await initialize(session,p,start,guard);
    fs.writeFileSync(path.join(p.clientControl,'owner.json'),JSON.stringify({session:'/foreign',planHash:'x'}));
    await assert.rejects(command(session,{type:'prepare',job:'a'},{now:clock,guard}),/client-owned/);
    await assert.rejects(command(session,{type:'close'},{now:clock,guard}),/client-owned/);
});
test('a retained guard failure prevents client ownership or profile changes',async t=>{
    const {p,session,guard}=fixture(t);await initialize(session,p,start,guard);
    await assert.rejects(command(session,{type:'prepare',job:'a'},{now:clock,guard:async()=>{throw Error('retained hold');}}),/retained hold/);
    assert(!fs.existsSync(path.join(p.clientControl,'owner.json')));
});
test('interrupted profile preparation accepts only the two prebound configurations',async t=>{
    const {p,session,guard}=fixture(t);await initialize(session,p,start,guard);const v=p.variants.baseline;
    fs.copyFileSync(path.join(v.profiles,'src/config.js'),path.join(v.workspace,'src/config.js'));
    await command(session,{type:'prepare',job:'a'},{now:clock,guard});
    await command(session,{type:'restored',job:'a',source:p.originalSource,observation:'verified original'},{now:clock,guard});
    fs.writeFileSync(path.join(v.workspace,'src/config.js'),'unbound');
    await assert.rejects(command(session,{type:'prepare',job:'a'},{now:clock,guard}),/changed-variant/);
});
test('genesis interruption resumes the original deadline rather than renewing it',async t=>{
    const {p,session,guard}=fixture(t);await initialize(session,p,start,guard);fs.unlinkSync(path.join(session,'state.json'));
    const r=await initialize(session,p,clock+500000,guard);assert.equal(Date.parse(r.deadline),start+4*3600000);
});

function controlBytes(p,session){
    const files=[path.join(session,'state.json'),path.join(session,'report.json'),path.join(p.clientControl,'owner.json'),
        ...Object.values(p.variants).flatMap(v=>['src/config.js','src/debug/build-id.js'].map(f=>path.join(v.workspace,f)))];
    return files.map(file=>[file,fs.existsSync(file)?fs.readFileSync(file).toString('hex'):null]);
}
async function collectionReady(t){
    const f=fixture(t),{p,session,guard}=f,opts={now:clock,guard};await initialize(session,p,start,guard);
    await command(session,{type:'prepare',job:'a'},opts);
    await command(session,{type:'reserve',job:'a',source:p.variants.baseline.workspace+'/src',opponent:p.jobs[0].opponent,observation:'verified synthetic selection'},opts);
    await command(session,{type:'terminal',job:'a',matchId:'1'.repeat(24),result:'Victory',ticks:100},opts);
    await command(session,{type:'restored',job:'a',source:p.originalSource,observation:'verified original'},opts);
    return {...f,opts};
}
test('invalid command events cannot acquire or rewrite ownership or control bytes',async t=>{
    const {p,session,guard}=fixture(t);await initialize(session,p,start,guard);const opts={now:clock,guard};
    for(const owner of [null,{session,planHash:JSON.parse(fs.readFileSync(path.join(session,'state.json'))).planHash,at:'retained owner timestamp'}]){
        if(owner)fs.writeFileSync(path.join(p.clientControl,'owner.json'),JSON.stringify(owner));
        for(const event of [null,{},[],{type:'unknown'},{type:'terminal',job:'a',matchId:'1'.repeat(24),result:'Victory',ticks:100},
            {type:'restored',job:'a',source:p.originalSource,observation:'original'},
            {type:'decide',variant:'candidate',decision:'retain',reason:'no evidence'},
            {type:'collect',job:'a'}]){
            const before=controlBytes(p,session);
            await assert.rejects(command(session,event,{...opts,collect:async()=>{throw Error('must not execute');}}));
            assert.deepEqual(controlBytes(p,session),before);
        }
    }
});
test('public collecting events cannot skip the configured collection route',async t=>{
    const {p,session,opts}=await collectionReady(t),before=controlBytes(p,session);
    await assert.rejects(command(session,{type:'collecting',job:'a'},opts));
    assert.deepEqual(controlBytes(p,session),before);
});
test('public reviewed events cannot substitute fabricated independent acceptance',async t=>{
    const {p,session,opts}=await collectionReady(t);
    await assert.rejects(command(session,{type:'collect',job:'a'},{...opts,collect:async()=>{throw Error('retained interruption');}}));
    const before=controlBytes(p,session),review={matchId:'1'.repeat(24),build:p.variants.baseline.build,valid:true,metadataResult:'Victory',opponentBinding:{id:'one'}};
    await assert.rejects(command(session,{type:'reviewed',job:'a',review},opts));
    assert.deepEqual(controlBytes(p,session),before);
    const result=await command(session,{type:'collect',job:'a'},{...opts,collect:async()=>review});
    assert.equal(result.attempts,1);assert.equal(result.current,null);
});
test('unconfigured collection cannot change phase or owner before rejecting',async t=>{
    const {p,session,opts}=await collectionReady(t),before=controlBytes(p,session);
    await assert.rejects(command(session,{type:'collect',job:'a'},opts),/collector-not-configured/);
    assert.deepEqual(controlBytes(p,session),before);
});

test('candidate exercise gate selects its pinned mechanism and cannot borrow baseline exercise',()=>{
    const p=plan();p.gates.exerciseField='bufferedGroupTicks';let s=initialState(p,start);
    for(const[i,j]of p.jobs.entries())s=completed(s,p,j.id,String(i+1).repeat(24));
    assert.equal(evaluateCandidate(p,s,'candidate').reason,'candidate-unexercised','passage activity cannot qualify group escape');
    for(const j of s.jobs)if(j.variant==='baseline')j.review.bufferedGroupTicks=20;
    assert.equal(evaluateCandidate(p,s,'candidate').reason,'candidate-unexercised');
    for(const value of [undefined,0,-1,0.5,NaN,Infinity,'1']){
        s.jobs[1].review.bufferedGroupTicks=value;
        assert.equal(evaluateCandidate(p,s,'candidate').reason,'candidate-unexercised');
    }
    s.jobs[1].review.bufferedGroupTicks=1;assert(evaluateCandidate(p,s,'candidate').eligible);
    delete p.gates.exerciseField;assert(evaluateCandidate(p,s,'candidate').eligible,'legacy passage default remains');
});
test('unrecognized exercise metrics cannot define acceptance',()=>{
    const p=plan();for(const field of ['cpuMaxMs','wins',null,{},'']){
        p.gates.exerciseField=field;assert.throws(()=>validatePlan(p),/plan-exercise-field/);
    }
});

test('owned-target exercise gate cannot borrow other travel or baseline activity',()=>{
    const p=plan();p.gates.exerciseField='ownedTargetTravelTicks';let s=initialState(p,start);
    for(const[i,j]of p.jobs.entries())s=completed(s,p,j.id,String(i+1).repeat(24));
    for(const j of s.jobs){j.review.bufferedGroupTicks=5;if(j.variant==='baseline')j.review.ownedTargetTravelTicks=4;}
    assert.equal(evaluateCandidate(p,s,'candidate').reason,'candidate-unexercised');
    s.jobs[1].review.ownedTargetTravelTicks=1;assert(evaluateCandidate(p,s,'candidate').eligible);
    s.jobs[1].review.valid=false;assert.equal(evaluateCandidate(p,s,'candidate').reason,'invalid-evidence');
});


test('urgent pair handoff requires its audited candidate exercise, never other or baseline activity',()=>{
    const p=plan();p.gates.exerciseField='urgentPairHandoffTicks';validatePlan(p);let s=initialState(p,start);
    for(const[i,j]of p.jobs.entries())s=completed(s,p,j.id,String(i+1).repeat(24));
    for(const j of s.jobs){j.review.ownedTargetTravelTicks=9;if(j.variant==='baseline')j.review.urgentPairHandoffTicks=7;}
    for(const value of [undefined,0,-1,0.5,NaN,Infinity,'1']){
        s.jobs[1].review.urgentPairHandoffTicks=value;
        assert.equal(evaluateCandidate(p,s,'candidate').reason,'candidate-unexercised');
    }
    s.jobs[1].review.urgentPairHandoffTicks=1;assert(evaluateCandidate(p,s,'candidate').eligible);
    s.jobs[1].review.valid=false;assert.equal(evaluateCandidate(p,s,'candidate').reason,'invalid-evidence');
});

test('quiet ranged gate requires validated local candidate contrast, not presence or baseline exercise',()=>{
    const p=plan();p.gates.exerciseField='quietRangedConstraintTicks';validatePlan(p);let s=initialState(p,start);
    for(const[i,j]of p.jobs.entries())s=completed(s,p,j.id,String(i+1).repeat(24));
    for(const j of s.jobs){j.review.urgentPairHandoffTicks=9;if(j.variant==='baseline')j.review.quietRangedConstraintTicks=7;}
    for(const value of [undefined,0,-1,0.5,NaN,Infinity,'1',true]){
        s.jobs[1].review.quietRangedConstraintTicks=value;
        assert.equal(evaluateCandidate(p,s,'candidate').reason,'candidate-unexercised');
    }
    s.jobs[1].review.quietRangedConstraintTicks=1;assert(evaluateCandidate(p,s,'candidate').eligible);
    s.jobs[1].review.valid=false;assert.equal(evaluateCandidate(p,s,'candidate').reason,'invalid-evidence');
});

function rejectedComparison(p){let s=completed(initialState(p,start),p,'b','2'.repeat(24),false);return transition(s,{type:'decide',variant:'candidate',decision:'reject',reason:'failed acceptance'},p,clock)}
test('all rejected candidates stop pending baseline and candidate preparation',()=>{const p=plan(),s=rejectedComparison(p);assert.equal(sessionReport(p,s,clock).next,'comparison-rejected');assert.throws(()=>prepare(s,p,'a'),/comparison-rejected/);assert.throws(()=>prepare(s,p,'d'),/comparison-rejected/);assert.equal(s.attempts,1)});
function twoCandidates(){const p=plan();p.variants.other={...p.variants.candidate,workspace:'/third',build:'c'.repeat(64)};p.jobs.push({id:'e',variant:'other',opponent:{username:'one',version:1}},{id:'f',variant:'other',opponent:{username:'two',version:1}});return p;}
test('another undecided candidate preserves baseline and candidate work',()=>{const p=twoCandidates(),s=rejectedComparison(p);assert.equal(sessionReport(p,s,clock).next,'a');assert.equal(prepare(s,p,'a').current,'a');assert.equal(prepare(s,p,'e').current,'e')});
test('all multiple candidates rejected stop remaining baseline jobs',()=>{const p=twoCandidates();let s=rejectedComparison(p);s=completed(s,p,'e','3'.repeat(24),false);s=transition(s,{type:'decide',variant:'other',decision:'reject',reason:'also failed'},p,clock);assert.equal(sessionReport(p,s,clock).next,'comparison-rejected');assert.throws(()=>prepare(s,p,'a'),/comparison-rejected/)});
test('inconclusive other candidate is not silently rejected',()=>{const p=twoCandidates(),s=rejectedComparison(p);s.decisions.other={decision:'inconclusive'};assert.equal(sessionReport(p,s,clock).next,'a');assert.equal(prepare(s,p,'a').current,'a')});
test('current operation reconciliation stays first even if all candidate decisions reject',()=>{const p=plan(),s=rejectedComparison(p);s.current='a';s.sourceRestored=false;assert.equal(sessionReport(p,s,clock).next,'reconcile a')});
test('pending balanced baseline continues before any reject decision',()=>{const p=plan();let s=completed(initialState(p,start),p,'a');s=completed(s,p,'b','2'.repeat(24));assert.equal(sessionReport(p,s,clock).next,'c');assert.equal(prepare(s,p,'c').current,'c')});

// Diagnostic sessions deliberately have no candidate alias or retention path.
function diagnosticPlan(p=plan()){
    p.mode='diagnostic';p.limits.candidates=0;p.limits.games=3;p.limits.failedStarts=2;
    p.variants={baseline:p.variants.baseline};p.jobs=p.jobs.filter(j=>j.variant==='baseline');
    p.gates={cpuStopMs:80,requireExercise:false};p.adapter.diagnosticMiddle=true;return p;
}
test('diagnostic baseline-only plan admits one job and zero candidates without changing comparison defaults',()=>{
    const p=diagnosticPlan();p.jobs=p.jobs.slice(0,1);p.limits.games=1;p.limits.failedStarts=1;
    assert.equal(validatePlan(p),p);assert.equal(sessionReport(p,initialState(p,start),clock).next,'a');
    assert.equal(evaluateCandidate(p,initialState(p,start),'baseline').reason,'diagnostic-only');
    const q=plan();q.mode='comparison';assert.equal(validatePlan(q),q);
    delete q.mode;q.limits.candidates=0;assert.throws(()=>validatePlan(q),/plan-limits/);
});
for(const mutate of [p=>p.mode=null,p=>p.mode='diagnostics',p=>p.limits.candidates=1,p=>p.variants.candidate={...p.variants.baseline},
    p=>p.jobs[0].variant='candidate',p=>p.gates.requireExercise=true,p=>p.gates.cpuImprovement={medianMaxRatio:.9},
    p=>p.gates.minimumOpponents=2,p=>delete p.adapter.diagnosticMiddle,p=>p.adapter.diagnosticMiddle=false,p=>p.gates.cpuStopMs=81])
test('diagnostic plan rejects a candidate, retention gate or malformed scope: '+String(mutate),()=>{const p=diagnosticPlan();mutate(p);assert.throws(()=>validatePlan(p));});
test('diagnostic completed coverage cannot trigger vacuous all-rejected or any decision',()=>{
    const p=diagnosticPlan();let s=initialState(p,start);
    for(const [i,j]of p.jobs.entries())s=completed(s,p,j.id,String(i+1).repeat(24));
    assert.equal(sessionReport(p,s,clock).next,'diagnostics-complete');assert.equal(s.attempts,2);
    for(const variant of ['baseline','candidate',undefined])assert.throws(()=>transition(s,{type:'decide',variant,decision:'retain',reason:'not a comparison'},p,clock),/diagnostic-no-decision/);
    assert.deepEqual(s.decisions,{});
});
test('invalid diagnostic capture remains invalid and blocks the next start',()=>{
    const p=diagnosticPlan(),s=completed(initialState(p,start),p,'a','1'.repeat(24),false);
    assert.equal(sessionReport(p,s,clock).next,'diagnostics-invalid');assert.throws(()=>prepare(s,p,'c'),/failed-acceptance-needs-decision/);
});
test('diagnostic durable lifecycle preserves ownership, budget and inactive restoration through restart',async t=>{
    const {p:base,session,guard}=fixture(t),p=diagnosticPlan(base),opts={now:clock,guard};await initialize(session,p,start,guard);
    await command(session,{type:'prepare',job:'a'},opts);await command(session,{type:'reserve',job:'a',source:p.variants.baseline.workspace+'/src',opponent:p.jobs[0].opponent,observation:'synthetic exact diagnostic selector'},opts);
    assert.equal((await initialize(session,p,clock,guard)).attempts,1);
    await assert.rejects(command(session,{type:'prepare',job:'c'},opts));
    await command(session,{type:'terminal',job:'a',matchId:'1'.repeat(24),result:'Defeat',ticks:152},opts);
    await command(session,{type:'restored',job:'a',source:p.originalSource,observation:'original verified'},opts);
    await command(session,{type:'collect',job:'a'},{...opts,collect:async()=>({matchId:'1'.repeat(24),build:p.variants.baseline.build,valid:true,metadataResult:'Defeat',opponentBinding:{id:'one'}})});
    const before=controlBytes(p,session);await assert.rejects(command(session,{type:'decide',variant:'baseline',decision:'retain',reason:'forbidden'},opts),/diagnostic-no-decision/);assert.deepEqual(controlBytes(p,session),before);
    await command(session,{type:'close'},opts);assert.equal(JSON.parse(fs.readFileSync(path.join(p.clientControl,'owner.json'))).session,null);
    assert.deepEqual(fs.readFileSync(path.join(p.variants.baseline.workspace,'src/config.js')),fs.readFileSync(path.join(p.variants.baseline.inactive,'src/config.js')));
});

for(const operation of ['prepare','restored','close'])
test(`${operation} preserves nonuniform source modes and private control permissions`,async t=>{
    const {p,session,guard}=fixture(t),opts={now:clock,guard};
    await initialize(session,p,start,guard);
    if(operation!=='prepare')await command(session,{type:'prepare',job:'a'},opts);
    if(operation==='close')await command(session,{type:'restored',job:'a',source:p.originalSource,observation:'generated original-source observation'},opts);
    const targets=operation==='close'?Object.values(p.variants):[p.variants.baseline];
    const files=['src/config.js','src/debug/build-id.js'],inputModes=[0o644,0o640];
    // Set each case's input immediately before its own target operation. Earlier
    // lifecycle operations must not hide an independent restore/close failure.
    for(const v of targets)for(const [i,file]of files.entries())fs.chmodSync(path.join(v.workspace,file),inputModes[i]);
    const untouched=[
        ...Object.keys(p.originalPins).map(file=>path.join(p.originalSource,file)),
        ...Object.values(p.variants).flatMap(v=>[
            path.join(v.workspace,'src/main.mjs'),
            ...(!targets.includes(v)?files.map(file=>path.join(v.workspace,file)):[]),
            ...[v.profiles,v.inactive].flatMap(root=>files.map(file=>path.join(root,file)))
        ])
    ];
    const before=untouched.map(file=>({file,bytes:fs.readFileSync(file),mode:fs.statSync(file).mode&0o777}));
    const event=operation==='restored'?{type:'restored',job:'a',source:p.originalSource,observation:'generated original-source observation'}:
        operation==='prepare'?{type:'prepare',job:'a'}:{type:'close'};
    const result=await command(session,event,opts);
    assert.equal(result.attempts,0);
    assert.equal(result.current,operation==='prepare'?'a':null);
    assert.equal(result.sourceRestored,operation!=='prepare');
    for(const file of [path.join(session,'state.json'),path.join(session,'report.json'),path.join(p.clientControl,'owner.json')])
        assert.equal(fs.statSync(file).mode&0o777,0o600,'control artifacts stay private');
    assert.deepEqual(untouched.map(file=>({file,bytes:fs.readFileSync(file),mode:fs.statSync(file).mode&0o777})),before,'untouched source bytes and modes');
    for(const v of targets)for(const file of files)
        assert.deepEqual(fs.readFileSync(path.join(v.workspace,file)),fs.readFileSync(path.join(operation==='prepare'?v.profiles:v.inactive,file)),'bound enabled/inactive bytes');
    if(operation==='close')assert.equal(JSON.parse(fs.readFileSync(path.join(p.clientControl,'owner.json'))).session,null);
    assert.deepEqual(targets.map(v=>files.map(file=>fs.statSync(path.join(v.workspace,file)).mode&0o777)),
        targets.map(()=>inputModes),`${operation} must preserve each destination's distinct mode`);
});

const cohortBuild='a'.repeat(64),cohortReviewer='b'.repeat(64);
const cohortBinding={required:true,expectedBuild:cohortBuild,reviewerSha256:cohortReviewer};
const cohortMetric=(ids,selected=ids)=>({diagnosticTicks:selected.length,rows:selected.map(tick=>({tick})),
    openingCohortTicks:ids.length,openingCohortTickIds:ids,openingCohortBuild:cohortBuild,
    openingCohortReviewerSha256:cohortReviewer});
test('audited opening cohort exercise deduplicates overlapping windows within the fixed opening',()=>{
    assert.deepEqual(openingCohortExercise(cohortMetric([1,35]),cohortMetric([35,48]),cohortBinding),
        {ticks:3,opening:2,tail:2,tickIds:[1,35,48]});
});
test('legacy metrics may omit optional cohort exercise, but a declared cohort gate cannot',()=>{
    assert.equal(openingCohortExercise({},{}).ticks,0);
    assert.throws(()=>openingCohortExercise({},cohortMetric([]),cohortBinding),/opening-cohort-exercise-audit-missing/);
});
for(const field of ['openingCohortTicks','openingCohortTickIds','openingCohortBuild','openingCohortReviewerSha256'])
test(`partial cohort metrics fail closed when ${field} is missing`,()=>{
    const metrics=cohortMetric([]);delete metrics[field];
    assert.throws(()=>openingCohortExercise(metrics,cohortMetric([]),cohortBinding));
    assert.throws(()=>openingCohortExercise(metrics,{}, {...cohortBinding,required:false}));
});
for(const value of [-1,0.5,true,null,'1',NaN])test(`malformed cohort exercise count rejects ${String(value)}`,()=>{
    const metrics=cohortMetric([1]);metrics.openingCohortTicks=value;
    assert.throws(()=>openingCohortExercise(metrics,cohortMetric([]),cohortBinding));
});
for(const ids of [[1,1],[0],[49],[150],[2000],[1.5],[true]])
test(`invalid or post-opening cohort exercise IDs reject ${JSON.stringify(ids)}`,()=>{
    assert.throws(()=>openingCohortExercise(cohortMetric(ids),cohortMetric([]),cohortBinding));
});
test('cohort exercise cannot borrow a tick outside its audited rows',()=>{
    assert.throws(()=>openingCohortExercise(cohortMetric([35],[1]),cohortMetric([]),cohortBinding));
});
for(const [field,value]of [['openingCohortBuild','c'.repeat(64)],['openingCohortBuild',null],
    ['openingCohortReviewerSha256','c'.repeat(64)],['openingCohortReviewerSha256','']])
test(`cohort exercise requires its exact ${field} binding: ${String(value)}`,()=>{
    const metrics=cohortMetric([1]);metrics[field]=value;
    assert.throws(()=>openingCohortExercise(metrics,cohortMetric([]),cohortBinding),/opening-cohort-exercise-binding/);
});
for(const options of [{required:true},{...cohortBinding,expectedBuild:'bad'},
    {...cohortBinding,reviewerSha256:'bad'}])test(`cohort exercise requires expected source/reviewer pins ${JSON.stringify(options)}`,()=>{
    assert.throws(()=>openingCohortExercise(cohortMetric([1]),cohortMetric([]),options),/opening-cohort-exercise-binding/);
});
test('a marker or another mechanism cannot substitute for audited cohort metrics',()=>{
    assert.throws(()=>openingCohortExercise({diagnosticTicks:1,rows:[{tick:1}],
        openingCohort:{phase:'peel'},passagePlannedTicks:1,assaultObservedTicks:1},cohortMetric([]),cohortBinding));
});
test('the controller admits only candidate-specific positive audited cohort exercise',()=>{
    const p=plan();p.gates.exerciseField='openingCohortTicks';validatePlan(p);
    let s=initialState(p,start);
    for(const[i,j]of p.jobs.entries())s=completed(s,p,j.id,String(i+1).repeat(24));
    for(const j of s.jobs){j.review.openingCohortTicks=j.variant==='baseline'?48:0;j.review.passagePlannedTicks=100;}
    assert.equal(evaluateCandidate(p,s,'candidate').reason,'candidate-unexercised');
    s.jobs.find(j=>j.variant==='candidate').review.openingCohortTicks=1;
    assert(evaluateCandidate(p,s,'candidate').eligible);
});
