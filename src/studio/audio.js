/**
 * Subtle synthesized Web Audio SFX — no external files.
 */

/**
 * @returns {{
 *   muted: boolean,
 *   setMuted: (v: boolean) => void,
 *   play: (kind: string) => void,
 *   dispose: () => void,
 * }}
 */
export function createStudioAudio() {
  /** @type {AudioContext | null} */
  let ctx = null;
  let muted = false;

  function ensure() {
    if (muted) return null;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }

  function tone(freq, dur, type = 'sine', gain = 0.08, slideTo = null) {
    const ac = ensure();
    if (!ac) return;
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ac.currentTime);
    if (slideTo != null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), ac.currentTime + dur);
    }
    g.gain.setValueAtTime(0.0001, ac.currentTime);
    g.gain.exponentialRampToValueAtTime(gain, ac.currentTime + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + dur);
    osc.connect(g);
    g.connect(ac.destination);
    osc.start();
    osc.stop(ac.currentTime + dur + 0.02);
  }

  function play(kind) {
    if (muted) return;
    switch (kind) {
      case 'headpat':
        tone(880, 0.18, 'sine', 0.05);
        setTimeout(() => tone(1320, 0.22, 'triangle', 0.035), 40);
        break;
      case 'poke':
        tone(520, 0.08, 'square', 0.04, 280);
        break;
      case 'tickle':
        tone(740, 0.06, 'triangle', 0.03);
        setTimeout(() => tone(920, 0.06, 'triangle', 0.025), 50);
        setTimeout(() => tone(1100, 0.08, 'triangle', 0.02), 100);
        break;
      case 'gust':
      case 'twirl':
        tone(180, 0.35, 'sine', 0.045, 90);
        setTimeout(() => tone(320, 0.25, 'triangle', 0.025, 160), 30);
        break;
      case 'sparkle':
        tone(1400, 0.12, 'sine', 0.03);
        break;
      default:
        tone(600, 0.1, 'sine', 0.03);
    }
  }

  return {
    get muted() {
      return muted;
    },
    setMuted(v) {
      muted = Boolean(v);
    },
    play,
    dispose() {
      ctx?.close().catch(() => {});
      ctx = null;
    },
  };
}
