// Compatibility entry points for generated regressions; production owns the policy.
export {selectEarlyFlag} from '../../src/strategy/early-flag-priority.js';
import {planFlagRaid} from '../../src/strategy/flag-raid.js';

export function planEarlyFlagPriority(observation, previous = null, context = {}) {
    return planFlagRaid(observation, previous, {...context, earlyFlagPriority: true});
}
