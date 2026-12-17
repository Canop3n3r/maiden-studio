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

/**
 * Procedural translucent butterfly/fairy wing texture (offscreen canvas).
 * @param {THREE.Color} color
 */
function makeWingTexture(color) {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, size, size);

  // Scalloped butterfly wing silhouette
  ctx.beginPath();
  ctx.moveTo(18, 128);
  ctx.bezierCurveTo(30, 40, 110, 20, 150, 55);
  ctx.bezierCurveTo(190, 20, 240, 50, 248, 100);
  ctx.bezierCurveTo(250, 130, 230, 150, 200, 155);
  ctx.bezierCurveTo(230, 170, 245, 200, 230, 230);
  ctx.bezierCurveTo(200, 250, 150, 230, 130, 200);
  ctx.bezierCurveTo(100, 240, 50, 220, 30, 180);
  ctx.bezierCurveTo(18, 160, 16, 140, 18, 128);
  ctx.closePath();

  const grd = ctx.createLinearGradient(20, 40, 240, 220);
  const c = `#${color.getHexString()}`;
  grd.addColorStop(0, 'rgba(255,255,255,0.55)');
  grd.addColorStop(0.35, c);
  grd.addColorStop(0.7, 'rgba(200,180,255,0.55)');
  grd.addColorStop(1, 'rgba(255,240,255,0.35)');
  ctx.fillStyle = grd;
  ctx.fill();

  // Delicate glowing veins
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 1.4;
  const veins = [
    [22, 128, 200, 90],
    [22, 128, 190, 160],
    [22, 128, 160, 210],
    [80, 100, 180, 60],
    [90, 140, 210, 130],
    [70, 160, 170, 200],
  ];
  for (const [x0, y0, x1, y1] of veins) {
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.quadraticCurveTo((x0 + x1) / 2 + 20, (y0 + y1) / 2 - 10, x1, y1);
    ctx.stroke();
  }

  // Soft edge glow
  ctx.strokeStyle = 'rgba(255,230,255,0.45)';
  ctx.lineWidth = 3;
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function wings(color, finish) {
  const g = new THREE.Group();
  g.name = 'acc-wings';
  g.userData.flutter = true;
  const tex = makeWingTexture(color);
  // Cutout (opaque path) — MToon body materials don't always write depth for transparent
  // queues, so alphaTest without transparent keeps wings strictly behind the silhouette.
  const m = new THREE.MeshStandardMaterial({
    map: tex,
    transparent: false,
    opacity: 1,
    alphaTest: 0.42,
    side: THREE.DoubleSide,
    depthTest: true,
    depthWrite: true,
    roughness: 0.4,
    metalness: 0.05,
    emissive: new THREE.Color('#e8e0ff'),
    emissiveIntensity: 0.14,
    color: new THREE.Color('#ffffff'),
  });
  void finish;
  for (const side of [-1, 1]) {
    const wing = new THREE.Group();
    wing.userData.flutterSide = side;
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.3), m.clone());
    pane.material.map = tex;
    pane.material.transparent = false;
    pane.material.depthTest = true;
    pane.material.depthWrite = true;
    pane.material.alphaTest = 0.42;
    pane.renderOrder = 0;
    if (side < 0) pane.scale.x = -1;
    pane.position.set(side * 0.11, -0.01, 0);
    wing.add(pane);
    // UpperChest +Z = camera-away back. Keep panes snug so 3/4 views show no floating gap.
    wing.position.set(side * 0.028, 0.02, 0.2);
    wing.rotation.y = side * -0.08;
    wing.rotation.z = side * -0.06;
    wing.rotation.x = 0.15;
    g.add(wing);
  }
  // Shoulder-blade height — root pulled tight (~0.03m) to the upper back
  g.position.set(0, 0.02, 0.03);
  g.scale.setScalar(0.92);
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

/** Delicate pearl & crystal necklace — collarbone hug, distinct beads + center crystal. */
function pearlNecklace(color, finish) {
  const g = new THREE.Group();
  g.name = 'acc-pearl-necklace';
  const pearl = mat(new THREE.Color('#f8f4f0'), 'silk', {
    emissive: '#fff8f0',
    emissiveIntensity: 0.14,
  });
  const crystal = mat(color, finish === 'matte' ? 'metallic' : finish, {
    emissive: '#fff0c8',
    emissiveIntensity: 0.42,
  });
  // Tight front collar near neck base / collarbone (normalized +Z ≈ face-forward)
  const n = 13;
  const r = 0.04;
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1);
    const a = -0.7 + t * 1.4;
    const mid = i === Math.floor(n / 2);
    const accent = mid || i % 4 === 2;
    const bead = new THREE.Mesh(
      new THREE.SphereGeometry(mid ? 0.006 : accent ? 0.0045 : 0.0038, 10, 8),
      accent ? crystal : pearl,
    );
    bead.position.set(
      Math.sin(a) * r,
      -0.04 + Math.cos(a) * 0.006,
      0.03 + Math.cos(a) * 0.012,
    );
    g.add(bead);
  }
  // Distinct center crystal pendant
  const drop = new THREE.Mesh(new THREE.OctahedronGeometry(0.008, 0), crystal);
  drop.position.set(0, -0.055, 0.042);
  drop.rotation.z = Math.PI / 4;
  const bail = new THREE.Mesh(new THREE.SphereGeometry(0.0034, 8, 6), pearl);
  bail.position.set(0, -0.046, 0.038);
  g.add(bail, drop);
  g.position.set(0, -0.028, 0.008);
  return g;
}

/** Smooth satin ribbon loop via extruded rounded path. */
function satinRibbonLoop(m, side = 1) {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.quadraticCurveTo(0.028 * side, 0.022, 0.05 * side, 0.008);
  shape.quadraticCurveTo(0.06 * side, -0.01, 0.042 * side, -0.028);
  shape.quadraticCurveTo(0.02 * side, -0.038, 0.004 * side, -0.016);
  shape.quadraticCurveTo(0.002 * side, -0.006, 0, 0);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.012,
    bevelEnabled: true,
    bevelThickness: 0.003,
    bevelSize: 0.003,
    bevelSegments: 2,
    curveSegments: 10,
  });
  const mesh = new THREE.Mesh(geo, m);
  mesh.rotation.y = side > 0 ? -0.15 : 0.15;
  return mesh;
}

/** Gently curved tapered silk tail. */
function satinRibbonTail(m, side = 1) {
  const shape = new THREE.Shape();
  shape.moveTo(-0.01, 0);
  shape.lineTo(0.01, 0);
  shape.quadraticCurveTo(0.014, -0.06, 0.006 * side, -0.12);
  shape.quadraticCurveTo(0.002 * side, -0.15, -0.004 * side, -0.14);
  shape.quadraticCurveTo(-0.012, -0.08, -0.01, 0);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.006,
    bevelEnabled: true,
    bevelThickness: 0.0015,
    bevelSize: 0.0015,
    bevelSegments: 1,
    curveSegments: 8,
  });
  const mesh = new THREE.Mesh(geo, m);
  mesh.position.set(side * 0.018, -0.02, 0.004);
  mesh.rotation.z = side * 0.18;
  mesh.rotation.x = 0.08;
  mesh.userData.bowTail = true;
  mesh.userData.bowTailSide = side;
  return mesh;
}

/** High-fashion anime dress bow — sculpted satin at the true back waist. */
function backSilkBow(color, finish) {
  const g = new THREE.Group();
  g.name = 'acc-back-bow';
  g.userData.bowSway = true;
  const m = mat(color, finish === 'matte' ? 'silk' : finish, {
    // Soft satin specular
  });
  m.roughness = Math.min(m.roughness ?? 0.4, 0.28);
  m.metalness = Math.max(m.metalness ?? 0.06, 0.12);
  if ('sheen' in m) {
    m.sheen = 0.85;
    m.sheenRoughness = 0.22;
    m.sheenColor = color.clone().offsetHSL(0, 0, 0.15);
  }
  const mDark = mat(color.clone().multiplyScalar(0.78), 'silk');
  mDark.roughness = 0.32;

  const left = satinRibbonLoop(m, -1);
  left.position.set(-0.008, 0.006, 0);
  const right = satinRibbonLoop(m, 1);
  right.position.set(0.008, 0.006, 0);
  const knot = new THREE.Mesh(new THREE.SphereGeometry(0.014, 12, 10), mDark);
  knot.scale.set(1.35, 0.9, 1.05);
  const wrap = new THREE.Mesh(new THREE.TorusGeometry(0.012, 0.004, 8, 16), m);
  wrap.rotation.x = Math.PI / 2;
  wrap.scale.set(1.2, 1, 0.85);
  const tailL = satinRibbonTail(m, -1);
  const tailR = satinRibbonTail(m, 1);
  g.add(left, right, knot, wrap, tailL, tailR);
  // Chest bone, offset down to dress sash / true waist — +Z is camera-away back
  g.position.set(0, -0.08, 0.12);
  g.rotation.y = 0;
  g.scale.setScalar(1.12);
  return g;
}

/** Three tiny glowing star crystals orbiting softly in 3D. */
function orbitStars(color, finish) {
  const g = new THREE.Group();
  g.name = 'acc-orbit-stars';
  g.userData.orbitStars = true;
  const starMat = mat(color, finish === 'matte' ? 'metallic' : finish, {
    emissive: '#fff0a0',
    emissiveIntensity: 0.7,
  });
  for (let i = 0; i < 3; i++) {
    const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.016, 0), starMat);
    star.userData.orbitIndex = i;
    star.userData.orbitPhase = (i / 3) * Math.PI * 2;
    g.add(star);
  }
  g.position.set(0, 0.15, 0);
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

/** Delicate slender double-ring halo with tiny star gems + soft bob. */
function filigreeHalo(color, finish) {
  const g = new THREE.Group();
  g.name = 'acc-filigree-halo';
  g.userData.haloBob = true;
  const gold = mat(color, finish === 'matte' ? 'metallic' : finish, {
    emissive: '#fff0c0',
    emissiveIntensity: 0.28,
  });
  const ringA = new THREE.Mesh(new THREE.TorusGeometry(0.078, 0.0032, 10, 48), gold);
  ringA.rotation.x = Math.PI / 2.15;
  const ringB = new THREE.Mesh(new THREE.TorusGeometry(0.062, 0.0026, 10, 40), gold);
  ringB.rotation.x = Math.PI / 2.05;
  ringB.position.y = 0.012;
  g.add(ringA, ringB);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const gem = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.007, 0),
      mat(color.clone().offsetHSL(0.05, 0.1, 0.15), 'metallic', {
        emissive: '#fff8d0',
        emissiveIntensity: 0.55,
      }),
    );
    gem.position.set(Math.sin(a) * 0.078, 0.01 + Math.cos(a) * 0.004, Math.cos(a) * 0.078);
    gem.userData.haloGem = true;
    gem.userData.haloPhase = a;
    g.add(gem);
  }
  g.position.set(0, 0.2, 0.01);
  return g;
}

/** Sculpted plush ribbon ears on a slim headband + tiny bell. */
function plushRibbonEars(color, finish) {
  const g = new THREE.Group();
  g.name = 'acc-plush-ears';
  const band = new THREE.Mesh(
    new THREE.TorusGeometry(0.088, 0.006, 8, 32, Math.PI * 1.2),
    mat(color.clone().multiplyScalar(0.85), finish),
  );
  band.rotation.x = Math.PI / 2.15;
  band.position.set(0, 0.12, 0.005);
  g.add(band);
  const outer = mat(color, finish);
  const inner = mat(new THREE.Color('#f2c4bc'), 'silk');
  for (const side of [-1, 1]) {
    const ear = new THREE.Group();
    const shell = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.085, 7), outer);
    shell.rotation.x = -0.22;
    const fluff = new THREE.Mesh(new THREE.ConeGeometry(0.024, 0.05, 6), inner);
    fluff.position.set(0, -0.008, 0.01);
    fluff.scale.set(0.9, 0.88, 0.72);
    ear.add(shell, fluff);
    // Sit clearly above the crown so hair doesn't bury them
    ear.position.set(side * 0.078, 0.175, -0.015);
    ear.rotation.z = side * -0.32;
    ear.rotation.y = side * 0.12;
    g.add(ear);
  }
  const bell = new THREE.Mesh(
    new THREE.SphereGeometry(0.01, 10, 8),
    mat(new THREE.Color('#e0c35a'), 'metallic', { emissive: '#fff0a0', emissiveIntensity: 0.35 }),
  );
  bell.position.set(0.025, 0.11, 0.055);
  const clapper = new THREE.Mesh(new THREE.SphereGeometry(0.0035, 6, 6), mat(new THREE.Color('#c8a050'), 'metallic'));
  clapper.position.set(0.025, 0.096, 0.055);
  g.add(bell, clapper);
  return g;
}

/** Tiny glowing crystal star-lantern orbiting/bobbing beside the shoulder. */
function starlightLantern(color, finish) {
  const g = new THREE.Group();
  g.name = 'acc-star-lantern';
  g.userData.lanternBob = true;
  const frame = mat(color, finish === 'matte' ? 'metallic' : finish, {
    emissive: '#fff0c0',
    emissiveIntensity: 0.45,
  });
  const glow = mat(new THREE.Color('#fff8e0'), 'silk', {
    transparent: true,
    opacity: 0.55,
    emissive: '#ffe8a0',
    emissiveIntensity: 0.7,
  });
  const cage = new THREE.Mesh(new THREE.OctahedronGeometry(0.028, 0), frame);
  const core = new THREE.Mesh(new THREE.SphereGeometry(0.014, 10, 8), glow);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.0025, 8, 20), frame);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.02;
  const hook = new THREE.Mesh(new THREE.TorusGeometry(0.008, 0.0018, 6, 12, Math.PI), frame);
  hook.position.y = 0.032;
  g.add(cage, core, ring, hook);
  // Shoulder-side orbit rest pose (animated in updateAccessoryMotion)
  g.position.set(0.22, 0.05, 0.08);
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
  { id: 'acc-filigree-halo', name: 'Celestial Filigree Halo', bone: BONE.Head, build: filigreeHalo },
  { id: 'acc-plush-ears', name: 'Plush Ribbon Ears', bone: BONE.Head, build: plushRibbonEars },
  { id: 'acc-wings', name: 'Fairy Wings', bone: BONE.UpperChest, build: wings },
  { id: 'acc-wand', name: 'Star Wand', bone: BONE.RightHand, build: wand },
  { id: 'acc-capelet', name: 'Capelet', bone: BONE.Chest, build: capelet },
  { id: 'acc-pearl-necklace', name: 'Pearl & Crystal Necklace', bone: BONE.Neck, build: pearlNecklace },
  { id: 'acc-back-bow', name: 'Back Silk Bow', bone: BONE.Chest, build: backSilkBow },
  { id: 'acc-orbit-stars', name: 'Orbiting Star Charms', bone: BONE.UpperChest, build: orbitStars },
  { id: 'acc-star-lantern', name: 'Starlight Lantern Familiar', bone: BONE.UpperChest, build: starlightLantern },
  // Legacy aliases (migrate UFO shawl/sash → new luxury pieces)
  { id: 'acc-shawl', name: 'Pearl & Crystal Necklace', bone: BONE.Neck, build: pearlNecklace },
  { id: 'acc-sash', name: 'Back Silk Bow', bone: BONE.Chest, build: backSilkBow },
  { id: 'acc-scarf', name: 'Scarf', bone: BONE.Neck, build: scarf },
  { id: 'acc-earrings', name: 'Drop Earrings', bone: BONE.Head, build: earrings },
];

/**
 * Animate fluttering wings + orbiting star charms attached to a VRM.
 * @param {import('@pixiv/three-vrm').VRM} vrm
 * @param {number} dt
 * @param {number} time
 */
export function updateAccessoryMotion(vrm, dt, time) {
  if (!vrm?.scene) return;
  vrm.scene.traverse((obj) => {
    if (obj.userData?.flutter) {
      for (const child of obj.children) {
        if (child.userData?.flutterSide == null) continue;
        const side = child.userData.flutterSide;
        const flap = Math.sin(time * 2.4 + side) * 0.05;
        child.rotation.y = side * (-0.1 + flap);
        child.rotation.z = side * (-0.08 + flap * 0.2);
      }
    }
    if (obj.userData?.orbitStars) {
      for (const child of obj.children) {
        if (child.userData?.orbitIndex == null) continue;
        const phase = (child.userData.orbitPhase ?? 0) + time * 1.1;
        const r = 0.22 + (child.userData.orbitIndex % 2) * 0.04;
        child.position.set(
          Math.cos(phase) * r,
          0.05 + Math.sin(phase * 1.7) * 0.08,
          Math.sin(phase) * r * 0.7 - 0.05,
        );
        child.rotation.y += dt * 2;
        child.rotation.x += dt * 1.2;
      }
    }
    if (obj.userData?.haloBob) {
      obj.position.y = 0.2 + Math.sin(time * 1.6) * 0.012;
      for (const child of obj.children) {
        if (!child.userData?.haloGem) continue;
        const phase = (child.userData.haloPhase ?? 0) + time * 0.8;
        child.position.y = 0.01 + Math.sin(phase) * 0.006;
        child.rotation.y += dt * 1.5;
      }
    }
    if (obj.userData?.lanternBob) {
      const phase = time * 1.35;
      obj.position.set(
        0.2 + Math.cos(phase * 0.7) * 0.04,
        0.04 + Math.sin(phase) * 0.035,
        0.06 + Math.sin(phase * 0.55) * 0.03,
      );
      obj.rotation.y += dt * 0.8;
      obj.rotation.z = Math.sin(phase * 1.2) * 0.12;
    }
    if (obj.userData?.bowSway) {
      for (const child of obj.children) {
        if (!child.userData?.bowTail) continue;
        const side = child.userData.bowTailSide ?? 1;
        child.rotation.z = side * (0.18 + Math.sin(time * 1.8 + side) * 0.04);
        child.rotation.x = 0.08 + Math.sin(time * 1.4) * 0.03;
      }
    }
  });
}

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
  if (!node && (boneName === BONE.Hips || boneName === BONE.Spine)) {
    node =
      vrm.humanoid.getNormalizedBoneNode(BONE.Spine) ??
      vrm.humanoid.getNormalizedBoneNode(BONE.Hips) ??
      vrm.humanoid.getNormalizedBoneNode(BONE.Chest);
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
        def?.id === 'acc-choker' ||
        def?.id === 'acc-glasses' ||
        def?.id === 'acc-pearl-necklace' ||
        def?.id === 'acc-shawl'
          ? 'face'
          : def?.id === 'acc-wings' || def?.id === 'acc-capelet'
            ? 'back'
            : def?.id === 'acc-orbit-stars' || def?.id === 'acc-star-lantern'
              ? 'shoulders'
              : def?.id === 'acc-back-bow' || def?.id === 'acc-sash'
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
