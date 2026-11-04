// Generated valid preset observations; resource counters are Node-only, not CPU.
import test from 'node:test';
import assert from 'node:assert/strict';
import {presetFixture} from '../fixtures/secondary-generated-world.js';
import {planFlagContest} from '../../src/strategy/flag-raid-contest.js';
import {planGroupTravelDetour,groupDetourLimits} from '../../src/strategy/group-travel-detour.js';

const ids=['medic','bow1','bow2','guardR2'];
const cell=p=>`${p.x},${p.y}`;
const range=(a,b)=>Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y));
function damage(c,type,leave){
    const parts=c.body.filter(p=>p.type===type);
    for(const p of parts.slice(leave)){p.hits=0;c.hits-=100;}
}
function scene(kind='ranged',symmetry=0,reverse=false){
    const o=presetFixture();o.tick=5;
    o.myCreeps.forEach((c,i)=>Object.assign(c,{x:10+i%4,y:80+Math.floor(i/4)}));
    o.enemies.forEach((c,i)=>Object.assign(c,{x:90+i%4,y:90+Math.floor(i/4)}));
    const group=ids.map(id=>o.myCreeps.find(c=>c.id===id));
    [[40,40],[41,39],[41,40],[41,41]].forEach(([x,y],i)=>Object.assign(group[i],{x,y}));
    o.flags.forEach(f=>{f.my=true;});const goal=o.flags.find(f=>f.id==='centre');Object.assign(goal,{x:70,y:40,my:undefined});
    const enemy=o.enemies.find(c=>c.id===(kind.startsWith('melee')?'foe3':'foe1'));
    Object.assign(enemy,{x:kind.startsWith('melee')?80:82,y:40});
    if(kind.startsWith('melee'))damage(enemy,'attack',2);
    if(kind.endsWith('immobile'))damage(enemy,'move',0);
    if(kind==='disabled')damage(enemy,'ranged_attack',0);
    if(kind==='dead'){enemy.body.forEach(p=>{p.hits=0;});enemy.hits=0;}
    const project=({x,y})=>{if(symmetry&1)[x,y]=[y,x];if(symmetry&2)x=99-x;if(symmetry&4)y=99-y;return{x,y};};
    o.creeps=[...o.myCreeps,...o.enemies];
    for(const c of[...o.creeps,...o.flags])Object.assign(c,project(c));
    if(reverse)for(const c of o.enemies)c.body.reverse();
    const read=()=>0,occupied=new Set(o.creeps.filter(c=>c.hits>0).map(cell));
    const admission=planFlagContest(o,null,null,{read,occupied});
    assert.equal(admission.state?.flagId,goal.id);assert.deepEqual(admission.state.ids,ids);
    return{o,group,goal,read,admission,reserved:new Set()};
}
function measured(w,planner=planGroupTravelDetour){
    const stats={temporaryBodyArrays:0,partReads:0},restore=[];
    for(const c of w.o.enemies){
        const original=c.body;restore.push(()=>{c.body=original;});
        c.body=new Proxy(original,{get(target,key,receiver){
            if(key==='filter')return(...args)=>{stats.temporaryBodyArrays++;return Array.prototype.filter.apply(receiver,args);};
            if(typeof key==='string'&&/^[0-9]+$/.test(key))stats.partReads++;
            return Reflect.get(target,key,receiver);
        }});
    }
    try{return{plan:planner(w.o,w.admission,{read:w.read,reserved:w.reserved}),stats};}
    finally{restore.forEach(f=>f());}
}
for(let symmetry=0;symmetry<8;symmetry++)for(const reverse of[false,true]){
    test(`detour presence scans avoid result arrays; symmetry=${symmetry}, reversed=${reverse}`,()=>{
        for(const kind of['ranged','ranged-immobile','disabled','melee','melee-immobile','dead']){
            const w=scene(kind,symmetry,reverse),before=JSON.stringify([w.o,w.admission],(_,v)=>v instanceof Map?[...v]:v);
            const {plan:p,stats}=measured(w);
            assert.equal(p.status,'planned',kind);
            assert.equal(stats.temporaryBodyArrays,0,kind);
            assert(stats.partReads>0&&stats.partReads<=4*w.o.enemies.reduce((n,c)=>n+c.body.length,0));
            assert.equal(JSON.stringify([w.o,w.admission],(_,v)=>v instanceof Map?[...v]:v),before);
            for(const[k,n]of Object.entries(p.work))assert(n<=groupDetourLimits[k],k);
            // A disabled/dead ranger has no threat reach. All remaining foes are remote.
            if(kind==='disabled'||kind==='dead')assert.equal(p.work.threatChecks,p.work.cells*8);
            const moving=[...p.moves].filter(([,next])=>next);
            assert.equal(new Set(moving.map(([,next])=>cell(next))).size,moving.length);
            for(const[id,next]of moving){
                assert.equal(range(w.group.find(c=>c.id===id),next),1);
                assert(!w.o.creeps.some(c=>c.hits>0&&cell(c)===cell(next)));
                for(const e of w.o.enemies.filter(c=>c.hits>0)){
                    const has=t=>e.body.some(p=>p.type===t&&p.hits>0);
                    if(has('attack')||has('ranged_attack'))assert(range(next,e)-(has('ranged_attack')?3:1)-(has('move')?1:0)>=8);
                }
            }
            for(let mask=0;mask<16;mask++){
                const positions=w.group.map((c,i)=>mask&(1<<i)?p.moves.get(c.id)??c:c);
                assert(positions.slice(1).every(c=>range(c,positions[0])<=3));
            }
        }
    });
}
