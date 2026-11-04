// Generated plain terrain using four retained summary geometries, not replay inputs.
// Both direct selection and the configured loop consume prototype-backed enemies.
import test from 'node:test';
import assert from 'node:assert/strict';
import {planGroupTravelDetour, groupDetourLimits} from '../../src/strategy/group-travel-detour.js';
import {adoptionFlow} from '../fixtures/opening-adoption-flow-world.js';
const ids = ['medic', 'bow1', 'bow2', 'guardR2'];
const cases = [
    {tick:44, group:[[49,55],[48,55],[47,57],[47,55]], enemy:[35,48], rejected:[[46,58],[46,56]]},
    {tick:50, group:[[48,60],[47,60],[47,62],[48,58]], enemy:[35,54], rejected:[[46,62],[46,60]]},
    {tick:56, group:[[45,65],[45,67],[45,63],[47,64]], enemy:[33,60], rejected:[[44,67],[44,64],[44,66]]},
    {tick:62, group:[[45,67],[44,67],[46,69],[44,70]], enemy:[32,65], rejected:[[43,66]]}
];
const range = (a,b) => Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y));
const cell = p => `${p.x},${p.y}`;
function coordinates(c, kind) {
    const point = {x:c.x,y:c.y};
    if(kind==='plain')return point;
    delete c.x; delete c.y;
    const target = kind==='own-hidden' ? c : Object.create(Object.getPrototypeOf(c));
    for(const key of ['x','y'])Object.defineProperty(target,key,kind==='prototype-data' ?
        {value:point[key],writable:true,enumerable:true,configurable:true} :
        {get:()=>point[key],set:v=>{point[key]=v;},enumerable:false,configurable:true});
    if(target!==c)Object.setPrototypeOf(c,target);
    assert(!Object.hasOwn({...c},'x')); assert.equal(c.x,point.x);
    return point;
}
function scenario(data,kind='plain',symmetry=0,mode='travel') {
    const transform=([a,b])=>{let x=a,y=b;if(symmetry&1)[x,y]=[y,x];if(symmetry&2)x=99-x;if(symmetry&4)y=99-y;return{x,y};};
    const unit=(id,at,type)=>({id,...transform(at),exists:true,hits:1200,hitsMax:1200,fatigue:0,
        body:[...Array.from({length:6},()=>({type,hits:100})),...Array.from({length:6},()=>({type:'move',hits:100}))]});
    const group=data.group.map((at,i)=>unit(ids[i],at,i?'ranged_attack':'heal'));
    const enemy=unit('enemy',data.enemy,'ranged_attack');const point=coordinates(enemy,kind);
    const flag={id:'goal',...transform([8,90])};
    const admission={state:{phase:'active',mode,ids,flagId:flag.id},moves:new Map(ids.map(id=>[id,null])),diagnostic:{phase:'travel',budget:'travel'}};
    const o={tick:data.tick,myCreeps:group,enemies:[enemy],flags:[flag]};
    return {o,group,enemy,point,admission,rejected:data.rejected.map(transform)};
}
function plan(w){return planGroupTravelDetour(w.o,w.admission,{read:()=>0});}
function safe(w,p){
    const used=new Set();
    for(const[k,v]of Object.entries(p.work))assert(v<=groupDetourLimits[k],k);
    for(const[id,q]of p.moves){if(!q)continue;
        assert(range(q,w.enemy)-4>=8,`unsafe ${id} -> ${cell(q)}`);
        assert(!w.rejected.some(b=>cell(b)===cell(q)),'retained rejected destination');
        assert(!w.group.some(c=>cell(c)===cell(q)));assert(!used.has(cell(q)));used.add(cell(q));
    }
    for(let mask=0;mask<16;mask++){
        const points=w.group.map((c,i)=>mask&(1<<i)?p.moves.get(c.id)??c:c);
        assert(points.slice(1).every(c=>range(c,points[0])<=3));
    }
}
for(const data of cases)for(const kind of ['prototype-getter','prototype-data','own-hidden'])
    test(`enemy coordinates preserve margin at summary tick${data.tick}: ${kind}`,()=>{
        for(let symmetry=0;symmetry<8;symmetry++){
            const plain=scenario(data,'plain',symmetry),w=scenario(data,kind,symmetry);
            for(const q of w.rejected)assert.equal(range(q,w.enemy)-4,7,'summary witness');
            const result=plan(w);safe(w,result);assert.deepEqual(result,plan(plain),'same public position must give identical policy and work');
        }
    });
for(const mode of ['travel','stage'])test(`fresh inherited coordinates revalidate ${mode}`,()=>{
    const w=scenario(cases[0],'prototype-getter',0,mode);
    w.enemy.x=95;w.enemy.y=5;const first=plan(w);assert([...first.moves.values()].some(Boolean));
    w.enemy.x=35;w.enemy.y=48;safe(w,plan(w));
    assert.deepEqual(plan(w),plan(scenario(cases[0],'plain',0,mode)));
});
test('threat snapshot does not enumerate unrelated game-object properties',()=>{
    const w=scenario(cases[0],'prototype-getter');
    Object.defineProperty(w.enemy,'unrelated',{enumerable:true,get(){throw Error('unrelated getter');}});
    safe(w,plan(w));
});
for(const data of cases)test(`configured loop retains threat buffer at summary tick${data.tick}`,async t=>{
    const w=await adoptionFlow(t,{opening:false,probe:false,adoption:false,
        configurationOverrides:{flagRaidExperiment:true,raidGroupTravelDetourExperiment:true},
        configure(w){
            w.myCreeps.forEach((c,i)=>Object.assign(c,{x:80+i%4,y:80+Math.floor(i/4)}));
            ids.forEach((id,i)=>Object.assign(w.actor(id),{x:data.group[i][0],y:data.group[i][1]}));
            w.enemies.forEach((c,i)=>Object.assign(c,{x:90+i%4,y:5+Math.floor(i/4)}));
            const enemy=w.enemies.find(c=>c.body.some(p=>p.type==='ranged_attack'));
            Object.assign(enemy,{x:data.enemy[0],y:data.enemy[1]});w.threat=enemy;
            w.flags.forEach((f,i)=>Object.assign(f,{x:80+i,y:20,my:true}));
            Object.assign(w.flags.find(f=>f.id==='south'),{x:8,y:90,my:undefined});
            w.spacing.terrainAt=()=>0;w.distinct();
        }});
    coordinates(w.threat,'prototype-getter');
    w.searchPath=()=>({path:[],incomplete:true,ops:0});w.step(1);
    const c=w.game.flagRaid.contest;assert(c,JSON.stringify(w.game.flagRaid));assert.equal(c.phase,'travel');assert.equal(c.detour.status,'planned');
    const members=new Set(c.members.map(i=>w.spacing.creeps[i].id));assert.equal(members.size,4);
    const moves=w.calls.filter(c=>c.method==='move'&&members.has(c.id));
    assert(moves.length,'safe progress remains available');
    for(const q of moves)assert(range(q,w.threat)-4>=8,`unsafe loop ${q.id} -> ${cell(q)}`);
    for(const[k,n]of Object.entries(c.detour.work))assert(n<=groupDetourLimits[k],k);
    assert.equal(new Set(w.calls.filter(c=>c.method==='move').map(c=>c.id)).size,w.calls.filter(c=>c.method==='move').length);
});
