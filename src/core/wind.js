/**
 * Wind / breeze state for spring-bone driven hair & cloth (pure).
 */

/**
 * @typedef {{
 *   strength: number,
 *   gust: number,
 *   gustVel: number,
 *   direction: { x: number, y: number, z: number },
 *   phase: number,
 * }} WindState
 */

/**
 * @param {Partial<WindState>} [opts]
 * @returns {WindState}
 */
export function createWindState(opts = {}) {
  return {
    strength: opts.strength ?? 0.15,
    gust: 0,
    gustVel: 0,
    direction: opts.direction ? { ...opts.direction } : { x: 1, y: 0.15, z: 0.35 },
    phase: 0,
  };
}

/**
 * @param {WindState} state
 * @param {number} strength 0–1
 */
export function setWindStrength(state, strength) {
  return { ...state, strength: Math.min(1, Math.max(0, strength)) };
}

/**
 * Trigger a gust burst.
 * @param {WindState} state
 * @param {number} [impulse]
 */
export function triggerWindGust(state, impulse = 1) {
  return {
    ...state,
    gust: Math.min(1.8, state.gust + impulse),
    gustVel: state.gustVel + impulse * 2.5,
  };
}

/**
 * @param {WindState} state
 * @param {number} dt
 * @returns {WindState}
 */
export function stepWind(state, dt) {
  const phase = state.phase + dt * (0.7 + state.strength * 1.2);
  // Spring decay of gust
  const stiffness = 8;
  const damping = 4.5;
  const force = -stiffness * state.gust - damping * state.gustVel;
  const gustVel = state.gustVel + force * dt;
  const gust = Math.max(0, state.gust + gustVel * dt);
  return { ...state, phase, gust, gustVel };
}

/**
 * World-space wind force vector for spring bones.
 * @param {WindState} state
 * @returns {{ x: number, y: number, z: number, magnitude: number }}
 */
export function windForce(state) {
  const breeze = state.strength * (0.55 + 0.45 * Math.sin(state.phase));
  const mag = breeze + state.gust * 1.4;
  const wobble = Math.sin(state.phase * 1.7) * 0.2;
  return {
    x: state.direction.x * mag + wobble * 0.3,
    y: state.direction.y * mag * 0.4,
    z: state.direction.z * mag + Math.cos(state.phase * 1.3) * 0.15 * mag,
    magnitude: mag,
  };
}
