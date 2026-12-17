import { CHARACTER_IDS } from '../core/persistence.js';

/**
 * Solo vs Trio group stage layout helpers (pure).
 */

/** @typedef {'solo'|'trio'} StageMode */

/**
 * Layout positions for trio showcase.
 * Active girl front-center; others staggered L/R at flattering 3/4 angles.
 * @param {string} activeId
 * @param {readonly string[]} [ids]
 * @returns {Record<string, { x: number, z: number, yaw: number, scale: number }>}
 */
export function trioLayout(activeId, ids = CHARACTER_IDS) {
  /** @type {Record<string, { x: number, z: number, yaw: number, scale: number }>} */
  const layout = {};
  const others = ids.filter((id) => id !== activeId);
  layout[activeId] = { x: 0, z: 0.12, yaw: 0.05, scale: 1 };
  if (others[0]) layout[others[0]] = { x: -0.72, z: -0.22, yaw: 0.55, scale: 0.94 };
  if (others[1]) layout[others[1]] = { x: 0.72, z: -0.22, yaw: -0.55, scale: 0.94 };
  return layout;
}

/**
 * Solo close-up layout — active at origin, others parked offstage.
 * @param {string} activeId
 * @param {readonly string[]} [ids]
 */
export function soloLayout(activeId, ids = CHARACTER_IDS) {
  /** @type {Record<string, { x: number, z: number, yaw: number, scale: number }>} */
  const layout = {};
  for (const id of ids) {
    layout[id] =
      id === activeId
        ? { x: 0, z: 0, yaw: 0, scale: 1 }
        : { x: id === 'sera' ? -4.5 : 4.5, z: -2, yaw: 0, scale: 1 };
  }
  return layout;
}

/**
 * @param {StageMode} mode
 * @param {string} activeId
 */
export function stageLayoutFor(mode, activeId) {
  return mode === 'trio' ? trioLayout(activeId) : soloLayout(activeId);
}

/**
 * Pedestal disk radius for stage mode.
 * @param {StageMode} mode
 */
export function pedestalScaleFor(mode) {
  return mode === 'trio' ? 1.85 : 1;
}

/**
 * Organic stagger delays (seconds) so trio actions feel alive.
 * @param {string} activeId
 * @param {readonly string[]} [ids]
 * @returns {Record<string, number>}
 */
export function actionStagger(activeId, ids = CHARACTER_IDS) {
  /** @type {Record<string, number>} */
  const delays = {};
  delays[activeId] = 0;
  const others = ids.filter((id) => id !== activeId);
  if (others[0]) delays[others[0]] = 0.08;
  if (others[1]) delays[others[1]] = 0.16;
  return delays;
}

/**
 * Camera framing bias for trio (wider + slightly higher).
 * @param {StageMode} mode
 */
export function trioCameraBias(mode) {
  if (mode !== 'trio') return { radiusMul: 1, lookHeightAdd: 0 };
  return { radiusMul: 1.55, lookHeightAdd: 0.05 };
}
