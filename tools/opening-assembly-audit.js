// Exact-source public consequences and progress only. No I/O, runtime planner,
// source registration, or native acceptance. The copied full proof is separate.
import {auditOpeningCohortRecords} from './opening-cohort-audit.js';

export const assemblyAuditBuild='28baf4f31a6f833b41abb645bdf2773cb47ab80d34694ead61e2475ce13ce6e1';
const point=p=>p&&Number.isInteger(p.x)&&Number.isInteger(p.y)&&p.x>=0&&p.x<100&&p.y>=0&&p.y<100;
const cell=p=>`${p.x},${p.y}`;
const gap=(a,b)=>Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y));
const part=(c,k)=>c?.activeBodyParts?.[k]??0;
const pure=(c,k)=>part(c,k)>0&&['heal','attack','ranged_attack'].every(t=>t===k||!part(c,t));
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const caps={cells:1600,terrainReads:1600,threatChecks:22400,nodes:3200,edges:25600,
    routeNeighbours:24,neighbours:32,supportPairs:192,selectionChecks:512,supportChecks:4,cohortCandidateChecks:32};
const active=a=>a&&a.phase!=='finished';

export function auditOpeningAssemblyRecords({buildId,frames}){
    if(buildId!==assemblyAuditBuild)return {applicable:false,checksPassed:false,nativeAcceptance:false,issues:[],unknown:[],tickIds:[]};
    if(!Array.isArray(frames)||!frames.length||frames.length>2000)throw Error('assembly-input');
    // Preserve the older public consequences for a genuinely four-covered birth.
    // The build is never relabeled; source selection remains a separate proof.
    if(frames[0]?.state?.flagRaid?.openingCohort?.phase!=='assemble')
        return {applicable:true,...auditOpeningCohortRecords({buildId,frames}),birthMode:'four-covered-or-refused'};
    const issues=[],unknown=[],tickIds=[];let ids=null,retained=null,remote=null,previous=null,last=0,stalls=0,retired=false,assembled=false;
    const need=(v,m)=>{if(!v)throw Error(m);};
    for(const {state:z,records}of frames){
        const tick=z?.tick;
        if(!Number.isInteger(tick)||tick<=last||tick>2000)throw Error('assembly-tick-order');
        try{
            need(z.type==='game-state'&&z.phase==='before-actions'&&z.buildId===buildId&&Array.isArray(records)&&records.length<=512&&
                records.every(r=>r.buildId===buildId&&r.tick===tick),'assembly-record-identity');
            const a=z.flagRaid?.openingCohort,old=previous?.state.flagRaid?.openingCohort,cs=z.creeps;
            need(Array.isArray(cs)&&cs.length<=28&&new Set(cs.map(c=>c?.id)).size===cs.length&&cs.every(c=>point(c)&&
                typeof c.id==='string'&&c.id.length>0&&c.id.length<=128&&typeof c.my==='boolean'&&
                Number.isSafeInteger(c.hits)&&Number.isSafeInteger(c.hitsMax)&&c.hits>=0&&c.hitsMax>0&&c.hits<=c.hitsMax&&
                Number.isSafeInteger(c.fatigue)&&c.fatigue>=0&&c.activeBodyParts&&typeof c.activeBodyParts==='object'&&
                !Array.isArray(c.activeBodyParts)&&Object.entries(c.activeBodyParts).every(([k,n])=>['move','attack','ranged_attack','heal','tough'].includes(k)&&Number.isInteger(n)&&n>=0&&n<=50)&&
                Object.values(c.activeBodyParts).reduce((n,v)=>n+v,0)<=50),'assembly-creeps');
            if(active(old)){
                need(tick===previous.state.tick+1,'assembly-unobserved-history');
                for(const id of [...ids,...retained]){
                    const before=previous.state.creeps.find(c=>c.id===id),now=cs.find(c=>c.id===id);
                    if(!now&&a?.phase==='finished')continue;
                    need(now&&before,'assembly-observed-member');
                    if(cell(before)!==cell(now))need(previous.records.some(r=>r.type==='action-attempt'&&r.channel==='movement'&&
                        r.actorId===id&&r.method==='move'&&r.returnCode===0&&point(r.target)&&cell(r.target)===cell(now)),
                    'assembly-observed-displacement');
                }
                const attempted=previous.records.some(r=>r.type==='action-decision'&&r.channel==='movement'&&ids.includes(r.actorId)&&r.actions?.length);
                const moved=ids.some(id=>{const now=cs.find(c=>c.id===id),before=previous.state.creeps.find(c=>c.id===id);return now&&before&&cell(now)!==cell(before);});
                stalls=attempted&&!moved?stalls+1:0;
            }
            if(!a){
                if(active(old)){
                    const assault=z.flagRaid?.assault;
                    if(assault){
                        const handoff=assault.members?.map(i=>cs[i]?.id);
                        need(assembled&&tick<49&&assault.phase==='active'&&assault.deadline===tick+48&&Array.isArray(handoff)&&
                            handoff.length===5&&handoff[0]===ids[0]&&new Set(handoff).size===5&&handoff.every(id=>ids.includes(id)),'assembly-handoff');
                        need(ids.every(id=>retained.every(other=>gap(cs.find(c=>c.id===id),cs.find(c=>c.id===other))>3)),'assembly-handoff-clearance');
                    }else unknown.push({tick,code:'assembly-priority-retirement-needs-source-proof'});
                    retired=true;
                }
                previous={state:z,records};last=tick;continue;
            }
            need(tick===last+1,'assembly-unobserved-history');
            need(same(Object.keys(a).sort(),['phase','reason','status','members','retained','deadline','work'].sort())&&
                ['assemble','peel','ready','stage','finished'].includes(a.phase)&&typeof a.reason==='string'&&a.reason.length>0&&a.reason.length<=64&&
                a.deadline===49&&(a.phase==='finished'?a.status==='finished':a.phase==='ready'?a.status==='holding':['planned','unchanged'].includes(a.status)),
            'assembly-marker-shape');
            need(a.work&&same(Object.keys(a.work).sort(),Object.keys(caps).sort())&&Object.entries(caps).every(([k,n])=>
                Number.isInteger(a.work[k])&&a.work[k]>=0&&a.work[k]<=n),'assembly-work');
            if(a.phase==='finished'){
                need(!retired,'assembly-rearmed-or-expired');
                need(ids!==null,'assembly-missing-birth');
                const bound=(slots,expected)=>Array.isArray(slots)&&slots.length===expected.length&&slots.every((slot,i)=>
                    Number.isInteger(slot)&&(slot===-1?!cs.some(c=>c.id===expected[i]):cs[slot]?.id===expected[i]));
                need(bound(a.members,ids)&&bound(a.retained,retained),'assembly-terminal-slots');
                if(a.reason==='cohort-stalled')need(stalls===3,'assembly-stall-retirement');
                else if(a.reason==='cohort-opening-expired')need(tick===49,'assembly-expiry');
                else unknown.push({tick,code:'assembly-refusal-needs-source-proof'});
                retired=true;previous={state:z,records};last=tick;continue;
            }
            need(!retired&&tick<49&&stalls<3,'assembly-rearmed-or-expired');
            need(Array.isArray(a.members)&&a.members.length===5&&Array.isArray(a.retained)&&a.retained.length===7,'assembly-member-shape');
            const slots=[...a.members,...a.retained];need(new Set(slots).size===12&&slots.every(i=>Number.isInteger(i)&&i>=0&&i<cs.length),'assembly-slots');
            const selected=a.members.map(i=>cs[i].id),others=a.retained.map(i=>cs[i].id);
            if(ids===null){need(tick===1,'assembly-missing-birth');ids=selected;retained=others;}
            need(same(ids,selected)&&same(retained,others),'assembly-roster-changed');
            const group=ids.map(id=>cs.find(c=>c.id===id)),rest=retained.map(id=>cs.find(c=>c.id===id)),army=[...group,...rest];
            need(pure(group[0],'heal')&&group.slice(1).every(c=>pure(c,'attack'))&&rest.slice(0,2).every(c=>pure(c,'heal'))&&
                rest.slice(2).every(c=>pure(c,'ranged_attack')),'assembly-roles');
            const scouts=cs.filter(c=>c.my&&!army.includes(c));
            need(Array.isArray(z.flags)&&z.flags.length===7&&z.flags.every(point)&&scouts.length===2&&
                scouts.every(c=>c.hits===c.hitsMax&&!['attack','ranged_attack','heal'].some(k=>part(c,k)))&&
                army.every(c=>c.my&&c.hits===c.hitsMax&&!c.fatigue&&part(c,'move')&&
                !z.flags.some(f=>cell(c)===cell(f))),'assembly-health-or-flag');
            need(Number.isInteger(z.flagRaid.ownedMask)&&z.flagRaid.ownedMask>=0&&z.flagRaid.ownedMask<2**cs.length&&
                slots.every(i=>z.flagRaid.ownedMask&(1<<i))&&z.flagRaid.evadingMask===0&&!z.flagRaid.assault&&
                !z.flagRaid.contest?.members?.length,'assembly-ownership');
            need(a.work.supportChecks===4,'assembly-support-work');
            const outside=group.slice(1).filter(c=>gap(c,group[0])>3);
            if(tick===1){need(outside.length===1&&gap(outside[0],group[0])<=24,'assembly-birth-partition');remote=outside[0].id;}
            if(a.phase==='assemble')need(!assembled&&outside.length===1&&outside[0].id===remote,'assembly-premature-phase');
            else{need(outside.length===0,'assembly-receiver-not-observed');assembled=true;}
            const separated=group.every(c=>rest.every(r=>gap(c,r)>3));
            need(a.phase==='assemble'||(a.phase==='peel')!==separated,'assembly-clearance-phase');
            if(a.phase==='ready')need(a.reason==='cohort-awaiting-source-admission','assembly-ready');
            const moves=new Map(),destinations=new Set();
            for(const c of army){
                const ds=records.filter(r=>r.type==='action-decision'&&r.channel==='movement'&&r.actorId===c.id);
                const calls=records.filter(r=>r.type==='action-attempt'&&r.channel==='movement'&&r.actorId===c.id);
                need(ds.length===1&&Array.isArray(ds[0].actions)&&ds[0].actions.length<=1,'assembly-movement-decision');
                const d=ds[0],action=d.actions[0],q=action?.target??c;
                const held=rest.includes(c)||a.phase==='assemble'&&c.id!==remote;
                need(d.reason===`flag-raid-route-${action?'step':'hold'}`&&d.outcome===(action?'selected':'hold')&&(!held||!action),'assembly-owned-hold');
                if(!action)need(!calls.length,'assembly-hold-attempt');
                else{
                    need(a.phase!=='ready'&&a.status==='planned'&&action.method==='move'&&point(q)&&gap(c,q)===1&&!cs.some(o=>o.hits>0&&cell(o)===cell(q))&&
                        !z.flags.some(f=>cell(f)===cell(q))&&!destinations.has(cell(q)),'assembly-step');
                    need(typeof d.decisionId==='string'&&d.decisionId.length>0&&d.decisionId.length<=64&&
                        typeof action.actionId==='string'&&action.actionId.length>0&&action.actionId.length<=64&&calls.length===1&&
                        calls[0].decisionId===d.decisionId&&calls[0].actionId===action.actionId&&calls[0].method==='move'&&
                        point(calls[0].target)&&cell(calls[0].target)===cell(q)&&Number.isInteger(calls[0].returnCode),'assembly-move-attempt');
                    destinations.add(cell(q));
                }
                moves.set(c.id,q);
            }
            const support=(weapons,healers)=>weapons.every(c=>healers.some(h=>[c,moves.get(c.id)].every(p=>[h,moves.get(h.id)].every(q=>gap(p,q)<=3))));
            need(support(group.slice(1),a.phase==='assemble'?[group[0],...rest.slice(0,2)]:[group[0]]),'assembly-independent-melee-support');
            need(support(rest.slice(2),rest.slice(0,2)),'assembly-independent-retained-support');
            const foes=cs.filter(c=>!c.my&&c.hits>0&&(part(c,'attack')||part(c,'ranged_attack')));
            need(army.every(c=>[c,moves.get(c.id)].every(p=>foes.every(e=>gap(p,e)-(part(e,'ranged_attack')?3:1)-(part(e,'move')?1:0)>=8))),'assembly-pressure');
            need(scouts.every(c=>foes.every(e=>gap(c,e)-(part(e,'ranged_attack')?3:1)-(part(e,'move')?1:0)>=3)),'assembly-scout-priority');
            tickIds.push(tick);previous={state:z,records};
        }catch(error){issues.push({tick,code:error.message});previous=null;}
        last=tick;
    }
    return {applicable:true,checksPassed:!issues.length&&!unknown.length,nativeAcceptance:false,issues,unknown,tickIds,
        birthMode:'single-remote',remote,selected:ids,retained,
        limitations:'Public consequences only; exact source/graph/work/refusal, common full audits and native CPU remain separate.'};
}

export function auditOpeningAssemblyLiveness({buildId,frames}){
    if(buildId!==assemblyAuditBuild)return {applicable:false,passed:false,outcome:'legacy-rule-required',exerciseTickIds:[],nativeAcceptance:false};
    const partial=auditOpeningAssemblyRecords({buildId,frames});
    const result=(outcome,passed=false,extra={})=>({applicable:true,passed,outcome,issues:partial.issues,unknown:partial.unknown,
        exerciseTickIds:[],nativeAcceptance:false,...extra});
    if(partial.issues.length)return result('unknown-or-invalid');
    if(frames[0].state.tick!==1)return result('birth-not-observed');
    const first=frames[0].state.flagRaid?.openingCohort;
    if(!active(first))return result('inactive-or-refused',false,{requiresIndependentRefusalProof:true});
    const ids=first.members.map(i=>frames[0].state.creeps[i].id),retained=first.retained.map(i=>frames[0].state.creeps[i].id);
    const separated=z=>ids.every(id=>retained.every(other=>{const a=z.creeps.find(c=>c.id===id),b=z.creeps.find(c=>c.id===other);return a&&b&&a.hits>0&&b.hits>0&&gap(a,b)>3;}));
    if(separated(frames[0].state))return result('already-closed',false,{selected:ids,retained});
    const remote=first.phase==='assemble'?ids.slice(1).find(id=>gap(frames[0].state.creeps.find(c=>c.id===id),frames[0].state.creeps.find(c=>c.id===ids[0]))>3):null;
    const required=remote?[remote]:ids,arrivals=new Map();let receiverAt=null,closedAt=null,handoffAt=null;
    const birthCommands=new Set();
    for(let index=0;index<frames.length;index++){
        const {state:z,records}=frames[index],a=z.flagRaid?.openingCohort,tick=z.tick;
        if(tick===1)for(const r of records.filter(r=>r.type==='action-attempt'&&r.channel==='movement'&&r.method==='move'&&ids.includes(r.actorId)))birthCommands.add(r.actorId);
        if(active(a)&&tick<49){
            if(ids.slice(1).every(id=>gap(z.creeps.find(c=>c.id===id),z.creeps.find(c=>c.id===ids[0]))<=3))receiverAt??=tick;
            if(separated(z))closedAt??=tick;
        }
        if(!index)continue;
        const before=frames[index-1],old=before.state.flagRaid?.openingCohort;
        if(tick!==before.state.tick+1||!active(old))continue;
        const handoff=!a&&z.flagRaid?.assault?.phase==='active';
        if(!active(a)&&!handoff)continue;
        if(before.state.tick<=9&&tick<=10)for(const id of required){
            const was=before.state.creeps.find(c=>c.id===id),now=z.creeps.find(c=>c.id===id);
            if(!was||!now||cell(was)===cell(now))continue;
            const ds=before.records.filter(r=>r.type==='action-decision'&&r.channel==='movement'&&r.actorId===id&&r.actions?.length===1);
            if(ds.length===1&&cell(ds[0].actions[0].target)===cell(now)&&before.records.some(r=>r.type==='action-attempt'&&r.channel==='movement'&&r.actorId===id&&
                r.decisionId===ds[0].decisionId&&r.actionId===ds[0].actions[0].actionId&&r.method==='move'&&r.returnCode===0&&cell(r.target)===cell(now))&&!arrivals.has(id))arrivals.set(id,tick);
        }
        if(handoff){handoffAt??=tick;if(tick<49&&separated(z))closedAt??=tick;}
    }
    const detail={selected:ids,retained,remote,issuedAtBirth:[...birthCommands],earlyArrivals:Object.fromEntries(arrivals),receiverAt,closedAt,handoffAt};
    const terminal=frames.find(f=>f.state.flagRaid?.openingCohort?.phase==='finished');
    if(closedAt===null&&terminal){
        const reason=terminal.state.flagRaid.openingCohort.reason;
        if(reason==='cohort-stalled')return result('stalled',false,detail);
        if(reason!=='cohort-opening-expired')return result('aborted',false,{...detail,requiresIndependentRefusalProof:true});
    }
    if(partial.unknown.length)return result('aborted',false,{...detail,requiresIndependentRefusalProof:true});
    if(remote?!birthCommands.has(remote):!birthCommands.size)return result('no-birth-departure',false,detail);
    if(required.some(id=>!arrivals.has(id))||remote&&(receiverAt===null||receiverAt>10))return result(frames.at(-1).state.tick<10?'incomplete':'early-arrivals-missing',false,detail);
    if(closedAt===null)return result(frames.at(-1).state.tick<49?'incomplete':'clearance-not-observed',false,detail);
    return result('transferred',true,{...detail,exerciseTickIds:partial.tickIds});
}
