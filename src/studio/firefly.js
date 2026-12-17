import * as THREE from 'three';
import { VRMHumanBoneName } from '@pixiv/three-vrm';

/**
 * Cursor-following Firefly / Feather tease toy — glowing pastel orb in 3D.
 * @param {THREE.Scene} scene
 */
export function createFireflyToy(scene) {
  const group = new THREE.Group();
  group.name = 'fireflyToy';
  group.visible = false;

  const core = new THREE.Mesh(
    new THREE.SphereGeometry(0.028, 16, 12),
    new THREE.MeshStandardMaterial({
      color: '#ffe8a8',
      emissive: '#ffd070',
      emissiveIntensity: 1.4,
      roughness: 0.25,
      metalness: 0.1,
      transparent: true,
      opacity: 0.95,
    }),
  );
  const halo = new THREE.Mesh(
    new THREE.SphereGeometry(0.055, 12, 10),
    new THREE.MeshBasicMaterial({
      color: '#ffd890',
      transparent: true,
      opacity: 0.35,
      depthWrite: false,
    }),
  );
  const trail = new THREE.Mesh(
    new THREE.SphereGeometry(0.018, 10, 8),
    new THREE.MeshBasicMaterial({
      color: '#fff0c8',
      transparent: true,
      opacity: 0.4,
      depthWrite: false,
    }),
  );
  trail.position.set(-0.02, -0.01, 0.02);
  group.add(core, halo, trail);
  scene.add(group);

  const target = new THREE.Vector3(0.35, 1.35, 0.55);
  const current = target.clone();
  let enabled = false;
  let pulse = 0;
  let nearFace = false;

  /** @param {boolean} on */
  function setEnabled(on) {
    enabled = Boolean(on);
    group.visible = enabled;
  }

  /**
   * Project pointer NDC onto a plane in front of the character.
   * @param {{ x: number, y: number } | null | undefined} pointerNDC
   * @param {THREE.Camera} camera
   * @param {THREE.Object3D} [characterGroup]
   */
  function followPointer(pointerNDC, camera, characterGroup) {
    if (!enabled || !pointerNDC || !camera) return;
    const origin = characterGroup?.position ?? new THREE.Vector3();
    const planeZ = origin.z + 0.55;
    const ndc = new THREE.Vector3(pointerNDC.x, pointerNDC.y, 0.5);
    ndc.unproject(camera);
    const dir = ndc.sub(camera.position).normalize();
    const denom = dir.z || 0.0001;
    const t = (planeZ - camera.position.z) / denom;
    const hit = camera.position.clone().add(dir.multiplyScalar(Math.max(0.4, Math.min(6, t))));
    target.set(
      THREE.MathUtils.clamp(hit.x, origin.x - 1.1, origin.x + 1.1),
      THREE.MathUtils.clamp(hit.y, 0.55, 2.05),
      THREE.MathUtils.clamp(hit.z, origin.z - 0.2, origin.z + 1.0),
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
    current.lerp(target, 1 - Math.exp(-8 * dt));
    group.position.copy(current);
    const s = 1 + Math.sin(pulse * 6) * 0.12;
    core.scale.setScalar(s);
    halo.material.opacity = 0.28 + Math.sin(pulse * 5) * 0.1;
    trail.position.set(
      -0.025 + Math.sin(pulse * 4) * 0.01,
      -0.012 + Math.cos(pulse * 3.5) * 0.008,
      0.02,
    );

    const headPos = new THREE.Vector3(
      characterGroup?.position.x ?? 0,
      1.45,
      characterGroup?.position.z ?? 0,
    );
    const head = vrm?.humanoid?.getNormalizedBoneNode(VRMHumanBoneName.Head);
    if (head) head.getWorldPosition(headPos);
    nearFace = current.distanceTo(headPos) < 0.28;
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
    update,
    getWorldPosition,
    get nearFace() {
      return nearFace;
    },
  };
}
