// Actual runTick/observation/executors; generated observations and API outcomes.
// This transport does not resolve combat, captures, traffic or native CPU.
import test from 'node:test';
import assert from 'node:assert/strict';
import {adoptionFlow} from '../fixtures/opening-adoption-flow-world.js';
import {cohortWorld,range,cell,point} from '../fixtures/opening-melee-cohort-world.js';
import {buildId} from '../../src/debug/build-id.js';
import * as configuration from '../../src/config.js';
const switches={flagRaidExperiment:true,raidLocalGroupExperiment:true,raidGroupTravelDetourExperiment:true,
    raidConcentratedAssaultExperiment:true,raidOpeningCohortExperiment:true};
const owner=f=>f.my===true?'me':f.my===false?'enemy':'neutral';
async function flow(t,{symmetry=0,overrides={},plainDefault=false}={}){
    const source=cohortWorld(symmetry);
    const w=await adoptionFlow(t,{opening:false,probe:false,adoption:false,
        configurationOverrides:plainDefault?{}:{...switches,...overrides},configure(w){
            for(const c of [...w.myCreeps,...w.enemies]){const input=source.o.creeps.find(p=>p.id===c.id);
                Object.assign(c,{...point(input),hits:input.hits,hitsMax:input.hitsMax,fatigue:input.fatigue,
                    body:input.body.map(p=>({...p}))});}
            for(const f of w.flags){const input=source.o.flags.find(p=>p.id===f.id);Object.assign(f,{...point(input),my:input.my});}
        }});
    w.spacing.terrainAt=()=>0;w.searchPath=()=>({path:[],incomplete:true,ops:0});
    return w;
}
function owned(w){
    const raid=w.game.flagRaid;assert(raid);assert.equal(raid.phase,'active',raid.reason);
    assert.equal(w.game.buildId,buildId);assert.equal(w.game.tick,w.tick);assert.equal(w.game.phase,'before-actions');
    for(const c of w.myCreeps)assert(raid.ownedMask&(1<<w.spacing.creeps.indexOf(c)),c.id);
    assert(!w.calls.some(c=>c.method==='moveTo'),'one direct movement pass must retain raid ownership');
    const moves=w.calls.filter(c=>c.method==='move');assert.equal(new Set(moves.map(c=>c.id)).size,moves.length);
    assert.equal(new Set(moves.map(cell)).size,moves.length);
    for(const call of moves){assert.equal(range(w.actor(call.id),call),1);
        assert(!w.spacing.creeps.some(c=>c.hits>0&&cell(c)===cell(call)),'every actual destination is vacant now');}
    return raid;
}
function focusCalls(w){
    const focused=w.logs.filter(r=>r.type==='action-decision'&&r.reason==='melee-focus');
    const calls=[];
    for(const decision of focused)for(const action of decision.actions.filter(a=>a.method==='attack')){
        const attempt=w.logs.find(r=>r.type==='action-attempt'&&r.decisionId===decision.decisionId&&r.method==='attack'&&r.target.id===action.target.id);
        assert(attempt,'a selected focus action alone is not an actual call');assert.equal(attempt.returnCode,0);
        const call=w.calls.find(c=>c.id===decision.actorId&&c.method==='attack'&&c.target===action.target.id);assert(call);
        const actor=w.actor(call.id),target=w.enemies.find(c=>c.id===call.target);assert(target);assert(range(actor,target)<=1);
        assert(actor.body.some(p=>p.type==='attack'&&p.hits>0));calls.push(call);
    }
    return calls;
}
for(let symmetry=0;symmetry<8;symmetry++)test(`real loop transfers birth support then issues legal focus attacks orientation=${symmetry}`,async t=>{
    const w=await flow(t,{symmetry});let firstOpening=null,firstAdmission=null,firstAttack=null,closedAt=null,selected=null,retained=null,maxAttackers=0,previousOpeningActive=false;
    const enemyStart=w.enemies.map(c=>({id:c.id,...point(c),hits:c.hits}));
    const initialHp=w.myCreeps.map(c=>({id:c.id,hits:c.hits}));
    for(let tick=1;tick<=125;tick++){
        if(tick===20)for(const f of w.flags)f.my=!['centre','north','south'].includes(f.id);
        const suppliedOwners=w.flags.map(f=>[f.id,owner(f)]);
        w.step(tick);const raid=owned(w),opening=raid.openingCohort;
        assert.deepEqual(w.game.flags.map(f=>[f.id,f.owner]),suppliedOwners);
        assert.deepEqual(w.enemies.map(c=>({id:c.id,...point(c),hits:c.hits})),enemyStart,'enemy HP/motion is fixed input');
        assert.deepEqual(w.myCreeps.map(c=>({id:c.id,hits:c.hits})),initialHp,'attack intents do not simulate damage');
        if(opening&&opening.phase!=='finished'){
            firstOpening??=tick;assert(tick<49);assert.equal(opening.deadline,49);
            const ids=opening.members.map(i=>w.spacing.creeps[i].id),others=opening.retained.map(i=>w.spacing.creeps[i].id);
            selected??=ids;retained??=others;assert.deepEqual(ids,selected);assert.deepEqual(others,retained);
            assert.equal(new Set([...ids,...others]).size,12);
            assert(!w.calls.some(c=>c.method==='move'&&others.includes(c.id)),'retained support actors really hold');
            const group=ids.map(id=>w.actor(id)),rest=others.map(id=>w.actor(id));
            assert(group.slice(1).every(c=>range(c,group[0])<=3));
            assert(rest.slice(2).every(c=>rest.slice(0,2).some(h=>range(c,h)<=3)));
            if(group.every(c=>rest.every(other=>range(c,other)>3)))closedAt??=tick;
        }
        if(raid.assault?.phase==='active'){
            if(firstAdmission===null){assert(tick<49,'source handoff must precede opening expiry');assert(previousOpeningActive,'source handoff follows active preparation');}
            firstAdmission??=tick;assert(selected&&retained);
            assert.deepEqual(new Set(raid.assault.members.map(i=>w.spacing.creeps[i].id)),new Set(selected));
            if(tick===firstAdmission){
                const group=selected.map(id=>w.actor(id)),rest=retained.map(id=>w.actor(id));
                assert(group.every(c=>rest.every(other=>range(c,other)>3)),'admission sees actual cross-band clearance');
                closedAt??=tick;
            }
            assert.equal(raid.assault.deadline,firstAdmission+48,'original assault deadline does not renew');
        }
        const focused=focusCalls(w);if(focused.length){
            firstAttack??=tick;assert.equal(raid.assault?.phase,'active');assert(firstAdmission!==null&&closedAt!==null);
            assert(focused.every(c=>selected.includes(c.id)));maxAttackers=Math.max(maxAttackers,new Set(focused.map(c=>c.id)).size);
        }
        // Supplies only the actual legal move calls; flag ownership and all HP
        // remain the externally declared inputs, even after attack calls.
        previousOpeningActive=Boolean(opening&&opening.phase!=='finished');
        w.observe();assert.deepEqual(w.flags.map(f=>[f.id,owner(f)]),suppliedOwners);
    }
    assert.equal(firstOpening,1);assert(closedAt!==null&&closedAt<49,'genuine observed support transfer');
    assert(firstAdmission!==null&&firstAdmission<49,'actual source handoff within the fixed total horizon');
    assert(firstAttack!==null&&firstAttack<=125,'legal focus calls within the fixed total horizon');assert(maxAttackers>=1);
    t.diagnostic(JSON.stringify({orientation:symmetry,observations:125,firstOpening,closedAt,firstAdmission,firstAttack,maxAttackers,buildId}));
});
test('checked-in default leaves the new policy and all raid options disabled',async t=>{
    assert.equal(configuration.raidOpeningCohortExperiment,false);assert.equal(configuration.flagRaidExperiment,false);
    const w=await flow(t,{plainDefault:true});w.step(1);assert.equal(w.game.buildId,buildId);
    assert.equal(w.game.flagRaid,undefined);
});
test('real loop with new option false retains ordinary raid without a cohort diagnostic',async t=>{
    const w=await flow(t,{overrides:{raidOpeningCohortExperiment:false}});
    for(let tick=1;tick<=8;tick++){w.step(tick);owned(w);assert.equal(w.game.flagRaid.openingCohort,undefined);w.observe();}
});
for(const overrides of [{flagRaidExperiment:false},{raidConcentratedAssaultExperiment:false},{raidOpeningCohortExperiment:'true'}])
    test(`real loop refuses orphan or malformed cohort configuration ${JSON.stringify(overrides)}`,async t=>{
        const w=await flow(t,{overrides});w.step(1);assert.equal(w.game.buildId,buildId);
        assert.equal(w.game.flagRaid.reason,'incompatible-configuration');
        assert(!w.calls.some(c=>['move','moveTo'].includes(c.method)));
    });
test('real failed movement ends the pin after three observed stalls; strict rewind starts a fresh match',async t=>{
    const w=await flow(t);for(const c of w.myCreeps)w.returns.set(c.id,-11);
    for(let tick=1;tick<=3;tick++){
        w.step(tick);owned(w);assert.equal(w.game.flagRaid.openingCohort.phase,'peel');
        const attempts=w.logs.filter(r=>r.type==='action-attempt'&&r.method==='move');assert(attempts.length>0);
        assert(attempts.every(r=>r.returnCode===-11));
        // Deliberately supply no displacement for failed calls.
    }
    w.step(4);owned(w);assert.equal(w.game.flagRaid.openingCohort.phase,'finished');
    assert.equal(w.game.flagRaid.openingCohort.reason,'cohort-stalled');
    w.step(5);owned(w);assert.equal(w.game.flagRaid.openingCohort,undefined,'spent pin does not reacquire');
    w.step(1);owned(w);assert.equal(w.game.flagRaid.openingCohort.phase,'peel');
    assert.equal(w.game.flagRaid.openingCohort.deadline,49);
});
