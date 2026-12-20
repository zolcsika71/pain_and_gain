// Generated observations only; enemies, ownership and elapsed ticks are supplied.
import test from 'node:test';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {presetFixture} from '../fixtures/secondary-generated-world.js';
const {planFlagContest,validFlagContestState,flagContestLimits}=await import(
    process.env.PAG_QUIET_DEFENSE_PARENT ? pathToFileURL(process.env.PAG_QUIET_DEFENSE_PARENT).href : '../../src/strategy/flag-raid-contest.js');
const range=(a,b)=>Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y));
const cell=p=>`${p.x},${p.y}`;
function world(symmetry=0){
    const o=presetFixture();o.tick=105;
    o.myCreeps.forEach((c,i)=>Object.assign(c,{x:5+i%4,y:80+Math.floor(i/4)}));
    const group=['medic','bow1','bow2','guardR0'].map(id=>o.myCreeps.find(c=>c.id===id));
    [[40,39],[39,40],[41,40],[40,41]].forEach(([x,y],i)=>Object.assign(group[i],{x,y}));
    const flag=o.flags.find(f=>f.id==='north');Object.assign(flag,{x:40,y:40,my:true});
    o.flags.forEach(f=>f.my=true);o.flags.find(f=>f.id==='centre').my=false;
    const foe=o.enemies.find(c=>c.id==='foe3');Object.assign(foe,{x:40,y:55});
    const project=p=>{let{x,y}=p;if(symmetry&1)[x,y]=[y,x];if(symmetry&2)x=99-x;if(symmetry&4)y=99-y;return{x,y};};
    for(const c of [...o.myCreeps,...o.enemies,...o.flags])Object.assign(c,project(c));
    o.creeps=[...o.myCreeps,...o.enemies];
    const state={phase:'active',mode:'travel',flagId:flag.id,ids:group.map(c=>c.id),started:32,
        defenseStarted:78,arrivalWait:null,stalls:0,enemyHits:0,owner:'own'};
    return{o,group,flag,foe,state,project};
}
function plan(w,previous=w.state){
    const before=JSON.stringify([w.o,previous]);let reads=0;
    const p=planFlagContest(w.o,previous,w.o.myCreeps,{read:()=>{reads++;return 0;},
        occupied:new Set(w.o.creeps.map(cell)),localGroup:true,groupTravelDetour:true});
    assert.equal(JSON.stringify([w.o,previous]),before);
    assert(validFlagContestState(p.state,w.o.tick,w.o.myCreeps.map(c=>c.id),w.o.flags,true));
    for(const[k,n]of Object.entries(p.diagnostic.work))assert(n<=flagContestLimits[k]);
    return{...p,reads};
}
function held(w,p){
    assert.equal(p.diagnostic.reason,'quiet-defense');assert.equal(p.diagnostic.phase,'guard');
    assert.equal(p.diagnostic.budget,'defense');assert.equal(p.diagnostic.deadline,126);
    assert.equal(p.state.started,32);assert.equal(p.state.defenseStarted,78);
    assert.deepEqual(p.state.ids,w.state.ids);assert.equal(p.state.mode,w.state.mode);
    assert.deepEqual([...p.moves],w.group.map(c=>[c.id,null]));assert.equal(p.reads,0);
    assert(p.diagnostic.strength[0]<=1.25*(p.diagnostic.strength[1]+p.diagnostic.strength[2]));
    assert.equal(p.diagnostic.work.assessments,1);assert.equal(p.diagnostic.work.neighbours,0);
    assert.equal(p.diagnostic.work.supportPairs,0);
}
for(let symmetry=0;symmetry<8;symmetry++)test(`quiet established defense holds without granting combat, symmetry ${symmetry}`,()=>{
    const w=world(symmetry);held(w,plan(w));
});
for(let symmetry=0;symmetry<8;symmetry++)test(`healthy buffered outsiders do not evict stationary defense, symmetry ${symmetry}`,()=>{
    const w=world(symmetry);
    for(const[id,x,y]of [['blade',39,39],['guardR1',42,39]])
        Object.assign(w.o.myCreeps.find(c=>c.id===id),w.project({x,y}));
    held(w,plan(w));
});
for(const kind of ['injury','fatigue','no-move','pressure','second-injured'])
test(`outside ally ${kind} still vetoes quiet defense`,()=>{
    const w=world(),outside=w.o.myCreeps.find(c=>c.id==='blade');
    Object.assign(outside,{x:40,y:42});
    if(kind==='injury')outside.hits--;
    if(kind==='fatigue')outside.fatigue=1;
    if(kind==='no-move'){
        outside.body=outside.body.filter(p=>p.type!=='move');
        outside.hits=outside.hitsMax=outside.body.length*100;
    }
    if(kind==='pressure'){
        w.foe.y=51;
        assert.equal(Math.min(...w.group.map(c=>range(c,w.foe)))-2,8);
        assert.equal(range(outside,w.foe)-2,7);
    }
    if(kind==='second-injured'){
        const second=w.o.myCreeps.find(c=>c.id==='guardR1');
        Object.assign(second,{x:39,y:39});second.hits--;
    }
    const p=plan(w);assert.equal(p.diagnostic.reason,'unfavourable-strength');
    assert.equal(p.state.phase,'cooldown');assert.equal(p.moves.size,0);
});
test('outside margin eight holds, then seven releases without changing the clock',()=>{
    const w=world(),outside=w.o.myCreeps.find(c=>c.id==='blade');
    Object.assign(outside,{x:40,y:42});w.foe.y=52;
    assert.equal(range(outside,w.foe)-2,8);const p=plan(w);held(w,p);
    w.o.tick++;w.foe.y--;
    const q=plan(w,p.state);assert.equal(q.diagnostic.reason,'unfavourable-strength');
    assert.equal(q.state.phase,'cooldown');assert.equal(q.moves.size,0);
});
for(const outside of [false,true])test(`quiet holds do not renew the original defense clock, outside=${outside}`,()=>{
    const w=world();let state=w.state,holds=0;
    if(outside)Object.assign(w.o.myCreeps.find(c=>c.id==='blade'),{x:39,y:39});
    for(;w.o.tick<=126;w.o.tick++){
        const p=plan(w,state);
        if(w.o.tick<126){held(w,p);holds++;state=p.state;}else assert.equal(p.state.phase,'cooldown');
    }
    assert.equal(holds,21);
});
for(const mode of ['travel','contest'])test(`quiet defense releases at margin seven from ${mode}`,()=>{
    const w=world();w.state.mode=mode;Object.assign(w.foe,{x:40,y:51});
    assert.equal(Math.min(...w.group.map(c=>range(c,w.foe)))-2,8);const p=plan(w);held(w,p);
    w.o.tick++;w.foe.y--;const q=plan(w,p.state);
    assert.equal(q.diagnostic.reason,'unfavourable-strength');assert.equal(q.state.phase,'cooldown');
    assert.equal(q.moves.size,0);
});
for(const kind of ['injury','fatigue','support','outside-support','remote','ownership','travel','mixed','melee','nearby-ranged'])
test(`quiet defense does not bypass ${kind}`,()=>{
    const w=world();
    if(kind==='injury')w.group[1].hits=1;
    if(kind==='fatigue')w.group[0].fatigue=1;
    if(kind==='support'){Object.assign(w.group[0],{x:37,y:37});Object.assign(w.group[1],{x:43,y:43});}
    if(kind==='outside-support')Object.assign(w.o.myCreeps.find(c=>c.id==='blade'),{x:39,y:39,hits:1599});
    if(kind==='remote')w.group[0].x=35;
    if(kind==='ownership')w.flag.my=false;
    if(kind==='travel'){w.state.defenseStarted=null;w.state.started=100;}
    if(kind==='mixed')w.state.localMixed=true;
    if(kind==='melee')w.state.localMelee=true;
    if(kind==='nearby-ranged')Object.assign(w.o.enemies.find(c=>c.id==='foe1'),{x:40,y:52});
    const p=plan(w);assert.notEqual(p.diagnostic.reason,'quiet-defense');assert.equal(p.state.phase,'cooldown');
});
test('enemy healer strength remains counted; quiet waiting still cannot cross pressure',()=>{
    const w=world(),healer=w.o.enemies.find(c=>c.id==='foe0');Object.assign(healer,{x:41,y:54});
    const p=plan(w);held(w,p);assert(p.diagnostic.strength[2]>0);
    w.o.tick++;w.foe.y=50;assert.equal(plan(w,p.state).diagnostic.reason,'unfavourable-strength');
});
test('fresh admission cannot borrow the quiet-defense exception',()=>{
    const w=world();const p=plan(w,null);assert.notEqual(p.diagnostic.reason,'quiet-defense');
});
