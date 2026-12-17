import * as THREE from 'three';

/**
 * Optional cheek decorations attached to the Head bone.
 * @typedef {{ id: string, name: string }} CheekAccentDef
 */

/** @type {readonly CheekAccentDef[]} */
export const CHEEK_ACCENTS = Object.freeze([
  { id: 'none', name: 'None' },
  { id: 'freckles', name: 'Soft Freckles' },
  { id: 'star', name: 'Star Sticker' },
  { id: 'heart', name: 'Heart Sticker' },
]);

/**
 * @param {string} accentId
 * @returns {string}
 */
export function normalizeCheekAccent(accentId) {
  if (CHEEK_ACCENTS.some((a) => a.id === accentId)) return accentId;
  return 'none';
}

/**
 * Shared sticker material — depth-tested, no depth write, high render order.
 * @param {THREE.Color} color
 * @param {number} [opacity]
 */
function stickerMat(color, opacity = 0.92) {
  return new THREE.MeshStandardMaterial({
    color: color.clone(),
    roughness: 0.45,
    metalness: 0.08,
    transparent: true,
    opacity,
    depthTest: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
}

/**
 * @param {THREE.Material} mat
 * @param {number} renderOrder
 */
function stampDepth(mat, renderOrder = 40) {
  mat.depthTest = true;
  mat.depthWrite = false;
  return renderOrder;
}

/** Soft freckle cluster for one cheek. */
function buildFreckleCheek(color, side) {
  const g = new THREE.Group();
  g.name = side < 0 ? 'cheek-freckles-L' : 'cheek-freckles-R';
  const mat = stickerMat(color, 0.7);
  stampDepth(mat);
  const offsets = [
    [0.0, 0.0, 0.0, 0.003],
    [-0.008, 0.006, 0.001, 0.0024],
    [0.007, 0.004, -0.001, 0.0026],
    [-0.004, -0.007, 0.001, 0.0022],
    [0.006, -0.005, 0.0, 0.0028],
    [-0.01, -0.002, -0.001, 0.0023],
  ];
  for (const [ox, oy, oz, r] of offsets) {
    const d = new THREE.Mesh(new THREE.SphereGeometry(r, 8, 6), mat);
    d.position.set(ox, oy, oz);
    d.renderOrder = 40;
    g.add(d);
  }
  // Place on cheek: ±X, slightly below eye line, slight +Z on face
  g.position.set(side * 0.068, -0.01, 0.105);
  return g;
}

/** Simple 5-point star Shape for extrusion / plane fill. */
function starShape(outer = 0.014, inner = 0.006) {
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  return shape;
}

/** Heart outline Shape. */
function heartShape(scale = 0.012) {
  const shape = new THREE.Shape();
  const s = scale;
  shape.moveTo(0, -0.35 * s);
  shape.bezierCurveTo(0.55 * s, 0.1 * s, 0.95 * s, 0.55 * s, 0, 1.05 * s);
  shape.bezierCurveTo(-0.95 * s, 0.55 * s, -0.55 * s, 0.1 * s, 0, -0.35 * s);
  shape.closePath();
  return shape;
}

/**
 * @param {'star'|'heart'} kind
 * @param {THREE.Color} color
 * @param {number} side -1 left / +1 right
 */
function buildStickerCheek(kind, color, side) {
  const g = new THREE.Group();
  g.name = side < 0 ? `cheek-${kind}-L` : `cheek-${kind}-R`;
  const mat = stickerMat(color, 0.94);
  const order = stampDepth(mat, 42);

  const shape = kind === 'star' ? starShape(0.013, 0.0055) : heartShape(0.011);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.0028,
    bevelEnabled: true,
    bevelThickness: 0.0008,
    bevelSize: 0.0006,
    bevelSegments: 1,
    curveSegments: 8,
  });
  geo.translate(0, 0, -0.0014);

  const mesh = new THREE.Mesh(geo, mat);
  mesh.renderOrder = order;
  // Slight tilt so stickers sit flat on the cheek curve
  mesh.rotation.set(-0.08, side * 0.22, side * (kind === 'heart' ? 0.12 : -0.08));
  g.add(mesh);

  g.position.set(side * 0.072, kind === 'star' ? -0.002 : -0.008, 0.108);
  g.scale.setScalar(kind === 'star' ? 0.95 : 1.05);
  return g;
}

/**
 * Build a THREE.Group of two cheek decorations (left/right) for Head bone attach.
 * Returns an empty group for `none`.
 *
 * @param {string} accentId
 * @param {string} [colorHex]
 * @returns {THREE.Group}
 */
export function buildCheekAccent(accentId, colorHex = '#c87858') {
  const id = normalizeCheekAccent(accentId);
  const group = new THREE.Group();
  group.name = `cheekAccent:${id}`;

  if (id === 'none') return group;

  const color = new THREE.Color(colorHex);

  if (id === 'freckles') {
    group.add(buildFreckleCheek(color, -1), buildFreckleCheek(color, 1));
  } else if (id === 'star') {
    group.add(buildStickerCheek('star', color, -1), buildStickerCheek('star', color, 1));
  } else if (id === 'heart') {
    group.add(buildStickerCheek('heart', color, -1), buildStickerCheek('heart', color, 1));
  }

  // Slight forward bias so accents sit on the face front
  group.position.z += 0.002;
  group.traverse((obj) => {
    if (obj.isMesh) {
      obj.renderOrder = Math.max(obj.renderOrder ?? 0, 40);
      if (obj.material) {
        obj.material.depthTest = true;
        obj.material.depthWrite = false;
      }
    }
  });

  return group;
}
