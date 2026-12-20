// Invented diagonal choke between two open areas. No retained match reader.
import {meleeRecoveryWorld,cell} from './local-melee-recovery-world.js';
export function stagingPassageWorld(symmetry=0,width=1,length=14){
    const w=meleeRecoveryWorld(symmetry);
    [[76,37],[77,38],[76,39],[75,35]].forEach(([x,y],i)=>Object.assign(w.group[i],w.project({x,y})));
    Object.assign(w.goal,w.project({x:13,y:64}));Object.assign(w.guard,{x:w.goal.x,y:w.goal.y});
    for(const [id,x,y]of [['foe6',91,8],['foe7',9,90]])Object.assign(w.o.enemies.find(c=>c.id===id),w.project({x,y}));
    w.o.flags.filter(f=>!['centre','north','south'].includes(f.id)).forEach((f,i)=>Object.assign(f,w.project({x:20+i*2,y:20})));
    const walls=new Set();
    for(let y=40;y<40+length;y++)for(let x=0;x<100;x++)if(x<76-(y-40)||x>=76-(y-40)+width)walls.add(cell(w.project({x,y})));
    w.read=p=>walls.has(cell(p))?1:0;
    return w;
}
