import * as THREE from 'three';
import { createFabricMaterial, disposeMaterial } from './materials.js';
import { getItem, isDressOutfit } from '../core/wardrobe-catalog.js';
import { createSpringChain } from '../core/springs.js';
import { buildHairStyle } from './hair.js';

/**
 * @param {object} character
 * @param {import('../core/wardrobe-catalog.js').Outfit} outfit
 */
export function applyOutfit(character, outfit) {
  clearWardrobe(character);

  const color = (cat, fallback) => outfit.colors[cat] ?? fallback;
  const finish = (cat, fallback = 'matte') => outfit.finishes[cat] ?? fallback;

  const hairItem = getItem(outfit.hair);
  character.wardrobe.hair = buildHairStyle(
    character,
    hairItem?.id ?? 'hair-waves',
    color('hair', hairItem?.defaultColor ?? '#3d2317'),
    outfit,
  );

  const topItem = getItem(outfit.top);
  character.wardrobe.top = buildTop(
    character,
    topItem?.id ?? 'top-sweater',
    color('top', topItem?.defaultColor ?? '#cfc4bb'),
    finish('top', topItem?.defaultFinish),
    outfit,
  );

  if (!isDressOutfit(outfit)) {
    const bottomItem = getItem(outfit.bottom);
    character.wardrobe.bottom = buildBottom(
      character,
      bottomItem?.id ?? 'bottom-pleated',
      color('bottom', bottomItem?.defaultColor ?? '#2c4a6e'),
      finish('bottom', bottomItem?.defaultFinish),
    );
  }

  const outerItem = getItem(outfit.outerwear);
  if (outerItem && outerItem.id !== 'outer-none') {
    character.wardrobe.outerwear = buildOuterwear(
      character,
      outerItem.id,
      color('outerwear', outerItem.defaultColor ?? '#3a3238'),
      finish('outerwear', outerItem.defaultFinish),
    );
  }

  const feetItem = getItem(outfit.footwear);
  character.wardrobe.footwear = buildFootwear(
    character,
    feetItem?.id ?? 'feet-sneakers',
    color('footwear', feetItem?.defaultColor ?? '#f6ebe3'),
    finish('footwear', feetItem?.defaultFinish),
  );

  const accItem = getItem(outfit.accessory);
  if (accItem && accItem.id !== 'acc-none') {
    character.wardrobe.accessory = buildAccessory(
      character,
      accItem.id,
      color('accessory', accItem.defaultColor ?? '#e0c35a'),
      finish('accessory', accItem.defaultFinish),
    );
  }

  if (character.id === 'clara') {
    character.wardrobe.necklace = buildClaraNecklace(character);
  }

  character.outfit = outfit;
}

function clearWardrobe(character) {
  const slots = ['hair', 'top', 'bottom', 'outerwear', 'footwear', 'accessory', 'necklace'];
  for (const slot of slots) {
    const entry = character.wardrobe[slot];
    if (!entry) continue;
    for (const extra of entry.group?.userData?.extras ?? []) {
      extra.parent?.remove(extra);
      extra.geometry?.dispose();
      disposeMaterial(extra.material);
    }
    entry.group?.parent?.remove(entry.group);
    entry.group?.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
      disposeMaterial(o.material);
    });
    character.wardrobe[slot] = null;
  }
  character.secondary = character.secondary.filter((s) => s.kind === 'body');
  character.interactables = [...(character.body?.interact ?? [])];
}

function stepLocalChain(chain, rootTarget, dt) {
  const next = [];
  const d = Math.min(Math.max(dt, 0), 0.05);
  for (let i = 0; i < chain.length; i++) {
    const target = i === 0 ? rootTarget : next[i - 1].pos * 0.85;
    const s = chain[i];
    const force = -s.stiffness * (s.pos - target) - s.damping * s.vel;
    const vel = s.vel + force * d;
    next.push({ ...s, pos: s.pos + vel * d, vel, target });
  }
  return next;
}

function solidCylinder(rTop, rBot, h, mat, radial = 20) {
  return new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, h, radial, 1, false), mat);
}

function buildTop(character, id, hex, finish, outfit) {
  const mat = createFabricMaterial(hex, finish);
  const group = new THREE.Group();
  group.userData.extras = [];

  if (id === 'top-crop') {
    const crop = solidCylinder(0.128, 0.12, 0.17, mat, 24);
    crop.position.y = 0.05;
    group.add(crop);
    for (const bone of ['l_upperArm', 'r_upperArm']) {
      const sleeve = solidCylinder(0.05, 0.042, 0.32, mat, 14);
      sleeve.position.y = -0.13;
      character.rig.bones[bone].add(sleeve);
      group.userData.extras.push(sleeve);
    }
    for (const bone of ['l_lowerArm', 'r_lowerArm']) {
      const cuff = solidCylinder(0.04, 0.037, 0.2, mat, 12);
      cuff.position.y = -0.08;
      character.rig.bones[bone].add(cuff);
      group.userData.extras.push(cuff);
    }
  } else if (id === 'top-tunic') {
    const tunic = new THREE.Mesh(latheDress(0.135, 0.48, 1.08), mat);
    tunic.position.y = -0.1;
    group.add(tunic);
  } else if (id === 'top-sundress' || id === 'top-corset-gown') {
    const cream = createFabricMaterial(outfit?.colors?.bottom ?? '#f2ece0', 'silk');
    // Midi length — reach mid-calf from chest attachment
    const under = new THREE.Mesh(latheDress(0.13, 0.95, 1.25), cream);
    under.position.y = -0.35;
    group.add(under);
    const wrap = new THREE.Mesh(latheDress(0.14, 0.55, 1.3), mat);
    wrap.position.y = -0.12;
    group.add(wrap);
    // Cream sleeves for Lyra
    for (const bone of ['l_upperArm', 'r_upperArm']) {
      const sleeve = solidCylinder(0.048, 0.04, 0.3, cream, 12);
      sleeve.position.y = -0.12;
      character.rig.bones[bone].add(sleeve);
      group.userData.extras.push(sleeve);
    }
    for (const bone of ['l_lowerArm', 'r_lowerArm']) {
      const cuff = solidCylinder(0.038, 0.036, 0.2, cream, 12);
      cuff.position.y = -0.08;
      character.rig.bones[bone].add(cuff);
      group.userData.extras.push(cuff);
    }
    const sash = new THREE.Mesh(
      new THREE.TorusGeometry(0.125, 0.024, 10, 28),
      createFabricMaterial('#c4a060', 'silk'),
    );
    sash.rotation.x = Math.PI / 2;
    sash.position.y = 0.0;
    group.add(sash);
    const sashTail = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.014, 0.2, 4, 8),
      createFabricMaterial('#c4a060', 'silk'),
    );
    sashTail.position.set(0.12, -0.12, 0.06);
    sashTail.rotation.z = 0.45;
    group.add(sashTail);
    addClothSpring(character, wrap, 'skirt');
  } else {
    const sweater = solidCylinder(0.132, 0.122, 0.3, mat, 22);
    group.add(sweater);
    for (const bone of ['l_upperArm', 'r_upperArm']) {
      const sleeve = solidCylinder(0.05, 0.042, 0.28, mat, 12);
      sleeve.position.y = -0.1;
      character.rig.bones[bone].add(sleeve);
      group.userData.extras.push(sleeve);
    }
  }

  character.rig.bones.chest.add(group);
  tagClothes(group, 'torso', character);
  for (const extra of group.userData.extras) {
    extra.userData.zone = 'arm';
    extra.userData.interact = true;
    extra.castShadow = true;
    character.interactables.push(extra);
  }
  return { group, mat };
}

function buildBottom(character, id, hex, finish) {
  const mat = createFabricMaterial(hex, finish);
  const group = new THREE.Group();
  group.userData.extras = [];

  if (id === 'bottom-jeans' || id === 'bottom-leggings') {
    for (const bone of ['l_thigh', 'r_thigh']) {
      const pant = solidCylinder(0.07, id === 'bottom-leggings' ? 0.05 : 0.055, 0.44, mat, 14);
      pant.position.y = -0.19;
      character.rig.bones[bone].add(pant);
      group.userData.extras.push(pant);
    }
    for (const bone of ['l_calf', 'r_calf']) {
      const pant = solidCylinder(0.052, 0.044, 0.4, mat, 12);
      pant.position.y = -0.15;
      character.rig.bones[bone].add(pant);
      group.userData.extras.push(pant);
    }
    character.rig.bones.pelvis.add(group);
    for (const extra of group.userData.extras) {
      extra.userData.zone = 'leg';
      extra.userData.interact = true;
      character.interactables.push(extra);
    }
    return { group, mat };
  }

  const flare = id === 'bottom-fantasy-skirt' ? 1.5 : 1.35;
  const h = id === 'bottom-fantasy-skirt' ? 0.4 : 0.3;
  const skirt = new THREE.Mesh(latheDress(0.145, h, flare), mat);
  skirt.position.y = -0.05;
  group.add(skirt);
  character.rig.bones.skirtRoot.add(group);
  addClothSpring(character, skirt, 'skirt');
  tagClothes(group, 'skirt', character);
  return { group, mat };
}

function buildOuterwear(character, id, hex, finish) {
  const mat = createFabricMaterial(hex, finish);
  const group = new THREE.Group();
  group.userData.extras = [];

  if (id === 'outer-cloak') {
    const cloak = new THREE.Mesh(latheDress(0.19, 0.72, 1.35), mat);
    cloak.position.set(0, -0.16, -0.05);
    cloak.scale.z = 0.75;
    group.add(cloak);
    character.rig.bones.cloakRoot.add(group);
    addClothSpring(character, cloak, 'cloak');
    tagClothes(group, 'cloak', character);
  } else if (id === 'outer-shawl') {
    // Lavender capelet — solid draped form (keep clear of dress silhouette)
    const cape = new THREE.Mesh(new THREE.SphereGeometry(0.18, 24, 16, 0, Math.PI * 2, 0.2, Math.PI * 0.4), mat);
    cape.position.set(0, 0.06, -0.03);
    cape.scale.set(1.15, 0.65, 1.05);
    group.add(cape);
    for (const side of [-1, 1]) {
      const drape = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.26, 6, 12), mat);
      drape.position.set(side * 0.13, -0.1, 0.02);
      drape.rotation.z = side * 0.35;
      group.add(drape);
      addClothSpring(character, drape, 'cloak');
    }
    character.rig.bones.chest.add(group);
    tagClothes(group, 'shoulder', character);
  } else {
    // Cropped high-collar moto jacket
    const jacket = solidCylinder(0.148, 0.14, 0.22, mat, 22);
    jacket.position.y = 0.05;
    group.add(jacket);
    const collar = solidCylinder(0.07, 0.09, 0.07, mat, 16);
    collar.position.y = 0.16;
    group.add(collar);
    const claspMat = createFabricMaterial('#c8d0d8', 'metallic');
    for (let i = 0; i < 3; i++) {
      const clasp = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.01, 0.014), claspMat);
      clasp.position.set(0, 0.11 - i * 0.04, 0.145);
      group.add(clasp);
    }
    for (const bone of ['l_upperArm', 'r_upperArm']) {
      const sleeve = solidCylinder(0.056, 0.048, 0.3, mat, 12);
      sleeve.position.y = -0.11;
      character.rig.bones[bone].add(sleeve);
      group.userData.extras.push(sleeve);
    }
    character.rig.bones.chest.add(group);
    tagClothes(group, 'torso', character);
  }
  return { group, mat };
}

function buildFootwear(character, id, hex, finish) {
  const mat = createFabricMaterial(hex, finish);
  const group = new THREE.Group();
  const extras = [];

  for (const bone of ['l_foot', 'r_foot']) {
    const calfBone = bone === 'l_foot' ? 'l_calf' : 'r_calf';
    let shoe;
    if (id === 'feet-heels') {
      shoe = new THREE.Mesh(new THREE.SphereGeometry(0.042, 14, 12), mat);
      shoe.scale.set(1.0, 0.5, 1.55);
      shoe.position.set(0, 0, 0.03);
      const lace = new THREE.Mesh(
        new THREE.TorusGeometry(0.038, 0.005, 6, 14),
        createFabricMaterial('#e8e0d4', 'matte'),
      );
      lace.rotation.x = Math.PI / 2;
      lace.position.y = 0.06;
      character.rig.bones[calfBone].add(lace);
      extras.push(lace);
    } else if (id === 'feet-fantasy') {
      shoe = solidCylinder(0.05, 0.055, 0.1, mat, 12);
      shoe.position.y = 0.03;
      const shaft = solidCylinder(0.052, 0.05, 0.3, mat, 12);
      shaft.position.y = 0.14;
      character.rig.bones[calfBone].add(shaft);
      extras.push(shaft);
      const sole = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.03, 0.16), mat);
      sole.position.set(0, -0.04, 0.03);
      shoe.add(sole);
      const heel = solidCylinder(0.012, 0.018, 0.075, mat, 8);
      heel.position.set(0, -0.055, -0.045);
      shoe.add(heel);
    } else if (id === 'feet-boots') {
      shoe = solidCylinder(0.048, 0.052, 0.11, mat, 12);
      shoe.position.y = 0.03;
      const sole = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.028, 0.15), mat);
      sole.position.set(0, -0.04, 0.03);
      shoe.add(sole);
      const heel = solidCylinder(0.016, 0.02, 0.05, mat, 8);
      heel.position.set(0, -0.04, -0.04);
      shoe.add(heel);
      const strap = new THREE.Mesh(
        new THREE.TorusGeometry(0.042, 0.007, 6, 14),
        createFabricMaterial('#5a3828', 'leather'),
      );
      strap.rotation.x = Math.PI / 2;
      strap.position.y = 0.02;
      shoe.add(strap);
    } else {
      shoe = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.045, 0.15), mat);
      shoe.position.set(0, 0, 0.03);
    }
    character.rig.bones[bone].add(shoe);
    extras.push(shoe);
    shoe.userData.zone = 'foot';
    shoe.userData.interact = true;
    shoe.castShadow = true;
    character.interactables.push(shoe);
  }

  group.userData.extras = extras;
  character.rig.bones.pelvis.add(group);
  return { group, mat };
}

function buildAccessory(character, id, hex, finish) {
  const mat = createFabricMaterial(hex, finish);
  const group = new THREE.Group();

  if (id === 'acc-glasses') {
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.028, 0.004, 6, 16), mat);
    const rim2 = rim.clone();
    rim.position.set(-0.038, 0.035, 0.11);
    rim2.position.set(0.038, 0.035, 0.11);
    group.add(rim, rim2);
    character.rig.bones.head.add(group);
  } else if (id === 'acc-circlet') {
    const circlet = new THREE.Mesh(new THREE.TorusGeometry(0.112, 0.006, 8, 32), mat);
    circlet.rotation.x = Math.PI / 2.15;
    circlet.position.y = 0.12;
    group.add(circlet);
    const peak = new THREE.Mesh(new THREE.ConeGeometry(0.012, 0.028, 6), mat);
    peak.position.set(0, 0.145, 0.085);
    group.add(peak);
    character.rig.bones.head.add(group);
  } else if (id === 'acc-bow') {
    const studMat = createFabricMaterial('#e0c35a', 'metallic');
    for (const x of [-0.12, 0.12]) {
      const stud = new THREE.Mesh(new THREE.SphereGeometry(0.008, 8, 8), studMat);
      stud.position.set(x, 0, 0.02);
      group.add(stud);
    }
    character.rig.bones.head.add(group);
  } else if (id === 'acc-scarf') {
    const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.025, 8, 16, Math.PI * 1.5), mat);
    scarf.position.set(0, 0.02, 0.04);
    group.add(scarf);
    character.rig.bones.neck.add(group);
  } else if (id === 'acc-earrings') {
    for (const x of [-0.12, 0.12]) {
      const hook = new THREE.Mesh(new THREE.SphereGeometry(0.006, 6, 6), mat);
      hook.position.set(x, 0, 0.02);
      const drop = new THREE.Mesh(new THREE.OctahedronGeometry(0.015, 0), mat);
      drop.position.set(x, -0.038, 0.02);
      drop.scale.set(0.55, 1.5, 0.35);
      group.add(hook, drop);
    }
    character.rig.bones.head.add(group);
  }

  tagClothes(group, 'face', character);
  return { group, mat };
}

function buildClaraNecklace(character) {
  const mat = createFabricMaterial('#e0c35a', 'metallic');
  const group = new THREE.Group();
  const chain = new THREE.Mesh(new THREE.TorusGeometry(0.072, 0.0035, 6, 28, Math.PI * 1.25), mat);
  chain.position.set(0, 0.015, 0.055);
  chain.rotation.x = 0.55;
  const pendant = new THREE.Mesh(new THREE.SphereGeometry(0.013, 12, 10), mat);
  pendant.position.set(0, -0.025, 0.125);
  group.add(chain, pendant);
  character.rig.bones.neck.add(group);
  return { group, mat };
}

function latheDress(r, h, flare) {
  const pts = [
    new THREE.Vector2(r * 0.75, h * 0.5),
    new THREE.Vector2(r * 1.0, h * 0.25),
    new THREE.Vector2(r * 0.98, 0),
    new THREE.Vector2(r * flare * 0.9, -h * 0.35),
    new THREE.Vector2(r * flare, -h * 0.5),
  ];
  const geo = new THREE.LatheGeometry(pts, 36);
  geo.computeVertexNormals();
  return geo;
}

function addClothSpring(character, mesh, kind) {
  const chain = createSpringChain(3, { stiffness: 40, damping: 9 });
  character.secondary.push({
    kind,
    chain,
    mesh,
    update(dt, impulse = 0) {
      this.chain = stepLocalChain(this.chain, impulse, dt);
      const a = this.chain[0]?.pos ?? 0;
      const b = this.chain[1]?.pos ?? 0;
      mesh.rotation.x = a * 0.45;
      mesh.rotation.y = b * 0.3;
      mesh.rotation.z = a * 0.18;
    },
  });
}

function tagClothes(group, zone, character) {
  group.traverse((o) => {
    if (o.isMesh) {
      o.userData.zone = zone;
      o.userData.interact = true;
      o.castShadow = true;
      o.receiveShadow = true;
      character.interactables.push(o);
    }
  });
}
