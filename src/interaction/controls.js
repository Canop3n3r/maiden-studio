import * as THREE from 'three';
import {
  pokeCharacter,
  strokeCharacter,
  startPullCharacter,
  movePullCharacter,
  endPullCharacter,
  aimCharacterGaze,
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
  getCharacters,
  onMoodChange,
  getGizmoInteractables,
  onPokeFx,
  onModeChange,
  onSelectCharacter,
  getStageMode,
  /** Optional: return true to consume the pointer (e.g. soap-bubble pop). */
  onPointerDownConsume,
  /** Signature Delight on double-tap/click in Touch mode. */
  onSignatureDelight,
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
  let strokeAcc = 0;
  let drawerLift = 0;
  let targetDrawerLift = 0;
  let strokeHeartTimer = 0;
  let pointerActive = false;
  let pointerIdleTimer = 0;
  let backView = false;
  let trioBias = { radiusMul: 1, lookHeightAdd: 0 };

  const PULL_ZONES = new Set(['hand', 'arm', 'head', 'hair', 'face', 'shoulder', 'skirt', 'waist']);
  const STROKE_ZONES = new Set(['head', 'hair']);
  const CHEEK_ZONES = new Set(['face', 'cheek']);

  function cameraPresetsForAspect() {
    const aspect = camera.aspect || 16 / 9;
    const tall = aspect < 0.75;
    return {
      full: {
        // Tall/mobile closed-drawer: balanced headroom + pedestal above drawer handle
        radius: tall ? 5.4 : 4.35,
        phi: tall ? 1.28 : 1.12,
        theta: 0.05,
        lookHeight: tall ? 0.62 : 0.95,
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

  function setCameraPreset(preset, snap = false) {
    // Framing presets always face forward; use Back for 180°
    backView = false;
    const presets = cameraPresetsForAspect();
    const p = presets[preset] ?? presets.full;
    targetOrbit.radius = p.radius * trioBias.radiusMul;
    targetOrbit.phi = p.phi;
    targetOrbit.theta = p.theta;
    targetLookHeight = p.lookHeight + trioBias.lookHeightAdd;
    if (snap) {
      Object.assign(orbit, targetOrbit);
      lookHeight = targetLookHeight;
    }
  }

  /**
   * Smooth 180° spin to inspect back of hair / wings / cape.
   * @param {boolean} [force] if set, force on/off instead of toggle
   */
  function spinToBackView(force) {
    if (typeof force === 'boolean') backView = force;
    else backView = !backView;
    const presets = cameraPresetsForAspect();
    const p = presets.full;
    const baseTheta = p.theta;
    targetOrbit.theta = backView ? baseTheta + Math.PI : baseTheta;
    targetOrbit.phi = p.phi;
    targetOrbit.radius = Math.max(targetOrbit.radius, p.radius * trioBias.radiusMul * 0.95);
    targetLookHeight = p.lookHeight + trioBias.lookHeightAdd;
    return backView;
  }

  function setTrioCameraBias(bias) {
    trioBias = {
      radiusMul: bias?.radiusMul ?? 1,
      lookHeightAdd: bias?.lookHeightAdd ?? 0,
    };
  }

  function updatePointer(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const w = rect.width || 1;
    const h = rect.height || 1;
    pointer.x = ((clientX - rect.left) / w) * 2 - 1;
    pointer.y = -((clientY - rect.top) / h) * 2 + 1;
    pointerNDC.x = pointer.x;
    pointerNDC.y = pointer.y;
    pointerActive = true;
    pointerIdleTimer = 0.55;
  }

  /**
   * Hit-test active character, or all visible cast members in Trio mode.
   * @returns {{ hit: THREE.Intersection, character: object } | null}
   */
  function hitTest() {
    raycaster.setFromCamera(pointer, camera);
    const gizmos = mode === 'move' ? getGizmoInteractables?.() ?? [] : [];
    if (gizmos.length) {
      const gHits = raycaster.intersectObjects(gizmos, true);
      if (gHits[0]) {
        return { hit: gHits[0], character: getCharacter() };
      }
    }

    const stageMode = getStageMode?.() ?? 'solo';
    /** @type {object[]} */
    const candidates =
      stageMode === 'trio' && getCharacters
        ? Object.values(getCharacters()).filter((c) => c?.group?.visible)
        : [getCharacter()].filter(Boolean);

    let best = null;
    let bestDist = Infinity;
    let bestChar = null;
    for (const character of candidates) {
      if (!character?.interactables?.length) continue;
      const hits = raycaster.intersectObjects(character.interactables, true);
      if (hits[0] && hits[0].distance < bestDist) {
        best = hits[0];
        bestDist = hits[0].distance;
        bestChar = character;
      }
    }
    if (!best || !bestChar) return null;
    return { hit: best, character: bestChar };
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

    if (mode === 'orbit') {
      dragKind = 'orbit';
      return;
    }

    raycaster.setFromCamera(pointer, camera);
    if (onPointerDownConsume?.(raycaster)) {
      dragging = false;
      dragKind = null;
      return;
    }

    const picked = hitTest();
    const now = performance.now() / 1000;

    if (picked?.character && picked.character.id !== getCharacter()?.id) {
      onSelectCharacter?.(picked.character.id);
    }

    const character = picked?.character ?? getCharacter();
    if (!character) return;
    const hit = picked?.hit ?? null;

    if (mode === 'move') {
      if (hit) {
        let zone = hit.object.userData.zone || 'torso';
        if (!hit.object.userData.gizmoId) {
          zone = refineZone(zone, hit.point, character.group);
        }
        if (zone === 'gaze' || hit.object.userData.isGaze || hit.object.userData.gizmoId === 'gaze') {
          dragKind = 'gaze';
          aimCharacterGaze(character, hit.point);
          onMoodChange?.();
          return;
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
      if (STROKE_ZONES.has(zone)) {
        // Continuous headpat stroke
        dragKind = 'stroke';
        strokeAcc = 0;
        const warmth = strokeCharacter(character, now, 0.12);
        onPokeFx?.(zone, hit.point, 'happy', { stroke: true, warmth });
        onMoodChange?.();
      } else if (CHEEK_ZONES.has(zone)) {
        // Cheek pull / nudge
        dragKind = 'cheek';
        startPullCharacter(character, hit.point, now, 'face', inferSide(hit, character));
        onMoodChange?.();
      } else if (zone === 'shoulder' || zone === 'hand' || zone === 'arm') {
        // Tap reactions (glance / hand lift); drag past threshold upgrades to pull
        const side = inferSide(hit, character);
        dragKind = zone === 'shoulder' ? 'shoulder-tap' : 'hand-tap';
        const expr = pokeCharacter(character, zone, now, hit.point, { side });
        onPokeFx?.(zone, hit.point, expr, { side, tap: true });
        onMoodChange?.();
      } else if (PULL_ZONES.has(zone) && zone === 'skirt') {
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

    if (dragKind === 'stroke') {
      const dist = Math.hypot(dx, dy);
      strokeAcc += dist;
      strokeHeartTimer -= 0.016;
      if (strokeAcc > 10) {
        const warmth = strokeCharacter(character, performance.now() / 1000, Math.min(0.12, strokeAcc * 0.004));
        strokeAcc = 0;
        onMoodChange?.();
        if (strokeHeartTimer <= 0) {
          const head = character.group.position.clone();
          head.y = 1.5;
          onPokeFx?.('hair', head, 'happy', { stroke: true, warmth, sparkleTrail: true });
          strokeHeartTimer = 0.28;
        }
      }
      return;
    }

    if (dragKind === 'shoulder-tap' || dragKind === 'hand-tap') {
      const total = Math.hypot(e.clientX - downX, e.clientY - downY);
      if (total > 14) {
        const zone = dragKind === 'shoulder-tap' ? 'shoulder' : 'hand';
        const side = e.clientX >= downX ? 'right' : 'left';
        dragKind = 'pull';
        const y = zone === 'shoulder' ? 1.25 : 1.05;
        startPullCharacter(character, worldFromPointer(y), performance.now() / 1000, zone, side);
        onMoodChange?.();
      }
      return;
    }

    if (dragKind === 'gaze') {
      aimCharacterGaze(character, worldFromPointer(1.52));
      return;
    }

    if (dragKind === 'cheek' || dragKind === 'pull') {
      const y =
        character.pull?.limb === 'head' || character.pull?.limb === 'hair' || character.pull?.limb === 'face'
          ? 1.45
          : character.pull?.limb === 'waist'
            ? 0.95
            : 1.1;
      // Soften cheek tug travel
      const pt = worldFromPointer(y);
      if (dragKind === 'cheek' && character.pull?.origin) {
        const ox = character.pull.origin.x;
        const oy = character.pull.origin.y;
        const oz = character.pull.origin.z;
        pt.x = ox + (pt.x - ox) * 0.45;
        pt.y = oy + (pt.y - oy) * 0.35;
        pt.z = oz + (pt.z - oz) * 0.35;
      }
      movePullCharacter(character, pt);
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
    if ((dragKind === 'pull' || dragKind === 'cheek') && character) {
      endPullCharacter(character, now);
      onMoodChange?.();
    }
    if (dragKind === 'stroke' && character) {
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
    // Smooth zoom in all modes (Touch / Orbit / Move)
    const maxR = 8.5 * trioBias.radiusMul;
    targetOrbit.radius = Math.min(maxR, Math.max(0.85, targetOrbit.radius + e.deltaY * 0.0022));
  }

  function onTouchStart(e) {
    if (e.touches.length === 2) {
      const [a, b] = e.touches;
      pinchStartDist = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
    } else if (e.touches[0]) {
      updatePointer(e.touches[0].clientX, e.touches[0].clientY);
    }
  }

  function onTouchMove(e) {
    if (e.touches.length === 2) {
      const [a, b] = e.touches;
      const dist = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
      if (pinchStartDist > 0) {
        const maxR = 8.5 * trioBias.radiusMul;
        targetOrbit.radius = Math.min(maxR, Math.max(0.85, targetOrbit.radius + (pinchStartDist - dist) * 0.01));
        pinchStartDist = dist;
      }
    } else if (e.touches[0]) {
      updatePointer(e.touches[0].clientX, e.touches[0].clientY);
    }
  }

  function onPointerLeave() {
    pointerIdleTimer = 0;
    pointerActive = false;
  }

  function onClick() {
    const now = performance.now();
    const isDouble = now - lastTap < 300;
    lastTap = now;
    if (!isDouble) return;

    const character = getCharacter();
    if (!character) return;

    if (mode === 'interact') {
      // Signature Delight — joyful twirl/bounce + sparkle (wired via callback)
      onSignatureDelight?.(character);
      onMoodChange?.();
      return;
    }

    if (mode === 'move') {
      character.spinVel += 8.5;
      character.mood = applyMoodEvent(character.mood, character.id, 'spin', now / 1000);
      character.dizzyUntil = Math.max(character.dizzyUntil, now / 1000 + 1.5);
      onMoodChange?.();
    }
  }

  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('pointercancel', onPointerUp);
  canvas.addEventListener('pointerleave', onPointerLeave);
  canvas.addEventListener('wheel', onWheel, { passive: false });
  canvas.addEventListener('touchstart', onTouchStart, { passive: true });
  canvas.addEventListener('touchmove', onTouchMove, { passive: true });
  canvas.addEventListener('click', onClick);

  /**
   * Mobile drawer open → lift framing so face stays in open viewport.
   * @param {number} amount 0–1
   * @param {boolean} [snap]
   */
  function setDrawerLift(amount, snap = false) {
    targetDrawerLift = Math.min(1, Math.max(0, amount));
    if (snap) drawerLift = targetDrawerLift;
  }

  function updateCamera(target, dt = 1 / 60) {
    if (pointerIdleTimer > 0) {
      pointerIdleTimer -= dt;
      if (pointerIdleTimer <= 0) pointerActive = false;
    }

    const damp = 1 - Math.exp(-8 * dt);
    orbit.theta += (targetOrbit.theta - orbit.theta) * damp;
    orbit.phi += (targetOrbit.phi - orbit.phi) * damp;
    orbit.radius += (targetOrbit.radius - orbit.radius) * damp;
    lookHeight += (targetLookHeight - lookHeight) * damp;
    drawerLift += (targetDrawerLift - drawerLift) * (1 - Math.exp(-10 * dt));

    const tx = target?.position.x ?? 0;
    // Mobile sheet open: keep face/upper body in the clear viewport ABOVE the drawer.
    // Closed drawer (lift≈0): lookHeight centers head-to-toe + pedestal.
    const lift = drawerLift;
    const tall = (camera.aspect || 16 / 9) < 0.75;
    const closedTall = tall && targetDrawerLift < 0.2 && lift < 0.35;
    const radiusScale = 1 - lift * 0.32;
    const radius = orbit.radius * radiusScale;
    const subjectY = lookHeight + lift * 0.42;
    const tz = target?.position.z ?? 0;
    // Tall closed-drawer: keep camera nearly level and look slightly below mid-body
    // so head-to-toe + pedestal sit centered with room above the drawer handle.
    const heightMul = closedTall ? 0.3 : 0.55;
    const heightBias = closedTall ? -0.02 : 0.2;
    // Extra look-down bias raises the subject in the tall closed-drawer frame
    const lookBias = closedTall ? 0.12 : 0;
    const x = tx + Math.sin(orbit.theta) * Math.sin(orbit.phi) * radius;
    const y = subjectY + Math.cos(orbit.phi) * radius * heightMul + heightBias + lift * 0.2;
    const z = tz + Math.cos(orbit.theta) * Math.sin(orbit.phi) * radius;
    camera.position.set(x, y, z);
    camera.lookAt(tx, subjectY - lift * 0.62 - lookBias, tz);
  }

  Object.assign(orbit, targetOrbit);
  lookHeight = targetLookHeight;

  const api = {
    setMode,
    getMode,
    setCameraPreset,
    setDrawerLift,
    spinToBackView,
    setTrioCameraBias,
    pointerNDC,
    updateCamera,
    orbit,
    targetOrbit,
    get pointerActive() {
      return pointerActive;
    },
    get backView() {
      return backView;
    },
    dispose() {
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('pointercancel', onPointerUp);
      canvas.removeEventListener('pointerleave', onPointerLeave);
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
