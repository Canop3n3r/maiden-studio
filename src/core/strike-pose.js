/**
 * Strike-a-pose helpers — solo cycle + coordinated trio roles.
 */

/** Solo strike cycle — cycles through expressive stage poses. */
export const STRIKE_SOLO_CYCLE = Object.freeze([
  'showcase',
  'starlight-reach',
  'peace',
  'wave',
  'shy',
  'hands-behind',
  'confident',
  'curtsy',
]);

/**
 * Coordinated trio beats — center leads with showcase / starlight-reach / peace;
 * flanks answer with complementary shy / wave / hands-behind (and friends).
 * @type {readonly {
 *   center: { pose: string, expression: string },
 *   left: { pose: string, expression: string },
 *   right: { pose: string, expression: string },
 * }[]}
 */
const TRIO_STRIKES = Object.freeze([
  {
    center: { pose: 'showcase', expression: 'happy' },
    left: { pose: 'shy', expression: 'flustered' },
    right: { pose: 'wave', expression: 'amused' },
  },
  {
    center: { pose: 'starlight-reach', expression: 'surprised' },
    left: { pose: 'hands-behind', expression: 'relaxed' },
    right: { pose: 'shy', expression: 'flustered' },
  },
  {
    center: { pose: 'peace', expression: 'wink' },
    left: { pose: 'wave', expression: 'happy' },
    right: { pose: 'hands-behind', expression: 'amused' },
  },
]);

/** Expressions paired with solo-cycle poses. */
const SOLO_EXPRESSIONS = Object.freeze({
  showcase: 'happy',
  'starlight-reach': 'surprised',
  peace: 'wink',
  wave: 'amused',
  shy: 'flustered',
  'hands-behind': 'relaxed',
  confident: 'amused',
  curtsy: 'happy',
});

/**
 * @param {number} i
 * @returns {number}
 */
export function nextStrikeIndex(i) {
  const n = Number.isFinite(i) ? Math.floor(i) : 0;
  return n + 1;
}

/**
 * @param {number} index
 * @param {number} len
 */
function wrap(index, len) {
  const n = Number.isFinite(index) ? Math.floor(index) : 0;
  return ((n % len) + len) % len;
}

/**
 * Resolve a strike pose + expression for a stage role.
 *
 * - `center` → coordinated lead (showcase / starlight-reach / peace)
 * - `left` / `right` → complementary flank poses
 *
 * For pure solo cycling, prefer `STRIKE_SOLO_CYCLE` + `nextStrikeIndex`.
 *
 * @param {'center'|'left'|'right'} role
 * @param {number} index
 * @returns {{ pose: string, expression: string }}
 */
export function strikePoseFor(role, index) {
  const safeRole = role === 'left' || role === 'right' ? role : 'center';

  if (safeRole === 'left' || safeRole === 'right') {
    const beat = TRIO_STRIKES[wrap(index, TRIO_STRIKES.length)];
    return { pose: beat[safeRole].pose, expression: beat[safeRole].expression };
  }

  // Center lead — trio showcase cycle
  const lead = TRIO_STRIKES[wrap(index, TRIO_STRIKES.length)].center;
  return { pose: lead.pose, expression: lead.expression };
}

/**
 * Solo helper: pose + expression from STRIKE_SOLO_CYCLE.
 * @param {number} index
 * @returns {{ pose: string, expression: string }}
 */
export function strikeSoloAt(index) {
  const pose = STRIKE_SOLO_CYCLE[wrap(index, STRIKE_SOLO_CYCLE.length)];
  return { pose, expression: SOLO_EXPRESSIONS[pose] ?? 'happy' };
}
