// Invented contact observations, not a reconstruction or movement simulator.
import test from 'node:test';
import assert from 'node:assert/strict';
import {adoptionFlow} from '../fixtures/opening-adoption-flow-world.js';
import * as configuration from '../../src/config.js';
import {prepareFirstContactApproaches} from '../../src/tactics/first-contact-approach.js';
import {validActionDecision,validActionAttempt,summarizeDiagnosticCoverage} from '../../tools/replay-logs.js';

const range=(a,b)=>Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y));
const point=c=>({x:c.x,y:c.y}),cell=c=>`${c.x},${c.y}`;
const front='blade',medic='guardH2';
const movement=(w,id)=>w.calls.filter(c=>c.id===id&&['move','moveTo'].includes(c.method));
const decision=(w,id)=>w.logs.find(d=>d.type==='action-decision'&&d.channel==='movement'&&d.actorId===id);
const tactics=w=>w.calls.filter(c=>!['move','moveTo'].includes(c.method));
function contact(w,{role='attack',healerX=23,targetX=18,rotate=false}={}){
    w.myCreeps.forEach((c,i)=>Object.assign(c,{x:50+i%5,y:50+Math.floor(i/5)}));
    w.enemies.forEach((c,i)=>Object.assign(c,{x:80+i%4,y:80+Math.floor(i/4)}));
    const c=w.actor(front);Object.assign(c,{x:20,y:20});
    if(role==='ranged_attack'){
        // Exchange complete preset bodies/HP, preserving the army's actual
        // four melee/five ranged/three healer/two scout composition.
        const ranged=w.actor('bow1');
        for(const key of ['body','hits','hitsMax'])[c[key],ranged[key]]=[ranged[key],c[key]];
    }
    c.hits-=10;c.body.find(p=>p.type===role).hits-=10;
    Object.assign(w.actor(medic),{x:healerX,y:20});
    Object.assign(w.enemies[0],{x:targetX,y:20});
    // Separate captured/neutral flags from every generated starting cell.
    w.flags.forEach((f,i)=>Object.assign(f,{x:70+i,y:10}));
    w.spacing.terrainAt=()=>0;
    if(rotate)for(const c of [...w.myCreeps,...w.enemies,...w.flags])[c.x,c.y]=[99-c.y,c.x];
    w.distinct();
}
const world=(t,options={},enabled=true,extra={})=>adoptionFlow(t,{opening:false,probe:false,adoption:false,
    configurationOverrides:{firstContactApproachExperiment:enabled,...extra},configure:w=>contact(w,options)});
function frame(w,tick){
    const before=JSON.stringify(w.spacing.creeps.map(c=>[c.id,c.x,c.y,c.hits,c.body]));w.step(tick);
    assert.equal(JSON.stringify(w.spacing.creeps.map(c=>[c.id,c.x,c.y,c.hits,c.body])),before);
    assert.equal(w.requests.length,0);
    for(const c of w.myCreeps){assert(movement(w,c.id).length<=1);
        assert.equal(w.logs.filter(d=>d.type==='action-decision'&&d.channel==='movement'&&d.actorId===c.id).length,1);}
    const diagnostics=w.logs.filter(d=>['membership-baseline','membership-change','action-decision','action-attempt','runtime-cpu','evidence-coverage'].includes(d.type));
    for(const d of diagnostics){
        if(d.type==='action-decision')assert(validActionDecision(d));
        if(d.type==='action-attempt')assert(validActionAttempt(d));
    }
    const coverage=summarizeDiagnosticCoverage([JSON.stringify(w.game)],diagnostics.map(entry=>({type:entry.type,entry,raw:JSON.stringify(entry)})));
    assert.deepEqual(coverage.completeTicks,[tick]);assert.deepEqual(coverage.correlationIssues,[]);
}

test('the checked-in option is inactive and escort is unchanged',()=>{
    assert.equal(configuration.firstContactApproachExperiment,false);
    assert.equal(configuration.oneHealerEscortExperiment,true);
});

for(const [role,targetX]of [['attack',18],['ranged_attack',16]]){
    test(`${role}: unguarded approach admits a declared support-losing observation`,async t=>{
        const w=await world(t,{role,targetX},false);frame(w,1);
        assert.equal(decision(w,front).reason,'combat-approach');
        assert.equal(movement(w,front)[0].method,'moveTo');
        assert.equal(decision(w,medic).reason,'injured-ally-in-range');
        assert.equal(range(w.actor(front),w.actor(medic)),3);
        const next={x:19,y:20};assert.equal(range(w.actor(front),next),1);
        assert(!w.spacing.creeps.some(c=>cell(c)===cell(next)));
        assert.equal(range(next,w.actor(medic)),4,'a possible supplied adjacent observation loses support');
    });
    test(`${role}: real configuration shares two pauses then releases, never resetting on retarget`,async t=>{
        const w=await world(t,{role,targetX});
        for(let tick=1;tick<=2;tick++){
            frame(w,tick);assert.equal(decision(w,front).reason,'await-contact-support');
            assert.equal(movement(w,front).length,0);
        }
        w.enemies[0].id='new-target';
        frame(w,3);assert.equal(decision(w,front).reason,'combat-approach');
        frame(w,4);assert.equal(decision(w,front).reason,'combat-approach');
        frame(w,1);assert.equal(decision(w,front).reason,'await-contact-support');
    });
    test(`${role}: supported adjacent progress retains exact healer/tactical calls`,async t=>{
        const options={role,targetX,healerX:22};
        const off=await world(t,options,false);frame(off,1);const old=tactics(off);
        const on=await world(t,options);frame(on,1);
        assert.equal(decision(on,front).reason,'supported-combat-step');
        assert.equal(movement(on,front)[0].method,'move');
        const next=point(decision(on,front).actions[0].target);
        assert.deepEqual(next,{x:19,y:20});
        for(const c of [on.actor(front),next])assert(range(c,on.actor(medic))<=3);
        assert.deepEqual(tactics(on),old);assert.equal(movement(on,medic).length,0);
        assert.equal(on.spacing.terrainAt(next),0);
        assert(!on.spacing.creeps.some(c=>cell(c)===cell(next)));
        Object.assign(on.actor(front),next);on.distinct();frame(on,2);
        assert.equal(decision(on,front).reason,'combat-in-range');
        assert(on.calls.some(c=>c.id===front&&c.method===(role==='attack'?'attack':'rangedAttack')));
    });
}

test('geometry rotates without a fixed world direction or opponent ID',async t=>{
    const w=await world(t,{healerX:22,rotate:true});frame(w,1);
    assert.equal(decision(w,front).reason,'supported-combat-step');
    assert.deepEqual(point(decision(w,front).actions[0].target),{x:79,y:19});
});

test('disabled option preserves movement, healing and combat with blocked exits',async t=>{
    const w=await world(t,{},false);w.spacing.terrainAt=()=>1;frame(w,1);
    assert.equal(decision(w,front).reason,'combat-approach');
    assert.equal(movement(w,front)[0].method,'moveTo');
    assert(w.calls.some(c=>c.id===medic&&c.method==='rangedHeal'&&c.target===front));
});

for(const returnCode of [-11,null,0])test(`direct call ${returnCode}: an unchanged next observation does not imply displacement or replenish waits`,async t=>{
    const w=await world(t,{healerX:22});w.returns.set(front,returnCode);frame(w,1);
    const before=point(w.actor(front));
    assert.equal(decision(w,front).reason,'supported-combat-step');
    assert.equal(w.logs.find(d=>d.type==='action-attempt'&&d.actorId===front&&d.channel==='movement').returnCode,returnCode);
    frame(w,2);assert.deepEqual(point(w.actor(front)),before);
    assert.equal(decision(w,front).reason,'supported-combat-step');assert.equal(movement(w,front).length,1);
});

test('higher priority healer retreat stays exact and the approach checks its opaque outcomes',async t=>{
    const configure=w=>{
        contact(w,{healerX:22});Object.assign(w.enemies[1],{x:23,y:23});
        // The sole ordinary retreat goal is23,19. The unchanged moveTo may
        // nevertheless stay or enter any neighbour; no first path cell is guessed.
        const occupied=new Set(w.spacing.creeps.map(cell));
        w.spacing.terrainAt=(p,y)=>{p=typeof p==='number'?{x:p,y}:p;
            return range(p,w.actor(medic))===1&&cell(p)!=='23,19'&&!occupied.has(cell(p))?1:0;};
    };
    const make=enabled=>adoptionFlow(t,{opening:false,probe:false,adoption:false,
        configurationOverrides:{firstContactApproachExperiment:enabled},configure});
    const off=await make(false);frame(off,1);const original=movement(off,medic);
    const on=await make(true);frame(on,1);
    assert.equal(decision(on,medic).reason,'healer-pressure-retreat');assert.deepEqual(movement(on,medic),original);
    assert.deepEqual(tactics(on),tactics(off));
    assert.equal(decision(on,front).reason,'await-contact-support');
});

test('opening and the new option reject before opening route work',async t=>{
    const w=await adoptionFlow(t,{opening:true,probe:false,adoption:false,
        configurationOverrides:{firstContactApproachExperiment:true}});w.step(1);
    assert.equal(w.requests.length,0);assert.equal(w.d.phase,'finished');
    assert(!w.logs.some(d=>['supported-combat-step','await-contact-support'].includes(d.reason)));
});

for(const override of [{twoWingExperiment:true},{combatApproachSupportExperiment:true},{firstContactApproachExperiment:'unknown'}])
    test(`incompatible configuration does not run the new selector: ${JSON.stringify(override)}`,async t=>{
        const w=await world(t,{healerX:22},true,override);frame(w,1);
        assert(!w.logs.some(d=>['supported-combat-step','await-contact-support'].includes(d.reason)));
        if(override.twoWingExperiment)assert.equal(w.game.twoWing.queries,0);
    });

function unit(id,x,y,types){return {id,x,y,my:true,exists:true,hits:200,hitsMax:200,fatigue:0,
    body:types.map(type=>({type,hits:100})),move(){return 0;},getRangeTo(p){return range(this,p);}};}
const approach=(target,spent=0)=>({method:'moveTo',plan:{target,outcome:'selected',reason:'combat-approach',
    targetKind:'creep',engagement:{id:target.id,outsideTicks:0,supportWaitTicks:spent}}});
const hold=()=>({method:null,plan:{target:null,outcome:'hold',reason:'injured-ally-in-range'}});
function small(){
    const m=unit('m',20,20,['attack','move']),h=unit('h',22,20,['heal','move']);
    const e={...unit('e',18,20,['attack','move']),my:false};
    return {friends:[m,h],enemies:[e],prepared:new Map([['m',approach(e)],['h',hold()]]),
        spacing:{creeps:[m,h,e],flags:[],terrainAt:()=>0}};
}
const assess=w=>prepareFirstContactApproaches(w.friends,w.enemies,w.prepared,w.spacing,w.excluded);

test('terrain, current occupancy, neutral flag cells and reservations cannot become direct destinations',()=>{
    for(const block of ['terrain','occupancy','flag','reservation']){
        const w=small();w.spacing.terrainAt=p=>cell(p)==='19,20'?0:1;
        if(block==='terrain')w.spacing.terrainAt=()=>1;
        if(block==='occupancy')w.spacing.creeps.push(unit('block',19,20,['move']));
        if(block==='flag')w.spacing.flags=[{x:19,y:20,my:undefined}];
        if(block==='reservation')w.spacing.reserved=new Set(['19,20']);
        const before=JSON.stringify(w.prepared.get('m')),r=assess(w);
        assert.equal(r.plans.get('m').plan.reason,'await-contact-support',block);
        assert.equal(JSON.stringify(w.prepared.get('m')),before);
    }
});

test('unknown support, malformed observations and excluded owners retain original plans',()=>{
    for(const change of [w=>w.prepared.get('h').method='unsupported',w=>w.excluded=new Set(['h']),
        w=>w.excluded=new Set(['m']),w=>w.prepared.get('m').objectiveOwned=true,
        w=>w.prepared.get('m').engagementOwned=true,w=>w.friends[0].fatigue=1,
        w=>w.friends[0].body.push({type:'heal',hits:0}),w=>w.friends[1].body.push({type:'attack',hits:0}),
        w=>w.friends[0].body[0].hits=0,w=>w.friends[0].exists=false,w=>w.friends[0].move=undefined,
        w=>w.friends[0].body.push(null),w=>w.friends[1].x=NaN,
        w=>w.spacing.flags=null,w=>w.spacing.creeps.push(w.friends[0]),
        w=>w.prepared.get('m').plan.engagement.rejoin={done:false},
        w=>w.prepared.get('m').plan.engagement.supportWaitTicks=2]){
        const w=small();change(w);const original=w.prepared.get('m');assert.equal(assess(w).plans.get('m'),original);
    }
});

test('a terrain exception discards all tentative policy changes',()=>{
    const w=small();w.spacing.terrainAt=()=>{throw Error('controlled terrain failure');};
    assert.equal(assess(w).plans.get('m'),w.prepared.get('m'));
});

test('native-style inherited position/body/health fields remain available to support admission',()=>{
    const w=small();
    for(const c of w.spacing.creeps){
        const prototype={};
        for(const key of ['id','x','y','my','exists','hits','hitsMax','fatigue','body']){
            prototype[key]=c[key];delete c[key];
        }
        Object.setPrototypeOf(c,prototype);
    }
    const r=assess(w);assert.equal(r.plans.get('m').plan.reason,'supported-combat-step');
    assert.deepEqual(r.plans.get('m').plan.target,{x:19,y:20});
});

test('current/next support oracle checks one SAME healer through all independent outcomes',()=>{
    let admitted=0;
    for(const weapon of ['attack','ranged_attack'])for(let dx=-3;dx<=3;dx++)for(let dy=-3;dy<=3;dy++){
        const w=small();w.friends[0].body[0].type=weapon;Object.assign(w.enemies[0],{x:weapon==='attack'?18:16,y:20});
        Object.assign(w.friends[1],{x:20+dx,y:20+dy});
        if(w.spacing.creeps.some((c,i,a)=>a.some((v,j)=>j<i&&cell(c)===cell(v))))continue;
        // Three actual prepared command forms; the independent oracle expands
        // its own envelopes rather than importing policy projection helpers.
        for(const method of [null,'move','moveTo']){
            const h=w.friends[1];w.prepared.set('h',{method,plan:{reason:'injured-ally-in-range',target:method?{x:h.x,y:h.y+1}:null}});
            const r=assess(w),selected=r.plans.get('m');
            assert(r.work.cells<=8&&r.work.supportComparisons<=81);
            if(!['supported-combat-step','await-contact-support'].includes(selected.plan.reason))continue;
            const hp=method==='moveTo'?Array.from({length:9},(_,i)=>({x:h.x+i%3-1,y:h.y+Math.floor(i/3)-1})):
                method==='move'?[point(h),{x:h.x,y:h.y+1}]:[point(h)];
            const mp=[point(w.friends[0]),...(selected.method==='move'?[selected.plan.target]:[])];
            for(const m of mp)for(const p of hp)assert(range(m,p)<=3,JSON.stringify({weapon,dx,dy,method,m,p}));
            admitted++;
        }
    }
    assert(admitted>100);
});

test('maximum observation bounds local work; direct approach destinations stay distinct',()=>{
    const friends=Array.from({length:14},(_,i)=>unit(String(i),20+i%4,20+Math.floor(i/4),i<7?['attack','move']:['heal','move']));
    const e={...unit('enemy',16,21,['attack','move']),my:false};
    const prepared=new Map(friends.map((c,i)=>[c.id,i<7?approach(e):hold()]));
    const {plans,work}=prepareFirstContactApproaches(friends,[e],prepared,{creeps:[...friends,e],flags:[],terrainAt:()=>0});
    assert(work.cells<=112&&work.terrainReads<=112&&work.outcomePoints<=126&&work.supportComparisons<=3969);
    const next=[...plans.values()].filter(r=>r.plan.reason==='supported-combat-step').map(r=>cell(r.plan.target));
    assert(next.length>0);assert.equal(new Set(next).size,next.length);
    const oversized=[...friends,unit('extra',30,30,['move'])];
    assert.equal(prepareFirstContactApproaches(oversized,[e],prepared,{creeps:[...oversized,e],flags:[],terrainAt:()=>0}).work.cells,0);
});

for(let mask=0;mask<4;mask++)test(`real melee/ranged approaches keep shared healer access under partial observations: ${mask}`,async t=>{
    const w=await adoptionFlow(t,{opening:false,probe:false,adoption:false,
        configurationOverrides:{firstContactApproachExperiment:true},configure:w=>{
            contact(w,{healerX:22,targetX:16});Object.assign(w.actor('bow1'),{x:20,y:22});
            Object.assign(w.actor(medic),{x:22,y:21});w.enemies[0].y=21;w.distinct();
        }});frame(w,1);
    const ids=[front,'bow1'],steps=ids.map(id=>({id,...point(decision(w,id).actions[0].target)}));
    assert(ids.every(id=>decision(w,id).reason==='supported-combat-step'));
    assert.equal(new Set(steps.map(cell)).size,2);
    const occupied=new Set(w.spacing.creeps.map(cell));
    for(const [i,next]of steps.entries()){
        assert.equal(range(w.actor(next.id),next),1);assert(!occupied.has(cell(next)));
        assert.equal(w.spacing.terrainAt(next),0);
        if(mask&(1<<i))Object.assign(w.actor(next.id),point(next));
    }
    for(const id of ids)assert(range(w.actor(id),w.actor(medic))<=3);
    w.distinct();frame(w,2);
    assert(w.calls.some(c=>c.id===medic&&c.target===front&&['heal','rangedHeal'].includes(c.method)));
});

test('a successfully selected outer rally composes with contact support as enemies close one cell per tick',async t=>{
    const w=await adoptionFlow(t,{opening:false,probe:false,adoption:false,
        configurationOverrides:{outerRallyExperiment:true,firstContactApproachExperiment:true},configure:w=>{
            contact(w,{healerX:22});
            const slots=[];for(let y=20;y<=23;y++)for(let x=20;x<=24;x++)
                if(!['20,20','22,20'].includes(`${x},${y}`))slots.push({x,y});
            w.myCreeps.filter(c=>![front,medic].includes(c.id)).forEach((c,i)=>Object.assign(c,slots[i]));
            w.enemies.forEach((c,i)=>Object.assign(c,{x:2+i%4,y:2+Math.floor(i/4)}));
            Object.assign(w.enemies[0],{x:8,y:20});
            w.flags.forEach(f=>{f.my=undefined;});Object.assign(w.flags.find(f=>f.id==='near'),{x:25,y:23});w.distinct();
        }});
    for(let tick=1;tick<=8;tick++){
        w.enemies[0].x=7+tick;frame(w,tick);assert.equal(w.game.selectedFlagId,'near');
    }
    assert.equal(decision(w,front).reason,'supported-combat-step');
    assert.equal(movement(w,front)[0].method,'move');
    assert.equal(w.matrices,0);
});
