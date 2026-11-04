import {hasFunctioningPart as has} from './body.js';
import {localRetreatStep} from './movement.js';
import {closingHealModifier} from './healer-closing.js';
import {canPrepareCombatApproachSupport,preparedMovementOutcomes} from './combat-approach-support.js';

const range=(a,b)=>Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y));
const cell=p=>`${p.x},${p.y}`;
const live=c=>c.exists===true&&c.hits>0;
const armed=c=>has(c,'attack')||has(c,'ranged_attack');
const pureHealer=c=>has(c,'heal')&&!c.body.some(p=>p.type==='attack'||p.type==='ranged_attack');
const pureWeapon=c=>armed(c)&&!c.body.some(p=>p.type==='heal')&&
    !(c.body.some(p=>p.type==='attack')&&c.body.some(p=>p.type==='ranged_attack'));
const partTypes=new Set(['move','attack','ranged_attack','heal','tough','work','carry']);
const compare=(a,b)=>{for(let i=0;i<a.length;i++)if(a[i]!==b[i])return a[i]-b[i];return 0;};

// Healthy ordinary fallback only, before the unchanged approach proof. No
// observation/body mutation, medical retargeting, pathfinding or new wait state.
export function prepareRallyHealerSupport(friends,enemies,prepared,spacing,flag,excluded=new Set()){
    const work={cells:0,terrainReads:0,proofs:0,supportComparisons:0};
    const unchanged=()=>({plans:new Map(prepared instanceof Map?prepared:[]),work});
    const all=spacing?.creeps,flags=spacing?.flags;
    if(!(prepared instanceof Map)||!canPrepareCombatApproachSupport(friends,enemies)||
        !Array.isArray(all)||all.length!==friends.length+enemies.length||
        ![...friends,...enemies].every(c=>all.includes(c))||new Set(all).size!==all.length||
        !Array.isArray(flags)||!flags.includes(flag)||closingHealModifier(flags)===null||flag.my!==true||
        typeof spacing.terrainAt!=='function'||all.some(c=>c.exists!==true||
            typeof c.my!=='boolean'||typeof c.getRangeTo!=='function'||!c.id.length||c.id.length>128||
            !Number.isSafeInteger(c.hits)||!Number.isSafeInteger(c.hitsMax)||c.hits<0||
            c.hitsMax<=0||c.hits>c.hitsMax||c.body.some(p=>!partTypes.has(p.type)||p.hits>100))||
        friends.some(c=>!c.my)||enemies.some(c=>c.my)||
        friends.some(c=>live(c)&&c.hits!==c.hitsMax)||
        friends.some(c=>excluded.has(c.id)||prepared.get(c.id)?.objectiveOwned||prepared.get(c.id)?.engagementOwned))return unchanged();
    const living=all.filter(live);
    if(new Set(living.map(cell)).size!==living.length)return unchanged();
    const healers=friends.filter(c=>live(c)&&pureHealer(c)&&!excluded.has(c.id));
    if(!healers.length||healers.length>3)return unchanged();
    const contact=friends.filter(c=>live(c)&&pureWeapon(c)&&!excluded.has(c.id)&&
        !prepared.get(c.id)?.objectiveOwned&&!prepared.get(c.id)?.engagementOwned&&
        ['combat-approach','combat-in-range'].includes(prepared.get(c.id)?.plan.reason)&&
        enemies.some(e=>live(e)&&armed(e)&&range(c,e)<=5));
    const threatened=p=>enemies.some(e=>live(e)&&(has(e,'attack')&&range(p,e)<=1||has(e,'ranged_attack')&&range(p,e)<=3));
    const eligible=healers.filter(h=>{
        const r=prepared.get(h.id);
        return r?.plan.reason==='flag-fallback'&&r.plan.target===flag&&r.method==='moveTo'&&
            !r.objectiveOwned&&!r.engagementOwned&&h.fatigue===0&&has(h,'move')&&
            typeof h.move==='function'&&range(h,flag)<=3&&!threatened(h)&&contact.some(c=>range(h,c)<=3);
    });
    if(!eligible.length)return unchanged();
    const protectedWeapons=friends.filter(c=>live(c)&&armed(c)&&healers.some(h=>range(c,h)<=3));
    const plans=new Map(prepared),reserved=new Set(spacing.reserved??[]);
    for(const record of prepared.values())if(record.plan.target&&
        (record.method==='move'||['healer-pressure-retreat','ranged-melee-retreat'].includes(record.plan.reason)))
        reserved.add(cell(record.plan.target));
    for(const h of eligible){const r=plans.get(h.id);plans.set(h.id,{...r,method:null,
        plan:{...r.plan,target:null,targetKind:null,outcome:'hold',reason:'rally-healer-hold'}});}
    const supported=map=>{
        work.proofs++;
        const outcomes=healers.flatMap(h=>{
            const r=map.get(h.id),points=r&&preparedMovementOutcomes(h,r);
            return points?[points]:[];
        });
        // One same healer covers each current weapon through ALL that healer's
        // outcomes. Later approach preparation adds weapon stay/step outcomes.
        return protectedWeapons.every(c=>outcomes.some(points=>points.every(p=>{
            work.supportComparisons++;return range(c,p)<=3;
        })));
    };
    if(!supported(plans))return unchanged();
    try{
        for(const h of eligible){
            const focus=contact.filter(c=>range(h,c)<=3);
            const score=p=>[Math.max(...focus.map(c=>range(p,c))),focus.reduce((n,c)=>n+(p.x-c.x)**2+(p.y-c.y)**2,0)];
            const baseline=score(h),held=plans.get(h.id);let best=null,tied=false;
            const local={...spacing,reserved,terrainAt:p=>{work.terrainReads++;return spacing.terrainAt(p);}};
            localRetreatStep(h,enemies,local,p=>{
                if(range(p,flag)>3||flags.some(f=>f.my!==true&&cell(f)===cell(p))||threatened(p))return false;
                const rank=score(p);if(compare(rank,baseline)>=0)return false;
                const candidate={...held,method:'move',plan:{...held.plan,target:p,targetKind:'position',
                    outcome:'selected',reason:'rally-healer-step'}};
                plans.set(h.id,candidate);const safe=supported(plans);plans.set(h.id,held);
                if(!safe)return false;
                const order=best?compare(rank,best.rank):-1;
                if(order<0){best={p,rank,candidate};tied=false;}else if(order===0)tied=true;
                return false; // Inspect the SAME bounded scan, never issue a command here.
            },()=>{work.cells++;});
            if(best&&!tied){plans.set(h.id,best.candidate);reserved.add(cell(best.p));}
        }
    }catch{return unchanged();} // Discard the complete private map on a terrain failure.
    return {plans,work};
}
