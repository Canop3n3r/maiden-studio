import * as THREE from 'three';

/**
 * Look-dev tint profiles locked to Aaron's approved sheets.
 * Recoloring multiplies against captured base colors so MToon shading stays rich.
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
    blush: 0.22,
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
    blush: 0.1,
    clothing: {
      top: '#6b2438',
      bottom: '#141214',
      accent: '#2a282c',
      footwear: '#2a2220',
    },
  },
  lyra: {
    hair: '#f2eef8',
    skin: '#f4dcd4',
    eyeHint: '#7a72d8',
    lip: '#e8a0b0',
    blush: 0.55,
    clothing: {
      top: '#d4c4f0',
      bottom: '#f4ecf8',
      accent: '#b8a8e8',
      footwear: '#e8e0f4',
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

  if (/_HAIR/i.test(m) || /hair/i.test(m) || /Hair/i.test(m)) return 'hair';
  if (/_EYE/i.test(m) || /iris|eyewhite|highlight|hitomi|Eye/i.test(m)) {
    if (/iris|Iris|hitomi/i.test(m)) return 'eye';
    if (/white|White/i.test(m)) return 'eyewhite';
    if (/highlight|extra|Highlight/i.test(m)) return 'eyehighlight';
    return 'eye';
  }
  if (/Eyeline|Eyelash|Brow|mayu|眉/i.test(m)) return 'brow';
  if (/Mouth|Lip|kuchi|唇/i.test(m)) return 'lip';
  if (/_CLOTH/i.test(m) || /Tops|Bottoms|Shoes|Cloth|Uniform|Onepiece|Dress/i.test(m)) {
    if (/Shoes|靴|Footwear|Boot/i.test(m)) return 'footwear';
    if (/Bottoms|Skirt|Pants|タイツ|Sock/i.test(m)) return 'bottom';
    return 'top';
  }
  if (/_SKIN/i.test(m) || /Body_00_SKIN|Face_00_SKIN|Skin/i.test(m)) return 'skin';
  if (/_FACE/i.test(m) && !/_EYE/i.test(m)) return 'skin';

  if (/hair|kami|bang|pony|twin|front|back|side/.test(n) && /hair|kami|bang/.test(n)) return 'hair';
  if (/iris|eyewhite|eyehighlight|pupil|hitomi/.test(n)) return 'eye';
  if (/brow|lash|eyeline/.test(n)) return 'brow';
  if (/lip|mouth/.test(n)) return 'lip';
  if (/shoe|boot|footwear/.test(n)) return 'footwear';
  if (/skirt|pants|bottom|legwear|onepiece/.test(n)) return 'bottom';
  if (/cloth|wear|shirt|top|dress|jacket|coat|uniform|accessory/.test(n)) return 'top';
  if (/skin|body|hada|arm|leg|hand|foot|neck|bust/.test(n)) return 'skin';
  if (/face|head/.test(n)) return 'skin';
  return 'other';
}

/**
 * Soft luminance-preserving tint: multiply toward target without crushing darks.
 * @param {THREE.Color} base
 * @param {THREE.Color} target
 * @param {number} strength 0–1
 */
export function softTint(base, target, strength = 0.85) {
  const out = base.clone();
  const baseLum = 0.2126 * base.r + 0.7152 * base.g + 0.0722 * base.b;
  const tgtLum = 0.2126 * target.r + 0.7152 * target.g + 0.0722 * target.b;
  const lumKeep = THREE.MathUtils.lerp(1, baseLum / Math.max(0.08, tgtLum), 0.35);
  const tinted = target.clone().multiplyScalar(lumKeep);
  out.lerp(tinted, strength);
  // Lift crushed darks slightly so MToon shade stays readable
  out.r = Math.max(out.r, base.r * 0.35);
  out.g = Math.max(out.g, base.g * 0.35);
  out.b = Math.max(out.b, base.b * 0.35);
  return out;
}

/**
 * @param {import('@pixiv/three-vrm').VRM} vrm
 * @param {string} characterId
 * @param {import('../core/wardrobe-catalog.js').Outfit | null} [outfit]
 * @param {{ blush?: number }} [opts]
 */
export function applyLookdev(vrm, characterId, outfit = null, opts = {}) {
  const profile = LOOKDEV[characterId] ?? LOOKDEV.clara;
  const hairColor = new THREE.Color(outfit?.colors?.hair ?? profile.hair);
  const skinColor = new THREE.Color(profile.skin);
  const eyeColor = new THREE.Color(outfit?.colors?.eyes ?? profile.eyeHint);
  const lipColor = new THREE.Color(profile.lip);
  const topColor = new THREE.Color(outfit?.colors?.top ?? profile.clothing.top);
  const bottomColor = new THREE.Color(outfit?.colors?.bottom ?? profile.clothing.bottom);
  const accentColor = new THREE.Color(
    outfit?.colors?.accessory ?? outfit?.colors?.outerwear ?? profile.clothing.accent,
  );
  const footwearColor = new THREE.Color(outfit?.colors?.footwear ?? profile.clothing.footwear);
  const blush = opts.blush ?? outfit?.blush ?? profile.blush;
  const hairSheen = opts.hairSheen ?? outfit?.hairSheen ?? 0.45;
  const fabricShimmer = opts.fabricShimmer ?? outfit?.fabricShimmer ?? false;
  const eyeSparkle = opts.eyeSparkle ?? outfit?.eyeSparkle ?? 0.35;
  const hairHighlight = opts.hairHighlight ?? outfit?.hairHighlight ?? null;
  const hairHighlightIntensity = Math.min(
    1,
    Math.max(0, opts.hairHighlightIntensity ?? outfit?.hairHighlightIntensity ?? 0),
  );

  vrm.scene.traverse((obj) => {
    if (!obj.isMesh && !obj.isSkinnedMesh) return;
    // Skip accessory meshes — they manage their own depth/transparency
    if (obj.userData?.isAccessoryRoot || obj.parent?.userData?.isAccessoryRoot) return;
    let p = obj.parent;
    while (p) {
      if (p.userData?.isAccessoryRoot) return;
      p = p.parent;
    }
    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
    for (const mat of mats) {
      if (!mat?.color) continue;
      // Ensure body/cloth write depth so translucent accessories (wings) stay behind
      if (mat.depthWrite === false && mat.opacity >= 0.98 && !mat.transparent) {
        mat.depthWrite = true;
      } else if (mat.transparent && (mat.opacity ?? 1) > 0.85) {
        mat.depthWrite = true;
        mat.depthTest = true;
      } else {
        mat.depthTest = true;
      }
      if (!mat.userData._lookdevBase) {
        mat.userData._lookdevBase = {
          color: mat.color.clone(),
          shade: mat.shadeColorFactor
            ? Array.isArray(mat.shadeColorFactor)
              ? [...mat.shadeColorFactor]
              : mat.shadeColorFactor.isColor
                ? mat.shadeColorFactor.toArray()
                : null
            : null,
          emissive: mat.emissive ? mat.emissive.clone() : null,
        };
      }
      const base = mat.userData._lookdevBase.color;
      const bucket = classifyMaterialName(obj.name, mat.name || '');

      switch (bucket) {
        case 'hair': {
          if (characterId === 'lyra') {
            // Dark baked hair maps crush multiply tints — lift with bright color + soft emissive
            mat.color.set('#ffffff').lerp(hairColor, 0.55);
            tintShade(mat, hairColor.clone().lerp(new THREE.Color('#ffffff'), 0.4), 0.7);
            if (mat.emissive) {
              mat.emissive.copy(hairColor).lerp(new THREE.Color('#ffffff'), 0.35);
              mat.emissiveIntensity = 0.22;
            }
          } else {
            mat.color.copy(softTint(base, hairColor, 0.92));
            tintShade(mat, hairColor, 0.5);
          }
          // Hair Sheen / Gloss — clearcoat + sheen intensity
          if ('clearcoat' in mat) {
            mat.clearcoat = 0.12 + hairSheen * 0.55;
            mat.clearcoatRoughness = Math.max(0.12, 0.55 - hairSheen * 0.35);
          }
          if ('sheen' in mat) {
            mat.sheen = 0.35 + hairSheen * 0.55 + hairHighlightIntensity * 0.2;
            mat.sheenRoughness = Math.max(0.15, 0.5 - hairSheen * 0.28);
            if (mat.sheenColor) {
              mat.sheenColor.copy(hairColor).lerp(new THREE.Color('#ffffff'), 0.35 + hairSheen * 0.35);
              if (hairHighlight && hairHighlightIntensity > 0.01) {
                mat.sheenColor.lerp(new THREE.Color(hairHighlight), 0.35 + hairHighlightIntensity * 0.55);
              }
            }
          }
          if (hairHighlight && hairHighlightIntensity > 0.01 && mat.emissive) {
            const hi = new THREE.Color(hairHighlight);
            mat.emissive.copy(hairColor).lerp(hi, 0.55);
            mat.emissiveIntensity = Math.max(mat.emissiveIntensity ?? 0, 0.06 + hairHighlightIntensity * 0.22);
          }
          if ('roughness' in mat) {
            mat.roughness = Math.max(0.18, 0.55 - hairSheen * 0.28);
          }
          break;
        }
        case 'skin': {
          mat.color.copy(softTint(base, skinColor, 0.7));
          tintShade(mat, skinColor, 0.6);
          if (mat.emissive) {
            const blushCol = new THREE.Color(profile.lip);
            mat.emissive.copy(blushCol).multiplyScalar(blush * 0.18);
            mat.emissiveIntensity = 0.04 + blush * 0.12;
          }
          break;
        }
        case 'eye':
          mat.color.copy(softTint(base, eyeColor, 0.95));
          if (mat.emissive) {
            mat.emissive.copy(eyeColor).lerp(new THREE.Color('#ffffff'), 0.35);
            mat.emissiveIntensity = 0.04 + eyeSparkle * 0.45;
          }
          break;
        case 'eyewhite':
          mat.color.set('#fff8f2');
          break;
        case 'eyehighlight':
          mat.color.set('#ffffff');
          if (mat.emissive) {
            mat.emissive.set('#ffffff');
            mat.emissiveIntensity = 0.15 + eyeSparkle * 0.65;
          }
          break;
        case 'lip':
          mat.color.copy(softTint(base, lipColor, 0.8));
          break;
        case 'brow':
          mat.color.set(characterId === 'lyra' ? '#9a7a88' : '#1a1214');
          break;
        case 'top':
          mat.color.copy(softTint(base, topColor, 0.88));
          tintShade(mat, topColor, 0.5);
          applyFabricShimmer(mat, fabricShimmer);
          break;
        case 'bottom':
          mat.color.copy(softTint(base, bottomColor, 0.88));
          tintShade(mat, bottomColor, 0.5);
          applyFabricShimmer(mat, fabricShimmer);
          break;
        case 'footwear':
          mat.color.copy(softTint(base, footwearColor, 0.85));
          break;
        case 'accent':
          mat.color.copy(softTint(base, accentColor, 0.85));
          applyFabricShimmer(mat, fabricShimmer);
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
  // Preserve a floor so shade doesn't go pure black
  shade.r = Math.max(0.08, shade.r);
  shade.g = Math.max(0.08, shade.g);
  shade.b = Math.max(0.08, shade.b);
  if (Array.isArray(mat.shadeColorFactor)) {
    mat.shadeColorFactor = [shade.r, shade.g, shade.b];
  } else if (mat.shadeColorFactor.isColor) {
    mat.shadeColorFactor.copy(shade);
  }
}

/**
 * Fabric Shimmer — soft clearcoat + sheen lift on clothing materials.
 * @param {THREE.Material} mat
 * @param {boolean} on
 */
function applyFabricShimmer(mat, on) {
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
}

/**
 * Map mesh → body zone for tactile reactions.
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
    else if (/face|head|cheek/.test(n)) zone = 'face';
    else if (/hand|finger/.test(n)) zone = 'hand';
    else if (/shoulder/.test(n)) zone = 'shoulder';
    else if (/arm|elbow|wrist/.test(n)) zone = 'arm';
    else if (/skirt|cloak|cape|bottom/.test(n)) zone = 'skirt';
    else if (/waist|hip|pelvis/.test(n)) zone = 'waist';
    else if (/leg|thigh|calf|foot|shoe/.test(n)) zone = 'leg';
    else if (/body|chest|bust|cloth|top/.test(n)) zone = 'torso';
    obj.userData.zone = zone;
    obj.userData.interact = true;
    meshes.push(obj);
  });
  return meshes;
}

/**
 * Refine zone from hit point height relative to character.
 * @param {string} zone
 * @param {THREE.Vector3} point
 * @param {THREE.Object3D} root
 */
export function refineZone(zone, point, root) {
  const local = point.clone();
  root.worldToLocal(local);
  const y = local.y;
  if (zone === 'face' || zone === 'hair') {
    if (y > 1.45) return zone === 'hair' ? 'hair' : 'face';
    return zone;
  }
  if (zone === 'torso') {
    if (y > 1.25) return 'shoulder';
    if (y < 0.95) return 'waist';
    return 'torso';
  }
  return zone;
}
