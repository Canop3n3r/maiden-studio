/**
 * Character personality profiles — colors locked to approved look-dev sheets.
 */

/**
 * @typedef {{
 *   id: 'clara'|'sera'|'lyra',
 *   name: string,
 *   tagline: string,
 *   skin: { base: string, undertone: string, blush: string, lip: string, rim: string, freckle?: string },
 *   eyes: { iris: string, irisInner: string, sclera: string, highlight: string, liner?: string },
 *   brows: string,
 *   proportions: { height: number, shoulder: number, hip: number, bust: number, waist: number, head: number },
 *   idle: { bounce: number, sway: number, breath: number, quirk: 'clara'|'sera'|'lyra' },
 *   poke: { recoil: number, expressionBias: string },
 *   pull: { resistance: number, follow: number },
 *   faceExtras: { freckles: boolean, wingedLiner: boolean, heavyBlush: boolean, smileTeeth: boolean },
 * }} Personality
 */

/** @type {Personality[]} */
export const PERSONALITIES = Object.freeze([
  {
    id: 'clara',
    name: 'Clara',
    tagline: 'Warm & playful',
    skin: {
      base: '#c99578',
      undertone: '#b87858',
      blush: '#d4887a',
      lip: '#c47868',
      rim: '#f0d0b8',
      freckle: '#a07050',
    },
    eyes: {
      iris: '#8a6a3a',
      irisInner: '#c4a050',
      sclera: '#fff8f2',
      highlight: '#ffffff',
    },
    brows: '#3a2418',
    proportions: { height: 1.0, shoulder: 0.98, hip: 1.02, bust: 1.02, waist: 0.94, head: 1.02 },
    idle: { bounce: 1.15, sway: 0.9, breath: 1.1, quirk: 'clara' },
    poke: { recoil: 1.2, expressionBias: 'happy' },
    pull: { resistance: 0.18, follow: 0.85 },
    faceExtras: { freckles: true, wingedLiner: false, heavyBlush: false, smileTeeth: true },
  },
  {
    id: 'sera',
    name: 'Sera',
    tagline: 'Cool & composed',
    skin: {
      base: '#e8d4c4',
      undertone: '#d4b8a4',
      blush: '#d4a098',
      lip: '#c49088',
      rim: '#f8ece4',
    },
    eyes: {
      iris: '#2f8a5a',
      irisInner: '#5cbc7a',
      sclera: '#f8f4ef',
      highlight: '#ffffff',
      liner: '#1a1214',
    },
    brows: '#1a1214',
    proportions: { height: 1.04, shoulder: 0.94, hip: 0.96, bust: 0.96, waist: 0.9, head: 0.98 },
    idle: { bounce: 0.55, sway: 0.45, breath: 0.85, quirk: 'sera' },
    poke: { recoil: 0.55, expressionBias: 'skeptical' },
    pull: { resistance: 0.55, follow: 0.45 },
    faceExtras: { freckles: false, wingedLiner: true, heavyBlush: false, smileTeeth: false },
  },
  {
    id: 'lyra',
    name: 'Lyra',
    tagline: 'Shy & dreamy',
    skin: {
      base: '#f0d4c8',
      undertone: '#e8bcb0',
      blush: '#f0a0a8',
      lip: '#e098a0',
      rim: '#fff0ea',
    },
    eyes: {
      iris: '#6a5aaa',
      irisInner: '#9a8ad4',
      sclera: '#fff6f2',
      highlight: '#ffffff',
    },
    brows: '#8a6a58',
    proportions: { height: 0.98, shoulder: 0.96, hip: 1.0, bust: 0.98, waist: 0.95, head: 1.04 },
    idle: { bounce: 0.75, sway: 1.25, breath: 1.05, quirk: 'lyra' },
    poke: { recoil: 0.9, expressionBias: 'flustered' },
    pull: { resistance: 0.28, follow: 0.7 },
    faceExtras: { freckles: false, wingedLiner: false, heavyBlush: true, smileTeeth: false },
  },
]);

/**
 * @param {string} id
 * @returns {Personality | undefined}
 */
export function getPersonality(id) {
  return PERSONALITIES.find((p) => p.id === id);
}
