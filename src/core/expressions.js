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
  'pout',
  'wink',
  'relaxed',
]);

/** Direct expression pills shown in the Pose tab. */
export const EXPRESSION_PILLS = Object.freeze([
  { id: 'happy', name: 'Happy' },
  { id: 'flustered', name: 'Blush / Shy' },
  { id: 'surprised', name: 'Surprised' },
  { id: 'wink', name: 'Wink' },
  { id: 'pout', name: 'Pout' },
  { id: 'relaxed', name: 'Relaxed' },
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
 * Zone-aware poke → expression (personality flavored).
 * @param {string} zone
 * @param {'clara'|'sera'|'lyra'} personality
 * @returns {string}
 */
export function expressionForPoke(zone, personality) {
  if (zone === 'hair' || zone === 'head') {
    if (personality === 'sera') return 'amused';
    return 'happy';
  }
  if (zone === 'face' || zone === 'cheek') {
    if (personality === 'sera') return 'skeptical';
    if (personality === 'lyra') return 'flustered';
    return 'surprised';
  }
  if (zone === 'waist' || zone === 'skirt') {
    if (personality === 'sera') return 'skeptical';
    return 'amused';
  }
  if (zone === 'torso' || zone === 'shoulder') {
    if (personality === 'clara') return 'amused';
    if (personality === 'sera') return 'skeptical';
    return 'surprised';
  }
  if (zone === 'hand' || zone === 'arm') {
    if (personality === 'sera') return 'amused';
    return 'happy';
  }
  return personality === 'sera' ? 'skeptical' : 'surprised';
}

/**
 * @param {Record<string, number>} weights
 */
export function faceParamsFromWeights(weights) {
  const g = (k) => weights[k] ?? 0;
  return {
    smile: g('happy') * 0.85 + g('amused') * 0.55 + g('flustered') * 0.2 - g('skeptical') * 0.15 - g('pout') * 0.2,
    browRaise: g('surprised') * 0.9 + g('happy') * 0.2 - g('skeptical') * 0.45 - g('pout') * 0.25,
    browFurrow: g('skeptical') * 0.8 + g('dizzy') * 0.2 + g('pout') * 0.55,
    eyeWiden: g('surprised') * 0.75 + g('dizzy') * 0.35 - g('skeptical') * 0.1,
    eyeSquint: g('amused') * 0.55 + g('happy') * 0.25 + g('wink') * 0.4,
    blush: g('flustered') * 1 + g('happy') * 0.15 + g('dizzy') * 0.25 + g('pout') * 0.35,
    dizzySpin: g('dizzy'),
    headTurn: g('flustered') * 0.35 - g('skeptical') * 0.12 + g('wink') * 0.15,
    handRaise: g('flustered') * 0.7,
    wink: g('wink'),
    pout: g('pout'),
  };
}
