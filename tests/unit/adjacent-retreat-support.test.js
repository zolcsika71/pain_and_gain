import test from 'node:test';
import assert from 'node:assert/strict';
import {selectMovementPlan} from '../../src/tactics/movement.js';
import {selectHealingDecision} from '../../src/tactics/healing.js';
import {moveCreeps,executeTactics} from '../../src/arena/execute.js';
import {range,unit,world,add} from '../fixtures/ranged-generated-world.js';

function adjacent(){const w=world();w.e.x=9;return w;}
const plan=(w,c=w.r)=>selectMovementPlan(c,w.enemies,w.flag,null,w.friends,false,w.spacing);
const band=(r,h)=>range(r,h)<=1?1:range(r,h)<=3?3:null;
function tick(w,engagements=new Map(),escort=null,pair=null){
    const decisions=[];for(const c of w.friends)c.calls=[];
    assert.equal(new Set(w.spacing.creeps.map(c=>`${c.x},${c.y}`)).size,w.spacing.creeps.length);
    moveCreeps(w.friends,w.enemies,w.flag,engagements,new Map(),escort,null,
        {decision:d=>{decisions.push(d);return null;}},false,pair,w.spacing);
    executeTactics(w.friends,w.enemies,w.friends.filter(c=>c.hits<c.hitsMax));
    assert(w.friends.every(c=>c.calls.filter(a=>a.method==='moveTo').length<=1));
    return{reason:decisions.find(d=>d.actorId===w.r.id).reason,
        requested:w.r.calls.find(a=>a.method==='moveTo')??null,
        healerMove:w.h.calls.find(a=>a.method==='moveTo'||a.method==='move')??null,
        ranged:w.r.calls.filter(a=>a.method==='rangedAttack'),healing:w.h.calls.filter(a=>['heal','rangedHeal'].includes(a.method))};
}

test('production adjacent retreat prefers an equally safe escape retaining an available healer',t=>{
    const w=adjacent();Object.assign(w.h,{x:8,y:13});
    const oldFirst={x:11,y:9},preserving={x:11,y:10};
    assert.equal(band(w.r,w.h),3);assert.equal(band(oldFirst,w.h),null);assert.equal(band(preserving,w.h),3);
    for(const p of [oldFirst,preserving]){
        assert.equal(w.spacing.terrainAt(p),0);assert(range(p,w.e)>1);assert(range(p,w.e)<=3);
        assert(!w.spacing.creeps.some(c=>c.x===p.x&&c.y===p.y));
    }
    const p=plan(w);assert.equal(p.reason,'ranged-melee-retreat');assert.deepEqual(p.target,preserving);
    const current=tick(w);assert.deepEqual(current.requested,{method:'moveTo',id:null,...preserving});
    assert.equal(current.ranged.length,1);assert.equal(current.healing[0].method,'rangedHeal');
    assert.deepEqual([w.r.x,w.r.y],[10,10]); // Accepted call is not displacement.
    Object.assign(w.r,preserving);const next=tick(w);
    assert.equal(next.reason,'combat-in-range');assert.equal(next.ranged.length,1);
    assert.equal(next.healing[0].method,'rangedHeal');assert.equal(next.healing[0].id,'r');
    t.diagnostic(JSON.stringify({current:{r:[10,10],h:[8,13],melee:[9,10]},oldFirst,
        preserving,nextRangedRange:range(w.r,w.e),sameTickAndNextHealing:'rangedHeal',generated:true}));
});

test('adjacent healing is preferred too, but emergency escape remains when preservation is impossible',()=>{
    const w=adjacent();Object.assign(w.h,{x:10,y:11});
    const p=plan(w);assert.deepEqual(p.target,{x:11,y:10});assert.equal(band(p.target,w.h),1);
    w.spacing.terrainAt=q=>q.x===11&&q.y===9?0:1;
    const forced=plan(w);assert.deepEqual(forced.target,{x:11,y:9});assert.equal(band(forced.target,w.h),3);
    // Do not keep a ranged actor in current melee reach just to retain direct healing.
    assert.equal(range(w.r,w.e),1);assert.equal(range(forced.target,w.e),2);
});

test('a later support-preserving exit must not regain ranged exposure escaped by the original safe choice',()=>{
    const w=adjacent();Object.assign(w.h,{x:8,y:13});
    const threat=add(w,unit('ranged',10,13,['ranged_attack','move'],{my:false}));
    // First11,9 escapes this current source; later11,10 retains it. Do not
    // trade that exposure improvement just to preserve healer access.
    w.spacing.terrainAt=p=>p.x===11&&[9,10].includes(p.y)?0:1;
    assert.equal(range(w.r,threat),3);assert.equal(range({x:11,y:9},threat),4);
    assert.equal(band({x:11,y:10},w.h),3);
    assert.deepEqual(plan(w).target,{x:11,y:9});
});

test('static melee yields retreat then stable standoff without a production approach/retreat bounce',()=>{
    const w=adjacent(),engagements=new Map(),reasons=[];
    for(const pos of [[10,10],[11,9],[11,9],[11,9]]){
        [w.r.x,w.r.y]=pos;const x=tick(w,engagements);reasons.push(x.reason);
        assert.equal(x.ranged.length,1);assert.equal(x.healing[0].method,'rangedHeal');
    }
    assert.deepEqual(reasons,['ranged-melee-retreat',...Array(3).fill('combat-in-range')]);
});

test('reacting melee can cause repeated retreat after ordinary range-four pursuit; retain the necessary escape distinction',t=>{
    const w=adjacent();Object.assign(w.h,{x:11,y:12});const trace=[],engagements=new Map();
    // Each supplied displacement is at most one cell; no engine movement resolver.
    const positions=[[[10,10],[9,10]],[[11,9],[8,10]],[[11,9],[7,10]],[[10,10],[8,10]],[[10,10],[9,10]]];
    for(const [r,e] of positions){
        [w.r.x,w.r.y]=r;[w.e.x,w.e.y]=e;const out=tick(w,engagements);
        if(out.reason==='ranged-melee-retreat')assert.equal(range(w.r,w.e),1);
        if(out.reason==='combat-approach')assert(range(w.r,w.e)>3);
        trace.push({r,e,reason:out.reason,attacks:out.ranged.length});
    }
    assert.deepEqual(trace.map(x=>x.reason),['ranged-melee-retreat','combat-in-range','combat-approach','combat-in-range','ranged-melee-retreat']);
    assert.deepEqual(trace.map(x=>x.attacks),[1,1,0,1,1]);
    t.diagnostic(JSON.stringify({generated:true,trace,notAStaticEnemyLoop:true}));
});

test('blocked exits, rejected/unknown calls and accepted non-displacement preserve current attacks and observed progress',()=>{
    for(const result of [-11,undefined,0]){
        const w=adjacent();w.r.moveTo=p=>{w.r.calls.push({method:'moveTo',x:p.x,y:p.y});return result;};
        for(let i=0;i<3;i++){const out=tick(w);assert.equal(out.reason,'ranged-melee-retreat');assert.equal(out.ranged.length,1);
            assert.deepEqual([w.r.x,w.r.y],[10,10]);assert.equal(out.healing[0].method,'rangedHeal');}
        w.spacing.terrainAt=()=>undefined;const blocked=tick(w);
        assert.equal(blocked.reason,'combat-in-range');assert.equal(blocked.requested,null);assert.equal(blocked.ranged.length,1);
    }
});

for (const safeAlternative of [true, false]) test(`two resolved moves: healer ${safeAlternative ? 'keeps contact' : 'retains its safer retreat'}`, () => {
    const w = adjacent();
    w.r.y = w.e.y = 11;
    Object.assign(w.h, {x: 8, y: 13});
    const shooter = add(w, unit('shooter', 11, 10, ['ranged_attack'], {my: false}));
    const escape = {x: 11, y: 11}, original = {x: 7, y: 13}, alternative = {x: 8, y: 14};
    // Both retreats are legal on the snapshot. Only the healer can choose a different exit.
    const plain = new Set(['9,11', '10,11', '11,10', '11,11', '7,13', '8,13',
        safeAlternative ? '8,14' : '9,13']);
    w.spacing.terrainAt = p => plain.has(`${p.x},${p.y}`) ? 0 : 1;
    assert.deepEqual(plan(w).target, escape);
    assert.equal(plan(w, w.h).reason, 'healer-pressure-retreat');
    assert.deepEqual(plan(w, w.h).target, original);
    assert.equal(band(escape, w.h), 3);
    assert.equal(band(w.r, original), 3);
    assert.equal(band(escape, original), null);
    assert(range(w.h, shooter) <= 3 && range(original, shooter) > 3);
    if (!safeAlternative) assert(range({x: 9, y: 13}, shooter) <= 3);

    // Put the healer first. Planning must see the selected escape before either call.
    w.friends.reverse();
    const current = tick(w);
    assert.deepEqual(current.requested, {method: 'moveTo', id: null, ...escape});
    assert.deepEqual(current.healerMove, safeAlternative ? {method: 'move', direction: 5}
        : {method: 'moveTo', id: null, ...original});
    // Resolve the issued adjacent commands together before observing tick two.
    const healerDestination = current.healerMove.method === 'move'
        ? {x: w.h.x, y: w.h.y + 1} : {x: current.healerMove.x, y: current.healerMove.y};
    assert.deepEqual(healerDestination, safeAlternative ? alternative : original);
    Object.assign(w.r, {x: current.requested.x, y: current.requested.y});
    Object.assign(w.h, healerDestination);
    const next = tick(w);
    assert.deepEqual({x: w.r.x, y: w.r.y}, escape);
    assert.equal(band(w.r, w.h), safeAlternative ? 3 : null);
    assert.deepEqual(next.healing, safeAlternative ? [{method: 'rangedHeal', id: w.r.id, ...escape}] : []);
});

function partialRetreat(unsafeRecovery = false) {
    const w = adjacent();
    w.r.y = w.e.y = 11;
    Object.assign(w.h, {x: 7, y: 13});
    const shooter = add(w, unit('shooter', 4, 10, ['ranged_attack'], {my: false}));
    const escape = {x: 11, y: 11};
    const recovery = {x: 8, y: 13};
    const safeRetreat = {x: 7, y: 14};
    const plain = new Set(['9,11', '10,11', '11,11', '7,13', '8,13']);
    let patrol;
    if (unsafeRecovery) {
        plain.add('7,14');
        plain.add('12,11');
        plain.add('7,16');
        add(w, unit('other-injury', 7, 16, ['move'], {hits: 20, fatigue: 1}));
        patrol = add(w, unit('patrol', 12, 16, ['ranged_attack'], {my: false}));
    }
    w.spacing.terrainAt = p => plain.has(`${p.x},${p.y}`) ? 0 : 1;

    const engagements = new Map();
    const current = tick(w, engagements);
    assert.deepEqual(current.requested, {method: 'moveTo', id: null, ...escape});
    assert.deepEqual(current.healerMove, {method: 'moveTo', id: null, ...recovery});
    assert.equal(band(w.r, w.h), 3);
    assert.equal(band(escape, w.h), null);
    assert.equal(band(escape, recovery), 3);
    assert(range(recovery, shooter) > 3 && range(recovery, w.e) > 1);
    return {w, engagements, escape, recovery, safeRetreat, patrol};
}

test('partial retreat: ranged-only movement is followed by a safe step and a heal', () => {
    const {w, engagements, escape, recovery} = partialRetreat();
    // Only the ranged command resolves. The healer's accepted call did not move it.
    Object.assign(w.r, escape);
    assert.equal(band(w.r, w.h), null);
    const next = tick(w, engagements);
    assert.equal(next.requested, null);
    assert.deepEqual(next.healerMove, {method: 'moveTo', id: null, ...recovery});
    assert.deepEqual(next.healing, []);

    Object.assign(w.h, {x: next.healerMove.x, y: next.healerMove.y});
    assert.equal(band(w.r, w.h), 3);
    assert.deepEqual(tick(w, engagements).healing, [{method: 'rangedHeal', id: w.r.id, ...escape}]);
});

test('partial retreat: healer-only movement heals the observed ally and does not chase the missed escape', () => {
    const {w, engagements, recovery} = partialRetreat();
    const observed = {x: w.r.x, y: w.r.y};
    Object.assign(w.h, recovery);
    assert.equal(band(w.r, w.h), 3);
    const next = tick(w, engagements);
    assert.equal(next.healerMove, null);
    assert.deepEqual(next.healing, [{method: 'rangedHeal', id: w.r.id, ...observed}]);
});

test('partial retreat: unsafe contact recovery leaves the healer retreat and second ranged escape intact', () => {
    const {w, engagements, escape, recovery, safeRetreat, patrol} = partialRetreat(true);
    Object.assign(w.r, escape);
    w.e.x = 10;
    Object.assign(patrol, {x: 11, y: 15});
    assert.equal(band(w.r, w.h), null);
    assert.equal(band(w.r, recovery), 3);
    assert(range(w.h, patrol) > 3 && range(recovery, patrol) <= 3);
    assert.equal(band(w.r, safeRetreat), null);
    assert(range(safeRetreat, patrol) > 3);
    assert.equal(range(w.r, w.e), 1);

    const next = tick(w, engagements);
    assert.deepEqual(next.healerMove, {method: 'moveTo', id: null, ...safeRetreat});
    assert.equal(next.reason, 'ranged-melee-retreat');
    assert.deepEqual(next.requested, {method: 'moveTo', id: null, x: 12, y: 11});
    assert(next.healing.every(call => call.id !== w.r.id));
});

function competingHealers(blockAlternative = false) {
    const w = adjacent();
    Object.assign(w.h, {x: 19, y: 21});
    Object.assign(w.r, {id: 'r-flexible', x: 22, y: 23});
    Object.assign(w.e, {x: 21, y: 24});
    const constrained = add(w, unit('h-constrained', 21, 19, ['heal', 'move']));
    // Both escaped allies are range three from the shared cell. At that cell,
    // the existing equal-capacity healing tie-break selects this ally by ID.
    const ally = add(w, unit('r-constrained', 18, 17, ['ranged_attack', 'move'], {hits: 40}));
    add(w, unit('pursuer', 19, 16, ['attack'], {my: false}));
    add(w, unit('flank-flexible', 18, 22, ['attack'], {my: false}));
    add(w, unit('flank-constrained', 22, 20, ['attack'], {my: false}));
    const shared = {x: 20, y: 20}, alternative = {x: 20, y: 22};
    const flexibleEscape = {x: 23, y: 23}, constrainedEscape = {x: 17, y: 17};
    const flexibleFallback = {x: 19, y: 20}, constrainedFallback = {x: 21, y: 18};
    const plain = [...w.spacing.creeps.map(({x, y}) => ({x, y})), shared, flexibleEscape, constrainedEscape,
        flexibleFallback, constrainedFallback];
    if (!blockAlternative) plain.push(alternative);
    w.spacing.terrainAt = p => plain.some(cell => range(cell, p) === 0) ? 0 : 1;
    return {w, constrained, ally, shared, alternative, flexibleEscape, constrainedEscape, flexibleFallback, constrainedFallback};
}

const movesIssued = creep => creep.calls.filter(call => ['move', 'moveTo'].includes(call.method));

for (const reversed of [false, true]) test(`competing healers preserve both contacts with ${reversed ? 'reversed' : 'original'} roster order`, () => {
    const {w, constrained, ally, shared, alternative, flexibleEscape, constrainedEscape} = competingHealers();
    const roster = w.friends;
    for (const [healer, other, direction] of [[w.h, constrained, 2], [constrained, w.h, 6]]) {
        w.friends = roster.filter(creep => creep !== other);
        tick(w);
        assert.deepEqual(movesIssued(healer), [{method: 'move', direction}]);
        assert.equal(range(healer, shared), 1);
    }
    w.friends = reversed ? [...roster].reverse() : roster;
    if (reversed) w.spacing.creeps.reverse();
    const engagements = new Map();
    tick(w, engagements);
    assert.deepEqual(movesIssued(w.r), [{method: 'moveTo', id: null, ...flexibleEscape}]);
    assert.deepEqual(movesIssued(ally), [{method: 'moveTo', id: null, ...constrainedEscape}]);
    assert.deepEqual(movesIssued(constrained), [{method: 'move', direction: 6}]);
    assert.deepEqual(movesIssued(w.h), [{method: 'move', direction: 4}]);

    // Resolve the four verified commands before running the production tick again.
    for (const [creep, position] of [[w.h, alternative], [constrained, shared],
        [w.r, flexibleEscape], [ally, constrainedEscape]]) Object.assign(creep, position);
    tick(w, engagements);
    assert.deepEqual(w.h.calls.filter(call => call.method === 'rangedHeal'),
        [{method: 'rangedHeal', id: w.r.id, ...flexibleEscape}]);
    assert.deepEqual(constrained.calls.filter(call => call.method === 'rangedHeal'),
        [{method: 'rangedHeal', id: ally.id, ...constrainedEscape}]);
});

for (const reversed of [false, true]) test(`competing healers recover from observed ranged-only retreats with ${reversed ? 'reversed' : 'original'} roster order`, () => {
    const {w, constrained, ally, shared, alternative, flexibleEscape, constrainedEscape,
        flexibleFallback, constrainedFallback} = competingHealers();
    const terrainAt = w.spacing.terrainAt;
    w.spacing.terrainAt = p => [flexibleFallback, constrainedFallback].some(cell => range(cell, p) === 0)
        ? 1 : terrainAt(p);
    const engagements = new Map();
    tick(w, engagements);
    assert.deepEqual(movesIssued(w.r), [{method: 'moveTo', id: null, ...flexibleEscape}]);
    assert.deepEqual(movesIssued(ally), [{method: 'moveTo', id: null, ...constrainedEscape}]);
    // Both ranged moves resolve. Neither healer moves until the next observation.
    Object.assign(w.r, flexibleEscape);
    Object.assign(ally, constrainedEscape);
    assert.equal(band(w.r, w.h), null);
    assert.equal(band(ally, constrained), null);
    assert.deepEqual(plan(w, w.h).target, shared);
    assert.deepEqual(plan(w, constrained).target, shared);
    if (reversed) {
        w.friends.reverse();
        w.spacing.creeps.reverse();
    }
    const recovery = tick(w, engagements);
    assert.equal(recovery.requested, null);
    assert.deepEqual(movesIssued(ally), []);
    assert.deepEqual(movesIssued(constrained).map(({x, y}) => ({x, y})), [shared]);
    assert.deepEqual(movesIssued(w.h).map(({x, y}) => ({x, y})), [alternative]);

    Object.assign(w.h, alternative);
    Object.assign(constrained, shared);
    tick(w, engagements);
    assert.deepEqual(w.h.calls.filter(call => call.method === 'rangedHeal'),
        [{method: 'rangedHeal', id: w.r.id, ...flexibleEscape}]);
    assert.deepEqual(constrained.calls.filter(call => call.method === 'rangedHeal'),
        [{method: 'rangedHeal', id: ally.id, ...constrainedEscape}]);
});

test('competing healers respect the blocked alternative and both ranged escapes', () => {
    for (const reversed of [false, true]) {
        const {w, constrained, ally, shared, alternative, flexibleEscape, constrainedEscape,
            flexibleFallback, constrainedFallback} = competingHealers(true);
        if (reversed) w.friends.reverse();
        assert.equal(w.spacing.terrainAt(alternative), 1);
        assert(w.enemies.every(enemy => range(shared, enemy) > 1));
        tick(w);
        for (const [healer, direction, fallback] of [[w.h, 2, flexibleFallback], [constrained, 6, constrainedFallback]]) {
            const moves = movesIssued(healer);
            assert.equal(moves.length, 1);
            assert(w.enemies.every(enemy => range(fallback, enemy) > 1));
            assert.deepEqual(moves[0], moves[0].method === 'move' ? {method: 'move', direction}
                : {method: 'moveTo', id: null, ...fallback});
        }
        assert([w.h, constrained].flatMap(movesIssued).filter(call => call.method === 'move').length <= 1);
        assert.deepEqual(movesIssued(w.r), [{method: 'moveTo', id: null, ...flexibleEscape}]);
        assert.deepEqual(movesIssued(ally), [{method: 'moveTo', id: null, ...constrainedEscape}]);
    }
});

for (const observed of [false, true]) for (const reversed of [false, true]) {
    test(`fatigued healer yields ${observed ? 'observed' : 'planned'} recovery with ${reversed ? 'reversed' : 'original'} roster order`, () => {
        const {w, constrained, ally, shared, alternative, flexibleEscape, constrainedEscape,
            flexibleFallback, constrainedFallback} = competingHealers(true);
        // Both injuries are in range from the shared square. The flexible
        // healer's own ally has the greater healable deficit there.
        ally.hits = 98;
        const recovery = {x: 20, y: 18};
        const blockerExit = {x: 20, y: 17};
        const blocker = add(w, unit('block-recovery', recovery.x, recovery.y, ['move'], {my: false}));
        const terrainAt = w.spacing.terrainAt;
        w.spacing.terrainAt = p => [recovery, blockerExit].some(cell => range(cell, p) === 0) ? 0
            : observed && [flexibleFallback, constrainedFallback].some(cell => range(cell, p) === 0) ? 1
                : terrainAt(p);
        if (reversed) {
            w.friends.reverse();
            w.spacing.creeps.reverse();
        }
        assert.equal(w.spacing.terrainAt(alternative), 1);
        const engagements = new Map();
        if (observed) {
            tick(w, engagements);
            assert.deepEqual(movesIssued(w.r), [{method: 'moveTo', id: null, ...flexibleEscape}]);
            assert.deepEqual(movesIssued(ally), [{method: 'moveTo', id: null, ...constrainedEscape}]);
            Object.assign(w.r, flexibleEscape);
            Object.assign(ally, constrainedEscape);
        }
        const allyBeforeEscape = {x: ally.x, y: ally.y};
        constrained.fatigue = 1;
        const moveTo = constrained.moveTo;
        constrained.moveTo = target => {
            moveTo(target);
            return constrained.fatigue ? -11 : 0;
        };
        tick(w, engagements);
        assert(movesIssued(constrained).every(call => call.method === 'moveTo' && range(call, shared) > 0));
        // The mobile healer can select this cell only if the fatigued one
        // left it available in the tick's actual movement reservations.
        assert.deepEqual(movesIssued(w.h), observed ? [{method: 'moveTo', id: null, ...shared}]
            : [{method: 'move', direction: 2}]);
        if (!observed) {
            assert.deepEqual(constrained.calls.filter(call => call.method === 'rangedHeal'),
                [{method: 'rangedHeal', id: ally.id, ...allyBeforeEscape}]);
            assert.deepEqual(movesIssued(w.r), [{method: 'moveTo', id: null, ...flexibleEscape}]);
            assert.deepEqual(movesIssued(ally), [{method: 'moveTo', id: null, ...constrainedEscape}]);
            Object.assign(w.r, flexibleEscape);
            Object.assign(ally, constrainedEscape);
        } else {
            assert.deepEqual(movesIssued(w.r), []);
            assert.deepEqual(movesIssued(ally), []);
        }

        Object.assign(w.h, shared);
        tick(w, engagements);
        assert.deepEqual(w.h.calls.filter(call => call.method === 'rangedHeal'),
            [{method: 'rangedHeal', id: w.r.id, ...flexibleEscape}]);

        // The shared cell is occupied. Fatigue clears as the blocker leaves
        // the other cell, so A should use that newly observed safe opening.
        constrained.fatigue = 0;
        Object.assign(blocker, blockerExit);
        assert.equal(range(w.h, shared), 0);
        assert(w.spacing.creeps.every(creep => range(creep, recovery) > 0));
        assert.equal(band(recovery, ally), 3);
        tick(w, engagements);
        assert.deepEqual(movesIssued(constrained), [{method: 'moveTo', id: null, ...recovery}]);
        assert.deepEqual(movesIssued(w.h), []);
        assert.deepEqual(w.h.calls.filter(call => call.method === 'rangedHeal'),
            [{method: 'rangedHeal', id: w.r.id, ...flexibleEscape}]);
        Object.assign(constrained, recovery);
        tick(w, engagements);
        assert.deepEqual(constrained.calls.filter(call => call.method === 'rangedHeal'),
            [{method: 'rangedHeal', id: ally.id, ...constrainedEscape}]);
    });
}

test('ordinary healer holds contact instead of starting a distant approach, unless escort or pair owns movement', () => {
    for (const owner of ['ordinary', 'escort', 'pair']) {
        const w = adjacent();
        Object.assign(w.h, {x: 8, y: 13});
        const remote = add(w, unit('remote-injury', 4, 16, ['move'], {hits: 20}));
        const plain = new Set(['10,10', '9,10', '8,13', '11,10', '7,13', '6,14', '5,15', '4,16']);
        w.spacing.terrainAt = p => plain.has(`${p.x},${p.y}`) ? 0 : 1;
        assert.equal(plan(w, w.h).reason, 'injured-ally-approach');
        const escort = owner === 'escort' ? {healerId: w.h.id, ally: remote, mode: 'move-attempt'} : null;
        const pair = owner === 'pair' ? {context: {leaderId: w.h.id},
            moves: new Map([[w.h.id, {target: {x: 7, y: 13}, reason: 'pair-step'}]])} : null;
        const current = tick(w, new Map(), escort, pair);
        assert.deepEqual(current.requested, {method: 'moveTo', id: null, x: 11, y: 10});
        assert.deepEqual(current.healerMove, owner === 'ordinary' ? null : owner === 'escort'
            ? {method: 'moveTo', id: remote.id, x: remote.x, y: remote.y}
            : {method: 'moveTo', id: null, x: 7, y: 13});
        if (owner === 'ordinary') {
            Object.assign(w.r, {x: current.requested.x, y: current.requested.y});
            assert.deepEqual(tick(w).healing, [{method: 'rangedHeal', id: w.r.id, x: 11, y: 10}]);
        }
    }
});

test('retreat preference never replaces higher-priority escort/pair owners or loses compatible attacks',()=>{
    for(const owner of ['escort','pair']){
        const w=adjacent();const out=tick(w,new Map(),owner==='escort'?{healerId:w.r.id,mode:'hold'}:null,
            owner==='pair'?{context:{leaderId:w.r.id},moves:new Map([[w.r.id,{target:null,reason:'pair-hold'}]])}:null);
        assert.equal(out.requested,null);assert.equal(out.ranged.length,1);
        assert.equal(out.reason,owner==='escort'?'escort-in-range':'pair-hold');
    }
});

test('all current functioning healers count; lost healing does not veto an otherwise necessary escape',()=>{
    const w=adjacent();Object.assign(w.h,{x:8,y:13,fatigue:1});w.h.body[1].hits=0;
    assert.deepEqual(plan(w).target,{x:11,y:10});
    w.h.body[0].hits=0;assert.deepEqual(plan(w).target,{x:11,y:9});
    w.h.body[0].hits=1;add(w,unit('other',10,13,['heal','move']));
    assert.deepEqual(plan(w).target,{x:11,y:10});
    assert.equal(selectHealingDecision(w.h,[w.r]).action.method,'rangedHeal');
});

test('support preference stays within one eight-cell scan and cannot select blocked or reserved support exits',()=>{
    for(const unavailable of ['reserved','occupied','unknown']){
        const w=adjacent();Object.assign(w.h,{x:8,y:13});
        if(unavailable==='reserved')w.spacing.reserved=new Set(['11,10','11,11']);
        if(unavailable==='occupied')for(const y of [10,11])add(w,unit(`block${y}`,11,y,['move']));
        let reads=0;w.spacing.terrainAt=p=>{reads++;return unavailable==='unknown'&&p.x===11&&p.y>=10?undefined:0;};
        assert.deepEqual(plan(w).target,{x:11,y:9});assert(reads<=8);assert.equal(reads,8);
    }
    const w=adjacent();Object.assign(w.h,{x:8,y:13});let reads=0;
    w.spacing.terrainAt=()=>{reads++;return 1;};assert.equal(plan(w).reason,'combat-in-range');assert.equal(reads,8);
});

test('support choice is invariant to IDs/order, observations are immutable and range-two remains a hold',()=>{
    for(const reverse of [false,true]){
        const w=adjacent();Object.assign(w.h,{x:8,y:13});w.r.id='renamed-r';w.h.id='renamed-h';
        if(reverse){w.friends.reverse();w.enemies.reverse();w.spacing.creeps.reverse();}
        const before=JSON.stringify(w);assert.deepEqual(plan(w).target,{x:11,y:10});assert.equal(JSON.stringify(w),before);
        w.e.x=8;assert.equal(plan(w).reason,'combat-in-range'); // Rejected pre-contact policy is not installed.
    }
});

function rangedPressureWorld() {
    const w = adjacent();
    const shooter = add(w, unit('north-shooter', 10, 7, ['ranged_attack', 'move'], {my: false}));
    return {w, shooter};
}

test('adjacent retreat drops avoidable ranged exposure while preserving healing and current attacks', t => {
    const {w, shooter} = rangedPressureWorld();
    const original = {x: 11, y: 9}, better = {x: 11, y: 11};
    assert.equal(range(w.r, shooter), 3);
    for (const p of [original, better]) {
        assert(range(p, w.e) > 1 && range(p, w.e) <= 3);
        assert(range(p, w.h) <= 3);
        assert.equal(w.spacing.terrainAt(p), 0);
        assert(!w.spacing.creeps.some(c => c.x === p.x && c.y === p.y));
    }
    assert.equal(range(original, shooter), 2);
    assert.equal(range(better, shooter), 4);
    assert.deepEqual(plan(w).target, better);
    const current = tick(w);
    assert.deepEqual(current.requested, {method: 'moveTo', id: null, ...better});
    assert.equal(current.ranged.length, 1);
    assert.equal(current.healing[0].method, 'rangedHeal');
    assert.deepEqual([w.r.x, w.r.y], [10, 10]);
    Object.assign(w.r, better); // Supplied next observation, not an engine result.
    const next = tick(w);
    assert.equal(next.reason, 'combat-in-range');
    assert.equal(next.ranged.length, 1);
    assert.equal(next.healing[0].method, 'heal');
    t.diagnostic(JSON.stringify({generated: true, original, better,
        rangedSourcesBefore: 1, originalExposure: 1, betterExposure: 0,
        movementAndDamageResolved: false}));
});

test('an unsupported ranged actor can also choose an escape outside existing ranged fire', () => {
    const {w} = rangedPressureWorld();
    w.friends = [w.r];
    w.spacing.creeps = w.spacing.creeps.filter(c => c !== w.h);
    assert.deepEqual(plan(w).target, {x: 11, y: 11});
});

test('fewer ranged sources cannot justify regaining a different escaped source', () => {
    const {w, shooter} = rangedPressureWorld();
    const north2 = add(w, unit('north-2', 11, 7, ['ranged_attack'], {my: false}));
    const south = add(w, unit('south', 10, 13, ['ranged_attack'], {my: false}));
    const first = {x: 11, y: 9}, tempting = {x: 11, y: 11};
    const threats = [shooter, north2, south];
    assert.equal(threats.filter(e => range(first, e) <= 3).length, 2);
    assert.equal(threats.filter(e => range(tempting, e) <= 3).length, 1);
    assert(range(first, south) > 3 && range(tempting, south) <= 3);
    assert.deepEqual(plan(w).target, first);
});

test('escaping ranged fire cannot demote currently available healing', () => {
    const {w} = rangedPressureWorld();
    Object.assign(w.h, {x: 9, y: 7});
    assert.equal(band(w.r, w.h), 3);
    assert.equal(band({x: 11, y: 9}, w.h), 3);
    assert.equal(band({x: 11, y: 11}, w.h), null);
    assert.deepEqual(plan(w).target, {x: 11, y: 9});
});

for (const blocked of ['wall', 'swamp', 'unknown', 'reserved', 'occupied']) {
    test(`reduced-exposure preference still rejects a ${blocked} destination`, () => {
        const {w} = rangedPressureWorld();
        let reads = 0;
        w.spacing.terrainAt = p => {
            reads++;
            if (p.x === 11 && p.y === 9) return 0;
            if (p.x === 11 && p.y === 11) return {wall: 1, swamp: 2, unknown: undefined}[blocked] ??
                (['reserved', 'occupied'].includes(blocked) ? 0 : undefined);
            return 1;
        };
        if (blocked === 'reserved') w.spacing.reserved.add('11,11');
        if (blocked === 'occupied') add(w, unit('block', 11, 11, ['move']));
        assert.deepEqual(plan(w).target, {x: 11, y: 9});
        assert(reads <= 8);
    });
}

test('ranged-pressure improvement survives rotations, reflections, IDs and roster order without mutation', () => {
    for (const swapped of [false, true]) for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
        const {w, shooter} = rangedPressureWorld();
        for (const c of w.spacing.creeps) {
            const dx = c.x - 10, dy = c.y - 10;
            c.x = 10 + sx * (swapped ? dy : dx);
            c.y = 10 + sy * (swapped ? dx : dy);
            c.id = `renamed-${c.id}`;
        }
        w.friends.reverse(); w.enemies.reverse(); w.spacing.creeps.reverse();
        let reads = 0;
        w.spacing.terrainAt = () => { reads++; return 0; };
        const before = JSON.stringify(w), chosen = plan(w).target;
        assert.equal(JSON.stringify(w), before);
        assert(range(chosen, w.e) > 1 && range(chosen, w.e) <= 3);
        assert(range(chosen, shooter) > 3);
        assert(range(chosen, w.h) <= 3);
        assert(reads <= 8);
        assert.deepEqual(plan(w).target, chosen);
    }
});

test('original emergency escape remains when every legal exit loses current healer access', () => {
    const {w} = rangedPressureWorld();
    Object.assign(w.h, {x: 7, y: 10});
    assert.equal(band(w.r, w.h), 3);
    for (const y of [9, 10, 11]) assert.equal(band({x: 11, y}, w.h), null);
    assert.deepEqual(plan(w).target, {x: 11, y: 9});
});

test('destroyed ranged weapons do not rank exits and pre-contact actors still hold', () => {
    const {w, shooter} = rangedPressureWorld();
    shooter.body[0].hits = 0;
    assert.deepEqual(plan(w).target, {x: 11, y: 9});
    shooter.body[0].hits = 100;
    w.e.x = 8;
    assert.equal(plan(w).reason, 'combat-in-range');
    assert.equal(plan(w).target, null);
});

function threeHealerRecovery(order = [0, 1, 2]) {
    const healers = [10, 11, 12].map((y, i) => unit(`recovery-h${i}`, 10, y, ['heal', 'move']));
    const allies = [7, 11, 15].map((y, i) => unit(`recovery-r${i}`, 14, y,
        ['ranged_attack', 'move'], {hits: i === 1 ? 99 : 40}));
    const cells = [10, 11, 12].map(y => ({x: 11, y}));
    const friends = [...order.map(i => healers[i]), ...allies];
    const plain = [...healers, ...allies, ...cells];
    const w = {h: healers[0], r: allies[1], friends, enemies: [], flag: {x: 30, y: 30},
        spacing: {creeps: [...friends], terrainAt: p => plain.some(q => range(p, q) === 0) ? 0 : 1}};
    return {w, healers, allies, cells};
}

const healerOrders = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]];
const stepDelta = [null, [0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1]];
function requestedPosition(creep) {
    const call = movesIssued(creep)[0];
    if (!call) return {x: creep.x, y: creep.y};
    if (call.method === 'moveTo') return {x: call.x, y: call.y};
    const [dx, dy] = stepDelta[call.direction];
    return {x: creep.x + dx, y: creep.y + dy};
}

function competingRetreatInjuries({criticalX = 9, criticalY = 10, backup = false, reversed = false,
    fatigue = 0, alternative = false} = {}) {
    const h = unit('healer', 10, 10, ['heal', 'move'], {fatigue});
    const r = unit('ranged', 13, 10, ['ranged_attack', 'move'], {hits: 85});
    const critical = unit('critical', criticalX, criticalY, ['move'], {hits: 10});
    const enemy = unit('enemy', 13, 9, ['attack', 'move'], {my: false});
    const second = backup ? unit('backup', 10, 12, ['heal', 'move']) : null;
    const escape = {x: 14, y: 11};
    const east = {x: 11, y: 10};
    const backupStep = {x: 11, y: 12};
    const plain = [escape, east];
    if (backup) plain.push(backupStep);
    if (alternative) plain.push({x: 11, y: 9});
    const friends = [h, r, critical];
    if (second) friends.push(second);
    if (reversed) friends.reverse();
    const w = {h, r, friends, enemies: [enemy], flag: {x: 20, y: 20}, spacing: {
        creeps: [...friends, enemy], terrainAt: p => plain.some(cell => range(cell, p) === 0) ? 0 : 1,
    }};
    return {w, critical, second, escape, east, backupStep};
}

for (const [criticalX, method] of [[9, 'heal'], [7, 'rangedHeal']]) {
    for (const [backup, reversed] of [[false, false], [true, false], [true, true]]) {
        test(`ordinary recovery keeps ${method} for a competing injury (backup ${backup}, reversed ${reversed})`, t => {
            const {w, critical, second, escape, backupStep} = competingRetreatInjuries({criticalX, backup, reversed});
            const first = tick(w);
            assert.deepEqual(first.requested, {method: 'moveTo', id: null, ...escape});
            assert.deepEqual(first.healing.map(({method, id}) => ({method, id})), [{method, id: critical.id}]);
            const healerDestination = requestedPosition(w.h);
            const backupDestination = second && requestedPosition(second);
            Object.assign(w.h, healerDestination);
            if (second) Object.assign(second, backupDestination);
            Object.assign(w.r, escape);
            const next = tick(w);
            const healing = next.healing.map(({method, id}) => ({method, id}));
            t.diagnostic(JSON.stringify({healerDestination, nextHealing: healing}));
            assert.deepEqual(healing, [{method, id: critical.id}]);
            assert.deepEqual(healerDestination, {x: 10, y: 10});
            if (second) {
                assert.deepEqual(backupDestination, criticalX === 9 ? backupStep : {x: 10, y: 12});
                assert.equal(band(second, critical), 3);
                assert.equal(band(second, w.r), criticalX === 9 ? 3 : null);
            }
        });
    }
}

test('ordinary recovery skips an earlier unsafe square and uses the next square preserving direct healing', () => {
    const {w, critical, escape, east} = competingRetreatInjuries({criticalX: 10, criticalY: 11, alternative: true});
    assert.equal(band({x: 11, y: 9}, critical), 3);
    assert.equal(band(east, critical), 1);
    const first = tick(w);
    assert.deepEqual(first.requested, {method: 'moveTo', id: null, ...escape});
    assert.deepEqual(requestedPosition(w.h), east);
    Object.assign(w.h, east);
    Object.assign(w.r, escape);
    const next = tick(w);
    assert.equal(band(w.h, w.r), 3);
    assert.deepEqual(next.healing.map(({method, id}) => ({method, id})), [{method: 'heal', id: critical.id}]);
});

test('a fatigued healer keeps direct healing while a second healer safely follows the escape', () => {
    const {w, critical, second, escape, backupStep} = competingRetreatInjuries({backup: true, reversed: true, fatigue: 1});
    const first = tick(w);
    assert.deepEqual(first.requested, {method: 'moveTo', id: null, ...escape});
    assert.equal(first.healerMove, null);
    assert.deepEqual(requestedPosition(second), backupStep);
    Object.assign(second, backupStep);
    Object.assign(w.r, escape);
    const next = tick(w);
    assert.deepEqual(next.healing.map(({method, id}) => ({method, id})), [{method: 'heal', id: critical.id}]);
    assert.equal(band(second, w.r), 3);
});

for (const order of healerOrders) test(`three ordinary healers recover distinct allies from observed positions: ${order}`, () => {
    const {w, healers, allies, cells} = threeHealerRecovery(order);
    const before = JSON.stringify(w.friends.map(({calls, ...c}) => c));
    tick(w);
    const selected = healers.map(requestedPosition);
    const expected = [cells[0], cells[2], cells[1]];
    assert.deepEqual(selected, expected);
    assert.equal(new Set(selected.map(p => `${p.x},${p.y}`)).size, 3);
    assert.equal(JSON.stringify(w.friends.map(({calls, ...c}) => c)), before);
    for (let i = 0; i < healers.length; i++) Object.assign(healers[i], selected[i]);
    tick(w);
    for (let i = 0; i < healers.length; i++) {
        assert(healers[i].calls.some(call => ['heal', 'rangedHeal'].includes(call.method) && call.id === allies[[0, 2, 1][i]].id));
        assert.deepEqual(requestedPosition(healers[i]), expected[i]);
    }
});

function observedSupport(w) {
    return new Set(w.friends.flatMap(creep => {
        const action = selectHealingDecision(creep, w.friends.filter(c => c.hits < c.hitsMax)).action;
        return action ? [action.target.id] : [];
    }));
}
function resolveRecoverySteps(healers, indices = [0, 1, 2]) {
    const positions = healers.map(requestedPosition);
    for (const i of indices) if (movesIssued(healers[i])[0]?.method === 'move') Object.assign(healers[i], positions[i]);
}

test('three-healer recovery reassigns a chain that a first-free greedy pass cannot complete', () => {
    const {w, healers, cells} = threeHealerRecovery([1, 2, 0]);
    const used = new Set();
    for (const i of [1, 2, 0]) {
        const next = cells.find(p => range(p, healers[i]) === 1 && !used.has(`${p.x},${p.y}`));
        if (next) used.add(`${next.x},${next.y}`);
    }
    assert.equal(used.size, 2);
    tick(w);
    resolveRecoverySteps(healers);
    assert.equal(observedSupport(w).size, 3);
});

test('three-healer recovery obtains the maximum two contacts when the third safe square is blocked', () => {
    const {w, healers, cells} = threeHealerRecovery();
    const terrainAt = w.spacing.terrainAt;
    w.spacing.terrainAt = p => range(p, cells[2]) === 0 ? 1 : terrainAt(p);
    tick(w);
    const moving = healers.filter(h => movesIssued(h)[0]?.method === 'move');
    assert.equal(moving.length, 2);
    assert.equal(new Set(moving.map(h => JSON.stringify(requestedPosition(h)))).size, 2);
    resolveRecoverySteps(healers);
    assert.equal(observedSupport(w).size, 2);
    assert.equal(healers.filter(h => range(h, cells[2]) === 0).length, 0);
});

for (const unavailable of ['fatigue', 'heal-part', 'move-part']) {
    for (const order of healerOrders) test(`three-healer recovery excludes ${unavailable}, then reconsiders current occupancy: ${order}`, () => {
        const {w, healers} = threeHealerRecovery(order);
        const h = healers[0];
        if (unavailable === 'fatigue') h.fatigue = 1;
        else h.body.find(p => p.type === (unavailable === 'heal-part' ? 'heal' : 'move')).hits = 0;
        tick(w);
        assert(!movesIssued(h).some(call => call.method === 'move'));
        resolveRecoverySteps(healers, [1, 2]);
        assert.equal(observedSupport(w).size, 2);
        if (unavailable === 'fatigue') h.fatigue = 0;
        else h.body.find(p => p.type === (unavailable === 'heal-part' ? 'heal' : 'move')).hits = 100;
        tick(w);
        const positions = healers.map(requestedPosition);
        assert.equal(new Set(positions.map(p => `${p.x},${p.y}`)).size, 3);
        resolveRecoverySteps(healers);
        tick(w);
        // A newly vacated cell becomes eligible only on this next observation.
        resolveRecoverySteps(healers);
        tick(w);
        assert.equal(observedSupport(w).size, 3, JSON.stringify(healers.map(h => ({id:h.id,x:h.x,y:h.y,calls:h.calls}))));
        assert.equal(new Set(healers.flatMap(c => c.calls.filter(a => ['heal', 'rangedHeal'].includes(a.method)).map(a => a.id))).size, 3);
    });
}

for (const result of [-11, -12, undefined, 0]) {
    test(`three-healer recovery replans after command result ${result} without invented displacement`, () => {
        const {w, healers, cells} = threeHealerRecovery([2, 1, 0]);
        for (const healer of healers) healer.moveResult = result;
        const original = healers.map(c => ({x: c.x, y: c.y}));
        const engagements = new Map();
        let requested;
        for (let i = 0; i < 3; i++) {
            tick(w, engagements);
            const current = healers.map(requestedPosition);
            if (requested) assert.deepEqual(current, requested);
            requested = current;
            assert.deepEqual(healers.map(c => ({x: c.x, y: c.y})), original);
        }
        // Accept fresh commands, then supply only one observed displacement.
        for (const healer of healers) healer.moveResult = 0;
        tick(w, engagements);
        resolveRecoverySteps(healers, [1]);
        tick(w, engagements);
        assert.equal(new Set(healers.map(h => JSON.stringify(requestedPosition(h)))).size, 3);
        resolveRecoverySteps(healers);
        tick(w, engagements);
        assert.equal(observedSupport(w).size, 3);
        assert(healers.every(h => cells.some(p => range(p, h) === 0)));
        assert(healers.every(h => movesIssued(h).length === 0));
    });
}

test('three-healer recovery abandons newly unsafe steps and resumes when the observed hazard leaves', () => {
    const {w, healers} = threeHealerRecovery();
    const hazard = add(w, unit('recovery-hazard', 12, 11, ['attack', 'move'], {my: false}));
    tick(w);
    assert(healers.every(h => !movesIssued(h).some(c => c.method === 'move')));
    Object.assign(hazard, {x: 25, y: 25});
    tick(w);
    assert(healers.every(h => movesIssued(h).some(c => c.method === 'move')));
    resolveRecoverySteps(healers);
    tick(w);
    assert.equal(observedSupport(w).size, 3);
    assert(healers.every(h => movesIssued(h).length === 0));
});

function stalledRecovery(order = [0, 1, 2]) {
    const healer = unit('stalled-healer', 10, 10, ['heal', 'move']);
    const peers = [unit('peer-1', 30, 30, ['heal', 'move']), unit('peer-2', 31, 30, ['heal', 'move'])];
    const ally = unit('injured-ally', 14, 10, ['ranged_attack', 'move'], {hits: 40});
    const first = {x: 11, y: 9}, alternative = {x: 11, y: 10};
    const healers = [healer, ...peers];
    const friends = [...order.map(i => healers[i]), ally];
    const w = {h: healer, r: ally, friends, enemies: [], flag: null, spacing: {
        creeps: [...friends], terrainAt: p => [first, alternative].some(cell => range(cell, p) === 0) ? 0 : 1,
        healerRecovery: {tick: 0, history: new Map()},
    }};
    const observe = (ticks = 1, escort = null, pair = null) => {
        w.spacing.healerRecovery.tick += ticks;
        tick(w, new Map(), escort, pair);
        const move = movesIssued(healer)[0];
        return move ? requestedPosition(healer) : null;
    };
    return {w, healer, ally, first, alternative, observe};
}

for (const order of healerOrders) test(`recovery switches after two accepted stalls and heals after displacement: ${order}`, () => {
    const {healer, ally, first, alternative, observe} = stalledRecovery(order);
    assert.deepEqual(observe(), first);
    assert.deepEqual(observe(), first);
    assert.deepEqual(observe(), alternative);
    const start = {x: healer.x, y: healer.y};
    assert.equal(range(start, ally), 4);
    Object.assign(healer, alternative);
    assert.equal(observe(), null);
    assert(healer.calls.some(call => call.method === 'rangedHeal' && call.id === ally.id));
    // A later observed retreat may make the earlier cell useful again.
    Object.assign(healer, start);
    assert.deepEqual(observe(), first);
});

for (const result of [-11, -12, undefined]) test(`recovery ignores unaccepted move result ${result}`, () => {
    const {healer, first, alternative, observe} = stalledRecovery();
    assert.deepEqual(observe(), first);
    healer.moveResult = result;
    assert.deepEqual(observe(), first);
    healer.moveResult = 0;
    assert.deepEqual(observe(), first);
    assert.deepEqual(observe(), first);
    assert.deepEqual(observe(), alternative);
});

test('a missing tick, changed objective, or fatigued observation breaks the stall sequence', () => {
    const {healer, ally, first, alternative, observe} = stalledRecovery();
    assert.deepEqual(observe(), first);
    assert.deepEqual(observe(2), first);
    ally.y++;
    assert.deepEqual(observe(), first);
    healer.fatigue = 1;
    observe();
    assert(!movesIssued(healer).some(call => call.method === 'move'));
    healer.fatigue = 0;
    assert.deepEqual(observe(), first);
    assert.deepEqual(observe(), first);
    assert.deepEqual(observe(), alternative);
});

test('an owned hold and loss of the injury clear the ordinary stall evidence', () => {
    const {healer, ally, first, alternative, observe} = stalledRecovery();
    assert.deepEqual(observe(), first);
    assert.deepEqual(observe(), first);
    assert.equal(observe(1, {healerId: healer.id, allyId: ally.id, mode: 'hold'}), null);
    assert.deepEqual(observe(), first);
    ally.hits = ally.hitsMax;
    assert.equal(observe(), null);
    ally.hits = 40;
    assert.deepEqual(observe(), first);
    assert.deepEqual(observe(), first);
    assert.deepEqual(observe(), alternative);
});

test('recovery does not alternate between stalled cells or replace a plan with an unsafe alternative', () => {
    const {w, first, alternative, observe} = stalledRecovery();
    assert.deepEqual(observe(), first);
    assert.deepEqual(observe(), first);
    assert.deepEqual(observe(), alternative);
    assert.deepEqual(observe(), alternative);
    assert.deepEqual(observe(), first);
    assert.deepEqual(observe(), first);

    w.spacing.terrainAt = p => range(first, p) === 0 ? 0 : 1;
    assert.deepEqual(observe(), first);
    assert.deepEqual(observe(), first);
});

test('a stalled healer respects a pair reservation and retries the safe step when it is the only one', () => {
    const {w, first, alternative, observe} = stalledRecovery();
    const peer = w.friends[1];
    assert.deepEqual(observe(), first);
    assert.deepEqual(observe(), first);
    Object.assign(peer, {x: 10, y: 9});
    const pair = {context: {leaderId: peer.id}, moves: new Map([[peer.id, {
        target: alternative, reason: 'pair-leader-step',
    }]])};
    assert.deepEqual(observe(1, null, pair), first);
    assert.deepEqual(requestedPosition(peer), alternative);
    Object.assign(peer, {x: 30, y: 30});
    assert.deepEqual(observe(), alternative);
});

test('a rejected alternate breaks the new streak without forgetting the first stalled cell', () => {
    const {healer, first, alternative, observe} = stalledRecovery();
    assert.deepEqual(observe(), first);
    assert.deepEqual(observe(), first);
    healer.moveResult = -10;
    assert.deepEqual(observe(), alternative);
    healer.moveResult = 0;
    assert.deepEqual(observe(), alternative);
    assert.deepEqual(observe(), alternative);
    assert.deepEqual(observe(), first);
});

test('three-healer recovery preserves pair movement and uses its fixed destination reservation', () => {
    const {w, healers, cells} = threeHealerRecovery([2, 1, 0]);
    const pair = {context: {leaderId: healers[0].id},
        moves: new Map([[healers[0].id, {target: cells[0], reason: 'pair-step'}]])};
    tick(w, new Map(), null, pair);
    assert.deepEqual(movesIssued(healers[0]), [{method: 'moveTo', id: null, ...cells[0]}]);
    assert(healers.slice(1).every(h => range(requestedPosition(h), cells[0]) > 0));
    assert.equal(new Set(healers.map(h => JSON.stringify(requestedPosition(h)))).size, 3);
});

test('three-healer recovery keeps escort ownership and compatible ranged attacks', () => {
    const {w, healers, allies} = threeHealerRecovery();
    const enemy = add(w, unit('distant-target', 16, 11, ['move'], {my: false}));
    const escort = {healerId: healers[0].id, allyId: allies[0].id, mode: 'hold'};
    tick(w, new Map(), escort);
    assert.deepEqual(movesIssued(healers[0]), []);
    assert(allies[1].calls.some(call => call.method === 'rangedAttack' && call.id === enemy.id));
});

test('three-healer coordination leaves a necessary ranged escape intact', () => {
    const {w, constrained, ally, flexibleEscape, constrainedEscape} = competingHealers();
    add(w, unit('third-healer', 40, 40, ['heal', 'move']));
    tick(w);
    assert.deepEqual(movesIssued(w.r), [{method: 'moveTo', id: null, ...flexibleEscape}]);
    assert.deepEqual(movesIssued(ally), [{method: 'moveTo', id: null, ...constrainedEscape}]);
    const destinations = [w.h, constrained].map(requestedPosition);
    assert.equal(new Set(destinations.map(p => `${p.x},${p.y}`)).size, 2);
    assert(destinations.every(p => w.enemies.every(e => range(p, e) > 1)));
});

test('squad recovery bounds terrain work to one neighbour scan per eligible healer', () => {
    const healers = Array.from({length: 7}, (_, i) => unit(`bounded-h${i}`, 30, 30 + i, ['heal', 'move']));
    const allies = Array.from({length: 7}, (_, i) => unit(`bounded-r${i}`, 34, 27 + i * 2,
        ['ranged_attack', 'move'], {hits: 40}));
    const friends = [...healers, ...allies];
    let reads = 0;
    const w = {h: healers[0], r: allies[0], friends, enemies: [], flag: {x: 50, y: 50},
        spacing: {creeps: friends, terrainAt: () => { reads++; return 0; }}};
    tick(w);
    assert(reads <= 8 * healers.length, `terrain reads ${reads}`);
    const positions = healers.map(requestedPosition).filter(p => p.x === 31);
    assert.equal(new Set(positions.map(p => `${p.x},${p.y}`)).size, positions.length);
});

test('squad recovery counts healing from a stationary fatigued healer before assigning mobile support', () => {
    const {w, healers, allies} = threeHealerRecovery();
    const stationary = add(w, unit('stationary-support', 17, 7, ['heal', 'move'], {fatigue: 1}));
    tick(w);
    assert(stationary.calls.some(call => call.method === 'rangedHeal' && call.id === allies[0].id));
    assert.equal(healers.filter(h => movesIssued(h)[0]?.method === 'move').length, 2);
    resolveRecoverySteps(healers);
    assert.equal(observedSupport(w).size, 3);
});


test('squad recovery reads inherited Arena actor properties when projecting healing priorities', () => {
    const {w, healers} = threeHealerRecovery();
    for (const healer of healers) {
        const inherited = {};
        for (const key of ['my', 'hits', 'hitsMax', 'body']) {
            inherited[key] = healer[key];
            delete healer[key];
        }
        Object.setPrototypeOf(healer, inherited);
    }
    tick(w);
    assert.equal(healers.filter(h => movesIssued(h)[0]?.method === 'move').length, 3);
    resolveRecoverySteps(healers);
    tick(w);
    assert.equal(observedSupport(w).size, 3);
});

function competingHealingPriorities(order = [0, 1, 2]) {
    // Match 6ae0a7a791848cad25eaa134, command 82. Preserve the observed
    // positions, injuries and functioning HEAL counts in the local geometry.
    const healers = [83, 81, 84].map((x, i) => unit(`healer_${i + 1}`, x, 52,
        [...Array(6).fill('heal'), 'move']));
    const critical = unit('melee_2', 83, 54, ['move'], {hits: 127, hitsMax: 1600, fatigue: 6});
    const supported = unit('melee_4', 82, 53, ['attack', 'move'], {hits: 1366, hitsMax: 1600});
    const flank = unit('ranged_5', 82, 52, ['ranged_attack', 'move'], {hits: 966, hitsMax: 1200});
    const step = {x: 83, y: 51};
    const friends = [...order.map(i => healers[i]), critical, supported, flank];
    const w = {h: healers[2], r: flank, friends, enemies: [], flag: {x: 85, y: 49},
        spacing: {creeps: [...friends], terrainAt: p => range(p, step) === 0 ? 0 : 1}};
    return {w, healers, critical, supported, flank, step};
}

for (const order of healerOrders) test(`recovery preserves sole healing to the more injured ally: ${order}`, () => {
    const {w, healers, critical, supported, flank, step} = competingHealingPriorities(order);
    const original = {x: w.h.x, y: w.h.y};
    const proposed = {...w.h, ...step};
    assert.equal(range(proposed, critical), 3);
    assert.equal(range(proposed, flank), 1);
    const proposedAction = selectHealingDecision(proposed, [critical, supported, flank]).action;
    assert.equal(proposedAction.target, flank);
    assert.equal(proposedAction.method, 'heal');

    tick(w);
    const requested = requestedPosition(w.h);
    assert.deepEqual(w.h.calls.filter(a => a.method === 'rangedHeal').map(a => a.id), [critical.id]);
    assert.deepEqual({x: w.h.x, y: w.h.y}, original);

    // Advance only the generated observation with the planned direct step.
    resolveRecoverySteps(healers, [2]);
    tick(w);
    assert.deepEqual(w.h.calls.filter(a => a.method === 'rangedHeal').map(a => a.id), [critical.id]);
    assert.deepEqual(requested, original);
    assert.deepEqual(observedSupport(w), new Set([supported.id, critical.id]));
});

for (const fatigue of [0, 1]) test(`recovery can add adjacent healing with a holding backup (fatigue ${fatigue})`, () => {
    const {w, healers, critical, supported, flank, step} = competingHealingPriorities();
    Object.assign(healers[1], {x: 84, y: 54, fatigue});
    tick(w);
    assert.deepEqual(requestedPosition(w.h), step);
    assert.deepEqual(movesIssued(healers[1]), []);
    assert.deepEqual(w.h.calls.filter(a => a.method === 'rangedHeal').map(a => a.id), [critical.id]);

    resolveRecoverySteps(healers, [2]);
    tick(w);
    assert(healers[1].calls.some(a => a.method === 'heal' && a.id === critical.id));
    assert(w.h.calls.some(a => a.method === 'heal' && a.id === flank.id));
    assert.deepEqual(observedSupport(w), new Set([supported.id, critical.id, flank.id]));
});

test('recovery retains priority healing when an alternative is weaker or its recovery step is occupied', () => {
    const {w, healers, critical, step} = competingHealingPriorities();
    Object.assign(healers[1], {x: 86, y: 54, fatigue: 1});
    healers[1].body = [{type: 'heal', hits: 100}, {type: 'move', hits: 100}];
    tick(w);
    assert(healers[1].calls.some(a => a.method === 'rangedHeal' && a.id === critical.id));
    assert.deepEqual(movesIssued(w.h), []);

    Object.assign(healers[1], {x: 84, y: 54});
    healers[1].body = [...healers[0].body];
    const blocker = add(w, unit('blocker', step.x, step.y, ['move']));
    tick(w);
    assert.deepEqual(movesIssued(w.h), []);
    assert(w.h.calls.some(a => a.method === 'rangedHeal' && a.id === critical.id));
    Object.assign(blocker, {x: 90, y: 90});
    tick(w);
    assert.deepEqual(requestedPosition(w.h), step);
});
