// Authorized one retained tick1 + generated later observations, not a historical
// replay run. Intentionally separate from opening-secondary-deployment.test.js.
import test from 'node:test';
import assert from 'node:assert/strict';
import {retainedStart,retainedOpeningWorld,readiness,runWholeArmyFrames,noRouteScreen}
    from '../fixtures/opening-secondary-whole-army-world.js';

test('the single complete tick1 seed preserves observed counts, positions, roles and production birth membership',()=>{
    const w=retainedOpeningWorld();assert.equal(retainedStart.provenance.replay,'6ad252c5abefcb1649c8ed4e');
    assert.equal(retainedStart.provenance.sha256,'89720f7ae0e4d58ac4027a56a49baac9d6bb3bf0ccff00e8feb08ee4bb7392e2');
    assert.deepEqual(w.membership.squads,retainedStart.membership.squads);
    for(const c of [...w.myCreeps,...w.enemies]){
        const original=retainedStart.state.creeps.find(o=>o.id===c.id);
        for(const k of ['x','y','hits','hitsMax','fatigue','my'])assert.equal(c[k],original[k]);
    }
    for(const m of w.membership.members){const old=retainedStart.membership.members.find(o=>o.id===m.id);
        for(const k of ['role','originalParts','squadId','functioning','capable','participating','canMoveNow'])assert.deepEqual(m[k],old[k]);}
});

test('actual initial readiness passes independently of supplied route availability; centre is not already defended',()=>{
    const w=retainedOpeningWorld(),f=readiness(w);
    assert(f.centreNeutral&&f.allHealthy&&f.allMobile);assert.equal(f.memberIds.length,4);
    assert.deepEqual(f.departingWeaponHealerRanges,[1,1,1]);
    assert.equal(f.retainedWeapons,6);assert.equal(f.retainedHealers,2);
    assert.deepEqual(f.retainedWeaponHealerRanges,[1,1,1,1,1,1]);assert.deepEqual(f.weaponsPerRetainedHealer,[3,3]);
    assert(f.nearestArmedEnemyCentre>5&&f.nearestArmedEnemyGroup>5&&f.nearestArmedEnemyRest>5);
    assert.equal(f.actorsAtCentreRange3,0);assert.equal(noRouteScreen(w).diagnostic.reason,'no-useful-objective');
});

test('same retained start yields14 centre fallbacks versus three supplied objective steps and one owned occupancy hold',()=>{
    const w=retainedOpeningWorld(),base=w.execute(),p=w.plan(),split=w.execute(p);
    assert.equal(base.calls.length,14);assert(base.calls.every(c=>c.method==='moveTo'&&c.target===w.centreId));
    assert.equal(p.state.phase,'active');assert.equal(p.objectiveId,'pg_flag_ranged_attack_reduction_a');
    assert.equal(p.evaluation.maxSteps,38);assert.equal(p.evaluation.ownCapacityLoss,60);assert.equal(p.evaluation.captureIncome,3);
    assert.equal(split.calls.filter(c=>c.method==='move').length,3);
    assert.equal(p.moves.get('pg_player1_ranged_3'),null);
    assert.equal(split.calls.filter(c=>!w.group().memberIds.includes(c.id)).length,10);
    assert.deepEqual(split.calls.filter(c=>!w.group().memberIds.includes(c.id)),
        base.calls.filter(c=>!w.group().memberIds.includes(c.id)));
});

test('seven whole-army supplied observations include ordinary centre advance and retain secondary convergence failure',()=>{
    const {frames,groupIds}=runWholeArmyFrames();assert.equal(frames.length,7);
    for(const f of frames){
        assert.equal(f.splitCalls.filter(c=>!groupIds.includes(c.id)&&c.method==='moveTo').length,10);
        assert(f.facts.retainedWeaponHealerRanges.every(r=>r<=3));
        assert.equal(new Set(f.positions.map(p=>`${p.x},${p.y}`)).size,14);
        assert(f.splitCalls.every(c=>['move','moveTo'].includes(c.method)));
    }
    const last=frames.at(-1);assert.equal(last.phase,'finished');assert.equal(last.reason,'no-displacement');
    assert.equal(frames[0].startedAt,1);assert.equal(last.startedAt,1);
    assert(frames.some(f=>f.travel?.actors.some(a=>a.holdReason==='converging')));
    assert(frames.slice(2,6).every(f=>!f.splitCalls.some(c=>c.method==='move')));
    const crossing=frames[3];
    assert(crossing.travel.actors.some(a=>a.proposed&&crossing.positions.some(c=>
        !groupIds.includes(c.id)&&c.x===a.proposed.x&&c.y===a.proposed.y)),
        'Ordinary centre traffic also occupies a proposed secondary step in this supplied observation');
    const centreActor=frames[0].positions.find(c=>c.id==='pg_player1_melee_1'),later=last.positions.find(c=>c.id===centreActor.id);
    assert.equal(later.x-centreActor.x,6);assert.equal(later.y-centreActor.y,6);
});

test('partial ordinary centre movement loses support, cancels split and preserves spent fallback through seven observations',()=>{
    const {frames,groupIds}=runWholeArmyFrames({healersStay:true});
    assert.equal(frames.length,7);assert.equal(frames[0].phase,'active');
    assert(frames[3].facts.retainedWeaponHealerRanges.some(r=>r>3));
    // The reused two-supported-weapon probe fails first; independently, the
    // unchanged stronger six-weapon/two-healer mission check also cannot pass.
    assert.equal(frames[3].phase,'finished');assert.equal(frames[3].reason,'defence-unavailable');
    assert(frames.slice(3).every(f=>f.reason==='defence-unavailable'&&!f.splitCalls.some(c=>c.method==='move')));
    assert(frames[1].splitCalls.some(c=>groupIds.includes(c.id)&&c.method==='move'));
    const healer='pg_player1_healer_1';
    assert(frames.every(f=>f.splitCalls.some(c=>c.id===healer&&c.method==='moveTo')));
    assert.deepEqual(frames[0].positions.find(c=>c.id===healer),frames.at(-1).positions.find(c=>c.id===healer));
});

for(const healersStay of [false,true])test(`provider/cache retains the seeded ${healersStay?'centre-support cancellation':'congestion stall'} without alternate route machinery`,()=>{
    const old=runWholeArmyFrames({healersStay}),now=runWholeArmyFrames({healersStay,routeProvider:true});
    for(let i=0;i<7;i++){
        const a=old.frames[i],b=now.frames[i];
        for(const key of ['positions','enemies','facts','phase','reason','targetId','startedAt','unchanged',
            'travel','baselineCalls','splitCalls','splitRecords'])assert.deepEqual(b[key],a[key],`tick ${i+1} ${key}`);
        assert.equal(b.routeDiagnostic.queries,b.requests.length);
        assert(b.requests.every(q=>q.goal.range===0&&q.options.maxOps===1000));
        assert(b.routeDiagnostic.queries<=(i===0?24:4));
        assert.equal(b.routeDiagnostic.reportedOps,b.requests.length*100);
        assert(b.facts.centreNeutral);assert.equal(new Set(b.positions.map(p=>`${p.x},${p.y}`)).size,14);
    }
    // The occupied next steps invalidate the seeded cache. Each active
    // observation spends the existing refresh budget without a new route.
    assert.deepEqual(now.frames.map(f=>f.requests.length),healersStay?[4,4,4,0,0,0,0]:[4,4,4,4,4,4,4]);
    assert.deepEqual(now.frames.map(f=>f.routeDiagnostic.cacheHits),[0,0,0,0,0,0,0]);
    assert.equal(now.frames.at(-1).reason,healersStay?'defence-unavailable':'no-displacement');
    assert.equal(now.frames[0].routeDiagnostic.excludedCandidates.geometry,5);
});
