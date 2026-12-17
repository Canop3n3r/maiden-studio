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
