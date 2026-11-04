// Invented observations with the rules' seven flags/full preset armies.
// Ownership projections are nominal-strength checks, not a capture/combat engine.
import test from 'node:test';
import assert from 'node:assert/strict';
import {planFlagContest, flagContestLimits} from '../../src/strategy/flag-raid-contest.js';
import {presetFixture} from '../fixtures/secondary-generated-world.js';
import {adoptionFlow} from '../fixtures/opening-adoption-flow-world.js';

const ids = ['medic', 'bow1', 'bow2', 'guardR2'];
function world(symmetry = 0, options = {}) {
    const owner = Object.hasOwn(options, 'owner') ? options.owner : false, melee = options.melee === true;
    const o = presetFixture(); o.tick = 2;
    o.myCreeps.forEach((c,i) => Object.assign(c, {x:5+i%4,y:80+Math.floor(i/4)}));
    o.enemies.forEach((c,i) => Object.assign(c, {x:90+i%4,y:90+Math.floor(i/4)}));
    const group = ids.map(id => o.myCreeps.find(c => c.id === id));
    [[30,40],[30,41],[31,40],[31,41]].forEach(([x,y],i) => Object.assign(group[i], {x,y}));
    const points = {centre:[5,8,true], north:[90,90,false], south:[90,88,false],
        east:[92,88,false], west:[94,90,false], near:[5,5,true], far:[45,40,owner]};
    for (const f of o.flags) {const [x,y,my] = points[f.id]; Object.assign(f, {x,y,my});}
    const goal = o.flags.find(f => f.id === 'far');
    if (melee) {
        const other = o.flags.find(f => f.id === 'east');
        [goal.effectType, other.effectType] = [other.effectType, goal.effectType];
    }
    const type = melee ? 'attack' : 'ranged_attack';
    const guard = o.enemies.find(c => c.body.some(p => p.type === type));
    const healer = o.enemies.find(c => c.body.some(p => p.type === 'heal'));
    Object.assign(guard, {x:57,y:40}); Object.assign(healer, {x:56,y:41});
    if (melee) disable(guard, 'attack', 5); // Three functioning melee parts.
    const project = ({x,y}) => {
        if (symmetry & 1) [x,y] = [y,x];
        if (symmetry & 2) x = 99-x;
        if (symmetry & 4) y = 99-y;
        return {x,y};
    };
    o.creeps = [...o.myCreeps, ...o.enemies];
    for (const c of [...o.creeps, ...o.flags]) Object.assign(c, project(c));
    return {o, group, goal, guard, healer, project};
}
function disable(c, type, n) {
    for (const p of c.body.filter(p => p.type === type).slice(0,n)) {p.hits = 0; c.hits -= 100;}
}
function plan(w) {
    const before = JSON.stringify(w.o);
    const p = planFlagContest(w.o, null, null, {read:() => 0,
        occupied:new Set(w.o.creeps.map(c => `${c.x},${c.y}`)), groupTravelDetour:true});
    assert.equal(JSON.stringify(w.o), before, 'ownership projection never mutates observations');
    assert(p.diagnostic.work.assessments <= flagContestLimits.assessments);
    return p;
}

for (let symmetry = 0; symmetry < 8; symmetry++) {
    for (const owner of [false, undefined]) test(`reject ranged capture that reverses strength, owner=${owner}, symmetry=${symmetry}`, () => {
        const w = world(symmetry, {owner});
        // Own one ranged penalty + vulnerability; enemy owns two healing penalties.
        // Enemy target: current144 > 1.25*(52.8+36), captured108 < 1.25*(66+36).
        // Neutral target: enemy already has full ranged power; captured is still108.
        assert.equal(w.goal.effectType, 'eff_ranged_attack_modifier');
        const p = plan(w); assert.equal(p.state, null); assert.equal(p.moves.size, 0);
        assert.equal(p.diagnostic.reason, 'no-supported-advantage');
    });
    test(`enemy melee penalty removal is included, symmetry=${symmetry}`, () => {
        const w = world(symmetry, {melee:true});
        // Current144 > 1.25*(59.4+36); capture restores enemy attack, reaching144.
        assert.equal(w.goal.effectType, 'eff_attack_modifier');
        assert.equal(plan(w).state, null);
    });
    test(`still favourable after capture remains eligible, symmetry=${symmetry}`, () => {
        const w = world(symmetry); disable(w.guard, 'ranged_attack', 3);
        const p = plan(w); assert.equal(p.state.flagId, w.goal.id);
        assert.deepEqual(p.state.ids, ids); assert.equal(p.diagnostic.deadline, 50);
        // Diagnostics continue to describe current observed strength, not the projection.
        assert.deepEqual(p.diagnostic.strength, [144,26.400000000000002,36]);
    });
}
test('strict post-capture factor rejects equality and admits one extra functioning part', () => {
    for (const extra of [false, true]) {
        const w = world();
        const centre = w.o.flags.find(f => f.id === 'centre');
        Object.assign(centre, {x:90,y:89,my:undefined});
        w.group.slice(1).forEach((c,i) => {if (!extra || i !== 0) disable(c, 'ranged_attack', 1);});
        disable(w.healer, 'heal', 4);
        // Captured outgoing90 or96; enemy60+12, whose strict1.25 threshold is90.
        const p = plan(w);
        if (extra) assert.equal(p.state.flagId, w.goal.id);
        else assert.equal(p.state, null);
    }
});
test('original high-value tier keeps priority', () => {
    const w = world(), high = w.o.flags.find(f => f.id === 'north');
    Object.assign(high, {x:35,y:40}); assert.equal(plan(w).state.flagId, high.id);
});
test('a safe attack flag remains available when ranged capture is rejected', () => {
    const w = world(), alternative = w.o.flags.find(f => f.id === 'east');
    Object.assign(alternative, {x:30,y:57,my:undefined});
    assert.equal(plan(w).state.flagId, alternative.id);
});
test('actual tick loop applies the projection at fresh post-opening admission', async t => {
    const scene = world();
    const w = await adoptionFlow(t, {opening:false,probe:false,adoption:false,
        configurationOverrides:{flagRaidExperiment:true,raidGroupTravelDetourExperiment:true},configure(w) {
            for (const c of w.spacing.creeps) {const s = scene.o.creeps.find(s => s.id === c.id); Object.assign(c, structuredClone(s));}
            for (const f of w.flags) {const s = scene.o.flags.find(s => s.id === f.id); Object.assign(f, s);}
            w.spacing.terrainAt = () => 0; w.distinct();
        }});
    w.searchPath = () => ({path:[],incomplete:true,ops:0});
    w.step(1); w.step(2);
    assert(!w.game.flagRaid.contest?.members);
    assert.equal(w.game.flagRaid.contest?.reason, 'no-supported-advantage');
});
