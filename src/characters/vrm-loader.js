import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { VRMLoaderPlugin, VRMUtils } from '@pixiv/three-vrm';

const BASE = import.meta.env.BASE_URL || '/';

/** @type {Record<string, string>} */
export const VRM_PATHS = {
  clara: `${BASE}models/AvatarSample_A.vrm`,
  sera: `${BASE}models/AvatarSample_B.vrm`,
  lyra: `${BASE}models/AvatarSample_C.vrm`,
};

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

        // VRM0 models face +Z in older convention — rotate to Three.js -Z forward
        VRMUtils.rotateVRM0(vrm);

        // Perf: combine skeletons / drop unused
        try {
          VRMUtils.removeUnnecessaryVertices(vrm.scene);
        } catch {
          /* older helpers may throw on some assets */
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
      ( ProgressiveEvent) => {
        if (!onProgress || !ProgressiveEvent.total) return;
        onProgress(ProgressiveEvent.loaded / ProgressiveEvent.total);
      },
      (err) => reject(err),
    );
  });
}

/**
 * Preload all cast VRMs.
 * @param {(id: string, ratio: number) => void} [onProgress]
 */
export async function loadAllCast(onProgress) {
  /** @type {Record<string, import('@pixiv/three-vrm').VRM>} */
  const out = {};
  const ids = Object.keys(VRM_PATHS);
  for (const id of ids) {
    const { vrm } = await loadVRM(VRM_PATHS[id], (r) => onProgress?.(id, r));
    out[id] = vrm;
  }
  return out;
}
