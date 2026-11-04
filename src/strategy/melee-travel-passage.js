import {supportedGroupStep} from './group-travel-detour.js';

export const meleePassageLimits=Object.freeze({cells:2304,nodes:1600,edges:12800,
    goalNeighbours:8,routeNeighbours:16,neighbours:32,supportPairs:256});
const cell=p=>p.y*100+p.x;
const range=(a,b)=>Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y));
const inside=p=>p&&Number.isInteger(p.x)&&Number.isInteger(p.y)&&p.x>=0&&p.x<100&&p.y>=0&&p.y<100;
const has=(c,type)=>c.body.some(p=>p.type===type&&p.hits>0);
const compare=(a,b)=>{for(let i=0;i<a.length;i++)if(a[i]!==b[i])return a[i]-b[i];return 0;};

// Tick-local route estimate for one already supported quiet melee formation.
// A radius-two clearance field keeps the healer's route away from walls. Member
// cells may enter that estimate; every actual destination must be vacant now.
// Observation, ownership, objective admission and execution stay with flag raid.
export function planMeleePassage(o,group,goal,{read,danger,reserved}){
    const work=Object.fromEntries(Object.keys(meleePassageLimits).map(k=>[k,0]));
    const unchanged=reason=>({status:'unchanged',reason,work,moves:new Map()});
    if(!Array.isArray(o?.myCreeps)||o.myCreeps.length>14||!Array.isArray(o.enemies)||o.enemies.length>14||
        !Array.isArray(group)||group.length<3||group.length>5||new Set(group).size!==group.length||
        group.some(c=>!o.myCreeps.includes(c)||!inside(c)||c.exists===false||!(c.hits>0)||!Array.isArray(c.body))||
        !o.flags?.includes(goal)||!inside(goal)||goal.my===true||typeof read!=='function'||
        !(danger instanceof Set)||danger.size>10000||!(reserved instanceof Set)||reserved.size>14)return unchanged('input-bound');
    const healer=group[0];
    if(!has(healer,'heal')||healer.hits*5<healer.hitsMax*4||healer.body.some(p=>['attack','ranged_attack'].includes(p.type))||
        group.slice(1).some(c=>!has(c,'attack')||c.body.some(p=>['heal','ranged_attack'].includes(p.type))||range(c,healer)>3))
        return unchanged('not-supported');
    const points=[...group,goal];
    const x0=Math.max(0,Math.min(...points.map(p=>p.x))-10),x1=Math.min(99,Math.max(...points.map(p=>p.x))+10);
    const y0=Math.max(0,Math.min(...points.map(p=>p.y))-10),y1=Math.min(99,Math.max(...points.map(p=>p.y))+10);
    const width=x1-x0+1,height=y1-y0+1,size=width*height;
    if(size>meleePassageLimits.nodes)return unchanged('window-limit');
    const ax0=Math.max(0,x0-2),ay0=Math.max(0,y0-2),ax1=Math.min(99,x1+2),ay1=Math.min(99,y1+2);
    const aw=ax1-ax0+1,ah=ay1-ay0+1;
    if(aw*ah>meleePassageLimits.cells)return unchanged('window-limit');
    const members=new Set(group.map(cell)),occupied=new Set([...o.myCreeps,...o.enemies]
        .filter(c=>c.hits>0&&c.exists!==false).map(cell));
    // A summed-area table classifies each 5x5 footprint in constant time.
    const stride=aw+1,prefix=new Uint16Array(stride*(ah+1));
    for(let y=0;y<ah;y++)for(let x=0;x<aw;x++){
        work.cells++;const p={x:ax0+x,y:ay0+y},k=cell(p);
        const blocked=read(p)!==0||danger.has(k)||reserved.has(k)||occupied.has(k)&&!members.has(k);
        const i=(y+1)*stride+x+1;
        prefix[i]=Number(blocked)+prefix[i-1]+prefix[i-stride]-prefix[i-stride-1];
    }
    const index=p=>p.x<x0||p.x>x1||p.y<y0||p.y>y1?-1:(p.y-y0)*width+p.x-x0;
    const point=i=>({x:x0+i%width,y:y0+Math.floor(i/width)});
    const clear=p=>{
        if(p.x<2||p.x>97||p.y<2||p.y>97)return false;
        const lx=p.x-2-ax0,rx=p.x+3-ax0,ty=p.y-2-ay0,by=p.y+3-ay0;
        return prefix[by*stride+rx]-prefix[ty*stride+rx]-prefix[by*stride+lx]+prefix[ty*stride+lx]===0;
    };
    if(!clear(goal))return unchanged('goal-clearance');
    const distances=new Int16Array(size).fill(-1),queue=new Uint16Array(size);let end=0;
    const root=index(goal);queue[end++]=root;distances[root]=0;
    for(let head=0;head<end;head++){
        const p=point(queue[head]);work.nodes++;
        for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)if(dx||dy){
            work.edges++;const q={x:p.x+dx,y:p.y+dy},j=index(q);
            if(j<0||distances[j]!==-1)continue;
            if(!clear(q)){distances[j]=-2;continue;}
            distances[j]=distances[queue[head]]+1;queue[end++]=j;
        }
    }
    if(distances[index(healer)]<0)return unchanged('disconnected');
    const moves=new Map(group.map(c=>[c.id,null])),destinations=new Set(reserved);
    const safe=p=>inside(p)&&!occupied.has(cell(p))&&!destinations.has(cell(p))&&!danger.has(cell(p))&&read(p)===0;
    const chooseRoute=(origin,admit)=>{
        let best=null;
        for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)if(dx||dy){
            work.routeNeighbours++;const p={x:origin.x+dx,y:origin.y+dy},i=index(p);
            if(i<0||distances[i]<0||distances[i]>=distances[index(origin)]||!admit(p))continue;
            const score=[distances[i],Math.abs(p.x-goal.x)+Math.abs(p.y-goal.y),p.y,p.x];
            if(!best||compare(score,best.score)<0)best={p,score};
        }
        return best?.p;
    };
    const next=healer.fatigue||!has(healer,'move')?null:
        chooseRoute(healer,p=>safe(p)&&supportedGroupStep(healer,p,group,moves,work));
    if(next){moves.set(healer.id,next);destinations.add(cell(next));}
    const anchor=next??healer,forecast=chooseRoute(anchor,()=>true)??next;
    for(const c of group.slice(1)){
        if(c.fatigue||!has(c,'move'))continue;let best=null;
        for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)if(dx||dy){
            work.neighbours++;const p={x:c.x+dx,y:c.y+dy};
            if(forecast&&cell(p)===cell(forecast)||!safe(p)||!supportedGroupStep(c,p,group,moves,work))continue;
            const score=[Math.max(0,range(p,anchor)-1),Math.abs(p.x-anchor.x)+Math.abs(p.y-anchor.y),
                Math.abs(p.x-goal.x)+Math.abs(p.y-goal.y),p.y,p.x];
            if(!best||compare(score,best.score)<0)best={p,score};
        }
        if(best){moves.set(c.id,best.p);destinations.add(cell(best.p));}
    }
    return {status:'planned',reason:'shared-clearance-route',moves,work};
}
