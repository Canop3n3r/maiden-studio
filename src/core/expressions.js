/**
 * Facial expression blend state machine (pure).
 */

export const EXPRESSIONS = Object.freeze([
  'neutral',
  'happy',
  'amused',
  'surprised',
  'flustered',
  'skeptical',
  'dizzy',
]);

/**
 * @typedef {{
 *   current: string,
 *   weights: Record<string, number>,
 *   holdUntil: number,
 *   defaultExpression: string,
 * }} ExpressionState
 */

/**
 * @param {string} [defaultExpression]
 * @returns {ExpressionState}
 */
export function createExpressionState(defaultExpression = 'neutral') {
  const weights = Object.fromEntries(EXPRESSIONS.map((e) => [e, e === defaultExpression ? 1 : 0]));
  return {
    current: defaultExpression,
    weights,
    holdUntil: 0,
    defaultExpression,
  };
}

/**
 * Trigger an expression for a duration (seconds from now via clock).
 * @param {ExpressionState} state
 * @param {string} expression
 * @param {number} now
 * @param {number} holdSeconds
 * @returns {ExpressionState}
 */
export function triggerExpression(state, expression, now, holdSeconds = 1.4) {
  if (!EXPRESSIONS.includes(expression)) return state;
  return {
    ...state,
    current: expression,
    holdUntil: now + holdSeconds,
  };
}

/**
 * Softmax-ish blend toward current expression.
 * @param {ExpressionState} state
 * @param {number} now
 * @param {number} dt
 * @param {number} [blendSpeed]
 * @returns {ExpressionState}
 */
export function stepExpression(state, now, dt, blendSpeed = 6) {
  let current = state.current;
  if (now >= state.holdUntil && current !== state.defaultExpression) {
    current = state.defaultExpression;
  }

  const weights = { ...state.weights };
  for (const key of EXPRESSIONS) {
    const target = key === current ? 1 : 0;
    weights[key] += (target - weights[key]) * Math.min(1, blendSpeed * dt);
  }

  return { ...state, current, weights };
}

/**
 * Map poke zone + personality → preferred expression.
 * @param {string} zone
 * @param {'clara'|'sera'|'lyra'} personality
 * @returns {string}
 */
export function expressionForPoke(zone, personality) {
  const faceZones = new Set(['head', 'hair', 'face', 'cheek']);
  if (personality === 'clara') {
    if (faceZones.has(zone)) return 'happy';
    if (zone === 'waist' || zone === 'skirt') return 'amused';
    return 'surprised';
  }
  if (personality === 'sera') {
    if (faceZones.has(zone)) return 'skeptical';
    if (zone === 'hand' || zone === 'arm') return 'amused';
    return 'skeptical';
  }
  // lyra
  if (faceZones.has(zone)) return 'flustered';
  if (zone === 'hand' || zone === 'arm') return 'happy';
  return 'surprised';
}

/**
 * Derive mesh-friendly face params from blend weights.
 * @param {Record<string, number>} weights
 */
export function faceParamsFromWeights(weights) {
  const g = (k) => weights[k] ?? 0;
  return {
    smile: g('happy') * 0.85 + g('amused') * 0.55 + g('flustered') * 0.2 - g('skeptical') * 0.15,
    browRaise: g('surprised') * 0.9 + g('happy') * 0.2 - g('skeptical') * 0.45,
    browFurrow: g('skeptical') * 0.8 + g('dizzy') * 0.2,
    eyeWiden: g('surprised') * 0.75 + g('dizzy') * 0.35 - g('skeptical') * 0.1,
    eyeSquint: g('amused') * 0.55 + g('happy') * 0.25,
    blush: g('flustered') * 1 + g('happy') * 0.15 + g('dizzy') * 0.25,
    dizzySpin: g('dizzy'),
    headTurn: g('flustered') * 0.35 - g('skeptical') * 0.12,
    handRaise: g('flustered') * 0.7,
  };
}
