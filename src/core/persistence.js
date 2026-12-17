/**
 * Serialization for per-character wardrobe & mood (localStorage-ready).
 */

import { starterOutfit, validateOutfit } from './wardrobe-catalog.js';
import { clampMood } from './mood.js';

export const STORAGE_KEY = 'maiden-studio-v3-sprint';
export const SCHEMA_VERSION = 4;

export const CHARACTER_IDS = Object.freeze(['clara', 'sera', 'lyra']);

const BACKDROP_IDS = Object.freeze([
  'warm-sunset',
  'starlight',
  'pastel-dressing',
  'portrait',
]);

/**
 * @typedef {{
 *   version: number,
 *   activeCharacter: string,
 *   backdrop: string,
 *   characters: Record<string, { mood: number, outfit: object }>,
 * }} SaveData
 */

/**
 * @returns {SaveData}
 */
export function createDefaultSave() {
  const characters = {};
  for (const id of CHARACTER_IDS) {
    characters[id] = {
      mood: 50,
      outfit: starterOutfit(id),
    };
  }
  return {
    version: SCHEMA_VERSION,
    activeCharacter: 'clara',
    backdrop: 'portrait',
    characters,
  };
}

/**
 * @param {unknown} raw
 * @returns {{ ok: boolean, data: SaveData, errors: string[] }}
 */
export function deserializeSave(raw) {
  const errors = [];
  const defaults = createDefaultSave();

  if (!raw || typeof raw !== 'object') {
    return { ok: false, data: defaults, errors: ['Invalid save payload'] };
  }

  /** @type {any} */
  const obj = raw;
  const data = createDefaultSave();

  if (typeof obj.version === 'number' && obj.version !== SCHEMA_VERSION) {
    errors.push(`Unknown schema version ${obj.version}; migrating to ${SCHEMA_VERSION}`);
  }

  if (CHARACTER_IDS.includes(obj.activeCharacter)) {
    data.activeCharacter = obj.activeCharacter;
  } else if (obj.activeCharacter) {
    errors.push(`Unknown character ${obj.activeCharacter}`);
  }

  // Migrate old backdrop ids
  const backdropMap = {
    'warm-loft': 'warm-sunset',
    moonlit: 'starlight',
    cyclorama: 'portrait',
  };
  const rawBackdrop = backdropMap[obj.backdrop] ?? obj.backdrop;
  if (BACKDROP_IDS.includes(rawBackdrop)) {
    data.backdrop = rawBackdrop;
  }

  if (obj.characters && typeof obj.characters === 'object') {
    for (const id of CHARACTER_IDS) {
      const entry = obj.characters[id];
      if (!entry || typeof entry !== 'object') continue;
      const mood = typeof entry.mood === 'number' ? clampMood(entry.mood) : 50;
      const validated = validateOutfit(entry.outfit);
      if (!validated.ok) errors.push(...validated.errors.map((e) => `${id}: ${e}`));
      data.characters[id] = { mood, outfit: validated.outfit };
    }
  }

  return { ok: errors.length === 0, data, errors };
}

/**
 * @param {SaveData} data
 * @returns {string}
 */
export function serializeSave(data) {
  const normalized = deserializeSave(data).data;
  return JSON.stringify(normalized);
}

/**
 * @param {Pick<Storage, 'getItem'|'setItem'|'removeItem'>} storage
 */
export function createPersistence(storage) {
  return {
    load() {
      try {
        const raw = storage.getItem(STORAGE_KEY) ?? storage.getItem('maiden-studio-v2-vrm');
        if (!raw) return createDefaultSave();
        return deserializeSave(JSON.parse(raw)).data;
      } catch {
        return createDefaultSave();
      }
    },
    save(data) {
      storage.setItem(STORAGE_KEY, serializeSave(data));
    },
    clear() {
      storage.removeItem(STORAGE_KEY);
    },
  };
}
