// Reconstruct the pinned pre-integration policy and two rejected alternatives.
// Production uses one core; the accepted helper below re-exports runtime.
import assert from 'node:assert/strict';
import {beforeStagingSource} from './group-before-staging.js';
import {createHash} from 'node:crypto';
const guard=`if (i < 0 || goalDistances[i] < 0 || distances[i] > current ||
                distances[i] === current && (goalDistances[index(c)] > remaining ||
                    Math.abs(p.x - goal.x) + Math.abs(p.y - goal.y) >= currentGoalManhattan) || occupied.has(key) ||`;
const replacement=`const routeProgress = distances[i] < current || distances[i] === current &&
                goalDistances[index(c)] <= remaining && Math.abs(p.x - goal.x) + Math.abs(p.y - goal.y) < currentGoalManhattan;
            const goalProgress = goalDistances[i] < goalDistances[index(c)] && distances[i] <= current + 1 &&
                Math.abs(p.x - goal.x) + Math.abs(p.y - goal.y) < currentGoalManhattan;
            if (i < 0 || goalDistances[i] < 0 || !routeProgress && !goalProgress || occupied.has(key) ||`;
const rank=`if (!best || distances[i] < best.distance || distances[i] === best.distance && manhattan < best.manhattan)
                best = {p, distance: distances[i], manhattan};`;
const fallbackGate=`const goalProgress = goalDistances[i] < goalDistances[index(c)] && distances[i] <= current + 1 &&
                Math.abs(p.x - goal.x) + Math.abs(p.y - goal.y) < currentGoalManhattan;`;
const currentRank=`if (!best || Number(routeProgress) > Number(best.routeProgress) || routeProgress === best.routeProgress &&
                (distances[i] < best.distance || distances[i] === best.distance && manhattan < best.manhattan))
                best = {p, distance: distances[i], manhattan, routeProgress};`;
const currentGuard=replacement.replace(fallbackGate,
    'const goalProgress = goalDistances[i] < goalDistances[index(c)] && distances[i] <= current + 1;');
let source=beforeStagingSource;
for(const [current,previous] of [[currentGuard,guard],[currentRank,rank]]){
    assert.equal(source.split(current).length,2,'exact goal-progress integration hunk');
    source=source.replace(current,previous);
}
assert.equal(createHash('sha256').update(source).digest('hex'),
    'e6fc242b96d2a884ea5d74336847dedae32f5fed56085cd21c3f3cc78896964e');
export const beforeGoalProgressSource=source;
const load=code=>import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'));
export const planBeforeGoalProgressDetour=(await load(source)).planGroupTravelDetour;
const seam='distances[i] === current && (goalDistances[index(c)] > remaining ||';
assert.equal(source.split(seam).length,2);
export const planPlateauProgressDetour=(await load(source.replace(seam,
    'distances[i] === current && (goalDistances[index(c)] > remaining && goalDistances[i] >= goalDistances[index(c)] ||'))).planGroupTravelDetour;
export const planGroupTravelDetour=(await load(source.replace(guard,replacement).replace(rank,currentRank))).planGroupTravelDetour;
export {planGroupTravelDetour as planStrictGoalDetour} from '../../src/strategy/group-travel-detour.js';
