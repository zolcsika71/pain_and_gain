// One tick-local supported escape pair. Inputs are validated by flag-raid.js;
// choices reuse its admitted cells. Failure leaves its original map untouched.
const range=(a,b)=>Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y));
const cell=p=>p.y*100+p.x;
const live=c=>c.exists!==false&&c.hits>0;
const has=(c,t)=>c.body.some(p=>p.type===t&&p.hits>0);
const weapon=c=>has(c,'attack')||has(c,'ranged_attack');
const nominal=(c,t)=>c.body.some(p=>p.type===t);
const compare=(a,b)=>{for(let i=0;i<a.length;i++)if(a[i]!==b[i])return a[i]-b[i];return 0;};
export const pairEscapeLimits=Object.freeze({links:196,allyChecks:196,assignments:81,supportPairs:324});

export function selectPairEscape({friends,choices,moves,reserved,contest,previousContest}) {
    const work={links:0,allyChecks:0,assignments:0,supportPairs:0};
    const result=reason=>({reason,work});
    if(friends.length>14)return result('work-limit');
    const healers=friends.filter(c=>live(c)&&has(c,'heal'));
    const fighters=friends.filter(c=>live(c)&&weapon(c));
    const byHealer=new Map(),byFighter=new Map();
    for(const h of healers)for(const f of fighters){
        if(work.links>=pairEscapeLimits.links)return result('work-limit');
        work.links++;
        if(h!==f&&range(h,f)<=3){
            if(!byHealer.has(h))byHealer.set(h,[]);byHealer.get(h).push(f);
            if(!byFighter.has(f))byFighter.set(f,[]);byFighter.get(f).push(h);
        }
    }
    const owned=new Set([...contest.moves.keys(),...(contest.state?.ids??[]),...(previousContest?.ids??[])]);
    const pairs=[];
    for(const h of healers){
        const fs=byHealer.get(h)??[];
        if(fs.length!==1||nominal(h,'attack')||nominal(h,'ranged_attack')||h.hits*5<h.hitsMax*4)continue;
        const f=fs[0];
        if(nominal(f,'heal')||byFighter.get(f).length!==1||owned.has(h.id)||owned.has(f.id))continue;
        let otherInjury=false;
        for(const c of friends){
            if(work.allyChecks>=pairEscapeLimits.allyChecks)return result('work-limit');
            work.allyChecks++;
            if(c!==h&&c!==f&&live(c)&&c.hits<c.hitsMax&&range(h,c)<=3){otherInjury=true;break;}
        }
        if(otherInjury)continue;
        const hc=choices.get(h.id),fc=choices.get(f.id);
        // Only ordinary buffered evasion: no new quiet-travel owner and no
        // intervention in urgent danger. Holds remain current occupied cells.
        if(!hc||!fc||hc.current<3||fc.current<3)continue;
        pairs.push({h,f,hc,fc});
    }
    if(pairs.length!==1)return result(pairs.length?'ambiguous-pairs':'no-pair');
    const {h,f,hc,fc}=pairs[0];
    if(hc.options.length>9||fc.options.length>9)return result('work-limit');
    const blocked=new Set(reserved);
    for(const c of [h,f]){const prior=moves.get(c.id);if(prior)blocked.delete(cell(prior));}
    for(const [id,p]of moves)if(p&&id!==h.id&&id!==f.id)blocked.add(cell(p));
    for(const [id,p]of contest.moves)if(p&&id!==h.id&&id!==f.id)blocked.add(cell(p));
    const supportRange=range(h,f)<=1?1:3;
    let best=null;
    for(const hp of hc.options)for(const fp of fc.options){
        if(work.assignments>=pairEscapeLimits.assignments)return result('work-limit');
        work.assignments++;
        if(hp.p&&blocked.has(cell(hp.p))||fp.p&&blocked.has(cell(fp.p)))continue;
        const hn=hp.p??h,fn=fp.p??f;
        if(cell(hn)===cell(fn))continue;
        const gain=hp.safety-hc.current+fp.safety-fc.current;
        if(gain<=0)continue; // Never introduce an all-hold or zero-progress pair.
        let supported=true;
        for(const a of [h,hn])for(const b of [f,fn]){
            if(work.supportPairs>=pairEscapeLimits.supportPairs)return result('work-limit');
            work.supportPairs++;if(range(a,b)>supportRange)supported=false;
        }
        if(!supported)continue;
        // Prefer worst-member separation, then total gain and moving members.
        // Geometric ordering only settles otherwise identical certificates.
        const score=[Math.min(hp.safety,fp.safety),gain,Number(!!hp.p)+Number(!!fp.p),
            -range(hn,fn),-hn.y,-hn.x,-fn.y,-fn.x];
        if(!best||compare(score,best.score)>0)best={hp,fp,score};
    }
    if(!best)return result('no-supported-progress');
    for(const c of [h,f]){const prior=moves.get(c.id);if(prior)reserved.delete(cell(prior));}
    for(const [c,p]of [[h,best.hp.p],[f,best.fp.p]]){
        moves.set(c.id,p);if(p)reserved.add(cell(p));
    }
    return {...result('supported'),ids:[h.id,f.id]};
}

