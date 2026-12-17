import * as THREE from 'three';
import { VRMHumanBoneName } from '@pixiv/three-vrm';

/**
 * Poke/headpat sparkle ripples + grab gizmos for Move mode.
 */

/**
 * @param {THREE.Scene} scene
 */
export function createFxLayer(scene) {
  const ripples = [];
  const sparkleGeo = new THREE.BufferGeometry();
  const sparkleCount = 48;
  const sparklePos = new Float32Array(sparkleCount * 3);
  const sparkleLife = new Float32Array(sparkleCount);
  sparkleGeo.setAttribute('position', new THREE.BufferAttribute(sparklePos, 3));
  const sparkleMat = new THREE.PointsMaterial({
    color: '#ffe8c8',
    size: 0.035,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    sizeAttenuation: true,
  });
  const sparkles = new THREE.Points(sparkleGeo, sparkleMat);
  sparkles.frustumCulled = false;
  scene.add(sparkles);
  let sparkleCursor = 0;

  function burstAt(worldPoint, color = '#ffe8c8', count = 12) {
    sparkleMat.color.set(color);
    for (let i = 0; i < count; i++) {
      const idx = (sparkleCursor + i) % sparkleCount;
      sparklePos[idx * 3] = worldPoint.x + (Math.random() - 0.5) * 0.08;
      sparklePos[idx * 3 + 1] = worldPoint.y + (Math.random() - 0.5) * 0.08;
      sparklePos[idx * 3 + 2] = worldPoint.z + (Math.random() - 0.5) * 0.08;
      sparkleLife[idx] = 0.45 + Math.random() * 0.25;
    }
    sparkleCursor = (sparkleCursor + count) % sparkleCount;
    sparkleGeo.attributes.position.needsUpdate = true;
    sparkleMat.opacity = 0.9;

    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.02, 0.045, 24),
      new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0.7,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    ring.position.copy(worldPoint);
    ring.lookAt(worldPoint.clone().add(new THREE.Vector3(0, 0, 1)));
    scene.add(ring);
    ripples.push({ mesh: ring, age: 0, life: 0.45 });
  }

  function update(dt) {
    for (let i = ripples.length - 1; i >= 0; i--) {
      const r = ripples[i];
      r.age += dt;
      const t = r.age / r.life;
      r.mesh.scale.setScalar(1 + t * 2.5);
      r.mesh.material.opacity = Math.max(0, 0.7 * (1 - t));
      if (r.age >= r.life) {
        scene.remove(r.mesh);
        r.mesh.geometry.dispose();
        r.mesh.material.dispose();
        ripples.splice(i, 1);
      }
    }

    let any = false;
    for (let i = 0; i < sparkleCount; i++) {
      if (sparkleLife[i] <= 0) continue;
      any = true;
      sparkleLife[i] -= dt;
      sparklePos[i * 3 + 1] += dt * 0.25;
    }
    if (any) {
      sparkleGeo.attributes.position.needsUpdate = true;
    } else {
      sparkleMat.opacity = Math.max(0, sparkleMat.opacity - dt * 2);
    }
  }

  return { burstAt, update };
}

const GIZMO_DEFS = [
  { id: 'head', bone: VRMHumanBoneName.Head, color: '#f0c878', zone: 'head', side: null },
  { id: 'l_hand', bone: VRMHumanBoneName.LeftHand, color: '#78c8f0', zone: 'hand', side: 'left' },
  { id: 'r_hand', bone: VRMHumanBoneName.RightHand, color: '#78c8f0', zone: 'hand', side: 'right' },
  { id: 'l_shoulder', bone: VRMHumanBoneName.LeftShoulder, color: '#a8e090', zone: 'shoulder', side: 'left' },
  { id: 'r_shoulder', bone: VRMHumanBoneName.RightShoulder, color: '#a8e090', zone: 'shoulder', side: 'right' },
  { id: 'hips', bone: VRMHumanBoneName.Hips, color: '#e0a0d0', zone: 'waist', side: null },
];

/**
 * Sleek thin glowing ring grab handles for Move mode (never obscure outfit).
 * @param {THREE.Scene} scene
 */
export function createGrabGizmos(scene) {
  const group = new THREE.Group();
  group.name = 'grabGizmos';
  group.visible = false;
  scene.add(group);

  /** @type {Record<string, THREE.Group>} */
  const handles = {};
  /** @type {Record<string, THREE.MeshBasicMaterial>} */
  const ringMats = {};
  /** @type {Record<string, THREE.MeshBasicMaterial>} */
  const haloMats = {};

  for (const def of GIZMO_DEFS) {
    const wrap = new THREE.Group();
    wrap.userData.gizmoId = def.id;
    wrap.userData.gizmoBone = def.bone;
    wrap.userData.interact = true;
    wrap.userData.zone = def.zone;
    wrap.userData.limbSide = def.side;

    const ringMat = new THREE.MeshBasicMaterial({
      color: def.color,
      transparent: true,
      opacity: 0.88,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const haloMat = new THREE.MeshBasicMaterial({
      color: def.color,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    // Thin crisp torus ring + soft outer halo
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.042, 0.0032, 8, 36), ringMat);
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.052, 0.006, 6, 28), haloMat);
    // Tiny invisible hit sphere so raycasts still catch easily
    const hit = new THREE.Mesh(
      new THREE.SphereGeometry(0.048, 10, 8),
      new THREE.MeshBasicMaterial({
        transparent: true,
        opacity: 0,
        depthWrite: false,
      }),
    );
    hit.userData.gizmoId = def.id;
    hit.userData.gizmoBone = def.bone;
    hit.userData.interact = true;
    hit.userData.zone = def.zone;
    hit.userData.limbSide = def.side;
    wrap.add(halo, ring, hit);
    group.add(wrap);
    handles[def.id] = wrap;
    ringMats[def.id] = ringMat;
    haloMats[def.id] = haloMat;
  }

  let hoverId = null;

  /**
   * @param {import('@pixiv/three-vrm').VRM | null} vrm
   * @param {boolean} visible
   * @param {string | null} [hover]
   * @param {THREE.Camera | null} [camera]
   */
  function sync(vrm, visible, hover = null, camera = null) {
    group.visible = visible;
    hoverId = hover;
    if (!visible || !vrm) return;
    const wp = new THREE.Vector3();
    for (const def of GIZMO_DEFS) {
      const handle = handles[def.id];
      let node = vrm.humanoid.getNormalizedBoneNode(def.bone);
      if (!node && def.bone === VRMHumanBoneName.LeftHand) {
        node = vrm.humanoid.getNormalizedBoneNode(VRMHumanBoneName.LeftLowerArm);
      }
      if (!node && def.bone === VRMHumanBoneName.RightHand) {
        node = vrm.humanoid.getNormalizedBoneNode(VRMHumanBoneName.RightLowerArm);
      }
      if (!node && def.bone === VRMHumanBoneName.LeftShoulder) {
        node = vrm.humanoid.getNormalizedBoneNode(VRMHumanBoneName.LeftUpperArm);
      }
      if (!node && def.bone === VRMHumanBoneName.RightShoulder) {
        node = vrm.humanoid.getNormalizedBoneNode(VRMHumanBoneName.RightUpperArm);
      }
      if (!node) {
        handle.visible = false;
        continue;
      }
      handle.visible = true;
      node.getWorldPosition(wp);
      handle.position.copy(wp);
      // Billboard thin rings toward camera so they stay readable
      if (camera) {
        handle.quaternion.copy(camera.quaternion);
      } else {
        handle.rotation.set(0, 0, 0);
      }
      const hovered = hoverId === def.id;
      const pulse = 1 + Math.sin(performance.now() / 450 + def.id.length) * 0.04;
      const base = def.id === 'hips' || def.id.includes('shoulder') ? 1.15 : 1;
      handle.scale.setScalar((hovered ? pulse * 1.18 : pulse) * base);
      ringMats[def.id].opacity = hovered ? 1 : 0.82;
      haloMats[def.id].opacity = hovered ? 0.42 : 0.2;
    }
  }

  function getInteractables() {
    return Object.values(handles);
  }

  return { group, handles, sync, getInteractables, defs: GIZMO_DEFS };
}
