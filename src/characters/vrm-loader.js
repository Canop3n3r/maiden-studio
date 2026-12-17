import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { VRMLoaderPlugin, VRMUtils } from '@pixiv/three-vrm';

const BASE = import.meta.env.BASE_URL || '/';

/** @type {Record<string, string>} */
export const VRM_PATHS = {
  clara: `${BASE}models/AvatarSample_A.vrm`,
  sera: `${BASE}models/AvatarSample_B.vrm`,
  lyra: `${BASE}models/HairSample_Female_CC0.vrm`,
};

/** In-memory cache so cast switches are instant after first load. */
/** @type {Map<string, import('@pixiv/three-vrm').VRM>} */
const vrmCache = new Map();

/**
 * @param {string} id
 */
export function getCachedVRM(id) {
  return vrmCache.get(id) ?? null;
}

/**
 * Load a VRM avatar (bundled under public/models).
 * @param {string} url
 * @param {(ratio: number) => void} [onProgress]
 */
export function loadVRM(url, onProgress) {
  return new Promise((resolve, reject) => {
    const loader = new GLTFLoader();
    loader.register((parser) => new VRMLoaderPlugin(parser));

    loader.load(
      url,
      (gltf) => {
        /** @type {import('@pixiv/three-vrm').VRM} */
        const vrm = gltf.userData.vrm;
        if (!vrm) {
          reject(new Error(`No VRM data in ${url}`));
          return;
        }

        VRMUtils.rotateVRM0(vrm);

        try {
          VRMUtils.removeUnnecessaryVertices(vrm.scene);
        } catch {
          /* optional */
        }
        try {
          VRMUtils.combineSkeletons(vrm.scene);
        } catch {
          /* optional */
        }

        vrm.scene.traverse((obj) => {
          obj.frustumCulled = false;
          if (obj.isMesh) {
            obj.castShadow = true;
            obj.receiveShadow = true;
          }
        });

        resolve({ vrm, gltf });
      },
      (evt) => {
        if (!onProgress) return;
        if (evt.total > 0) onProgress(evt.loaded / evt.total);
        else onProgress(Math.min(0.92, (evt.loaded || 0) / 12e6));
      },
      (err) => reject(err),
    );
  });
}

/**
 * Load (or return cached) VRM for a cast member.
 * @param {string} id
 * @param {(ratio: number) => void} [onProgress]
 */
export async function loadCastVRM(id, onProgress) {
  const cached = vrmCache.get(id);
  if (cached) {
    onProgress?.(1);
    return cached;
  }
  const url = VRM_PATHS[id];
  if (!url) throw new Error(`Unknown cast id ${id}`);
  const { vrm } = await loadVRM(url, onProgress);
  vrmCache.set(id, vrm);
  return vrm;
}

/**
 * Preload all cast VRMs into the memory cache.
 * @param {(id: string, ratio: number, overall: number) => void} [onProgress]
 */
export async function loadAllCast(onProgress) {
  /** @type {Record<string, import('@pixiv/three-vrm').VRM>} */
  const out = {};
  const ids = Object.keys(VRM_PATHS);
  let completed = 0;
  for (const id of ids) {
    const vrm = await loadCastVRM(id, (r) => {
      const overall = (completed + Math.min(1, r)) / ids.length;
      onProgress?.(id, r, overall);
    });
    out[id] = vrm;
    completed += 1;
    onProgress?.(id, 1, completed / ids.length);
  }
  return out;
}
