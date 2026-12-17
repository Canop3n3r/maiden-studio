import './styles.css';
import { createStudio } from './studio/scene.js';
import {
  createCharacterFromVRM,
  updateCharacter,
  setCharacterOutfit,
  setCharacterPose,
  setCharacterExpression,
  setCharacterBlush,
  setCharacterHoldPose,
  pokeCharacter,
} from './characters/character.js';
import { loadAllCast } from './characters/vrm-loader.js';
import { createControls } from './interaction/controls.js';
import { createHUD } from './ui/hud.js';
import { createPersistence, CHARACTER_IDS } from './core/persistence.js';
import {
  surpriseOutfit,
  validateOutfit,
  applyWardrobePreset,
} from './core/wardrobe-catalog.js';
import { setMoodValue } from './core/mood.js';

const canvas = document.getElementById('stage');
const loadingEl = document.getElementById('loading');
const loadingFill = document.getElementById('loading-fill');
const loadingLabel = document.getElementById('loading-label');
const loadingPct = document.getElementById('loading-pct');

const studio = createStudio(canvas);
const persistence = createPersistence(window.localStorage);
const saveData = persistence.load();

/** @type {Record<string, ReturnType<typeof createCharacterFromVRM>>} */
const characters = {};
let activeId = saveData.activeCharacter || 'clara';
let activePose = 'relaxed';
let holdPose = false;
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

async function boot() {
  setLoading(0.02, 'Loading cast…');
  const vrms = await loadAllCast((id, r, overall) => {
    setLoading(0.02 + overall * 0.92, `Loading ${id}… ${Math.round(r * 100)}%`);
  });

  for (const id of CHARACTER_IDS) {
    const entry = saveData.characters[id];
    characters[id] = createCharacterFromVRM(id, vrms[id], {
      mood: entry?.mood ?? 50,
      outfit: entry?.outfit,
    });
    characters[id].group.visible = false;
    studio.scene.add(characters[id].group);
  }

  if (!characters[activeId]) activeId = 'clara';
  characters[activeId].group.visible = true;

  const initialBackdrop = saveData.backdrop || 'portrait';
  studio.setBackdrop(initialBackdrop);

  controls = createControls({
    canvas,
    camera: studio.camera,
    getCharacter: () => characters[activeId],
    onMoodChange: () => {
      hud?.setMood(characters[activeId].mood.value);
      syncSaveCharacter();
    },
  });
  // Aspect-aware framing (pull Full back so shoes + pedestal fit)
  applyCameraPreset(cameraPreset);
  window.addEventListener('resize', () => {
    applyCameraPreset(cameraPreset);
  });

  hud = createHUD({
    getActiveId: () => activeId,
    getMood: () => characters[activeId].mood.value,
    getOutfit: () => characters[activeId].outfit,
    getPose: () => activePose,
    getExpression: () => characters[activeId].expression.current,
    getBackdrop: () => studio.backdropId,
    getCameraPreset: () => cameraPreset,
    getHoldPose: () => holdPose,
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
      const next = validateOutfit({ ...c.outfit, [category]: itemId }).outfit;
      setCharacterOutfit(c, next);
      syncSaveCharacter();
      hud?.refresh();
    },
    setWardrobeColor: (category, hex) => {
      const c = characters[activeId];
      const next = {
        ...c.outfit,
        colors: { ...c.outfit.colors, [category]: hex },
      };
      setCharacterOutfit(c, validateOutfit(next).outfit);
      syncSaveCharacter();
      hud?.refresh();
    },
    applyPreset: (presetId) => {
      const c = characters[activeId];
      setCharacterOutfit(c, applyWardrobePreset(c.id, presetId));
      syncSaveCharacter();
      hud?.refresh();
    },
    surpriseOutfit: () => {
      const c = characters[activeId];
      setCharacterOutfit(c, surpriseOutfit());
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
    const t = now / 1000;
    const character = characters[activeId];
    updateCharacter(character, dt, {
      pointerNDC: controls?.pointerNDC,
      now: t,
      camera: studio.camera,
    });
    controls?.updateCamera(character.group, dt);
    studio.update?.(dt);
    studio.updateContactShadow(character.group);
    studio.renderer.render(studio.scene, studio.camera);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  window.__maiden = {
    getActiveId: () => activeId,
    selectCharacter,
    characters,
    poke: (zone = 'face') => {
      pokeCharacter(characters[activeId], zone, performance.now() / 1000);
      hud?.setMood(characters[activeId].mood.value);
    },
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
    surprise: () => {
      setCharacterOutfit(characters[activeId], surpriseOutfit());
      hud?.refresh();
    },
    getMood: () => characters[activeId].mood.value,
    getExpression: () => characters[activeId].expression.current,
    setCameraPreset: (p) => {
      cameraPreset = p;
      applyCameraPreset(p);
    },
    setBackdrop: (id) => studio.setBackdrop(id),
    ready: true,
  };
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
  syncSaveCharacter();
  hud?.refresh();
}

function applyCameraPreset(preset) {
  controls?.setCameraPreset(preset);
}

boot().catch((err) => {
  console.error(err);
  if (loadingLabel) loadingLabel.textContent = `Failed to load: ${err.message || err}`;
});
