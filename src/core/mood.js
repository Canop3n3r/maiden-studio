/**
 * Per-character mood / affinity meter (0–100).
 */

/**
 * @typedef {{ value: number, lastEvent: string | null, lastAt: number }} MoodState
 */

/**
 * @param {number} [value]
 * @returns {MoodState}
 */
export function createMoodState(value = 50) {
  return {
    value: clampMood(value),
    lastEvent: null,
    lastAt: 0,
  };
}

/**
 * @param {number} v
 */
export function clampMood(v) {
  return Math.min(100, Math.max(0, v));
}

/**
 * Interaction deltas by event type and personality.
 * @param {'clara'|'sera'|'lyra'} personality
 * @param {string} event poke|pull|spin|twirl|pose|compliment
 */
export function moodDelta(personality, event) {
  const table = {
    clara: { poke: 2.5, pull: 3, spin: 4, twirl: 5, pose: 1.5, compliment: 4 },
    sera: { poke: -0.5, pull: 0.5, spin: 1, twirl: 2, pose: 2, compliment: 1.5 },
    lyra: { poke: 1, pull: 2, spin: 3.5, twirl: 5, pose: 3, compliment: 4.5 },
  };
  const row = table[personality] ?? table.clara;
  return row[event] ?? 0;
}

/**
 * Apply an interaction event to mood.
 * @param {MoodState} state
 * @param {'clara'|'sera'|'lyra'} personality
 * @param {string} event
 * @param {number} now
 * @returns {MoodState}
 */
export function applyMoodEvent(state, personality, event, now) {
  // Soft cooldown so spam doesn't max instantly
  const since = now - state.lastAt;
  const scale = since < 0.35 ? 0.25 : since < 0.8 ? 0.55 : 1;
  const delta = moodDelta(personality, event) * scale;
  return {
    value: clampMood(state.value + delta),
    lastEvent: event,
    lastAt: now,
  };
}

/**
 * Very slow drift toward resting mood (50).
 * @param {MoodState} state
 * @param {number} dt
 * @returns {MoodState}
 */
export function stepMood(state, dt) {
  const rest = 50;
  const next = state.value + (rest - state.value) * Math.min(1, 0.015 * dt);
  return { ...state, value: clampMood(next) };
}

/**
 * Direct mood slider set.
 * @param {MoodState} state
 * @param {number} value
 * @returns {MoodState}
 */
export function setMoodValue(state, value) {
  return { ...state, value: clampMood(value) };
}

/**
 * Live mood status label from value + optional expression.
 * @param {number} value
 * @param {string} [expression]
 */
export function moodLabel(value, expression = '') {
  if (expression === 'flustered') return 'Flustered';
  if (expression === 'surprised') return 'Surprised';
  if (expression === 'happy' || expression === 'amused') return 'Playful';
  if (expression === 'dizzy') return 'Dizzy';
  if (value >= 75) return 'Warm';
  if (value >= 55) return 'Playful';
  if (value >= 40) return 'Relaxed';
  if (value >= 25) return 'Cool';
  return 'Distant';
}
