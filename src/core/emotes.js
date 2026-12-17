/**
 * Choreographed showcase emotes — keyed pose + expression timelines.
 */

/**
 * @typedef {{
 *   t: number,
 *   pose?: string,
 *   expression?: string,
 *   spinVel?: number,
 *   blush?: number,
 *   windGust?: number,
 *   sparkle?: boolean,
 *   hop?: number,
 * }} EmoteKeyframe
 *
 * @typedef {{
 *   id: string,
 *   name: string,
 *   duration: number,
 *   keys: EmoteKeyframe[],
 * }} EmoteDef
 */

/** @type {EmoteDef[]} */
export const EMOTES = Object.freeze([
  {
    id: 'runway-spin',
    name: 'Runway Spin & Wink',
    duration: 3.2,
    keys: [
      { t: 0, pose: 'showcase', expression: 'happy', blush: 0.15 },
      { t: 0.35, pose: 'twirl', spinVel: 7.5, windGust: 0.55 },
      { t: 1.4, pose: 'confident', expression: 'wink', blush: 0.35 },
      { t: 2.4, pose: 'showcase', expression: 'amused' },
      { t: 3.2, pose: 'relaxed', expression: 'happy' },
    ],
  },
  {
    id: 'shy-wave',
    name: 'Shy Wave',
    duration: 2.8,
    keys: [
      { t: 0, pose: 'shy', expression: 'flustered', blush: 0.4 },
      { t: 0.4, pose: 'wave', expression: 'happy', blush: 0.55 },
      { t: 1.2, pose: 'wave', expression: 'amused', blush: 0.45 },
      { t: 2.0, pose: 'shy', expression: 'happy', blush: 0.35 },
      { t: 2.8, pose: 'relaxed', expression: 'happy', blush: 0.25 },
    ],
  },
  {
    id: 'starlight-spin',
    name: 'Starlight Spin',
    duration: 3.6,
    keys: [
      { t: 0, pose: 'starlight-reach', expression: 'surprised', blush: 0.15 },
      { t: 0.45, pose: 'showcase', expression: 'happy', windGust: 0.4 },
      { t: 0.9, pose: 'twirl', spinVel: 9.5, sparkle: true, windGust: 0.85 },
      { t: 2.0, pose: 'starlight-reach', expression: 'amused', sparkle: true, blush: 0.3 },
      { t: 2.8, pose: 'confident', expression: 'happy' },
      { t: 3.6, pose: 'relaxed', expression: 'happy' },
    ],
  },
  {
    id: 'magic-cast',
    name: 'Magic Cast',
    duration: 3.4,
    keys: [
      { t: 0, pose: 'showcase', expression: 'surprised', blush: 0.2 },
      { t: 0.45, pose: 'stretch', expression: 'happy' },
      { t: 1.1, pose: 'twirl', spinVel: 5.5, sparkle: true, windGust: 0.7 },
      { t: 2.0, pose: 'confident', expression: 'amused', sparkle: true },
      { t: 3.4, pose: 'relaxed', expression: 'happy' },
    ],
  },
  {
    id: 'big-stretch',
    name: 'Big Stretch & Relax',
    duration: 3.6,
    keys: [
      { t: 0, pose: 'relaxed', expression: 'neutral' },
      { t: 0.5, pose: 'stretch', expression: 'surprised', blush: 0.1 },
      { t: 1.6, pose: 'stretch', expression: 'relaxed' },
      { t: 2.5, pose: 'cozy', expression: 'relaxed', hop: 0.35 },
      { t: 3.6, pose: 'relaxed', expression: 'happy' },
    ],
  },
  {
    id: 'curtsey-glow',
    name: 'Curtsey Glow',
    duration: 3.0,
    keys: [
      { t: 0, pose: 'curtsy', expression: 'happy', blush: 0.25 },
      { t: 0.7, pose: 'curtsy', expression: 'amused', blush: 0.4, sparkle: true },
      { t: 1.6, pose: 'showcase', expression: 'happy', hop: 0.5 },
      { t: 3.0, pose: 'relaxed', expression: 'happy' },
    ],
  },
]);

/**
 * @param {string} id
 */
export function getEmote(id) {
  return EMOTES.find((e) => e.id === id);
}

/**
 * @typedef {{
 *   activeId: string | null,
 *   elapsed: number,
 *   duration: number,
 *   lastKeyIndex: number,
 *   done: boolean,
 * }} EmotePlayback
 */

/**
 * @returns {EmotePlayback}
 */
export function createEmotePlayback() {
  return { activeId: null, elapsed: 0, duration: 0, lastKeyIndex: -1, done: true };
}

/**
 * @param {EmotePlayback} state
 * @param {string} emoteId
 * @returns {EmotePlayback}
 */
export function startEmote(state, emoteId) {
  const emote = getEmote(emoteId);
  if (!emote) return { ...state, done: true, activeId: null };
  return {
    activeId: emote.id,
    elapsed: 0,
    duration: emote.duration,
    lastKeyIndex: -1,
    done: false,
  };
}

/**
 * Advance emote clock and return newly crossed keyframes to apply.
 * @param {EmotePlayback} state
 * @param {number} dt
 * @returns {{ state: EmotePlayback, events: EmoteKeyframe[] }}
 */
export function stepEmote(state, dt) {
  if (!state.activeId || state.done) return { state, events: [] };
  const emote = getEmote(state.activeId);
  if (!emote) return { state: { ...state, done: true, activeId: null }, events: [] };

  const elapsed = state.elapsed + dt;
  /** @type {EmoteKeyframe[]} */
  const events = [];
  let lastKeyIndex = state.lastKeyIndex;
  for (let i = lastKeyIndex + 1; i < emote.keys.length; i++) {
    if (elapsed + 1e-6 >= emote.keys[i].t) {
      events.push(emote.keys[i]);
      lastKeyIndex = i;
    } else break;
  }

  const done = elapsed >= emote.duration;
  return {
    state: {
      activeId: done ? null : state.activeId,
      elapsed,
      duration: emote.duration,
      lastKeyIndex,
      done,
    },
    events,
  };
}

/**
 * Fine-tune pose/face offsets (0–1 UI sliders mapped to radians / blend weights).
 * @typedef {{
 *   headTurn: number,
 *   headTilt: number,
 *   smile: number,
 *   wink: number,
 *   armLift: number,
 * }} FineTune
 */

/**
 * @returns {FineTune}
 */
export function createFineTune() {
  return { headTurn: 0, headTilt: 0, smile: 0, wink: 0, armLift: 0 };
}

/**
 * Clamp / sanitize fine-tune payload.
 * @param {Partial<FineTune> | null | undefined} raw
 * @returns {FineTune}
 */
export function validateFineTune(raw) {
  const base = createFineTune();
  const clamp = (v) => Math.min(1, Math.max(-1, typeof v === 'number' && Number.isFinite(v) ? v : 0));
  return {
    headTurn: clamp(raw?.headTurn ?? base.headTurn),
    headTilt: clamp(raw?.headTilt ?? base.headTilt),
    smile: Math.min(1, Math.max(0, clamp(raw?.smile ?? base.smile))),
    wink: Math.min(1, Math.max(0, clamp(raw?.wink ?? base.wink))),
    armLift: Math.min(1, Math.max(0, clamp(raw?.armLift ?? base.armLift))),
  };
}

/**
 * Convert fine-tune to joint Euler offsets + expression weights.
 * @param {FineTune} ft
 */
export function fineTuneToJoints(ft) {
  return {
    head: { y: ft.headTurn * 0.55, z: ft.headTilt * 0.4 },
    neck: { y: ft.headTurn * 0.2, z: ft.headTilt * 0.12 },
    r_upperArm: { x: -ft.armLift * 1.35, z: -ft.armLift * 0.25 },
    r_lowerArm: { x: -ft.armLift * 0.35 },
    l_upperArm: { x: -ft.armLift * 0.25 },
  };
}
