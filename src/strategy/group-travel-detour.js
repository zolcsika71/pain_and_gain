// Bounded quiet assembly/travel selector after fresh contest admission. No native
// search, persistent route, lifecycle authority or movement execution.
export const groupDetourLimits = Object.freeze({cells: 1600, terrainReads: 1600,
    threatChecks: 22400, nodes: 3200, edges: 25600, routeNeighbours: 24, neighbours: 32, supportPairs: 192});
const cell = p => `${p.x},${p.y}`;
const range = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
const living = c => c.exists !== false && c.hits > 0;
const inside = p => Number.isInteger(p.x) && Number.isInteger(p.y) && p.x >= 0 && p.x < 100 && p.y >= 0 && p.y < 100;

// `admission` must be the unmodified planFlagContest result for this observation.
// Only the step map is a candidate. Admission, IDs, clock and release stay with
// production; callers must still merge higher-priority reservations and execute.
export function planGroupTravelDetour(o, admission, {read, reserved = new Set(), meleeGuard = null, supportBudget}) {
    const work = Object.fromEntries(Object.keys(groupDetourLimits).map(k => [k, 0]));
    const unchanged = reason => ({status: 'unchanged', reason: staging && work.cells ? 'staging-' + reason : reason, moves: new Map(admission.moves), work});
    const s = admission.state;
    const assembling = admission.diagnostic?.phase === 'assemble';
    const staging = s?.mode === 'stage' && !assembling;
    const approach = s?.localMelee === true && s.mode === 'contest' && admission.diagnostic?.phase === 'engage' &&
        meleeGuard && o.enemies.includes(meleeGuard) && living(meleeGuard) && inside(meleeGuard);
    if (s?.phase !== 'active' || s.mode !== 'travel' && !staging && !approach || !assembling && admission.diagnostic?.phase !== 'travel' && !approach ||
        admission.diagnostic.budget !== 'travel') return unchanged('not-quiet-travel');
    if (o.myCreeps.length > 14 || o.enemies.length > 14 || !(reserved instanceof Set) || reserved.size > 14 ||
        s.ids.length !== 4 || new Set(s.ids).size !== 4)
        return unchanged('input-bound');
    const group = s.ids.map(id => o.myCreeps.find(c => c.id === id)), objective = o.flags.find(f => f.id === s.flagId);
    if (!objective || !inside(objective) || group.some(c => !c || !living(c) || !inside(c)) ||
        !assembling && group.slice(1).some(c => range(c, group[0]) > 3)) return unchanged('not-assembled');
    if (approach && range(group[0], meleeGuard) <= 4) return unchanged('local-melee-contact');
    return planGroupField(o, group, objective, {read, reserved, assembling, staging, meleeStage: staging && s.localMelee === true, unchanged, supportBudget, approachGuard: approach ? meleeGuard : null});
}

// Quiet regrouping has no contest admission, objective lease or clock. Its
// caller owns role/health/pressure selection; reuse only the assembly geometry.
// Five-member assembly is used by the separately disabled assault option. Four
// weapons still fit the existing32 neighbour cap; ordinary contests retain quartets.
export function planQuietAssembly(o, group, {read, reserved = new Set(), remoteRoute = false}) {
    const unchanged = reason => ({status: 'unchanged', reason, moves: new Map(),
        work: Object.fromEntries(Object.keys(groupDetourLimits).map(k => [k, 0]))});
    if (!Array.isArray(group) || ![4, 5].includes(group.length) || new Set(group).size !== group.length ||
        group.some(c => !o.myCreeps.includes(c) || !living(c) || !inside(c))) return unchanged('input-bound');
    return planGroupField(o, group, group[0], {read, reserved, assembling: true, staging: false, remoteRoute,
        unchanged: reason => ({status: 'unchanged', reason, moves: new Map()})});
}

// Opening-only support transfer. Caller owns and holds the retained army,
// proves its independent support, and supplies a fixed geometric exit anchor.
// Unlike assault staging, mixed starting support bands are deliberately open;
// current occupied cells, threat margins and all independent group links remain.
export function planQuietCohortPeel(o, group, anchor, {read, reserved = new Set()}) {
    const unchanged = reason => ({status:'unchanged',reason,moves:new Map(),
        work:Object.fromEntries(Object.keys(groupDetourLimits).map(k=>[k,0]))});
    if(!Array.isArray(group)||group.length!==5||new Set(group).size!==5||!inside(anchor)||
        group.some(c=>!o.myCreeps.includes(c)||!living(c)||!inside(c)||range(c,group[0])>3))
        return unchanged('cohort-peel-input');
    return planGroupField(o,group,anchor,{read,reserved,assembling:false,staging:true,meleeStage:true,cohortPeel:true,
        unchanged:reason=>({status:'unchanged',reason,moves:new Map()})});
}

// Quiet five-member preparation uses the existing melee staging field only.
export function planQuietAssaultStage(o, group, goal, {read, reserved = new Set()}) {
    const unchanged = reason => ({status:'unchanged',reason,moves:new Map(),
        work:Object.fromEntries(Object.keys(groupDetourLimits).map(k=>[k,0]))});
    if(o.myCreeps.length>14||o.enemies.length>14||!Array.isArray(group)||group.length!==5||new Set(group).size!==5||
        group.some(c=>!o.myCreeps.includes(c)||!living(c)||!inside(c)||range(c,group[0])>3)||
        !o.flags.includes(goal)||goal.my!==false||goal.scorePerTick!==4||!inside(goal))return unchanged('input-bound');
    return quietMeleeStage(o,group,goal,{read,reserved,unchanged});
}

// Explicit neutral flag-entry authority; the enemy-four-point wrapper above
// retains its original gate. Neutral travel alone uses scarcity-first followers.
export function planQuietNeutralCapture(o,group,goal,{read,reserved=new Set()}) {
    const neutralWork={outsiderBodyInspections:0,outsiderBandWrites:0,assignmentChecks:0};
    const unchanged=reason=>({status:'unchanged',reason,moves:new Map(),
        work:Object.fromEntries(Object.keys(groupDetourLimits).map(k=>[k,0])),neutralWork});
    if(o.myCreeps.length>14||o.enemies.length>14||!Array.isArray(group)||group.length!==5||new Set(group).size!==5||
        group.some(c=>!o.myCreeps.includes(c)||!living(c)||!inside(c)||range(c,group[0])>3)||
        !o.flags.includes(goal)||goal.my!==undefined||!inside(goal)||typeof read!=='function'||
        !(reserved instanceof Set)||reserved.size>14)return unchanged('input-bound');
    const result=quietMeleeStage(o,group,goal,{read,reserved,unchanged,neutralWork,neutralAssignment:true});
    neutralWork.assignmentChecks=result.work.selectionChecks??0;
    return {...result,neutralWork};
}

function quietMeleeStage(o,group,goal,{read,reserved,unchanged,neutralWork=null,neutralAssignment=false}) {
    // Quiet staging must not create another healer's weapon dependency or make
    // this healer responsible for an outside armed/injured ally. Conservatively
    // exclude both bands for all five members; admission remains the caller's.
    // At most9 outside allies,450 body inspections and441 clipped band writes.
    // Field counters retain their meaning; this bounded preprocessing is extra.
    const excluded=new Set();
    for(const c of o.myCreeps){
        if(!living(c))continue;
        if(!inside(c)||!Array.isArray(c.body)||c.body.length>50)return unchanged('input-bound');
        if(group.includes(c)||!(c.hits<c.hitsMax||c.body.some(p=>{if(neutralWork)neutralWork.outsiderBodyInspections++;return p.hits>0&&
            ['attack','ranged_attack','heal'].includes(p.type);})))continue;
        for(let y=Math.max(0,c.y-3);y<=Math.min(99,c.y+3);y++)
            for(let x=Math.max(0,c.x-3);x<=Math.min(99,c.x+3);x++){if(neutralWork)neutralWork.outsiderBandWrites++;excluded.add(y*100+x);}
    }
    const stageRead=p=>excluded.has(p.y*100+p.x)?1:read(p);
    return planGroupField(o,group,goal,{read:stageRead,reserved,assembling:false,staging:true,meleeStage:true,neutralAssignment,
        unchanged:reason=>({status:'unchanged',reason,moves:new Map()})});
}

// The caller supplies idle ownership. Reuse the complete route to observed
// healing range, never simulate recovery or add a second movement/action pass.
export function planQuietHealerRecovery(o, healer, patient, {read, reserved = new Set()}) {
    const work = Object.fromEntries(Object.keys(groupDetourLimits).map(k => [k, 0]));
    const unchanged = reason => ({status: 'unchanged', reason, moves: new Map(), work});
    const part = (c, type) => c.body.some(p => p.type === type && p.hits > 0);
    const nominal = c => c.body.some(p => p.type === 'heal') &&
        !c.body.some(p => p.type === 'attack' || p.type === 'ranged_attack');
    if (!Array.isArray(o?.myCreeps) || o.myCreeps.length > 14 || !Array.isArray(o.enemies) || o.enemies.length > 14 ||
        !Array.isArray(o.creeps) || o.creeps.length > 28 || !Array.isArray(o.flags) ||
        !(reserved instanceof Set) || reserved.size > 14 || typeof read !== 'function' || healer === patient ||
        [healer, patient].some(c => !o.myCreeps.includes(c) || !living(c) || !inside(c) || c.my !== true ||
            !Array.isArray(c.body) || c.body.length > 50) ||
        o.myCreeps.some(c => !Array.isArray(c.body) || c.body.length > 50) ||
        o.enemies.some(c => !Array.isArray(c.body) || c.body.length > 50)) return unchanged('healer-recovery-input');
    if (!nominal(healer) || !nominal(patient) || !part(healer, 'heal') || part(patient, 'heal') ||
        healer.hits !== healer.hitsMax || !(patient.hits < patient.hitsMax) ||
        [healer, patient].some(c => c.fatigue !== 0 || !part(c, 'move') ||
            o.flags.some(f => cell(f) === cell(c)))) return unchanged('healer-recovery-ineligible');
    // planRemoteAssembly reconstructs a positive-length route only.
    if (range(healer, patient) <= 3) return unchanged('healer-already-in-range');
    const needs = c => c.hits < c.hitsMax || part(c, 'attack') || part(c, 'ranged_attack');
    const outside = o.myCreeps.filter(c => c !== healer && c !== patient && living(c) && needs(c));
    if (outside.some(c => range(c, healer) <= 3)) return unchanged('healer-recovery-dependency');
    if (o.myCreeps.some(c => c !== healer && living(c) && part(c, 'heal') && range(c, patient) <= 3))
        return unchanged('healer-already-covered');
    const threats = o.enemies.filter(c => living(c) && (part(c, 'attack') || part(c, 'ranged_attack')))
        .map(c => ({x: c.x, y: c.y, reach: (part(c, 'ranged_attack') ? 3 : 1) + (part(c, 'move') ? 1 : 0)}));
    for (const c of [healer, patient]) for (const e of threats) {
        work.threatChecks++;
        if (range(c, e) - e.reach < 8) return unchanged('healer-recovery-pressure');
    }
    const occupied = new Set(o.creeps.filter(living).map(cell));
    const proposal = planRemoteAssembly([patient, healer], healer, {read, reserved, occupied, threats, work, unchanged});
    const step = proposal.moves.get(healer.id);
    // A refused complete route keeps its work. Never search again for a step
    // that would create an outside support dependency or incidental capture.
    if (step && (outside.some(c => range(c, step) <= 3) || o.flags.some(f => cell(f) === cell(step))))
        return unchanged('healer-recovery-step-dependency');
    return proposal;
}

// Idle formation preparation only. Caller proves healthy pure roles, quiet
// current positions, all donor dependants and stationary receiver coverage.
// Already transferred weapons hold; the original exclusion is never relaxed.
export function planQuietRendezvous(o,group,receiver,{read,reserved=new Set(),remote=null}){
    const work=Object.fromEntries(Object.keys(groupDetourLimits).map(k=>[k,0]));
    const unchanged=reason=>({status:'unchanged',reason,moves:new Map(),work});
    if(!Array.isArray(group)||group.length<1||group.length>4||new Set(group).size!==group.length||
        !o.myCreeps.includes(receiver)||!living(receiver)||!inside(receiver)||group.includes(receiver)||
        group.some(c=>!o.myCreeps.includes(c)||!living(c)||!inside(c)||range(c,group[0])>3))return unchanged('rendezvous-input');
    // The stationary receiver may recruit one currently unsupported melee while
    // the donor travels. Reuse the complete route and its remaining shared work;
    // an optional refusal never discards or changes the donor cohort's proposal.
    const recruit=proposal=>{
        if(!remote||proposal.status!=='planned'||!o.myCreeps.includes(remote)||group.includes(remote)||
            !living(remote)||!inside(remote))return proposal;
        const part=(c,k)=>c.body.some(p=>p.type===k&&p.hits>0);
        const healers=o.myCreeps.filter(c=>living(c)&&part(c,'heal'));
        if(healers.some(h=>range(remote,h)<=3))return proposal;
        const excluded=new Set();
        // A moving donor's proposed band is also a possible future dependency.
        // Both endpoints stay excluded; a proposed departure is not a vacancy.
        for(const h of healers)if(h!==receiver)for(const at of [h,proposal.moves.get(h.id)??h])
            for(let y=Math.max(0,at.y-3);y<=Math.min(99,at.y+3);y++)
                for(let x=Math.max(0,at.x-3);x<=Math.min(99,at.x+3);x++)excluded.add(y*100+x);
        const claimed=new Set(reserved);
        for(const q of proposal.moves.values())if(q)claimed.add(cell(q));
        const occupied=new Set(o.creeps.filter(living).map(cell));
        const threats=o.enemies.filter(c=>living(c)&&(part(c,'attack')||part(c,'ranged_attack')))
            .map(c=>({x:c.x,y:c.y,reach:(part(c,'ranged_attack')?3:1)+(part(c,'move')?1:0)}));
        const route=planRemoteAssembly([receiver,remote],remote,{
            read:p=>excluded.has(p.y*100+p.x)?1:read(p),reserved:claimed,occupied,threats,work:proposal.work,
            unchanged:()=>({moves:new Map()})});
        const step=route.moves.get(remote.id);
        if(step)proposal.moves.set(remote.id,step);
        return proposal;
    };
    if(group.length>1){
        const proposal=planGroupField(o,group,receiver,{read,reserved,assembling:false,staging:true,meleeStage:true,
            unchanged:reason=>({status:'unchanged',reason,moves:new Map()})});
        return recruit({...proposal,reason:proposal.status==='planned'?'bounded-supported-rendezvous':proposal.reason});
    }
    const donor=group[0],part=(c,k)=>c.body.some(p=>p.type===k&&p.hits>0);
    const dependants=o.myCreeps.filter(c=>living(c)&&c!==donor&&range(c,donor)<=3&&
        (c.hits<c.hitsMax||part(c,'attack')||part(c,'ranged_attack')));
    if(!dependants.length||!part(receiver,'heal')||dependants.some(c=>{work.supportPairs++;return range(c,receiver)>3;}))return unchanged('handoff-unobserved');
    // Receiver and weapons hold. Every carried weapon already has observed
    // receiver support, including the outcome where donor's departure fails.
    const occupied=new Set(o.creeps.filter(living).map(cell)),foes=o.enemies.filter(c=>living(c)&&(part(c,'attack')||part(c,'ranged_attack')));
    let best=null;
    if(!donor.fatigue&&part(donor,'move'))for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)if(dx||dy){
        work.neighbours++;const p={x:donor.x+dx,y:donor.y+dy};
        if(!inside(p)||occupied.has(cell(p))||reserved.has(cell(p))||range(p,receiver)<=range(donor,receiver))continue;
        work.terrainReads++;if(read(p)!==0)continue;
        let safe=true;
        for(const e of foes){work.threatChecks++;if(range(p,e)-(part(e,'ranged_attack')?3:1)-(part(e,'move')?1:0)<8){safe=false;break;}}
        if(!safe)continue;
        const score=[Math.min(...dependants.map(c=>range(p,c))),range(p,receiver)];
        if(!best||score[0]>best.score[0]||score[0]===best.score[0]&&score[1]>best.score[1])best={p,score};
    }
    return recruit({status:'planned',reason:'observed-support-handoff',moves:new Map([[donor.id,best?.p??null]]),work});
}

// A separate quiet relief owner keeps a ranged flag guard stationary. The
// receiver brings its own escort first; only observed guard coverage permits
// the donor and its melee to peel toward the waiting force.
export function planQuietRelief(o,{donor,receiver,carried,escort,guards,anchor},{read,reserved=new Set()}){
    const work=Object.fromEntries(Object.keys(groupDetourLimits).map(k=>[k,0]));
    const unchanged=reason=>({status:'unchanged',reason,moves:new Map(),work});
    const members=[donor,receiver,...carried,...escort,...guards];
    if(carried.length!==1||escort.length!==1||guards.length!==1||new Set(members).size!==5||
        members.some(c=>!o.myCreeps.includes(c)||!living(c)||!inside(c))||!inside(anchor))return unchanged('relief-input');
    const covered=guards.every(c=>range(c,receiver)<=3),phase=covered?'peel':'approach';
    const stationary=covered?receiver:donor;
    for(const guard of guards){work.supportPairs++;if(range(guard,stationary)>3)return unchanged('relief-support');}
    const group=covered?[donor,...carried]:[receiver,...escort],objective=covered?anchor:guards[0];
    if(range(group[0],group[1])>3)return unchanged('relief-support');
    const proposal=planGroupField(o,group,objective,{read,reserved,assembling:false,staging:true,meleeStage:true,
        unchanged:reason=>({status:'unchanged',reason,moves:new Map()})});
    proposal.work.supportPairs+=work.supportPairs;
    return {...proposal,phase,reason:proposal.status==='planned'?'bounded-relief-'+phase:proposal.reason};
}

function planGroupField(o, group, objective, {read, reserved, assembling, staging, unchanged: fallback, supportBudget, approachGuard = null, meleeStage = false, remoteRoute = false, cohortPeel = false, neutralAssignment = false}) {
    const work = Object.fromEntries(Object.keys(groupDetourLimits).map(k => [k, 0]));
    if(cohortPeel)work.cohortCandidateChecks=0;
    if(neutralAssignment)work.selectionChecks=0;
    const unchanged = reason => ({...fallback(staging && work.cells ? 'staging-' + reason : reason), work});
    let goal = approachGuard ?? (assembling ? group[0] : objective);
    const outsiders = assembling ? group.slice(1).filter(c => range(c, goal) > 3) : [];
    const sparseAssembly = remoteRoute && assembling && group.length === 5 && outsiders.length === 1;
    // Fit oversized quiet travel by shrinking padding before any terrain reads.
    // Dense assembly retains four-cell padding; sparse assembly budgets reads.
    const points = staging ? [...group,
        {x: Math.max(0, Math.min(99, group[0].x + 24 * Math.sign(objective.x - group[0].x))),
         y: Math.max(0, Math.min(99, group[0].y + 24 * Math.sign(objective.y - group[0].y)))}] : [...group, goal];
    const minX = Math.min(...points.map(p => p.x)), maxX = Math.max(...points.map(p => p.x));
    const minY = Math.min(...points.map(p => p.y)), maxY = Math.max(...points.map(p => p.y));
    let x0, x1, y0, y1, width, height, size;
    // At most five arithmetic probes (eleven for the wider melee approach)
    // before any allocation/terrain read.
    // Keep every member and the actual goal in the dense field.
    for (let padding = approachGuard ? 10 : 4; padding >= 0; padding--) {
        x0 = Math.max(0, minX - padding); x1 = Math.min(99, maxX + padding);
        y0 = Math.max(0, minY - padding); y1 = Math.min(99, maxY + padding);
        width = x1 - x0 + 1; height = y1 - y0 + 1; size = width * height;
        if (size <= groupDetourLimits.cells || assembling) break;
    }
    if (size > groupDetourLimits.cells && !sparseAssembly) return unchanged('window-limit');
    const preparatory = !approachGuard && !meleeStage && (staging || !assembling &&
        (Math.min(99, maxX + 4) - Math.max(0, minX - 4) + 1) *
        (Math.min(99, maxY + 4) - Math.max(0, minY - 4) + 1) > groupDetourLimits.cells);
    const index = p => p.x < x0 || p.x > x1 || p.y < y0 || p.y > y1 ? -1 : (p.y - y0) * width + p.x - x0;
    const point = i => ({x: x0 + i % width, y: y0 + Math.floor(i / width)});
    const occupied = new Set([...o.myCreeps, ...o.enemies].filter(living).map(cell));
    // During assembly the healer and already-supported guns cannot vacate.
    // Treat them as obstacles in the heuristic as well as in actual steps.
    const memberIndices = new Set(group.filter(c => !assembling || range(c, goal) > 3).map(index));
    const threats = [];
    for (const c of o.enemies) {
        if (!living(c) || c === approachGuard) continue;
        let armed = false, ranged = false, mobile = false;
        for (const p of c.body) {
            switch (p.type) {
                case 'attack': if (!armed && p.hits > 0) armed = true; break;
                case 'ranged_attack': if (!ranged && p.hits > 0) armed = ranged = true; break;
                case 'move': if (!mobile && p.hits > 0) mobile = true; break;
            }
            // Ranged plus MOVE fixes maximum reach; melee cannot increase it.
            if (ranged && mobile) break;
        }
        if (armed) threats.push({x: c.x, y: c.y, reach: (ranged ? 3 : 1) + (mobile ? 1 : 0)});
    }
    // Only idle five-member preparation may route its single remote weapon
    // beyond the endpoint rectangle. Existing contest assembly stays unchanged.
    if (sparseAssembly)
        return planRemoteAssembly(group, outsiders[0], {read, reserved, occupied, threats, work, unchanged});
    const approachRoots = [];
    const passable = new Uint8Array(size), distances = new Int16Array(size).fill(-1), queue = new Int16Array(size);
    for (let i = 0; i < size; i++) {
        work.cells++; const p = point(i), key = cell(p);
        work.terrainReads++;
        if (read(p) !== 0 || approachGuard && range(p, approachGuard) < 3 || reserved.has(key) || occupied.has(key) && !memberIndices.has(i)) continue;
        let safe = true;
        for (const e of threats) {work.threatChecks++; if (range(p, e) - e.reach < 8) {safe = false; break;}}
        if (safe) {passable[i] = 1;if (approachGuard && range(p, approachGuard) <= 4) approachRoots.push(i);}
    }
    const flood = (roots, admit = null) => {
        distances.fill(-1);
        let head = 0, tail = 0;
        for (const root of roots) {queue[tail++] = root; distances[root] = 0;}
        while (head < tail) {
            // Stay in local numeric coordinates during expansion. Creating a
            // point for every node/edge added up to 28,800 temporary objects.
            const i = queue[head++], x = i % width, y = Math.floor(i / width); work.nodes++;
            for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (dx || dy) {
                work.edges++;
                // Check each axis before flattening: a valid array index alone
                // would let the right edge wrap into the next row's left edge.
                const nx = x + dx, ny = y + dy;
                if (nx < 0 || nx >= width || ny < 0 || ny >= height) continue;
                const j = ny * width + nx;
                if (!passable[j] || distances[j] !== -1 || admit && !admit(j)) continue;
                // Passable occupied cells can only be these members. Reuse
                // their field indices instead of rebuilding a point/string key.
                distances[j] = distances[i] + 1; if (!preparatory || !memberIndices.has(j)) queue[tail++] = j;
            }
        }
    };
    const stagingGoal = reachableOnly => {
        // Reuse the safe-cell classification. Choose an observed vacant approach
        // cell, never an enemy-occupied flag or a cell inside its threat buffer.
        let best = null;
        for (let i = 0; i < size; i++) {
            if (!passable[i] || reachableOnly && distances[i] < 0) continue;
            const p = point(i);
            if (occupied.has(cell(p))) continue;
            const distance = range(p, objective);
            const manhattan = Math.abs(p.x - objective.x) + Math.abs(p.y - objective.y);
            if (!best || distance < best.distance || distance === best.distance && manhattan < best.manhattan)
                best = {p, distance, manhattan};
        }
        // At a reachable boundary, a leader can already occupy the best cell.
        // Do not aim behind that member and alternate between occupied/vacant
        // endpoints as it moves. Ordinary staging retains its original anchor.
        const anchors = reachableOnly ? group : [group[0]];
        if (!best || anchors.some(c => best.distance > range(c, objective) ||
            best.distance === range(c, objective) && best.manhattan >=
                Math.abs(c.x - objective.x) + Math.abs(c.y - objective.y))) return null;
        return best.p;
    };
    if (staging) {
        goal = stagingGoal(false);
        if (!goal) return unchanged('goal-unavailable');
    }
    if (approachGuard || meleeStage) {
        // Contact routes the healer to stand-off cells. Quiet melee staging
        // routes one weapon ahead, with the healer between it and two followers.
        // Current group cells enter estimates; actual steps require vacancies.
        if (meleeStage) approachRoots.push(index(goal));
        if (!approachRoots.length) return unchanged('goal-unavailable');
        flood(approachRoots);
        const healer = group[0];
        if (meleeStage && distances[index(healer)] < 0 && passable[index(healer)]) {
            // The closest waypoint can be in a disconnected safe component.
            // Reuse the classified field to choose one reachable from the healer;
            // actual steps still need current vacancies and independent support.
            flood([index(healer)]);
            goal = stagingGoal(true);
            if (!goal) return unchanged('goal-unavailable');
            flood([index(goal)]);
            // The first component and the healer's component are disjoint.
            // At most 2*1296 field nodes plus three 49-cell support floods fit
            // the unchanged node/edge caps for an assembled staging window.
        }
        if (distances[index(healer)] < 0) return unchanged('disconnected');
        const moves = new Map(group.map(c => [c.id, null])), destinations = new Set(reserved);
        const safe = p => !occupied.has(cell(p)) && !destinations.has(cell(p));
        const route = (origin, admit) => {
            let best = null;
            for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (dx || dy) {
                work.routeNeighbours++;const p = {x: origin.x + dx, y: origin.y + dy}, i = index(p);
                if (i < 0 || distances[i] < 0 || distances[i] >= distances[index(origin)] || !admit(p)) continue;
                const manhattan = Math.abs(p.x-goal.x)+Math.abs(p.y-goal.y);
                if (!best || distances[i] < best.distance || distances[i] === best.distance && manhattan < best.manhattan)
                    best = {p,distance:distances[i],manhattan};
            }
            return best?.p;
        };
        // Nearest on the current field, with stable member-order ties; no
        // persistent role or membership change. Disconnected members cannot lead.
        if (meleeStage && group.some(c=>distances[index(c)]<0)) return unchanged('disconnected');
        // Five-member preparation keeps the original quartet proof budget.
        const supported=(actor,p)=>!(meleeStage&&group.length===5&&
            work.supportPairs+(actor===healer?16:4)>groupDetourLimits.supportPairs)&&
            supportedGroupStep(actor,p,group,moves,work,supportBudget);
        let leader = meleeStage ? group.slice(1).reduce((a,b)=>distances[index(a)]<=distances[index(b)]?a:b) : null;
        let weaponCandidates=null;
        if(cohortPeel){
            // Classify each of the four weapons' eight cells once, spending the
            // original32 neighbour budget. A nearer blocked member cannot claim
            // leadership merely because its route estimate crosses our healer.
            weaponCandidates=new Map();leader=null;
            let choice=null,leaderDistance=Infinity;
            for(const c of group.slice(1)){
                const candidates=[];weaponCandidates.set(c.id,candidates);
                const current=distances[index(c)];let best=null;
                for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)if(dx||dy){
                    work.neighbours++;const p={x:c.x+dx,y:c.y+dy},i=index(p);
                    if(i<0||!passable[i]||!safe(p))continue;
                    candidates.push({p,i});
                    // The healer currently holds. Charge every prospective
                    // leader through the same bounded independent-support proof;
                    // geometry alone never establishes a feasible selection.
                    if(c.fatigue||distances[i]<0||distances[i]>=current||!supported(c,p))continue;
                    const manhattan=Math.abs(p.x-goal.x)+Math.abs(p.y-goal.y);
                    if(!best||distances[i]<best.distance||distances[i]===best.distance&&manhattan<best.manhattan)
                        best={p,distance:distances[i],manhattan};
                }
                if(best&&current<leaderDistance){leader=c;choice=best.p;leaderDistance=current;}
            }
            if(leader&&supported(leader,choice)){moves.set(leader.id,choice);destinations.add(cell(choice));}
            else leader=null;
            // With no feasible weapon, keep the GLOBAL goal field. The existing
            // healer route can clear a legal occupied-leader bottleneck while
            // every weapon still holds; no future vacancy licenses this step.
        }else if (leader && !leader.fatigue) {
            const lead = route(leader,p=>safe(p)&&supported(leader,p));
            if (lead) {moves.set(leader.id,lead);destinations.add(cell(lead));}
        }
        // Follow the observed leader through the same side of an obstacle.
        // Its proposed step is not a future vacancy or a support assumption.
        if (leader) {
            flood([index(leader)],i=>range(point(i),healer)<=3);
            if (distances[index(healer)]<0) return unchanged('support-route-unavailable');
        }
        const followDistances = meleeStage ? distances.slice() : null;
        let next = healer.fatigue || leader && range(healer,leader)<=1 ? null :
            route(healer,p => safe(p) && supported(healer,p));
        // Reserve a route estimate only; it never licenses an occupied step.
        const heldLane = route(healer,()=>true), nextLane = next && !meleeStage ? route(next,()=>true) : heldLane;
        const gather = (anchor, moving = true) => {
            const roots = [];
            for (let y=Math.max(y0,anchor.y-1);y<=Math.min(y1,anchor.y+1);y++)
                for (let x=Math.max(x0,anchor.x-1);x<=Math.min(x1,anchor.x+1);x++) {
                    const p={x,y},i=index(p);if(passable[i]&&!occupied.has(cell(p))&&range(p,healer)<=3&&
                        (!meleeStage || followDistances[i]>=followDistances[index(anchor)]))roots.push(i);
                }
            flood(roots,i=>(!moving && meleeStage || range(point(i),anchor)<=3)&&range(point(i),healer)<=3);
            return group.every(c=>distances[index(c)]>=0);
        };
        // Do not cut a corner that strands a rear member behind terrain inside
        // the support envelope. At most two 49-cell gather floods are needed.
        if (next && !gather(next)) next=null;
        // If support holds the healer, gather toward its intended next cell
        // within CURRENT support. That cell is an aim, not an assumed move.
        const heldAnchor = meleeStage ? heldLane ?? healer : healer;
        if (!next && !gather(heldAnchor,false)) return unchanged('support-route-unavailable');
        if (next) {moves.set(healer.id,next);destinations.add(cell(next));}
        const anchor=next??heldAnchor,lane=next?nextLane:heldLane;
        if(neutralAssignment){
            // Classify all three followers before any follower reserves a cell.
            // Support depends only on this follower and the now-fixed healer.
            const followers=group.slice(1).filter(c=>c!==leader),lists=[];
            if(!leader||followers.length!==3)return unchanged('assignment-work-unavailable');
            for(const c of followers){
                const candidates=[];lists.push({actor:c,candidates});
                if(c.fatigue)continue;
                for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)if(dx||dy){
                    work.neighbours++;const p={x:c.x+dx,y:c.y+dy},i=index(p);
                    if(i<0||distances[i]<0||distances[i]>=distances[index(c)]||lane&&cell(p)===cell(lane)||!safe(p))continue;
                    // A skipped proof is unknown, never a complete scarce list.
                    if(work.supportPairs+4>groupDetourLimits.supportPairs)return unchanged('assignment-work-unavailable');
                    if(!supported(c,p))continue;
                    candidates.push({p,distance:distances[i],manhattan:Math.abs(p.x-anchor.x)+Math.abs(p.y-anchor.y)});
                }
            }
            while(lists.length){
                let chosen=null,chosenIndex=-1,count=Infinity;
                for(const [entryIndex,entry]of lists.entries()){
                    work.selectionChecks++;let available=0;
                    for(const candidate of entry.candidates){work.selectionChecks++;if(!destinations.has(cell(candidate.p)))available++;}
                    if(available<count){chosen=entry;chosenIndex=entryIndex;count=available;}
                }
                let best=null;
                for(const candidate of chosen.candidates){
                    work.selectionChecks++;
                    if(destinations.has(cell(candidate.p)))continue;
                    if(!best||candidate.distance<best.distance||candidate.distance===best.distance&&candidate.manhattan<best.manhattan)best=candidate;
                }
                if(best){
                    // Current occupancy/lane stay fixed; no scheduled departure
                    // can license this winner. The caller proves the full batch.
                    if(occupied.has(cell(best.p))||destinations.has(cell(best.p))||lane&&cell(best.p)===cell(lane))
                        return unchanged('assignment-work-unavailable');
                    moves.set(chosen.actor.id,best.p);destinations.add(cell(best.p));
                }
                lists.splice(chosenIndex,1);
            }
            return {status:'planned',reason:'bounded-neutral-scarcity-follow',moves,work};
        }
        for (const c of group.slice(1)) {
            if (c===leader || c.fatigue) continue;let best=null;
            if(cohortPeel){
                // Recheck the cached geometry after leader/healer reservations
                // and gather fields change. No cached support truth is reused.
                // With no leader all four weapons follow: at most32 checks.
                for(const {p,i} of weaponCandidates.get(c.id)){
                    work.cohortCandidateChecks++;
                    if(distances[i]<0||distances[i]>=distances[index(c)]||lane&&cell(p)===cell(lane)||!safe(p)||
                        !supported(c,p))continue;
                    const manhattan=Math.abs(p.x-anchor.x)+Math.abs(p.y-anchor.y);
                    if(!best||distances[i]<best.distance||distances[i]===best.distance&&manhattan<best.manhattan)
                        best={p,distance:distances[i],manhattan};
                }
            }else for (let dy=-1;dy<=1;dy++) for (let dx=-1;dx<=1;dx++) if(dx||dy) {
                work.neighbours++;const p={x:c.x+dx,y:c.y+dy},i=index(p);
                if(i<0||distances[i]<0||distances[i]>=distances[index(c)]||lane&&cell(p)===cell(lane)||!safe(p)||
                    !supported(c,p))continue;
                const manhattan=Math.abs(p.x-anchor.x)+Math.abs(p.y-anchor.y);
                if(!best||distances[i]<best.distance||distances[i]===best.distance&&manhattan<best.manhattan)
                    best={p,distance:distances[i],manhattan};
            }
            if(best){moves.set(c.id,best.p);destinations.add(cell(best.p));}
        }
        return {status:'planned',reason:cohortPeel?'bounded-cohort-clearance-follow':meleeStage?'bounded-melee-staging-follow':'bounded-melee-approach',moves,work};
    }
    if (assembling) {
        // One reverse field to observed vacant support cells. The held healer
        // never moves to make a proposal safe, and already-supported guns hold.
        // Strict field descent may initially increase geometric healer distance.
        const roots = [];
        for (let y = Math.max(y0, goal.y - 3); y <= Math.min(y1, goal.y + 3); y++)
            for (let x = Math.max(x0, goal.x - 3); x <= Math.min(x1, goal.x + 3); x++) {
                const i = index({x, y}); if (passable[i]) roots.push(i);
            }
        if (!roots.length) return unchanged('goal-unavailable');
        flood(roots);
        const outsiders = group.slice(1).filter(c => range(c, goal) > 3);
        if (outsiders.some(c => distances[index(c)] < 0)) return unchanged('disconnected');
        const moves = new Map(group.map(c => [c.id, null])), destinations = new Set(reserved);
        for (const c of outsiders) {
            if (c.fatigue) continue;
            const current = distances[index(c)]; let best = null;
            for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (dx || dy) {
                work.neighbours++; const p = {x: c.x + dx, y: c.y + dy}, i = index(p), key = cell(p);
                if (i < 0 || distances[i] < 0 || distances[i] >= current || occupied.has(key) || destinations.has(key)) continue;
                const manhattan = Math.abs(p.x - goal.x) + Math.abs(p.y - goal.y);
                if (!best || distances[i] < best.distance || distances[i] === best.distance && manhattan < best.manhattan)
                    best = {p, distance: distances[i], manhattan};
            }
            if (best) {moves.set(c.id, best.p); destinations.add(cell(best.p));}
        }
        return {status: 'planned', reason: 'bounded-assembly-field', moves, work,
            window: {x0, y0, x1, y1}, distances: outsiders.map(c => ({id: c.id, current: distances[index(c)],
                next: distances[index(moves.get(c.id) ?? c)]}))};
    }
    const root = index(goal);
    if (!passable[root]) return unchanged('goal-unavailable');
    flood([root]);
    if (group.some(c => distances[index(c)] < 0)) return unchanged('disconnected');
    // A shared short waypoint prevents opposite individual shortest paths from
    // pulling an otherwise supported group around both ends of an obstruction.
    // Already-fitting travel starts at the rear of the whole group. Oversized
    // travel coordinates around the nearest member's next field step instead;
    // independent goal routes can otherwise split around an obstruction. Keep
    // member order for ties and rebuild from observations without renewing clocks.
    let waypoint = index(group[0]);
    for (let i = 1; i < group.length; i++) {
        const member = index(group[i]);
        if (preparatory ? distances[member] < distances[waypoint] : distances[member] > distances[waypoint]) waypoint = member;
    }
    for (let n = 0; n < (preparatory ? 1 : 3) && distances[waypoint] > 0; n++) {
        const p = point(waypoint); let best = null;
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (dx || dy) {
            work.routeNeighbours++; const q = {x: p.x + dx, y: p.y + dy}, j = index(q);
            if (j < 0 || distances[j] < 0 || distances[j] !== distances[waypoint] - 1) continue;
            const manhattan = Math.abs(q.x - goal.x) + Math.abs(q.y - goal.y);
            if (!best || manhattan < best.manhattan) best = {j, manhattan};
        }
        waypoint = best.j;
    }
    const target = point(waypoint), goalDistances = distances.slice(), remaining = distances[waypoint];
    flood([waypoint]);
    // Members reaching/passing the waypoint must clear it for followers. Continue
    // on the goal field once at least as far along that field as the waypoint;
    // elsewhere approach the shared waypoint. Never assume a vacated cell.
    for (let i = 0; i < size; i++) if (goalDistances[i] >= 0 && goalDistances[i] <= remaining)
        distances[i] = goalDistances[i] - remaining;
    const healer = group[0], guns = group.slice(1), moves = new Map(group.map(c => [c.id, null]));
    const destinations = new Set(reserved);
    const supported = (actor, next) => supportedGroupStep(actor, next, group, moves, work, supportBudget);
    let forecast = null;
    for (const c of preparatory ? [healer, ...guns] : [...guns, healer]) {
        if (c.fatigue || range(c, goal) <= (c === healer ? 1 : 0)) continue;
        const current = distances[index(c)];
        const currentGoalManhattan = Math.abs(c.x - goal.x) + Math.abs(c.y - goal.y);
        let best = null;
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (dx || dy) {
            work.neighbours++; const p = {x: c.x + dx, y: c.y + dy}, i = index(p), key = cell(p);
            // Group current cells were allowed in the distance heuristic only.
            // A proposal never uses an occupied cell, including a planned vacancy.
            // At/past the waypoint, a goal-distance plateau can clear a queue
            // without advancing beyond healer support. Require strict secondary
            // progress toward the goal; never allow sideways wandering/backtracking.
            const routeProgress = distances[i] < current || distances[i] === current &&
                goalDistances[index(c)] <= remaining && Math.abs(p.x - goal.x) + Math.abs(p.y - goal.y) < currentGoalManhattan;
            const goalProgress = goalDistances[i] < goalDistances[index(c)] && distances[i] <= current + 1;
            if (i < 0 || goalDistances[i] < 0 || !routeProgress && !goalProgress || occupied.has(key) ||
                destinations.has(key) || c !== healer && key === forecast || !supported(c, p)) continue;
            const manhattan = Math.abs(p.x - target.x) + Math.abs(p.y - target.y);
            if (!best || Number(routeProgress) > Number(best.routeProgress) || routeProgress === best.routeProgress &&
                (distances[i] < best.distance || distances[i] === best.distance && manhattan < best.manhattan))
                best = {p, distance: distances[i], manhattan, routeProgress};
        }
        if (best) {moves.set(c.id, best.p); destinations.add(cell(best.p));}
        if (preparatory && c === healer && best) {
            // A one-cell directional forecast is only an exclusion heuristic.
            // It grants no future vacancy, movement or support certificate.
            const f = {x: best.p.x + Math.sign(target.x - best.p.x),
                y: best.p.y + Math.sign(target.y - best.p.y)}, j = index(f);
            if (j >= 0 && passable[j] && !occupied.has(cell(f))) forecast = cell(f);
        }
    }
    return {status: 'planned', reason: staging ? 'bounded-staging-field' : 'bounded-field', moves, work,
        window: {x0, y0, x1, y1}, waypoint: target, distances: group.map(c => ({id: c.id, current: distances[index(c)],
            next: distances[index(moves.get(c.id) ?? c)]}))};
}

// A complete A* route to observed vacant healer-support cells. The budget is
// classified cells, not a rectangle: a safe detour can bend around a distant
// threat without allocating/scanning the whole map. No route survives this call.
function planRemoteAssembly(group, actor, {read, reserved, occupied, threats, work, unchanged}) {
    if (actor.fatigue) return unchanged('fatigued');
    const goal = group[0], startKey = cell(actor), seen = new Map(), heap = [];
    const heuristic = p => Math.max(0, range(p, goal) - 3);
    const before = (a, b) => a.g + a.h < b.g + b.h || a.g + a.h === b.g + b.h &&
        (a.g > b.g || a.g === b.g && (a.y < b.y || a.y === b.y && a.x < b.x));
    const swap = (i, j) => { [heap[i], heap[j]] = [heap[j], heap[i]]; heap[i].slot = i; heap[j].slot = j; };
    const rise = node => {
        while (node.slot > 0) {
            const parent = (node.slot - 1) >> 1;
            if (!before(node, heap[parent])) break;
            swap(node.slot, parent);
        }
    };
    const take = () => {
        const node = heap[0], last = heap.pop();
        if (heap.length) {
            heap[0] = last; last.slot = 0;
            for (;;) {
                const left = last.slot * 2 + 1, right = left + 1;
                if (left >= heap.length) break;
                const best = right < heap.length && before(heap[right], heap[left]) ? right : left;
                if (!before(heap[best], last)) break;
                swap(last.slot, best);
            }
        }
        node.closed = true; return node;
    };
    let exhausted = false;
    const classify = p => {
        const key = cell(p);
        if (seen.has(key)) return seen.get(key);
        if (work.cells >= groupDetourLimits.cells || work.terrainReads >= groupDetourLimits.terrainReads) {exhausted = true; return null;}
        work.cells++; work.terrainReads++;
        let safe = read(p) === 0 && !reserved.has(key) && (!occupied.has(key) || key === startKey);
        if (safe) for (const e of threats) {
            if (work.threatChecks >= groupDetourLimits.threatChecks) {exhausted = true; return null;}
            work.threatChecks++;
            if (range(p, e) - e.reach < 8) {safe = false; break;}
        }
        const node = safe ? {x: p.x, y: p.y, g: Infinity, h: heuristic(p), parent: null, slot: -1, closed: false} : null;
        seen.set(key, node); return node;
    };
    const start = classify(actor);
    if (!start) return unchanged(exhausted ? 'route-limit' : 'disconnected');
    start.g = 0; start.slot = 0; heap.push(start);
    while (heap.length) {
        if (work.nodes >= groupDetourLimits.nodes) return unchanged('route-limit');
        const node = take(); work.nodes++;
        if (node.h === 0) {
            let step = node;
            while (step.parent !== start) step = step.parent;
            const moves = new Map(group.map(c => [c.id, null]));
            moves.set(actor.id, {x: step.x, y: step.y});
            return {status: 'planned', reason: 'bounded-assembly-route', moves, work,
                distances: [{id: actor.id, current: node.g, next: node.g - 1}]};
        }
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (dx || dy) {
            if (work.edges >= groupDetourLimits.edges) return unchanged('route-limit');
            work.edges++;
            const p = {x: node.x + dx, y: node.y + dy};
            if (!inside(p)) continue;
            const next = classify(p);
            // Never use a partial route or search again after the shared cap.
            if (exhausted) return unchanged('route-limit');
            if (!next || next.closed || next.g <= node.g + 1) continue;
            next.g = node.g + 1; next.parent = node;
            if (next.slot < 0) {next.slot = heap.length; heap.push(next);}
            rise(next);
        }
    }
    return unchanged('disconnected');
}

// Shared by ordinary contest steps and detours. Current cells and each selected
// destination are independent outcomes; a scheduled step never proves arrival.
export function supportedGroupStep(actor, next, group, moves, work, supportBudget) {
    const healer = group[0], guns = group.slice(1), outcomes = c => [c, moves.get(c.id) ?? c];
    for (const gun of actor === healer ? guns : [actor])
        for (const p of gun === actor ? [gun, next] : outcomes(gun))
            for (const q of healer === actor ? [healer, next] : outcomes(healer)) {
                // Charge only the endpoints actually checked, including
                // short-circuit failures. A missed check invalidates the plan.
                if (supportBudget) {
                    if (supportBudget.remaining === 0) { supportBudget.exhausted = true; return false; }
                    supportBudget.remaining--;
                }
                work.supportPairs++; if (range(p, q) > 3) return false;
            }
    return true;
}
