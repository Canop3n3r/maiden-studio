import * as THREE from 'three';

/**
 * Look-dev tint profiles locked to Aaron's approved sheets.
 */

/** @type {Record<string, {
 *   hair: string,
 *   skin: string,
 *   eyeHint: string,
 *   lip: string,
 *   blush: number,
 *   clothing: { top: string, bottom: string, accent: string, footwear: string },
 * }>} */
export const LOOKDEV = {
  clara: {
    hair: '#4a2a18',
    skin: '#c99578',
    eyeHint: '#8a6a3a',
    lip: '#c47868',
    blush: 0.2,
    clothing: {
      top: '#f0e4d4',
      bottom: '#1e2f55',
      accent: '#c45c3a',
      footwear: '#6b4434',
    },
  },
  sera: {
    hair: '#0e0c0d',
    skin: '#e8d4c4',
    eyeHint: '#2f8a5a',
    lip: '#c49088',
    blush: 0.08,
    clothing: {
      top: '#6b2438',
      bottom: '#141214',
      accent: '#2a282c',
      footwear: '#2a2220',
    },
  },
  lyra: {
    hair: '#d8d0c4',
    skin: '#f0d4c8',
    eyeHint: '#6a5aaa',
    lip: '#e098a0',
    blush: 0.45,
    clothing: {
      top: '#9cb08d',
      bottom: '#f2ece0',
      accent: '#b4a7d6',
      footwear: '#f0e8dc',
    },
  },
};

/**
 * Classify using VRoid material suffixes first (_HAIR, _EYE, _CLOTH, _SKIN, _FACE).
 * @param {string} meshName
 * @param {string} matName
 */
export function classifyMaterialName(meshName = '', matName = '') {
  const m = `${matName}`;
  const n = `${meshName} ${matName}`.toLowerCase();

  // Explicit VRoid suffixes win
  if (/_HAIR/i.test(m) || /hair/i.test(m)) return 'hair';
  if (/_EYE/i.test(m) || /iris|eyewhite|highlight|hitomi/i.test(m)) {
    if (/iris/i.test(m)) return 'eye';
    if (/white/i.test(m)) return 'eyewhite';
    if (/highlight|extra/i.test(m)) return 'eyehighlight';
    return 'eye';
  }
  if (/Eyeline|Eyelash|Brow|mayu/i.test(m)) return 'brow';
  if (/Mouth|Lip|kuchi/i.test(m)) return 'lip';
  if (/_CLOTH/i.test(m) || /Tops|Bottoms|Shoes|Cloth/i.test(m)) {
    if (/Shoes|靴|Footwear/i.test(m)) return 'footwear';
    if (/Bottoms|Skirt|Pants|タイツ/i.test(m)) return 'bottom';
    return 'top';
  }
  if (/_SKIN/i.test(m) || /Body_00_SKIN|Face_00_SKIN/i.test(m)) return 'skin';
  if (/_FACE/i.test(m) && !/_EYE/i.test(m)) return 'skin';

  // Fallback keyword order (eyes before face!)
  if (/hair|kami|bang|pony|twin/.test(n)) return 'hair';
  if (/iris|eyewhite|eyehighlight|pupil|hitomi/.test(n)) return 'eye';
  if (/brow|lash|eyeline/.test(n)) return 'brow';
  if (/lip|mouth/.test(n)) return 'lip';
  if (/shoe|boot|footwear/.test(n)) return 'footwear';
  if (/skirt|pants|bottom|legwear/.test(n)) return 'bottom';
  if (/cloth|wear|shirt|top|dress|jacket|coat|uniform/.test(n)) return 'top';
  if (/skin|body|hada|arm|leg|hand|foot|neck|bust/.test(n)) return 'skin';
  if (/face|head/.test(n)) return 'skin';
  return 'other';
}

/**
 * @param {import('@pixiv/three-vrm').VRM} vrm
 * @param {string} characterId
 * @param {import('../core/wardrobe-catalog.js').Outfit | null} [outfit]
 */
export function applyLookdev(vrm, characterId, outfit = null) {
  const profile = LOOKDEV[characterId] ?? LOOKDEV.clara;
  const hairColor = new THREE.Color(outfit?.colors?.hair ?? profile.hair);
  const skinColor = new THREE.Color(profile.skin);
  const eyeColor = new THREE.Color(profile.eyeHint);
  const lipColor = new THREE.Color(profile.lip);
  const topColor = new THREE.Color(outfit?.colors?.top ?? profile.clothing.top);
  const bottomColor = new THREE.Color(outfit?.colors?.bottom ?? profile.clothing.bottom);
  const accentColor = new THREE.Color(
    outfit?.colors?.accessory ?? outfit?.colors?.outerwear ?? profile.clothing.accent,
  );
  const footwearColor = new THREE.Color(outfit?.colors?.footwear ?? profile.clothing.footwear);

  vrm.scene.traverse((obj) => {
    if (!obj.isMesh && !obj.isSkinnedMesh) return;
    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
    for (const mat of mats) {
      if (!mat?.color) continue;
      if (!mat.userData._lookdevBase) {
        mat.userData._lookdevBase = { color: mat.color.clone() };
      }
      const bucket = classifyMaterialName(obj.name, mat.name || '');

      switch (bucket) {
        case 'hair':
          mat.color.copy(hairColor);
          tintShade(mat, hairColor, 0.55);
          break;
        case 'skin':
          mat.color.copy(skinColor);
          tintShade(mat, skinColor, 0.65);
          if (characterId === 'lyra' && mat.emissive) {
            mat.emissive.set(profile.lip).multiplyScalar(profile.blush * 0.12);
            mat.emissiveIntensity = 0.06;
          }
          break;
        case 'eye':
          mat.color.copy(eyeColor);
          break;
        case 'eyewhite':
          mat.color.set('#fff8f2');
          break;
        case 'eyehighlight':
          mat.color.set('#ffffff');
          break;
        case 'lip':
          mat.color.copy(lipColor);
          break;
        case 'brow':
          // keep dark, slightly warm/cool by character
          mat.color.set(characterId === 'lyra' ? '#8a6a58' : '#1a1214');
          break;
        case 'top':
          mat.color.copy(topColor);
          tintShade(mat, topColor, 0.55);
          break;
        case 'bottom':
          mat.color.copy(bottomColor);
          tintShade(mat, bottomColor, 0.55);
          break;
        case 'footwear':
          mat.color.copy(footwearColor);
          break;
        case 'accent':
          mat.color.copy(accentColor);
          break;
        default:
          break;
      }
      mat.needsUpdate = true;
    }
  });
}

function tintShade(mat, color, factor) {
  if (!mat.shadeColorFactor) return;
  const shade = color.clone().multiplyScalar(factor);
  if (Array.isArray(mat.shadeColorFactor)) {
    mat.shadeColorFactor = [shade.r, shade.g, shade.b];
  } else if (mat.shadeColorFactor.isColor) {
    mat.shadeColorFactor.copy(shade);
  }
}

/**
 * @param {import('@pixiv/three-vrm').VRM} vrm
 */
export function collectInteractables(vrm) {
  /** @type {THREE.Object3D[]} */
  const meshes = [];
  vrm.scene.traverse((obj) => {
    if (!obj.isMesh && !obj.isSkinnedMesh) return;
    const n = `${obj.name}`.toLowerCase();
    let zone = 'torso';
    if (/hair/.test(n)) zone = 'hair';
    else if (/face|head/.test(n)) zone = 'face';
    else if (/hand|finger/.test(n)) zone = 'hand';
    else if (/arm|shoulder/.test(n)) zone = 'arm';
    else if (/skirt|cloak|cape|bottom/.test(n)) zone = 'skirt';
    else if (/leg|thigh|calf|foot|shoe/.test(n)) zone = 'leg';
    else if (/body|chest|bust|cloth|top/.test(n)) zone = 'torso';
    obj.userData.zone = zone;
    obj.userData.interact = true;
    meshes.push(obj);
  });
  return meshes;
}
