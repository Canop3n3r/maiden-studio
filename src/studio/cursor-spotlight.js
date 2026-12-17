import * as THREE from 'three';

/**
 * Soft warm SpotLight that follows the pointer in world space above the cast.
 *
 * @param {THREE.Scene} scene
 */
export function createCursorSpotlight(scene) {
  const light = new THREE.SpotLight('#ffe2c0', 0, 8, Math.PI / 7, 0.55, 1.25);
  light.name = 'cursorSpotlight';
  light.castShadow = false;
  light.position.set(0, 2.4, 1.2);

  const target = new THREE.Object3D();
  target.name = 'cursorSpotlightTarget';
  target.position.set(0, 1.2, 0);
  light.target = target;

  scene.add(light);
  scene.add(target);

  let enabled = false;
  const desired = new THREE.Vector3(0, 2.4, 1.2);
  const desiredTarget = new THREE.Vector3(0, 1.2, 0);
  const ENABLED_INTENSITY = 1.15;
  const DISABLED_INTENSITY = 0.02;

  light.intensity = DISABLED_INTENSITY;

  /** @param {boolean} on */
  function setEnabled(on) {
    enabled = Boolean(on);
    if (!enabled) {
      light.intensity = DISABLED_INTENSITY;
    }
  }

  /**
   * Project pointer NDC onto a plane above the stage and aim the warm cone there.
   * @param {{ x: number, y: number } | null | undefined} pointerNDC
   * @param {THREE.Camera} camera
   */
  function update(pointerNDC, camera) {
    if (!camera) return;

    if (enabled && pointerNDC) {
      const planeY = 1.15;
      const ndc = new THREE.Vector3(pointerNDC.x, pointerNDC.y, 0.5);
      ndc.unproject(camera);
      const dir = ndc.sub(camera.position).normalize();
      const denom = dir.y || 0.0001;
      const t = (planeY - camera.position.y) / denom;
      const hit = camera.position.clone().add(dir.multiplyScalar(Math.max(0.35, Math.min(7, t))));

      desiredTarget.set(
        THREE.MathUtils.clamp(hit.x, -1.8, 1.8),
        planeY,
        THREE.MathUtils.clamp(hit.z, -1.2, 1.6),
      );
      desired.set(desiredTarget.x * 0.35, 2.35 + Math.min(0.35, Math.abs(hit.x) * 0.08), desiredTarget.z + 0.85);
      light.intensity = THREE.MathUtils.lerp(light.intensity, ENABLED_INTENSITY, 0.18);
    } else {
      light.intensity = THREE.MathUtils.lerp(light.intensity, DISABLED_INTENSITY, 0.12);
    }

    light.position.lerp(desired, 0.22);
    target.position.lerp(desiredTarget, 0.24);
    light.target.updateMatrixWorld();
  }

  function dispose() {
    scene.remove(light);
    scene.remove(target);
    light.dispose?.();
  }

  return {
    light,
    target,
    get enabled() {
      return enabled;
    },
    setEnabled,
    update,
    dispose,
  };
}
