// Retained pre-integration policy controls, reconstructed by exact inverse hunks.
import test from 'node:test';
import assert from 'node:assert/strict';
import {checkRaidMovement} from '../fixtures/group-objective-generated-world.js';
import {world, ids, cell, range, parts, transforms, groupMoves} from '../fixtures/group-staged-world.js';

import fs from 'node:fs';
import {registerHooks} from 'node:module';
const source = fs.readFileSync(new URL('../../src/strategy/flag-raid-contest.js', import.meta.url), 'utf8')
    .replace("from './supported-contest.js'", `from ${JSON.stringify(new URL('../../src/strategy/supported-contest.js', import.meta.url).href)}`);
const before = new URL('../fixtures/group-before-staging.js', import.meta.url).href;
const current = new URL('../../src/strategy/group-travel-detour.js', import.meta.url).href;
const oldContest = source.replace("import {planGroupTravelDetour, groupDetourLimits, supportedGroupStep} from './group-travel-detour.js';",
    `import {planBeforeStaging as planGroupTravelDetour} from ${JSON.stringify(before)};
import {groupDetourLimits,supportedGroupStep} from ${JSON.stringify(current)};`);
registerHooks({resolve(s,c,next){
    if(s==='./flag-raid-contest.js' && c.parentURL?.endsWith('/src/strategy/flag-raid.js'))
        return {url:'data:text/javascript,'+encodeURIComponent(oldContest),shortCircuit:true};
    return next(s,c);
}});

// Independent first-step classification: enumerate the original eight neighbors,
// current occupancy and all gun/healer move-or-stay pairs, without planner helpers.
function alternatives(w) {
    const goal = w.flags.find(f => f.id === 'north'), group = ids.map(id => w.actor(id));
    const armed = w.enemies.filter(c => parts(c, 'attack') || parts(c, 'ranged_attack'));
    const margin = p => Math.min(...armed.map(e => range(p, e) -
        (parts(e, 'ranged_attack') ? 3 : 1) - (parts(e, 'move') ? 1 : 0)));
    const rows = [];
    for (const actor of group) for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue;
        const p = {x: actor.x + dx, y: actor.y + dy};
        const supported = group.slice(1).every(gun => [gun, gun === actor ? p : gun].every(g =>
            [group[0], group[0] === actor ? p : group[0]].every(h => range(g, h) <= 3)));
        const distance = range(p, goal), current = range(actor, goal);
        const manhattan = q => Math.abs(q.x - goal.x) + Math.abs(q.y - goal.y);
        rows.push({id: actor.id, ...p, supported, margin: margin(p),
            empty: !w.spacing.creeps.some(c => cell(c) === cell(p)),
            progress: distance < current || distance === current && manhattan(p) < manhattan(actor)});
    }
    return rows;
}

for (const [i, transform] of transforms.entries()) {
    test(`guarded flags remove cooldown escape objectives and retain all holds, symmetry=${i}`, async t => {
        const w = await world(t, transform, {guarded: true}), admissions = [], releases = [];
        const initial = w.myCreeps.map(c => cell(c));
        for (let tick = 2; tick <= 51; tick++) {
            w.step(tick); checkRaidMovement(w);
            assert.equal(w.calls.filter(c => c.method === 'move').length, 0);
            const decisions = w.logs.filter(d => d.type === 'action-decision' && d.channel === 'movement');
            assert.equal(decisions.length, 14);
            assert(decisions.every(d => d.reason === 'flag-raid-route-hold'));
            assert.equal(w.game.flagRaid.armyTargets.length, 0);
            assert.equal(w.game.flagRaid.targets.length, 0);
            assert.equal(w.game.flagRaid.work.fieldCells, 0, 'no safe unowned flag can seed the army field');
            const s = w.raidPlan.state.contest, d = w.game.flagRaid.contest;
            if (s?.phase === 'active') {
                assert.equal(s.mode, 'stage'); assert.equal(s.flagId, 'north');
                assert.equal(d.detour.reason, 'not-quiet-travel');
                if (s.started === tick) admissions.push(tick);
            } else if (d.phase === 'withdraw') {
                assert.equal(d.reason, 'stalled'); assert.equal(s.until, tick + 5); releases.push(tick);
            }
            w.observe(w.calls.filter(c => c.method === 'move'));
        }
        assert.deepEqual(admissions, [2, 10, 18, 26, 34, 42, 50]);
        assert.deepEqual(releases, [5, 13, 21, 29, 37, 45]);
        assert.deepEqual(w.myCreeps.map(c => cell(c)), initial);
    });
    test(`staging repeats when cooldown displacement is unobserved, symmetry=${i}`, async t => {
        const w = await world(t, transform), admitted = [], released = [];
        let ordinaryReleaseSteps = 0;
        for (let tick = 2; tick <= 26; tick++) {
            w.step(tick); checkRaidMovement(w);
            const s = w.raidPlan.state.contest, d = w.game.flagRaid.contest;
            if (s?.phase === 'active') {
                assert.equal(groupMoves(w).length, 0);
                assert.equal(s.mode, 'stage'); assert.equal(s.flagId, 'north');
                assert.deepEqual(new Set(s.ids), new Set(ids));
                assert.equal(d.deadline, s.started + 48);
                assert.equal(d.detour.reason, 'not-quiet-travel');
                assert.equal(d.detour.work.nodes, 0);
                assert.equal(d.work.neighbours, 32);
                assert(d.work.supportPairs > 0);
                if (s.started === tick) admitted.push(tick);
            } else if (d.phase === 'withdraw') {
                assert.equal(d.reason, 'stalled'); assert.equal(s.until, tick + 5);
                assert.equal(s.stalledFlagId, 'north'); released.push(tick);
            } else assert.equal(d.phase, 'cooldown');
            if (s?.phase !== 'active') ordinaryReleaseSteps += groupMoves(w).length;
        }
        assert.deepEqual(admitted, [2, 10, 18, 26]);
        assert.deepEqual(released, [5, 13, 21]);
        assert(ordinaryReleaseSteps > 0, 'release allows ordinary movement; these arrivals are deliberately withheld');
        assert.equal(w.policyCalls, 26);
    });
    test(`pressure and support exclude progress but permit non-goalward steps, symmetry=${i}`, async t => {
        const w = await world(t, transform); w.step(2); checkRaidMovement(w);
        const rows = alternatives(w), advancing = rows.filter(p => p.empty && p.progress);
        assert(advancing.length);
        assert(advancing.some(p => p.margin < 8));
        assert(advancing.some(p => p.margin >= 8 && !p.supported));
        assert.equal(advancing.filter(p => p.margin >= 8 && p.supported).length, 0);
        assert(rows.some(p => p.empty && !p.progress && p.margin >= 8 && p.supported),
            'a safe non-goalward step exists, not a proved complete route');
        assert.equal(groupMoves(w).length, 0);
    });
    test(`one-cell pressure clearance restores ordinary staging progress, symmetry=${i}`, async t => {
        const w = await world(t, transform, {clearance: true}); w.step(2); checkRaidMovement(w);
        assert.equal(w.raidPlan.state.contest.mode, 'stage');
        assert.equal(w.game.flagRaid.contest.detour.reason, 'not-quiet-travel');
        const proposed = groupMoves(w); assert(proposed.length);
        for (const p of proposed) assert(alternatives(w).some(a => a.id === p.id && cell(a) === cell(p) &&
            a.empty && a.progress && a.margin >= 8 && a.supported));
        w.observe(proposed); w.step(3); checkRaidMovement(w);
        assert.equal(w.raidPlan.state.contest.started, 2);
        assert.equal(w.raidPlan.state.contest.stalls, 0);
        assert.equal(w.game.flagRaid.contest.deadline, 50);
    });
}
test('quiet-detour switch does not change staged movement eligibility', async t => {
    const w = await world(t, transforms[0], {detour: false}); w.step(2); checkRaidMovement(w);
    assert.equal(w.raidPlan.state.contest.mode, 'stage');
    assert.equal(groupMoves(w).length, 0); assert.equal(w.game.flagRaid.contest.detour, undefined);
});
test('unobserved positive-control proposals still expire at the original stall bound', async t => {
    const w = await world(t, transforms[0], {clearance: true});
    for (let tick = 2; tick <= 4; tick++) {w.step(tick); checkRaidMovement(w); assert(groupMoves(w).length);}
    w.step(5); checkRaidMovement(w); assert.equal(w.game.flagRaid.contest.reason, 'stalled');
    assert.equal(w.raidPlan.state.contest.until, 10);
});
test('supplying ordinary cooldown arrivals changes the next admission geometry', async t => {
    const w = await world(t, transforms[0]);
    const initial = ids.map(id => cell(w.actor(id)));
    let releasedSteps = 0;
    for (let tick = 2; tick <= 10; tick++) {
        w.step(tick); checkRaidMovement(w);
        if (tick === 5) assert.equal(w.game.flagRaid.contest.reason, 'stalled');
        const steps = groupMoves(w);
        if (w.raidPlan.state.contest?.phase !== 'active') releasedSteps += steps.length;
        w.observe(steps);
    }
    assert(releasedSteps > 0);
    assert.notDeepEqual(ids.map(id => cell(w.actor(id))), initial);
});
test('opening one low-value flag restores ordinary movement during cooldown', async t => {
    const w = await world(t, transforms[0], {guarded: true});
    for (let tick = 2; tick <= 4; tick++) {w.step(tick); checkRaidMovement(w); assert.equal(groupMoves(w).length, 0);}
    Object.assign(w.enemies.find(c => c.id === 'foe8'), {x: 98, y: 98}); w.distinct();
    w.step(5); checkRaidMovement(w);
    assert.equal(w.game.flagRaid.contest.reason, 'stalled');
    assert.equal(w.raidPlan.state.contest.until, 10);
    assert(w.game.flagRaid.work.fieldCells > 0);
    assert(groupMoves(w).length > 0);
    const far = w.flags.findIndex(f => f.id === 'far');
    assert(w.game.flagRaid.armyTargets.length > 0);
    assert(w.game.flagRaid.armyTargets.every(([, flag]) => flag === far));
});
