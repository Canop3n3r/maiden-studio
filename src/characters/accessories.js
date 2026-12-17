import * as THREE from 'three';
import { VRMHumanBoneName } from '@pixiv/three-vrm';

/**
 * Procedural bone-attached accessories that follow VRM humanoid bones.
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

function mat(color, finish = 'silk') {
  const metalness = finish === 'metallic' ? 0.75 : finish === 'leather' ? 0.15 : 0.08;
  const roughness = finish === 'metallic' ? 0.28 : finish === 'silk' ? 0.42 : finish === 'leather' ? 0.7 : 0.85;
  return new THREE.MeshStandardMaterial({
    color: color.clone(),
    metalness,
    roughness,
    side: THREE.DoubleSide,
  });
}

function ribbonBow(color, finish) {
  const g = new THREE.Group();
  g.name = 'acc-bow';
  const m = mat(color, finish);
  const left = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 10), m);
  left.scale.set(1.4, 0.7, 0.35);
  left.position.set(-0.05, 0, 0);
  const right = left.clone();
  right.position.set(0.05, 0, 0);
  const knot = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 8), m);
  const tailL = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.09, 0.01), m);
  tailL.position.set(-0.02, -0.055, 0);
  tailL.rotation.z = 0.35;
  const tailR = tailL.clone();
  tailR.position.set(0.02, -0.055, 0);
  tailR.rotation.z = -0.35;
  g.add(left, right, knot, tailL, tailR);
  g.position.set(0.08, 0.12, 0.02);
  g.rotation.set(0.2, 0.4, 0.3);
  return g;
}

function circlet(color, finish) {
  const g = new THREE.Group();
  g.name = 'acc-circlet';
  const m = mat(color, finish === 'matte' ? 'metallic' : finish);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.008, 10, 40), m);
  ring.rotation.x = Math.PI / 2.15;
  const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.018, 0), mat(color.clone().offsetHSL(0, 0, 0.15), 'metallic'));
  gem.position.set(0, 0.015, 0.09);
  g.add(ring, gem);
  g.position.set(0, 0.14, 0);
  return g;
}

function catEars(color, finish) {
  const g = new THREE.Group();
  g.name = 'acc-cat-ears';
  const m = mat(color, finish);
  const inner = mat(new THREE.Color('#f2b8b0'), 'silk');
  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.09, 4), m);
    ear.position.set(side * 0.075, 0.16, 0);
    ear.rotation.z = side * -0.25;
    ear.rotation.x = -0.15;
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.05, 4), inner);
    tip.position.set(side * 0.075, 0.145, 0.01);
    tip.rotation.copy(ear.rotation);
    tip.scale.setScalar(0.85);
    g.add(ear, tip);
  }
  return g;
}

function glasses(color, finish) {
  const g = new THREE.Group();
  g.name = 'acc-glasses';
  const m = mat(color, finish === 'silk' ? 'metallic' : finish);
  const lensMat = new THREE.MeshStandardMaterial({
    color: '#a8c8e8',
    transparent: true,
    opacity: 0.28,
    metalness: 0.4,
    roughness: 0.1,
  });
  for (const side of [-1, 1]) {
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.032, 0.004, 8, 24), m);
    rim.position.set(side * 0.038, 0.02, 0.1);
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.028, 20), lensMat);
    lens.position.copy(rim.position);
    lens.position.z += 0.001;
    g.add(rim, lens);
  }
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.006, 0.006), m);
  bridge.position.set(0, 0.02, 0.1);
  const armL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.005, 0.005), m);
  armL.position.set(-0.07, 0.02, 0.07);
  armL.rotation.y = 0.55;
  const armR = armL.clone();
  armR.position.x = 0.07;
  armR.rotation.y = -0.55;
  g.add(bridge, armL, armR);
  return g;
}

function choker(color, finish) {
  const g = new THREE.Group();
  g.name = 'acc-choker';
  const m = mat(color, finish);
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.008, 8, 32), m);
  band.rotation.x = Math.PI / 2;
  const pendant = new THREE.Mesh(new THREE.SphereGeometry(0.014, 12, 10), mat(color.clone().offsetHSL(0.05, 0.1, 0.2), 'metallic'));
  pendant.position.set(0, -0.02, 0.055);
  g.add(band, pendant);
  g.position.set(0, 0.02, 0.01);
  return g;
}

function capelet(color, finish) {
  const g = new THREE.Group();
  g.name = 'acc-capelet';
  const m = mat(color, finish);
  const cape = new THREE.Mesh(new THREE.SphereGeometry(0.22, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.45), m);
  cape.scale.set(1.05, 0.55, 0.85);
  cape.position.set(0, -0.05, -0.04);
  cape.rotation.x = 0.25;
  const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.035, 10, 24, Math.PI * 1.4), m);
  scarf.rotation.x = Math.PI / 2.4;
  scarf.position.set(0, 0.06, 0.02);
  g.add(cape, scarf);
  return g;
}

function wings(color, finish) {
  const g = new THREE.Group();
  g.name = 'acc-wings';
  const m = mat(color, finish);
  m.transparent = true;
  m.opacity = 0.88;
  for (const side of [-1, 1]) {
    const wing = new THREE.Mesh(new THREE.SphereGeometry(0.18, 14, 10, 0, Math.PI, 0, Math.PI * 0.7), m);
    wing.scale.set(0.35, 1.1, 0.55);
    wing.position.set(side * 0.12, 0.05, -0.12);
    wing.rotation.y = side * 0.55;
    wing.rotation.z = side * -0.25;
    wing.rotation.x = -0.2;
    g.add(wing);
  }
  return g;
}

/** @type {AccessoryDef[]} */
export const ACCESSORY_DEFS = [
  { id: 'acc-none', name: 'None', bone: BONE.Head, build: () => new THREE.Group() },
  { id: 'acc-bow', name: 'Hair Ribbon', bone: BONE.Head, build: ribbonBow },
  { id: 'acc-circlet', name: 'Silver Circlet', bone: BONE.Head, build: circlet },
  { id: 'acc-cat-ears', name: 'Cat Ears', bone: BONE.Head, build: catEars },
  { id: 'acc-glasses', name: 'Glasses', bone: BONE.Head, build: glasses },
  { id: 'acc-choker', name: 'Pendant Choker', bone: BONE.Neck, build: choker },
  { id: 'acc-capelet', name: 'Capelet / Scarf', bone: BONE.Chest, build: capelet },
  { id: 'acc-wings', name: 'Fairy Wings', bone: BONE.UpperChest, build: wings },
  { id: 'acc-earrings', name: 'Drop Earrings', bone: BONE.Head, build: (c, f) => {
    const g = new THREE.Group();
    const m = mat(c, f);
    for (const side of [-1, 1]) {
      const drop = new THREE.Mesh(new THREE.SphereGeometry(0.01, 8, 8), m);
      drop.position.set(side * 0.085, -0.02, 0.02);
      const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.03, 6), m);
      chain.position.set(side * 0.085, 0.0, 0.02);
      g.add(drop, chain);
    }
    return g;
  }},
  { id: 'acc-scarf', name: 'Scarf', bone: BONE.Neck, build: (c, f) => {
    const g = capelet(c, f);
    g.name = 'acc-scarf';
    g.children[0].visible = false;
    return g;
  }},
];

/**
 * @param {string} id
 */
export function getAccessoryDef(id) {
  return ACCESSORY_DEFS.find((a) => a.id === id) ?? ACCESSORY_DEFS[0];
}

/**
 * Attach / replace accessory meshes on a VRM character.
 * @param {import('@pixiv/three-vrm').VRM} vrm
 * @param {string} accessoryId
 * @param {string} [hex]
 * @param {string} [finish]
 */
export function applyAccessory(vrm, accessoryId, hex = '#c45c5c', finish = 'silk') {
  // Clear previous
  vrm.scene.traverse((obj) => {
    if (obj.userData?.isAccessoryRoot) {
      obj.parent?.remove(obj);
    }
  });

  if (!accessoryId || accessoryId === 'acc-none') return null;

  const def = getAccessoryDef(accessoryId);
  if (!def || def.id === 'acc-none') return null;

  let boneName = def.bone;
  let node = vrm.humanoid.getNormalizedBoneNode(boneName);
  if (!node && boneName === BONE.UpperChest) {
    boneName = BONE.Chest;
    node = vrm.humanoid.getNormalizedBoneNode(boneName);
  }
  if (!node) {
    node = vrm.humanoid.getNormalizedBoneNode(BONE.Head);
  }
  if (!node) return null;

  const color = new THREE.Color(hex);
  const mesh = def.build(color, finish);
  mesh.userData.isAccessoryRoot = true;
  mesh.traverse((c) => {
    if (c.isMesh) {
      c.castShadow = true;
      c.receiveShadow = true;
    }
  });
  node.add(mesh);
  return mesh;
}
