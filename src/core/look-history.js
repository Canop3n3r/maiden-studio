/**
 * Look Undo / Redo stack (pure).
 */

/**
 * @typedef {{ outfit: object }} LookSnapshot
 */

/**
 * @returns {{ past: LookSnapshot[], present: LookSnapshot | null, future: LookSnapshot[] }}
 */
export function createLookHistory(limit = 40) {
  return { past: [], present: null, future: [], limit };
}

/**
 * @param {ReturnType<typeof createLookHistory>} hist
 * @param {object} outfit
 */
export function pushLook(hist, outfit) {
  const snap = { outfit: structuredClone ? structuredClone(outfit) : JSON.parse(JSON.stringify(outfit)) };
  if (hist.present) {
    hist.past.push(hist.present);
    if (hist.past.length > hist.limit) hist.past.shift();
  }
  hist.present = snap;
  hist.future = [];
  return hist;
}

/**
 * Seed present without pushing past (first load).
 * @param {ReturnType<typeof createLookHistory>} hist
 * @param {object} outfit
 */
export function seedLook(hist, outfit) {
  hist.present = {
    outfit: structuredClone ? structuredClone(outfit) : JSON.parse(JSON.stringify(outfit)),
  };
  hist.past = [];
  hist.future = [];
  return hist;
}

/**
 * @param {ReturnType<typeof createLookHistory>} hist
 * @returns {{ hist: typeof hist, outfit: object | null }}
 */
export function undoLook(hist) {
  if (!hist.past.length || !hist.present) return { hist, outfit: null };
  hist.future.unshift(hist.present);
  hist.present = hist.past.pop();
  return { hist, outfit: hist.present.outfit };
}

/**
 * @param {ReturnType<typeof createLookHistory>} hist
 * @returns {{ hist: typeof hist, outfit: object | null }}
 */
export function redoLook(hist) {
  if (!hist.future.length || !hist.present) return { hist, outfit: null };
  hist.past.push(hist.present);
  hist.present = hist.future.shift();
  return { hist, outfit: hist.present.outfit };
}

export function canUndo(hist) {
  return hist.past.length > 0;
}

export function canRedo(hist) {
  return hist.future.length > 0;
}
