// Generated public observations; no replay payload, engine or timing claims.
import test from 'node:test';
import assert from 'node:assert/strict';
import {presetFixture} from '../fixtures/secondary-generated-world.js';
import {adoptionFlow} from '../fixtures/opening-adoption-flow-world.js';

const {planFlagContest} = await import(process.env.PAG_CONTEST_REASONS_MODULE ??
    new URL('../../src/strategy/flag-raid-contest.js', import.meta.url).href);
const cell = p => `${p.x},${p.y}`;
const ids = ['medic', 'bow1', 'bow2', 'guardR2'];
const keys = ['target', 'healer', 'recovery', 'recruitment', 'support', 'clock', 'work', 'pressure', 'strength', 'capture-strength'];
function world(reason = null, symmetry = 0) {
    const o = presetFixture(); o.tick = 2;
    o.myCreeps.forEach((c,i) => Object.assign(c, {x:5+i%4,y:80+Math.floor(i/4)}));
    o.enemies.forEach((c,i) => Object.assign(c, {x:90+i%4,y:90+Math.floor(i/4)}));
    const actor = id => o.myCreeps.find(c => c.id === id);
    // Two observed injured healers leave one healthy admission candidate.
    for (const id of ['guardH1','guardH2']) {
        const c = actor(id); c.body.slice(0,3).forEach(p => {p.hits=0;}); c.hits -= 300;
    }
    ids.forEach((id,i) => Object.assign(actor(id), {x:30+i%2,y:40+Math.floor(i/2)}));
    o.flags.forEach((f,i) => Object.assign(f,{x:5+i*3,y:5,my:true}));
    const goal = o.flags.find(f => f.id === 'north'); Object.assign(goal, {x:30,y:60,my:false});
    const foe = role => o.enemies.find(c => c.body.some(p => p.type === role));
    if (reason === 'recruitment') Object.assign(actor('guardR2'), {x:60,y:40});
    if (reason === 'clock') goal.y = 99;
    if (reason === 'strength') Object.assign(foe('attack'), {x:30,y:60});
    if (reason === 'recovery') {goal.y=75;Object.assign(foe('attack'), {x:30,y:75});}
    if (reason === 'target') Object.assign(foe('ranged_attack'), {x:41,y:60}); // Quiet flag margin7.
    if (reason === 'pressure') Object.assign(foe('ranged_attack'), {x:41,y:40}); // Flag safe, group unsafe.
    if (reason === 'healer') {const c=actor('medic');c.body.slice(0,3).forEach(p=>{p.hits=0;});c.hits-=300;}
    const project = ({x,y}) => {
        if (symmetry & 1) [x,y]=[y,x];
        if (symmetry & 2) x=99-x;if (symmetry & 4) y=99-y;return {x,y};
    };
    o.creeps=[...o.myCreeps,...o.enemies];
    for (const p of [...o.creeps,...o.flags]) Object.assign(p,project(p));
    assert.equal(new Set(o.creeps.map(cell)).size,28);
    return {o,goal,actor};
}
function plan(w, previous=null, frame=null) {
    const before=JSON.stringify([w.o,previous,frame]);let reads=0;
    const p=planFlagContest(w.o,previous,frame,{read:()=>{reads++;return 0;},occupied:new Set(w.o.creeps.map(cell))});
    assert.equal(JSON.stringify([w.o,previous,frame]),before);
    return {p,reads};
}
for (let symmetry=0;symmetry<8;symmetry++) for (const reason of ['recruitment','clock','strength','recovery','target','pressure','healer'])
    test(`failed ordinary admission identifies ${reason}, symmetry=${symmetry}`,()=>{
        const {p,reads}=plan(world(reason,symmetry));
        assert.equal(p.state,null);assert.equal(p.moves.size,0);
        assert.equal(p.diagnostic.reason,'no-supported-advantage');
        assert.deepEqual(p.diagnostic.ordinaryRejections,{[reason]:1});
        assert.equal(p.diagnostic.work.assessments,['strength','pressure'].includes(reason)?1:0);
        assert.equal(p.diagnostic.work.neighbours,0);assert.equal(reads,0);
    });

test('successful, active and cooldown records omit rejection counters and keep the clock',()=>{
    const w=world(),first=plan(w).p;
    assert.deepEqual(first.state.ids,ids);assert.equal(first.diagnostic.deadline,50);
    assert.equal(Object.hasOwn(first.diagnostic,'ordinaryRejections'),false);
    w.o.tick++;
    const frame=w.o.creeps.map(({id,x,y})=>({id,x,y}));
    const active=plan(w,first.state,frame).p;
    assert.equal(active.state.started,2);assert.equal(active.diagnostic.deadline,50);
    assert.equal(Object.hasOwn(active.diagnostic,'ordinaryRejections'),false);
    const cooldown=plan(w,{phase:'cooldown',until:7}).p;
    assert.equal(cooldown.diagnostic.phase,'cooldown');
    assert.equal(Object.hasOwn(cooldown.diagnostic,'ordinaryRejections'),false);
});
test('no eligible target still omits the entire contest diagnostic',()=>{
    const w=world();w.o.flags.forEach(f=>{f.my=true;});
    assert.equal(plan(w).p.diagnostic,null);
});
test('one candidate contributes only its first rejection when several gates would fail',()=>{
    const w=world('recruitment');w.goal.y=99;
    const {p}=plan(w);
    assert.deepEqual(p.diagnostic.ordinaryRejections,{recruitment:1});
    assert.equal(p.diagnostic.work.assessments,0);
});
test('maximum healer pool keeps rejection storage bounded without strength or terrain work',()=>{
    const w=world();
    for (const c of w.o.myCreeps.filter(c=>!c.id.startsWith('scout'))) {
        c.body=c.body.map(p=>({type:p.type==='move'?'move':'heal',hits:100}));c.hits=c.hitsMax;
    }
    w.o.flags.forEach(f=>{f.my=false;});
    const {p,reads}=plan(w),counts=p.diagnostic.ordinaryRejections;
    assert(Object.keys(counts).every(k=>keys.includes(k)));
    assert(Object.keys(counts).length<=10);
    assert(Object.values(counts).every(v=>Number.isSafeInteger(v)&&v>0&&v<=98));
    assert.equal(counts.recruitment,84); // 7 targets × 12 healthy healers, no guns.
    assert.equal(p.diagnostic.work.assessments,0);assert.equal(reads,0);
});
test('configured loop emits the same bounded explanation with complete diagnostic closures',async t=>{
    const scene=world('strength');
    const w=await adoptionFlow(t,{opening:false,probe:false,adoption:false,
        configurationOverrides:{flagRaidExperiment:true},
        configure(w){
            for(const c of w.spacing.creeps)Object.assign(c,structuredClone(scene.o.creeps.find(p=>p.id===c.id)));
            for(const f of w.flags)Object.assign(f,scene.o.flags.find(p=>p.id===f.id));
            w.spacing.terrainAt=()=>0;w.distinct();
        }});
    w.searchPath=()=>({path:[],incomplete:true,ops:0});w.step(1);w.step(2);
    assert.deepEqual(w.game.flagRaid.contest.ordinaryRejections,{strength:1});
    assert.equal(w.logs.filter(r=>r.type==='action-decision').length,42);
    const closure=w.logs.find(r=>r.type==='evidence-coverage');
    assert(closure);assert.equal(closure.tick,2);
});
