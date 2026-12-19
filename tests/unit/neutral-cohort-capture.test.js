// Focused synthetic lifecycle and real-loop configuration controls.
// No replay inputs, trajectory/native claims or target tuning. Execute only in
// an independently reviewed qualification scope after its primary passes.
import test from 'node:test';
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {planFlagRaid} from '../../src/strategy/flag-raid.js';
import {planOpeningCohort,validOpeningCohortState} from '../../src/strategy/opening-melee-cohort.js';
import {planQuietNeutralCapture,planQuietAssaultStage} from '../../src/strategy/group-travel-detour.js';
import {secondaryStepSupport} from '../../src/strategy/supported-contest.js';
import * as configuration from '../../src/config.js';
import {adoptionFlow} from '../fixtures/opening-adoption-flow-world.js';
const clone=x=>structuredClone(x),cell=p=>p.y*100+p.x;
const binding=f=>({id:f.id,x:f.x,y:f.y,effectType:f.effectType,scorePerTick:f.scorePerTick});
function fixture({tick=11,pending=false,neutral=true}={}){
    const actor=(id,role,x,y)=>({id,my:true,exists:true,x,y,fatigue:0,hits:role?200:100,hitsMax:role?200:100,
        body:[{type:'move',hits:100},...(role?[{type:role,hits:100}]:[])]});
    const friends=[actor('h0','heal',20,20),actor('m1','attack',21,20),actor('m2','attack',20,21),actor('m3','attack',19,20),actor('m4','attack',20,19),
        actor('h1','heal',40,40),actor('h2','heal',42,40),actor('r1','ranged_attack',41,40),actor('r2','ranged_attack',40,41),
        actor('r3','ranged_attack',41,41),actor('r4','ranged_attack',42,41),actor('r5','ranged_attack',43,40),actor('s1',null,1,1),actor('s2',null,98,98)];
    const flag=(id,x,y,effectType,scorePerTick)=>({id,x,y,effectType,scorePerTick,my:undefined});
    const flags=[flag('n',25,20,'eff_attack_modifier',3),flag('v',70,70,'eff_damage_taken_modifier',5),
        flag('a',75,70,'eff_attack_modifier',3),flag('r',70,75,'eff_ranged_attack_modifier',3),flag('q',75,75,'eff_ranged_attack_modifier',3),
        flag('h',80,70,'eff_heal_modifier',4),flag('j',80,75,'eff_heal_modifier',4)];
    const ids=friends.slice(0,5).map(c=>c.id),retainedIds=friends.slice(5,12).map(c=>c.id);
    if(pending){flags[0].x=21;flags[0].y=20;}
    const opening={phase:'active',lastTick:tick-1,ids,retainedIds,anchor:{x:12,y:20},stalls:0,attempted:false,
        ...(neutral?{neutral:{phase:pending?'pending':'travel',triedAt:5,target:binding(flags[0]),pendingAt:pending?tick-1:null,pendingActorId:pending?'m1':null}}:{})};
    const previous={phase:'active',reason:'waiting-safe',lastTick:tick-1,flagKey:JSON.stringify(flags.map(f=>[f.id,f.x,f.y,f.effectType,f.scorePerTick]).sort((a,b)=>a[0].localeCompare(b[0]))),
        signature:'prior-observation',roster:friends.map(c=>c.id),scouts:['s1','s2'],assignments:[],blocked:[],contest:null,
        openingCohort:opening,frame:friends.map(c=>({id:c.id,x:c.x,y:c.y})),proposed:friends.map(c=>({id:c.id,next:null}))};
    const o={tick,myCreeps:friends,enemies:[],creeps:friends,flags};
    class Matrix{set(){}clone(){return new Matrix();}}
    const context={compatible:true,openingCohort:true,concentratedAssault:true,localGroup:true,groupTravelDetour:true,
        neutralCohortCaptureExperiment:true,terrainAt:()=>0,search:()=>({path:[],incomplete:true,ops:0}),CostMatrix:Matrix};
    const cached=()=>({target:flags.find(f=>f.id===opening.neutral.target.id),checks:flags.findIndex(f=>f.id===opening.neutral.target.id)+6});
    const leaf=(extra={})=>planOpeningCohort(o,opening,{read:()=>0,previousFrame:previous.frame,previousProposed:previous.proposed,
        occupied:new Set(o.creeps.filter(c=>c.exists!==false&&c.hits>0).map(cell)),neutralCohortCaptureExperiment:true,
        ...(opening.neutral?.target?{neutralBinding:cached()}:{}),...extra});
    return {o,previous,opening,context,leaf,run:()=>planFlagRaid(o,previous,context)};
}
function terminal(result,status,reason){assert.equal(result.diagnostic.neutralCapture.status,status);assert.equal(result.diagnostic.neutralCapture.reason,reason);}

test('neutral wrapper preserves original enemy-four-point gate',()=>{
    const f=fixture(),group=f.o.myCreeps.slice(0,5);
    assert.equal(planQuietAssaultStage(f.o,group,f.o.flags[0],{read:()=>0}).reason,'input-bound');
    f.o.flags[0].my=false;
    assert.equal(planQuietNeutralCapture(f.o,group,f.o.flags[0],{read:()=>0}).reason,'input-bound');
});
test('one no-target decline is consumed without field or rearm',()=>{
    const f=fixture({tick:48,neutral:false}),a=f.leaf();
    assert.equal(a.state.neutral.phase,'declined');assert.equal(a.neutralCapture.reason,'no-neutral-target');assert.equal(a.diagnostic.work.cells,0);
    assert.equal(a.neutralCapture.work.targetChecks,42); //7 guards +35 distances, no feasible tuple.
    f.opening.neutral=clone(a.state.neutral);f.opening.lastTick=48;f.o.tick=49;
    assert.equal(f.leaf().state.reason,'cohort-opening-expired');
});
test('ranking is deterministic under flag permutation and pins one target',()=>{
    const f=fixture({neutral:false}),a=f.leaf();
    const g=fixture({neutral:false});g.o.flags.reverse();const b=g.leaf();
    assert.deepEqual(a.state.neutral.target,b.state.neutral.target);assert.equal(a.state.neutral.target.id,'n');
    assert.ok(a.neutralCapture.work.targetChecks<=49);assert.ok(a.diagnostic.work.cells<=1600);
});
test('valid pending holds all12 without another field',()=>{
    const r=fixture({pending:true}).run();terminal(r,'pending','capture-pending');
    assert.equal(r.diagnostic.openingCohort.work.cells,0);
    for(const id of ['h0','m1','m2','m3','m4','h1','h2','r1','r2','r3','r4','r5'])assert.equal(r.moves.get(id),null);
});
test('prior pending plus same current actor and owner creates exact retirement',()=>{
    const f=fixture({pending:true});f.o.flags[0].my=true;const r=f.run();terminal(r,'captured','captured');
    assert.equal(r.state.openingCohort.reason,'cohort-neutral-captured');assert.deepEqual(r.state.cohortRetirement.neutral,f.opening.neutral);
    assert.equal(r.diagnostic.neutralCapture.work.retirementChecks,12);
});
test('unrelated ownership and enemy ownership never count as cohort capture',()=>{
    for(const [owner,reason]of [[true,'target-owned-other'],[false,'target-enemy']]){
        const f=fixture();f.o.flags[0].my=owner;const r=f.run();terminal(r,'aborted',reason);assert.equal(r.diagnostic.neutralCapture.capturedAt,null);
    }
});
test('simultaneous authorized arrival and owner change remains uncredited',()=>{
    const f=fixture(),m=f.o.myCreeps[1];f.o.flags[0].x=22;f.opening.neutral.target=binding(f.o.flags[0]);
    f.previous.flagKey=JSON.stringify(f.o.flags.map(x=>[x.id,x.x,x.y,x.effectType,x.scorePerTick]).sort((a,b)=>a[0].localeCompare(b[0])));
    f.previous.proposed.find(p=>p.id===m.id).next={x:22,y:20};m.x=22;f.o.flags[0].my=true;
    terminal(f.run(),'aborted','target-owned-other');
});
test('scout pressure retires before original evasion instead of retaining12 owners',()=>{
    const f=fixture(),enemy={...clone(f.o.myCreeps[1]),id:'foe',my:false,x:3,y:1};f.o.enemies=[enemy];f.o.creeps=[...f.o.myCreeps,enemy];
    const r=f.run();terminal(r,'aborted','pressure');assert.equal(r.state.cohortRetirement.reason,'cohort-neutral-aborted');
    assert.ok(r.diagnostic.evadingMask&(1<<12));
});
test('injury and known missing actor use valid attrition retirement',()=>{
    for(const missing of [false,true]){
        const f=fixture();if(missing){f.o.myCreeps=f.o.myCreeps.filter(c=>c.id!=='m4');f.o.creeps=f.o.myCreeps;}else f.o.myCreeps[4].hits--;
        terminal(f.run(),'aborted','health-or-mobility');
    }
});
test('higher owner and original admitted assault are distinct terminal routes',()=>{
    const priority=fixture().leaf({higherPriorityOwner:true});assert.equal(priority.neutralCapture.reason,'higher-priority-owner');assert.ok(priority.neutralRetirement);
    const assault=fixture().leaf({prepareAssault:()=>({admitted:true})});assert.equal(assault.neutralCapture.reason,'assault-handoff');assert.equal(assault.neutralRetirement,undefined);
    let calls=0;const pending=fixture({pending:true});pending.leaf({prepareAssault:()=>{calls++;return {admitted:true};}});assert.equal(calls,0);
});
test('pending actor departure without a prior proposal fails global displacement first',()=>{
    const f=fixture({pending:true});f.o.myCreeps[1].y++;const r=f.run();assert.equal(r.state.reason,'unexpected-displacement');assert.equal(r.diagnostic.neutralCapture,undefined);
});
test('valid held pending with owner absent has no capture or extra grace',()=>{
    const f=fixture({pending:true,tick:48});const r=f.run();terminal(r,'pending','capture-pending');assert.equal(r.state.openingCohort.lastTick,48);
    const e=fixture({pending:true,tick:49});e.o.flags[0].my=true;const expired=e.run();terminal(expired,'expired','opening-expired');
    assert.equal(expired.state.cohortRetirement.reason,'cohort-opening-expired');assert.equal(expired.state.cohortRetirement.neutral,undefined);
});
test('original attempted displacement stalls count once; no-attempt resets',()=>{
    const f=fixture();f.opening.stalls=2;f.opening.attempted=true;f.previous.proposed[1].next={x:22,y:20};const r=f.run();terminal(r,'aborted','stalled');assert.equal(r.diagnostic.neutralCapture.work.progressChecks,5);
    const h=fixture();h.opening.stalls=2;h.opening.attempted=false;assert.equal(h.leaf().state.stalls,0);
});
test('malformed state, changed binding and nominal role mutation fail before neutral terminal',()=>{
    const cases=[['state-unavailable',f=>f.opening.phase='assemble'],['state-unavailable',f=>f.opening.neutral.extra=true],
        ['flag-binding-changed',f=>f.opening.neutral.target.x++],['state-unavailable',f=>f.o.myCreeps[1].body[1].type='heal']];
    for(const [reason,change]of cases){const f=fixture();change(f);const r=f.run();assert.equal(r.state.reason,reason);assert.equal(r.diagnostic.neutralCapture,undefined);}
    const f=fixture({pending:true});f.opening.attempted=true;assert.equal(validOpeningCohortState(f.opening,10,f.previous.roster,true),false);
});
test('disabled switch rejects retained neutral authority',()=>{
    const f=fixture();f.context.neutralCohortCaptureExperiment=false;assert.equal(f.run().state.reason,'incompatible-configuration');
});
test('current support and separation failures retire before a field',()=>{
    const unsupported=fixture();unsupported.o.myCreeps[1].x=24;unsupported.previous.frame[1].x=24;
    const a=unsupported.run();terminal(a,'aborted','current-support');assert.equal(a.diagnostic.openingCohort.work.cells,0);
    const mixed=fixture();for(let i=5;i<12;i++){mixed.o.myCreeps[i].x-=17;mixed.previous.frame[i].x-=17;mixed.o.myCreeps[i].y-=17;mixed.previous.frame[i].y-=17;}
    const b=mixed.run();terminal(b,'aborted','current-separation');assert.equal(b.diagnostic.openingCohort.work.cells,0);
});
test('one proposed neutral batch remains supported under every independent arrival subset',()=>{
    const f=fixture(),r=f.leaf();assert.equal(r.state.neutral.phase,'travel');
    const entries=[...r.moves].filter(([,p])=>p);assert.ok(entries.length>0,'fixture must exercise a proposed moving batch');
    for(let mask=0;mask<(1<<entries.length);mask++){
        const actual=new Map(entries.filter((_,i)=>mask&(1<<i)));
        assert.equal(secondaryStepSupport(f.o.myCreeps,f.opening.ids,actual),true);
        assert.equal(secondaryStepSupport(f.o.myCreeps,f.opening.retainedIds,actual),true);
        for(const ids of [f.opening.ids,f.opening.retainedIds]){
            const members=ids.map(id=>f.o.myCreeps.find(c=>c.id===id));
            const healers=members.filter(c=>c.body.some(p=>p.type==='heal'&&p.hits>0));
            for(const c of members.filter(c=>c.body.some(p=>['attack','ranged_attack'].includes(p.type)&&p.hits>0))){
                const a=actual.get(c.id)??c;
                assert.ok(healers.some(h=>{const b=actual.get(h.id)??h;return Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y))<=3;}));
            }
        }
        const cells=f.o.myCreeps.map(c=>cell(actual.get(c.id)??c));assert.equal(new Set(cells).size,cells.length);
        for(const i of f.opening.ids)for(const j of f.opening.retainedIds){
            const a=actual.get(i)??f.o.myCreeps.find(c=>c.id===i),b=f.o.myCreeps.find(c=>c.id===j);
            assert.ok(Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y))>3);
        }
    }
});

test('scout arrival plus target ownership cannot fabricate selected capture',()=>{
    const f=fixture(),scout=f.o.myCreeps[12];f.previous.frame[12].x=24;f.previous.frame[12].y=20;
    f.previous.proposed[12].next={x:25,y:20};scout.x=25;scout.y=20;f.o.flags[0].my=true;
    terminal(f.run(),'aborted','target-owned-other');
});
test('authorized neutral entry becomes pending before later own-owner retirement',()=>{
    const f=fixture(),m=f.o.myCreeps[1];f.o.flags[0].x=22;f.opening.neutral.target=binding(f.o.flags[0]);
    f.previous.flagKey=JSON.stringify(f.o.flags.map(x=>[x.id,x.x,x.y,x.effectType,x.scorePerTick]).sort((a,b)=>a[0].localeCompare(b[0])));
    f.previous.proposed[1].next={x:22,y:20};f.opening.attempted=true;m.x=22;
    const arrived=f.run();terminal(arrived,'pending','capture-pending');assert.equal(arrived.state.openingCohort.neutral.pendingActorId,'m1');
    f.o.tick++;f.o.flags[0].my=true;const captured=planFlagRaid(f.o,arrived.state,f.context);terminal(captured,'captured','captured');
    f.o.tick++;f.o.flags[0].my=undefined;const later=planFlagRaid(f.o,captured.state,f.context);
    assert.equal(later.state.phase,'active');assert.equal(later.state.cohortRetirement.reason,'cohort-neutral-captured');
    assert.equal(later.diagnostic.neutralCapture,undefined);
});
test('blocked geometry holds the complete batch without target retry',()=>{
    const f=fixture();const r=f.leaf({read:()=>1});assert.equal(r.neutralCapture.reason,'geometry-hold');
    assert.equal(r.state.neutral.target.id,'n');assert.equal(r.state.attempted,false);assert.ok([...r.moves.values()].every(x=>x===null));
    assert.equal(r.neutralCapture.work.targetChecks,0);assert.ok(r.diagnostic.work.cells<=1600);
});

test('missing pending actor retires with null current slot and preserved identity',()=>{
    const f=fixture({pending:true});f.o.myCreeps=f.o.myCreeps.filter(c=>c.id!=='m1');f.o.creeps=f.o.myCreeps;
    const r=f.run();terminal(r,'aborted','health-or-mobility');assert.equal(r.diagnostic.neutralCapture.pendingActor,null);
    assert.equal(r.state.cohortRetirement.neutral.pendingActorId,'m1');assert.equal(r.diagnostic.cohortRetirement.neutral.pendingActor,null);
});

test('equal-distance ranking chooses higher score before ID',()=>{
    const f=fixture({neutral:false});f.o.flags[1].x=20;f.o.flags[1].y=25;
    const r=f.leaf();assert.equal(r.state.neutral.target.id,'v');assert.equal(r.state.neutral.target.scorePerTick,5);
});
test('equal-distance equal-score ranking uses UTF16 code units rather than locale or code points',()=>{
    const f=fixture({neutral:false});f.o.flags[0].id='\uE000';f.o.flags[2].id='\u{10000}';f.o.flags[2].x=20;f.o.flags[2].y=25;
    const r=f.leaf();assert.equal(r.state.neutral.target.id,'\u{10000}');
});

// Source-design regression: fixed representative plain-terrain positions, not a
// generated trajectory or searched witness. Same independent support applies.
function scarcityFixture(){
 const f=fixture();const points=[[13,20],[13,18],[12,18],[12,20],[13,22]];
 f.o.myCreeps.slice(0,5).forEach((c,i)=>{[c.x,c.y]=points[i];});
 f.o.flags[0].x=13;f.o.flags[0].y=49;
 return f;
}
test('scarce rear vacancy precedes flexible follower within the existing field',()=>{
 const f=scarcityFixture(),g=f.o.myCreeps.slice(0,5),r=planQuietNeutralCapture(f.o,g,f.o.flags[0],{read:()=>0});
 assert.equal(r.status,'planned');assert.equal(r.reason,'bounded-neutral-scarcity-follow');
 assert.deepEqual(r.moves.get('m2'),{x:13,y:19});
 assert.deepEqual(r.moves.get('m1'),{x:14,y:19});
 assert.deepEqual(r.moves.get('h0'),{x:13,y:21});
 assert.deepEqual(r.moves.get('m4'),{x:13,y:23});
 assert.equal(r.neutralWork.assignmentChecks,r.work.selectionChecks);
 assert.ok(r.work.selectionChecks>0&&r.work.selectionChecks<=78);
 assert.ok(r.work.neighbours<=24&&r.work.supportPairs<=192);
 const destinations=[...r.moves.values()].filter(Boolean).map(cell);
 assert.equal(destinations.length,new Set(destinations).size);
 assert.ok(secondaryStepSupport(g,g.map(c=>c.id),r.moves));
});
test('tired follower remains owned-held and is never allowed a cached step',()=>{
 const f=scarcityFixture(),g=f.o.myCreeps.slice(0,5);g[2].fatigue=1;
 const r=planQuietNeutralCapture(f.o,g,f.o.flags[0],{read:()=>0});
 assert.equal(r.moves.get('m2')??null,null);
 for(const [id,q]of r.moves)if(q)assert.notEqual(cell(q),cell(g.find(c=>c.id===id)));
});
test('all blocked field stays unplanned with zero assignment work',()=>{
 const f=scarcityFixture(),r=planQuietNeutralCapture(f.o,f.o.myCreeps.slice(0,5),f.o.flags[0],{read:()=>1});
 assert.equal(r.status,'unchanged');assert.equal(r.work.selectionChecks,0);assert.equal(r.neutralWork.assignmentChecks,0);
 assert.equal([...r.moves.values()].filter(Boolean).length,0);
});

// Exact source-slice adapter: evaluates the unchanged allocation block with
// explicit synthetic fields. It adds no runtime export or substituted selector.
const runtimeDir=new URL('../../src/strategy/',import.meta.url);
const helperText=fs.readFileSync(new URL('group-travel-detour.js',runtimeDir),'utf8');
const assignmentStart=helperText.indexOf('        if(neutralAssignment){');
const assignmentEnd=helperText.indexOf('        for (const c of group.slice(1))',assignmentStart);
assert.ok(assignmentStart>=0&&assignmentEnd>assignmentStart);
const assignmentBody=helperText.slice(assignmentStart,assignmentEnd);
const runAssignment=new Function('scope',`const {group,leader,work,distances,index,lane,safe,supported,groupDetourLimits,cell,anchor,moves,destinations,occupied,unchanged}=scope; const neutralAssignment=true;${assignmentBody}`);
function synthetic(options,{budget=0,fatigue=[],occupied=[],lane=null,rejectSupport=false}={}){
 const actor=(id,x,y)=>({id,x,y,fatigue:fatigue.includes(id)?1:0});
 const group=[actor('h',10,10),actor('a',10,9),actor('b',9,9),actor('l',10,12),actor('c',11,9)];
 const work={selectionChecks:0,neighbours:0,supportPairs:budget};
 const moves=new Map(group.map(c=>[c.id,null])),destinations=new Set(),occ=new Set(occupied.map(cell));
 const distances=new Proxy({},{get:(target,key)=>Object.hasOwn(target,key)?target[key]:-1});group.forEach(c=>distances[cell(c)]=2);
 for(const q of options)distances[cell(q)]=q.distance??1;
 const scope={group,leader:group[3],work,distances,index:cell,lane,safe:q=>!occ.has(cell(q))&&!destinations.has(cell(q)),supported:()=>{work.supportPairs+=4;return !rejectSupport;},groupDetourLimits:{supportPairs:192},cell:p=>`${p.x},${p.y}`,anchor:{x:10,y:11},moves,destinations,occupied:occ,
 unchanged:reason=>({status:'unchanged',reason,moves:new Map(),work})};
 // Runtime cell strings are used for occupancy/reservations; numeric field indices stay separate.
 scope.occupied=new Set(occupied.map(scope.cell));scope.safe=q=>!scope.occupied.has(scope.cell(q))&&!destinations.has(scope.cell(q));
 return runAssignment(scope);
}
test('source-slice scarcity ties keep original member order and shared-only cells hold later actor',()=>{
 const r=synthetic([{x:10,y:8}],{fatigue:['c']});
 assert.deepEqual(r.moves.get('a'),{x:10,y:8});assert.equal(r.moves.get('b'),null);
});
test('source-slice zero lists stay held and no optimal-matching search is implied',()=>{
 const r=synthetic([]);assert.equal(r.status,'planned');assert.equal([...r.moves.values()].filter(Boolean).length,0);assert.equal(r.work.selectionChecks,6);
});
test('source-slice distance, Manhattan and scan ties are deterministic',()=>{
 const lower=synthetic([{x:9,y:8,distance:0},{x:10,y:8,distance:1}],{fatigue:['b','c']});assert.deepEqual(lower.moves.get('a'),{x:9,y:8});
 const r=synthetic([{x:9,y:8,distance:1},{x:10,y:8,distance:1}],{fatigue:['b','c']});
 assert.deepEqual(r.moves.get('a'),{x:10,y:8});
 const q=synthetic([{x:9,y:8,distance:1},{x:11,y:8,distance:1}],{fatigue:['b','c']});
 assert.deepEqual(q.moves.get('a'),{x:9,y:8});
});
test('source-slice lane, occupied and non-descending neighbors never enter a complete list',()=>{
 const r=synthetic([{x:9,y:8},{x:10,y:8},{x:11,y:8,distance:2}],{fatigue:['b','c'],occupied:[{x:9,y:8}],lane:{x:10,y:8}});
 assert.equal([...r.moves.values()].filter(Boolean).length,0);
});
test('source-slice incomplete support certification discards all provisional moves',()=>{
 const r=synthetic([{x:10,y:8}],{budget:192});
 assert.equal(r.status,'unchanged');assert.equal(r.reason,'assignment-work-unavailable');assert.equal(r.moves.size,0);assert.equal(r.work.supportPairs,192);assert.equal(r.work.selectionChecks,0);
});
function moduleText(name,replacements=[]){
 let source=fs.readFileSync(new URL(name,runtimeDir),'utf8');
 for(const [from,to]of replacements){assert.equal(source.split(from).length-1,1,from);source=source.replace(from,to);}
 source=source.replace(/from '(\.[^']+)'/g,(_,rel)=>`from '${new URL(rel,runtimeDir).href}'`);
 return 'data:text/javascript;base64,'+Buffer.from(source).toString('base64');
}
test('selection capacity reserve prevents field before assignment rather than exceeding512',async()=>{
 const mod=await import(moduleText('opening-melee-cohort.js',[["const enough=work.selectionChecks+84+78<=openingCohortLimits.selectionChecks;","const enough=work.selectionChecks+512+78<=openingCohortLimits.selectionChecks;"]]));
 const f=fixture({neutral:false});const r=mod.planOpeningCohort(f.o,f.opening,{read:()=>{throw Error('field-must-not-run');},previousFrame:f.previous.frame,previousProposed:f.previous.proposed,occupied:new Set(f.o.creeps.map(cell)),neutralCohortCaptureExperiment:true});
 assert.equal(r.neutralCapture.reason,'work-unavailable');assert.equal(r.diagnostic.work.cells,0);assert.equal(r.neutralCapture.work.assignmentChecks,0);
});
test('same-tick support-budget abort persists only exact admitted provenance stamp',async()=>{
 const helper=moduleText('group-travel-detour.js',[["if(neutralAssignment){\n            // Classify","if(neutralAssignment){work.supportPairs=192;\n            // Classify"]]);
 const opening=moduleText('opening-melee-cohort.js',[["from './group-travel-detour.js'",`from '${helper}'`]]);
 const raid=await import(moduleText('flag-raid.js',[["from './opening-melee-cohort.js'",`from '${opening}'`]]));
 const f=fixture({neutral:false}),r=raid.planFlagRaid(f.o,f.previous,f.context);
 assert.equal(r.diagnostic.neutralCapture.status,'aborted');assert.equal(r.diagnostic.neutralCapture.reason,'work-unavailable');
 assert.equal(r.state.cohortRetirement.admissionWorkAbort,true);assert.equal(r.state.cohortRetirement.neutral.triedAt,f.o.tick);
 const next={...f.o,tick:f.o.tick+1};assert.notEqual(raid.planFlagRaid(next,r.state,f.context).state.reason,'state-unavailable');
 for(const change of [stamp=>delete stamp.admissionWorkAbort,stamp=>stamp.admissionWorkAbort=false,stamp=>stamp.extra=true]){
  const prior=clone(r.state);change(prior.cohortRetirement);assert.equal(raid.planFlagRaid(next,prior,f.context).state.reason,'state-unavailable');
 }
});

test('source-slice failed independent support never enters the certified candidate list',()=>{
 const r=synthetic([{x:10,y:8}],{rejectSupport:true});assert.equal(r.status,'planned');assert.equal([...r.moves.values()].filter(Boolean).length,0);assert.ok(r.work.supportPairs>0);
});


// Existing generated API transport invokes the actual root loop. These cases
// check only default-off and fail-closed configuration wiring; they do not
// simulate combat, traffic, flag ownership resolution or native CPU.
const neutralSwitches={flagRaidExperiment:true,raidLocalGroupExperiment:true,
    raidGroupTravelDetourExperiment:true,raidConcentratedAssaultExperiment:true,
    raidOpeningCohortExperiment:true,neutralCohortCaptureExperiment:true};
async function neutralFlow(t,configurationOverrides={}){
    return adoptionFlow(t,{opening:false,probe:false,adoption:false,configurationOverrides});
}
test('checked-in neutral capture option is false and ordinary loop emits no raid authority',async t=>{
    assert.equal(configuration.neutralCohortCaptureExperiment,false);
    const w=await neutralFlow(t);w.step(1);
    assert.equal(w.game.flagRaid,undefined);
});
for(const missing of ['flagRaidExperiment','raidLocalGroupExperiment','raidGroupTravelDetourExperiment',
    'raidConcentratedAssaultExperiment','raidOpeningCohortExperiment'])
    test(`real loop refuses neutral capture without ${missing}`,async t=>{
        const w=await neutralFlow(t,{...neutralSwitches,[missing]:false});w.step(1);
        assert.equal(w.game.flagRaid.reason,'incompatible-configuration');
        assert.equal(w.game.flagRaid.neutralCapture,undefined);
        assert(!w.calls.some(c=>['move','moveTo'].includes(c.method)));
    });
for(const value of [null,'true',1])
    test(`real loop refuses malformed neutral capture option ${JSON.stringify(value)}`,async t=>{
        const w=await neutralFlow(t,{...neutralSwitches,neutralCohortCaptureExperiment:value});w.step(1);
        assert.equal(w.game.flagRaid.reason,'incompatible-configuration');
        assert.equal(w.game.flagRaid.neutralCapture,undefined);
        assert(!w.calls.some(c=>['move','moveTo'].includes(c.method)));
    });
