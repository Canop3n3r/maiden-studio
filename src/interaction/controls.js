import * as THREE from 'three';
import {
  pokeCharacter,
  startPullCharacter,
  movePullCharacter,
  endPullCharacter,
} from '../characters/character.js';
import { applyMoodEvent } from '../core/mood.js';

/**
 * Pointer modes: interact (poke/pull), orbit (camera), move (translate/spin character).
 */
export function createControls({ canvas, camera, getCharacter, onMoodChange }) {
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
  let orbit = { theta: 0.12, phi: 1.28, radius: 2.85 };
  let lookHeight = 1.05;
  let pinchStartDist = 0;
  let lastTap = 0;

  const PULL_ZONES = new Set(['hand', 'arm', 'head', 'hair', 'skirt', 'cloak', 'shoulder']);

  function setMode(next) {
    mode = next;
  }

  function getMode() {
    return mode;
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
    const hits = raycaster.intersectObjects(character.interactables, true);
    return hits[0] ?? null;
  }

  function worldFromPointer() {
    const character = getCharacter();
    const anchor = new THREE.Vector3(
      character?.group.position.x ?? 0,
      1.15,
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
    dragging = true;

    const character = getCharacter();
    if (!character) return;

    if (mode === 'orbit') {
      dragKind = 'orbit';
      return;
    }

    if (mode === 'move') {
      dragKind = 'move';
      return;
    }

    const hit = hitTest();
    if (hit) {
      const zone = hit.object.userData.zone || 'torso';
      const now = performance.now() / 1000;
      if (PULL_ZONES.has(zone)) {
        dragKind = 'pull';
        startPullCharacter(character, hit.point, now);
        onMoodChange?.();
      } else {
        pokeCharacter(character, zone, now);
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
      movePullCharacter(character, worldFromPointer());
      return;
    }

    if (dragKind === 'orbit') {
      orbit.theta -= dx * 0.005;
      orbit.phi = Math.min(Math.PI * 0.48, Math.max(0.35, orbit.phi + dy * 0.004));
      return;
    }

    if (dragKind === 'move' || dragKind === 'spin') {
      const totalDx = e.clientX - downX;
      const totalDy = e.clientY - downY;
      // Dominant horizontal gesture → spin; otherwise slide on floor
      if (Math.abs(totalDx) > Math.abs(totalDy) * 1.35 && Math.abs(totalDx) > 18) {
        dragKind = 'spin';
        character.spinVel += dx * 0.04;
        character.facing += dx * 0.014;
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
    if (dragKind === 'spin' && character && Math.abs(character.spinVel) > 2) {
      character.mood = applyMoodEvent(character.mood, character.id, 'spin', now);
      if (Math.abs(character.spinVel) > 5) {
        character.dizzyUntil = Math.max(character.dizzyUntil, now + 1.8);
      }
      onMoodChange?.();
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
    orbit.radius = Math.min(5.5, Math.max(2.2, orbit.radius + e.deltaY * 0.002));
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
        orbit.radius = Math.min(5.5, Math.max(2.2, orbit.radius + (pinchStartDist - dist) * 0.01));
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
        character.spinVel += 7;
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

  function updateCamera(target) {
    const tx = target?.position.x ?? 0;
    const ty = lookHeight;
    const tz = target?.position.z ?? 0;
    const x = tx + Math.sin(orbit.theta) * Math.sin(orbit.phi) * orbit.radius;
    const y = ty + Math.cos(orbit.phi) * orbit.radius * 0.75 + 0.15;
    const z = tz + Math.cos(orbit.theta) * Math.sin(orbit.phi) * orbit.radius;
    camera.position.set(x, y, z);
    camera.lookAt(tx, ty, tz);
  }

  const api = {
    setMode,
    getMode,
    pointerNDC,
    updateCamera,
    orbit,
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
    },
  });
  return api;
}
