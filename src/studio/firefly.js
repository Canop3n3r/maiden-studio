import * as THREE from 'three';
import { VRMHumanBoneName } from '@pixiv/three-vrm';

/**
 * Delicate Firefly / Feather tease — tiny star core + soft halo + idle figure-8.
 * @param {THREE.Scene} scene
 */
export function createFireflyToy(scene) {
  const group = new THREE.Group();
  group.name = 'fireflyToy';
  group.visible = false;

  const core = new THREE.Mesh(
    new THREE.SphereGeometry(0.014, 12, 10),
    new THREE.MeshStandardMaterial({
      color: '#fff6d0',
      emissive: '#ffd878',
      emissiveIntensity: 2.8,
      roughness: 0.2,
      metalness: 0.05,
      transparent: true,
      opacity: 0.98,
    }),
  );
  const halo = new THREE.Mesh(
    new THREE.SphereGeometry(0.034, 12, 10),
    new THREE.MeshBasicMaterial({
      color: '#ffe8a8',
      transparent: true,
      opacity: 0.35,
      depthWrite: false,
    }),
  );
  const outer = new THREE.Mesh(
    new THREE.SphereGeometry(0.055, 10, 8),
    new THREE.MeshBasicMaterial({
      color: '#ffd890',
      transparent: true,
      opacity: 0.16,
      depthWrite: false,
    }),
  );

  // Subtle sparkle trail points
  const sparkN = 10;
  const sparkGeo = new THREE.BufferGeometry();
  const sparkPos = new Float32Array(sparkN * 3);
  sparkGeo.setAttribute('position', new THREE.BufferAttribute(sparkPos, 3));
  // Soft bokeh trail (imported lazily-safe inline via dynamic require avoided — use CanvasTexture)
  const sparkCanvas = document.createElement('canvas');
  sparkCanvas.width = 32;
  sparkCanvas.height = 32;
  {
    const ctx = sparkCanvas.getContext('2d');
    if (ctx) {
      const g = ctx.createRadialGradient(16, 16, 0, 16, 16, 16);
      g.addColorStop(0, 'rgba(255,255,255,1)');
      g.addColorStop(0.4, 'rgba(255,240,200,0.8)');
      g.addColorStop(1, 'rgba(255,240,200,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 32, 32);
    }
  }
  const sparkMap = new THREE.CanvasTexture(sparkCanvas);
  sparkMap.colorSpace = THREE.SRGBColorSpace;
  const sparkMat = new THREE.PointsMaterial({
    map: sparkMap,
    color: '#fff0c8',
    size: 0.04,
    transparent: true,
    opacity: 0.7,
    depthWrite: false,
    sizeAttenuation: true,
    alphaTest: 0.02,
  });
  const sparks = new THREE.Points(sparkGeo, sparkMat);
  sparks.frustumCulled = false;

  group.add(outer, halo, core, sparks);
  scene.add(group);

  const target = new THREE.Vector3(0.42, 1.55, 0.35);
  const current = target.clone();
  let enabled = false;
  let pulse = 0;
  let nearFace = false;
  let pointerActive = false;
  let idleSide = 1;

  /** @param {boolean} on */
  function setEnabled(on) {
    enabled = Boolean(on);
    group.visible = enabled;
    if (enabled) {
      idleSide = Math.random() > 0.5 ? 1 : -1;
      pointerActive = false;
    }
  }

  /**
   * @param {{ x: number, y: number } | null | undefined} pointerNDC
   * @param {THREE.Camera} camera
   * @param {THREE.Object3D} [characterGroup]
   * @param {boolean} [active]
   */
  function followPointer(pointerNDC, camera, characterGroup, active = true) {
    if (!enabled || !pointerNDC || !camera) {
      pointerActive = false;
      return;
    }
    pointerActive = Boolean(active);
    if (!pointerActive) return;

    const origin = characterGroup?.position ?? new THREE.Vector3();
    const planeZ = origin.z + 0.55;
    const ndc = new THREE.Vector3(pointerNDC.x, pointerNDC.y, 0.5);
    ndc.unproject(camera);
    const dir = ndc.sub(camera.position).normalize();
    const denom = dir.z || 0.0001;
    const t = (planeZ - camera.position.z) / denom;
    const hit = camera.position.clone().add(dir.multiplyScalar(Math.max(0.4, Math.min(6, t))));
    // Keep firefly away from mouth/center face band
    let x = THREE.MathUtils.clamp(hit.x, origin.x - 1.1, origin.x + 1.1);
    let y = THREE.MathUtils.clamp(hit.y, 0.7, 2.05);
    if (Math.abs(x - origin.x) < 0.18 && y > 1.2 && y < 1.65) {
      x = origin.x + (x >= origin.x ? 0.32 : -0.32);
    }
    target.set(x, y, THREE.MathUtils.clamp(hit.z, origin.z - 0.15, origin.z + 1.0));
  }

  /**
   * Idle figure-8 orbit off to upper-left/right — never blocking the face.
   * @param {THREE.Object3D} [characterGroup]
   */
  function idleOrbit(characterGroup) {
    const ox = characterGroup?.position.x ?? 0;
    const oz = characterGroup?.position.z ?? 0;
    const t = pulse * 0.7;
    const side = idleSide;
    target.set(
      ox + side * (0.58 + Math.sin(t) * 0.14),
      1.55 + Math.sin(t * 2) * 0.12,
      oz + 0.32 + Math.cos(t) * 0.1,
    );
  }

  /**
   * @param {number} dt
   * @param {THREE.Object3D} [characterGroup]
   * @param {import('@pixiv/three-vrm').VRM | null} [vrm]
   */
  function update(dt, characterGroup, vrm) {
    if (!enabled) {
      nearFace = false;
      return { nearFace: false, worldPos: current.clone() };
    }
    pulse += dt;
    if (!pointerActive) idleOrbit(characterGroup);

    current.lerp(target, 1 - Math.exp(-6 * dt));
    group.position.copy(current);
    const s = 1 + Math.sin(pulse * 7) * 0.15;
    core.scale.setScalar(s);
    halo.material.opacity = 0.22 + Math.sin(pulse * 5) * 0.08;
    outer.material.opacity = 0.1 + Math.sin(pulse * 3) * 0.04;

    for (let i = 0; i < sparkN; i++) {
      const a = pulse * 3 + i * 0.7;
      sparkPos[i * 3] = -Math.cos(a) * (0.02 + (i % 3) * 0.008);
      sparkPos[i * 3 + 1] = -Math.sin(a * 1.3) * 0.015 - i * 0.004;
      sparkPos[i * 3 + 2] = Math.sin(a) * 0.01;
    }
    sparkGeo.attributes.position.needsUpdate = true;

    const headPos = new THREE.Vector3(
      characterGroup?.position.x ?? 0,
      1.45,
      characterGroup?.position.z ?? 0,
    );
    const head = vrm?.humanoid?.getNormalizedBoneNode(VRMHumanBoneName.Head);
    if (head) head.getWorldPosition(headPos);
    nearFace = pointerActive && current.distanceTo(headPos) < 0.26;
    return { nearFace, worldPos: current.clone() };
  }

  function getWorldPosition() {
    return current.clone();
  }

  return {
    group,
    get enabled() {
      return enabled;
    },
    setEnabled,
    followPointer,
    setPointerActive(on) {
      pointerActive = Boolean(on);
    },
    update,
    getWorldPosition,
    get nearFace() {
      return nearFace;
    },
  };
}
