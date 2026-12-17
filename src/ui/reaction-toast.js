/**
 * Subtle auto-fading reaction pill for tactile / quick-play moments.
 */

const TOAST_MS = 1400;

/** @type {ReturnType<typeof setTimeout> | null} */
let hideTimer = null;

/**
 * Personality-flavored reaction copy.
 * @param {string} characterId
 * @param {string} [zone]
 * @param {string} [expr]
 */
export function reactionToastMessage(characterId, zone = '', expr = '') {
  const z = `${zone}`;
  if (characterId === 'clara') {
    if (z === 'hair' || z === 'head') return 'Clara giggled';
    if (z === 'face' || z === 'cheek') return 'Clara beamed';
    if (z === 'shoulder') return 'Clara perked up';
    if (z === 'hand' || z === 'arm') return 'Clara waved back';
    if (expr === 'happy' || expr === 'amused') return 'Clara giggled';
    return 'Clara smiled';
  }
  if (characterId === 'sera') {
    if (z === 'hair' || z === 'head') return 'Sera smirked';
    if (z === 'face' || z === 'cheek') return 'Sera side-eyed';
    if (z === 'shoulder') return 'Sera noticed';
    if (z === 'hand' || z === 'arm') return 'Sera allowed it';
    if (expr === 'skeptical') return 'Sera smirked';
    return 'Sera composed herself';
  }
  // lyra
  if (z === 'hair' || z === 'head') return 'Lyra blushed';
  if (z === 'face' || z === 'cheek') return 'Lyra flustered';
  if (z === 'shoulder') return 'Lyra peeked aside';
  if (z === 'hand' || z === 'arm') return 'Lyra soft-held';
  if (expr === 'flustered' || expr === 'shy') return 'Lyra blushed';
  return 'Lyra dreamed';
}

/**
 * @param {string} message
 * @param {{ photoMode?: boolean }} [opts]
 */
export function showReactionToast(message, opts = {}) {
  const el = document.getElementById('reaction-toast');
  if (!el) return;
  if (opts.photoMode || document.getElementById('app')?.classList.contains('photo-mode')) {
    el.classList.add('hidden');
    return;
  }
  el.textContent = message;
  el.classList.remove('hidden', 'fade');
  // Retrigger animation
  void el.offsetWidth;
  el.classList.add('show');
  if (hideTimer) clearTimeout(hideTimer);
  hideTimer = setTimeout(() => {
    el.classList.add('fade');
    el.classList.remove('show');
    setTimeout(() => el.classList.add('hidden'), 280);
  }, TOAST_MS);
}

export function hideReactionToast() {
  const el = document.getElementById('reaction-toast');
  if (!el) return;
  el.classList.add('hidden', 'fade');
  el.classList.remove('show');
  if (hideTimer) clearTimeout(hideTimer);
  hideTimer = null;
}
