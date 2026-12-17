import * as THREE from 'three';
import {
  pokeCharacter,
  startPullCharacter,
  movePullCharacter,
  endPullCharacter,
} from '../characters/character.js';
import { applyMoodEvent } from '../core/mood.js';
import { refineZone } from '../characters/lookdev.js';

/**
 * Pointer modes: interact (poke/pull), orbit (camera), move (limb IK / translate / spin).
 */
export function createControls({
  canvas,
  camera,
  getCharacter,
  onMoodChange,
  getGizmoInteractables,
  onPokeFx,
  onModeChange,
}) {
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const pointerNDC = { x: 0, y: 0 };
  const camDir = new THREE.Vector3();
  const plane = new THREE.Plane();
  const worldHit = new THREE.Vector3();

  let mode = 'interact';
  let dragging = false;
  let dragKind = null;
  let lastX = 0;
  let lastY = 0;
  let downX = 0;
  let downY = 0;
  let orbit = { theta: 0.1, phi: 1.22, radius: 3.55 };
  let lookHeight = 0.92;
  let targetOrbit = { theta: 0.1, phi: 1.22, radius: 3.55 };
  let targetLookHeight = 0.92;
  let pinchStartDist = 0;
  let lastTap = 0;
  let lastSpinDx = 0;

  const PULL_ZONES = new Set(['hand', 'arm', 'head', 'hair', 'face', 'shoulder', 'skirt', 'waist']);

  function cameraPresetsForAspect() {
    const aspect = camera.aspect || 16 / 9;
    const tall = aspect < 0.75;
    return {
      full: {
        radius: tall ? 5.55 : 4.35,
        phi: tall ? 1.02 : 1.12,
        theta: 0.05,
        lookHeight: tall ? 1.08 : 0.95,
      },
      upper: {
        radius: tall ? 2.7 : 2.25,
        phi: 1.26,
        theta: 0.05,
        lookHeight: tall ? 1.28 : 1.32,
      },
      face: {
        radius: tall ? 1.25 : 1.08,
        phi: 1.33,
        theta: 0.03,
        lookHeight: 1.52,
      },
    };
  }

  function setMode(next) {
    mode = next;
    onModeChange?.(mode);
  }

  function getMode() {
    return mode;
  }

  function setCameraPreset(preset) {
    const presets = cameraPresetsForAspect();
    const p = presets[preset] ?? presets.full;
    targetOrbit.radius = p.radius;
    targetOrbit.phi = p.phi;
    targetOrbit.theta = p.theta;
    targetLookHeight = p.lookHeight;
  }

  function updatePointer(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const w = rect.width || 1;
    const h = rect.height || 1;
    pointer.x = ((clientX - rect.left) / w) * 2 - 1;
    pointer.y = -((clientY - rect.top) / h) * 2 + 1;
    pointerNDC.x = pointer.x;
    pointerNDC.y = pointer.y;
  }

  function hitTest() {
    const character = getCharacter();
    if (!character) return null;
    raycaster.setFromCamera(pointer, camera);
    const gizmos = mode === 'move' ? getGizmoInteractables?.() ?? [] : [];
    if (gizmos.length) {
      const gHits = raycaster.intersectObjects(gizmos, true);
      if (gHits[0]) return gHits[0];
    }
    const hits = raycaster.intersectObjects(character.interactables, true);
    return hits[0] ?? null;
  }

  function inferSide(hit, character) {
    if (hit?.object?.userData?.limbSide) return hit.object.userData.limbSide;
    if (!hit) return 'left';
    const local = hit.point.clone();
    character.group.worldToLocal(local);
    return local.x >= 0 ? 'right' : 'left';
  }

  function worldFromPointer(anchorY = 1.15) {
    const character = getCharacter();
    const anchor = new THREE.Vector3(
      character?.group.position.x ?? 0,
      anchorY,
      character?.group.position.z ?? 0,
    );
    camera.getWorldDirection(camDir);
    plane.setFromNormalAndCoplanarPoint(camDir.clone().multiplyScalar(-1), anchor);
    raycaster.setFromCamera(pointer, camera);
    if (raycaster.ray.intersectPlane(plane, worldHit)) return worldHit.clone();
    return anchor;
  }

  function onPointerDown(e) {
    if (e.button != null && e.button !== 0) return;
    canvas.setPointerCapture?.(e.pointerId);
    updatePointer(e.clientX, e.clientY);
    lastX = e.clientX;
    lastY = e.clientY;
    downX = e.clientX;
    downY = e.clientY;
    lastSpinDx = 0;
    dragging = true;

    const character = getCharacter();
    if (!character) return;

    if (mode === 'orbit') {
      dragKind = 'orbit';
      return;
    }

    const hit = hitTest();
    const now = performance.now() / 1000;

    if (mode === 'move') {
      if (hit) {
        let zone = hit.object.userData.zone || 'torso';
        if (!hit.object.userData.gizmoId) {
          zone = refineZone(zone, hit.point, character.group);
        }
        if (PULL_ZONES.has(zone) || hit.object.userData.gizmoId) {
          dragKind = 'pull';
          const side = inferSide(hit, character);
          startPullCharacter(character, hit.point, now, zone, side);
          onMoodChange?.();
          return;
        }
      }
      dragKind = 'spin';
      return;
    }

    if (hit) {
      let zone = hit.object.userData.zone || 'torso';
      zone = refineZone(zone, hit.point, character.group);
      if (PULL_ZONES.has(zone) && (zone === 'hand' || zone === 'arm' || zone === 'shoulder' || zone === 'skirt')) {
        dragKind = 'pull';
        const side = inferSide(hit, character);
        startPullCharacter(character, hit.point, now, zone, side);
        onMoodChange?.();
      } else {
        const expr = pokeCharacter(character, zone, now, hit.point);
        onPokeFx?.(zone, hit.point, expr);
        onMoodChange?.();
        dragging = false;
        dragKind = null;
      }
    } else {
      dragKind = 'orbit';
    }
  }

  function onPointerMove(e) {
    updatePointer(e.clientX, e.clientY);
    if (!dragging || !dragKind) return;

    const dx = e.clientX - lastX;
    const dy = e.clientY - lastY;
    lastX = e.clientX;
    lastY = e.clientY;

    const character = getCharacter();
    if (!character) return;

    if (dragKind === 'pull') {
      const y =
        character.pull?.limb === 'head' || character.pull?.limb === 'hair' || character.pull?.limb === 'face'
          ? 1.45
          : character.pull?.limb === 'waist'
            ? 0.95
            : 1.1;
      movePullCharacter(character, worldFromPointer(y));
      return;
    }

    if (dragKind === 'orbit') {
      targetOrbit.theta -= dx * 0.005;
      targetOrbit.phi = Math.min(Math.PI * 0.48, Math.max(0.35, targetOrbit.phi + dy * 0.004));
      return;
    }

    if (dragKind === 'spin' || dragKind === 'move') {
      const totalDx = e.clientX - downX;
      const totalDy = e.clientY - downY;
      if (Math.abs(totalDx) > Math.abs(totalDy) * 1.1 || mode === 'move') {
        dragKind = 'spin';
        character.spinVel += dx * 0.055;
        character.facing += dx * 0.016;
        lastSpinDx = dx;
      } else {
        dragKind = 'move';
        const speed = 0.0045;
        character.worldOffset.x += dx * speed;
        character.worldOffset.z += dy * speed;
        const lim = 0.85;
        character.worldOffset.x = Math.max(-lim, Math.min(lim, character.worldOffset.x));
        character.worldOffset.z = Math.max(-lim, Math.min(lim, character.worldOffset.z));
      }
    }
  }

  function onPointerUp(e) {
    const character = getCharacter();
    const now = performance.now() / 1000;
    if (dragKind === 'pull' && character) {
      endPullCharacter(character, now);
      onMoodChange?.();
    }
    if (dragKind === 'spin' && character) {
      // Flick momentum
      if (Math.abs(lastSpinDx) > 8) {
        character.spinVel += lastSpinDx * 0.12;
      }
      if (Math.abs(character.spinVel) > 2) {
        character.mood = applyMoodEvent(character.mood, character.id, 'spin', now);
        if (Math.abs(character.spinVel) > 5) {
          character.dizzyUntil = Math.max(character.dizzyUntil, now + 1.8);
        }
        onMoodChange?.();
      }
    }
    dragging = false;
    dragKind = null;
    try {
      canvas.releasePointerCapture?.(e.pointerId);
    } catch {
      /* ignore */
    }
  }

  function onWheel(e) {
    e.preventDefault();
    targetOrbit.radius = Math.min(5.8, Math.max(0.85, targetOrbit.radius + e.deltaY * 0.002));
  }

  function onTouchStart(e) {
    if (e.touches.length === 2) {
      const [a, b] = e.touches;
      pinchStartDist = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
    }
  }

  function onTouchMove(e) {
    if (e.touches.length === 2) {
      const [a, b] = e.touches;
      const dist = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
      if (pinchStartDist > 0) {
        targetOrbit.radius = Math.min(5.8, Math.max(0.85, targetOrbit.radius + (pinchStartDist - dist) * 0.01));
        pinchStartDist = dist;
      }
    }
  }

  function onClick() {
    if (mode !== 'move') return;
    const now = performance.now();
    if (now - lastTap < 280) {
      const character = getCharacter();
      if (character) {
        character.spinVel += 8.5;
        character.mood = applyMoodEvent(character.mood, character.id, 'spin', now / 1000);
        character.dizzyUntil = Math.max(character.dizzyUntil, now / 1000 + 1.5);
        onMoodChange?.();
      }
    }
    lastTap = now;
  }

  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('pointercancel', onPointerUp);
  canvas.addEventListener('wheel', onWheel, { passive: false });
  canvas.addEventListener('touchstart', onTouchStart, { passive: true });
  canvas.addEventListener('touchmove', onTouchMove, { passive: true });
  canvas.addEventListener('click', onClick);

  function updateCamera(target, dt = 1 / 60) {
    const damp = 1 - Math.exp(-8 * dt);
    orbit.theta += (targetOrbit.theta - orbit.theta) * damp;
    orbit.phi += (targetOrbit.phi - orbit.phi) * damp;
    orbit.radius += (targetOrbit.radius - orbit.radius) * damp;
    lookHeight += (targetLookHeight - lookHeight) * damp;

    const tx = target?.position.x ?? 0;
    const ty = lookHeight;
    const tz = target?.position.z ?? 0;
    const x = tx + Math.sin(orbit.theta) * Math.sin(orbit.phi) * orbit.radius;
    const y = ty + Math.cos(orbit.phi) * orbit.radius * 0.72 + 0.12;
    const z = tz + Math.cos(orbit.theta) * Math.sin(orbit.phi) * orbit.radius;
    camera.position.set(x, y, z);
    camera.lookAt(tx, ty, tz);
  }

  Object.assign(orbit, targetOrbit);
  lookHeight = targetLookHeight;

  const api = {
    setMode,
    getMode,
    setCameraPreset,
    pointerNDC,
    updateCamera,
    orbit,
    targetOrbit,
    dispose() {
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('pointercancel', onPointerUp);
      canvas.removeEventListener('wheel', onWheel);
      canvas.removeEventListener('touchstart', onTouchStart);
      canvas.removeEventListener('touchmove', onTouchMove);
      canvas.removeEventListener('click', onClick);
    },
  };
  Object.defineProperty(api, 'lookHeight', {
    get: () => lookHeight,
    set: (v) => {
      lookHeight = v;
      targetLookHeight = v;
    },
  });
  return api;
}
