// Generated geometry and supplied movement only; no damage or capture model.
import test from 'node:test';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {world} from '../fixtures/concentrated-assault-world.js';
const {planConcentratedAssault,validAssaultState,assaultLimits}=await import(process.env.PAG_ASSAULT_CONTACT_BASELINE
    ?pathToFileURL(process.env.PAG_ASSAULT_CONTACT_BASELINE):new URL('../../src/strategy/concentrated-assault.js',import.meta.url));
const range=(a,b)=>Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y));
const cell=p=>`${p.x},${p.y}`;
const manhattan=(a,b)=>Math.abs(a.x-b.x)+Math.abs(a.y-b.y);
function scene(symmetry=0){
    const w=world(symmetry);
    [[30,40],[29,40],[31,40],[30,41],[30,39]].forEach(([x,y],i)=>Object.assign(w.group[i],w.project({x,y})));
    w.o.enemies.forEach((c,i)=>Object.assign(c,w.project({x:90+i%4,y:90+Math.floor(i/4)})));
    Object.assign(w.goal,w.project({x:44,y:54}));
    ['foe3','foe1','foe2','foe0'].forEach((id,i)=>Object.assign(w.o.enemies.find(c=>c.id===id),w.project({x:44+i%2,y:54+Math.floor(i/2)})));
    return w;
}
function plan(w,previous=null){
    const before=JSON.stringify(w.o),p=planConcentratedAssault(w.o,previous,{read:w.read});
    assert.equal(JSON.stringify(w.o),before);
    for(const[k,limit]of Object.entries(assaultLimits))if(k in p.work)assert(p.work[k]<=limit,k);
    if(p.state.phase!=='finished')assert(validAssaultState(p.state,w.o.tick,w.o.myCreeps.map(c=>c.id),w.o.flags));
    const destinations=[...p.moves.values()].filter(Boolean);assert.equal(new Set(destinations.map(cell)).size,destinations.length);
    for(const[id,q]of p.moves)if(q){assert.equal(w.read(q),0);assert.equal(range(w.o.myCreeps.find(c=>c.id===id),q),1);assert(!w.o.creeps.some(c=>cell(c)===cell(q)));}
    if(p.state.phase==='active')for(let mask=0;mask<32;mask++){
        const points=w.group.map((c,i)=>mask&(1<<i)?p.moves.get(c.id)??c:c);
        assert(points.slice(1).every(c=>range(c,points[0])<=3),'support in every independent move/stay outcome');
    }
    return p;
}
function arrive(w,p,mask=31){
    w.group.forEach((c,i)=>{const q=p.moves.get(c.id);if(q&&mask&(1<<i))Object.assign(c,q);});w.o.tick++;
}
// Construct a valid already-admitted observation to isolate the contact decision.
function contactScene(){
    const w=scene(),p=plan(w);
    [[41,51],[43,53],[44,53],[43,54],[44,52]].forEach(([x,y],i)=>Object.assign(w.group[i],{x,y}));
    p.state.frame=w.group.map(c=>({id:c.id,x:c.x,y:c.y,next:null}));w.o.tick++;
    return {w,previous:p.state};
}
for(let symmetry=0;symmetry<8;symmetry++)test(`diagonal support alignment admits four observed melee contacts orientation=${symmetry}`,()=>{
    const w=scene(symmetry),seen=new Set();let previous=null,firstFour=null,alignment=0;
    for(let step=0;step<48;step++){
        const p=plan(w,previous);assert.equal(p.state.phase,'active');previous=p.state;
        const focus=p.focus.target,contact=w.group.slice(1).filter(c=>range(c,focus)<=1).length;
        if(contact===4)firstFour??=step;
        const next=p.moves.get(w.group[0].id);
        if(next&&range(w.group[0],focus)===3){
            alignment++;assert(contact<4);assert.equal(range(next,focus),3);
            assert(manhattan(next,focus)<manhattan(w.group[0],focus));
        }
        if([...p.moves.values()].some(Boolean)){
            const key=w.group.map(cell).join(';');assert(!seen.has(key),'no cycle under stationary generated opponents');seen.add(key);
        }
        arrive(w,p);
    }
    assert(alignment>0);assert(firstFour!==null&&firstFour<48);
    assert.equal(plan(w,previous).state.reason,'deadline');
});
test('all partial alignment arrivals preserve support and permit the fourth contact on continuation',()=>{
    for(let mask=0;mask<32;mask++){
        const {w,previous}=contactScene();let p=plan(w,previous);assert(p.moves.get(w.group[0].id));
        const started=p.state.started;arrive(w,p,mask);p=plan(w,p.state);
        assert.equal(p.state.phase,'active');assert.equal(p.state.started,started);
        for(let i=0;i<5;i++){arrive(w,p);p=plan(w,p.state);}
        assert(w.group.slice(1).every(c=>range(c,p.focus.target)<=1));
    }
});
test('failed alignment retries observed geometry without renewing the deadline',()=>{
    const {w,previous}=contactScene();let p=plan(w,previous);const first=p.moves.get(w.group[0].id);assert(first);
    while(w.o.tick<p.state.started+48){
        arrive(w,p,0);const started=p.state.started;p=plan(w,p.state);
        if(w.o.tick===started+48){assert.equal(p.state.reason,'deadline');assert.equal(p.phase,'withdraw');break;}
        assert.deepEqual(p.moves.get(w.group[0].id),first);assert.equal(p.state.started,started);
    }
});
for(const condition of ['wall','swamp','occupied','fatigue'])test(`contact alignment respects ${condition}`,()=>{
    const {w,previous}=contactScene(),destination={x:42,y:51};
    w.read=q=>cell(q)===cell(destination)?0:1;
    if(condition==='wall'||condition==='swamp')w.read=()=>condition==='wall'?1:2;
    if(condition==='occupied')Object.assign(w.o.myCreeps.find(c=>!c.body.some(b=>['attack','ranged_attack','heal'].includes(b.type))),destination);
    if(condition==='fatigue')w.group[0].fatigue=1;
    const p=plan(w,previous);assert.equal(p.state.phase,'active');assert.equal(p.moves.get(w.group[0].id),null);
});
test('completed four-melee contact leaves the healer in place',()=>{
    const {w,previous}=contactScene();
    [[42,51],[43,53],[44,53],[43,54],[45,53]].forEach(([x,y],i)=>Object.assign(w.group[i],{x,y}));
    previous.frame=w.group.map(c=>({id:c.id,x:c.x,y:c.y,next:null}));
    const p=plan(w,previous);assert(w.group.slice(1).every(c=>range(c,p.focus.target)<=1));
    assert.equal(p.moves.get(w.group[0].id),null);
});
test('new alignment cannot increase the healer conservative ranged exposure',()=>{
    const {w,previous}=contactScene(),destination={x:42,y:51};
    w.read=q=>cell(q)===cell(destination)?0:1;
    const enemy=w.o.enemies.find(c=>c.id==='foe4');Object.assign(enemy,{x:46,y:51});
    enemy.body=[{type:'ranged_attack',hits:100},{type:'move',hits:100}];
    const p=plan(w,previous);assert.equal(p.state.phase,'active');assert.equal(p.moves.get(w.group[0].id),null);
});
test('new alignment cannot enter a mobile enemy melee envelope',()=>{
    const {w,previous}=contactScene(),destination={x:42,y:51};
    w.read=q=>cell(q)===cell(destination)?0:1;
    const enemy=w.o.enemies.find(c=>c.id==='foe4');Object.assign(enemy,{x:44,y:51});
    enemy.body=[{type:'attack',hits:100},{type:'move',hits:100}];
    const p=plan(w,previous);assert.equal(p.state.phase,'active');assert.equal(p.moves.get(w.group[0].id),null);
});
for(const injury of [false,true])test(`alignment preserves existing injured direct-heal access injured=${injury}`,()=>{
    const {w,previous}=contactScene(),destination={x:42,y:51},rear=w.group[4];
    Object.assign(rear,{x:40,y:51});if(injury)rear.hits--;
    previous.frame=w.group.map(c=>({id:c.id,x:c.x,y:c.y,next:null}));
    w.read=q=>cell(q)===cell(destination)?0:1;
    const p=plan(w,previous);assert.equal(p.state.phase,'active');
    assert.equal(!!p.moves.get(w.group[0].id),!injury);
});
