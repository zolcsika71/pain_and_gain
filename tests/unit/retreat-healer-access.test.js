// Invented terrain and supplied displacement; no damage, heal or replay model.
import test from 'node:test';
import assert from 'node:assert/strict';
import {baseline, healerTie} from '../fixtures/retreat-healer-candidate.js';
import {presetFixture} from '../fixtures/secondary-generated-world.js';
import {TestCostMatrix} from '../fixtures/arena-cost-matrix.js';
import {flagRaidLimits} from '../../src/strategy/flag-raid.js';

const range = (a,b) => Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y));
const cell = p => `${p.x},${p.y}`;
function transform(p, n) {
    if(n&1)p.x=99-p.x;
    if(n&2)p.y=99-p.y;
    if(n&4)[p.x,p.y]=[p.y,p.x];
    return p;
}
function world(n=0, actorId='blade') {
    const w=presetFixture();w.tick=1;
    w.flags.forEach(f=>{f.my=true;});
    w.myCreeps.forEach((c,i)=>Object.assign(c,{x:10+i%4,y:75+Math.floor(i/4),fatigue:1}));
    const actor=w.myCreeps.find(c=>c.id===actorId), healer=w.myCreeps.find(c=>c.id==='medic');
    Object.assign(actor,{x:40,y:50,fatigue:0});Object.assign(healer,{x:37,y:53});
    // A stationary healer remains able to heal: fatigue is not a HEAL gate.
    const enemy=w.enemies.find(c=>c.body.some(p=>p.type==='attack'));
    Object.assign(enemy,{x:46,y:50});w.enemies=[enemy];
    w.creeps=[...w.myCreeps,...w.enemies];
    for(const p of [...w.creeps,...w.flags])transform(p,n);
    return {w,actor,healer,enemy};
}
function check(policy, setup, previous=null, terrain=()=>0) {
    const {w,enemy}=setup, before=JSON.stringify([w,previous]);
    const r=policy(w,previous,{compatible:true,CostMatrix:TestCostMatrix,terrainAt:terrain,
        search:()=>assert.fail('owned flags must not request a route')});
    assert.equal(JSON.stringify([w,previous]),before);
    assert.equal(r.state.phase,'active');
    assert.equal(r.diagnostic.work.queries,0);
    for(const [k,cap]of Object.entries(flagRaidLimits))
        if(k in r.diagnostic.work)assert(r.diagnostic.work[k]<=cap,k);
    const steps=[...r.moves].filter(([,p])=>p);
    assert.equal(new Set(steps.map(([,p])=>cell(p))).size,steps.length);
    for(const [id,p]of steps){
        const c=w.myCreeps.find(c=>c.id===id);
        assert.equal(range(c,p),1);assert.equal(c.fatigue,0);
        assert(p.x>=0&&p.x<100&&p.y>=0&&p.y<100);
        assert.equal(terrain(p),0);assert(!w.creeps.some(c=>cell(c)===cell(p)));
        assert(range(p,enemy)>=range(c,enemy),'never worsen minimum reach');
    }
    return r;
}
function pair(s, terrain) {
    const a=check(baseline,s,null,terrain),b=check(healerTie,s,null,terrain);
    // Extra candidate distance comparisons are not part of these original
    // counters. Equality is not a claim of equal total work or Arena CPU.
    assert.deepEqual(b.diagnostic.work,a.diagnostic.work);
    return [a,b];
}
for(let n=0;n<8;n++)test(`exact escape tie prefers healer access, symmetry ${n}`,()=>{
    const s=world(n),[a,b]=pair(s), pa=a.moves.get(s.actor.id),pb=b.moves.get(s.actor.id);
    assert.equal(range(pa,s.enemy),range(pb,s.enemy));
    assert(range(pb,s.healer)<=range(pa,s.healer));
    assert.equal(range(pb,s.healer),2);
    assert(range(s.actor,s.healer)<=3);
    if(n===0){assert.equal(range(pa,s.healer),4);assert.deepEqual(pb,{x:39,y:51});}
});

for(const role of ['scout1','medic'])test(`${role} keeps ordinary escape selection`,()=>{
    const s=world(0,role);if(role==='scout1')s.enemy.x=44;
    const [a,b]=pair(s);assert.deepEqual([...b.moves],[...a.moves]);
});
for(const invalid of ['injured','no-heal'])test(`${invalid} healer is not a preferred anchor`,()=>{
    const s=world();
    // Other healers are deliberately below the candidate's health threshold.
    s.w.myCreeps.filter(c=>c.body.some(p=>p.type==='heal')).forEach(c=>{c.hits=1;});
    if(invalid==='no-heal'){
        s.healer.hits=s.healer.hitsMax;
        s.healer.body.filter(p=>p.type==='heal').forEach(p=>{p.hits=0;});
    }
    const [a,b]=pair(s);assert.deepEqual([...b.moves],[...a.moves]);
});
test('urgent separation outranks a nearer healer',()=>{
    const s=world();s.enemy.x=42;Object.assign(s.healer,{x:45,y:50});
    const [a,b]=pair(s), p=b.moves.get(s.actor.id);
    assert.equal(range(p,s.enemy),3);assert.equal(range(p,s.healer),6);
    assert.equal(range(a.moves.get(s.actor.id),s.enemy),3);
});
test('occupied preferred destination stays forbidden',()=>{
    const s=world();Object.assign(s.w.myCreeps.find(c=>c.id==='bow1'),{x:39,y:51});
    const [,b]=pair(s);assert.notDeepEqual(b.moves.get(s.actor.id),{x:39,y:51});
});
test('walls and swamps block healer-directed steps',()=>{
    const s=world();const terrain=p=>p.x===39&&p.y===51?1:p.x===39&&p.y===50?2:0;
    const [a,b]=pair(s,terrain);assert.deepEqual(b.moves.get(s.actor.id),a.moves.get(s.actor.id));
});
test('blocked exits retain an owned hold',()=>{
    const s=world();const [,b]=pair(s,p=>range(p,s.actor)===1?1:0);
    assert(b.moves.has(s.actor.id));assert.equal(b.moves.get(s.actor.id),null);
});
test('buffered boundary progress remains ahead of healer proximity',()=>{
    const s=world();Object.assign(s.actor,{x:5,y:40});Object.assign(s.enemy,{x:11,y:40});
    Object.assign(s.healer,{x:1,y:35});
    const [a,b]=pair(s);assert.equal(b.moves.get(s.actor.id).x,a.moves.get(s.actor.id).x);
    assert.deepEqual(b.moves.get(s.actor.id),{x:5,y:41});
});
test('nondisplacement and duplicate observations preserve the existing lifecycle',()=>{
    const s=world(), first=check(healerTie,s);s.w.tick=2;
    const second=check(healerTie,s,first.state),duplicate=check(healerTie,s,second.state);
    assert([...duplicate.moves.values()].every(p=>p===null));
    assert.deepEqual(second.moves.get(s.actor.id),first.moves.get(s.actor.id));
});
test('a wall corridor forces increasing healer distance under either selector',()=>{
    const run=policy=>{
        const s=world();Object.assign(s.healer,{x:45,y:50});
        const terrain=p=>p.y===50?0:1, gaps=[];let previous=null;
        for(let t=0;t<4;t++){
            const r=check(policy,s,previous,terrain),p=r.moves.get(s.actor.id);
            assert(p);Object.assign(s.actor,p);gaps.push(range(s.actor,s.healer));
            previous=r.state;s.w.tick++;
        }
        return gaps;
    };
    assert.deepEqual(run(baseline),[6,7,8,9]);
    assert.deepEqual(run(healerTie),[6,7,8,9]);
});
test('closer geometric distance does not establish healer reach through a wall',()=>{
    const s=world();Object.assign(s.healer,{x:35,y:55});
    // An impermeable horizontal strip separates the actor and healer.
    const [,b]=pair(s,p=>p.y===53?1:0);
    assert.deepEqual(b.moves.get(s.actor.id),{x:39,y:51});
    assert(range(b.moves.get(s.actor.id),s.healer)>3);
    assert.equal(s.healer.y>53,true);assert.equal(b.moves.get(s.actor.id).y<53,true);
});
test('an independently departing healer can still lose support if the fighter stays',()=>{
    const s=world();s.healer.fatigue=0;
    const r=check(healerTie,s),p=r.moves.get(s.healer.id);
    assert(p);assert(range(s.actor,s.healer)<=3);
    assert(range(s.actor,p)>3,'healer moves and fighter stays: no support certificate');
});
test('two escaping fighters preserve unique reservations',()=>{
    const s=world();Object.assign(s.w.myCreeps.find(c=>c.id==='bow1'),{x:40,y:51,fatigue:0});
    const r=check(healerTie,s);
    assert(r.moves.get('blade'));assert(r.moves.get('bow1'));
    assert.notEqual(cell(r.moves.get('blade')),cell(r.moves.get('bow1')));
});
