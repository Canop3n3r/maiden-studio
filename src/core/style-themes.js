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
 */
export function applyStyleTheme(outfit, themeId) {
  const theme = getStyleTheme(themeId);
  if (!theme) return outfit;
  return {
    ...outfit,
    colors: { ...(outfit.colors ?? {}), ...theme.colors },
    hairSheen: theme.hairSheen ?? outfit.hairSheen,
    fabricShimmer: theme.fabricShimmer ?? outfit.fabricShimmer,
    eyeSparkle: theme.eyeSparkle ?? outfit.eyeSparkle ?? 0.35,
  };
}
