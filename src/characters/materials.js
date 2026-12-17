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
 */
export function createHairMaterial(hex) {
  const color = new THREE.Color(hex);
  return new THREE.MeshPhysicalMaterial({
    color,
    roughness: 0.42,
    metalness: 0.08,
    sheen: 0.7,
    sheenRoughness: 0.35,
    sheenColor: color.clone().lerp(new THREE.Color('#ffffff'), 0.4),
    clearcoat: 0.25,
    clearcoatRoughness: 0.4,
  });
}

export function disposeMaterial(mat) {
  if (!mat) return;
  if (Array.isArray(mat)) mat.forEach(disposeMaterial);
  else mat.dispose?.();
}
