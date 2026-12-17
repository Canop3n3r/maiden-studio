import './styles.css';
import { createStudio } from './studio/scene.js';
import {
  createCharacter,
  updateCharacter,
  setCharacterOutfit,
  setCharacterPose,
  pokeCharacter,
} from './characters/character.js';
import { createControls } from './interaction/controls.js';
import { createHUD } from './ui/hud.js';
import { createPersistence, CHARACTER_IDS } from './core/persistence.js';
import { surpriseOutfit, validateOutfit } from './core/wardrobe-catalog.js';

const canvas = document.getElementById('stage');
const studio = createStudio(canvas);
const persistence = createPersistence(window.localStorage);
const saveData = persistence.load();

/** @type {Record<string, ReturnType<typeof createCharacter>>} */
const characters = {};
for (const id of CHARACTER_IDS) {
  const entry = saveData.characters[id];
  characters[id] = createCharacter(id, {
    mood: entry.mood,
    outfit: entry.outfit,
  });
  characters[id].group.visible = false;
  studio.scene.add(characters[id].group);
}

let activeId = saveData.activeCharacter;
if (!characters[activeId]) activeId = 'clara';
characters[activeId].group.visible = true;
studio.setBackdrop(saveData.backdrop);

let activePose = 'relaxed';
/** @type {ReturnType<typeof createHUD> | null} */
let hud = null;

function syncSaveCharacter() {
  const c = characters[activeId];
  saveData.characters[c.id] = {
    mood: c.mood.value,
    outfit: c.outfit,
  };
  saveData.activeCharacter = activeId;
  saveData.backdrop = studio.backdropId;
}

const controls = createControls({
  canvas,
  camera: studio.camera,
  getCharacter: () => characters[activeId],
  onMoodChange: () => {
    hud?.setMood(characters[activeId].mood.value);
    syncSaveCharacter();
  },
});

function selectCharacter(id) {
  if (!characters[id] || id === activeId) return;
  characters[activeId].group.visible = false;
  activeId = id;
  characters[activeId].group.visible = true;
  activePose = characters[activeId].poseBlend.activeId;
  syncSaveCharacter();
  hud?.refresh();
}

hud = createHUD({
  getActiveId: () => activeId,
  getMood: () => characters[activeId].mood.value,
  getOutfit: () => characters[activeId].outfit,
  getPose: () => activePose,
  getBackdrop: () => studio.backdropId,
  setMode: (mode) => controls.setMode(mode),
  selectCharacter,
  setWardrobeItem: (category, itemId) => {
    const c = characters[activeId];
    const next = validateOutfit({ ...c.outfit, [category]: itemId }).outfit;
    setCharacterOutfit(c, next);
    syncSaveCharacter();
    hud.refresh();
  },
  setWardrobeColor: (category, hex) => {
    const c = characters[activeId];
    const next = {
      ...c.outfit,
      colors: { ...c.outfit.colors, [category]: hex },
    };
    setCharacterOutfit(c, validateOutfit(next).outfit);
    syncSaveCharacter();
    hud.refresh();
  },
  setWardrobeFinish: (category, finish) => {
    const c = characters[activeId];
    const next = {
      ...c.outfit,
      finishes: { ...c.outfit.finishes, [category]: finish },
    };
    setCharacterOutfit(c, validateOutfit(next).outfit);
    syncSaveCharacter();
    hud.refresh();
  },
  surpriseOutfit: () => {
    const c = characters[activeId];
    setCharacterOutfit(c, surpriseOutfit());
    syncSaveCharacter();
    hud.refresh();
  },
  setPose: (poseId) => {
    activePose = poseId;
    setCharacterPose(characters[activeId], poseId, performance.now() / 1000);
    syncSaveCharacter();
    hud.refresh();
  },
  setBackdrop: (id) => {
    studio.setBackdrop(id);
    syncSaveCharacter();
    hud.refresh();
  },
  save: () => {
    syncSaveCharacter();
    persistence.save(saveData);
  },
});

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
    pointerNDC: controls.pointerNDC,
    now: t,
  });

  controls.updateCamera(character.group);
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
  surprise: () => {
    setCharacterOutfit(characters[activeId], surpriseOutfit());
    hud?.refresh();
  },
  getMood: () => characters[activeId].mood.value,
  getExpression: () => characters[activeId].expression.current,
};
