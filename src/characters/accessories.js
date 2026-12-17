import * as THREE from 'three';
import { VRMHumanBoneName } from '@pixiv/three-vrm';

/**
 * Refined bone-attached accessories — multi-part, properly scaled for face close-ups.
 */

const BONE = VRMHumanBoneName;

/**
 * @typedef {{
 *   id: string,
 *   name: string,
 *   bone: string,
 *   build: (color: THREE.Color, finish: string) => THREE.Object3D,
 * }} AccessoryDef
 */

function mat(color, finish = 'silk', opts = {}) {
  const metalness = finish === 'metallic' ? 0.78 : finish === 'leather' ? 0.12 : 0.06;
  const roughness = finish === 'metallic' ? 0.26 : finish === 'silk' ? 0.4 : finish === 'leather' ? 0.72 : 0.82;
  return new THREE.MeshStandardMaterial({
    color: color.clone(),
    metalness,
    roughness,
    side: THREE.DoubleSide,
    transparent: Boolean(opts.transparent),
    opacity: opts.opacity ?? 1,
    emissive: opts.emissive ? new THREE.Color(opts.emissive) : undefined,
    emissiveIntensity: opts.emissiveIntensity ?? 0,
  });
}

/** Flat ribbon loop via thin torus segment scaled into a petal. */
function ribbonLoop(m, sx, sy, sz) {
  const loop = new THREE.Mesh(new THREE.TorusGeometry(0.028, 0.007, 8, 20, Math.PI * 1.65), m);
  loop.scale.set(sx, sy, sz);
  return loop;
}

function ribbonBow(color, finish) {
  const g = new THREE.Group();
  g.name = 'acc-bow';
  const m = mat(color, finish);
  const mDark = mat(color.clone().multiplyScalar(0.82), finish);

  // Compact side ribbon — snug against hair, face-closeup safe
  const left = ribbonLoop(m, 1.05, 0.72, 0.55);
  left.rotation.set(0.15, 0.55, 0.85);
  left.position.set(-0.018, 0.002, 0);
  const right = ribbonLoop(m, 1.05, 0.72, 0.55);
  right.rotation.set(0.15, -0.55, -0.85);
  right.position.set(0.018, 0.002, 0);

  const knot = new THREE.Mesh(new THREE.SphereGeometry(0.01, 10, 8), mDark);
  knot.scale.set(1.15, 0.85, 0.7);

  const tailGeo = new THREE.BoxGeometry(0.012, 0.055, 0.004);
  const tailL = new THREE.Mesh(tailGeo, m);
  tailL.position.set(-0.012, -0.032, 0);
  tailL.rotation.z = 0.28;
  const tipL = new THREE.Mesh(new THREE.ConeGeometry(0.008, 0.014, 4), m);
  tipL.position.set(-0.02, -0.058, 0);
  tipL.rotation.z = 0.28;

  const tailR = new THREE.Mesh(tailGeo, m);
  tailR.position.set(0.012, -0.032, 0);
  tailR.rotation.z = -0.28;
  const tipR = tipL.clone();
  tipR.position.set(0.02, -0.058, 0);
  tipR.rotation.z = -0.28;

  g.add(left, right, knot, tailL, tipL, tailR, tipR);
  // Tuck into hair at temple — small offset
  g.position.set(0.07, 0.095, 0.04);
  g.rotation.set(0.15, 0.55, 0.2);
  g.scale.setScalar(0.92);
  return g;
}

function circlet(color, finish) {
  const g = new THREE.Group();
  g.name = 'acc-circlet';
  const m = mat(color, finish === 'matte' ? 'metallic' : finish);
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.078, 0.0045, 10, 48), m);
  band.rotation.x = Math.PI / 2.08;
  band.position.y = 0.02;

  const gemMat = mat(color.clone().offsetHSL(0.02, 0.15, 0.18), 'metallic', {
    emissive: '#ffe8b0',
    emissiveIntensity: 0.15,
  });
  const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.012, 0), gemMat);
  gem.position.set(0, 0.028, 0.076);
  gem.rotation.z = Math.PI / 4;

  for (const a of [-0.55, 0.55]) {
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.006, 0.018, 5), m);
    spike.position.set(Math.sin(a) * 0.07, 0.032, Math.cos(a) * 0.07);
    spike.rotation.x = -0.35;
    g.add(spike);
  }
  g.add(band, gem);
  // Sit clearly atop the crown so stacked looks read in full-body shots
  g.position.set(0, 0.145, 0.01);
  g.scale.setScalar(1.12);
  return g;
}

function catEars(color, finish) {
  const g = new THREE.Group();
  g.name = 'acc-cat-ears';
  const outer = mat(color, finish);
  const inner = mat(new THREE.Color('#f2c4bc'), 'silk');
  for (const side of [-1, 1]) {
    const ear = new THREE.Group();
    const shell = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.062, 5), outer);
    shell.rotation.x = -0.12;
    const fluff = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.036, 5), inner);
    fluff.position.set(0, -0.004, 0.006);
    fluff.scale.set(0.9, 0.85, 0.7);
    ear.add(shell, fluff);
    ear.position.set(side * 0.068, 0.138, -0.01);
    ear.rotation.z = side * -0.22;
    ear.rotation.y = side * 0.12;
    g.add(ear);
  }
  return g;
}

function glasses(color, finish) {
  const g = new THREE.Group();
  g.name = 'acc-glasses';
  const m = mat(color, finish === 'silk' ? 'metallic' : finish);
  const lensMat = new THREE.MeshStandardMaterial({
    color: '#b8d4ec',
    transparent: true,
    opacity: 0.22,
    metalness: 0.35,
    roughness: 0.08,
  });
  for (const side of [-1, 1]) {
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.026, 0.0032, 8, 28), m);
    rim.position.set(side * 0.034, 0.018, 0.092);
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.023, 24), lensMat);
    lens.position.copy(rim.position);
    lens.position.z += 0.001;
    g.add(rim, lens);
  }
  const bridge = new THREE.Mesh(new THREE.CylinderGeometry(0.0025, 0.0025, 0.016, 8), m);
  bridge.rotation.z = Math.PI / 2;
  bridge.position.set(0, 0.018, 0.092);
  for (const side of [-1, 1]) {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.0035, 0.0035), m);
    arm.position.set(side * 0.062, 0.018, 0.062);
    arm.rotation.y = side * -0.65;
    g.add(arm);
  }
  g.add(bridge);
  return g;
}

function choker(color, finish) {
  const g = new THREE.Group();
  g.name = 'acc-choker';
  const m = mat(color, finish);
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.048, 0.005, 8, 36), m);
  band.rotation.x = Math.PI / 2;
  const gem = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.01, 0),
    mat(color.clone().offsetHSL(0.08, 0.2, 0.2), 'metallic', { emissive: '#fff0d0', emissiveIntensity: 0.12 }),
  );
  gem.position.set(0, -0.012, 0.048);
  const bail = new THREE.Mesh(new THREE.TorusGeometry(0.006, 0.0018, 6, 12), m);
  bail.position.set(0, -0.002, 0.048);
  g.add(band, bail, gem);
  g.position.set(0, 0.015, 0.008);
  return g;
}

function halo(color, finish) {
  const g = new THREE.Group();
  g.name = 'acc-halo';
  const m = mat(color, 'metallic', { emissive: color.getHexString(), emissiveIntensity: 0.35 });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.004, 10, 48), m);
  ring.rotation.x = Math.PI / 2.3;
  const glow = new THREE.Mesh(
    new THREE.TorusGeometry(0.07, 0.01, 8, 32),
    mat(color, 'silk', { transparent: true, opacity: 0.25, emissive: '#fff8e0', emissiveIntensity: 0.4 }),
  );
  glow.rotation.copy(ring.rotation);
  g.add(ring, glow);
  g.position.set(0, 0.2, -0.02);
  return g;
}

function wings(color, finish) {
  const g = new THREE.Group();
  g.name = 'acc-wings';
  const m = mat(color, finish, {
    transparent: true,
    opacity: 0.62,
    emissive: '#e8e0ff',
    emissiveIntensity: 0.18,
  });
  const vein = mat(color.clone().multiplyScalar(0.7), finish, {
    transparent: true,
    opacity: 0.8,
    emissive: '#fff0ff',
    emissiveIntensity: 0.1,
  });
  for (const side of [-1, 1]) {
    const wing = new THREE.Group();
    // Upper lobe
    const upper = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 18, 14, 0, Math.PI * 0.95, 0, Math.PI * 0.58),
      m,
    );
    upper.scale.set(0.32, 1.15, 0.78);
    // Lower lobe (butterfly shape)
    const lower = new THREE.Mesh(
      new THREE.SphereGeometry(0.12, 14, 12, 0, Math.PI * 0.95, 0, Math.PI * 0.55),
      m,
    );
    lower.scale.set(0.28, 0.85, 0.65);
    lower.position.set(side * 0.02, -0.1, 0.02);
    const spine = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.002, 0.22, 6), vein);
    spine.rotation.z = side * 0.28;
    spine.position.set(side * 0.01, 0.0, 0);
    wing.add(upper, lower, spine);
    wing.position.set(side * 0.12, 0.06, -0.12);
    wing.rotation.y = side * 0.55;
    wing.rotation.z = side * -0.28;
    wing.rotation.x = -0.12;
    g.add(wing);
  }
  g.scale.setScalar(1.22);
  return g;
}

function wand(color, finish) {
  const g = new THREE.Group();
  g.name = 'acc-wand';
  // Local +Y is tip — compensate for RightHand bone so shaft reads upright/forward
  const shaft = new THREE.Mesh(
    new THREE.CylinderGeometry(0.005, 0.007, 0.28, 8),
    mat(new THREE.Color('#c8a878'), 'metallic'),
  );
  shaft.position.y = 0.14;
  const star = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.026, 0),
    mat(color, 'metallic', { emissive: '#fff0c0', emissiveIntensity: 0.55 }),
  );
  star.position.set(0, 0.3, 0);
  const tip = new THREE.Mesh(
    new THREE.SphereGeometry(0.009, 8, 8),
    mat(color, finish, { emissive: '#ffffff', emissiveIntensity: 0.4 }),
  );
  tip.position.set(0, 0.315, 0);
  g.add(shaft, star, tip);
  g.position.set(0.01, 0.05, 0.02);
  // VRM RightHand local: +X ~ palm normal, +Y ~ toward fingertips varies by model.
  // Aim tip world-up / slightly forward for Clara-style right-hand grip.
  g.rotation.set(0.2, 1.1, 1.35);
  return g;
}

function laceShawl(color, finish) {
  const g = new THREE.Group();
  g.name = 'acc-shawl';
  const m = mat(color, finish, { transparent: true, opacity: 0.78 });
  const drape = new THREE.Mesh(
    new THREE.SphereGeometry(0.22, 20, 12, 0, Math.PI * 2, 0.2, Math.PI * 0.35),
    m,
  );
  drape.scale.set(1.05, 0.55, 0.72);
  drape.position.set(0, 0.02, -0.02);
  drape.rotation.x = 0.15;
  const fringeL = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.16, 0.02), m);
  fringeL.position.set(-0.12, -0.08, 0.06);
  fringeL.rotation.z = 0.25;
  const fringeR = fringeL.clone();
  fringeR.position.x = 0.12;
  fringeR.rotation.z = -0.25;
  g.add(drape, fringeL, fringeR);
  return g;
}

function waistSash(color, finish) {
  const g = new THREE.Group();
  g.name = 'acc-sash';
  const m = mat(color, finish);
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.012, 8, 36), m);
  band.rotation.x = Math.PI / 2;
  band.scale.set(1, 0.85, 1);
  const bow = ribbonLoop(m, 1.4, 0.9, 0.6);
  bow.position.set(0.1, 0.02, 0.1);
  bow.rotation.y = -0.4;
  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.18, 0.008), m);
  tail.position.set(0.12, -0.1, 0.08);
  tail.rotation.z = -0.2;
  g.add(band, bow, tail);
  g.position.set(0, 0.02, 0);
  return g;
}

function capelet(color, finish) {
  const g = new THREE.Group();
  g.name = 'acc-capelet';
  const m = mat(color, finish);
  const cape = new THREE.Mesh(new THREE.SphereGeometry(0.18, 18, 12, 0, Math.PI * 2, 0.15, Math.PI * 0.4), m);
  cape.scale.set(1.0, 0.5, 0.78);
  cape.position.set(0, -0.04, -0.035);
  cape.rotation.x = 0.2;
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.022, 10, 24, Math.PI * 1.35), m);
  collar.rotation.x = Math.PI / 2.35;
  collar.position.set(0, 0.05, 0.015);
  g.add(cape, collar);
  return g;
}

function scarf(color, finish) {
  const g = new THREE.Group();
  g.name = 'acc-scarf';
  const m = mat(color, finish);
  const loop = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.022, 10, 24, Math.PI * 1.5), m);
  loop.rotation.x = Math.PI / 2.4;
  loop.position.set(0, 0.04, 0.01);
  const drape = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.14, 0.02), m);
  drape.position.set(0.05, -0.04, 0.04);
  drape.rotation.z = -0.25;
  g.add(loop, drape);
  return g;
}

function earrings(color, finish) {
  const g = new THREE.Group();
  g.name = 'acc-earrings';
  const m = mat(color, finish === 'silk' ? 'metallic' : finish);
  for (const side of [-1, 1]) {
    const hook = new THREE.Mesh(new THREE.TorusGeometry(0.006, 0.0015, 6, 12, Math.PI), m);
    hook.position.set(side * 0.078, 0.0, 0.02);
    hook.rotation.y = side * 0.4;
    const drop = new THREE.Mesh(new THREE.SphereGeometry(0.007, 10, 8), m);
    drop.position.set(side * 0.078, -0.022, 0.02);
    const link = new THREE.Mesh(new THREE.CylinderGeometry(0.0015, 0.0015, 0.016, 6), m);
    link.position.set(side * 0.078, -0.01, 0.02);
    g.add(hook, link, drop);
  }
  return g;
}

/** @type {AccessoryDef[]} */
export const ACCESSORY_DEFS = [
  { id: 'acc-none', name: 'None', bone: BONE.Head, build: () => new THREE.Group() },
  { id: 'acc-bow', name: 'Hair Ribbon', bone: BONE.Head, build: ribbonBow },
  { id: 'acc-circlet', name: 'Silver Circlet', bone: BONE.Head, build: circlet },
  { id: 'acc-cat-ears', name: 'Cat Ears', bone: BONE.Head, build: catEars },
  { id: 'acc-glasses', name: 'Round Glasses', bone: BONE.Head, build: glasses },
  { id: 'acc-choker', name: 'Gem Choker', bone: BONE.Neck, build: choker },
  { id: 'acc-halo', name: 'Floating Halo', bone: BONE.Head, build: halo },
  { id: 'acc-wings', name: 'Fairy Wings', bone: BONE.UpperChest, build: wings },
  { id: 'acc-wand', name: 'Star Wand', bone: BONE.RightHand, build: wand },
  { id: 'acc-capelet', name: 'Capelet', bone: BONE.Chest, build: capelet },
  { id: 'acc-shawl', name: 'Lace Shoulder Shawl', bone: BONE.UpperChest, build: laceShawl },
  { id: 'acc-sash', name: 'Waist Ribbon Sash', bone: BONE.Hips, build: waistSash },
  { id: 'acc-scarf', name: 'Scarf', bone: BONE.Neck, build: scarf },
  { id: 'acc-earrings', name: 'Drop Earrings', bone: BONE.Head, build: earrings },
];

/**
 * @param {string} id
 */
export function getAccessoryDef(id) {
  return ACCESSORY_DEFS.find((a) => a.id === id) ?? ACCESSORY_DEFS[0];
}

/**
 * Clear every bone-mounted accessory root from the VRM.
 * @param {import('@pixiv/three-vrm').VRM} vrm
 */
export function clearAccessories(vrm) {
  const toRemove = [];
  vrm.scene.traverse((obj) => {
    if (obj.userData?.isAccessoryRoot) toRemove.push(obj);
  });
  for (const obj of toRemove) obj.parent?.remove(obj);
}

/**
 * Attach one accessory mesh to the matching humanoid bone.
 * @param {import('@pixiv/three-vrm').VRM} vrm
 * @param {string} accessoryId
 * @param {string} [hex]
 * @param {string} [finish]
 * @param {string} [slot]
 */
function attachOne(vrm, accessoryId, hex = '#c45c5c', finish = 'silk', slot = '') {
  if (!accessoryId || accessoryId === 'acc-none') return null;

  const def = getAccessoryDef(accessoryId);
  if (!def || def.id === 'acc-none') return null;

  let boneName = def.bone;
  let node = vrm.humanoid.getNormalizedBoneNode(boneName);
  if (!node && boneName === BONE.UpperChest) {
    node = vrm.humanoid.getNormalizedBoneNode(BONE.Chest);
  }
  if (!node && boneName === BONE.Hips) {
    node =
      vrm.humanoid.getNormalizedBoneNode(BONE.Hips) ??
      vrm.humanoid.getNormalizedBoneNode(BONE.Spine);
  }
  if (!node && boneName === BONE.RightHand) {
    node =
      vrm.humanoid.getNormalizedBoneNode(BONE.RightHand) ??
      vrm.humanoid.getNormalizedBoneNode(BONE.RightLowerArm);
  }
  if (!node) node = vrm.humanoid.getNormalizedBoneNode(BONE.Head);
  if (!node) return null;

  const mesh = def.build(new THREE.Color(hex), finish);
  mesh.userData.isAccessoryRoot = true;
  mesh.userData.accessoryId = accessoryId;
  mesh.userData.accessorySlot = slot;
  mesh.traverse((c) => {
    if (c.isMesh) {
      c.castShadow = true;
      c.receiveShadow = true;
    }
  });
  node.add(mesh);
  return mesh;
}

/**
 * Multi-slot stacking — wear head + face + back + hand accessories at once.
 * @param {import('@pixiv/three-vrm').VRM} vrm
 * @param {Record<string, string>|string[]|string|null|undefined} slotsOrId
 * @param {string} [hex]
 * @param {string} [finish]
 */
export function applyAccessories(vrm, slotsOrId, hex = '#c45c5c', finish = 'silk') {
  clearAccessories(vrm);
  if (!slotsOrId) return [];

  /** @type {Record<string, string>} */
  let slots;
  if (typeof slotsOrId === 'string') {
    slots = { head: slotsOrId };
  } else if (Array.isArray(slotsOrId)) {
    slots = {};
    for (const id of slotsOrId) {
      const def = getAccessoryDef(id);
      const slot =
        def?.id === 'acc-choker' || def?.id === 'acc-glasses'
          ? 'face'
          : def?.id === 'acc-wings' || def?.id === 'acc-capelet'
            ? 'back'
            : def?.id === 'acc-shawl'
              ? 'shoulders'
              : def?.id === 'acc-sash'
                ? 'hips'
                : def?.id === 'acc-wand'
                  ? 'hand'
                  : 'head';
      slots[slot] = id;
    }
  } else {
    slots = slotsOrId;
  }

  const meshes = [];
  for (const [slot, id] of Object.entries(slots)) {
    const mesh = attachOne(vrm, id, hex, finish, slot);
    if (mesh) meshes.push(mesh);
  }
  return meshes;
}

/**
 * @deprecated Prefer applyAccessories for multi-slot stacking.
 * @param {import('@pixiv/three-vrm').VRM} vrm
 * @param {string} accessoryId
 * @param {string} [hex]
 * @param {string} [finish]
 */
export function applyAccessory(vrm, accessoryId, hex = '#c45c5c', finish = 'silk') {
  return applyAccessories(vrm, accessoryId, hex, finish)[0] ?? null;
}
