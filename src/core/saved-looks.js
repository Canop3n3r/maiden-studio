/**
 * Saved Looks — localStorage-backed custom look + pose presets (pure).
 */

import { validateOutfit } from './wardrobe-catalog.js';

export const SAVED_LOOKS_KEY = 'maiden-studio-saved-looks-v1';
export const MAX_SAVED_LOOKS = 12;

/**
 * @typedef {{
 *   id: string,
 *   name: string,
 *   characterId: string,
 *   outfit: object,
 *   pose: string,
 *   createdAt: number,
 * }} SavedLook
 */

/**
 * @param {unknown} raw
 * @returns {SavedLook[]}
 */
export function deserializeSavedLooks(raw) {
  if (!Array.isArray(raw)) return [];
  const out = [];
  for (const entry of raw) {
    if (!entry || typeof entry !== 'object') continue;
    /** @type {any} */
    const e = entry;
    if (typeof e.id !== 'string' || typeof e.name !== 'string') continue;
    if (!['clara', 'sera', 'lyra'].includes(e.characterId)) continue;
    const outfit = validateOutfit(e.outfit).outfit;
    out.push({
      id: e.id,
      name: String(e.name).slice(0, 40),
      characterId: e.characterId,
      outfit,
      pose: typeof e.pose === 'string' ? e.pose : 'relaxed',
      createdAt: typeof e.createdAt === 'number' ? e.createdAt : Date.now(),
    });
  }
  return out.slice(0, MAX_SAVED_LOOKS);
}

/**
 * @param {SavedLook[]} looks
 */
export function serializeSavedLooks(looks) {
  return JSON.stringify(deserializeSavedLooks(looks));
}

/**
 * @param {Omit<SavedLook, 'id'|'createdAt'> & { id?: string }} look
 * @param {SavedLook[]} existing
 */
export function addSavedLook(look, existing = []) {
  const list = deserializeSavedLooks(existing);
  const next = {
    id: look.id ?? `look-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
    name: look.name || 'Untitled Look',
    characterId: look.characterId,
    outfit: validateOutfit(look.outfit).outfit,
    pose: look.pose || 'relaxed',
    createdAt: Date.now(),
  };
  const filtered = list.filter((l) => l.id !== next.id);
  filtered.unshift(next);
  return filtered.slice(0, MAX_SAVED_LOOKS);
}

/**
 * @param {string} id
 * @param {SavedLook[]} existing
 */
export function deleteSavedLook(id, existing = []) {
  return deserializeSavedLooks(existing).filter((l) => l.id !== id);
}

/**
 * Tiny palette swatches for a saved look chip (hair / outfit / accent).
 * @param {object} outfit
 * @returns {[string, string, string]}
 */
export function lookSwatchColors(outfit) {
  const colors = outfit?.colors ?? {};
  return [
    colors.hair || '#6b4a3a',
    colors.top || colors.outfit || '#c45c5c',
    colors.bottom || colors.accessory || '#e8b878',
  ];
}

/**
 * Encode a look as a compact shareable code (base64 JSON).
 * @param {{ name?: string, characterId: string, outfit: object, pose?: string }} look
 */
export function encodeLookCode(look) {
  const payload = {
    v: 1,
    name: look.name || 'Shared Look',
    characterId: look.characterId,
    outfit: validateOutfit(look.outfit).outfit,
    pose: look.pose || 'relaxed',
  };
  const json = JSON.stringify(payload);
  if (typeof btoa === 'function') {
    return `maiden1:${btoa(unescape(encodeURIComponent(json)))}`;
  }
  return `maiden1:${Buffer.from(json, 'utf8').toString('base64')}`;
}

/**
 * Decode a look code back into a SavedLook-shaped object (no id yet).
 * @param {string} code
 * @returns {{ name: string, characterId: string, outfit: object, pose: string } | null}
 */
export function decodeLookCode(code) {
  if (!code || typeof code !== 'string') return null;
  const raw = code.trim();
  const body = raw.startsWith('maiden1:') ? raw.slice('maiden1:'.length) : raw;
  try {
    const json =
      typeof atob === 'function'
        ? decodeURIComponent(escape(atob(body)))
        : Buffer.from(body, 'base64').toString('utf8');
    const data = JSON.parse(json);
    if (!data || !['clara', 'sera', 'lyra'].includes(data.characterId)) return null;
    return {
      name: String(data.name || 'Imported Look').slice(0, 40),
      characterId: data.characterId,
      outfit: validateOutfit(data.outfit).outfit,
      pose: typeof data.pose === 'string' ? data.pose : 'relaxed',
    };
  } catch {
    return null;
  }
}

/**
 * @param {Pick<Storage, 'getItem'|'setItem'>} storage
 */
export function createSavedLooksStore(storage) {
  return {
    load() {
      try {
        const raw = storage.getItem(SAVED_LOOKS_KEY);
        if (!raw) return [];
        return deserializeSavedLooks(JSON.parse(raw));
      } catch {
        return [];
      }
    },
    save(looks) {
      storage.setItem(SAVED_LOOKS_KEY, serializeSavedLooks(looks));
    },
    add(look) {
      const next = addSavedLook(look, this.load());
      this.save(next);
      return next;
    },
    remove(id) {
      const next = deleteSavedLook(id, this.load());
      this.save(next);
      return next;
    },
  };
}
