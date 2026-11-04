// Compatibility entry point: the qualified candidate now uses the runtime core.
export {planFlagRaid as pairedRetreat} from '../../src/strategy/flag-raid.js';
export {selectPairEscape,pairEscapeLimits} from '../../src/strategy/paired-retreat.js';
export {beforePairedRetreat as baseline} from './raid-before-paired-retreat.js';
