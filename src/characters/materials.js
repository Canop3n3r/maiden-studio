import * as THREE from 'three';

/**
 * Soft skin with rim-lit sheen (approximation of subsurface).
 * @param {{ base: string, undertone: string, rim: string }} skin
 */
export function createSkinMaterial(skin) {
  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(skin.base),
    roughness: 0.48,
    metalness: 0.02,
    clearcoat: 0.18,
    clearcoatRoughness: 0.55,
    sheen: 0.55,
    sheenRoughness: 0.65,
    sheenColor: new THREE.Color(skin.rim),
    emissive: new THREE.Color(skin.undertone),
    emissiveIntensity: 0.04,
  });
}

/**
 * @param {string} hex
 * @param {string} [finish]
 */
export function createFabricMaterial(hex, finish = 'matte') {
  const color = new THREE.Color(hex);
  const mat = new THREE.MeshPhysicalMaterial({
    color,
    roughness: 0.85,
    metalness: 0.0,
    sheen: 0.2,
    sheenColor: color.clone().lerp(new THREE.Color('#ffffff'), 0.3),
  });

  switch (finish) {
    case 'silk':
      mat.roughness = 0.28;
      mat.metalness = 0.05;
      mat.clearcoat = 0.35;
      mat.clearcoatRoughness = 0.25;
      mat.sheen = 0.85;
      mat.sheenRoughness = 0.3;
      break;
    case 'leather':
      mat.roughness = 0.55;
      mat.metalness = 0.08;
      mat.clearcoat = 0.45;
      mat.clearcoatRoughness = 0.4;
      break;
    case 'metallic':
      mat.roughness = 0.22;
      mat.metalness = 0.85;
      mat.clearcoat = 0.6;
      mat.clearcoatRoughness = 0.15;
      mat.sheen = 0;
      break;
    default:
      break;
  }
  return mat;
}

/**
 * @param {string} hex
 * @param {number} [sheenAmount=0.45] 0–1 hair gloss
 */
export function createHairMaterial(hex, sheenAmount = 0.45) {
  const color = new THREE.Color(hex);
  const g = Math.min(1, Math.max(0, sheenAmount));
  return new THREE.MeshPhysicalMaterial({
    color,
    roughness: Math.max(0.18, 0.55 - g * 0.28),
    metalness: 0.08,
    sheen: 0.35 + g * 0.55,
    sheenRoughness: Math.max(0.15, 0.5 - g * 0.28),
    sheenColor: color.clone().lerp(new THREE.Color('#ffffff'), 0.35 + g * 0.35),
    clearcoat: 0.12 + g * 0.55,
    clearcoatRoughness: Math.max(0.12, 0.55 - g * 0.35),
  });
}

/**
 * Apply hair sheen/gloss onto an existing hair material.
 * @param {THREE.Material} mat
 * @param {number} sheenAmount
 */
export function applyHairSheen(mat, sheenAmount = 0.45) {
  if (!mat) return;
  const g = Math.min(1, Math.max(0, sheenAmount));
  if ('roughness' in mat) mat.roughness = Math.max(0.18, 0.55 - g * 0.28);
  if ('sheen' in mat) {
    mat.sheen = 0.35 + g * 0.55;
    mat.sheenRoughness = Math.max(0.15, 0.5 - g * 0.28);
  }
  if ('clearcoat' in mat) {
    mat.clearcoat = 0.12 + g * 0.55;
    mat.clearcoatRoughness = Math.max(0.12, 0.55 - g * 0.35);
  }
  mat.needsUpdate = true;
}

/**
 * Soft fabric shimmer boost.
 * @param {THREE.Material} mat
 * @param {boolean} on
 */
export function applyFabricShimmer(mat, on) {
  if (!mat) return;
  if (!mat.userData._fabricBase) {
    mat.userData._fabricBase = {
      clearcoat: mat.clearcoat ?? 0,
      clearcoatRoughness: mat.clearcoatRoughness ?? 0.5,
      sheen: mat.sheen ?? 0,
      roughness: mat.roughness ?? 0.7,
    };
  }
  const base = mat.userData._fabricBase;
  if (on) {
    if ('clearcoat' in mat) {
      mat.clearcoat = Math.max(base.clearcoat, 0.42);
      mat.clearcoatRoughness = Math.min(base.clearcoatRoughness, 0.22);
    }
    if ('sheen' in mat) mat.sheen = Math.max(base.sheen, 0.75);
    if ('roughness' in mat) mat.roughness = Math.min(base.roughness, 0.35);
  } else {
    if ('clearcoat' in mat) {
      mat.clearcoat = base.clearcoat;
      mat.clearcoatRoughness = base.clearcoatRoughness;
    }
    if ('sheen' in mat) mat.sheen = base.sheen;
    if ('roughness' in mat) mat.roughness = base.roughness;
  }
  mat.needsUpdate = true;
}

export function disposeMaterial(mat) {
  if (!mat) return;
  if (Array.isArray(mat)) mat.forEach(disposeMaterial);
  else mat.dispose?.();
}
