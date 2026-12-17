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
  /** @type {ConstructorParameters<typeof THREE.MeshStandardMaterial>[0]} */
  const params = {
    color: color.clone(),
    metalness,
    roughness,
    side: THREE.DoubleSide,
    transparent: Boolean(opts.transparent),
    opacity: opts.opacity ?? 1,
  };
  if (opts.emissive) {
    params.emissive = new THREE.Color(opts.emissive);
    params.emissiveIntensity = opts.emissiveIntensity ?? 0.12;
  }
  return new THREE.MeshStandardMaterial(params);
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
    depthTest: true,
    depthWrite: false,
  });
  // Camera-facing face plane is local -Z after VRM π flip
  for (const side of [-1, 1]) {
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.026, 0.0032, 8, 28), m);
    rim.position.set(side * 0.034, 0.055, -0.1);
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.023, 24), lensMat);
    lens.position.set(side * 0.034, 0.055, -0.101);
    lens.rotation.y = Math.PI;
    g.add(rim, lens);
  }
  const bridge = new THREE.Mesh(new THREE.CylinderGeometry(0.0025, 0.0025, 0.016, 8), m);
  bridge.rotation.z = Math.PI / 2;
  bridge.position.set(0, 0.057, -0.1);
  for (const side of [-1, 1]) {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.0035, 0.0035), m);
    arm.position.set(side * 0.062, 0.055, -0.065);
    arm.rotation.y = side * 0.65;
    g.add(arm);
  }
  g.add(bridge);
  return g;
}

/** Slender gold / rose-gold wire-frame round anime glasses with tinted lenses. */
function wireFrameGlasses(color, finish) {
  const g = new THREE.Group();
  g.name = 'acc-wire-glasses';
  const wire = mat(color.clone().offsetHSL(0.02, 0.12, 0.08), finish === 'silk' ? 'metallic' : finish);
  const lensTint = color.clone().offsetHSL(0.45, -0.15, 0.35);
  const lensMat = new THREE.MeshStandardMaterial({
    color: lensTint,
    transparent: true,
    opacity: 0.34,
    metalness: 0.12,
    roughness: 0.1,
    // Keep depthTest so hair/face occlude correctly, but sit clearly in front of nose
    depthTest: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  // Empirically: Head +Z sits on the BACK of the skull after VRM π flip.
  // Camera-facing face plane is local -Z (same as pearl necklace on Neck).
  // Raise to eye / nose-bridge height (0.008 sat on the mouth/chin).
  const eyeY = 0.058;
  const eyeZ = -0.112;
  const eyeSep = 0.036;
  const rimR = 0.027;
  for (const side of [-1, 1]) {
    const rim = new THREE.Mesh(new THREE.TorusGeometry(rimR, 0.0026, 10, 36), wire);
    rim.position.set(side * eyeSep, eyeY, eyeZ);
    const lens = new THREE.Mesh(new THREE.CircleGeometry(rimR - 0.002, 28), lensMat);
    lens.position.set(side * eyeSep, eyeY, eyeZ - 0.0015);
    lens.rotation.y = Math.PI; // face outward toward camera
    g.add(rim, lens);
  }
  const bridge = new THREE.Mesh(new THREE.CylinderGeometry(0.0018, 0.0018, 0.016, 8), wire);
  bridge.rotation.z = Math.PI / 2;
  bridge.position.set(0, eyeY + 0.002, eyeZ);
  const nosePad = new THREE.Mesh(new THREE.SphereGeometry(0.0038, 8, 6), wire);
  nosePad.scale.set(0.75, 1.2, 0.55);
  nosePad.position.set(0, eyeY - 0.015, eyeZ + 0.01);
  for (const side of [-1, 1]) {
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.0018, 0.0018, 0.064, 8), wire);
    arm.rotation.z = Math.PI / 2;
    arm.rotation.y = side * 0.7;
    arm.position.set(side * 0.064, eyeY, -0.072);
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.0034, 8, 6), wire);
    tip.position.set(side * 0.088, eyeY - 0.005, -0.038);
    g.add(arm, tip);
  }
  g.add(bridge, nosePad);
  // Sit cleanly on the nose bridge for Face/Upper close-ups
  g.position.set(0, 0.002, 0);
  g.scale.setScalar(1.05);
  return g;
}

/** Delicate sculpted silk ribbon bow attached to the side of the head bone. */
function sideSilkRibbon(color, finish) {
  const g = new THREE.Group();
  g.name = 'acc-side-ribbon';
  const m = mat(color, finish);
  const mDark = mat(color.clone().multiplyScalar(0.78), finish);
  const mHi = mat(color.clone().offsetHSL(0, -0.05, 0.12), finish === 'matte' ? 'silk' : finish);

  const left = ribbonLoop(m, 1.15, 0.78, 0.48);
  left.rotation.set(0.2, 0.65, 0.95);
  left.position.set(-0.02, 0.004, 0);
  const right = ribbonLoop(mHi, 1.15, 0.78, 0.48);
  right.rotation.set(0.2, -0.65, -0.95);
  right.position.set(0.02, 0.004, 0);

  const knot = new THREE.Mesh(new THREE.SphereGeometry(0.011, 12, 10), mDark);
  knot.scale.set(1.2, 0.78, 0.65);

  const wrap = new THREE.Mesh(new THREE.TorusGeometry(0.012, 0.0035, 8, 16, Math.PI * 1.4), m);
  wrap.rotation.x = Math.PI / 2;
  wrap.scale.set(1.1, 0.7, 1);

  const tailGeo = new THREE.BoxGeometry(0.014, 0.068, 0.0035);
  const tailL = new THREE.Mesh(tailGeo, m);
  tailL.position.set(-0.014, -0.038, 0.002);
  tailL.rotation.z = 0.32;
  const tipL = new THREE.Mesh(new THREE.ConeGeometry(0.009, 0.016, 4), m);
  tipL.position.set(-0.024, -0.072, 0.002);
  tipL.rotation.z = 0.32;

  const tailR = new THREE.Mesh(tailGeo, mHi);
  tailR.position.set(0.014, -0.038, 0.002);
  tailR.rotation.z = -0.32;
  const tipR = new THREE.Mesh(new THREE.ConeGeometry(0.009, 0.016, 4), mHi);
  tipR.position.set(0.024, -0.072, 0.002);
  tipR.rotation.z = -0.32;

  g.add(left, right, knot, wrap, tailL, tipL, tailR, tipR);
  // Temple / side-of-head — slight -Z toward camera so it isn't buried in hair
  g.position.set(0.092, 0.135, -0.022);
  g.rotation.set(0.06, -0.28, 0.16);
  g.scale.setScalar(1.1);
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
    wing.position.set(side * 0.026, 0.015, 0.15);
    wing.rotation.y = side * -0.08;
    wing.rotation.z = side * -0.06;
    wing.rotation.x = 0.12;
    g.add(wing);
  }
  // Shoulder-blade height — root pulled tight (~0.02m) to the upper back
  g.position.set(0, 0.015, 0.02);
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

/** Delicate pearl & crystal necklace — ~16 gleaming beads + faceted crystal drop. */
function pearlNecklace(color, finish) {
  const g = new THREE.Group();
  g.name = 'acc-pearl-necklace';
  const pearl = mat(new THREE.Color('#f8f4f0'), 'silk', {
    emissive: '#fff8f0',
    emissiveIntensity: 0.22,
  });
  pearl.roughness = 0.22;
  pearl.metalness = 0.18;
  const crystal = mat(color, finish === 'matte' ? 'metallic' : finish, {
    emissive: '#fff0c8',
    emissiveIntensity: 0.55,
  });
  crystal.roughness = 0.18;
  crystal.metalness = 0.55;
  // Snug collarbone curve — individual gleaming pearl beads (face-forward +Z)
  // Mounted slightly proud of the VRM collar so they stay readable
  const n = 16;
  const r = 0.06;
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1);
    const a = -1.0 + t * 2.0;
    const mid = i === Math.floor(n / 2);
    const beadMat = pearl.clone();
    beadMat.emissiveIntensity = 0.35;
    beadMat.depthWrite = false;
    beadMat.polygonOffset = true;
    beadMat.polygonOffsetFactor = -4;
    beadMat.polygonOffsetUnits = -4;
    const bead = new THREE.Mesh(
      new THREE.SphereGeometry(mid ? 0.0095 : 0.0075, 12, 10),
      beadMat,
    );
    // VRM Neck local -Z faces the camera after scene.y = π (empiric for collar jewelry)
    bead.position.set(
      Math.sin(a) * r,
      -0.012 + Math.cos(a) * 0.01,
      -(0.048 + Math.cos(a) * 0.008),
    );
    bead.renderOrder = 30;
    g.add(bead);
  }
  // Faceted crystal drop pendant just below the strand
  const dropMat = crystal.clone();
  dropMat.depthWrite = false;
  dropMat.emissiveIntensity = 0.7;
  const drop = new THREE.Mesh(new THREE.OctahedronGeometry(0.012, 0), dropMat);
  drop.position.set(0, -0.042, -0.058);
  drop.rotation.set(0.2, 0.5, Math.PI / 5);
  drop.scale.set(0.85, 1.35, 0.85);
  drop.renderOrder = 31;
  const bail = new THREE.Mesh(new THREE.SphereGeometry(0.0045, 8, 6), pearl.clone());
  bail.position.set(0, -0.028, -0.054);
  bail.renderOrder = 31;
  const link = new THREE.Mesh(new THREE.CylinderGeometry(0.0016, 0.0016, 0.012, 6), dropMat);
  link.position.set(0, -0.034, -0.055);
  link.renderOrder = 31;
  g.add(bail, link, drop);
  g.position.set(0, 0.02, -0.02);
  return g;
}

/** Soft satin bow loop — open torus so back view reads a classic ribbon oval. */
function satinRibbonLoop(m, side = 1) {
  // Larger major radius + thinner tube = visible open loop (not a solid pill)
  const loop = new THREE.Mesh(new THREE.TorusGeometry(0.034, 0.0075, 12, 36), m);
  loop.rotation.y = Math.PI / 2;
  loop.rotation.z = side * 0.42;
  loop.rotation.x = side * 0.08;
  loop.scale.set(1.35, 0.95, 1.05);
  loop.position.set(side * 0.038, 0.01, 0.012);
  return loop;
}

/** Gently curved tapered silk tail — wide ribbon face toward the back camera. */
function satinRibbonTail(m, side = 1) {
  const shape = new THREE.Shape();
  // Wider ribbon strip that tapers and curves as it falls
  shape.moveTo(-0.018, 0);
  shape.lineTo(0.018, 0);
  shape.quadraticCurveTo(0.02 * side, -0.04, 0.014 * side, -0.08);
  shape.quadraticCurveTo(0.01 * side, -0.12, 0.004 * side, -0.145);
  shape.quadraticCurveTo(-0.002 * side, -0.15, -0.01 * side, -0.13);
  shape.quadraticCurveTo(-0.018, -0.07, -0.018, 0);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.0035,
    bevelEnabled: true,
    bevelThickness: 0.001,
    bevelSize: 0.001,
    bevelSegments: 1,
    curveSegments: 12,
  });
  // Keep the wide face toward +Z (back camera)
  const mesh = new THREE.Mesh(geo, m);
  mesh.position.set(side * 0.01, -0.012, 0.008);
  mesh.rotation.z = side * 0.28;
  mesh.rotation.x = 0.15;
  mesh.userData.bowTail = true;
  mesh.userData.bowTailSide = side;
  return mesh;
}

/** High-fashion anime dress bow — sculpted satin at the true back waist. */
function backSilkBow(color, finish) {
  const g = new THREE.Group();
  g.name = 'acc-back-bow';
  g.userData.bowSway = true;
  const m = mat(color, finish === 'matte' ? 'silk' : finish, {});
  m.roughness = Math.min(m.roughness ?? 0.4, 0.24);
  m.metalness = Math.max(m.metalness ?? 0.06, 0.16);
  if ('sheen' in m) {
    m.sheen = 0.95;
    m.sheenRoughness = 0.18;
    m.sheenColor = color.clone().offsetHSL(0, 0, 0.2);
  }
  const mDark = mat(color.clone().multiplyScalar(0.68), 'silk');
  mDark.roughness = 0.28;

  const left = satinRibbonLoop(m, -1);
  const right = satinRibbonLoop(m, 1);
  const knot = new THREE.Mesh(new THREE.SphereGeometry(0.012, 12, 10), mDark);
  knot.scale.set(1.55, 0.8, 1.15);
  const wrap = new THREE.Mesh(new THREE.TorusGeometry(0.01, 0.004, 8, 18), m);
  wrap.rotation.x = Math.PI / 2;
  wrap.scale.set(1.4, 1, 0.95);
  const tailL = satinRibbonTail(m, -1);
  const tailR = satinRibbonTail(m, 1);
  g.add(left, right, knot, wrap, tailL, tailR);
  // Spine is hip-low — lift to the dress sash / natural waist (tuned vs Back screenshot)
  g.position.set(0, 0.15, 0.11);
  g.rotation.y = 0;
  g.scale.setScalar(1.3);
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

/** Flattened, gently curved anime cat/fox ears with soft inner + ribbon/bell. */
function plushRibbonEars(color, finish) {
  const g = new THREE.Group();
  g.name = 'acc-plush-ears';
  const band = new THREE.Mesh(
    new THREE.TorusGeometry(0.088, 0.0055, 8, 32, Math.PI * 1.15),
    mat(color.clone().multiplyScalar(0.85), finish),
  );
  band.rotation.x = Math.PI / 2.15;
  band.position.set(0, 0.118, 0.005);
  g.add(band);
  const outer = mat(color, finish);
  outer.roughness = 0.55;
  const inner = mat(new THREE.Color('#f4b8b0'), 'silk');
  inner.roughness = 0.7;
  for (const side of [-1, 1]) {
    const ear = new THREE.Group();
    // Flattened teardrop shell (not a rigid cone)
    const shell = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 10), outer);
    shell.scale.set(0.78, 1.45, 0.38);
    shell.rotation.x = -0.35;
    // Recessed soft-pink inner ear
    const fluff = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 8), inner);
    fluff.scale.set(0.58, 1.1, 0.26);
    fluff.position.set(0, -0.004, 0.014);
    fluff.rotation.x = -0.28;
    // Tiny ribbon at ear base
    const ribbon = new THREE.Mesh(
      new THREE.BoxGeometry(0.022, 0.012, 0.007),
      mat(color.clone().offsetHSL(0.02, 0.1, 0.08), 'silk'),
    );
    ribbon.position.set(0, -0.038, 0.012);
    ear.add(shell, fluff, ribbon);
    ear.position.set(side * 0.078, 0.178, -0.01);
    ear.rotation.z = side * -0.4;
    ear.rotation.y = side * 0.24;
    ear.rotation.x = -0.08;
    g.add(ear);
  }
  const bell = new THREE.Mesh(
    new THREE.SphereGeometry(0.009, 10, 8),
    mat(new THREE.Color('#e0c35a'), 'metallic', { emissive: '#fff0a0', emissiveIntensity: 0.4 }),
  );
  bell.position.set(0.02, 0.105, 0.052);
  const clapper = new THREE.Mesh(new THREE.SphereGeometry(0.0032, 6, 6), mat(new THREE.Color('#c8a050'), 'metallic'));
  clapper.position.set(0.02, 0.092, 0.052);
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
  { id: 'acc-wire-glasses', name: 'Wire-Frame Round Glasses', bone: BONE.Head, build: wireFrameGlasses },
  { id: 'acc-side-ribbon', name: 'Side Silk Hair Ribbon', bone: BONE.Head, build: sideSilkRibbon },
  { id: 'acc-choker', name: 'Gem Choker', bone: BONE.Neck, build: choker },
  { id: 'acc-halo', name: 'Floating Halo', bone: BONE.Head, build: halo },
  { id: 'acc-filigree-halo', name: 'Celestial Filigree Halo', bone: BONE.Head, build: filigreeHalo },
  { id: 'acc-plush-ears', name: 'Plush Ribbon Ears', bone: BONE.Head, build: plushRibbonEars },
  { id: 'acc-wings', name: 'Fairy Wings', bone: BONE.UpperChest, build: wings },
  { id: 'acc-wand', name: 'Star Wand', bone: BONE.RightHand, build: wand },
  { id: 'acc-capelet', name: 'Capelet', bone: BONE.Chest, build: capelet },
  { id: 'acc-pearl-necklace', name: 'Pearl & Crystal Necklace', bone: BONE.Neck, build: pearlNecklace },
  { id: 'acc-back-bow', name: 'Back Silk Bow', bone: BONE.Spine, build: backSilkBow },
  { id: 'acc-orbit-stars', name: 'Orbiting Star Charms', bone: BONE.UpperChest, build: orbitStars },
  { id: 'acc-star-lantern', name: 'Starlight Lantern Familiar', bone: BONE.UpperChest, build: starlightLantern },
  // Legacy aliases (migrate UFO shawl/sash → new luxury pieces)
  { id: 'acc-shawl', name: 'Pearl & Crystal Necklace', bone: BONE.Neck, build: pearlNecklace },
  { id: 'acc-sash', name: 'Back Silk Bow', bone: BONE.Spine, build: backSilkBow },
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
  for (const obj of toRemove) {
    obj.traverse((child) => {
      if (child.isMesh) {
        child.geometry?.dispose?.();
        const mats = Array.isArray(child.material) ? child.material : [child.material];
        for (const m of mats) {
          if (!m) continue;
          m.map?.dispose?.();
          m.dispose?.();
        }
      }
    });
    obj.parent?.remove(obj);
  }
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
        def?.id === 'acc-wire-glasses' ||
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
