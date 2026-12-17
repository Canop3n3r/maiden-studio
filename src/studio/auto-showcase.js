/**
 * Cinematic Auto-Showcase — slow orbit + zoom breathing.
 */

/**
 * @returns {{
 *   enabled: boolean,
 *   theta: number,
 *   zoomPhase: number,
 *   poseTimer: number,
 * }}
 */
export function createAutoShowcaseState() {
  return {
    enabled: false,
    theta: 0,
    zoomPhase: 0,
    poseTimer: 4 + Math.random() * 3,
  };
}

/**
 * Step showcase camera targets.
 * @param {ReturnType<typeof createAutoShowcaseState>} state
 * @param {number} dt
 * @param {{
 *   baseRadius: number,
 *   baseLookHeight: number,
 *   baseTheta?: number,
 * }} base
 * @returns {{ theta: number, radius: number, lookHeight: number, poseNudge: boolean }}
 */
export function stepAutoShowcase(state, dt, base) {
  if (!state.enabled) {
    return {
      theta: base.baseTheta ?? 0.1,
      radius: base.baseRadius,
      lookHeight: base.baseLookHeight,
      poseNudge: false,
    };
  }
  state.theta += dt * 0.22;
  state.zoomPhase += dt * 0.55;
  state.poseTimer -= dt;
  let poseNudge = false;
  if (state.poseTimer <= 0) {
    poseNudge = true;
    state.poseTimer = 5 + Math.random() * 4;
  }
  const breath = Math.sin(state.zoomPhase) * 0.18;
  return {
    theta: (base.baseTheta ?? 0.08) + state.theta,
    radius: base.baseRadius * (1.05 + breath * 0.08),
    lookHeight: base.baseLookHeight + Math.sin(state.zoomPhase * 0.7) * 0.04,
    poseNudge,
  };
}
