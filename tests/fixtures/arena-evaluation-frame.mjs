// Generates observations through the actual configured loop; no Arena game.
import {writeFileSync} from 'node:fs';
import {mock} from 'node:test';
import {adoptionFlow} from './opening-adoption-flow-world.js';
const w=await adoptionFlow({mock},{opening:false,probe:false,adoption:false,configurationOverrides:{flagRaidExperiment:true,raidGroupTravelDetourExperiment:true},configure(w){
 w.myCreeps.forEach((c,i)=>Object.assign(c,{x:10+i%4,y:80+Math.floor(i/4),fatigue:1}));
 const ids=['medic','blade','guardM0','guardM1','guardM2'];[[40,50],[43,50],[43,49],[43,51],[42,52]].forEach(([x,y],i)=>Object.assign(w.actor(ids[i]),{x,y,fatigue:0}));
 w.flags.forEach(f=>f.my=true);Object.assign(w.flags[0],{x:30,y:50,my:undefined});w.spacing.terrainAt=()=>0;
}});w.searchPath=()=>{throw Error('unexpected search')};w.step(1);const frame={snapshot:w.game,records:w.logs};mock.reset();writeFileSync(process.argv[2],JSON.stringify(frame)+'\n',{flag:'wx'});console.log(JSON.stringify(frame.snapshot.flagRaid.meleeTravel));
