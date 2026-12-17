import * as THREE from 'three';
import { createSkinMaterial } from './materials.js';

/**
 * Smooth stylized body — overlapping capsules/lathes so joints read as connected.
 * @param {ReturnType<import('./rig.js').createRig>} rig
 * @param {import('../core/personalities.js').Personality} personality
 */
export function createBody(rig, personality) {
  const skin = createSkinMaterial(personality.skin);
  const p = personality.proportions;
  const meshes = [];
  const interact = [];

  const add = (mesh, boneName, zone, localPos = [0, 0, 0], scale = null) => {
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.userData.zone = zone;
    mesh.userData.boneName = boneName;
    mesh.userData.interact = true;
    mesh.position.set(localPos[0], localPos[1], localPos[2]);
    if (scale) mesh.scale.set(scale[0], scale[1], scale[2]);
    rig.bones[boneName].add(mesh);
    meshes.push(mesh);
    interact.push(mesh);
    return mesh;
  };

  // Hips
  add(new THREE.Mesh(new THREE.SphereGeometry(0.13 * p.hip, 28, 20), skin), 'pelvis', 'waist', [0, 0, 0], [
    1.3,
    0.82,
    0.95,
  ]);

  // Waist / lower torso
  add(new THREE.Mesh(sculptTorso(0.105 * p.waist, 0.16, false), skin), 'spine', 'waist', [0, 0.05, 0]);

  // Bust / upper torso
  add(new THREE.Mesh(sculptTorso(0.12 * p.bust, 0.19, true), skin), 'chest', 'torso', [0, 0.05, 0.012]);

  // Collarbone blend
  add(new THREE.Mesh(new THREE.SphereGeometry(0.095, 20, 16), skin), 'chest', 'shoulder', [0, 0.13, 0], [
    1.5 * p.shoulder,
    0.5,
    0.72,
  ]);

  // Neck
  add(new THREE.Mesh(new THREE.CapsuleGeometry(0.04, 0.08, 8, 16), skin), 'neck', 'neck', [0, 0.05, 0]);

  // Shoulders
  for (const [bone, side] of [
    ['l_shoulder', 1],
    ['r_shoulder', -1],
  ]) {
    add(
      new THREE.Mesh(new THREE.SphereGeometry(0.055 * p.shoulder, 18, 14), skin),
      bone,
      'shoulder',
      [side * 0.02, -0.015, 0],
    );
  }

  // Arms — long overlapping capsules to hide joints
  for (const [upper, lower, hand] of [
    ['l_upperArm', 'l_lowerArm', 'l_hand'],
    ['r_upperArm', 'r_lowerArm', 'r_hand'],
  ]) {
    add(new THREE.Mesh(new THREE.CapsuleGeometry(0.038, 0.26, 8, 14), skin), upper, 'arm', [0, -0.14, 0]);
    add(new THREE.Mesh(new THREE.SphereGeometry(0.038, 14, 12), skin), lower, 'arm', [0, 0.03, 0]);
    add(new THREE.Mesh(new THREE.CapsuleGeometry(0.032, 0.24, 8, 14), skin), lower, 'arm', [0, -0.12, 0]);
    add(new THREE.Mesh(new THREE.SphereGeometry(0.038, 14, 12), skin), hand, 'hand', [0, 0, 0], [0.9, 1.15, 0.7]);
  }

  // Legs
  for (const [thigh, calf, foot] of [
    ['l_thigh', 'l_calf', 'l_foot'],
    ['r_thigh', 'r_calf', 'r_foot'],
  ]) {
    add(
      new THREE.Mesh(new THREE.CapsuleGeometry(0.06 * Math.sqrt(p.hip), 0.34, 8, 14), skin),
      thigh,
      'leg',
      [0, -0.18, 0],
    );
    add(new THREE.Mesh(new THREE.SphereGeometry(0.045, 14, 12), skin), calf, 'leg', [0, 0.03, 0.008]);
    add(new THREE.Mesh(new THREE.CapsuleGeometry(0.04, 0.32, 8, 14), skin), calf, 'leg', [0, -0.17, 0]);
    add(new THREE.Mesh(new THREE.SphereGeometry(0.045, 14, 12), skin), foot, 'foot', [0, -0.01, 0.04], [
      1.0,
      0.55,
      1.6,
    ]);
  }

  return { meshes, interact, skin };
}

function sculptTorso(radius, height, bust) {
  const r = radius;
  const pts = bust
    ? [
        new THREE.Vector2(0.045, height * 0.5),
        new THREE.Vector2(r * 0.8, height * 0.38),
        new THREE.Vector2(r * 1.08, height * 0.12),
        new THREE.Vector2(r * 1.1, -0.02),
        new THREE.Vector2(r * 0.95, -height * 0.28),
        new THREE.Vector2(r * 0.72, -height * 0.5),
        new THREE.Vector2(0.045, -height * 0.52),
      ]
    : [
        new THREE.Vector2(0.05, height * 0.48),
        new THREE.Vector2(r * 0.9, height * 0.22),
        new THREE.Vector2(r * 0.85, 0),
        new THREE.Vector2(r * 0.98, -height * 0.3),
        new THREE.Vector2(r * 0.88, -height * 0.5),
        new THREE.Vector2(0.055, -height * 0.52),
      ];
  const geo = new THREE.LatheGeometry(pts, 36);
  geo.computeVertexNormals();
  return geo;
}
