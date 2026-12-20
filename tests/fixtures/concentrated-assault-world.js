// Invented five-member contact geometry; no replay or combat resolution.
import {meleeRecoveryWorld,range} from './local-melee-recovery-world.js';
export function world(symmetry=0){
    const w=meleeRecoveryWorld(symmetry),o=w.o;
    Object.assign(w.goal,w.project({x:75,y:70}));
    w.goal=o.flags.find(f=>f.id==='north');Object.assign(w.goal,w.project({x:50,y:40}));
    w.group.push(o.myCreeps.find(c=>c.id==='guardM2'));Object.assign(w.group[4],w.project({x:24,y:40}));
    o.myCreeps.filter(c=>!w.group.includes(c)).forEach((c,i)=>Object.assign(c,w.project({x:10+i%4,y:10+Math.floor(i/4)})));
    const defenders=['foe3','foe1','foe2','foe0'].map(id=>o.enemies.find(c=>c.id===id));
    [[50,40],[51,39],[51,41],[52,40]].forEach(([x,y],i)=>Object.assign(defenders[i],w.project({x,y})));
    for(const[id,x,y]of [['foe4',75,70],['foe6',75,71],['foe9',74,70],['foe11',74,71],
        ['foe7',9,90],['foe8',9,89],['foe10',8,89]])Object.assign(o.enemies.find(c=>c.id===id),w.project({x,y}));
    w.calls=[];
    for(const c of o.creeps){
        c.getRangeTo=p=>range(c,p);
        c.move=d=>{w.calls.push({actor:c.id,method:'move',direction:d});return 0;};
        c.moveTo=p=>{w.calls.push({actor:c.id,method:'moveTo',target:p.id});return 0;};
        for(const method of ['attack','rangedAttack','heal','rangedHeal']) c[method]=p=>{
            w.calls.push({actor:c.id,method,target:p.id});return 0;
        };
    }
    return w;
}
