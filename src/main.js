import * as THREE from 'three';
import './styles.css';
import { createStudio } from './studio/scene.js';
import { createStudioAudio } from './studio/audio.js';
import { createFxLayer, createGrabGizmos } from './studio/fx.js';
import { createFireflyToy } from './studio/firefly.js';
import {
  createCharacterFromVRM,
  updateCharacter,
  setCharacterOutfit,
  setCharacterPose,
  setCharacterExpression,
  setCharacterBlush,
  setCharacterHoldPose,
  setCharacterWind,
  setCharacterFrozen,
  hopCharacter,
  gustCharacter,
  resetCharacterPose,
  mirrorCharacterPose,
  pokeCharacter,
} from './characters/character.js';
import { loadAllCast } from './characters/vrm-loader.js';
import { createControls } from './interaction/controls.js';
import { createHUD } from './ui/hud.js';
import { createPersistence, CHARACTER_IDS } from './core/persistence.js';
import { createSavedLooksStore } from './core/saved-looks.js';
import {
  surpriseOutfit,
  validateOutfit,
  applyWardrobePreset,
  setAccessorySlot,
  clearAllAccessories,
  randomizeLook,
  emptyAccessorySlots,
} from './core/wardrobe-catalog.js';
import { setMoodValue } from './core/mood.js';
import { VRMHumanBoneName } from '@pixiv/three-vrm';

const canvas = document.getElementById('stage');
const loadingEl = document.getElementById('loading');
const loadingFill = document.getElementById('loading-fill');
const loadingLabel = document.getElementById('loading-label');
const loadingPct = document.getElementById('loading-pct');

const studio = createStudio(canvas);
const audio = createStudioAudio();
const fx = createFxLayer(studio.scene);
const gizmos = createGrabGizmos(studio.scene);
const firefly = createFireflyToy(studio.scene);
const persistence = createPersistence(window.localStorage);
const savedLooks = createSavedLooksStore(window.localStorage);
const saveData = persistence.load();

/** @type {Record<string, ReturnType<typeof createCharacterFromVRM>>} */
const characters = {};
let activeId = saveData.activeCharacter || 'clara';
let activePose = 'relaxed';
let holdPose = false;
let windStrength = 0.15;
let fireflyOn = false;
let frozen = false;
/** @type {ReturnType<typeof createHUD> | null} */
let hud = null;
/** @type {ReturnType<typeof createControls> | null} */
let controls = null;
let cameraPreset = 'full';

function setLoading(ratio, label) {
  const pct = Math.round(Math.min(1, Math.max(0, ratio)) * 100);
  if (loadingFill) loadingFill.style.width = `${pct}%`;
  if (loadingLabel) loadingLabel.textContent = label;
  if (loadingPct) loadingPct.textContent = `${pct}%`;
}

function burstNearHead(character, color) {
  const head = character.vrm.humanoid.getNormalizedBoneNode(VRMHumanBoneName.Head);
  if (!head) return;
  const v = new THREE.Vector3();
  head.getWorldPosition(v);
  fx.burstAt(v, color, 14);
}

function runQuickAction(kind) {
  const c = characters[activeId];
  const now = performance.now() / 1000;
  if (kind === 'headpat') {
    pokeCharacter(c, 'hair', now);
    audio.play('headpat');
    burstNearHead(c, '#ffe0b0');
  } else if (kind === 'cheek') {
    pokeCharacter(c, 'face', now);
    audio.play('poke');
    burstNearHead(c, '#ffc0d0');
  } else if (kind === 'tickle') {
    pokeCharacter(c, 'waist', now);
    audio.play('tickle');
    burstNearHead(c, '#e0ffc8');
  } else if (kind === 'twirl') {
    c.spinVel += 9;
    setCharacterPose(c, 'twirl', now);
    activePose = 'twirl';
    gustCharacter(c, 0.85);
    audio.play('twirl');
  } else if (kind === 'gust') {
    gustCharacter(c, 1.35);
    audio.play('gust');
  } else if (kind === 'hop') {
    hopCharacter(c);
    audio.play('tickle');
    burstNearHead(c, '#ffe8c0');
  }
  hud?.setMood(c.mood.value);
  hud?.refresh();
}

function syncSaveCharacter() {
  const c = characters[activeId];
  if (!c) return;
  saveData.characters[c.id] = {
    mood: c.mood.value,
    outfit: c.outfit,
  };
  saveData.activeCharacter = activeId;
  saveData.backdrop = studio.backdropId;
}

function selectCharacter(id) {
  if (!characters[id] || id === activeId) return;
  characters[activeId].group.visible = false;
  activeId = id;
  characters[activeId].group.visible = true;
  activePose = characters[activeId].poseBlend.activeId;
  setCharacterHoldPose(characters[activeId], holdPose);
  setCharacterWind(characters[activeId], windStrength);
  setCharacterFrozen(characters[activeId], frozen);
  syncSaveCharacter();
  hud?.refresh();
}

function applyCameraPreset(preset) {
  controls?.setCameraPreset(preset);
}

async function boot() {
  setLoading(0.02, 'Loading cast…');
  const vrms = await loadAllCast((id, r, overall) => {
    setLoading(0.02 + overall * 0.92, `Loading ${id}… ${Math.round(r * 100)}%`);
  });

  for (const id of CHARACTER_IDS) {
    const entry = saveData.characters[id];
    characters[id] = createCharacterFromVRM(id, vrms[id], {
      mood: entry?.mood ?? 50,
      outfit: entry?.outfit ? validateOutfit(entry.outfit).outfit : undefined,
    });
    characters[id].group.visible = false;
    setCharacterWind(characters[id], windStrength);
    studio.scene.add(characters[id].group);
  }

  if (!characters[activeId]) activeId = 'clara';
  characters[activeId].group.visible = true;
  studio.setBackdrop(saveData.backdrop || 'portrait');

  controls = createControls({
    canvas,
    camera: studio.camera,
    getCharacter: () => characters[activeId],
    getGizmoInteractables: () => gizmos.getInteractables(),
    onMoodChange: () => {
      hud?.setMood(characters[activeId].mood.value);
      syncSaveCharacter();
    },
    onPokeFx: (zone, point) => {
      const color = zone === 'hair' || zone === 'head' ? '#ffe0b0' : '#ffc0d0';
      fx.burstAt(point, color, zone === 'hair' ? 16 : 10);
      if (zone === 'hair' || zone === 'head') audio.play('headpat');
      else if (zone === 'face') audio.play('poke');
      else audio.play('tickle');
    },
    onModeChange: (mode) => {
      gizmos.sync(characters[activeId]?.vrm, mode === 'move', null, studio.camera);
    },
  });
  applyCameraPreset(cameraPreset);
  window.addEventListener('resize', () => applyCameraPreset(cameraPreset));

  hud = createHUD({
    getActiveId: () => activeId,
    getMood: () => characters[activeId].mood.value,
    getOutfit: () => characters[activeId].outfit,
    getPose: () => activePose,
    getExpression: () => characters[activeId].expression.current,
    getBackdrop: () => studio.backdropId,
    getCameraPreset: () => cameraPreset,
    getHoldPose: () => holdPose,
    getWind: () => windStrength,
    getKeyLightAngle: () => studio.keyLightAngle,
    getRimGlow: () => studio.rimGlow,
    getFirefly: () => fireflyOn,
    getFrozen: () => frozen,
    getSavedLooks: () => savedLooks.load(),
    setMode: (mode) => controls?.setMode(mode),
    selectCharacter,
    setMood: (value) => {
      characters[activeId].mood = setMoodValue(characters[activeId].mood, value);
      syncSaveCharacter();
    },
    setBlush: (blush) => {
      setCharacterBlush(characters[activeId], blush);
      syncSaveCharacter();
      hud?.refresh();
    },
    setWardrobeItem: (category, itemId) => {
      const c = characters[activeId];
      setCharacterOutfit(c, validateOutfit({ ...c.outfit, [category]: itemId }).outfit);
      syncSaveCharacter();
      hud?.refresh();
    },
    setAccessorySlot: (slot, itemId) => {
      const c = characters[activeId];
      const accessories = setAccessorySlot(c.outfit.accessories ?? emptyAccessorySlots(), slot, itemId);
      setCharacterOutfit(c, validateOutfit({ ...c.outfit, accessories }).outfit);
      syncSaveCharacter();
      hud?.refresh();
    },
    clearAccessories: () => {
      setCharacterOutfit(characters[activeId], clearAllAccessories(characters[activeId].outfit));
      syncSaveCharacter();
      hud?.refresh();
    },
    randomizeLook: () => {
      setCharacterOutfit(characters[activeId], randomizeLook(characters[activeId].outfit));
      syncSaveCharacter();
      hud?.refresh();
    },
    setWardrobeColor: (category, hex) => {
      const c = characters[activeId];
      setCharacterOutfit(
        c,
        validateOutfit({ ...c.outfit, colors: { ...c.outfit.colors, [category]: hex } }).outfit,
      );
      syncSaveCharacter();
      hud?.refresh();
    },
    applyPreset: (presetId) => {
      setCharacterOutfit(characters[activeId], applyWardrobePreset(activeId, presetId));
      syncSaveCharacter();
      hud?.refresh();
    },
    surpriseOutfit: () => {
      setCharacterOutfit(characters[activeId], surpriseOutfit());
      syncSaveCharacter();
      hud?.refresh();
    },
    setPose: (poseId) => {
      activePose = poseId;
      setCharacterPose(characters[activeId], poseId, performance.now() / 1000);
      syncSaveCharacter();
      hud?.refresh();
    },
    setExpression: (exprId) => {
      setCharacterExpression(characters[activeId], exprId, performance.now() / 1000);
      hud?.refresh();
    },
    setHoldPose: (hold) => {
      holdPose = hold;
      setCharacterHoldPose(characters[activeId], hold);
    },
    setWind: (v) => {
      windStrength = v;
      setCharacterWind(characters[activeId], v);
    },
    setKeyLightAngle: (deg) => studio.setKeyLightAngle(deg),
    setRimGlow: (v) => studio.setRimGlow(v),
    setFirefly: (on) => {
      fireflyOn = Boolean(on);
      firefly.setEnabled(fireflyOn);
    },
    setFrozen: (on) => {
      frozen = Boolean(on);
      setCharacterFrozen(characters[activeId], frozen);
    },
    windGust: () => {
      gustCharacter(characters[activeId], 1.2);
      audio.play('gust');
    },
    resetPose: () => {
      resetCharacterPose(characters[activeId]);
      activePose = 'relaxed';
      hud?.refresh();
    },
    mirrorPose: () => mirrorCharacterPose(characters[activeId]),
    quickAction: runQuickAction,
    saveLookSlot: (name) => {
      savedLooks.add({
        name,
        characterId: activeId,
        outfit: characters[activeId].outfit,
        pose: activePose,
      });
      hud?.refresh();
    },
    loadLookSlot: (id) => {
      const look = savedLooks.load().find((l) => l.id === id);
      if (!look) return;
      if (look.characterId !== activeId) selectCharacter(look.characterId);
      setCharacterOutfit(characters[activeId], validateOutfit(look.outfit).outfit);
      activePose = look.pose;
      setCharacterPose(characters[activeId], look.pose, performance.now() / 1000);
      syncSaveCharacter();
      hud?.refresh();
    },
    deleteLookSlot: (id) => {
      savedLooks.remove(id);
      hud?.refresh();
    },
    setBackdrop: (id) => {
      studio.setBackdrop(id);
      syncSaveCharacter();
      hud?.refresh();
    },
    setCameraPreset: (preset) => {
      cameraPreset = preset;
      applyCameraPreset(preset);
      hud?.refresh();
    },
    toggleMute: () => {
      audio.setMuted(!audio.muted);
      return audio.muted;
    },
    downloadPhoto: () => {
      const wasPhoto = hud?.isPhotoMode?.();
      hud?.setPhotoMode?.(true);
      requestAnimationFrame(() => {
        studio.renderer.render(studio.scene, studio.camera);
        const a = document.createElement('a');
        a.href = canvas.toDataURL('image/png');
        a.download = `maiden-${activeId}-${Date.now()}.png`;
        a.click();
        if (!wasPhoto) hud?.setPhotoMode?.(false);
      });
    },
    save: () => {
      syncSaveCharacter();
      persistence.save(saveData);
    },
  });

  setLoading(1, 'Ready');
  if (loadingEl) {
    loadingEl.classList.add('done');
    setTimeout(() => loadingEl.remove(), 450);
  }

  setInterval(() => {
    syncSaveCharacter();
    persistence.save(saveData);
  }, 8000);

  window.addEventListener('resize', () => studio.resize());
  window.addEventListener('orientationchange', () => setTimeout(() => studio.resize(), 100));

  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const character = characters[activeId];

    if (fireflyOn) {
      firefly.followPointer(controls?.pointerNDC, studio.camera, character.group);
    }
    const fly = firefly.update(dt, character.group, character.vrm);

    updateCharacter(character, dt, {
      pointerNDC: controls?.pointerNDC,
      now: now / 1000,
      camera: studio.camera,
      fireflyWorldPos: fireflyOn ? fly.worldPos : null,
      fireflyNearFace: fireflyOn && fly.nearFace,
    });
    controls?.updateCamera(character.group, dt);
    gizmos.sync(character.vrm, controls?.getMode() === 'move', null, studio.camera);
    studio.update?.(dt);
    studio.updateContactShadow(character.group);
    fx.update(dt);
    studio.renderer.render(studio.scene, studio.camera);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  window.__maiden = {
    getActiveId: () => activeId,
    selectCharacter,
    characters,
    poke: (zone = 'face') =>
      runQuickAction(zone === 'hair' || zone === 'head' ? 'headpat' : zone === 'face' ? 'cheek' : 'tickle'),
    setPose: (id) => {
      activePose = id;
      setCharacterPose(characters[activeId], id, performance.now() / 1000);
      hud?.refresh();
    },
    setExpression: (id) => {
      setCharacterExpression(characters[activeId], id, performance.now() / 1000);
      hud?.refresh();
    },
    applyPreset: (id) => {
      setCharacterOutfit(characters[activeId], applyWardrobePreset(activeId, id));
      hud?.refresh();
    },
    setAccessory: (id) => {
      const c = characters[activeId];
      setCharacterOutfit(
        c,
        validateOutfit({
          ...c.outfit,
          accessory: id,
          accessories: undefined,
        }).outfit,
      );
      hud?.refresh();
    },
    setAccessories: (slots) => {
      const c = characters[activeId];
      setCharacterOutfit(c, validateOutfit({ ...c.outfit, accessories: slots }).outfit);
      hud?.refresh();
    },
    setMode: (m) => controls?.setMode(m),
    windGust: () => runQuickAction('gust'),
    hop: () => runQuickAction('hop'),
    setWind: (v) => {
      windStrength = v;
      setCharacterWind(characters[activeId], v);
    },
    setBackdrop: (id) => {
      studio.setBackdrop(id);
      hud?.refresh();
    },
    setCameraPreset: (p) => {
      cameraPreset = p;
      applyCameraPreset(p);
    },
    setKeyLightAngle: (d) => studio.setKeyLightAngle(d),
    setRimGlow: (v) => studio.setRimGlow(v),
    setFirefly: (on) => {
      fireflyOn = Boolean(on);
      firefly.setEnabled(fireflyOn);
      hud?.refresh();
    },
    setFrozen: (on) => {
      frozen = Boolean(on);
      setCharacterFrozen(characters[activeId], frozen);
      hud?.setFrozen?.(frozen);
    },
    getFirefly: () => fireflyOn,
    getFrozen: () => frozen,
    getKeyLightAngle: () => studio.keyLightAngle,
    getRimGlow: () => studio.rimGlow,
    getMood: () => characters[activeId].mood.value,
    getExpression: () => characters[activeId].expression.current,
    getOutfit: () => characters[activeId].outfit,
    ready: true,
  };
}

boot().catch((err) => {
  console.error(err);
  if (loadingLabel) loadingLabel.textContent = `Failed to load: ${err.message || err}`;
});
