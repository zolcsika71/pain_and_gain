// Test-only exact shortest-cost oracle on a declared <=20x20 eight-neighbour
// graph. Not Arena's A*, movement resolver, runtime route provider or planner.
const point=p=>p&&Number.isInteger(p.x)&&Number.isInteger(p.y)&&p.x>=0&&p.y>=0&&p.x<100&&p.y<100;
const range=(a,b)=>Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y));
const layerKeys=['melee','ranged','possibleMelee','possibleRanged'];
const metricKeys=['steps','terrainCost','currentExposure','possibleExposure'];

export function routeChoices({origin,goal,bounds,terrainAt,matrix,layers=null}={}){
    const work={cells:0,distanceRuns:0,settled:0,scans:0,relaxations:0,metricEdges:0};
    const fail=status=>({status,cost:null,firstSteps:[],ranges:null,work});
    const b=bounds;
    if(!point(origin)||!point(goal?.pos)||!Number.isInteger(goal.range)||goal.range<0||goal.range>3||
        !point({x:b?.minX,y:b?.minY})||!point({x:b?.maxX,y:b?.maxY})||
        b.maxX<b.minX||b.maxY<b.minY||b.maxX-b.minX>=20||b.maxY-b.minY>=20||
        typeof terrainAt!=='function'||typeof matrix?.get!=='function'||
        layers&&!layerKeys.every(k=>layers[k] instanceof Uint16Array&&layers[k].length===10000))return fail('invalid');
    const inside=p=>p.x>=b.minX&&p.x<=b.maxX&&p.y>=b.minY&&p.y<=b.maxY;
    if(!inside(origin))return fail('invalid');
    const width=b.maxX-b.minX+1,height=b.maxY-b.minY+1,n=width*height;
    const pos=i=>({x:b.minX+i%width,y:b.minY+Math.floor(i/width)});
    const id=p=>(p.y-b.minY)*width+p.x-b.minX;
    const cost=new Float64Array(n),base=new Float64Array(n),metrics=[];
    try{
        for(let i=0;i<n;i++){
            work.cells++;const p=pos(i),terrain=terrainAt(p),custom=matrix.get(p.x,p.y);
            if(![0,1,2].includes(terrain)||!Number.isInteger(custom)||custom<0||custom>255)return fail('invalid');
            base[i]=terrain===2?10:2;
            cost[i]=terrain===1||custom===255?Infinity:custom||base[i];
            const j=p.y*100+p.x;
            metrics[i]=[1,base[i],Number(!!layers&&(layers.melee[j]>0||layers.ranged[j]>0)),
                Number(!!layers&&(layers.possibleMelee[j]>0||layers.possibleRanged[j]>0))];
        }
    }catch{return fail('invalid');}
    const start=id(origin);
    if(!Number.isFinite(cost[start]))return fail('invalid');
    const neighbours=i=>{
        const p=pos(i),out=[];
        for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
            const q={x:p.x+dx,y:p.y+dy};
            if((dx||dy)&&inside(q)&&Number.isFinite(cost[id(q)]))out.push(id(q));
        }
        return out;
    };
    const goals=Array.from({length:n},(_,i)=>i).filter(i=>Number.isFinite(cost[i])&&range(pos(i),goal.pos)<=goal.range);
    if(!goals.length)return fail('unreachable');
    function distances(seeds,reverse){
        work.distanceRuns++;const d=new Float64Array(n).fill(Infinity),done=new Uint8Array(n);
        for(const i of seeds)d[i]=0;
        for(let count=0;count<n;count++){
            let best=-1;
            for(let i=0;i<n;i++){
                work.scans++;
                if(!done[i]&&Number.isFinite(d[i])&&(best<0||d[i]<d[best]))best=i;
            }
            if(best<0)break;
            done[best]=1;work.settled++;
            for(const next of neighbours(best)){
                work.relaxations++;
                // Forward edges charge destination; reverse edges therefore
                // charge the CURRENT node, not the reversed destination.
                const candidate=d[best]+cost[reverse?best:next];
                if(candidate<d[next])d[next]=candidate;
            }
        }
        return d;
    }
    const forward=distances([start],false),back=distances(goals,true),best=back[start];
    if(!Number.isFinite(best))return fail('unreachable');
    const firstSteps=best===0?[]:neighbours(start).filter(i=>cost[i]+back[i]===best).map(pos);
    // Positive edge costs make the shortest-route graph acyclic. Propagate
    // independent metric minima/maxima across ALL optimum routes, no tie winner.
    const low=Array.from({length:n},()=>Array(4).fill(Infinity));
    const high=Array.from({length:n},()=>Array(4).fill(-Infinity));
    low[start].fill(0);high[start].fill(0);
    const order=Array.from({length:n},(_,i)=>i).filter(i=>Number.isFinite(forward[i])&&forward[i]+back[i]===best)
        .sort((a,b)=>forward[a]-forward[b]);
    for(const i of order)for(const next of neighbours(i)){
        work.metricEdges++;
        if(forward[i]+cost[next]!==forward[next]||forward[next]+back[next]!==best)continue;
        for(let k=0;k<4;k++){
            low[next][k]=Math.min(low[next][k],low[i][k]+metrics[next][k]);
            high[next][k]=Math.max(high[next][k],high[i][k]+metrics[next][k]);
        }
    }
    const optimumGoals=goals.filter(i=>forward[i]===best);
    const ranges=Object.fromEntries(metricKeys.map((key,k)=>[key,!layers&&k>=2?null:
        [Math.min(...optimumGoals.map(i=>low[i][k])),Math.max(...optimumGoals.map(i=>high[i][k]))]]));
    return {status:'complete',cost:best,firstSteps,ranges,work};
}
