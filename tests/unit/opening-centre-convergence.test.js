// Generated analogue informed by the NEW diagnostic capture's tick12 geometry
// and four map cells, translated ten columns to keep generated birth clusters
// disjoint. Remaining actors/terrain/routes are generated. No replay
// reader or payload imports; no replacement proposal policy or engine simulation.
import test from 'node:test';
import assert from 'node:assert/strict';
import {adoptionFlow,moveCalls} from '../fixtures/opening-adoption-flow-world.js';
import {secondaryStepSupport,selectSecondaryTravelSteps} from '../../src/strategy/supported-contest.js';

const ids=['guardH2','blade','guardR0','guardR1'];
const offsets=[[-1,-1],[0,-1],[1,-1],[-1,0],[1,0],[-1,1],[0,1],[1,1]];
const key=p=>`${p.x},${p.y}`;
const range=(a,b)=>Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y));
const part=(c,type)=>c.body.some(p=>p.type===type&&p.hits>0);
function strong(w,steps){
    if(!secondaryStepSupport(w.myCreeps,ids,steps))return false;
    for(let mask=0;mask<16;mask++){
        const group=ids.map((id,i)=>({...w.actor(id),...(mask&(1<<i)?steps.get(id):null)}));
        const h=group.find(c=>part(c,'heal'));
        const weapons=group.filter(c=>part(c,'attack')||part(c,'ranged_attack'));
        if(!weapons.every(c=>range(c,h)<=3)||weapons.filter(c=>range(c,h)<=3).length<2)return false;
    }
    return true;
}
async function world(t,{mirror=false,occupied=false}={}){
    const point=(x,y)=>({x:mirror?99-(x+10):x+10,y});
    const w=await adoptionFlow(t,{opening:true,trace:true,probe:false,adoption:false,joint:false,hold:false,mode:'no-conflict',
        configure(w){
            Object.assign(w.centre,{x:mirror?50:49,y:49});
            [[22,17],[22,14],[23,14],[21,14]].forEach(([x,y],i)=>Object.assign(w.actor(ids[i]),point(x,y)));
            const walls=new Set([[23,15],[24,15],[23,16],[23,17]].map(([x,y])=>key(point(x,y))));
            w.spacing.terrainAt=p=>walls.has(key(p))?1:0;
            if(occupied)Object.assign(w.actor('scout1'),point(20,15));
        }});
    w.step(1);
    assert.equal(w.d.phase,'active',JSON.stringify(w.d));
    w.point=point;
    return w;
}
function candidates(w,id){
    const row=w.d.centreTrace.actors.find(r=>w.game.creeps[r[0]].id===id),c=w.actor(id);
    return [null,...[...row[4]].flatMap((g,i)=>g==='9'?[{x:c.x+offsets[i][0],y:c.y+offsets[i][1]}]:[])];
}
function batches(choices,i=0,values=[]){
    if(i===choices.length)return [values];
    return choices[i].flatMap(p=>batches(choices,i+1,[...values,p]));
}

for(const mirror of [false,true])test(`real centre policy holds converging weapons despite a unique supported three-move batch; mirror=${mirror}`,async t=>{
    const w=await world(t,{mirror});
    const details=w.centrePlan.details.filter(d=>ids.includes(d.actorId));
    assert.equal(details.length,4);
    assert.deepEqual(details.find(d=>d.actorId==='guardH2'),{
        actorId:'guardH2',proposed:null,admitted:null,reason:'no-safe-progress'});
    for(const id of ids.slice(1)){
        const d=details.find(d=>d.actorId===id);
        assert.deepEqual(d.proposed,w.point(22,15));
        assert.equal(d.admitted,null);assert.equal(d.reason,'subset-hold');
    }
    assert(!moveCalls(w).some(c=>ids.includes(c.id)));
    assert.equal(w.logs.filter(r=>r.type==='action-decision'&&ids.includes(r.actorId)&&r.reason==='opening-centre-hold').length,4);
    // Offline proof of an unexpressed batch, not another runtime policy.
    const options=batches(ids.map(id=>candidates(w,id)));assert.equal(options.length,24);
    const reserved=new Set(w.d.travel.actors.filter(a=>a.admitted).map(a=>key(a.admitted)));
    for(const d of w.centrePlan.details)if(!ids.includes(d.actorId)&&d.admitted)reserved.add(key(d.admitted));
    const legal=options.filter(ps=>{
        const moves=ps.filter(Boolean);
        return new Set(moves.map(key)).size===moves.length&&moves.every(p=>!reserved.has(key(p))&&
            !w.spacing.creeps.some(c=>c.hits>0&&key(c)===key(p)))&&strong(w,new Map(ids.map((id,i)=>[id,ps[i]])));
    });
    const maximum=Math.max(...legal.map(ps=>ps.filter(Boolean).length));
    const best=legal.filter(ps=>ps.filter(Boolean).length===maximum);
    assert.equal(maximum,3);assert.equal(best.length,1);
    assert.deepEqual(best[0],[null,w.point(21,15),w.point(22,15),w.point(20,15)]);
    const steps=new Map(ids.map((id,i)=>[id,best[0][i]]));
    const selected=selectSecondaryTravelSteps(w.myCreeps,ids,steps,w.spacing.creeps);
    assert.equal(selected.examined,0);assert.deepEqual(selected.moves,steps);
    assert.equal(w.centrePlan.work.searches,0);assert(w.centrePlan.work.neighbours<=64);
    assert(w.centrePlan.work.subsets.every(s=>s.examined<=16));assert(w.d.queries<=24);
});

test('the alternative proof cannot enter an occupied candidate cell',async t=>{
    const w=await world(t,{occupied:true});
    const targets=[null,w.point(21,15),w.point(22,15),w.point(20,15)];
    const steps=new Map(ids.map((id,i)=>[id,targets[i]]));
    assert(strong(w,steps));
    const selected=selectSecondaryTravelSteps(w.myCreeps,ids,steps,w.spacing.creeps);
    assert.equal(selected.moves.get('guardR1'),null);
    assert.equal([...selected.moves.values()].filter(Boolean).length,2);
    assert.equal(selected.examined,16);
    assert(strong(w,selected.moves));
});
