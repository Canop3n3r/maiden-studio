/**
 * Curated global style themes — harmonious recolor packs.
 */

/** @type {ReadonlyArray<{
 *   id: string,
 *   name: string,
 *   colors: Record<string, string>,
 *   hairSheen?: number,
 *   fabricShimmer?: boolean,
 *   eyeSparkle?: number,
 * }>} */
export const STYLE_THEMES = Object.freeze([
  {
    id: 'sakura-bloom',
    name: 'Sakura Bloom',
    colors: {
      hair: '#e8b0c0',
      eyes: '#a86898',
      top: '#fff0f4',
      bottom: '#f0a8c0',
      accessory: '#f2d6c9',
    },
    hairSheen: 0.55,
    fabricShimmer: true,
    eyeSparkle: 0.45,
  },
  {
    id: 'starlight-mage',
    name: 'Starlight Mage',
    colors: {
      hair: '#c8b8e8',
      eyes: '#6a68c8',
      top: '#2a2438',
      bottom: '#4a3a6e',
      accessory: '#e0c35a',
    },
    hairSheen: 0.7,
    fabricShimmer: true,
    eyeSparkle: 0.75,
  },
  {
    id: 'midnight-goth',
    name: 'Midnight Goth',
    colors: {
      hair: '#1a1210',
      eyes: '#c45c3a',
      top: '#1a1520',
      bottom: '#2a1a22',
      accessory: '#6b3a5a',
    },
    hairSheen: 0.35,
    fabricShimmer: false,
    eyeSparkle: 0.3,
  },
  {
    id: 'golden-hour',
    name: 'Golden Hour',
    colors: {
      hair: '#b08968',
      eyes: '#8a6a3a',
      top: '#e8c4a0',
      bottom: '#c4785a',
      accessory: '#e0c35a',
    },
    hairSheen: 0.65,
    fabricShimmer: true,
    eyeSparkle: 0.5,
  },
  {
    id: 'cyber-neon',
    name: 'Cyber Neon',
    colors: {
      hair: '#2a3a5a',
      eyes: '#2a8aaa',
      top: '#1a2030',
      bottom: '#5a7ec4',
      accessory: '#5a9e7a',
    },
    hairSheen: 0.8,
    fabricShimmer: true,
    eyeSparkle: 0.85,
  },
  {
    id: 'pastel-cloud',
    name: 'Pastel Cloud',
    colors: {
      hair: '#e8e0f0',
      eyes: '#7a72d8',
      top: '#f0e4f8',
      bottom: '#d4c4f0',
      accessory: '#ffe8a0',
    },
    hairSheen: 0.6,
    fabricShimmer: true,
    eyeSparkle: 0.55,
  },
]);

/**
 * @param {string} id
 */
export function getStyleTheme(id) {
  return STYLE_THEMES.find((t) => t.id === id) ?? null;
}

/**
 * Apply a theme onto an outfit (returns new outfit partial fields).
 * @param {object} outfit
 * @param {string} themeId
 * @param {{ hueShift?: number }} [opts] — complementary palette nudge (trio sync)
 */
export function applyStyleTheme(outfit, themeId, opts = {}) {
  const theme = getStyleTheme(themeId);
  if (!theme) return outfit;
  const hueShift = typeof opts.hueShift === 'number' ? opts.hueShift : 0;
  /** @type {Record<string, string>} */
  const colors = { ...(outfit.colors ?? {}), ...theme.colors };
  if (hueShift !== 0) {
    for (const key of Object.keys(colors)) {
      colors[key] = shiftHexHue(colors[key], hueShift);
    }
  }
  return {
    ...outfit,
    colors,
    hairSheen: theme.hairSheen ?? outfit.hairSheen,
    fabricShimmer: theme.fabricShimmer ?? outfit.fabricShimmer,
    eyeSparkle: theme.eyeSparkle ?? outfit.eyeSparkle ?? 0.35,
    hairHighlight: theme.colors?.accessory ?? outfit.hairHighlight,
    hairHighlightIntensity: Math.min(1, Math.max(0, (theme.hairSheen ?? 0.5) * 0.55)),
  };
}

/**
 * Per-character complementary hue offsets for Style Whole Trio.
 * @param {'clara'|'sera'|'lyra'} characterId
 */
export function trioThemeHueShift(characterId) {
  if (characterId === 'sera') return 0.06;
  if (characterId === 'lyra') return -0.05;
  return 0;
}

/**
 * @param {string} hex
 * @param {number} shift -1..1 hue fraction
 */
function shiftHexHue(hex, shift) {
  try {
    const c = hex.replace('#', '');
    if (c.length < 6) return hex;
    const r = parseInt(c.slice(0, 2), 16) / 255;
    const g = parseInt(c.slice(2, 4), 16) / 255;
    const b = parseInt(c.slice(4, 6), 16) / 255;
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    let h = 0;
    let s = 0;
    const l = (max + min) / 2;
    if (max !== min) {
      const d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
      else if (max === g) h = ((b - r) / d + 2) / 6;
      else h = ((r - g) / d + 4) / 6;
    }
    h = (h + shift + 1) % 1;
    const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
    const p = 2 * l - q;
    const hue2rgb = (t) => {
      let tt = t;
      if (tt < 0) tt += 1;
      if (tt > 1) tt -= 1;
      if (tt < 1 / 6) return p + (q - p) * 6 * tt;
      if (tt < 1 / 2) return q;
      if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
      return p;
    };
    const rr = Math.round(hue2rgb(h + 1 / 3) * 255);
    const gg = Math.round(hue2rgb(h) * 255);
    const bb = Math.round(hue2rgb(h - 1 / 3) * 255);
    return `#${rr.toString(16).padStart(2, '0')}${gg.toString(16).padStart(2, '0')}${bb.toString(16).padStart(2, '0')}`;
  } catch {
    return hex;
  }
}
