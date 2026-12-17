import * as THREE from 'three';
import { createHairMaterial, createFabricMaterial } from './materials.js';
import { createSpringChain } from '../core/springs.js';

/**
 * Look-dev hair silhouettes with spring secondary motion.
 */
export function buildHairStyle(character, id, hex, outfit) {
  const sheen = outfit?.hairSheen ?? 0.45;
  const mat = createHairMaterial(hex, sheen);
  const tipMat = character.id === 'lyra' ? createHairMaterial('#c4bdd0', sheen) : mat;
  const group = new THREE.Group();
  group.name = 'hair';
  const springs = [];

  // Top-of-head scalp cap only (must not cover the face)
  const scalp = new THREE.Mesh(
    new THREE.SphereGeometry(0.12, 28, 18, 0, Math.PI * 2, 0, Math.PI * 0.42),
    mat,
  );
  scalp.position.set(0, 0.02, 0.01);
  scalp.scale.set(1.08, 0.85, 1.12);
  group.add(scalp);

  const clumps = [];

  const addClump = (x, y, z, radius, opts = {}) => {
    const useTip = opts.tip;
    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(radius, 12, 10),
      useTip ? tipMat : mat,
    );
    mesh.position.set(x, y, z);
    if (opts.scale) mesh.scale.set(...opts.scale);
    group.add(mesh);
    clumps.push(mesh);
    return mesh;
  };

  const addSpringStrand = (ox, oy, oz, length, radius, segs = 5, tip = false) => {
    const strand = new THREE.Group();
    strand.position.set(ox, oy, oz);
    group.add(strand);
    const chain = createSpringChain(segs, { stiffness: 52, damping: 11 });
    const balls = [];
    for (let i = 0; i < segs; i++) {
      const t = i / (segs - 1);
      const r = radius * (1 - t * 0.35);
      const ball = new THREE.Mesh(
        new THREE.SphereGeometry(r, 10, 8),
        tip && t > 0.6 ? tipMat : mat,
      );
      ball.position.y = -((i + 0.5) * (length / segs));
      strand.add(ball);
      balls.push(ball);
    }
    springs.push({ chain, strand, length, segs });
    return strand;
  };

  if (id === 'hair-ponytail') {
    // Crown volume
    addClump(0, 0.04, -0.02, 0.06, { scale: [1.15, 0.85, 1.05] });
    addClump(0, 0.02, 0.03, 0.045);
    // Face-framing waves (start beside temples, not over eyes)
    addSpringStrand(-0.1, -0.02, 0.06, 0.22, 0.026, 4);
    addSpringStrand(0.1, -0.02, 0.06, 0.22, 0.026, 4);
    addSpringStrand(-0.11, -0.04, 0.02, 0.18, 0.022, 4);
    addSpringStrand(0.11, -0.04, 0.02, 0.18, 0.022, 4);
    // Ponytail
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      addSpringStrand(Math.sin(a) * 0.03, 0.04, -0.06 + Math.cos(a) * 0.02, 0.48, 0.03, 6);
    }
    addSpringStrand(0, 0.04, -0.07, 0.52, 0.034, 6);

    // Terracotta bow
    const bowMat = createFabricMaterial(outfit?.colors?.accessory ?? '#c45c3a', 'silk');
    const bow = new THREE.Group();
    bow.position.set(0, 0.03, -0.04);
    const loop = (x) => {
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.03, 12, 10), bowMat);
      m.scale.set(1.35, 0.65, 0.4);
      m.position.set(x, 0, 0.02);
      return m;
    };
    bow.add(loop(-0.032), loop(0.032));
    const knot = new THREE.Mesh(new THREE.SphereGeometry(0.015, 10, 8), bowMat);
    knot.position.set(0, 0, 0.03);
    bow.add(knot);
    for (const x of [-1, 1]) {
      const tail = new THREE.Mesh(new THREE.CapsuleGeometry(0.009, 0.11, 4, 8), bowMat);
      tail.position.set(x * 0.025, -0.07, 0.015);
      tail.rotation.z = x * 0.35;
      bow.add(tail);
    }
    group.add(bow);
  } else if (id === 'hair-bob') {
    // Sleek asymmetrical chin bob — keep front clear of eyes
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      // Skip directly in front of face
      if (Math.cos(a) > 0.75) continue;
      const longer = Math.sin(a) > 0.15 ? 0.08 : 0;
      addSpringStrand(
        Math.sin(a) * 0.105,
        -0.02,
        Math.cos(a) * 0.09,
        0.15 + longer,
        0.028,
        4,
      );
    }
    // Side-swept bangs across forehead (above eyes)
    addSpringStrand(-0.02, 0.0, 0.1, 0.08, 0.018, 3);
    addSpringStrand(0.03, -0.01, 0.1, 0.1, 0.018, 3);
    addSpringStrand(0.07, -0.02, 0.08, 0.1, 0.018, 3);
    addClump(0, 0.02, 0, 0.055, { scale: [1.25, 0.65, 1.15] });
  } else if (id === 'hair-twintails') {
    addSpringStrand(-0.11, 0.0, -0.02, 0.4, 0.03, 6);
    addSpringStrand(0.11, 0.0, -0.02, 0.4, 0.03, 6);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      if (Math.cos(a) > 0.7) continue;
      addSpringStrand(Math.sin(a) * 0.09, -0.01, Math.cos(a) * 0.08, 0.12, 0.022, 3);
    }
  } else if (id === 'hair-braid-crown') {
    const crown = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.02, 10, 28), mat);
    crown.rotation.x = Math.PI / 2;
    crown.position.y = 0.02;
    group.add(crown);
    addSpringStrand(0, -0.02, -0.1, 0.2, 0.028, 4);
  } else {
    // Lyra long silver-blonde waves + bangs
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      if (Math.cos(a) > 0.72) continue;
      addSpringStrand(
        Math.sin(a) * 0.105,
        0.0,
        Math.cos(a) * 0.09 - 0.01,
        0.42 + (i % 3) * 0.05,
        0.028,
        7,
        true,
      );
    }
    // Soft bangs above eyes
    for (let i = -2; i <= 2; i++) {
      addSpringStrand(i * 0.028, 0.0, 0.1, 0.07, 0.016, 3, true);
    }
    addSpringStrand(-0.1, -0.02, 0.07, 0.28, 0.024, 5, true);
    addSpringStrand(0.1, -0.02, 0.07, 0.28, 0.024, 5, true);
    addClump(0, 0.03, -0.02, 0.06, { scale: [1.25, 0.75, 1.15], tip: true });
  }

  character.rig.bones.hairRoot.add(group);
  character.secondary.push({
    kind: 'hair',
    springs,
    update(dt, impulseY = 0) {
      for (const s of springs) {
        s.chain = stepChain(s.chain, impulseY, dt);
        for (let i = 0; i < s.strand.children.length; i++) {
          const child = s.strand.children[i];
          const p = s.chain[i]?.pos ?? 0;
          child.position.x = p * 0.08;
          child.position.z = Math.sin(i * 0.7) * p * 0.05;
          child.rotation.x = p * 0.6;
        }
      }
    },
  });

  group.traverse((o) => {
    if (o.isMesh) {
      o.userData.zone = 'hair';
      o.userData.interact = true;
      o.castShadow = true;
      character.interactables.push(o);
    }
  });

  return { group, mat, springs };
}

function stepChain(chain, rootTarget, dt) {
  const next = [];
  const d = Math.min(Math.max(dt, 0), 0.05);
  for (let i = 0; i < chain.length; i++) {
    const target = i === 0 ? rootTarget : next[i - 1].pos * 0.82;
    const s = chain[i];
    const force = -s.stiffness * (s.pos - target) - s.damping * s.vel;
    const vel = s.vel + force * d;
    const pos = s.pos + vel * d;
    next.push({ ...s, pos, vel, target });
  }
  return next;
}
