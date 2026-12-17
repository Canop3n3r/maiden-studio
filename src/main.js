import './styles.css';
import { createStudio } from './studio/scene.js';
import {
  createCharacterFromVRM,
  updateCharacter,
  setCharacterOutfit,
  setCharacterPose,
  pokeCharacter,
} from './characters/character.js';
import { loadAllCast } from './characters/vrm-loader.js';
import { createControls } from './interaction/controls.js';
import { createHUD } from './ui/hud.js';
import { createPersistence, CHARACTER_IDS } from './core/persistence.js';
import { surpriseOutfit, validateOutfit } from './core/wardrobe-catalog.js';

const canvas = document.getElementById('stage');
const loadingEl = document.getElementById('loading');
const loadingFill = document.getElementById('loading-fill');
const loadingLabel = document.getElementById('loading-label');

const studio = createStudio(canvas);
const persistence = createPersistence(window.localStorage);
const saveData = persistence.load();

/** @type {Record<string, ReturnType<typeof createCharacterFromVRM>>} */
const characters = {};
let activeId = saveData.activeCharacter || 'clara';
let activePose = 'relaxed';
/** @type {ReturnType<typeof createHUD> | null} */
let hud = null;
/** @type {ReturnType<typeof createControls> | null} */
let controls = null;
let cameraPreset = 'full'; // 'full' | 'face'

function setLoading(ratio, label) {
  if (loadingFill) loadingFill.style.width = `${Math.round(ratio * 100)}%`;
  if (loadingLabel) loadingLabel.textContent = label;
}

async function boot() {
  setLoading(0.05, 'Loading cast…');
  let done = 0;
  const vrms = await loadAllCast((id, r) => {
    const overall = (done + r) / CHARACTER_IDS.length;
    setLoading(0.05 + overall * 0.9, `Loading ${id}…`);
    if (r >= 0.999) done = Math.min(CHARACTER_IDS.length, done + 1);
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
  studio.setBackdrop(saveData.backdrop || 'cyclorama');

  controls = createControls({
    canvas,
    camera: studio.camera,
    getCharacter: () => characters[activeId],
    onMoodChange: () => {
      hud?.setMood(characters[activeId].mood.value);
      syncSaveCharacter();
    },
  });
  applyCameraPreset(cameraPreset);

  hud = createHUD({
    getActiveId: () => activeId,
    getMood: () => characters[activeId].mood.value,
    getOutfit: () => characters[activeId].outfit,
    getPose: () => activePose,
    getBackdrop: () => studio.backdropId,
    getCameraPreset: () => cameraPreset,
    setMode: (mode) => controls?.setMode(mode),
    selectCharacter,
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
    setWardrobeFinish: (category, finish) => {
      const c = characters[activeId];
      const next = {
        ...c.outfit,
        finishes: { ...c.outfit.finishes, [category]: finish },
      };
      setCharacterOutfit(c, validateOutfit(next).outfit);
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
    controls?.updateCamera(character.group);
    studio.updateContactShadow(character.group);
    studio.renderer.render(studio.scene, studio.camera);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  // Debug / Playwright hooks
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
  syncSaveCharacter();
  hud?.refresh();
}

function applyCameraPreset(preset) {
  if (!controls) return;
  if (preset === 'face') {
    controls.orbit.radius = 1.05;
    controls.orbit.phi = 1.32;
    controls.orbit.theta = 0.05;
    controls.lookHeight = 1.52;
  } else {
    controls.orbit.radius = 2.85;
    controls.orbit.phi = 1.28;
    controls.orbit.theta = 0.12;
    controls.lookHeight = 1.05;
  }
}

boot().catch((err) => {
  console.error(err);
  if (loadingLabel) loadingLabel.textContent = `Failed to load: ${err.message || err}`;
});
