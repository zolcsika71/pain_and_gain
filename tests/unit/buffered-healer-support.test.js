// Invented rosters/terrain only. No retained input, reader, engine or combat model.
import test from 'node:test';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {presetFixture} from '../fixtures/secondary-generated-world.js';
import {TestCostMatrix} from '../fixtures/arena-cost-matrix.js';
const source=process.env.PAG_BUFFERED_HEALER_SOURCE
    ?pathToFileURL(process.env.PAG_BUFFERED_HEALER_SOURCE)
    :new URL('../../src/strategy/flag-raid.js',import.meta.url);
const {planFlagRaid,flagRaidLimits}=await import(source);
const range=(a,b)=>Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y));
const point=c=>({x:c.x,y:c.y}),cell=c=>`${c.x},${c.y}`;
const has=(c,k)=>c.body.some(p=>p.type===k&&p.hits>0);
const needs=c=>has(c,'attack')||has(c,'ranged_attack')||c.hits<c.hitsMax;
function scene({mirror=0}={}){
    const o=presetFixture();o.tick=1;
    const actor=id=>o.myCreeps.find(c=>c.id===id);
    o.myCreeps.forEach((c,i)=>Object.assign(c,{x:10+i%4,y:70+Math.floor(i/4)}));
    Object.assign(actor('medic'),{x:81,y:20});
    Object.assign(actor('blade'),{x:78,y:21});
    Object.assign(actor('guardM0'),{x:78,y:18});
    o.enemies.forEach((c,i)=>Object.assign(c,{x:90+i%4,y:88+Math.floor(i/4)}));
    const enemy=o.enemies.find(c=>has(c,'ranged_attack'));
    Object.assign(enemy,{x:90,y:9});
    o.flags.forEach(f=>f.my=true);
    const project=p=>({x:mirror&1?99-p.x:p.x,y:mirror&2?99-p.y:p.y});
    const walls=new Set([{x:79,y:22},{x:80,y:22}].map(p=>cell(project(p))));
    for(const c of [...o.myCreeps,...o.enemies,...o.flags])Object.assign(c,project(c));
    o.creeps=[...o.myCreeps,...o.enemies];
    const terrainAt=p=>walls.has(cell(p))?1:0;
    const context={compatible:true,localGroup:true,groupTravelDetour:true,concentratedAssault:false,
        CostMatrix:TestCostMatrix,search:()=>({path:[],incomplete:true,ops:0}),terrainAt};
    const margin=p=>Math.min(...o.enemies.filter(c=>has(c,'attack')||has(c,'ranged_attack')).map(c=>
        range(p,c)-(has(c,'ranged_attack')?3:1)-(has(c,'move')?1:0)));
    return {o,actor,enemy,context,margin,walls,project};
}
function plan(w,previous=null){
    const before=JSON.stringify({o:w.o,previous});
    const p=planFlagRaid(w.o,previous,w.context);
    assert.equal(JSON.stringify({o:w.o,previous}),before,'planner mutated caller data');
    assert.equal(p.state.phase,'active',p.state.reason);assert.equal(p.moves.size,14);
    const occupied=new Set(w.o.creeps.map(cell)),destinations=new Set();
    for(const[id,q]of p.moves)if(q){
        const c=w.actor(id);assert.equal(range(c,q),1);assert.equal(w.context.terrainAt(q),0);
        assert(!occupied.has(cell(q)));assert(!destinations.has(cell(q)));destinations.add(cell(q));
        assert.equal(c.fatigue,0);assert(has(c,'move'));
    }
    const caps={...flagRaidLimits,ops:flagRaidLimits.queries*flagRaidLimits.maxOps};
    for(const[k,n]of Object.entries(p.diagnostic.work))assert(Number.isInteger(n)&&n>=0&&n<=caps[k],k);
    return p;
}
function support(w,p){
    const healers=w.o.myCreeps.filter(c=>has(c,'heal'));
    for(const c of w.o.myCreeps.filter(needs)){
        if(!healers.some(h=>range(c,h)<=3))continue;
        if(p.diagnostic.evadingMask&(1<<w.o.creeps.indexOf(c)))continue;
        for(const q of [c,p.moves.get(c.id)??c])assert(healers.some(h=>
            range(q,h)<=3&&range(q,p.moves.get(h.id)??h)<=3),'independent support lost for '+c.id);
    }
}
function progress(w,p){
    const q=p.moves.get('medic');assert(q,'expected an actual buffered escape step');
    assert.equal(w.margin(w.actor('medic')),7);assert(w.margin(q)>=8,'must preserve original escape separation');
    support(w,p);return q;
}
for(let mirror=0;mirror<4;mirror++)test(`buffered healer preserves both held weapons without sacrificing escape margin mirror=${mirror}`,()=>{
    const w=scene({mirror}),p=plan(w);progress(w,p);
    assert.equal(p.moves.get('blade'),null);assert.equal(p.moves.get('guardM0'),null);
    assert.notDeepEqual(p.moves.get('medic'),w.project({x:82,y:21}));
});
test('occupied preferred support cell keeps a different progressing supported step',()=>{
    const w=scene();Object.assign(w.actor('scout1'),{x:81,y:21});
    const p=plan(w);progress(w,p);assert.notDeepEqual(p.moves.get('medic'),{x:81,y:21});
});
test('no equally separated supported step retains the original escape',()=>{
    const w=scene();w.walls.add('80,21');w.walls.add('81,21');
    assert.deepEqual(plan(w).moves.get('medic'),{x:82,y:21});
});
test('urgent healer keeps original separation-first escape freedom',()=>{
    const w=scene();Object.assign(w.enemy,{x:84,y:20});
    const p=plan(w),q=p.moves.get('medic');assert(w.margin(w.actor('medic'))<3);assert(q);
    assert(w.margin(q)>=w.margin(w.actor('medic')));assert.deepEqual(q,{x:80,y:19});
});
test('fatigued healer holds without a fabricated step',()=>{
    const w=scene();w.actor('medic').fatigue=1;const p=plan(w);
    assert.equal(p.moves.get('medic'),null);support(w,p);
});
test('below eighty percent health retains the original escape',()=>{
    const w=scene(),h=w.actor('medic');h.hits=948;h.body.forEach(p=>p.hits=79);
    assert.deepEqual(plan(w).moves.get('medic'),{x:82,y:21});
});
test('failed healer arrival remains unobserved and retries a supported step',()=>{
    const w=scene(),p=plan(w),positions=w.o.myCreeps.map(point);progress(w,p);
    w.o.tick++;const q=plan(w,p.state);assert.deepEqual(w.o.myCreeps.map(point),positions);
    progress(w,q);assert.deepEqual(q.moves.get('medic'),p.moves.get('medic'));
});
test('observed healer arrival releases buffered evasion without inventing further movement',()=>{
    const w=scene(),p=plan(w);Object.assign(w.actor('medic'),progress(w,p));
    w.o.tick++;const q=plan(w,p.state);assert.equal(q.moves.get('medic'),null);support(w,q);
});
test('existing inward edge admission remains bounded and supported',()=>{
    const w=scene();for(const id of ['medic','blade','guardM0'])w.actor(id).x+=15;
    w.walls.clear();w.walls.add('94,22');w.walls.add('95,22');
    const p=plan(w),q=p.moves.get('medic');assert(q);assert(q.x<=95,'retain inward edge progress');
    assert(w.margin(q)>=w.margin(w.actor('medic')));support(w,p);
});
test('another healer reservation remains unique and provides both arrival outcomes',()=>{
    const w=scene();Object.assign(w.actor('guardH1'),{x:80,y:20});const p=plan(w);
    const other=p.moves.get('guardH1');assert(other,'control must exercise another actual reservation');
    assert.notDeepEqual(p.moves.get('medic'),other);support(w,p);
});
test('an injured ally processed after the healer forbids a false direct-heal certificate',()=>{
    const w=scene(),c=w.actor('blade');Object.assign(c,{x:82,y:20});c.hits--;c.body[0].hits--;
    const p=plan(w),next=p.moves.get(c.id);assert(next,'control must exercise the later ally proposal');
    assert(range(next,w.actor('medic'))>1,'current healer cannot cover both ally endpoints directly');
    assert.deepEqual(p.moves.get('medic'),{x:82,y:21},'retain original escape when the direct band has no certificate');
});
test('supported pair ownership keeps its independent arrival certificate',()=>{
    const w=scene();Object.assign(w.actor('guardM0'),{x:15,y:60});
    Object.assign(w.actor('blade'),{x:79,y:20});const p=plan(w);
    assert.equal(p.diagnostic.pairEscape.reason,'supported');
    const h=w.actor('medic'),c=w.actor('blade');
    for(const hp of [h,p.moves.get(h.id)??h])for(const cp of [c,p.moves.get(c.id)??c])assert(range(hp,cp)<=3);
});
