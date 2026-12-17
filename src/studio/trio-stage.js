import { CHARACTER_IDS } from '../core/persistence.js';

/**
 * Solo vs Trio group stage layout helpers (pure).
 */

/** @typedef {'solo'|'trio'} StageMode */
/** @typedef {'classic'|'v-stage'|'huddle'} TrioFormation */

export const TRIO_FORMATIONS = Object.freeze([
  { id: 'classic', name: 'Classic Row' },
  { id: 'v-stage', name: 'V-Stage' },
  { id: 'huddle', name: 'Close-Up Huddle' },
]);

/**
 * @param {string} id
 * @returns {TrioFormation}
 */
export function normalizeFormation(id) {
  if (id === 'v-stage' || id === 'huddle' || id === 'classic') return id;
  return 'classic';
}

/**
 * Layout positions for trio showcase.
 * Active girl front-center; others staggered L/R at flattering 3/4 angles.
 * @param {string} activeId
 * @param {readonly string[]} [ids]
 * @param {TrioFormation} [formation]
 * @returns {Record<string, { x: number, z: number, yaw: number, scale: number }>}
 */
export function trioLayout(activeId, ids = CHARACTER_IDS, formation = 'classic') {
  /** @type {Record<string, { x: number, z: number, yaw: number, scale: number }>} */
  const layout = {};
  const others = ids.filter((id) => id !== activeId);
  const form = normalizeFormation(formation);

  if (form === 'v-stage') {
    // Center slightly forward; flanks rear + angled gently inward
    layout[activeId] = { x: 0, z: 0.28, yaw: 0.04, scale: 1 };
    if (others[0]) layout[others[0]] = { x: -0.78, z: -0.28, yaw: 0.62, scale: 0.93 };
    if (others[1]) layout[others[1]] = { x: 0.78, z: -0.28, yaw: -0.62, scale: 0.93 };
  } else if (form === 'huddle') {
    // Cozier portrait spacing
    layout[activeId] = { x: 0, z: 0.1, yaw: 0.03, scale: 1 };
    if (others[0]) layout[others[0]] = { x: -0.48, z: -0.08, yaw: 0.42, scale: 0.96 };
    if (others[1]) layout[others[1]] = { x: 0.48, z: -0.08, yaw: -0.42, scale: 0.96 };
  } else {
    // Classic Row
    layout[activeId] = { x: 0, z: 0.12, yaw: 0.05, scale: 1 };
    if (others[0]) layout[others[0]] = { x: -0.72, z: -0.22, yaw: 0.55, scale: 0.94 };
    if (others[1]) layout[others[1]] = { x: 0.72, z: -0.22, yaw: -0.55, scale: 0.94 };
  }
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
 * @param {TrioFormation} [formation]
 */
export function stageLayoutFor(mode, activeId, formation = 'classic') {
  return mode === 'trio' ? trioLayout(activeId, CHARACTER_IDS, formation) : soloLayout(activeId);
}

/**
 * Pedestal disk radius for stage mode / formation.
 * @param {StageMode} mode
 * @param {TrioFormation} [formation]
 */
export function pedestalScaleFor(mode, formation = 'classic') {
  if (mode !== 'trio') return 1;
  const form = normalizeFormation(formation);
  if (form === 'huddle') return 1.55;
  if (form === 'v-stage') return 1.95;
  return 1.85;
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
 * @param {TrioFormation} [formation]
 */
export function trioCameraBias(mode, formation = 'classic') {
  if (mode !== 'trio') return { radiusMul: 1, lookHeightAdd: 0 };
  const form = normalizeFormation(formation);
  if (form === 'huddle') return { radiusMul: 1.35, lookHeightAdd: 0.04 };
  if (form === 'v-stage') return { radiusMul: 1.65, lookHeightAdd: 0.06 };
  return { radiusMul: 1.55, lookHeightAdd: 0.05 };
}
