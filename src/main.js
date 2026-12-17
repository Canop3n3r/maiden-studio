import * as THREE from 'three';
import './styles.css';
import { createStudio } from './studio/scene.js';
import { createStudioAudio } from './studio/audio.js';
import { createFxLayer, createGrabGizmos } from './studio/fx.js';
import { createFireflyToy } from './studio/firefly.js';
import { createSoapBubbles } from './studio/soap-bubbles.js';
import { createCursorSpotlight } from './studio/cursor-spotlight.js';
import {
  stageLayoutFor,
  pedestalScaleFor,
  actionStagger,
  trioCameraBias,
  normalizeFormation,
} from './studio/trio-stage.js';
import { createAutoShowcaseState, stepAutoShowcase } from './studio/auto-showcase.js';
import { cropCanvasToDataUrl, normalizePhotoFrame } from './studio/photo-frame.js';
import { showReactionToast, hideReactionToast, reactionToastMessage } from './ui/reaction-toast.js';
import {
  createCharacterFromVRM,
  updateCharacter,
  setCharacterOutfit,
  setCharacterPose,
  setCharacterExpression,
  setCharacterBlush,
  setCharacterCheekAccent,
  setCharacterHoldPose,
  setCharacterWind,
  setCharacterFrozen,
  setCharacterLowG,
  setCharacterFineTune,
  playCharacterEmote,
  hopCharacter,
  gustCharacter,
  resetCharacterPose,
  resetSpringBones,
  mirrorCharacterPose,
  pokeCharacter,
  snapshotCharacterPose,
  applyCharacterSavedPose,
} from './characters/character.js';
import {
  nextStrikeIndex,
  strikePoseFor,
  strikeSoloAt,
} from './core/strike-pose.js';
import { loadAllCast } from './characters/vrm-loader.js';
import { createControls } from './interaction/controls.js';
import { createHUD } from './ui/hud.js';
import { createPersistence, CHARACTER_IDS } from './core/persistence.js';
import {
  createSavedLooksStore,
  lookSwatchColors,
  encodeLookCode,
  decodeLookCode,
} from './core/saved-looks.js';
import { createSavedPosesStore } from './core/saved-poses.js';
import {
  surpriseOutfit,
  validateOutfit,
  applyWardrobePreset,
  setAccessorySlot,
  clearAllAccessories,
  randomizeLook,
  emptyAccessorySlots,
} from './core/wardrobe-catalog.js';
import {
  createLookHistory,
  seedLook,
  pushLook,
  undoLook,
  redoLook,
  canUndo,
  canRedo,
} from './core/look-history.js';
import { STYLE_THEMES, applyStyleTheme, trioThemeHueShift } from './core/style-themes.js';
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
const soapBubbles = createSoapBubbles(studio.scene);
const cursorSpotlight = createCursorSpotlight(studio.scene);
const persistence = createPersistence(window.localStorage);
const savedLooks = createSavedLooksStore(window.localStorage);
const savedPoses = createSavedPosesStore(window.localStorage);
const saveData = persistence.load();
/** @type {string} */
let lastStyleThemeId = 'sakura-bloom';

/** @type {Record<string, ReturnType<typeof createCharacterFromVRM>>} */
const characters = {};
let activeId = saveData.activeCharacter || 'clara';
let activePose = 'relaxed';
let activeEmote = null;
let holdPose = false;
let windStrength = typeof saveData.wind === 'number' ? saveData.wind : 0.15;
let fireflyOn = false;
let bubblesOn = false;
let spotlightOn = false;
let strikeIndex = 0;
let lowG = Boolean(saveData.lowG);
let frozen = false;
/** @type {'solo'|'trio'} */
let stageMode = 'solo';
/** @type {'classic'|'v-stage'|'huddle'} */
let trioFormation = 'classic';
/** @type {'full'|'portrait'|'square'} */
let photoFrame = 'full';
let studioVignette = false;
/** @type {ReturnType<typeof createHUD> | null} */
let hud = null;
/** @type {ReturnType<typeof createControls> | null} */
let controls = null;
let cameraPreset = saveData.cameraPreset || 'full';
const lookHistory = createLookHistory();
const autoShowcase = createAutoShowcaseState();
let onboardingDismissed = false;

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

/**
 * Run a Quick Play / Emote action on one character (used with trio stagger).
 * @param {string} charId
 * @param {string} kind
 * @param {number} now
 */
function runActionOnCharacter(charId, kind, now) {
  const c = characters[charId];
  if (!c) return;
  if (kind === 'headpat') {
    pokeCharacter(c, 'hair', now);
    burstNearHead(c, '#ffe0b0');
  } else if (kind === 'cheek') {
    pokeCharacter(c, 'face', now);
    burstNearHead(c, '#ffc0d0');
  } else if (kind === 'tickle') {
    pokeCharacter(c, 'waist', now);
    burstNearHead(c, '#e0ffc8');
  } else if (kind === 'twirl') {
    c.spinVel += 9;
    setCharacterPose(c, 'twirl', now);
    if (charId === activeId) activePose = 'twirl';
    gustCharacter(c, 0.85);
  } else if (kind === 'gust') {
    gustCharacter(c, 1.35);
  } else if (kind === 'hop') {
    hopCharacter(c);
    burstNearHead(c, '#ffe8c0');
  } else if (kind === 'petals') {
    setCharacterExpression(c, 'happy', now);
    c.blushBoost = Math.min(1, c.blushBoost + 0.25);
    c.lookTarget.position.y += 0.35;
    burstNearHead(c, studio.backdropId === 'starlight' ? '#d0e4ff' : '#ffc0d8');
  } else if (kind === 'strike') {
    // Handled in runQuickAction for coordinated trio roles
  } else if (kind.startsWith('emote:')) {
    playCharacterEmote(c, kind.slice(6));
  }
}

/**
 * Strike a Pose — solo cycle or coordinated Center Star + Flank Poses in trio.
 */
function runStrikePose() {
  const now = performance.now() / 1000;
  strikeIndex = nextStrikeIndex(strikeIndex);
  const idx = strikeIndex - 1;

  if (stageMode === 'trio') {
    const roles = {
      [activeId]: 'center',
    };
    const flanks = CHARACTER_IDS.filter((id) => id !== activeId);
    if (flanks[0]) roles[flanks[0]] = 'left';
    if (flanks[1]) roles[flanks[1]] = 'right';

    for (const id of CHARACTER_IDS) {
      const role = roles[id] ?? 'center';
      const beat = strikePoseFor(role, idx);
      const delay = (actionStagger(activeId)[id] ?? 0) * 1000;
      const apply = () => {
        const c = characters[id];
        if (!c) return;
        setCharacterPose(c, beat.pose, performance.now() / 1000);
        setCharacterExpression(c, beat.expression, performance.now() / 1000);
        resetSpringBones(c);
        burstNearHead(c, '#ffe8c8');
        if (id === activeId) activePose = beat.pose;
      };
      if (delay <= 0) apply();
      else setTimeout(apply, delay);
    }
  } else {
    const beat = strikeSoloAt(idx);
    const c = characters[activeId];
    setCharacterPose(c, beat.pose, now);
    setCharacterExpression(c, beat.expression, now);
    resetSpringBones(c);
    activePose = beat.pose;
    burstNearHead(c, '#ffe8c8');
  }

  audio.play('sparkle');
  fx.startPetalShower(1.6, studio.backdropId === 'starlight' ? 'stars' : 'petals');
}

function runQuickAction(kind) {
  const now = performance.now() / 1000;
  const targets = stageMode === 'trio' ? [...CHARACTER_IDS] : [activeId];
  const delays = stageMode === 'trio' ? actionStagger(activeId) : { [activeId]: 0 };

  if (kind === 'strike') {
    runStrikePose();
    hud?.setMood(characters[activeId].mood.value);
    hud?.refresh();
    return;
  }

  if (kind === 'petals') {
    const kindPetals = studio.backdropId === 'starlight' ? 'stars' : 'petals';
    fx.startPetalShower(5, kindPetals);
  }
  if (kind === 'headpat' || kind === 'cheek' || kind === 'tickle' || kind === 'hop') {
    toastFor(activeId, kind === 'headpat' ? 'hair' : kind === 'cheek' ? 'face' : kind === 'tickle' ? 'waist' : '', '');
  }

  for (const id of targets) {
    const delay = (delays[id] ?? 0) * 1000;
    if (delay <= 0) runActionOnCharacter(id, kind, now);
    else setTimeout(() => runActionOnCharacter(id, kind, performance.now() / 1000), delay);
  }

  if (!kind.startsWith('emote:')) {
    if (kind === 'headpat') audio.play('headpat');
    else if (kind === 'cheek') audio.play('poke');
    else if (kind === 'tickle' || kind === 'hop') audio.play('tickle');
    else if (kind === 'twirl') audio.play('twirl');
    else if (kind === 'gust' || kind === 'petals') audio.play('gust');
  }

  hud?.setMood(characters[activeId].mood.value);
  hud?.refresh();
}

function applyStageLayout(immediate = true) {
  const layout = stageLayoutFor(stageMode, activeId, trioFormation);
  for (const id of CHARACTER_IDS) {
    const c = characters[id];
    if (!c) continue;
    const L = layout[id];
    c.group.visible = stageMode === 'trio' || id === activeId;
    c._stageTarget = { ...L };
    // Always snap stage bases — inactive solo cast isn't updated each frame,
    // so lerping would leave girls stranded mid-stage when selected.
    if (immediate || stageMode === 'solo' || id === activeId) {
      c.stagePos = { x: L.x, z: L.z };
      c.stageYaw = L.yaw;
      c.stageScale = L.scale;
      c.group.position.x = L.x + c.worldOffset.x;
      c.group.position.z = L.z + c.worldOffset.z;
      c.group.rotation.y = L.yaw + c.facing;
      c.group.scale.setScalar(L.scale);
      // Kill teleport spring explosion (skirt / twin-tail flip)
      resetSpringBones(c);
    }
  }
  studio.setPedestalScale(pedestalScaleFor(stageMode, trioFormation));
  controls?.setTrioCameraBias(trioCameraBias(stageMode, trioFormation));
  applyCameraPreset(cameraPreset, true);
}

function setTrioFormation(id) {
  trioFormation = normalizeFormation(id);
  if (stageMode === 'trio') applyStageLayout(true);
  hud?.refresh();
}

function toastFor(characterId, zone, expr) {
  showReactionToast(reactionToastMessage(characterId, zone, expr), {
    photoMode: Boolean(hud?.isPhotoMode?.()),
  });
}

function commitLook(outfit) {
  setCharacterOutfit(characters[activeId], validateOutfit(outfit).outfit);
  pushLook(lookHistory, characters[activeId].outfit);
  syncSaveCharacter();
  hud?.refresh();
}

function dismissOnboarding() {
  if (onboardingDismissed) return;
  onboardingDismissed = true;
  document.getElementById('onboarding-hint')?.classList.add('hidden');
}

function setStageMode(mode) {
  stageMode = mode === 'trio' ? 'trio' : 'solo';
  applyStageLayout(true);
  hud?.refresh();
}

function syncSaveCharacter() {
  const c = characters[activeId];
  if (!c) return;
  saveData.characters[c.id] = {
    mood: c.mood.value,
    outfit: c.outfit,
    fineTune: c.fineTune,
  };
  saveData.activeCharacter = activeId;
  saveData.backdrop = studio.backdropId;
  saveData.wind = windStrength;
  saveData.keyLightAngle = studio.keyLightAngle;
  saveData.rimGlow = studio.rimGlow;
  saveData.cameraPreset = cameraPreset;
  saveData.lowG = lowG;
}

function selectCharacter(id) {
  if (!characters[id] || id === activeId) {
    if (characters[id]) applyStageLayout(true);
    return;
  }
  if (stageMode !== 'trio') {
    characters[activeId].group.visible = false;
  }
  activeId = id;
  characters[activeId].group.visible = true;
  activePose = characters[activeId].poseBlend.activeId;
  setCharacterHoldPose(characters[activeId], holdPose);
  setCharacterWind(characters[activeId], windStrength);
  setCharacterFrozen(characters[activeId], frozen);
  setCharacterLowG(characters[activeId], lowG);
  applyStageLayout(true);
  syncSaveCharacter();
  hud?.refresh();
}

function applyCameraPreset(preset, snap = false) {
  controls?.setCameraPreset(preset, snap);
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
    if (entry?.fineTune) setCharacterFineTune(characters[id], entry.fineTune);
    characters[id].group.visible = false;
    setCharacterWind(characters[id], windStrength);
    setCharacterLowG(characters[id], lowG);
    studio.scene.add(characters[id].group);
  }

  if (!characters[activeId]) activeId = 'clara';
  characters[activeId].group.visible = true;
  studio.setBackdrop(saveData.backdrop || 'portrait');
  if (typeof saveData.keyLightAngle === 'number') studio.setKeyLightAngle(saveData.keyLightAngle);
  if (typeof saveData.rimGlow === 'number') studio.setRimGlow(saveData.rimGlow);

  soapBubbles.setOnPop((point) => {
    fx.burstAt(point, '#e8f8ff', 18);
    audio.play('sparkle');
  });

  controls = createControls({
    canvas,
    camera: studio.camera,
    getCharacter: () => characters[activeId],
    getCharacters: () => characters,
    getStageMode: () => stageMode,
    onSelectCharacter: (id) => selectCharacter(id),
    getGizmoInteractables: () => gizmos.getInteractables(),
    onPointerDownConsume: (raycaster) => {
      if (!bubblesOn) return false;
      const hit = soapBubbles.hitTest(raycaster);
      if (!hit) return false;
      soapBubbles.popAt(hit.point);
      return true;
    },
    onSignatureDelight: (character) => {
      if (!character) return;
      const now = performance.now() / 1000;
      character.spinVel += 7.5;
      hopCharacter(character);
      setCharacterExpression(character, 'happy', now);
      character.blushBoost = Math.min(1, (character.blushBoost ?? 0) + 0.35);
      character.mood = setMoodValue(character.mood, Math.min(100, character.mood.value + 8));
      burstNearHead(character, '#ffb0d0');
      fx.floatHeartsAt(
        character.group.position.clone().add(new THREE.Vector3(0, 1.45, 0)),
        6,
      );
      fx.startPetalShower(1.4, studio.backdropId === 'starlight' ? 'stars' : 'petals');
      audio.play('sparkle');
      hud?.setMood(character.mood.value);
      hud?.refresh();
    },
    onMoodChange: () => {
      hud?.setMood(characters[activeId].mood.value);
      syncSaveCharacter();
    },
    onPokeFx: (zone, point, expr, meta) => {
      if (meta?.stroke) {
        fx.floatHeartsAt(point, 3 + Math.floor((meta.warmth ?? 0) * 4));
        fx.burstAt(point, '#ffe0b0', meta.sparkleTrail ? 10 : 6);
        audio.play('headpat');
        if ((meta.warmth ?? 0) > 0.35) toastFor(activeId, zone, 'happy');
        return;
      }
      const color = zone === 'hair' || zone === 'head' ? '#ffe0b0' : '#ffc0d0';
      fx.burstAt(point, color, zone === 'hair' ? 16 : 10);
      if (zone === 'hair' || zone === 'head') audio.play('headpat');
      else if (zone === 'face') audio.play('poke');
      else audio.play('tickle');
      toastFor(activeId, zone, expr);
    },
    onModeChange: (mode) => {
      gizmos.sync(
        characters[activeId]?.vrm,
        mode === 'move',
        null,
        studio.camera,
        characters[activeId]?.lookTarget ?? null,
      );
    },
  });
  applyStageLayout(true);
  applyCameraPreset(cameraPreset);
  seedLook(lookHistory, characters[activeId].outfit);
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
    getBubbles: () => bubblesOn,
    getSpotlight: () => spotlightOn,
    getLowG: () => lowG,
    getFrozen: () => frozen,
    getEmote: () => activeEmote,
    getFineTune: () => characters[activeId]?.fineTune,
    getSavedLooks: () => savedLooks.load(),
    getSavedPoses: () => savedPoses.load(),
    getLastStyleTheme: () => lastStyleThemeId,
    getStageMode: () => stageMode,
    setStageMode,
    getTrioFormation: () => trioFormation,
    setTrioFormation,
    getPhotoFrame: () => photoFrame,
    setPhotoFrame: (id) => {
      photoFrame = normalizePhotoFrame(id);
      document.getElementById('app')?.setAttribute('data-photo-frame', photoFrame);
      hud?.refresh();
    },
    getStudioVignette: () => studioVignette,
    setStudioVignette: (on) => {
      studioVignette = Boolean(on);
      document.getElementById('app')?.classList.toggle('studio-vignette', studioVignette);
      hud?.refresh();
    },
    getAutoShowcase: () => autoShowcase.enabled,
    setAutoShowcase: (on) => {
      autoShowcase.enabled = Boolean(on);
      if (autoShowcase.enabled) {
        autoShowcase.theta = controls?.orbit?.theta ?? 0;
        autoShowcase.zoomPhase = 0;
      }
      hud?.refresh();
    },
    canUndoLook: () => canUndo(lookHistory),
    canRedoLook: () => canRedo(lookHistory),
    undoLook: () => {
      const { outfit } = undoLook(lookHistory);
      if (!outfit) return;
      setCharacterOutfit(characters[activeId], validateOutfit(outfit).outfit);
      syncSaveCharacter();
      hud?.refresh();
    },
    redoLook: () => {
      const { outfit } = redoLook(lookHistory);
      if (!outfit) return;
      setCharacterOutfit(characters[activeId], validateOutfit(outfit).outfit);
      syncSaveCharacter();
      hud?.refresh();
    },
    applyStyleTheme: (themeId) => {
      lastStyleThemeId = themeId;
      commitLook(applyStyleTheme(characters[activeId].outfit, themeId));
    },
    styleWholeTrio: (themeId) => {
      const id = themeId || lastStyleThemeId || 'sakura-bloom';
      lastStyleThemeId = id;
      for (const cid of CHARACTER_IDS) {
        const next = applyStyleTheme(characters[cid].outfit, id, {
          hueShift: trioThemeHueShift(cid),
        });
        setCharacterOutfit(characters[cid], validateOutfit(next).outfit);
      }
      pushLook(lookHistory, characters[activeId].outfit);
      syncSaveCharacter();
      hud?.refresh();
    },
    getStyleThemes: () => STYLE_THEMES,
    setMode: (mode) => controls?.setMode(mode),
    setDrawerLift: (v, snap = false) => controls?.setDrawerLift?.(v, snap),
    spinToBackView: (force) => controls?.spinToBackView?.(force),
    selectCharacter,
    setMood: (value) => {
      characters[activeId].mood = setMoodValue(characters[activeId].mood, value);
      syncSaveCharacter();
    },
    setBlush: (blush) => {
      setCharacterBlush(characters[activeId], blush);
      pushLook(lookHistory, characters[activeId].outfit);
      syncSaveCharacter();
      hud?.refresh();
    },
    setCheekAccent: (accentId) => {
      setCharacterCheekAccent(characters[activeId], accentId);
      pushLook(lookHistory, characters[activeId].outfit);
      syncSaveCharacter();
      hud?.refresh();
    },
    setHairSheen: (v) => {
      commitLook({ ...characters[activeId].outfit, hairSheen: v });
    },
    setHairHighlight: (hex) => {
      const intensity =
        hex == null
          ? 0
          : Math.max(0.35, characters[activeId].outfit.hairHighlightIntensity ?? 0.45);
      commitLook({
        ...characters[activeId].outfit,
        hairHighlight: hex,
        hairHighlightIntensity: intensity,
      });
    },
    setHairHighlightIntensity: (v) => {
      commitLook({ ...characters[activeId].outfit, hairHighlightIntensity: v });
    },
    setFabricShimmer: (on) => {
      commitLook({ ...characters[activeId].outfit, fabricShimmer: on });
    },
    setEyeSparkle: (v) => {
      commitLook({ ...characters[activeId].outfit, eyeSparkle: v });
    },
    saveCurrentPose: (name) => {
      const snap = snapshotCharacterPose(characters[activeId], activePose);
      savedPoses.add({ name, ...snap });
      hud?.refresh();
    },
    loadSavedPose: (id) => {
      const pose = savedPoses.load().find((p) => p.id === id);
      if (!pose) return;
      if (pose.characterId !== activeId) selectCharacter(pose.characterId);
      applyCharacterSavedPose(characters[activeId], pose, performance.now() / 1000);
      activePose = pose.pose || activePose;
      syncSaveCharacter();
      hud?.refresh();
    },
    deleteSavedPose: (id) => {
      savedPoses.remove(id);
      hud?.refresh();
    },
    setWardrobeItem: (category, itemId) => {
      commitLook({ ...characters[activeId].outfit, [category]: itemId });
    },
    setAccessorySlot: (slot, itemId) => {
      const c = characters[activeId];
      const accessories = setAccessorySlot(c.outfit.accessories ?? emptyAccessorySlots(), slot, itemId);
      commitLook({ ...c.outfit, accessories });
    },
    clearAccessories: () => {
      commitLook(clearAllAccessories(characters[activeId].outfit));
    },
    randomizeLook: () => {
      commitLook(randomizeLook(characters[activeId].outfit));
    },
    setWardrobeColor: (category, hex) => {
      const c = characters[activeId];
      commitLook({ ...c.outfit, colors: { ...c.outfit.colors, [category]: hex } });
    },
    applyPreset: (presetId) => {
      commitLook(applyWardrobePreset(activeId, presetId));
    },
    surpriseOutfit: () => {
      commitLook(surpriseOutfit());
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
    setBubbles: (on) => {
      bubblesOn = Boolean(on);
      soapBubbles.setEnabled(bubblesOn);
    },
    setSpotlight: (on) => {
      spotlightOn = Boolean(on);
      cursorSpotlight.setEnabled(spotlightOn);
    },
    setLowG: (on) => {
      lowG = Boolean(on);
      for (const id of CHARACTER_IDS) setCharacterLowG(characters[id], lowG);
      syncSaveCharacter();
    },
    setFineTune: (partial) => {
      setCharacterFineTune(characters[activeId], partial);
      syncSaveCharacter();
    },
    playEmote: (id) => {
      activeEmote = id;
      if (stageMode === 'trio') {
        runQuickAction(`emote:${id}`);
      } else {
        playCharacterEmote(characters[activeId], id);
      }
      if (id === 'magic-cast') {
        setTimeout(() => fx.burstAt(new THREE.Vector3(0.2, 1.6, 0.3), '#ffe8a0', 20), 900);
        setTimeout(() => fx.startPetalShower(2.2, 'stars'), 1000);
      }
      audio.play(id === 'big-stretch' ? 'gust' : 'twirl');
      hud?.refresh();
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
    getLookSwatches: (look) => lookSwatchColors(look?.outfit),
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
    copyLookCode: async (id) => {
      const look = savedLooks.load().find((l) => l.id === id);
      if (!look) return;
      const code = encodeLookCode(look);
      try {
        await navigator.clipboard?.writeText?.(code);
      } catch {
        prompt('Copy Look Code', code);
      }
    },
    importLookCode: (code) => {
      const decoded = decodeLookCode(code);
      if (!decoded) {
        alert('Could not read that Look Code.');
        return;
      }
      savedLooks.add(decoded);
      if (decoded.characterId !== activeId) selectCharacter(decoded.characterId);
      setCharacterOutfit(characters[activeId], validateOutfit(decoded.outfit).outfit);
      activePose = decoded.pose;
      setCharacterPose(characters[activeId], decoded.pose, performance.now() / 1000);
      syncSaveCharacter();
      hud?.refresh();
    },
    setBackdrop: (id) => {
      studio.setBackdrop(id);
      syncSaveCharacter();
      hud?.refresh();
    },
    setCameraPreset: (preset, snap = false) => {
      cameraPreset = preset;
      applyCameraPreset(preset, snap);
      hud?.refresh();
    },
    toggleMute: () => {
      audio.setMuted(!audio.muted);
      return audio.muted;
    },
    downloadPhoto: () => {
      const wasPhoto = hud?.isPhotoMode?.();
      hud?.setPhotoMode?.(true);
      hideReactionToast();
      requestAnimationFrame(() => {
        studio.renderer.render(studio.scene, studio.camera);
        const a = document.createElement('a');
        a.href = cropCanvasToDataUrl(canvas, photoFrame);
        a.download = `maiden-${activeId}-${photoFrame}-${Date.now()}.png`;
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
    // Clamp dt so spring bones never explode after long frames / tab switches
    const dt = Math.min(1 / 30, (now - last) / 1000);
    last = now;
    const character = characters[activeId];
    // Always tick every cast member so stage/physics stay coherent when switching
    const updateIds = CHARACTER_IDS;

    const pointerOn = Boolean(controls?.pointerActive);
    if (fireflyOn) {
      firefly.followPointer(controls?.pointerNDC, studio.camera, character.group, pointerOn);
      if (!pointerOn) firefly.setPointerActive?.(false);
    }
    const fly = firefly.update(dt, character.group, character.vrm);
    soapBubbles.update(dt, character.group);
    cursorSpotlight.update(spotlightOn ? controls?.pointerNDC : null, studio.camera);
    const bubbleTrack =
      bubblesOn && !fireflyOn ? soapBubbles.getNearbyWorldPos(character.group) : null;

    for (const id of updateIds) {
      const c = characters[id];
      updateCharacter(c, dt, {
        pointerNDC: id === activeId ? controls?.pointerNDC : null,
        now: now / 1000,
        camera: studio.camera,
        moveMode: controls?.getMode() === 'move',
        fireflyWorldPos: fireflyOn && id === activeId ? fly.worldPos : null,
        fireflyNearFace: fireflyOn && id === activeId && fly.nearFace,
        bubbleWorldPos: bubbleTrack && id === activeId ? bubbleTrack : null,
      });
      if (c._emoteSparkle) {
        c._emoteSparkle = false;
        burstNearHead(c, '#ffe8a0');
        if (id === activeId) fx.startPetalShower(1.8, 'stars');
      }
    }

    if (autoShowcase.enabled && controls) {
      const bias = trioCameraBias(stageMode, trioFormation);
      const step = stepAutoShowcase(autoShowcase, dt, {
        baseRadius: (cameraPreset === 'face' ? 1.2 : cameraPreset === 'upper' ? 2.4 : 4.2) * bias.radiusMul,
        baseLookHeight: (cameraPreset === 'face' ? 1.52 : cameraPreset === 'upper' ? 1.3 : 0.95) + bias.lookHeightAdd,
        baseTheta: 0.08,
      });
      controls.targetOrbit.theta = step.theta;
      controls.targetOrbit.radius = step.radius;
      controls.lookHeight = step.lookHeight;
      if (step.poseNudge) {
        const poses = ['relaxed', 'showcase', 'wave', 'confident'];
        const pick = poses[Math.floor(Math.random() * poses.length)];
        if (stageMode === 'trio') {
          for (const id of CHARACTER_IDS) {
            setTimeout(
              () => setCharacterPose(characters[id], pick, performance.now() / 1000),
              (actionStagger(activeId)[id] ?? 0) * 1000,
            );
          }
        } else {
          setCharacterPose(character, pick, performance.now() / 1000);
          activePose = pick;
        }
      }
      // Soft breeze while showcasing
      if (Math.random() < dt * 0.08) gustCharacter(character, 0.25);
    }

    controls?.updateCamera(character.group, dt);
    gizmos.sync(
      character.vrm,
      controls?.getMode() === 'move',
      null,
      studio.camera,
      character.lookTarget ?? null,
    );
    studio.update?.(dt);
    studio.updateContactShadow(character.group);
    fx.update(dt);
    studio.renderer.render(studio.scene, studio.camera);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  // First-touch onboarding + desktop keyboard shortcuts
  const dismissOnce = () => dismissOnboarding();
  canvas.addEventListener('pointerdown', dismissOnce, { once: true });
  setTimeout(dismissOnce, 5000);

  window.addEventListener('keydown', (e) => {
    if (e.target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;
    dismissOnboarding();
    const key = e.key.toLowerCase();
    if (key === '1') selectCharacter('clara');
    else if (key === '2') selectCharacter('sera');
    else if (key === '3') selectCharacter('lyra');
    else if (key === 't') setStageMode(stageMode === 'trio' ? 'solo' : 'trio');
    else if (key === ' ' || key === 'spacebar') {
      e.preventDefault();
      runQuickAction('twirl');
    } else if (key === 'w') runQuickAction('gust');
    else if (key === 'f') {
      frozen = !frozen;
      setCharacterFrozen(characters[activeId], frozen);
      hud?.setFrozen?.(frozen);
    } else if (key === 'p') {
      const on = !hud?.isPhotoMode?.();
      hud?.setPhotoMode?.(on);
    } else if ((e.metaKey || e.ctrlKey) && key === 'z') {
      e.preventDefault();
      if (e.shiftKey) {
        const { outfit } = redoLook(lookHistory);
        if (outfit) {
          setCharacterOutfit(characters[activeId], validateOutfit(outfit).outfit);
          hud?.refresh();
        }
      } else {
        const { outfit } = undoLook(lookHistory);
        if (outfit) {
          setCharacterOutfit(characters[activeId], validateOutfit(outfit).outfit);
          hud?.refresh();
        }
      }
    }
  });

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
    setStageMode,
    getStageMode: () => stageMode,
    setTrioFormation,
    getTrioFormation: () => trioFormation,
    setPhotoFrame: (id) => {
      photoFrame = normalizePhotoFrame(id);
      document.getElementById('app')?.setAttribute('data-photo-frame', photoFrame);
      hud?.refresh();
    },
    getPhotoFrame: () => photoFrame,
    setStudioVignette: (on) => {
      studioVignette = Boolean(on);
      document.getElementById('app')?.classList.toggle('studio-vignette', studioVignette);
      hud?.refresh();
    },
    getStudioVignette: () => studioVignette,
    setAutoShowcase: (on) => {
      autoShowcase.enabled = Boolean(on);
      hud?.refresh();
    },
    getAutoShowcase: () => autoShowcase.enabled,
    applyStyleTheme: (id) => {
      lastStyleThemeId = id;
      commitLook(applyStyleTheme(characters[activeId].outfit, id));
    },
    styleWholeTrio: (themeId) => {
      const id = themeId || lastStyleThemeId || 'sakura-bloom';
      lastStyleThemeId = id;
      for (const cid of CHARACTER_IDS) {
        const next = applyStyleTheme(characters[cid].outfit, id, {
          hueShift: trioThemeHueShift(cid),
        });
        setCharacterOutfit(characters[cid], validateOutfit(next).outfit);
      }
      hud?.refresh();
    },
    undoLook: () => {
      const { outfit } = undoLook(lookHistory);
      if (!outfit) return;
      setCharacterOutfit(characters[activeId], validateOutfit(outfit).outfit);
      hud?.refresh();
    },
    redoLook: () => {
      const { outfit } = redoLook(lookHistory);
      if (!outfit) return;
      setCharacterOutfit(characters[activeId], validateOutfit(outfit).outfit);
      hud?.refresh();
    },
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
    setCameraPreset: (p, snap = false) => {
      cameraPreset = p;
      applyCameraPreset(p, snap);
    },
    spinToBackView: (force) => controls?.spinToBackView?.(force),
    setKeyLightAngle: (d) => studio.setKeyLightAngle(d),
    setRimGlow: (v) => studio.setRimGlow(v),
    setFirefly: (on) => {
      fireflyOn = Boolean(on);
      firefly.setEnabled(fireflyOn);
      hud?.refresh();
    },
    setBubbles: (on) => {
      bubblesOn = Boolean(on);
      soapBubbles.setEnabled(bubblesOn);
      hud?.refresh();
    },
    setSpotlight: (on) => {
      spotlightOn = Boolean(on);
      cursorSpotlight.setEnabled(spotlightOn);
      hud?.refresh();
    },
    setCheekAccent: (accentId) => {
      setCharacterCheekAccent(characters[activeId], accentId);
      hud?.refresh();
    },
    strikePose: () => runQuickAction('strike'),
    setLowG: (on) => {
      lowG = Boolean(on);
      for (const id of CHARACTER_IDS) setCharacterLowG(characters[id], lowG);
      hud?.refresh();
    },
    setFrozen: (on) => {
      frozen = Boolean(on);
      setCharacterFrozen(characters[activeId], frozen);
      hud?.setFrozen?.(frozen);
    },
    playEmote: (id) => {
      activeEmote = id;
      if (stageMode === 'trio') runQuickAction(`emote:${id}`);
      else playCharacterEmote(characters[activeId], id);
      hud?.refresh();
    },
    setFineTune: (partial) => {
      setCharacterFineTune(characters[activeId], partial);
    },
    setHairSheen: (v) => {
      const c = characters[activeId];
      setCharacterOutfit(c, validateOutfit({ ...c.outfit, hairSheen: v }).outfit);
      hud?.refresh();
    },
    setFabricShimmer: (on) => {
      const c = characters[activeId];
      setCharacterOutfit(c, validateOutfit({ ...c.outfit, fabricShimmer: on }).outfit);
      hud?.refresh();
    },
    petalShower: () => runQuickAction('petals'),
    setDrawerLift: (v, snap = false) => controls?.setDrawerLift?.(v, snap),
    getFirefly: () => fireflyOn,
    getBubbles: () => bubblesOn,
    getSpotlight: () => spotlightOn,
    getLowG: () => lowG,
    getFrozen: () => frozen,
    getKeyLightAngle: () => studio.keyLightAngle,
    getRimGlow: () => studio.rimGlow,
    getMood: () => characters[activeId].mood.value,
    getExpression: () => characters[activeId].expression.current,
    getOutfit: () => characters[activeId].outfit,
    getEmote: () => activeEmote,
    getFineTune: () => characters[activeId]?.fineTune,
    ready: true,
  };
}

boot().catch((err) => {
  console.error(err);
  if (loadingLabel) loadingLabel.textContent = `Failed to load: ${err.message || err}`;
});
