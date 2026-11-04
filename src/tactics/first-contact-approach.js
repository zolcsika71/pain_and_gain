import { hasFunctioningPart } from './body.js';
import { maxSupportWaitTicks } from './movement.js';
import { canPrepareCombatApproachSupport, preparedMovementOutcomes } from './combat-approach-support.js';

const point=p=>p&&Number.isInteger(p.x)&&Number.isInteger(p.y)&&p.x>=0&&p.y>=0&&p.x<100&&p.y<100;
const range=(a,b)=>Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y));
const cell=p=>`${p.x},${p.y}`;
const knownParts=new Set(['move','attack','ranged_attack','heal','tough','work','carry']);
const pureHealer=c=>hasFunctioningPart(c,'heal')&&!c.body.some(p=>p.type==='attack'||p.type==='ranged_attack');
const pureWeapon=c=>!c.body.some(p=>p.type==='heal')&&
    (hasFunctioningPart(c,'attack')&&!c.body.some(p=>p.type==='ranged_attack')||
     hasFunctioningPart(c,'ranged_attack')&&!c.body.some(p=>p.type==='attack'));
const compare=(a,b)=>{for(let i=0;i<a.length;i++)if(a[i]!==b[i])return a[i]-b[i];return 0;};

// Only ordinary approach decisions change. Healer orders, attacks, recovery,
// ownership, execution order and the existing engagement clock stay intact.
export function prepareFirstContactApproaches(friends,enemies,prepared,spacing,excluded=new Set()){
    const work={cells:0,terrainReads:0,outcomePoints:0,supportComparisons:0};
    const unchanged=()=>({plans:new Map(prepared instanceof Map?prepared:[]),work});
    const all=spacing?.creeps,flags=spacing?.flags;
    if(!canPrepareCombatApproachSupport(friends,enemies)||!(prepared instanceof Map)||
        !Array.isArray(all)||all.length>28||!Array.isArray(flags)||flags.length>7||
        typeof spacing.terrainAt!=='function'||flags.some(f=>!point(f)||![true,false,undefined].includes(f.my))||
        ![...friends,...enemies].every(c=>all.includes(c))||
        all.some(c=>!point(c)||typeof c.id!=='string'||!c.id.length||c.id.length>128||
            typeof c.my!=='boolean'||!Number.isFinite(c.hits)||!Number.isFinite(c.hitsMax)||
            c.hits<0||c.hitsMax<=0||c.hits>c.hitsMax||!Array.isArray(c.body)||c.body.length>50||
            c.body.some(p=>!p||!knownParts.has(p.type)||!Number.isFinite(p.hits)||p.hits<0||p.hits>100))||
        new Set(all.map(c=>c.id)).size!==all.length)return unchanged();
    const living=all.filter(c=>c.exists!==false&&c.hits>0);
    if(new Set(living.map(cell)).size!==living.length)return unchanged();
    const occupied=new Set(living.map(cell)),reserved=new Set(spacing.reserved??[]);
    for(const record of prepared.values())if(record.plan.target&&
        (record.method==='move'||['healer-pressure-retreat','ranged-melee-retreat'].includes(record.plan.reason)))
        reserved.add(cell(record.plan.target));
    const healers=friends.filter(c=>c.my&&c.exists!==false&&c.hits>0&&!excluded.has(c.id)&&pureHealer(c))
        .flatMap(c=>{
            const record=prepared.get(c.id),points=record&&preparedMovementOutcomes(c,record);
            if(!points)return [];
            work.outcomePoints+=points.length;return [{points}];
        });
    const plans=new Map(prepared);
    try{
        for(const c of friends){
            const record=prepared.get(c.id),plan=record?.plan,spent=plan?.engagement?.supportWaitTicks??0;
            if(!plan||record.method!=='moveTo'||plan.reason!=='combat-approach'||
                record.objectiveOwned||record.engagementOwned||excluded.has(c.id)||
                !c.my||c.exists===false||c.hits<=0||c.fatigue!==0||typeof c.move!=='function'||!hasFunctioningPart(c,'move')||
                !pureWeapon(c)||!plan.engagement||plan.engagement.rejoin||!point(plan.target)||
                !Number.isInteger(spent)||spent<0||spent>=maxSupportWaitTicks)continue;
            const covers=(p,h)=>h.points.every(q=>{work.supportComparisons++;return range(p,q)<=3;});
            // One SAME prepared healer witnesses current and selected positions
            // across every stay/move outcome. No switching witnesses per outcome.
            const witnesses=healers.filter(h=>covers(c,h));
            if(!witnesses.length)continue; // Even a stationary hold is unproved.
            let best=null,tied=false;
            for(let y=c.y-1;y<=c.y+1;y++)for(let x=c.x-1;x<=c.x+1;x++){
                if(x===c.x&&y===c.y)continue;
                work.cells++;const next={x,y};
                if(!point(next)||occupied.has(cell(next))||reserved.has(cell(next))||
                    flags.some(f=>f.my!==true&&cell(f)===cell(next))||range(next,plan.target)>=range(c,plan.target))continue;
                work.terrainReads++;if(spacing.terrainAt(next)!==0)continue;
                if(hasFunctioningPart(c,'ranged_attack')&&enemies.some(e=>e.hits>0&&e.exists!==false&&
                    hasFunctioningPart(e,'attack')&&range(next,e)<=1))continue;
                if(!witnesses.some(h=>covers(next,h)))continue;
                const score=[range(next,plan.target),(x-plan.target.x)**2+(y-plan.target.y)**2];
                const order=best?compare(score,best.score):-1;
                if(order<0){best={next,score};tied=false;}else if(order===0)tied=true;
            }
            if(best&&!tied){
                reserved.add(cell(best.next));
                plans.set(c.id,{...record,method:'move',plan:{...plan,target:best.next,targetKind:'position',
                    reason:'supported-combat-step'}});
            }else{
                plans.set(c.id,{...record,method:null,plan:{...plan,target:null,targetKind:null,outcome:'hold',
                    reason:'await-contact-support',engagement:{...plan.engagement,supportWaitTicks:spent+1}}});
            }
        }
    }catch{return unchanged();} // No partially prepared policy escapes on a terrain failure.
    return {plans,work};
}
