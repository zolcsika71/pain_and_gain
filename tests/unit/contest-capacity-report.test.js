// Generated intact rosters only. No payload readers or combat simulation.
import test from 'node:test';
import assert from 'node:assert/strict';
import {contestCapacityReport} from '../../tools/contest-capacity-report.js';
import {presetFixture} from '../fixtures/secondary-generated-world.js';
import {planFlagContest} from '../../src/strategy/flag-raid-contest.js';

function snapshot() {
    const w = presetFixture();
    const flags = w.flags.map(f=>({...f,owner:f.scorePerTick === 3 ? 'me' : 'enemy'}));
    // Separate three guarded targets; all other enemies are remote reserves.
    const north = flags.find(f=>f.id === 'north'); Object.assign(north,{x:80,y:10});
    Object.assign(flags.find(f=>f.id === 'south'),{x:10,y:80});
    const group = w.enemies.filter(c=>['foe0','foe1','foe2','foe3'].includes(c.id));
    group.forEach((c,i)=>Object.assign(c,{x:80+i%2,y:10+Math.floor(i/2)}));
    const creeps = [...w.myCreeps,...w.enemies].map(c=>({...c,activeBodyParts:c.body.reduce((n,p)=>{
        n[p.type]=(n[p.type]??0)+1;return n;
    },{})}));
    return {type:'game-state',phase:'before-actions',buildId:'a'.repeat(64),tick:500,creeps,flags};
}
const north = r => r.targets.find(f=>f.flagId === 'north');
const close = (a,b) => assert(Math.abs(a-b)<1e-9,`${a} != ${b}`);

test('three weapons cannot pass the observed 12:13 guarded-flag strength shape',()=>{
    const z=snapshot(),before=structuredClone(z),r=contestCapacityReport(z),n=north(r);
    assert.deepEqual(z,before);assert.deepEqual(r.income,[12,13]);assert.equal(r.groupMemberCap,4);
    close(n.before.maximumQuartetOutgoing,475.2);close(n.before.incoming,360);close(n.before.healing,36);
    close(n.before.threshold,495);close(n.afterCapture.threshold,517.5);
    assert.equal(n.quartetStrengthImpossible,true);assert.equal(n.captureStableQuartetImpossible,true);
    assert.equal(n.minimumNominalForce.members,5);assert.equal(n.minimumNominalForce.weaponIds.length,4);
    n.minimumNominalForce.outgoing.forEach(n=>close(n,633.6));assert.equal(r.work.subsets,3*511);
});
test('optimistic force can include every weapon, but never duplicates a healer as damage',()=>{
    const z=snapshot(),r=contestCapacityReport(z);
    for(const target of r.targets) for(const id of target.minimumNominalForce?.weaponIds??[]) {
        const c=z.creeps.find(c=>c.id===id);assert.equal(c.my,true);assert(!c.activeBodyParts.heal);
    }
    assert.match(r.limitations,/No admission/);
});
test('capture relief can invalidate a force that passes current strength',()=>{
    const z=snapshot();
    // Three melee + one ranged = 514.8: exceeds495, fails517.5.
    const remove=z.creeps.find(c=>c.id==='guardM2');remove.my=false;Object.assign(remove,{x:95,y:70});
    // Keep enemy roster bounded by removing a remote scout.
    z.creeps=z.creeps.filter(c=>c.id!=='foe13');
    const n=north(contestCapacityReport(z));assert.equal(n.minimumNominalForce.weaponIds.length,5);
    close(n.minimumNominalForce.outgoing[0],554.4);
});
test('strict equality remains a refusal',()=>{
    const z=snapshot();
    // No owned penalties: three ranged60 supply180; melee120 + heal24 => threshold180.
    z.flags.forEach(f=>f.owner='neutral');
    z.creeps=z.creeps.filter(c=>c.my && (c.activeBodyParts.ranged_attack || c.activeBodyParts.heal));
    const foe=(id,parts,x,y)=>({id,my:false,x,y,fatigue:0,activeBodyParts:parts,
        hits:Object.values(parts).reduce((a,b)=>a+b)*100,hitsMax:Object.values(parts).reduce((a,b)=>a+b)*100});
    z.creeps.push(foe('guard',{attack:4,move:4},80,10),foe('support',{heal:2,move:2},81,10));
    const n=north(contestCapacityReport(z));close(n.before.maximumQuartetOutgoing,180);close(n.before.threshold,180);
    assert.equal(n.quartetStrengthImpossible,true);
});
test('runtime ordinary assessment agrees with independent damage arithmetic',()=>{
    const z=snapshot(),o={tick:z.tick,creeps:z.creeps,myCreeps:z.creeps.filter(c=>c.my),enemies:z.creeps.filter(c=>!c.my),
        flags:z.flags.map(f=>({...f,my:f.owner==='me'?true:f.owner==='enemy'?false:undefined}))};
    const group=['medic','bow1','bow2','guardR0'].map(id=>o.myCreeps.find(c=>c.id===id));
    const p=planFlagContest(o,{phase:'active',mode:'contest',flagId:'north',ids:group.map(c=>c.id),started:499,
        defenseStarted:null,arrivalWait:null,stalls:0,enemyHits:0,owner:'enemy'},null,
        {occupied:new Set(),read:()=>{throw Error('no movement should be selected');}});
    assert.equal(p.diagnostic.reason,'unfavourable-strength');assert.equal(p.moves.size,0);
    // A second generated target with just one melee validates the positive arithmetic.
    o.enemies=o.enemies.filter(c=>c.id==='foe3');o.creeps=[...o.myCreeps,...o.enemies];
    o.flags.forEach(f=>{f.my=f.id==='east'?true:undefined;});
    const g=['medic','blade','guardM0','guardM1'].map(id=>o.myCreeps.find(c=>c.id===id));
    const positions=[[65,10],[66,10],[65,11],[66,11]];g.forEach((c,i)=>Object.assign(c,{x:positions[i][0],y:positions[i][1]}));
    o.flags.find(f=>f.id==='north').my=false;Object.assign(o.enemies[0],{x:80,y:10});
    const active={phase:'active',mode:'contest',localMelee:true,flagId:'north',ids:g.map(c=>c.id),started:499,
        defenseStarted:null,arrivalWait:null,stalls:0,enemyHits:1600,owner:'enemy'};
    const result=planFlagContest(o,active,null,{localGroup:true,groupTravelDetour:true,occupied:new Set(o.creeps.map(c=>`${c.x},${c.y}`)),read:()=>1});
    close(result.diagnostic.strength[0],576);close(result.diagnostic.strength[1],240);close(result.diagnostic.strength[2],0);
    const actual={...z,creeps:o.creeps,flags:o.flags.map(f=>({...f,owner:f.my===true?'me':f.my===false?'enemy':'neutral'}))};
    const n=north(contestCapacityReport(actual));close(n.before.maximumQuartetOutgoing,result.diagnostic.strength[0]);
    close(n.before.incoming,result.diagnostic.strength[1]);
});
test('geometry reflection and input permutation do not alter the result',()=>{
    const z=snapshot(),before=contestCapacityReport(z);
    for(const c of [...z.creeps,...z.flags]) {c.x=99-c.x;c.y=99-c.y;}
    z.creeps.reverse();z.flags.reverse();assert.deepEqual(contestCapacityReport(z),before);
});
test('without a functioning pure healer no nominal force is returned',()=>{
    const z=snapshot();z.creeps=z.creeps.filter(c=>!c.my||!c.activeBodyParts.heal);
    assert(contestCapacityReport(z).targets.every(t=>t.minimumNominalForce===null));
});
test('additional target reserves can only worsen the necessary strength condition',()=>{
    const z=snapshot(),before=north(contestCapacityReport(z));
    const reserve=z.creeps.find(c=>c.id==='foe4');Object.assign(reserve,{x:82,y:10});
    const after=north(contestCapacityReport(z));
    assert(after.before.threshold>before.before.threshold);assert.equal(after.quartetStrengthImpossible,true);
    assert.equal(after.minimumNominalForce.members,10);
});
test('unarmed defenders contribute neither imaginary incoming damage nor healing',()=>{
    const z=snapshot();z.creeps=z.creeps.filter(c=>c.my||c.id==='foe13');
    Object.assign(z.creeps.find(c=>!c.my),{x:80,y:10});
    const n=north(contestCapacityReport(z));assert.equal(n.before.threshold,0);
    assert.equal(n.minimumNominalForce.members,2);assert.equal(n.quartetStrengthImpossible,false);
});
for(const [name,mutate] of [
    ['injured nominal role unknown',z=>z.creeps[0].hits--],
    ['body counts exceed HP',z=>z.creeps[0].activeBodyParts.attack=1],
    ['unknown body type',z=>z.creeps[0].activeBodyParts.work=0],
    ['unknown ownership',z=>z.flags[0].owner=null],
    ['wrong score',z=>z.flags[0].scorePerTick=4],
    ['missing flag',z=>z.flags.pop()],
    ['duplicate unit',z=>z.creeps[1].id=z.creeps[0].id],
    ['overlapping cells',z=>Object.assign(z.creeps[1],{x:z.creeps[0].x,y:z.creeps[0].y})],
    ['unknown build',z=>z.buildId='unknown'],
])test(`rejects ${name}`,()=>{const z=snapshot();mutate(z);assert.throws(()=>contestCapacityReport(z));});
