// Generated controller observations; resource counts are not Arena CPU.
import test from 'node:test';
import assert from 'node:assert/strict';
import {planFlagContest, supportFlagWithdrawal} from '../../src/strategy/flag-raid-contest.js';
import {presetFixture} from '../fixtures/secondary-generated-world.js';

const ids = ['medic', 'bow1', 'bow2', 'guardR2'];
const cell = p => `${p.x},${p.y}`;
const range = (a,b) => Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y));
function scene(shift = 0) {
    const o = presetFixture(); o.tick = 2;
    o.myCreeps.forEach((c,i) => Object.assign(c, {x:5+i%4,y:80+Math.floor(i/4)}));
    ids.forEach((id,i) => Object.assign(o.myCreeps.find(c=>c.id===id), {x:40+i%2,y:34+Math.floor(i/2)}));
    o.flags.forEach(f=>{f.my=true;}); o.flags.find(f=>f.id==='north').my=false;
    o.creeps = [...o.myCreeps,...o.enemies];
    for (const c of o.creeps) {
        while(c.body.length<50)c.body.push({type:'tough',hits:100});
        c.body = [...c.body.slice(shift),...c.body.slice(0,shift)];
        c.hits = c.hitsMax = 5000;
    }
    return o;
}
const context = o => ({read:()=>0,occupied:new Set(o.creeps.map(cell))});
const frame = o => o.creeps.map(({id,x,y})=>({id,x,y}));
function measured(o, run) {
    let arrays = 0; const restore = [];
    for(const c of o.creeps) {
        const original = c.body; restore.push(()=>{c.body=original;});
        c.body = new Proxy(original,{get(target,key,receiver) {
            if(key==='filter')return(...args)=>{arrays++;return Array.prototype.filter.apply(receiver,args);};
            return Reflect.get(target,key,receiver);
        }});
    }
    try{return {result:run(),arrays};}finally{restore.forEach(f=>f());}
}
for(let shift=0;shift<8;shift++)for(const active of [false,true]) {
    test(`role/MOVE checks avoid temporary body arrays, offset=${shift}, active=${active}`,()=>{
        const o=scene(shift), first=planFlagContest(o,null,null,context(o));
        assert.equal(first.state?.phase,'active');
        const previous=active?first.state:null, previousFrame=active?frame(o):null;
        if(active)o.tick++;
        const before=JSON.stringify(o), {result,arrays}=measured(o,()=>planFlagContest(o,previous,previousFrame,context(o)));
        assert.equal(result.state?.phase,'active'); assert.equal(arrays,0);
        assert.deepEqual(result.state.ids,ids); assert.equal(JSON.stringify(o),before);
    });
}
for(const id of ids)for(const kind of ['MOVE lost','role lost','destroyed other weapon','low HP']) {
    test(`active ${id} retains rejection for ${kind}`,()=>{
        const o=scene(), first=planFlagContest(o,null,null,context(o)), c=o.myCreeps.find(c=>c.id===id);
        const role=id==='medic'?'heal':'ranged_attack';
        if(kind==='MOVE lost'||kind==='role lost')for(const p of c.body)if(p.type===(kind==='MOVE lost'?'move':role))p.hits=0;
        if(kind==='destroyed other weapon')c.body.find(p=>p.type==='tough').type=id==='medic'?'attack':'heal';
        if(kind==='destroyed other weapon')c.body.find(p=>p.type===(id==='medic'?'attack':'heal')).hits=0;
        if(kind==='low HP') {
            let remaining=1001;
            for(const p of c.body)if(p.type==='tough'&&remaining){const n=Math.min(p.hits,remaining);p.hits-=n;remaining-=n;}
        }
        c.hits=c.body.reduce((n,p)=>n+p.hits,0);o.tick++;
        const p=planFlagContest(o,first.state,frame(o),context(o));
        assert.equal(p.diagnostic.reason,'capability-or-health');
    });
}
for(const below of [false,true])test(`exact80percent health boundary, below=${below}`,()=>{
    const o=scene(), first=planFlagContest(o,null,null,context(o)), c=o.myCreeps.find(c=>c.id==='medic');
    let remaining=1000+Number(below);
    for(const p of c.body)if(p.type==='tough'&&remaining){const n=Math.min(p.hits,remaining);p.hits-=n;remaining-=n;}
    c.hits=c.body.reduce((n,p)=>n+p.hits,0);o.tick++;
    const p=planFlagContest(o,first.state,frame(o),context(o));
    if(below)assert.equal(p.diagnostic.reason,'capability-or-health');else assert.equal(p.state?.phase,'active');
});
for(let symmetry=0;symmetry<8;symmetry++)test(`supported withdrawal keeps its certificate without body arrays, symmetry=${symmetry}`,()=>{
    const o=scene(), group=ids.map(id=>o.myCreeps.find(c=>c.id===id));
    group.forEach((c,i)=>Object.assign(c,{x:40,y:40+i}));
    const enemy={x:32,y:40}, project=p=>{
        let {x,y}=p;if(symmetry&1)[x,y]=[y,x];if(symmetry&2)x=99-x;if(symmetry&4)y=99-y;return{x,y};
    };
    const escapes=new Map(group.map(c=>[c.id,project({x:c.x+1,y:c.y})]));
    for(const c of group)Object.assign(c,project(c));
    Object.assign(enemy,project(enemy));
    const contest={state:{phase:'cooldown',until:7,ids:ids.slice()},moves:new Map(),
        diagnostic:{phase:'cooldown',reason:'recovery',work:{assessments:0,neighbours:0,supportPairs:0,withdrawalSubsets:0}}};
    const {arrays}=measured(o,()=>supportFlagWithdrawal(o,contest,escapes,p=>range(p,enemy)-4));
    assert.equal(arrays,0);assert.equal(contest.diagnostic.withdrawal,'supported');
    assert.equal(contest.state.until,7);assert.equal(contest.diagnostic.withdrawalUntil,7);
    assert.deepEqual(contest.moves,escapes);assert.equal(contest.diagnostic.work.supportPairs,192);
    assert.equal(contest.diagnostic.work.withdrawalSubsets,16);
});
