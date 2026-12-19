// Public progress measurement for one explicitly selected experimental source.
// This is not a source registry or a replacement for full collector acceptance.
import {auditOpeningCohortRecords} from './opening-cohort-audit.js';

export const cohortLivenessBuild='adcbf1732608f8db703b95c9b7b06f7af2bd04f38d6b296ea244d794c0364e9c';
const cell=p=>`${p.x},${p.y}`;
const range=(a,b)=>Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y));

export function auditOpeningCohortLiveness({buildId,frames}){
    if(buildId!==cohortLivenessBuild)return {applicable:false,passed:false,outcome:'legacy-rule-required',exerciseTickIds:[],nativeAcceptance:false};
    const partial=auditOpeningCohortRecords({buildId,frames}),issues=[...partial.issues];
    const result=(outcome,passed=false,extra={})=>({applicable:true,passed,outcome,issues,unknown:partial.unknown,
        exerciseTickIds:[],nativeAcceptance:false,...extra});
    if(!partial.checksPassed)return result('unknown-or-invalid');
    if(frames[0].state.tick!==1)return result('birth-not-observed');
    const first=frames[0].state.flagRaid?.openingCohort;
    if(!first||first.phase==='finished')return result('inactive-or-refused',false,{requiresIndependentRefusalProof:true});
    const selected=first.members.map(i=>frames[0].state.creeps[i].id),retained=first.retained.map(i=>frames[0].state.creeps[i].id);
    const separated=z=>selected.every(id=>retained.every(other=>{
        const a=z.creeps.find(c=>c.id===id),b=z.creeps.find(c=>c.id===other);
        return a&&b&&a.hits>0&&b.hits>0&&range(a,b)>3;
    }));
    if(separated(frames[0].state))return result('already-closed',false,{selected,retained});
    const attempts=(f,id)=>f.records.filter(r=>r.type==='action-attempt'&&r.channel==='movement'&&r.actorId===id&&r.method==='move');
    const selectedSteps=f=>f.records.filter(r=>r.type==='action-decision'&&r.channel==='movement'&&selected.includes(r.actorId)&&r.actions?.length);
    const issuedAtBirth=selectedSteps(frames[0]).filter(d=>attempts(frames[0],d.actorId).some(r=>
        r.decisionId===d.decisionId&&r.actionId===d.actions[0].actionId)).map(d=>d.actorId);
    const arrived=new Map();let closedAt=null,handoffAt=null;
    for(let index=0;index<frames.length;index++){
        const f=frames[index],tick=f.state.tick,a=f.state.flagRaid?.openingCohort;
        if(tick<49&&a&&a.phase!=='finished'&&closedAt===null&&separated(f.state))closedAt=tick;
        if(index){
            const before=frames[index-1];
            // Unseen post-retirement history cannot add progress. The partial
            // check already rejects a gap inside a witnessed active opening.
            if(tick!==before.state.tick+1)continue;
            if(before.state.tick<=9&&before.state.flagRaid?.openingCohort?.phase!=='finished'&&before.state.flagRaid?.openingCohort){
                for(const d of selectedSteps(before)){
                    const old=before.state.creeps.find(c=>c.id===d.actorId),now=f.state.creeps.find(c=>c.id===d.actorId),action=d.actions[0];
                    if(now&&cell(old)!==cell(now)&&cell(now)===cell(action.target)&&attempts(before,d.actorId).some(r=>
                        r.decisionId===d.decisionId&&r.actionId===action.actionId&&r.returnCode===0&&cell(r.target)===cell(now)))
                        if(!arrived.has(d.actorId))arrived.set(d.actorId,tick);
                }
            }
            const old=before.state.flagRaid?.openingCohort,assault=f.state.flagRaid?.assault;
            if(old&&old.phase!=='finished'&&!a&&assault?.phase==='active'){
                handoffAt??=tick;
                if(tick<49&&closedAt===null&&separated(f.state))closedAt=tick;
            }
        }
    }
    const detail={selected,retained,issuedAtBirth,earlyArrivals:Object.fromEntries(arrived),closedAt,handoffAt};
    if(issues.length)return result('unknown-or-invalid',false,detail);
    const terminal=frames.find(f=>f.state.flagRaid?.openingCohort?.phase==='finished');
    if(closedAt===null&&terminal){
        const reason=terminal.state.flagRaid.openingCohort.reason;
        if(['cohort-health-or-flag','cohort-pressure','cohort-roster-unavailable','cohort-role-binding',
            'cohort-current-support','cohort-proposed-support'].includes(reason))
            return result('aborted',false,{...detail,requiresIndependentRefusalProof:true});
        if(reason==='cohort-stalled')return result('stalled',false,detail);
    }
    if(!issuedAtBirth.length)return result('no-birth-departure',false,detail);
    if(arrived.size!==5)return result(frames.at(-1).state.tick<10?'incomplete':'early-arrivals-missing',false,detail);
    if(closedAt===null){
        return result(frames.at(-1).state.tick<49?'incomplete':'clearance-not-observed',false,detail);
    }
    return result('transferred',true,{...detail,exerciseTickIds:partial.tickIds});
}
