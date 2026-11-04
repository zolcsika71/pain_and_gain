// Declared full-roster observations, not replay geometry or an Arena simulator.
import assert from 'node:assert/strict';
import {flagContestLimits} from '../../src/strategy/flag-raid-contest.js';
import {groupDetourLimits} from '../../src/strategy/group-travel-detour.js';
const cell=p=>`${p.x},${p.y}`,range=(a,b)=>Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y));
export function setupObjectiveWorld(w,{near=false,mirror=false,terrain='plain',centreOwned=false}={}){
    // Declared corner and nearer approaches; preset bodies, invented positions.
    const shift=near?{x:0,y:40}:{x:48,y:48};
    // adoptionFlow initially arranges one group; restore preset geometry first.
    const birth={medic:[41,43],bow1:[41,42],bow2:[42,43],blade:[42,42],guardM0:[39,40],
        guardM1:[40,39],guardM2:[39,39],guardR0:[40,41],guardR1:[39,41],guardR2:[38,40],
        guardH1:[39,42],guardH2:[38,41],scout1:[38,39],scout2:[38,38]};
    for(const c of w.myCreeps){const [x,y]=birth[c.id];Object.assign(c,{x:x+shift.x,y:y+shift.y});}
    const points={centre:[49,49],north:[90,8],south:[8,90],east:[67,31],west:[31,67],near:[13,49],far:[85,49]};
    for(const f of w.flags)Object.assign(f,{x:points[f.id][0],y:points[f.id][1],my:undefined});
    if(centreOwned)w.flags.find(f=>f.id==='centre').my=true;
    w.enemies.forEach((c,i)=>Object.assign(c,{x:8+i%4,y:8+Math.floor(i/4)}));
    w.transform=p=>mirror?{x:99-p.x,y:99-p.y}:{x:p.x,y:p.y};
    if(mirror)for(const p of [...w.spacing.creeps,...w.flags])Object.assign(p,w.transform(p));
    const birthCells=new Set(w.myCreeps.map(cell));
    w.spacing.terrainAt=p=>terrain==='blocked'&&!birthCells.has(cell(p))?1:0;
    w.distinct();
}
export function checkRaidMovement(w){
    const plan=w.raidPlan,moves=w.calls.filter(c=>c.method==='move'),d=w.game.flagRaid;
    assert.equal(d.phase,'active');assert.equal(new Set(moves.map(c=>c.id)).size,moves.length);
    assert.equal(new Set(moves.map(cell)).size,moves.length);assert(!w.calls.some(c=>c.method==='moveTo'));
    for(const p of moves){assert.equal(range(p,w.actor(p.id)),1);assert.equal(w.spacing.terrainAt(p),0);assert(!w.spacing.creeps.some(c=>cell(c)===cell(p)));}
    assert(d.work.queries<=2);assert(d.work.ops<=2000);assert(d.work.terrainReads<=10000);
    assert(d.work.fieldCells<=10000);assert(d.work.fieldEdges<=80000);
    for(const[k,v]of Object.entries(d.contest?.work??{}))assert(v<=flagContestLimits[k]);
    for(const[k,v]of Object.entries(d.contest?.detour?.work??{}))assert(v<=groupDetourLimits[k]);
    const active=plan.state.contest;
    if(active?.phase==='active'){
        const group=active.ids.map(id=>w.actor(id));
        if(group.slice(1).every(c=>range(c,group[0])<=3))for(let mask=0;mask<16;mask++){
            const positions=group.map((c,i)=>mask&(1<<i)?moves.find(p=>p.id===c.id)??c:c);
            assert(positions.slice(1).every(c=>range(c,positions[0])<=3));
        }
    }
    return moves;
}
