// Offline inputs only. Reconstruct active counts, never infer damage or actual displacement.
import { registerHooks } from 'node:module';
import { readFileSync } from 'node:fs';

const api = new Map([
    ['game', 'export const arenaInfo={name:"Pain and Gain",level:1,season:"4",ticksLimit:2000,cpuTimeLimit:100000000,cpuTimeLimitFirstTick:1000000000}'],
    ['game/utils', `export const getObjectsByPrototype=p=>globalThis.objects.get(p),
        getObjects=()=>[...globalThis.objects.values()].flat(), getTerrainAt=({x,y})=>globalThis.rows?.[y][x]??0,
        getTicks=()=>globalThis.tick, getCpuTime=()=>1234567`],
    ['game/path-finder', 'export const searchPath=()=>({path:[],incomplete:true})'],
    ['game/constants', 'export const EFF_ATTACK_MODIFIER="eff_attack_modifier"'],
    ['game/prototypes', 'export class Creep {}'],
    ['arena/season_4/pain_and_gain/basic', 'export class ScoreFlag {}'],
]);
registerHooks({resolve(name, context, next) {
    return api.has(name) ? {url:'data:text/javascript,'+encodeURIComponent(api.get(name)), shortCircuit:true} : next(name, context);
}});
const { Creep } = await import('game/prototypes');
const { ScoreFlag } = await import('arena/season_4/pain_and_gain/basic');
const { runTick } = await import('../../src/loop.js');

function synthetic(tick) {
    const flags = ['damage_taken','heal','heal','attack','attack','ranged_attack','ranged_attack'].map((effect,i) =>
        ({id:'f'+i,x:40+i,y:50,owner:i===0 && tick>1?'me':'neutral',effectType:'eff_'+effect+'_modifier',
            scorePerTick:i===0?5:i<3?4:3}));
    const creeps = Array.from({length:28}, (_,i) => {
        const n = i%14, role = n<4?'attack':n<9?'ranged_attack':n<12?'heal':null;
        const activeBodyParts = role ? {move:6,[role]:6} : {move:1};
        const hitsMax = role ? 1200 : 100;
        return {id:'c'+i,my:i<14,x:10+n,y:i<14?40:70,hits:hitsMax,hitsMax,fatigue:0,activeBodyParts};
    });
    function place(i,x,y) { Object.assign(creeps[i],{x,y}); }
    place(0,20,16); place(9,20,13); place(14,20,20);
    place(4,18,19); place(5,18,20); place(15,21,21);
    if (tick>=2) Object.assign(creeps[14],{hits:50,activeBodyParts:{move:1}});
    if (tick>=3) Object.assign(creeps[9],{x:20,y:14,fatigue:tick===3?1:0});
    if (tick>=5) creeps[0].hits=1170;
    return {tick,creeps,flags};
}

const input = JSON.parse(readFileSync(0,'utf8'));
globalThis.rows = input.rows;
const frames = input.frames ?? Array.from({length:input.count},(_,i)=>synthetic(i+1));
const birth = new Map(frames[0].creeps.map(c=>[c.id,c.activeBodyParts]));
for (const frame of frames) {
    const flags = frame.flags.map(f=>Object.assign(new ScoreFlag(), f, {exists:true,
        my:f.owner==='neutral'?undefined:f.owner==='me'}));
    const creeps = frame.creeps.map(c=>{
        const body = Object.entries(birth.get(c.id)).flatMap(([type,count]) =>
            Array.from({length:count},(_,i)=>({type,hits:i<(c.activeBodyParts[type]??0)?1:0})));
        const actor = Object.assign(new Creep(), c, {body,exists:true,
            getRangeTo(t){return Math.max(Math.abs(this.x-t.x),Math.abs(this.y-t.y));}});
        for (const method of ['moveTo','move','attack','rangedAttack','heal','rangedHeal'])
            actor[method]=()=>frame.returns?.[c.id]?.[method] ?? 0;
        return actor;
    });
    globalThis.tick = frame.tick;
    globalThis.objects = new Map([[Creep,creeps],[ScoreFlag,flags]]);
    runTick();
}
