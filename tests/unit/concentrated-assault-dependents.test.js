// Supplied injuries, not native damage or a battle simulation.
import test from 'node:test';
import assert from 'node:assert/strict';
import {world} from '../fixtures/concentrated-assault-world.js';
import {planConcentratedAssault} from '../../src/strategy/concentrated-assault.js';
import {planFlagRaid} from '../../src/strategy/flag-raid.js';
import {TestCostMatrix} from '../fixtures/arena-cost-matrix.js';
const range=(a,b)=>Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y));
const outsider=(w,role)=>w.o.myCreeps.find(c=>!w.group.includes(c)&&(role==='scout'
    ?c.body.every(p=>p.type==='move'):c.body.some(p=>p.type==='heal')));
function injure(c){const p=c.body.find(p=>p.type==='move'&&p.hits>0);p.hits-=50;c.hits-=50;}
const plan=(w,s=null)=>planConcentratedAssault(w.o,s,{read:w.read});
for(const role of ['scout','healer'])for(const distance of [1,3])test(`injured outside ${role} at range ${distance} excludes its healer from assault admission`,()=>{
    const w=world(),c=outsider(w,role);Object.assign(c,{x:30-distance,y:40});injure(c);
    const p=plan(w);assert.equal(p.state.phase,'finished');assert.equal(p.state.reason,'no-concentration');assert.equal(p.moves.size,0);
});
for(const [name,distance,injured,alive]of [
    ['healthy adjacent scout',1,false,true],['injured out-of-range scout',4,true,true],['dead adjacent scout',1,true,false],
])test(`${name} does not veto an otherwise eligible assault`,()=>{
    const w=world(),c=outsider(w,'scout');Object.assign(c,{x:30-distance,y:40});if(injured)injure(c);if(!alive)c.hits=0;
    assert.equal(plan(w).state.phase,'active');
});
const context={compatible:true,localGroup:true,groupTravelDetour:true,concentratedAssault:true,
    terrainAt:()=>0,CostMatrix:TestCostMatrix,search:()=>({path:[],incomplete:true,ops:0})};
test('injury of an outside scout during contact triggers owned withdrawal and holds the healer',()=>{
    const w=world(),c=outsider(w,'scout');Object.assign(c,{x:47,y:37});w.o.tick=1;
    let p=planFlagRaid(w.o,null,context);w.o.tick++;p=planFlagRaid(w.o,p.state,context);
    for(let i=0;i<40&&!p.meleeFocus?.participants.every(c=>range(c,p.meleeFocus.target)<=1);i++){
        // Only selected group arrivals succeed. Others remain observed holds.
        for(const id of p.state.assault.ids){const q=p.moves.get(id);if(q)Object.assign(w.o.myCreeps.find(c=>c.id===id),q);}
        w.o.tick++;p=planFlagRaid(w.o,p.state,context);assert.equal(p.state.assault?.phase,'active');
    }
    assert(p.meleeFocus?.participants.every(c=>range(c,p.meleeFocus.target)<=1));
    const h=w.o.myCreeps.find(c=>c.id===p.state.assault.ids[0]);assert(range(c,h)<=3);
    w.o.tick++;injure(c);const q=planFlagRaid(w.o,p.state,context);
    assert.equal(q.state.assault.phase,'withdraw');assert.equal(q.state.assault.reason,'capability-or-support');
    assert.equal(q.moves.size,14);assert.equal(q.moves.get(h.id),null);assert.equal(q.meleeFocus,undefined);
    for(const frame of q.state.assault.frame)assert.deepEqual(q.moves.get(frame.id),frame.next);
});
test('healed outside scout can allow a later fresh admission without consuming an attempt',()=>{
    const w=world(),c=outsider(w,'scout');Object.assign(c,{x:29,y:40});injure(c);w.o.tick=1;
    let p=planFlagRaid(w.o,null,context);w.o.tick++;p=planFlagRaid(w.o,p.state,context);
    assert.equal(p.state.assault,undefined);
    c.body.forEach(p=>p.hits=100);c.hits=c.hitsMax;w.o.tick++;p=planFlagRaid(w.o,p.state,context);
    assert.equal(p.state.assault.phase,'active');assert.equal(p.state.assault.started,w.o.tick);
});
