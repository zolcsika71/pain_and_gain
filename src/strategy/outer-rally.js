// One early territorial rally, selected from observations. This changes only
// ordinary fallback objectives; existing combat/healing/retreat/escort still win.
const range=(a,b)=>Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y));
const point=p=>p&&Number.isInteger(p.x)&&Number.isInteger(p.y)&&p.x>=0&&p.y>=0&&p.x<100&&p.y<100;
const living=c=>c.hits>0&&c.exists!==false;
const part=(c,type)=>c.body.filter(p=>p.type===type&&p.hits>0).length;
const weapon=c=>part(c,'attack')||part(c,'ranged_attack');
const effects={eff_attack_modifier:{part:'attack',power:30,debit:.2,score:3},
    eff_ranged_attack_modifier:{part:'ranged_attack',power:10,debit:.2,score:3},
    eff_heal_modifier:{part:'heal',power:12,debit:.25,score:4}};
const compare=(a,b)=>{for(let i=0;i<a.length;i++)if(a[i]!==b[i])return a[i]-b[i];return 0;};
export function planOuterRally(observation,previous=null,compatible=false){
    const tick=observation?.tick,flags=observation?.flags;
    const finish=reason=>({state:{...previous,phase:'finished',reason,lastTick:tick},flag:null});
    if(compatible!==true)return finish('incompatible-configuration');
    if(previous?.phase==='finished')return {state:previous,flag:null};
    if(!Number.isSafeInteger(tick)||tick<1||tick>2000||previous&&tick>previous.lastTick+1)return finish('observation-gap');
    if(!Array.isArray(flags)||flags.length!==7||new Set(flags.map(f=>f?.id)).size!==7||
        flags.some(f=>!point(f)||typeof f.id!=='string'||!f.id.length||f.id.length>128||f.exists===false||![true,false,undefined].includes(f.my)))return finish('flags-unavailable');
    const expected={eff_damage_taken_modifier:[1,5],eff_attack_modifier:[2,3],eff_ranged_attack_modifier:[2,3],eff_heal_modifier:[2,4]};
    if(flags.some(f=>!Object.hasOwn(expected,f.effectType)||f.scorePerTick!==expected[f.effectType][1])||
        Object.entries(expected).some(([type,[count]])=>flags.filter(f=>f.effectType===type).length!==count))return finish('flags-unavailable');
    if(previous){
        const flag=flags.find(f=>f.id===previous.targetId);
        if(!flag||flag.effectType!==previous.effectType||flag.scorePerTick!==previous.scorePerTick||flag.my===false)return finish('target-changed');
        return {state:{...previous,lastTick:tick,phase:flag.my===true?'holding':'travel'},flag};
    }
    if(tick!==1||flags.some(f=>f.my!==undefined))return finish('initial-admission');
    const friends=observation.myCreeps,foes=observation.enemies;
    const valid=c=>c&&point(c)&&typeof c.id==='string'&&c.id.length<=128&&living(c)&&Array.isArray(c.body)&&c.body.length>0&&c.body.length<=50&&c.body.every(p=>p&&['move','tough','attack','ranged_attack','heal'].includes(p.type)&&Number.isFinite(p.hits)&&p.hits>=0&&p.hits<=100);
    if(!Array.isArray(friends)||friends.length!==14||!Array.isArray(foes)||foes.length>14||
        ![...friends,...foes].every(valid)||new Set([...friends,...foes].map(c=>c.id)).size!==friends.length+foes.length)return finish('roster-unavailable');
    const combat=friends.filter(c=>weapon(c)||part(c,'heal')),armed=foes.filter(weapon);
    if(combat.length!==12||!armed.length||!combat.some(c=>part(c,'heal')))return finish('quorum-unavailable');
    let best=null,tied=false;
    for(const flag of flags){
        const rule=effects[flag.effectType];if(!rule||flag.scorePerTick!==rule.score)continue;
        const own=Math.max(...combat.map(c=>range(c,flag))),enemy=Math.min(...armed.map(c=>range(c,flag))),margin=enemy-own;
        if(margin<8||enemy<=8)continue;
        const debit=combat.reduce((sum,c)=>sum+part(c,rule.part)*rule.power*rule.debit,0);
        const score=[own,debit/rule.score,-margin];
        if(!best||compare(score,best.score)<0){best={flag,score};tied=false;}
        else if(compare(score,best.score)===0)tied=true;
    }
    if(!best||tied)return finish(tied?'ambiguous-target':'no-arrival-advantage');
    const flag=best.flag;
    return {state:{phase:'travel',targetId:flag.id,effectType:flag.effectType,scorePerTick:flag.scorePerTick,startedAt:tick,lastTick:tick},flag};
}
