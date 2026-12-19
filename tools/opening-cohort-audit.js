// Additive public-record checks only. Exact source, full raid/map/birth/tactics,
// preparation selection and CPU acceptance remain separate mandatory gates.
const range=(a,b)=>Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y));
const point=p=>p&&Number.isInteger(p.x)&&Number.isInteger(p.y)&&p.x>=0&&p.x<100&&p.y>=0&&p.y<100;
const cell=p=>`${p.x},${p.y}`;
const part=(c,k)=>c.activeBodyParts?.[k]??0;
const pure=(c,k)=>part(c,k)>0&&['heal','attack','ranged_attack'].every(t=>t===k||!part(c,t));
const caps={cells:1600,terrainReads:1600,threatChecks:22400,nodes:3200,edges:25600,
    routeNeighbours:24,neighbours:32,supportPairs:192,selectionChecks:512,supportChecks:4,cohortCandidateChecks:32};
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);

export function auditOpeningCohortRecords({buildId,frames}){
    if(!/^[a-f0-9]{64}$/.test(buildId)||!Array.isArray(frames)||!frames.length||frames.length>2000)throw Error('cohort-input');
    const issues=[],unknown=[],tickIds=[],gaps=[];let previous=null,lastTick=0,ids=null,retainedIds=null,retired=false,stalls=0;
    for(const {state:z,records}of frames){
        const tick=z?.tick;
        if(!Number.isInteger(tick)||tick<=lastTick||tick>2000)throw Error('cohort-tick-order');
        const consecutive=tick===lastTick+1;
        if(!consecutive)gaps.push([lastTick+1,tick-1]);
        try{
            const need=(v,m)=>{if(!v)throw Error(m);};
            need(z.type==='game-state'&&z.phase==='before-actions'&&z.buildId===buildId&&Array.isArray(records)&&
                records.length<=512&&records.every(r=>r.buildId===buildId&&r.tick===tick),'cohort-record-identity');
            const a=z.flagRaid?.openingCohort,old=previous?.state.flagRaid?.openingCohort;
            if(old&&old.phase!=='finished'){
                need(consecutive,'cohort-unobserved-history');
                for(const id of [...ids,...retainedIds]){
                    const before=previous.state.creeps.find(c=>c.id===id),now=z.creeps?.find(c=>c.id===id);
                    if(!now&&a?.phase==='finished')continue;
                    need(now&&before,'cohort-observed-member');
                    if(cell(before)!==cell(now))need(previous.records.some(r=>r.type==='action-attempt'&&r.channel==='movement'&&
                        r.actorId===id&&r.method==='move'&&r.returnCode===0&&point(r.target)&&cell(r.target)===cell(now)),'cohort-observed-move-binding');
                }
            }
            if(!a){
                if(old&&old.phase!=='finished'){
                    const assault=z.flagRaid?.assault;
                    if(!assault){
                        unknown.push({tick,code:'cohort-priority-retirement-unqualified'});retired=true;
                        previous={state:z,records};lastTick=tick;continue;
                    }
                    const handoff=assault?.members?.map(i=>z.creeps[i]?.id);
                    need(consecutive&&assault?.phase==='active'&&assault.deadline===tick+48&&
                        Array.isArray(handoff)&&handoff.length===5&&handoff[0]===ids[0]&&new Set(handoff).size===5&&
                        handoff.every(id=>ids.includes(id)),'cohort-handoff');
                    need(ids.every(i=>retainedIds.every(j=>range(z.creeps.find(c=>c.id===i),z.creeps.find(c=>c.id===j))>3)),'cohort-handoff-clearance');
                    retired=true;
                }
                previous={state:z,records};lastTick=tick;continue;
            }
            need(consecutive,'cohort-unobserved-history');
            need(a&&same(Object.keys(a).sort(),['phase','reason','status','members','retained','deadline','work'].sort())&&
                ['peel','ready','stage','finished'].includes(a.phase)&&typeof a.reason==='string'&&a.reason.length>0&&a.reason.length<=64&&
                (a.phase==='finished'?a.status==='finished':a.phase==='ready'?a.status==='holding':['planned','unchanged'].includes(a.status))&&
                a.deadline===49,'cohort-marker-shape');
            need(a.work&&same(Object.keys(a.work).sort(),Object.keys(caps).sort())&&Object.entries(caps).every(([k,n])=>
                Number.isInteger(a.work[k])&&a.work[k]>=0&&a.work[k]<=n),'cohort-work');
            if(a.phase==='finished'){
                const terminalSlots=(slots,expected)=>slots.length===expected.length&&slots.every((slot,i)=>Number.isInteger(slot)&&
                    (slot===-1?!z.creeps.some(c=>c.id===expected[i]):slot>=0&&z.creeps[slot]?.id===expected[i]));
                need(Array.isArray(a.members)&&Array.isArray(a.retained)&&
                    (ids?terminalSlots(a.members,ids)&&terminalSlots(a.retained,retainedIds):
                        a.members.length===0&&a.retained.length===0),'cohort-terminal');
                retired=true;previous={state:z,records};lastTick=tick;continue;
            }
            need(!retired&&tick<49&&(ids!==null||tick===1),'cohort-rearmed-or-late');
            const cs=z.creeps;
            need(Array.isArray(cs)&&cs.length===28&&new Set(cs.map(c=>c.id)).size===28&&cs.every(c=>
                typeof c.id==='string'&&typeof c.my==='boolean'&&point(c)&&Number.isFinite(c.hits)&&Number.isFinite(c.hitsMax)&&
                c.hitsMax>0&&c.hits>0&&c.hits<=c.hitsMax&&Number.isInteger(c.fatigue)&&c.fatigue>=0&&c.activeBodyParts&&
                Object.values(c.activeBodyParts).every(n=>Number.isInteger(n)&&n>=0&&n<=50)),'cohort-creep-shape');
            need(Array.isArray(a.members)&&a.members.length===5&&Array.isArray(a.retained)&&a.retained.length===7,'cohort-slots');
            const slots=[...a.members,...a.retained];
            need(
                new Set(slots).size===12&&slots.every(i=>Number.isInteger(i)&&i>=0&&i<cs.length),'cohort-slots');
            const group=a.members.map(i=>cs[i]),rest=a.retained.map(i=>cs[i]),army=[...group,...rest];
            const current=group.map(c=>c.id),retained=rest.map(c=>c.id);
            if(ids===null){ids=current;retainedIds=retained;}
            need(same(ids,current)&&same(retainedIds,retained),'cohort-roster-changed');
            need(pure(group[0],'heal')&&group.slice(1).every(c=>pure(c,'attack'))&&rest.slice(0,2).every(c=>pure(c,'heal'))&&
                rest.slice(2).every(c=>pure(c,'ranged_attack')),'cohort-roles');
            need(Array.isArray(z.flags)&&z.flags.length===7&&z.flags.every(point)&&army.every(c=>c.my&&c.hits===c.hitsMax&&
                !c.fatigue&&part(c,'move')>0&&!z.flags.some(f=>cell(f)===cell(c)))&&
                cs.filter(c=>c.my&&!army.includes(c)).every(c=>c.hits===c.hitsMax),'cohort-health-or-flag');
            need(Number.isInteger(z.flagRaid.ownedMask)&&z.flagRaid.ownedMask>=0&&z.flagRaid.ownedMask<2**cs.length&&
                slots.every(i=>z.flagRaid.ownedMask&(1<<i)),'cohort-ownership');
            const separated=group.every(c=>rest.every(r=>range(c,r)>3));
            need((a.phase==='peel')!==separated,'cohort-clearance-phase');
            if(a.phase==='ready')need(a.status==='holding'&&a.reason==='cohort-awaiting-source-admission','cohort-ready');
            const moves=new Map(),destinations=new Set();
            for(const c of army){
                const ds=records.filter(r=>r.type==='action-decision'&&r.channel==='movement'&&r.actorId===c.id),
                    calls=records.filter(r=>r.type==='action-attempt'&&r.channel==='movement'&&r.actorId===c.id);
                need(ds.length===1&&Array.isArray(ds[0].actions)&&ds[0].actions.length<=1,'cohort-movement-ownership');
                const d=ds[0];let q=c;
                if(!d.actions.length)need(d.outcome==='hold'&&d.reason==='flag-raid-route-hold'&&!calls.length,'cohort-owned-hold');
                else{
                    const action=d.actions[0];q=action.target;
                    need(!rest.includes(c)&&a.phase!=='ready'&&a.status==='planned'&&d.outcome==='selected'&&
                        d.reason==='flag-raid-route-step'&&action.method==='move'&&point(q)&&range(c,q)===1,'cohort-owned-step');
                    need(!cs.some(u=>cell(u)===cell(q))&&!z.flags.some(f=>cell(f)===cell(q))&&!destinations.has(cell(q)),'cohort-occupied-step');
                    need(typeof d.decisionId==='string'&&d.decisionId.length>0&&typeof action.actionId==='string'&&action.actionId.length>0&&
                        calls.length===1&&calls[0].decisionId===d.decisionId&&calls[0].actionId===action.actionId&&calls[0].method==='move'&&
                        point(calls[0].target)&&cell(calls[0].target)===cell(q)&&Number.isInteger(calls[0].returnCode),'cohort-move-attempt');
                    destinations.add(cell(q));
                }
                moves.set(c.id,q);
            }
            for(const subset of [group,rest]){
                const healers=subset.filter(c=>part(c,'heal'));
                need(subset.filter(c=>part(c,'attack')||part(c,'ranged_attack')).every(c=>healers.some(h=>
                    [c,moves.get(c.id)].every(p=>[h,moves.get(h.id)].every(q=>range(p,q)<=3)))),'cohort-independent-support');
            }
            const foes=cs.filter(c=>!c.my&&(part(c,'attack')||part(c,'ranged_attack')));
            need(army.every(c=>[c,moves.get(c.id)].every(p=>foes.every(e=>range(p,e)-(part(e,'ranged_attack')?3:1)-(part(e,'move')?1:0)>=8))),'cohort-pressure');
            if(old&&old.phase!=='finished'){
                const attempted=previous.records.some(r=>r.type==='action-decision'&&r.channel==='movement'&&ids.includes(r.actorId)&&r.actions?.length);
                const moved=group.some(c=>cell(c)!==cell(previous.state.creeps.find(p=>p.id===c.id)));
                stalls=attempted&&!moved?stalls+1:0;need(stalls<3,'cohort-stall-retirement');
            }
            tickIds.push(tick);previous={state:z,records};
        }catch(error){issues.push({tick,code:error.message});previous=null;}
        lastTick=tick;
    }
    return {checksPassed:issues.length===0&&unknown.length===0,nativeAcceptance:false,issues,unknown,tickIds,gaps,
        limitations:'Additive public marker checks only; no exact source, full raid/map/birth/tactics, preparation graph, CPU or competitive acceptance.'};
}
