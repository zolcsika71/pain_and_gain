// Invented compact corner and queue, not a saved replay or an outcome simulator.
import test from 'node:test';
import assert from 'node:assert/strict';
import {adoptionFlow} from '../fixtures/opening-adoption-flow-world.js';
import {groupDetourLimits} from '../../src/strategy/group-travel-detour.js';
import {flagContestLimits} from '../../src/strategy/flag-raid-contest.js';
const ids=['medic','bow1','bow2','guardR2'];
const range=(a,b)=>Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y));
const key=p=>`${p.x},${p.y}`;
const transforms=Array.from({length:8},(_,i)=>p=>{
    let {x,y}=p;if(i&1)[x,y]=[y,x];if(i&2)x=99-x;if(i&4)y=99-y;return{x,y};
});
async function fixture(t,transform,{blocked=false}={}){
    const walls=new Set();for(let y=36;y<=41;y++)for(let x=36;x<=39;x++)walls.add(key(transform({x,y})));
    const w=await adoptionFlow(t,{opening:false,probe:false,adoption:false,
        configurationOverrides:{flagRaidExperiment:true,raidGroupTravelDetourExperiment:true},
        configure:w=>{
            w.myCreeps.forEach((c,i)=>Object.assign(c,{x:10+i%4,y:80+Math.floor(i/4)}));
            [[40,40],[38,43],[39,42],[40,41]].forEach(([x,y],i)=>Object.assign(w.actor(ids[i]),{x,y}));
            Object.assign(w.actor('scout1'),{x:40,y:42});
            w.enemies.forEach((c,i)=>Object.assign(c,{x:90+i%4,y:90+Math.floor(i/4)}));
            w.flags.forEach(f=>{f.my=true;});w.goal=w.flags.find(f=>f.id==='centre');Object.assign(w.goal,{x:31,y:50,my:undefined});
            for(const p of [...w.spacing.creeps,...w.flags])Object.assign(p,transform(p));
            if(blocked)for(const id of ids)for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
                const c=w.actor(id);if(dx||dy)walls.add(key({x:c.x+dx,y:c.y+dy}));
            }
            for(const id of ids)walls.delete(key(w.actor(id)));
            w.spacing.terrainAt=p=>walls.has(key(p))?1:0;w.distinct();
        }});
    w.searchPath=()=>({path:[],incomplete:true,ops:0});return w;
}
const steps=w=>w.calls.filter(c=>c.method==='move'&&ids.includes(c.id));
function safety(w){
    const moves=steps(w),group=ids.map(id=>w.actor(id)),contest=w.game.flagRaid.contest;
    assert.equal(new Set(moves.map(key)).size,moves.length);
    for(const p of moves){assert.equal(range(p,w.actor(p.id)),1);assert.equal(w.spacing.terrainAt(p),0);assert(!w.spacing.creeps.some(c=>c.hits>0&&key(c)===key(p)));}
    for(let mask=0;contest?.members && mask<16;mask++){
        const positions=group.map((c,i)=>mask&(1<<i)?moves.find(p=>p.id===c.id)??c:c);
        assert(positions.slice(1).every(c=>range(c,positions[0])<=3));
    }
    for(const[k,n]of Object.entries(contest?.detour?.work??{}))assert(n<=groupDetourLimits[k]);
    for(const[k,n]of Object.entries(contest?.work??{}))assert(n<=flagContestLimits[k]);
    assert(w.game.flagRaid.work.queries<=2);assert(!w.calls.some(c=>c.method==='moveTo'));
}
for(const [i,transform]of transforms.entries())test(`corner queue clears without weakening support, symmetry=${i}`,async t=>{
    const w=await fixture(t,transform);let arrived=false;
    for(let tick=1;tick<=30;tick++){
        w.step(tick);safety(w);assert.equal(w.game.flagRaid.contest.deadline,49);
        assert.notEqual(w.game.flagRaid.contest.phase,'withdraw');
        if(tick===1){
            const front=steps(w).find(p=>p.id==='bow1');assert(front);
            assert.deepEqual({x:front.x,y:front.y},transform({x:37,y:43}));
            assert.equal(range(front,w.goal),range(w.actor('bow1'),w.goal));
        }
        if(ids.every(id=>range(w.actor(id),w.goal)<=3)&&ids.some(id=>range(w.actor(id),w.goal)===0)){arrived=true;break;}
        assert(steps(w).length,`no supported displacement at tick ${tick}`);w.observe(steps(w));
    }
    assert(arrived,'supplied arrivals reach the goal within the original budget');
});
for(const [i,transform]of transforms.entries())test(`unobserved plateau proposals still stall, symmetry=${i}`,async t=>{
    const w=await fixture(t,transform);
    for(let tick=1;tick<=3;tick++){w.step(tick);safety(w);assert(steps(w).length);assert.equal(w.game.flagRaid.contest.deadline,49);}
    w.step(4);safety(w);assert.equal(w.game.flagRaid.contest.reason,'stalled');
});
test('fully blocked queue preserves original stall release',async t=>{
    const w=await fixture(t,transforms[0],{blocked:true});
    for(let tick=1;tick<=3;tick++){w.step(tick);safety(w);assert.equal(steps(w).length,0);}
    w.step(4);safety(w);assert.equal(w.game.flagRaid.contest.reason,'stalled');
});
for(let mask=0;mask<16;mask++)test(`partial first plateau arrivals preserve support and fixed clock, mask=${mask}`,async t=>{
    const w=await fixture(t,transforms[0]);w.step(1);safety(w);
    w.observe(steps(w).filter(p=>mask&(1<<ids.indexOf(p.id))));w.step(2);safety(w);
    assert.equal(w.game.flagRaid.contest.deadline,49);assert.notEqual(w.game.flagRaid.contest.phase,'withdraw');
});
test('fatigued front cannot use plateau clearance',async t=>{
    const w=await fixture(t,transforms[0]);w.actor('bow1').fatigue=1;w.step(1);safety(w);
    assert.equal(steps(w).length,0);
});
