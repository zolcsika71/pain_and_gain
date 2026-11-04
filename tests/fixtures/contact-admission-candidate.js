// Test-only additional veto. No runtime caller, orders, HP resolver or planner.
import {groupReadiness} from './group-engagement-candidate.js';
import {selectHealingDecision} from '../../src/tactics/healing.js';
const range=(a,b)=>Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y));
const cell=c=>`${c.x},${c.y}`,count=(c,k)=>c.body.filter(p=>p.type===k&&p.hits>0).length;
export const contactAdmissionLimits=Object.freeze({exposureChecks:504,healingSelections:3});

// Pass means only "no veto from this conservative screen". Existing strength,
// terrain, reservations, priority ownership, lifecycle and execution are absent.
export function assessContactAdmission(w,moves){
    const work={exposureChecks:0,healingSelections:0};
    const unavailable=reason=>({status:'unavailable',reason,screenPass:false,runtimeAdmitted:false,work});
    try{
        if(!(moves instanceof Map)||moves.size!==12)return unavailable('orders-unavailable');
        const ids=w.groups.flatMap(g=>g.memberIds);
        if(ids.length!==12||ids.some(id=>!moves.has(id)))return unavailable('orders-unavailable');
        const orders=new Map([...moves].map(([id,p])=>[id,{method:p===null?null:'move',plan:{target:p}}]));
        const readiness=groupReadiness(w,orders);
        if(readiness.status!=='assessed')return unavailable(readiness.reason);
        if(!readiness.supportProved)return unavailable('support-unproved');
        const army=ids.map(id=>w.friends.find(c=>c.id===id)),occupied=new Set([...w.friends,...w.enemies].filter(c=>c.hits>0).map(cell));
        const destinations=new Set();
        for(const c of army){
            const p=moves.get(c.id);
            if(p!==null){
                if(!p||range(c,p)!==1||c.fatigue||!count(c,'move')||occupied.has(cell(p))||destinations.has(cell(p)))return unavailable('step-unavailable');
                destinations.add(cell(p));
            }
        }
        const modifier=(my,type,loss)=>1-loss*w.flags.filter(f=>f.my===my&&f.effectType===type).length;
        const damage=1+.1*w.flags.filter(f=>f.my===true&&f.effectType==='eff_damage_taken_modifier').length;
        const healModifier=modifier(true,'eff_heal_modifier',.25),selected=new Map(w.friends.map(c=>[c.id,0])),healing=[];
        const injured=w.friends.filter(c=>c.hits>0&&c.hits<c.hitsMax);
        for(const h of w.friends.filter(c=>c.hits>0&&count(c,'heal'))){
            work.healingSelections++;
            const action=selectHealingDecision(h,injured).action;
            if(!action)continue;
            const capacity=count(h,'heal')*(action.method==='heal'?12:4)*healModifier;
            selected.set(action.target.id,selected.get(action.target.id)+capacity);
            healing.push({healerId:h.id,targetId:action.target.id,method:action.method,nominalCapacity:capacity});
        }
        const rows=army.map(c=>{
            const p=moves.get(c.id),points=p===null?[c]:[c,p];let currentIncoming=0,nextIncomingUpper=0;
            for(const e of w.enemies.filter(e=>e.hits>0&&(count(e,'attack')||count(e,'ranged_attack')))){
                const radius=count(e,'ranged_attack')?3:1;
                const power=(count(e,'attack')*30*modifier(false,'eff_attack_modifier',.2)+count(e,'ranged_attack')*10*modifier(false,'eff_ranged_attack_modifier',.2))*damage;
                work.exposureChecks++;if(range(c,e)<=radius)currentIncoming+=power;
                // One possible enemy step. Ignores blockers/fatigue conservatively;
                // maxima are per target, not simultaneous damage to every target.
                let reachable=false;for(const q of points){work.exposureChecks++;if(range(q,e)<=radius+(count(e,'move')?1:0))reachable=true;}
                if(reachable)nextIncomingUpper+=power;
            }
            const selectedHealingNow=Math.min(c.hitsMax-c.hits,selected.get(c.id));
            return {id:c.id,currentIncoming,selectedHealingNow,uncoveredNow:Math.max(0,currentIncoming-selectedHealingNow),
                nextIncomingUpper,futureHealingCredit:0};
        });
        const reason=rows.some(r=>r.uncoveredNow>0)?'uncovered-current-exposure':
            rows.some(r=>r.nextIncomingUpper>r.currentIncoming)?'possible-exposure-increase':
                readiness.current.ownFire.lower<=0?'no-current-fire':'screen-passed';
        return {status:'assessed',reason,screenPass:reason==='screen-passed',runtimeAdmitted:false,
            currentFire:readiness.current.ownFire.lower,rows,healing,work,readinessWork:readiness.work};
    }catch{return unavailable('input-unavailable');}
}
