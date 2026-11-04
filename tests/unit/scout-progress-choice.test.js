// Invented flags/pressure and supplied legal positions; no engine or replay.
import test from 'node:test';
import assert from 'node:assert/strict';
import {presetFixture} from '../fixtures/secondary-generated-world.js';
import {TestCostMatrix} from '../fixtures/arena-cost-matrix.js';
const url=process.env.PAG_PROGRESS_CHOICE_MODULE??new URL('../../src/strategy/flag-raid.js',import.meta.url).href;
const {planFlagRaid,flagRaidLimits}=await import(url);
const pos=p=>({x:p.x,y:p.y}),key=p=>`${p.x},${p.y}`;
const gap=(a,b)=>Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y));
const has=(c,k)=>c.body.some(p=>p.type===k&&p.hits>0);
const margin=(w,p)=>Math.min(...w.o.enemies.filter(e=>has(e,'attack')||has(e,'ranged_attack'))
    .map(e=>gap(p,e)-(has(e,'ranged_attack')?3:1)-(has(e,'move')?1:0)));
function world(symmetry=0) {
    const o=presetFixture();o.tick=1;
    // Supplied fatigue isolates this decision, not native opening dynamics.
    o.myCreeps.forEach((c,i)=>Object.assign(c,{x:70+i%4,y:70+Math.floor(i/4),fatigue:1}));
    const scout=o.myCreeps.find(c=>c.id==='scout1');Object.assign(scout,{x:14,y:14,fatigue:0});
    o.flags.forEach(f=>{f.my=true;});
    const boundary=o.flags.find(f=>f.id==='east'),progress=o.flags.find(f=>f.id==='north');
    Object.assign(boundary,{x:19,y:19,my:false});Object.assign(progress,{x:14,y:24,my:false});
    const enemy=o.enemies[1];Object.assign(enemy,{x:26,y:19});o.enemies=[enemy];
    const transform=p=>{let{x,y}=p;if(symmetry&1)[x,y]=[y,x];if(symmetry&2)x=99-x;if(symmetry&4)y=99-y;return{x,y};};
    for(const p of [...o.myCreeps,...o.enemies,...o.flags])Object.assign(p,transform(p));o.creeps=[...o.myCreeps,...o.enemies];
    const w={o,scout,enemy,boundary,progress,transform,calls:[]};
    w.context={compatible:true,CostMatrix:TestCostMatrix,terrainAt:()=>0,search:(from,goal,{costMatrix,maxOps})=>{
        w.calls.push({id:from.id,goal:pos(goal.pos),range:goal.range});assert.equal(maxOps,1000);
        const path=[];let p=pos(from);
        while(gap(p,goal.pos)>goal.range) {
            p={x:p.x+Math.sign(goal.pos.x-p.x),y:p.y+Math.sign(goal.pos.y-p.y)};
            if(costMatrix.get(p.x,p.y)===255)return{path:[],incomplete:true,ops:1};
            path.push(p);assert(path.length<=20);
        }
        return{path,incomplete:false,ops:path.length};
    }};
    return w;
}
function plan(w,previous=null) {
    const input=JSON.stringify([w.o,previous]),p=planFlagRaid(w.o,previous,w.context);
    assert.equal(JSON.stringify([w.o,previous]),input);assert.equal(p.state.phase,'active');
    for(const[k,n]of Object.entries(p.diagnostic.work))assert(n<=(k==='ops'?2000:flagRaidLimits[k]),k);
    const steps=[...p.moves.values()].filter(Boolean);assert.equal(new Set(steps.map(key)).size,steps.length);
    for(const[id,q]of p.moves)if(q) {
        assert.equal(gap(w.o.myCreeps.find(c=>c.id===id),q),1);
        assert(!w.o.creeps.some(c=>c.hits>0&&key(c)===key(q)));
        if(id===w.scout.id&&p.diagnostic.prepositioningMask)assert(margin(w,q)>=8);
    }
    return p;
}
for(let symmetry=0;symmetry<8;symmetry++)test(`boundary target yields to a progressing approach, symmetry=${symmetry}`,t=>{
    const w=world(symmetry),p=plan(w);
    if(!symmetry)t.diagnostic(JSON.stringify({targets:p.diagnostic.targets,calls:w.calls,step:p.moves.get(w.scout.id)}));
    assert(p.moves.get(w.scout.id));assert.equal(p.state.assignments[0].targetId,'north');
    assert.equal(w.calls.length,1);assert.deepEqual(w.calls[0].goal,pos(w.progress));assert.equal(w.calls[0].range,2);
    assert(p.diagnostic.prepositioningMask&(1<<w.o.creeps.indexOf(w.scout)));assert.equal(p.state.blocked.length,0);
});
for(let symmetry=0;symmetry<8;symmetry++)test(`retained approach yields only when it reaches its boundary, symmetry=${symmetry}`,()=>{
    const w=world(symmetry);Object.assign(w.scout,w.transform({x:12,y:12}));
    let p=plan(w);assert.equal(p.state.assignments[0].targetId,'east');
    for(let tick=2;tick<=3;tick++) {
        Object.assign(w.scout,p.moves.get(w.scout.id));w.o.tick=tick;w.calls=[];p=plan(w,p.state);
    }
    assert.equal(p.state.assignments[0]?.targetId,'north');assert(p.moves.get(w.scout.id));assert.equal(w.calls.length,1);
});
test('a retained progressing approach stays assigned despite a newly nearer boundary flag',()=>{
    const w=world();w.boundary.my=true;const first=plan(w);assert.equal(first.state.assignments[0].targetId,'north');
    Object.assign(w.scout,first.moves.get(w.scout.id));w.boundary.my=false;w.o.tick=2;w.calls=[];
    const p=plan(w,first.state);assert.equal(p.state.assignments[0].targetId,'north');assert.equal(w.calls.length,0);assert(p.moves.get(w.scout.id));
});
test('no progressing alternative retains the existing boundary hold without search/backoff',()=>{
    const w=world();w.progress.my=true;const p=plan(w);
    assert.equal(p.moves.get(w.scout.id),null);assert.equal(w.calls.length,0);assert.equal(p.state.blocked.length,0);
    assert.deepEqual(p.diagnostic.targets,[[w.o.creeps.indexOf(w.scout),w.o.flags.indexOf(w.boundary)]]);
});
test('an admitted capture still takes precedence over approach filtering',()=>{
    const w=world();for(const part of w.enemy.body)if(part.type==='move'){w.enemy.hits-=part.hits;part.hits=0;}
    const p=plan(w);assert.equal(p.state.assignments[0].targetId,'east');assert.equal(w.calls[0].range,0);
    assert.equal(p.diagnostic.prepositioningMask,undefined);
});
test('an occupied progressing alternative remains excluded',()=>{
    const w=world(),c=w.o.myCreeps.find(c=>c.id==='guardM0');Object.assign(c,pos(w.progress));
    const p=plan(w);assert.equal(p.moves.get(w.scout.id),null);assert.equal(w.calls.length,0);
});
test('a threatened progressing alternative remains excluded',()=>{
    const w=world(),e=presetFixture().enemies[2];Object.assign(e,{x:14,y:30});w.o.enemies.push(e);w.o.creeps.push(e);
    const p=plan(w);assert.equal(p.moves.get(w.scout.id),null);assert.equal(w.calls.length,0);
});
test('unavailable progressing route keeps one query and ordinary failure backoff',()=>{
    const w=world();w.context.search=(from,goal)=>{w.calls.push({goal:pos(goal.pos)});return{path:[],incomplete:true,ops:1};};
    const p=plan(w);assert.equal(w.calls.length,1);assert.deepEqual(w.calls[0].goal,pos(w.progress));
    assert.equal(p.moves.get(w.scout.id),null);assert.equal(p.state.blocked[0].targetId,'north');assert.equal(p.state.blocked[0].until,4);
});
for(let symmetry=0;symmetry<8;symmetry++)test(`supplied journey reaches the alternative instead of indefinite boundary holding, symmetry=${symmetry}`,t=>{
    const w=world(symmetry);let previous=null,arrival=null,queries=0;
    for(let tick=1;tick<=12;tick++) {
        w.o.tick=tick;if(key(w.scout)===key(w.progress)){arrival=tick;break;}
        w.calls=[];const p=plan(w,previous);queries+=w.calls.length;
        const q=p.moves.get(w.scout.id);if(q)Object.assign(w.scout,q);previous=p.state;
    }
    t.diagnostic(JSON.stringify({kind:'progress-choice-journey',symmetry,arrival,queries,finalDistance:gap(w.scout,w.progress),native:false}));
    assert.equal(arrival,11);assert.equal(queries,2);assert.equal(w.progress.my,false);
});
for(const armyEvades of [false,true])test(`maximum scout work retains ceilings, armyEvades=${armyEvades}`,t=>{
    const w=world(),other=w.o.myCreeps.find(c=>c.id==='scout2');
    Object.assign(w.scout,{x:12,y:12});Object.assign(other,{x:12,y:11,fatigue:0});
    // Disable group admission to isolate the scout work bound without altering
    // nominal roles or inventing missing actors.
    for(const c of w.o.myCreeps)for(const p of c.body)if(p.type==='heal'){c.hits-=p.hits;p.hits=0;}
    if(armyEvades)w.o.myCreeps.filter(c=>c!==w.scout&&c!==other).forEach((c,i)=>
        Object.assign(c,{x:21+i%3,y:17+Math.floor(i/3),fatigue:0}));
    const places=[[17,14],[17,15],[17,16],[18,14],[18,15],[19,14],[19,15]];
    w.o.flags.forEach((f,i)=>Object.assign(f,{x:places[i][0],y:places[i][1],my:false}));
    w.o.enemies=presetFixture().enemies;
    w.o.enemies.forEach((e,i)=>Object.assign(e,{x:26+i%4,y:19+Math.floor(i/4),hits:5000,hitsMax:5000,
        body:Array.from({length:50},(_,j)=>({type:j%2?'move':'ranged_attack',hits:100}))}));
    w.o.creeps=[...w.o.myCreeps,...w.o.enemies];let p=plan(w);
    for(let tick=2;tick<=3;tick++) {
        for(const[id,q]of p.moves)if(q)Object.assign(w.o.myCreeps.find(c=>c.id===id),q);
        w.o.tick=tick;w.calls=[];p=plan(w,p.state);
    }
    assert.equal(w.calls.length,0);assert.equal(margin(w,w.scout),8);assert.equal(margin(w,other),8);
    assert.equal(p.moves.get(w.scout.id),null);assert.equal(p.moves.get(other.id),null);
    t.diagnostic(JSON.stringify({kind:'maximum-progress-choice-work',armyEvades,work:p.diagnostic.work,nativeCPU:false}));
});
