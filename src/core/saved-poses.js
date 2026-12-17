/**
 * Custom saved poses — limb offsets + fine-tune + expression (localStorage).
 */

import { validateFineTune, createFineTune } from './emotes.js';

export const SAVED_POSES_KEY = 'maiden-studio-saved-poses-v1';
export const MAX_SAVED_POSES = 12;

/**
 * @typedef {{
 *   id: string,
 *   name: string,
 *   characterId: string,
 *   limbOffsets: Record<string, { dx: number, dy: number, dz: number, side?: string }>,
 *   fineTune: object,
 *   expression: string,
 *   pose: string,
 *   createdAt: number,
 * }} SavedPose
 */

/**
 * @param {unknown} raw
 * @returns {SavedPose[]}
 */
export function deserializeSavedPoses(raw) {
  if (!Array.isArray(raw)) return [];
  const out = [];
  for (const entry of raw) {
    if (!entry || typeof entry !== 'object') continue;
    /** @type {any} */
    const e = entry;
    if (typeof e.id !== 'string' || typeof e.name !== 'string') continue;
    if (!['clara', 'sera', 'lyra'].includes(e.characterId)) continue;
    out.push({
      id: e.id,
      name: String(e.name).slice(0, 40),
      characterId: e.characterId,
      limbOffsets: e.limbOffsets && typeof e.limbOffsets === 'object' ? { ...e.limbOffsets } : {},
      fineTune: validateFineTune(e.fineTune),
      expression: typeof e.expression === 'string' ? e.expression : 'neutral',
      pose: typeof e.pose === 'string' ? e.pose : 'relaxed',
      createdAt: typeof e.createdAt === 'number' ? e.createdAt : Date.now(),
    });
  }
  return out.slice(0, MAX_SAVED_POSES);
}

/**
 * @param {SavedPose[]} poses
 */
export function serializeSavedPoses(poses) {
  return JSON.stringify(deserializeSavedPoses(poses));
}

/**
 * @param {Omit<SavedPose, 'id'|'createdAt'> & { id?: string }} pose
 * @param {SavedPose[]} existing
 */
export function addSavedPose(pose, existing = []) {
  const list = deserializeSavedPoses(existing);
  const next = {
    id: pose.id ?? `pose-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
    name: pose.name || 'Untitled Pose',
    characterId: pose.characterId,
    limbOffsets: pose.limbOffsets ? { ...pose.limbOffsets } : {},
    fineTune: validateFineTune(pose.fineTune ?? createFineTune()),
    expression: pose.expression || 'neutral',
    pose: pose.pose || 'relaxed',
    createdAt: Date.now(),
  };
  const filtered = list.filter((p) => p.id !== next.id);
  filtered.unshift(next);
  return filtered.slice(0, MAX_SAVED_POSES);
}

/**
 * @param {string} id
 * @param {SavedPose[]} existing
 */
export function deleteSavedPose(id, existing = []) {
  return deserializeSavedPoses(existing).filter((p) => p.id !== id);
}

/**
 * @param {Pick<Storage, 'getItem'|'setItem'>} storage
 */
export function createSavedPosesStore(storage) {
  return {
    load() {
      try {
        const raw = storage.getItem(SAVED_POSES_KEY);
        if (!raw) return [];
        return deserializeSavedPoses(JSON.parse(raw));
      } catch {
        return [];
      }
    },
    save(poses) {
      storage.setItem(SAVED_POSES_KEY, serializeSavedPoses(poses));
    },
    add(pose) {
      const next = addSavedPose(pose, this.load());
      this.save(next);
      return next;
    },
    remove(id) {
      const next = deleteSavedPose(id, this.load());
      this.save(next);
      return next;
    },
  };
}
