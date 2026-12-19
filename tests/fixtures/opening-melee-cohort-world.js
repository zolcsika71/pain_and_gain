// Pure invented mixed birth; no replay/terrain/damage/capture reader or model.
import {world} from './concentrated-assault-world.js';
import {presetFixture} from './secondary-generated-world.js';
import {TestCostMatrix} from './arena-cost-matrix.js';
export const range=(a,b)=>Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y));
export const cell=p=>p.y*100+p.x;
export const point=p=>({x:p.x,y:p.y});
export function cohortWorld(symmetry=0){
    const w=world(symmetry),birth=presetFixture();w.o.tick=1;
    for(const c of w.o.myCreeps){const start=birth.myCreeps.find(b=>b.id===c.id);Object.assign(c,w.project({x:start.x-20,y:start.y}));}
    for(const f of w.o.flags)f.my=undefined;
    w.queries=0;w.read=()=>0;
    w.options={compatible:true,localGroup:true,groupTravelDetour:true,concentratedAssault:true,openingCohort:true,
        CostMatrix:TestCostMatrix,terrainAt:p=>w.read(p),search:()=>{w.queries++;return{path:[],incomplete:true,ops:0};}};
    w.actor=id=>w.o.myCreeps.find(c=>c.id===id);
    return w;
}
export function arrive(w,p,mask=31){
    const selected=p.state.openingCohort?.ids??[];
    for(const c of w.o.myCreeps){const i=selected.indexOf(c.id),q=p.moves.get(c.id);
        if(q&&(i<0||mask&(1<<i)))Object.assign(c,q);}
    w.o.tick++;
}
