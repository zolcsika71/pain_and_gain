// Shared declared posture; no match evidence, commands or engine outcomes.
import {world} from './healing-generated-world.js';
import {presetFixture} from './secondary-generated-world.js';
const frontIds=['bow1','bow2','guardR0','guardR1','guardR2'];
export function front(a,b,{mirror=false,modifiers=0,returns={}}={}){
    const positions={guardH1:[22,29],medic:[22,31],guardH2:[22,30],guardM0:[20,28],guardM1:[20,29],blade:[20,31],guardM2:[20,32],scout1:[5,5],scout2:[6,5]};
    frontIds.forEach((id,i)=>positions[id]=[23,28+i]);
    const specs=presetFixture().myCreeps.map(c=>({id:c.id,x:positions[c.id][0],y:positions[c.id][1],
        parts:c.body.reduce((n,p)=>(n[p.type]=(n[p.type]??0)+1,n),{}),deficit:60*((c.id===frontIds[a]?1:0)+(c.id===frontIds[b]?1:0))}));
    const enemies=[{id:'m',x:27,y:30,parts:{move:8,attack:8}},
        {id:'r1',x:26,y:29,parts:{move:6,ranged_attack:6}},{id:'r2',x:26,y:31,parts:{move:6,ranged_attack:6}},
        {id:'h',x:27,y:29,parts:{move:6,heal:6}}];
    let remaining=modifiers;
    const flags=presetFixture().flags.map(f=>({...f,exists:true,my:f.scorePerTick===3||f.effectType==='eff_heal_modifier'&&remaining-->0}));
    if(mirror)for(const c of [...specs,...enemies,...flags])Object.assign(c,{x:99-c.x,y:99-c.y});
    return world(specs,{enemies,flags,returns});
}
