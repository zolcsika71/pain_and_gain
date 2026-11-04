import {hasFunctioningPart as has} from './body.js';
import {localRetreatStep,maxSupportWaitTicks} from './movement.js';
import {closingHealModifier} from './healer-closing.js';
import {canPrepareCombatApproachSupport,preparedMovementOutcomes} from './combat-approach-support.js';

const range=(a,b)=>Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y));
const cell=p=>`${p.x},${p.y}`;
const live=c=>c.exists===true&&c.hits>0;
const pureRanged=c=>has(c,'ranged_attack')&&!c.body.some(p=>p.type==='attack'||p.type==='heal');
const pureMelee=c=>has(c,'attack')&&!c.body.some(p=>p.type==='ranged_attack'||p.type==='heal');
const pureHealer=c=>has(c,'heal')&&!c.body.some(p=>p.type==='attack'||p.type==='ranged_attack');
const types=new Set(['move','attack','ranged_attack','heal','tough','work','carry']);
const compare=(a,b)=>{for(let i=0;i<a.length;i++)if(a[i]!==b[i])return a[i]-b[i];return 0;};

// A geometric screening heuristic, AFTER unchanged contact preparation. Current
// enemies are not extrapolated; readiness is an opportunity, not an attack or HP
// prediction. Only a same-healer outcome proof certifies the changed movement.
export function prepareRangedScreen(friends,enemies,prepared,spacing,excluded=new Set()){
    const work={cells:0,terrainReads:0,outcomePoints:0,readinessComparisons:0,
        threatComparisons:0,readinessUnions:0,supportComparisons:0,regroupTerms:0};
    const unchanged=()=>({plans:new Map(prepared instanceof Map?prepared:[]),work});
    const all=spacing?.creeps,flags=spacing?.flags;
    if(!(prepared instanceof Map)||!canPrepareCombatApproachSupport(friends,enemies)||prepared.size>friends.length||
        !Array.isArray(all)||all.length!==friends.length+enemies.length||
        ![...friends,...enemies].every(c=>all.includes(c))||new Set(all).size!==all.length||
        closingHealModifier(flags)===null||typeof spacing.terrainAt!=='function'||
        all.some(c=>c.exists!==true||typeof c.my!=='boolean'||typeof c.getRangeTo!=='function'||
            !c.id.length||c.id.length>128||!Number.isSafeInteger(c.hits)||!Number.isSafeInteger(c.hitsMax)||
            c.hits<0||c.hitsMax<=0||c.hits>c.hitsMax||c.body.some(p=>!types.has(p.type)||p.hits>100))||
        friends.some(c=>!c.my)||enemies.some(c=>c.my))return unchanged();
    const living=all.filter(live);
    if(new Set(living.map(cell)).size!==living.length)return unchanged();
    const shooters=enemies.filter(c=>live(c)&&has(c,'ranged_attack'));
    if(shooters.length<2)return unchanged();
    const weapons=friends.filter(c=>live(c)&&(pureRanged(c)||pureMelee(c))&&!excluded.has(c.id));
    const healers=friends.filter(c=>live(c)&&pureHealer(c)&&!excluded.has(c.id));
    const outcomes=new Map(),ready=new Map();
    for(const c of [...weapons,...healers]){
        const r=prepared.get(c.id);let points=r?.plan&&preparedMovementOutcomes(c,r);
        // Any in-range pure ranged actor might withdraw below. Its readiness
        // must survive EVERY adjacent outcome, not just its original hold.
        if(points&&pureRanged(c)&&r.plan.reason==='combat-in-range')
            points=preparedMovementOutcomes(c,{method:'moveTo',plan:{target:c}});
        if(!points)continue;
        outcomes.set(c.id,points);work.outcomePoints+=points.length;
        if(!pureRanged(c)&&!pureMelee(c))continue;
        const radius=pureRanged(c)?3:1;let mask=0;
        shooters.forEach((e,i)=>{if(points.every(p=>{work.readinessComparisons++;return range(p,e)<=radius;}))mask|=1<<i;});
        ready.set(c.id,mask);
    }
    // Healers never change in this helper: use ACTUAL prepared outcomes, not
    // the broader readiness envelope for possible weapon withdrawals.
    const healing=healers.flatMap(h=>{const r=prepared.get(h.id),points=r?.plan&&preparedMovementOutcomes(h,r);return points?[{h,points}]:[];});
    const profile=(p,id)=>{
        let mask=0,count=0;
        shooters.forEach((e,i)=>{work.threatComparisons++;if(range(p,e)<=3){mask|=1<<i;count++;}});
        let allies=count?1:0;
        for(const [other,bits]of ready){work.readinessUnions++;if(other!==id&&(bits&mask))allies++;}
        return {mask,count,outgunned:count>=2&&allies<count};
    };
    const plans=new Map(prepared),reserved=new Set(spacing.reserved??[]);
    for(const r of prepared.values())if(r?.plan?.target&&(r.method==='move'||
        ['ranged-melee-retreat','healer-pressure-retreat'].includes(r.plan.reason)))reserved.add(cell(r.plan.target));
    const covers=(p,witness,band)=>witness.points.every(q=>{work.supportComparisons++;return range(p,q)<=band;});
    try{
        for(const c of weapons){
            const r=plans.get(c.id),plan=r?.plan;
            if(!pureRanged(c)||!plan||r.objectiveOwned||r.engagementOwned||excluded.has(c.id)||
                c.fatigue!==0||!has(c,'move')||typeof c.move!=='function'||plan.engagement?.rejoin||
                !plan.engagement||enemies.some(e=>live(e)&&has(e,'attack')&&range(c,e)<=1))continue;
            const advance=plan.reason==='supported-combat-step'&&r.method==='move';
            const inRange=plan.reason==='combat-in-range'&&r.method===null;
            if(!advance&&!inRange)continue;
            const witnesses=healing.map(w=>({...w,band:advance?3:range(c,w.h)<=1?1:3}))
                .filter(w=>covers(c,w,w.band));
            if(!witnesses.length)continue;
            if(advance){
                const spent=plan.engagement.supportWaitTicks??0;
                if(Number.isInteger(spent)&&spent>=0&&spent<maxSupportWaitTicks&&profile(plan.target,c.id).outgunned)
                    plans.set(c.id,{...r,method:null,plan:{...plan,target:null,targetKind:null,outcome:'hold',
                        reason:'await-ranged-screen',engagement:{...plan.engagement,supportWaitTicks:spent+1}}});
                continue;
            }
            const current=profile(c,c.id);if(!current.outgunned)continue;
            const regroup=friends.filter(f=>f!==c&&live(f)&&(has(f,'attack')||has(f,'ranged_attack')||has(f,'heal')));
            let best=null,tied=false;
            localRetreatStep(c,enemies,{...spacing,reserved,terrainAt:p=>{work.terrainReads++;return spacing.terrainAt(p);}},p=>{
                if(flags.some(f=>f.my!==true&&cell(f)===cell(p)))return false;
                const next=profile(p,c.id);
                if(next.count>=current.count||(next.mask&~current.mask)||!witnesses.some(w=>covers(p,w,w.band)))return false;
                const score=[next.count,regroup.reduce((n,f)=>{work.regroupTerms++;return n+(p.x-f.x)**2+(p.y-f.y)**2;},0)];
                const order=best?compare(score,best.score):-1;
                if(order<0){best={p,score};tied=false;}else if(order===0)tied=true;
                return false;
            },()=>{work.cells++;});
            if(best&&!tied){plans.set(c.id,{...r,method:'move',plan:{...plan,target:best.p,targetKind:'position',
                outcome:'selected',reason:'ranged-screen-withdraw'}});reserved.add(cell(best.p));}
        }
    }catch{return unchanged();}
    return {plans,work};
}
