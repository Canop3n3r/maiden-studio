/**
 * Wardrobe catalog, presets & validation (pure data).
 */

import { normalizeCheekAccent } from './cheek-accents.js';

export const CATEGORIES = Object.freeze([
  'hair',
  'top',
  'bottom',
  'outerwear',
  'footwear',
  'accessory',
]);

/** Live recolor channels shown in the Look tab. */
export const RECOLOR_CHANNELS = Object.freeze([
  { id: 'hair', label: 'Hair' },
  { id: 'eyes', label: 'Eyes' },
  { id: 'top', label: 'Outfit' },
  { id: 'bottom', label: 'Accent' },
  { id: 'accessory', label: 'Accessory' },
]);

export const FINISHES = Object.freeze(['matte', 'silk', 'leather', 'metallic']);

/** Multi-slot accessory layering (Look tab). */
export const ACCESSORY_SLOTS = Object.freeze([
  {
    id: 'head',
    label: 'Head',
    items: Object.freeze([
      'acc-none',
      'acc-bow',
      'acc-side-ribbon',
      'acc-circlet',
      'acc-cat-ears',
      'acc-plush-ears',
      'acc-halo',
      'acc-filigree-halo',
    ]),
  },
  {
    id: 'face',
    label: 'Face & Neck',
    items: Object.freeze([
      'acc-none',
      'acc-wire-glasses',
      'acc-glasses',
      'acc-choker',
      'acc-pearl-necklace',
    ]),
  },
  {
    id: 'back',
    label: 'Back',
    items: Object.freeze(['acc-none', 'acc-capelet', 'acc-wings']),
  },
  {
    id: 'shoulders',
    label: 'Aura / Orbit',
    items: Object.freeze(['acc-none', 'acc-orbit-stars', 'acc-star-lantern']),
  },
  {
    id: 'hips',
    label: 'Hips / Waist',
    items: Object.freeze(['acc-none', 'acc-back-bow']),
  },
  {
    id: 'hand',
    label: 'Hand',
    items: Object.freeze(['acc-none', 'acc-wand']),
  },
]);

const SLOT_IDS = ACCESSORY_SLOTS.map((s) => s.id);

/**
 * @returns {Record<string, string>}
 */
export function emptyAccessorySlots() {
  return {
    head: 'acc-none',
    face: 'acc-none',
    back: 'acc-none',
    shoulders: 'acc-none',
    hips: 'acc-none',
    hand: 'acc-none',
  };
}

/**
 * Map a legacy single accessory id into multi-slot form.
 * @param {string} accessoryId
 * @returns {Record<string, string>}
 */
export function slotsFromAccessoryId(accessoryId) {
  const slots = emptyAccessorySlots();
  if (!accessoryId || accessoryId === 'acc-none') return slots;
  for (const slot of ACCESSORY_SLOTS) {
    if (slot.items.includes(accessoryId)) {
      slots[slot.id] = accessoryId;
      return slots;
    }
  }
  // Orphans park in the closest slot for visibility
  if (accessoryId === 'acc-earrings') slots.head = accessoryId;
  else if (accessoryId === 'acc-scarf') slots.face = accessoryId;
  else if (accessoryId === 'acc-shawl' || accessoryId === 'acc-pearl-necklace') {
    slots.face = 'acc-pearl-necklace';
  } else if (accessoryId === 'acc-sash' || accessoryId === 'acc-back-bow') {
    slots.hips = 'acc-back-bow';
  } else if (accessoryId === 'acc-orbit-stars') slots.shoulders = accessoryId;
  else slots.head = accessoryId;
  return slots;
}

/**
 * Primary accessory id for color/finish (first non-none slot).
 * @param {Record<string, string> | null | undefined} accessories
 */
export function primaryAccessoryId(accessories) {
  if (!accessories) return 'acc-none';
  for (const id of SLOT_IDS) {
    const v = accessories[id];
    if (v && v !== 'acc-none') return v;
  }
  return 'acc-none';
}

/**
 * Toggle or set one accessory slot. Passing the same id clears the slot.
 * @param {Record<string, string>} accessories
 * @param {string} slot
 * @param {string} itemId
 */
export function setAccessorySlot(accessories, slot, itemId) {
  const next = { ...emptyAccessorySlots(), ...accessories };
  if (!SLOT_IDS.includes(slot)) return next;
  const allowed = ACCESSORY_SLOTS.find((s) => s.id === slot)?.items ?? [];
  if (itemId !== 'acc-none' && !allowed.includes(itemId) && !getItem(itemId)) {
    return next;
  }
  next[slot] = next[slot] === itemId ? 'acc-none' : itemId;
  return next;
}

/**
 * Randomize each accessory slot (including chance of empty).
 * @param {() => number} [rng]
 */
export function randomizeAccessorySlots(rng = Math.random) {
  const slots = emptyAccessorySlots();
  for (const slot of ACCESSORY_SLOTS) {
    const pool = slot.items;
    slots[slot.id] = pool[Math.floor(rng() * pool.length) % pool.length];
  }
  return slots;
}

export const COLOR_PALETTES = Object.freeze({
  soft: ['#f2d6c9', '#e8b4a0', '#d4a574', '#c4785a', '#9a6b58'],
  jewel: ['#2c4a6e', '#3d5c4a', '#6b3a5a', '#8a6a2a', '#4a3a6e'],
  neutrals: ['#1a1520', '#3a3238', '#6e6360', '#cfc4bb', '#f6ebe3'],
  vivid: ['#c45c5c', '#d4894a', '#e0c35a', '#5a9e7a', '#5a7ec4'],
  hair: [
    '#1a1210',
    '#3d2317',
    '#4a2a18',
    '#6b3a1f',
    '#b08968',
    '#d4c4a8',
    '#e8e0f0',
    '#c8b8e8',
    '#8b4a6b',
    '#2a3a5a',
  ],
  hairHighlight: [
    '#c8b8e8', // lavender
    '#d4a574', // rose-gold
    '#7ec8e8', // cyan
    '#d8e0e8', // silver
    '#f0c0d0', // soft rose
    '#e8e0a0', // warm champagne
  ],
  eyes: [
    '#8a6a3a',
    '#2f8a5a',
    '#6a68c8',
    '#3a6aaa',
    '#c45c3a',
    '#4a3a2a',
    '#2a8aaa',
    '#a86898',
  ],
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
  // Hair (style labels — color handled by recolor)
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
  // Accessories (bone-mounted)
  { id: 'acc-none', name: 'None', category: 'accessory', defaultColor: '#000000' },
  { id: 'acc-bow', name: 'Hair Ribbon', category: 'accessory', defaultColor: '#c45c5c', defaultFinish: 'silk' },
  { id: 'acc-circlet', name: 'Silver Circlet', category: 'accessory', tags: ['fantasy'], defaultColor: '#e0c35a', defaultFinish: 'metallic' },
  { id: 'acc-cat-ears', name: 'Cat Ears', category: 'accessory', defaultColor: '#2a1a18', defaultFinish: 'matte' },
  { id: 'acc-glasses', name: 'Round Glasses', category: 'accessory', defaultColor: '#1a1520', defaultFinish: 'metallic' },
  {
    id: 'acc-wire-glasses',
    name: 'Wire-Frame Round Glasses',
    category: 'accessory',
    defaultColor: '#d4a574',
    defaultFinish: 'metallic',
  },
  {
    id: 'acc-side-ribbon',
    name: 'Side Silk Hair Ribbon',
    category: 'accessory',
    defaultColor: '#c45c7a',
    defaultFinish: 'silk',
  },
  { id: 'acc-choker', name: 'Gem Choker', category: 'accessory', defaultColor: '#c8d0d8', defaultFinish: 'metallic' },
  { id: 'acc-halo', name: 'Floating Halo', category: 'accessory', tags: ['fantasy'], defaultColor: '#ffe8a0', defaultFinish: 'metallic' },
  { id: 'acc-wings', name: 'Fairy Wings', category: 'accessory', tags: ['fantasy'], defaultColor: '#e8e0f8', defaultFinish: 'silk' },
  { id: 'acc-wand', name: 'Star Wand', category: 'accessory', tags: ['fantasy'], defaultColor: '#e0c35a', defaultFinish: 'metallic' },
  { id: 'acc-capelet', name: 'Capelet', category: 'accessory', tags: ['fantasy'], physics: 'sway', defaultColor: '#6b3a5a', defaultFinish: 'silk' },
  {
    id: 'acc-pearl-necklace',
    name: 'Pearl & Crystal Necklace',
    category: 'accessory',
    tags: ['fantasy'],
    defaultColor: '#e8d8f0',
    defaultFinish: 'metallic',
  },
  {
    id: 'acc-back-bow',
    name: 'Back Silk Bow',
    category: 'accessory',
    tags: ['fantasy'],
    defaultColor: '#c45c7a',
    defaultFinish: 'silk',
  },
  {
    id: 'acc-orbit-stars',
    name: 'Orbiting Star Charms',
    category: 'accessory',
    tags: ['fantasy'],
    defaultColor: '#ffe8a0',
    defaultFinish: 'metallic',
  },
  {
    id: 'acc-filigree-halo',
    name: 'Celestial Filigree Halo',
    category: 'accessory',
    tags: ['fantasy'],
    defaultColor: '#e0c35a',
    defaultFinish: 'metallic',
  },
  {
    id: 'acc-plush-ears',
    name: 'Plush Ribbon Ears',
    category: 'accessory',
    defaultColor: '#c45c7a',
    defaultFinish: 'silk',
  },
  {
    id: 'acc-star-lantern',
    name: 'Starlight Lantern Familiar',
    category: 'accessory',
    tags: ['fantasy'],
    defaultColor: '#ffe8a0',
    defaultFinish: 'metallic',
  },
  { id: 'acc-scarf', name: 'Scarf', category: 'accessory', physics: 'sway', defaultColor: '#5a7ec4', defaultFinish: 'silk' },
  { id: 'acc-earrings', name: 'Drop Earrings', category: 'accessory', defaultColor: '#e0c35a', defaultFinish: 'metallic' },
]);

/**
 * One-tap wardrobe presets per character (palette + accessory).
 * @type {Record<string, { id: string, name: string, outfit: Partial<import('./wardrobe-catalog.js').Outfit> & { blush?: number } }[]>}
 */
export const WARDROBE_PRESETS = Object.freeze({
  clara: [
    {
      id: 'signature',
      name: 'Signature',
      outfit: {
        hair: 'hair-ponytail',
        top: 'top-crop',
        bottom: 'bottom-pleated',
        outerwear: 'outer-none',
        footwear: 'feet-boots',
        // Clean face close-up by default — ribbon is optional via Look tab
        accessory: 'acc-none',
        blush: 0.22,
        colors: {
          hair: '#4a2a18',
          eyes: '#8a6a3a',
          top: '#f0e4d4',
          bottom: '#1e2f55',
          footwear: '#6b4434',
          accessory: '#c45c3a',
        },
      },
    },
    {
      id: 'cozy',
      name: 'Cozy Casual',
      outfit: {
        hair: 'hair-waves',
        top: 'top-sweater',
        bottom: 'bottom-jeans',
        outerwear: 'outer-none',
        footwear: 'feet-sneakers',
        accessory: 'acc-glasses',
        blush: 0.18,
        colors: {
          hair: '#6b3a1f',
          eyes: '#8a6a3a',
          top: '#c4785a',
          bottom: '#2a3a5a',
          footwear: '#f6ebe3',
          accessory: '#3a3238',
        },
      },
    },
    {
      id: 'fantasy',
      name: 'Fantasy',
      outfit: {
        hair: 'hair-braid-crown',
        top: 'top-corset-gown',
        bottom: 'bottom-fantasy-skirt',
        outerwear: 'outer-cloak',
        footwear: 'feet-fantasy',
        accessory: 'acc-circlet',
        blush: 0.28,
        colors: {
          hair: '#b08968',
          eyes: '#c45c3a',
          top: '#6b3a5a',
          bottom: '#4a3a6e',
          outerwear: '#2c4a6e',
          footwear: '#8a6a2a',
          accessory: '#e0c35a',
        },
      },
    },
    {
      id: 'evening',
      name: 'Evening',
      outfit: {
        hair: 'hair-waves',
        top: 'top-sundress',
        bottom: 'bottom-pleated',
        outerwear: 'outer-shawl',
        footwear: 'feet-heels',
        accessory: 'acc-bow',
        blush: 0.35,
        colors: {
          hair: '#3d2317',
          eyes: '#8a6a3a',
          top: '#e8b4a0',
          bottom: '#1e2f55',
          outerwear: '#d4a574',
          footwear: '#c45c5c',
          accessory: '#c45c3a',
        },
      },
    },
  ],
  sera: [
    {
      id: 'signature',
      name: 'Signature',
      outfit: {
        hair: 'hair-bob',
        top: 'top-tunic',
        bottom: 'bottom-leggings',
        outerwear: 'outer-jacket',
        footwear: 'feet-fantasy',
        accessory: 'acc-earrings',
        blush: 0.1,
        colors: {
          hair: '#0e0c0d',
          eyes: '#2f8a5a',
          top: '#6b2438',
          bottom: '#141214',
          outerwear: '#2a282c',
          footwear: '#2a2220',
          accessory: '#c8d0d8',
        },
      },
    },
    {
      id: 'cozy',
      name: 'Cozy Casual',
      outfit: {
        hair: 'hair-bob',
        top: 'top-sweater',
        bottom: 'bottom-jeans',
        outerwear: 'outer-none',
        footwear: 'feet-boots',
        accessory: 'acc-glasses',
        blush: 0.08,
        colors: {
          hair: '#1a1210',
          eyes: '#2f8a5a',
          top: '#3a3238',
          bottom: '#1a1520',
          footwear: '#2a2220',
          accessory: '#1a1520',
        },
      },
    },
    {
      id: 'fantasy',
      name: 'Fantasy',
      outfit: {
        hair: 'hair-ponytail',
        top: 'top-corset-gown',
        bottom: 'bottom-fantasy-skirt',
        outerwear: 'outer-cloak',
        footwear: 'feet-fantasy',
        accessory: 'acc-choker',
        blush: 0.15,
        colors: {
          hair: '#0e0c0d',
          eyes: '#2a8aaa',
          top: '#3d5c4a',
          bottom: '#141214',
          outerwear: '#2c4a6e',
          footwear: '#8a6a2a',
          accessory: '#c8d0d8',
        },
      },
    },
    {
      id: 'evening',
      name: 'Evening',
      outfit: {
        hair: 'hair-bob',
        top: 'top-crop',
        bottom: 'bottom-leggings',
        outerwear: 'outer-jacket',
        footwear: 'feet-heels',
        accessory: 'acc-capelet',
        blush: 0.18,
        colors: {
          hair: '#0e0c0d',
          eyes: '#2f8a5a',
          top: '#6b2438',
          bottom: '#141214',
          outerwear: '#1a1520',
          footwear: '#6b2438',
          accessory: '#6b2438',
        },
      },
    },
  ],
  lyra: [
    {
      id: 'signature',
      name: 'Signature',
      outfit: {
        hair: 'hair-waves',
        top: 'top-sundress',
        bottom: 'bottom-fantasy-skirt',
        outerwear: 'outer-shawl',
        footwear: 'feet-heels',
        accessory: 'acc-circlet',
        blush: 0.5,
        colors: {
          hair: '#f4f0fa',
          eyes: '#7a72d8',
          top: '#d4c4f0',
          bottom: '#f4ecf8',
          outerwear: '#b8a8e8',
          footwear: '#e8e0f4',
          accessory: '#e0c35a',
        },
      },
    },
    {
      id: 'cozy',
      name: 'Cozy Casual',
      outfit: {
        hair: 'hair-waves',
        top: 'top-sweater',
        bottom: 'bottom-pleated',
        outerwear: 'outer-none',
        footwear: 'feet-sneakers',
        accessory: 'acc-bow',
        blush: 0.4,
        colors: {
          hair: '#d4c4a8',
          eyes: '#6a68c8',
          top: '#f2d6c9',
          bottom: '#b4a7d6',
          footwear: '#f6ebe3',
          accessory: '#b4a7d6',
        },
      },
    },
    {
      id: 'fantasy',
      name: 'Fantasy',
      outfit: {
        hair: 'hair-braid-crown',
        top: 'top-corset-gown',
        bottom: 'bottom-fantasy-skirt',
        outerwear: 'outer-cloak',
        footwear: 'feet-fantasy',
        accessory: 'acc-wings',
        blush: 0.55,
        colors: {
          hair: '#e8e0f0',
          eyes: '#a86898',
          top: '#6b3a5a',
          bottom: '#4a3a6e',
          outerwear: '#4a3a6e',
          footwear: '#e0c35a',
          accessory: '#e8e0f8',
        },
      },
    },
    {
      id: 'evening',
      name: 'Evening',
      outfit: {
        hair: 'hair-waves',
        top: 'top-sundress',
        bottom: 'bottom-fantasy-skirt',
        outerwear: 'outer-shawl',
        footwear: 'feet-heels',
        accessory: 'acc-choker',
        blush: 0.48,
        colors: {
          hair: '#c8b8e8',
          eyes: '#6a68c8',
          top: '#9cb08d',
          bottom: '#f2ece0',
          outerwear: '#b4a7d6',
          footwear: '#e098a8',
          accessory: '#c8d0d8',
        },
      },
    },
  ],
});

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
 * @param {string} characterId
 */
export function presetsForCharacter(characterId) {
  return WARDROBE_PRESETS[characterId] ?? WARDROBE_PRESETS.clara;
}

/**
 * @typedef {{
 *   hair: string,
 *   top: string,
 *   bottom: string,
 *   outerwear: string,
 *   footwear: string,
 *   accessory: string,
 *   accessories: Record<string, string>,
 *   colors: Record<string, string>,
 *   finishes: Record<string, string>,
 *   blush?: number,
 *   hairSheen?: number,
 *   fabricShimmer?: boolean,
 *   cheekAccent?: string,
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
    accessories: emptyAccessorySlots(),
    colors: {},
    finishes: {},
    blush: 0.2,
    hairSheen: 0.45,
    fabricShimmer: false,
    eyeSparkle: 0.35,
    cheekAccent: 'none',
    hairHighlight: null,
    hairHighlightIntensity: 0,
  };
}

/**
 * @param {'clara'|'sera'|'lyra'} id
 * @returns {Outfit}
 */
export function starterOutfit(id) {
  const presets = presetsForCharacter(id);
  const sig = presets.find((p) => p.id === 'signature') ?? presets[0];
  return validateOutfit({ ...defaultOutfit(), ...sig.outfit, colors: { ...sig.outfit.colors }, finishes: {} }).outfit;
}

/**
 * Apply a named preset onto a full outfit.
 * @param {string} characterId
 * @param {string} presetId
 */
export function applyWardrobePreset(characterId, presetId) {
  const preset = presetsForCharacter(characterId).find((p) => p.id === presetId);
  if (!preset) return starterOutfit(characterId);
  return validateOutfit({
    ...defaultOutfit(),
    ...preset.outfit,
    colors: { ...(preset.outfit.colors ?? {}) },
    finishes: { ...(preset.outfit.finishes ?? {}) },
    blush: preset.outfit.blush,
  }).outfit;
}

/**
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
    accessories: { ...emptyAccessorySlots(), ...(outfit?.accessories ?? {}) },
    colors: { ...(outfit?.colors ?? {}) },
    finishes: { ...(outfit?.finishes ?? {}) },
    blush: typeof outfit?.blush === 'number' ? Math.min(1, Math.max(0, outfit.blush)) : base.blush,
    hairSheen:
      typeof outfit?.hairSheen === 'number'
        ? Math.min(1, Math.max(0, outfit.hairSheen))
        : base.hairSheen,
    fabricShimmer: Boolean(outfit?.fabricShimmer ?? base.fabricShimmer),
    eyeSparkle:
      typeof outfit?.eyeSparkle === 'number'
        ? Math.min(1, Math.max(0, outfit.eyeSparkle))
        : base.eyeSparkle,
    cheekAccent: normalizeCheekAccent(outfit?.cheekAccent),
    hairHighlight:
      typeof outfit?.hairHighlight === 'string' && /^#?[0-9a-fA-F]{6}$/.test(outfit.hairHighlight)
        ? outfit.hairHighlight.startsWith('#')
          ? outfit.hairHighlight
          : `#${outfit.hairHighlight}`
        : null,
    hairHighlightIntensity:
      typeof outfit?.hairHighlightIntensity === 'number'
        ? Math.min(1, Math.max(0, outfit.hairHighlightIntensity))
        : base.hairHighlightIntensity,
  };

  // Migrate legacy single accessory → multi-slot when slots are all empty
  const slotsEmpty = SLOT_IDS.every((s) => !next.accessories[s] || next.accessories[s] === 'acc-none');
  if (slotsEmpty && next.accessory && next.accessory !== 'acc-none') {
    next.accessories = slotsFromAccessoryId(next.accessory);
  }

  // Migrate UFO shawl/sash IDs → pearl necklace / back bow
  if (next.accessory === 'acc-shawl') next.accessory = 'acc-pearl-necklace';
  if (next.accessory === 'acc-sash') next.accessory = 'acc-back-bow';
  if (next.accessories.shoulders === 'acc-shawl') {
    next.accessories.face =
      next.accessories.face === 'acc-none' ? 'acc-pearl-necklace' : next.accessories.face;
    next.accessories.shoulders = 'acc-none';
  }
  if (next.accessories.face === 'acc-shawl') next.accessories.face = 'acc-pearl-necklace';
  if (next.accessories.hips === 'acc-sash') next.accessories.hips = 'acc-back-bow';

  for (const slot of ACCESSORY_SLOTS) {
    let id = next.accessories[slot.id] ?? 'acc-none';
    if (!id) id = 'acc-none';
    if (id === 'acc-shawl') id = 'acc-pearl-necklace';
    if (id === 'acc-sash') id = 'acc-back-bow';
    const item = getItem(id);
    if (!item || item.category !== 'accessory') {
      errors.push(`Unknown accessory for slot ${slot.id}: ${id}`);
      next.accessories[slot.id] = 'acc-none';
    } else if (id !== 'acc-none' && !slot.items.includes(id) && id !== 'acc-earrings' && id !== 'acc-scarf') {
      // Allow listed slot items; orphans already mapped above
      if (!slot.items.includes(id)) {
        // Keep if it's a known accessory (legacy) but prefer clearing unknown
        next.accessories[slot.id] = id;
      }
    } else {
      next.accessories[slot.id] = id;
    }
  }

  next.accessory = primaryAccessoryId(next.accessories);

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

  return { ok: errors.length === 0, outfit: next, errors };
}

/**
 * @param {() => number} [rng]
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
  const accessories = randomizeAccessorySlots(rng);

  const palette = fantasy
    ? COLOR_PALETTES.jewel
    : pick([COLOR_PALETTES.soft, COLOR_PALETTES.vivid, COLOR_PALETTES.neutrals]);
  const hairColor = pick(COLOR_PALETTES.hair);
  const accent = pick(palette);

  const outfit = {
    hair: hair.id,
    top: top.id,
    bottom: bottom.id,
    outerwear: outerwear.id,
    footwear: footwear.id,
    accessory: primaryAccessoryId(accessories),
    accessories,
    blush: 0.15 + rng() * 0.45,
    colors: {
      hair: hairColor,
      eyes: pick(COLOR_PALETTES.eyes),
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
 * Randomize Look — keep clothing, reshuffle accessory slots + blush tint.
 * @param {Outfit} outfit
 * @param {() => number} [rng]
 */
export function randomizeLook(outfit, rng = Math.random) {
  const accessories = randomizeAccessorySlots(rng);
  return validateOutfit({
    ...outfit,
    accessories,
    accessory: primaryAccessoryId(accessories),
    blush: 0.12 + rng() * 0.5,
    colors: {
      ...outfit.colors,
      accessory: pickColor(rng),
    },
  }).outfit;
}

/**
 * Clear every accessory slot.
 * @param {Outfit} outfit
 */
export function clearAllAccessories(outfit) {
  const accessories = emptyAccessorySlots();
  return validateOutfit({
    ...outfit,
    accessories,
    accessory: 'acc-none',
  }).outfit;
}

function pickColor(rng) {
  const palette = [...COLOR_PALETTES.jewel, ...COLOR_PALETTES.vivid];
  return palette[Math.floor(rng() * palette.length) % palette.length];
}

/**
 * @param {Outfit} outfit
 */
export function isDressOutfit(outfit) {
  const item = getItem(outfit.top);
  return Boolean(item?.tags?.includes('dress'));
}
