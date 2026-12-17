import * as THREE from 'three';
import { VRMHumanBoneName } from '@pixiv/three-vrm';
import {
  makeSparkleTexture,
  makeHeartTexture,
  makePetalTexture,
  makeBokehTexture,
  softPointsMaterial,
} from './particle-textures.js';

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
  const sparkleMap = makeSparkleTexture(64);
  const sparkleMat = softPointsMaterial(sparkleMap, {
    color: '#ffe8c8',
    size: 0.07,
    opacity: 0,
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

  // Floating hearts / stars for continuous headpat
  const heartGeo = new THREE.BufferGeometry();
  const heartN = 24;
  const heartPos = new Float32Array(heartN * 3);
  const heartLife = new Float32Array(heartN);
  heartGeo.setAttribute('position', new THREE.BufferAttribute(heartPos, 3));
  const heartMat = softPointsMaterial(makeHeartTexture(64), {
    color: '#ffb0c8',
    size: 0.09,
    opacity: 0,
  });
  const hearts = new THREE.Points(heartGeo, heartMat);
  hearts.frustumCulled = false;
  scene.add(hearts);
  let heartCursor = 0;

  function floatHeartsAt(worldPoint, count = 4) {
    for (let i = 0; i < count; i++) {
      const idx = (heartCursor + i) % heartN;
      heartPos[idx * 3] = worldPoint.x + (Math.random() - 0.5) * 0.18;
      heartPos[idx * 3 + 1] = worldPoint.y + Math.random() * 0.08;
      heartPos[idx * 3 + 2] = worldPoint.z + (Math.random() - 0.5) * 0.12;
      heartLife[idx] = 0.7 + Math.random() * 0.4;
    }
    heartCursor = (heartCursor + count) % heartN;
    heartGeo.attributes.position.needsUpdate = true;
    heartMat.opacity = 0.85;
  }

  // Petal / starlight shower
  const petalMax = 64;
  const petalGeo = new THREE.BufferGeometry();
  const petalPos = new Float32Array(petalMax * 3);
  const petalVel = new Float32Array(petalMax * 3);
  const petalLife = new Float32Array(petalMax);
  petalGeo.setAttribute('position', new THREE.BufferAttribute(petalPos, 3));
  const petalMap = makePetalTexture(64);
  const starMap = makeBokehTexture(64);
  const petalMat = softPointsMaterial(petalMap, {
    color: '#ffc8d8',
    size: 0.1,
    opacity: 0,
  });
  const petals = new THREE.Points(petalGeo, petalMat);
  petals.frustumCulled = false;
  scene.add(petals);
  let petalActiveUntil = 0;
  let petalTime = 0;

  /**
   * @param {number} [duration]
   * @param {'petals'|'stars'} [kind]
   */
  function startPetalShower(duration = 4.5, kind = 'petals') {
    petalActiveUntil = petalTime + duration;
    petalMat.map = kind === 'stars' ? starMap : petalMap;
    petalMat.color.set(kind === 'stars' ? '#e8f0ff' : '#ffc0d4');
    petalMat.size = kind === 'stars' ? 0.08 : 0.1;
    petalMat.needsUpdate = true;
    petalMat.opacity = 0.9;
    for (let i = 0; i < petalMax; i++) {
      petalPos[i * 3] = (Math.random() - 0.5) * 2.4;
      petalPos[i * 3 + 1] = 1.6 + Math.random() * 1.8;
      petalPos[i * 3 + 2] = (Math.random() - 0.5) * 1.6;
      petalVel[i * 3] = (Math.random() - 0.5) * 0.25;
      petalVel[i * 3 + 1] = -0.25 - Math.random() * 0.35;
      petalVel[i * 3 + 2] = (Math.random() - 0.5) * 0.2;
      petalLife[i] = 1.5 + Math.random() * 2.5;
    }
    petalGeo.attributes.position.needsUpdate = true;
  }

  function update(dt) {
    petalTime += dt;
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

    let anyHeart = false;
    for (let i = 0; i < heartN; i++) {
      if (heartLife[i] <= 0) continue;
      anyHeart = true;
      heartLife[i] -= dt;
      heartPos[i * 3 + 1] += dt * 0.35;
      heartPos[i * 3] += Math.sin(petalTime * 3 + i) * dt * 0.08;
    }
    if (anyHeart) {
      heartGeo.attributes.position.needsUpdate = true;
    } else {
      heartMat.opacity = Math.max(0, heartMat.opacity - dt * 1.5);
    }

    if (petalTime < petalActiveUntil) {
      for (let i = 0; i < petalMax; i++) {
        petalLife[i] -= dt;
        petalPos[i * 3] += petalVel[i * 3] * dt;
        petalPos[i * 3 + 1] += petalVel[i * 3 + 1] * dt;
        petalPos[i * 3 + 2] += petalVel[i * 3 + 2] * dt;
        petalPos[i * 3] += Math.sin(petalTime * 2 + i) * dt * 0.12;
        if (petalPos[i * 3 + 1] < 0.05 || petalLife[i] <= 0) {
          petalPos[i * 3] = (Math.random() - 0.5) * 2.4;
          petalPos[i * 3 + 1] = 2.0 + Math.random() * 1.2;
          petalPos[i * 3 + 2] = (Math.random() - 0.5) * 1.6;
          petalLife[i] = 1.5 + Math.random() * 2;
        }
      }
      petalGeo.attributes.position.needsUpdate = true;
      petalMat.opacity = 0.75 + Math.sin(petalTime * 4) * 0.1;
    } else {
      petalMat.opacity = Math.max(0, petalMat.opacity - dt * 0.8);
    }
  }

  return { burstAt, floatHeartsAt, startPetalShower, update };
}

const GIZMO_DEFS = [
  { id: 'head', bone: VRMHumanBoneName.Head, color: '#f0c878', zone: 'head', side: null },
  {
    id: 'gaze',
    bone: VRMHumanBoneName.Head,
    color: '#e8c878',
    zone: 'gaze',
    side: null,
    isGaze: true,
  },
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
    wrap.userData.isGaze = Boolean(def.isGaze);

    const ringMat = new THREE.MeshBasicMaterial({
      color: def.color,
      transparent: true,
      opacity: def.isGaze ? 0.92 : 0.88,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const haloMat = new THREE.MeshBasicMaterial({
      color: def.color,
      transparent: true,
      opacity: def.isGaze ? 0.28 : 0.22,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    // Thin crisp torus ring + soft outer halo (gaze uses a smaller gold aim ring)
    const ringR = def.isGaze ? 0.028 : 0.042;
    const haloR = def.isGaze ? 0.036 : 0.052;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(ringR, def.isGaze ? 0.0026 : 0.0032, 8, 36), ringMat);
    const halo = new THREE.Mesh(new THREE.TorusGeometry(haloR, def.isGaze ? 0.005 : 0.006, 6, 28), haloMat);
    // Tiny invisible hit sphere so raycasts still catch easily
    const hit = new THREE.Mesh(
      new THREE.SphereGeometry(def.isGaze ? 0.04 : 0.048, 10, 8),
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
    hit.userData.isGaze = Boolean(def.isGaze);
    if (def.isGaze) {
      const gem = new THREE.Mesh(
        new THREE.SphereGeometry(0.008, 10, 8),
        new THREE.MeshBasicMaterial({
          color: '#ffe8a0',
          transparent: true,
          opacity: 0.95,
          depthWrite: false,
        }),
      );
      wrap.add(halo, ring, gem, hit);
    } else {
      wrap.add(halo, ring, hit);
    }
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
   * @param {THREE.Object3D | null} [lookTarget]
   */
  function sync(vrm, visible, hover = null, camera = null, lookTarget = null) {
    group.visible = visible;
    hoverId = hover;
    if (!visible || !vrm) return;
    const wp = new THREE.Vector3();
    const camPos = new THREE.Vector3();
    const lookWp = new THREE.Vector3();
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
      if (def.isGaze) {
        // Always anchor near the head — lookTarget can be far in world space and drag the ring down
        if (camera) {
          camera.getWorldPosition(camPos);
          const dir = camPos.clone().sub(wp).normalize();
          handle.position.copy(wp).addScaledVector(dir, 0.22);
          handle.position.y += 0.02;
          if (lookTarget) {
            lookTarget.getWorldPosition(lookWp);
            // Nudge slightly toward current look aim without leaving the face volume
            handle.position.lerp(lookWp, 0.18);
            handle.position.y = Math.max(handle.position.y, wp.y - 0.02);
          }
        } else {
          handle.position.copy(wp);
          handle.position.z -= 0.2;
          handle.position.y += 0.02;
        }
      } else {
        handle.position.copy(wp);
      }
      // Billboard thin rings toward camera so they stay readable
      if (camera) {
        handle.quaternion.copy(camera.quaternion);
      } else {
        handle.rotation.set(0, 0, 0);
      }
      const hovered = hoverId === def.id;
      const pulse = 1 + Math.sin(performance.now() / 450 + def.id.length) * 0.04;
      const base = def.isGaze ? 0.95 : def.id === 'hips' || def.id.includes('shoulder') ? 1.15 : 1;
      handle.scale.setScalar((hovered ? pulse * 1.18 : pulse) * base);
      ringMats[def.id].opacity = hovered ? 1 : def.isGaze ? 0.9 : 0.82;
      haloMats[def.id].opacity = hovered ? 0.42 : def.isGaze ? 0.26 : 0.2;
    }
  }

  function getInteractables() {
    return Object.values(handles);
  }

  return { group, handles, sync, getInteractables, defs: GIZMO_DEFS };
}
