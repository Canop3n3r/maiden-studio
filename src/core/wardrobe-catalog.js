/**
 * Wardrobe catalog & validation (pure data).
 */

export const CATEGORIES = Object.freeze([
  'hair',
  'top',
  'bottom',
  'outerwear',
  'footwear',
  'accessory',
]);

export const FINISHES = Object.freeze(['matte', 'silk', 'leather', 'metallic']);

export const COLOR_PALETTES = Object.freeze({
  soft: ['#f2d6c9', '#e8b4a0', '#d4a574', '#c4785a', '#9a6b58'],
  jewel: ['#2c4a6e', '#3d5c4a', '#6b3a5a', '#8a6a2a', '#4a3a6e'],
  neutrals: ['#1a1520', '#3a3238', '#6e6360', '#cfc4bb', '#f6ebe3'],
  vivid: ['#c45c5c', '#d4894a', '#e0c35a', '#5a9e7a', '#5a7ec4'],
  hair: ['#1a1210', '#3d2317', '#6b3a1f', '#b08968', '#d4c4a8', '#8b4a6b', '#2a3a5a'],
});

/**
 * @typedef {{
 *   id: string,
 *   name: string,
 *   category: string,
 *   tags?: string[],
 *   defaultColor?: string,
 *   defaultFinish?: string,
 *   physics?: 'none'|'chain'|'sway',
 * }} WardrobeItem
 */

/** @type {WardrobeItem[]} */
export const WARDROBE_ITEMS = Object.freeze([
  // Hair
  { id: 'hair-waves', name: 'Long Waves', category: 'hair', physics: 'chain', defaultColor: '#3d2317' },
  { id: 'hair-ponytail', name: 'High Ponytail', category: 'hair', physics: 'chain', defaultColor: '#1a1210' },
  { id: 'hair-twintails', name: 'Twin-Tails', category: 'hair', physics: 'chain', defaultColor: '#6b3a1f' },
  { id: 'hair-bob', name: 'Sleek Bob', category: 'hair', physics: 'sway', defaultColor: '#2a3a5a' },
  { id: 'hair-braid-crown', name: 'Braided Crown', category: 'hair', physics: 'sway', defaultColor: '#b08968' },
  // Tops / dresses
  { id: 'top-sweater', name: 'Fitted Sweater', category: 'top', defaultColor: '#cfc4bb', defaultFinish: 'matte' },
  { id: 'top-crop', name: 'Cropped Top', category: 'top', defaultColor: '#c45c5c', defaultFinish: 'silk' },
  { id: 'top-sundress', name: 'Sundress', category: 'top', tags: ['dress'], defaultColor: '#e8b4a0', defaultFinish: 'silk' },
  { id: 'top-corset-gown', name: 'Royal Corset Gown', category: 'top', tags: ['dress', 'fantasy'], defaultColor: '#6b3a5a', defaultFinish: 'silk' },
  { id: 'top-tunic', name: 'Tunic', category: 'top', tags: ['fantasy'], defaultColor: '#3d5c4a', defaultFinish: 'matte' },
  // Bottoms
  { id: 'bottom-pleated', name: 'Pleated Skirt', category: 'bottom', physics: 'sway', defaultColor: '#2c4a6e', defaultFinish: 'matte' },
  { id: 'bottom-jeans', name: 'High-Waist Jeans', category: 'bottom', defaultColor: '#2a3a5a', defaultFinish: 'matte' },
  { id: 'bottom-leggings', name: 'Leggings', category: 'bottom', defaultColor: '#1a1520', defaultFinish: 'silk' },
  { id: 'bottom-fantasy-skirt', name: 'Flowing Skirt', category: 'bottom', tags: ['fantasy'], physics: 'chain', defaultColor: '#4a3a6e', defaultFinish: 'silk' },
  // Outerwear
  { id: 'outer-jacket', name: 'Cropped Jacket', category: 'outerwear', defaultColor: '#3a3238', defaultFinish: 'leather' },
  { id: 'outer-cloak', name: 'Fantasy Cloak', category: 'outerwear', tags: ['fantasy'], physics: 'chain', defaultColor: '#2c4a6e', defaultFinish: 'silk' },
  { id: 'outer-shawl', name: 'Draped Shawl', category: 'outerwear', physics: 'sway', defaultColor: '#d4a574', defaultFinish: 'silk' },
  { id: 'outer-none', name: 'None', category: 'outerwear', defaultColor: '#000000' },
  // Footwear
  { id: 'feet-sneakers', name: 'Sneakers', category: 'footwear', defaultColor: '#f6ebe3', defaultFinish: 'matte' },
  { id: 'feet-boots', name: 'Ankle Boots', category: 'footwear', defaultColor: '#3a3238', defaultFinish: 'leather' },
  { id: 'feet-heels', name: 'Strappy Heels', category: 'footwear', defaultColor: '#c45c5c', defaultFinish: 'silk' },
  { id: 'feet-fantasy', name: 'Fantasy Boots', category: 'footwear', tags: ['fantasy'], defaultColor: '#8a6a2a', defaultFinish: 'metallic' },
  // Accessories
  { id: 'acc-glasses', name: 'Glasses', category: 'accessory', defaultColor: '#1a1520', defaultFinish: 'metallic' },
  { id: 'acc-circlet', name: 'Circlet', category: 'accessory', tags: ['fantasy'], defaultColor: '#e0c35a', defaultFinish: 'metallic' },
  { id: 'acc-bow', name: 'Ribbon Bow', category: 'accessory', defaultColor: '#c45c5c', defaultFinish: 'silk' },
  { id: 'acc-scarf', name: 'Scarf', category: 'accessory', physics: 'sway', defaultColor: '#5a7ec4', defaultFinish: 'silk' },
  { id: 'acc-earrings', name: 'Drop Earrings', category: 'accessory', defaultColor: '#e0c35a', defaultFinish: 'metallic' },
  { id: 'acc-none', name: 'None', category: 'accessory', defaultColor: '#000000' },
]);

/**
 * @param {string} category
 * @returns {WardrobeItem[]}
 */
export function itemsByCategory(category) {
  return WARDROBE_ITEMS.filter((i) => i.category === category);
}

/**
 * @param {string} id
 * @returns {WardrobeItem | undefined}
 */
export function getItem(id) {
  return WARDROBE_ITEMS.find((i) => i.id === id);
}

/**
 * @typedef {{
 *   hair: string,
 *   top: string,
 *   bottom: string,
 *   outerwear: string,
 *   footwear: string,
 *   accessory: string,
 *   colors: Record<string, string>,
 *   finishes: Record<string, string>,
 * }} Outfit
 */

/**
 * @returns {Outfit}
 */
export function defaultOutfit() {
  return {
    hair: 'hair-waves',
    top: 'top-sweater',
    bottom: 'bottom-pleated',
    outerwear: 'outer-none',
    footwear: 'feet-sneakers',
    accessory: 'acc-none',
    colors: {},
    finishes: {},
  };
}

/**
 * Default outfits per character personality.
 * @param {'clara'|'sera'|'lyra'} id
 * @returns {Outfit}
 */
export function starterOutfit(id) {
  // Locked to approved look-dev sheets (Clara / Sera / Lyra).
  if (id === 'clara') {
    return {
      hair: 'hair-ponytail',
      top: 'top-crop',
      bottom: 'bottom-pleated',
      outerwear: 'outer-none',
      footwear: 'feet-boots',
      accessory: 'acc-bow',
      colors: {
        hair: '#4a2a18',
        top: '#f0e4d4',
        bottom: '#1e2f55',
        outerwear: '#3a3238',
        footwear: '#6b4434',
        accessory: '#c45c3a',
      },
      finishes: { top: 'matte', bottom: 'matte', footwear: 'leather', accessory: 'silk' },
    };
  }
  if (id === 'sera') {
    return {
      hair: 'hair-bob',
      top: 'top-tunic',
      bottom: 'bottom-leggings',
      outerwear: 'outer-jacket',
      footwear: 'feet-fantasy',
      accessory: 'acc-earrings',
      colors: {
        hair: '#0e0c0d',
        top: '#6b2438',
        bottom: '#141214',
        outerwear: '#2a282c',
        footwear: '#2a2220',
        accessory: '#c8d0d8',
      },
      finishes: {
        top: 'silk',
        bottom: 'leather',
        outerwear: 'leather',
        footwear: 'leather',
        accessory: 'metallic',
      },
    };
  }
  return {
    hair: 'hair-waves',
    top: 'top-sundress',
    bottom: 'bottom-fantasy-skirt',
    outerwear: 'outer-shawl',
    footwear: 'feet-heels',
    accessory: 'acc-circlet',
    colors: {
      hair: '#d8d0c4',
      top: '#9cb08d',
      bottom: '#f2ece0',
      outerwear: '#b4a7d6',
      footwear: '#f0e8dc',
      accessory: '#c8d0d8',
    },
    finishes: {
      top: 'silk',
      bottom: 'silk',
      outerwear: 'silk',
      footwear: 'matte',
      accessory: 'metallic',
    },
  };
}

/**
 * Validate / normalize an outfit object.
 * @param {Partial<Outfit> | null | undefined} outfit
 * @returns {{ ok: boolean, outfit: Outfit, errors: string[] }}
 */
export function validateOutfit(outfit) {
  const errors = [];
  const base = defaultOutfit();
  const next = {
    hair: outfit?.hair ?? base.hair,
    top: outfit?.top ?? base.top,
    bottom: outfit?.bottom ?? base.bottom,
    outerwear: outfit?.outerwear ?? base.outerwear,
    footwear: outfit?.footwear ?? base.footwear,
    accessory: outfit?.accessory ?? base.accessory,
    colors: { ...(outfit?.colors ?? {}) },
    finishes: { ...(outfit?.finishes ?? {}) },
  };

  for (const cat of CATEGORIES) {
    const id = next[cat];
    const item = getItem(id);
    if (!item) {
      errors.push(`Unknown item for ${cat}: ${id}`);
      next[cat] = base[cat];
    } else if (item.category !== cat) {
      errors.push(`Item ${id} is not a ${cat}`);
      next[cat] = base[cat];
    }
  }

  for (const [k, finish] of Object.entries(next.finishes)) {
    if (!FINISHES.includes(finish)) {
      errors.push(`Invalid finish for ${k}: ${finish}`);
      delete next.finishes[k];
    }
  }

  // Dresses hide bottom visually but keep selection valid
  return { ok: errors.length === 0, outfit: next, errors };
}

/**
 * Coordinated random outfit.
 * @param {() => number} [rng] 0–1
 * @returns {Outfit}
 */
export function surpriseOutfit(rng = Math.random) {
  const pick = (arr) => arr[Math.floor(rng() * arr.length) % arr.length];
  const fantasy = rng() > 0.55;
  const byCat = (cat) => {
    const all = itemsByCategory(cat);
    const filtered = fantasy
      ? all.filter((i) => i.tags?.includes('fantasy') || i.id.endsWith('none') || cat === 'hair')
      : all.filter((i) => !i.tags?.includes('fantasy') || i.id.endsWith('none'));
    const pool = filtered.length ? filtered : all;
    return pick(pool);
  };

  const hair = byCat('hair');
  const top = byCat('top');
  const bottom = byCat('bottom');
  const outerwear = byCat('outerwear');
  const footwear = byCat('footwear');
  const accessory = byCat('accessory');

  const palette = fantasy ? COLOR_PALETTES.jewel : pick([COLOR_PALETTES.soft, COLOR_PALETTES.vivid, COLOR_PALETTES.neutrals]);
  const hairColor = pick(COLOR_PALETTES.hair);
  const accent = pick(palette);

  const outfit = {
    hair: hair.id,
    top: top.id,
    bottom: bottom.id,
    outerwear: outerwear.id,
    footwear: footwear.id,
    accessory: accessory.id,
    colors: {
      hair: hairColor,
      top: accent,
      bottom: pick(palette),
      outerwear: pick(palette),
      footwear: pick(COLOR_PALETTES.neutrals),
      accessory: pick(COLOR_PALETTES.jewel),
    },
    finishes: {
      top: pick(FINISHES),
      bottom: pick(['matte', 'silk']),
      outerwear: pick(FINISHES),
      footwear: pick(['matte', 'leather', 'metallic']),
      accessory: pick(['silk', 'metallic']),
    },
  };

  return validateOutfit(outfit).outfit;
}

/**
 * Whether the top is a full dress (suppresses separate bottom mesh).
 * @param {Outfit} outfit
 */
export function isDressOutfit(outfit) {
  const item = getItem(outfit.top);
  return Boolean(item?.tags?.includes('dress'));
}
