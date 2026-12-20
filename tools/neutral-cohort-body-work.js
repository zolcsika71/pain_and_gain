// Independent proof component only. No runtime imports or native acceptance.
// The caller must bind birthParts to the original owned roster and preserve the
// original emitted activeBodyParts property order. Sorted/recreated snapshots
// cannot establish that provenance. This does not prove helper admission,
// movement, the remaining source policy, or an engine outcome.
const bodyTypes = new Set(['move', 'work', 'carry', 'attack', 'ranged_attack', 'heal', 'tough']);
const actionTypes = new Set(['attack', 'ranged_attack', 'heal']);
const workKeys = ['outsiderBodyInspections', 'outsiderBandWrites'];

function record(value) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
    const prototype = Object.getPrototypeOf(value);
    if (prototype !== Object.prototype && prototype !== null) return false;
    const descriptors = Object.getOwnPropertyDescriptors(value);
    return Reflect.ownKeys(descriptors).every(key => typeof key === 'string' &&
        descriptors[key].enumerable && Object.hasOwn(descriptors[key], 'value'));
}

function keysEqual(value, expected) {
    const keys = Object.keys(value);
    return keys.length === expected.length && keys.every(key => expected.includes(key));
}

function parts(value, empty = false) {
    if (!record(value)) return null;
    const keys = Object.keys(value);
    if ((!empty && !keys.length) || keys.length > bodyTypes.size) return null;
    let total = 0;
    for (const key of keys) {
        if (!bodyTypes.has(key) || !Number.isSafeInteger(value[key]) || value[key] <= 0) return null;
        total += value[key];
        if (total > 50) return null;
    }
    return { keys, total };
}

const identifier = value => typeof value === 'string' && value.length > 0 && value.length <= 100;
const finite = value => typeof value === 'number' && Number.isFinite(value);
const living = creep => creep.exists !== false && creep.hits > 0;
const invalid = reason => ({ status: 'invalid', work: null, bounds: null, reason, nativeAcceptance: false });

function derive(input) {
    if (!record(input) || !keysEqual(input, ['creeps', 'groupIds', 'birthParts'])) return invalid('invalid-input');
    const { creeps, groupIds, birthParts } = input;
    if (!Array.isArray(creeps) || creeps.length < 14 || creeps.length > 28) return invalid('invalid-creeps');
    if (!record(birthParts) || Object.keys(birthParts).length !== 14) return invalid('invalid-birth-roster');
    const nominal = new Map();
    for (const [id, counts] of Object.entries(birthParts)) {
        const body = parts(counts);
        if (!identifier(id) || !body) return invalid('invalid-birth-parts');
        nominal.set(id, { counts, total: body.total });
    }
    if (!Array.isArray(groupIds) || groupIds.length !== 5 || Array.from(groupIds).some(id => !identifier(id)) ||
        new Set(groupIds).size !== 5) return invalid('invalid-group');

    const byId = new Map(), occupied = new Set();
    let own = 0, enemies = 0;
    for (const creep of creeps) {
        if (!record(creep) || !identifier(creep.id) || byId.has(creep.id) || typeof creep.my !== 'boolean' ||
            !Number.isInteger(creep.x) || creep.x < 0 || creep.x > 99 ||
            !Number.isInteger(creep.y) || creep.y < 0 || creep.y > 99 ||
            !finite(creep.hits) || !finite(creep.hitsMax) || creep.hitsMax <= 0 || creep.hitsMax > 5000 ||
            creep.hits < 0 || creep.hits > creep.hitsMax || !finite(creep.fatigue) || creep.fatigue < 0 ||
            Object.hasOwn(creep, 'exists') && typeof creep.exists !== 'boolean') return invalid('invalid-creep');
        const current = parts(creep.activeBodyParts, true);
        if (!current || living(creep) && current.total === 0) return invalid('invalid-active-parts');
        byId.set(creep.id, { creep, current });
        if (living(creep)) {
            const cell = creep.y * 100 + creep.x;
            if (occupied.has(cell)) return invalid('duplicate-occupancy');
            occupied.add(cell);
        }
        if (!creep.my) {
            if (++enemies > 14 || nominal.has(creep.id)) return invalid('roster-mismatch');
            continue;
        }
        if (++own > 14 || !nominal.has(creep.id)) return invalid('roster-mismatch');
        const original = nominal.get(creep.id);
        if (creep.hitsMax !== original.total * 100 || current.keys.some(key =>
            !Object.hasOwn(original.counts, key) || creep.activeBodyParts[key] > original.counts[key]))
            return invalid('body-identity-mismatch');
        if (creep.hits === creep.hitsMax && (!keysEqual(creep.activeBodyParts, Object.keys(original.counts)) ||
            current.keys.some(key => creep.activeBodyParts[key] !== original.counts[key])))
            return invalid('healthy-body-mismatch');
    }
    if (own !== 14 || [...nominal.keys()].some(id => !byId.get(id)?.creep.my)) return invalid('roster-mismatch');
    if (groupIds.some(id => !byId.get(id)?.creep.my || !living(byId.get(id).creep))) return invalid('invalid-group');

    let minimum = 0, maximum = 0, writes = 0;
    const selected = new Set(groupIds);
    for (const { creep, current } of byId.values()) {
        if (!creep.my || !living(creep) || selected.has(creep.id)) continue;
        let excluded = creep.hits < creep.hitsMax;
        if (!excluded) {
            const firstAction = current.keys.findIndex(key => actionTypes.has(key));
            if (firstAction < 0) {
                minimum += current.total;
                maximum += current.total;
            } else {
                excluded = true;
                minimum += firstAction + 1;
                maximum += 1 + current.keys.slice(0, firstAction).reduce((sum, key) =>
                    sum + creep.activeBodyParts[key], 0);
            }
        }
        if (excluded) writes += (Math.min(99, creep.x + 3) - Math.max(0, creep.x - 3) + 1) *
            (Math.min(99, creep.y + 3) - Math.max(0, creep.y - 3) + 1);
    }
    if (maximum > 450 || writes > 441) return invalid('work-limit');
    const bounds = {
        outsiderBodyInspections: { min: minimum, max: maximum },
        outsiderBandWrites: { min: writes, max: writes },
    };
    const exact = minimum === maximum;
    return {
        status: exact ? 'exact' : 'unobservable',
        work: exact ? { outsiderBodyInspections: minimum, outsiderBandWrites: writes } : null,
        bounds,
        reason: exact ? null : 'body-order-unobservable',
        nativeAcceptance: false,
    };
}

/**
 * Derive the neutral helper's outsider preprocessing work from source-bound
 * snapshots. birthParts contains exactly the fourteen original owned IDs and
 * their nominal type counts. The complete current owned roster must be present;
 * this component does not qualify missing-roster/attrition history.
 *
 * Current activeBodyParts key order must be the original emitted JSON order.
 * Healthy bodies must retain all nominal counts and 100 HP per nominal part.
 * An injured outsider short-circuits before scanning its body. For a healthy
 * first action at key index j, the inspection interval is j+1 through one plus
 * all preceding type counts; it is exact only when those endpoints agree.
 */
export function deriveNeutralOutsiderWork(input) {
    try {
        return derive(input);
    } catch {
        return invalid('invalid-input');
    }
}

/** Accept only exact derived work; an in-bounds claim cannot resolve ambiguity. */
export function auditNeutralOutsiderWork(input) {
    try {
        if (!record(input) || !keysEqual(input, ['creeps', 'groupIds', 'birthParts', 'actualWork']))
            return { ...invalid('invalid-input'), accepted: false };
        const result = deriveNeutralOutsiderWork({ creeps: input.creeps, groupIds: input.groupIds, birthParts: input.birthParts });
        if (result.status === 'invalid') return { ...result, accepted: false };
        const work = input.actualWork;
        if (!record(work) || !keysEqual(work, workKeys) || !Number.isSafeInteger(work.outsiderBodyInspections) ||
            !Number.isSafeInteger(work.outsiderBandWrites) || work.outsiderBodyInspections < 0 ||
            work.outsiderBodyInspections > 450 || work.outsiderBandWrites < 0 || work.outsiderBandWrites > 441)
            return { ...result, accepted: false, reason: 'invalid-work' };
        if (result.status !== 'exact') return { ...result, accepted: false, reason: 'work-unobservable' };
        const accepted = workKeys.every(key => work[key] === result.work[key]);
        return { ...result, accepted, reason: accepted ? null : 'work-mismatch' };
    } catch {
        return { ...invalid('invalid-input'), accepted: false };
    }
}
