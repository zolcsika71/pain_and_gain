// Generated local quartets, not a replay reconstruction or engine model.
import {generatedWideWorld, runRecruitment, cell, range} from './wide-recruitment-world.js';
import {planFlagContest, validFlagContestState} from '../../src/strategy/flag-raid-contest.js';
export {cell, range};
export const localIds = ['medic', 'bow1', 'bow2', 'blade'];
export function localWorld(options = {}) {
    const w = generatedWideWorld({...options, spread: 45});
    Object.assign(w.o.myCreeps.find(c => c.id === 'blade'), w.project({x: 28, y: 41}));
    return w;
}
export function localPlan(w, previous = null, frame = null, enabled = true) {
    return planFlagContest(w.o, previous, frame, {read: w.read,
        occupied: new Set(w.o.creeps.map(cell)), groupTravelDetour: true, localGroup: enabled});
}
export function runLocal(w, options = {}) {
    return runRecruitment(w, (o, p, f, c) => planFlagContest(o, p, f, {...c, localGroup: true}),
        {...options, stateValidator: (s, t, roster, flags) => validFlagContestState(s, t, roster, flags, true)});
}
