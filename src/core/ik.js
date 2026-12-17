/**
 * Pure IK / pull solver — no Three.js.
 * Solves a damped lean/stretch toward a grab target with personality resistance.
 */

/**
 * @typedef {{ x: number, y: number, z: number }} Vec3
 * @typedef {{
 *   origin: Vec3,
 *   current: Vec3,
 *   grabPoint: Vec3 | null,
 *   maxReach: number,
 *   resistance: number,
 *   follow: number,
 *   returnStiffness: number,
 *   returnDamping: number,
 *   velocity: Vec3,
 *   holdPose: boolean,
 *   limb: string | null,
 * }} PullState
 */

/**
 * @param {Partial<PullState>} opts
 * @returns {PullState}
 */
export function createPullState(opts = {}) {
  const origin = opts.origin ?? { x: 0, y: 1.2, z: 0 };
  return {
    origin: { ...origin },
    current: opts.current ? { ...opts.current } : { ...origin },
    grabPoint: opts.grabPoint ? { ...opts.grabPoint } : null,
    maxReach: opts.maxReach ?? 0.45,
    resistance: opts.resistance ?? 0.35,
    follow: opts.follow ?? 0.65,
    returnStiffness: opts.returnStiffness ?? 70,
    returnDamping: opts.returnDamping ?? 14,
    velocity: opts.velocity ? { ...opts.velocity } : { x: 0, y: 0, z: 0 },
    holdPose: Boolean(opts.holdPose),
    limb: opts.limb ?? null,
  };
}

/**
 * Clamp a vector to max length from origin.
 * @param {Vec3} origin
 * @param {Vec3} point
 * @param {number} maxReach
 * @returns {Vec3}
 */
export function clampReach(origin, point, maxReach) {
  const dx = point.x - origin.x;
  const dy = point.y - origin.y;
  const dz = point.z - origin.z;
  const len = Math.hypot(dx, dy, dz);
  if (len <= maxReach || len < 1e-8) return { x: point.x, y: point.y, z: point.z };
  const s = maxReach / len;
  return {
    x: origin.x + dx * s,
    y: origin.y + dy * s,
    z: origin.z + dz * s,
  };
}

/**
 * Blend toward a desired point with resistance (0 = full follow, 1 = frozen).
 * @param {Vec3} current
 * @param {Vec3} desired
 * @param {number} resistance
 * @param {number} follow
 * @returns {Vec3}
 */
export function resistBlend(current, desired, resistance, follow) {
  const t = Math.min(1, Math.max(0, follow * (1 - resistance)));
  return {
    x: current.x + (desired.x - current.x) * t,
    y: current.y + (desired.y - current.y) * t,
    z: current.z + (desired.z - current.z) * t,
  };
}

/**
 * Begin a grab toward world-space point.
 * @param {PullState} state
 * @param {Vec3} worldPoint
 * @param {string | null} [limb]
 * @returns {PullState}
 */
export function beginPull(state, worldPoint, limb = null) {
  return { ...state, grabPoint: { ...worldPoint }, limb: limb ?? state.limb };
}

/**
 * Update grab target while dragging.
 * @param {PullState} state
 * @param {Vec3} worldPoint
 * @returns {PullState}
 */
export function updatePullTarget(state, worldPoint) {
  if (!state.grabPoint) return state;
  return { ...state, grabPoint: { ...worldPoint } };
}

/**
 * Release grab — spring return begins (unless holdPose).
 * @param {PullState} state
 * @returns {PullState}
 */
export function endPull(state) {
  if (state.holdPose) {
    // Freeze at current offset as a sculpted pose
    return {
      ...state,
      grabPoint: null,
      origin: { ...state.current },
      velocity: { x: 0, y: 0, z: 0 },
    };
  }
  return { ...state, grabPoint: null, limb: null };
}

/**
 * @param {PullState} state
 * @param {boolean} hold
 */
export function setHoldPose(state, hold) {
  if (hold) return { ...state, holdPose: true };
  return {
    ...state,
    holdPose: false,
    origin: { x: 0, y: state.origin.y, z: 0 },
  };
}

/**
 * Step pull solver.
 * When grabbed: move toward clamped grab with resistance.
 * When free: spring back to origin.
 * @param {PullState} state
 * @param {number} dt
 * @returns {PullState}
 */
export function stepPull(state, dt) {
  const clampedDt = Math.min(Math.max(dt, 0), 0.05);

  if (state.grabPoint) {
    const desired = clampReach(state.origin, state.grabPoint, state.maxReach);
    const next = resistBlend(state.current, desired, state.resistance, state.follow);
    const velocity = {
      x: (next.x - state.current.x) / Math.max(clampedDt, 1e-4),
      y: (next.y - state.current.y) / Math.max(clampedDt, 1e-4),
      z: (next.z - state.current.z) / Math.max(clampedDt, 1e-4),
    };
    return { ...state, current: next, velocity };
  }

  // Spring return to origin
  const force = {
    x: -state.returnStiffness * (state.current.x - state.origin.x) - state.returnDamping * state.velocity.x,
    y: -state.returnStiffness * (state.current.y - state.origin.y) - state.returnDamping * state.velocity.y,
    z: -state.returnStiffness * (state.current.z - state.origin.z) - state.returnDamping * state.velocity.z,
  };
  const velocity = {
    x: state.velocity.x + force.x * clampedDt,
    y: state.velocity.y + force.y * clampedDt,
    z: state.velocity.z + force.z * clampedDt,
  };
  const current = {
    x: state.current.x + velocity.x * clampedDt,
    y: state.current.y + velocity.y * clampedDt,
    z: state.current.z + velocity.z * clampedDt,
  };
  return { ...state, current, velocity };
}

/**
 * Lean angles (radians) derived from pull offset — for spine/neck visualization.
 * @param {PullState} state
 * @returns {{ pitch: number, yaw: number, roll: number, stretch: number }}
 */
export function leanFromPull(state) {
  const dx = state.current.x - state.origin.x;
  const dy = state.current.y - state.origin.y;
  const dz = state.current.z - state.origin.z;
  const stretch = Math.hypot(dx, dy, dz);
  return {
    pitch: Math.atan2(-dz, Math.max(0.2, 1 + dy)) * 0.85,
    yaw: Math.atan2(dx, Math.max(0.2, 1 + dy)) * 0.9,
    roll: dx * 0.35,
    stretch,
  };
}

/**
 * Personality-tuned pull config.
 * @param {'clara'|'sera'|'lyra'} id
 */
export function pullConfigForPersonality(id) {
  switch (id) {
    case 'clara':
      return { resistance: 0.18, follow: 0.85, maxReach: 0.52, returnStiffness: 95, returnDamping: 11 };
    case 'sera':
      return { resistance: 0.55, follow: 0.45, maxReach: 0.32, returnStiffness: 110, returnDamping: 18 };
    case 'lyra':
      return { resistance: 0.28, follow: 0.7, maxReach: 0.42, returnStiffness: 75, returnDamping: 12 };
    default:
      return { resistance: 0.35, follow: 0.65, maxReach: 0.4, returnStiffness: 80, returnDamping: 14 };
  }
}
