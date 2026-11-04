// Test-only redistribution model. No runtime caller, commands or resolved effects.
import {prepareJointHealingOracle} from './healing-joint-oracle.js';
const count=(c,k)=>c.body.filter(p=>p.type===k&&p.hits>0).length;
const range=(a,b)=>Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y));
export const healingRedistributionLimits=Object.freeze({assignments:3375,eligibilityProbes:42,exposureChecks:196,searches:0});
export const healingSingleChangeLimits=Object.freeze({assignments:43,eligibilityProbes:42,exposureChecks:196,searches:0});
export function prepareHealingRedistribution(w,options){return prepare(w,options,false);}
export function prepareSingleHealingRedistribution(w,options){return prepare(w,options,true);}
function prepare(w,options,singleChange){
    // Reject sparse arrays before invoking the older benchmark's domain checks.
    const dense=(a,max)=>Array.isArray(a)&&a.length<=max&&Array.from(a).every(x=>x!==undefined&&x!==null);
    if(!w||!dense(w.friends,14)||!dense(w.enemies,14)||!dense(w.creeps,28)||!dense(w.flags,7)||
        ![...w.friends,...w.enemies].every(c=>dense(c.body,50)))
        return {supported:false,reason:'unsupported-observation',plan:null,accepted:null,resolved:null,runtimeAdmitted:false};
    let oracle;try{oracle=prepareJointHealingOracle(w,options);}catch{return {supported:false,reason:'unsupported-observation',plan:null,accepted:null,resolved:null,runtimeAdmitted:false};}
    if(!oracle.supported)return {...oracle,plan:null,runtimeAdmitted:false};
    const preparationWork={eligibilityProbes:oracle.work.eligibilityProbes,assignments:0,exposureChecks:0,searches:0};
    const modifier=(my,type,loss)=>1-loss*w.flags.filter(f=>f.my===my&&f.effectType===type).length;
    const damage=1+.1*w.flags.filter(f=>f.my===true&&f.effectType==='eff_damage_taken_modifier').length;
    const byId=new Map(w.friends.map(c=>[c.id,c]));
    const floors=oracle.baseline.targets.map(t=>{
        const c=byId.get(t.targetId);let incomingUpper=0;
        for(const e of w.enemies){preparationWork.exposureChecks++;if(e.hits<=0)continue;
            const reach=range(c,e),step=count(e,'move')?1:0;
            if(reach<=1+step)incomingUpper+=count(e,'attack')*30*modifier(false,'eff_attack_modifier',.2)*damage;
            if(reach<=3+step)incomingUpper+=count(e,'ranged_attack')*10*modifier(false,'eff_ranged_attack_modifier',.2)*damage;
        }
        return {targetId:c.id,incomingUpper,baselineUseful:t.capped,
            minimumPlanned:Math.min(t.planned,Math.max(t.deficit,incomingUpper))};
    });
    const baseline=oracle.baseline,byActor=new Map(baseline.actions.map(a=>[a.actorId,a]));
    const same=(a,b)=>a.targetId===b.targetId&&a.method===b.method;
    const none=id=>({actorId:id,targetId:null,method:null,nominal:0,planned:0});
    const validCompleted=(id,a)=>{
        if(!byActor.has(id)||!a||a.actorId!==id)return false;
        const i=oracle.healerIds.indexOf(id),legal=i<0?[byActor.get(id),none(id)]:[...oracle.options[i],none(id)];
        return legal.some(b=>['actorId','targetId','method','nominal','planned'].every(k=>a[k]===b[k]));
    };
    function solve(completed=new Map()){
        if(!(completed instanceof Map)||completed.size>baseline.actions.length||[...completed].some(([id,a])=>!validCompleted(id,a)))
            throw Error('Unverified completed healing action');
        const work={...preparationWork},remaining=oracle.healerIds.filter(id=>!completed.has(id));
        const lists=remaining.map(id=>oracle.options[oracle.healerIds.indexOf(id)]);
        const fixed=baseline.actions.filter(a=>!remaining.includes(a.actorId)).map(a=>completed.get(a.actorId)??a);
        const feasible=candidate=>baseline.actions.every(a=>completed.has(a.actorId)||!a.targetId||!count(byId.get(a.targetId),'heal')||
                same(a,candidate.actions.find(b=>b.actorId===a.actorId)))&&
            floors.every(f=>{const t=candidate.targets.find(t=>t.targetId===f.targetId);
                return t.capped>=f.baselineUseful&&t.planned>=f.minimumPlanned;});
        const fallback=oracle.evaluate(baseline.actions.map(a=>completed.get(a.actorId)??a));
        let best=feasible(fallback)?fallback:null,bestChanges=best?best.actions.filter(a=>!same(a,byActor.get(a.actorId))).length:Infinity,bestKey='';
        const consider=chosen=>{
            work.assignments++;
            const actions=new Map([...fixed,...chosen].map(a=>[a.actorId,a]));
            const candidate=oracle.evaluate(baseline.actions.map(a=>actions.get(a.actorId)));
            if(!feasible(candidate))return;
            const changes=candidate.actions.filter(a=>!same(a,byActor.get(a.actorId))).length;
            const key=JSON.stringify([...candidate.actions].sort((a,b)=>a.actorId<b.actorId?-1:1).map(a=>[a.actorId,a.targetId,a.method]));
            if(!best||candidate.total>best.total||candidate.total===best.total&&(changes<bestChanges||changes===bestChanges&&key<bestKey)){
                best=candidate;bestChanges=changes;bestKey=key;
            }
        };
        let combinations;
        if(singleChange){
            // Count the already-evaluated remaining baseline exactly once.
            work.assignments=1;combinations=1;
            const unchanged=remaining.map(id=>byActor.get(id));
            for(let i=0;i<lists.length;i++)for(const a of lists[i])if(!same(a,unchanged[i])){
                const chosen=unchanged.slice();chosen[i]=a;consider(chosen);combinations++;
            }
        }else{
            const visit=(i,chosen)=>{
                if(i<lists.length){for(const a of lists[i])visit(i+1,[...chosen,a]);return;}
                consider(chosen);
            };
            visit(0,[]);combinations=lists.reduce((n,l)=>n*l.length,1);
        }
        // Initial ties retain the exact original independent plan. Residual
        // solves may be infeasible; immutable floors never shrink after failure.
        if(!completed.size&&best?.total===baseline.total)best=baseline;
        return {supported:true,reason:!best?(singleChange?'no-feasible-single-change':'remaining-floors-infeasible'):best===baseline?'guarded-baseline-fallback':'planned-redistribution',plan:best,
            baseline,floors,work,remainingHealers:remaining.length,combinations,
            accepted:null,resolved:null,runtimeAdmitted:false};
    }
    return {supported:true,solve,evaluate:oracle.evaluate,baseline,floors,healerIds:[...oracle.healerIds],
        modifier:modifier(true,'eff_heal_modifier',.25),
        preparationWork};
}
export function planHealingRedistribution(w,options){
    const problem=prepareHealingRedistribution(w,options);
    return problem.supported?problem.solve():problem;
}
export function planSingleHealingRedistribution(w,options){
    const problem=prepareSingleHealingRedistribution(w,options);
    return problem.supported?problem.solve():problem;
}
