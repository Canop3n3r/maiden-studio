import { PERSONALITIES } from '../core/personalities.js';
import {
  ACCESSORY_SLOTS,
  COLOR_PALETTES,
  RECOLOR_CHANNELS,
  getItem,
  presetsForCharacter,
} from '../core/wardrobe-catalog.js';
import { CHEEK_ACCENTS } from '../core/cheek-accents.js';
import { POSES } from '../core/poses.js';
import { EMOTES } from '../core/emotes.js';
import { EXPRESSION_PILLS } from '../core/expressions.js';
import { BACKDROPS } from '../studio/scene.js';
import { TRIO_FORMATIONS } from '../studio/trio-stage.js';
import { PHOTO_FRAMES } from '../studio/photo-frame.js';
import { moodLabel } from '../core/mood.js';
import { hideReactionToast } from './reaction-toast.js';

/**
 * @param {object} api
 */
export function createHUD(api) {
  const hud = document.getElementById('hud');
  const panel = document.getElementById('panel');
  const moodFill = document.getElementById('mood-fill');
  const moodSlider = document.getElementById('mood-slider');
  const moodStatus = document.getElementById('mood-status');
  const blushSlider = document.getElementById('blush-slider');
  const windSlider = document.getElementById('wind-slider');
  const keyLightSlider = document.getElementById('key-light-slider');
  const rimGlowSlider = document.getElementById('rim-glow-slider');
  const characterList = document.getElementById('character-list');
  const presetList = document.getElementById('preset-list');
  const recolorChannels = document.getElementById('recolor-channels');
  const colorSwatches = document.getElementById('color-swatches');
  const accessorySlotsEl = document.getElementById('accessory-slots');
  const poseList = document.getElementById('pose-list');
  const expressionList = document.getElementById('expression-list');
  const backdropList = document.getElementById('backdrop-list');
  const savedLooksEl = document.getElementById('saved-looks');
  const holdPoseToggle = document.getElementById('hold-pose-toggle');
  const fireflyToggle = document.getElementById('firefly-toggle');
  const bubblesToggle = document.getElementById('bubbles-toggle');
  const spotlightToggle = document.getElementById('spotlight-toggle');
  const lowgToggle = document.getElementById('lowg-toggle');
  const lowgStudioToggle = document.getElementById('lowg-studio-toggle');
  const fabricShimmerToggle = document.getElementById('fabric-shimmer-toggle');
  const autoShowcaseToggle = document.getElementById('auto-showcase-toggle');
  const vignetteToggle = document.getElementById('vignette-toggle');
  const hairSheenSlider = document.getElementById('hair-sheen-slider');
  const hairHighlightSlider = document.getElementById('hair-highlight-slider');
  const hairHighlightSwatches = document.getElementById('hair-highlight-swatches');
  const eyeSparkleSlider = document.getElementById('eye-sparkle-slider');
  const cheekAccentList = document.getElementById('cheek-accent-list');
  const themeList = document.getElementById('theme-list');
  const trioThemeSyncRow = document.getElementById('trio-theme-sync-row');
  const savedPosesEl = document.getElementById('saved-poses');
  const undoLookBtn = document.getElementById('btn-undo-look');
  const redoLookBtn = document.getElementById('btn-redo-look');
  const emoteList = document.getElementById('emote-list');
  const freezeBtn = document.getElementById('btn-freeze');
  const photoFreezeBtn = document.getElementById('btn-photo-freeze');
  const trioFormationsEl = document.getElementById('trio-formations');

  let activeTab = 'characters';
  let recolorChannel = 'hair';
  let panelCollapsed = false;
  let photoMode = false;
  let frozen = false;

  function syncPill(el, on) {
    if (!el) return;
    el.setAttribute('aria-checked', on ? 'true' : 'false');
    el.classList.toggle('active', on);
  }

  function bindPill(el, getter, setter) {
    if (!el) return;
    el.addEventListener('click', () => {
      const next = !getter();
      setter(next);
      syncPill(el, next);
    });
  }

  document.querySelectorAll('.tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      activeTab = tab.dataset.tab;
      document.querySelectorAll('.tab').forEach((t) => t.classList.toggle('active', t === tab));
      document.querySelectorAll('.tab-panel').forEach((p) => {
        p.classList.toggle('active', p.id === `tab-${activeTab}`);
      });
    });
  });

  document.querySelectorAll('.mode-btn[data-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.mode-btn[data-mode]').forEach((b) => b.classList.toggle('active', b === btn));
      api.setMode(btn.dataset.mode);
    });
  });

  document.querySelectorAll('.camera-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.camera-btn').forEach((b) => b.classList.toggle('active', b === btn));
      document.getElementById('btn-back-view')?.classList.remove('active');
      api.setCameraPreset?.(btn.dataset.camera);
    });
  });

  document.getElementById('btn-back-view')?.addEventListener('click', () => {
    const on = api.spinToBackView?.();
    document.getElementById('btn-back-view')?.classList.toggle('active', Boolean(on));
    if (on) {
      document.querySelectorAll('.camera-btn').forEach((b) => b.classList.remove('active'));
    }
  });

  document.querySelectorAll('.stage-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.stage-btn').forEach((b) => b.classList.toggle('active', b === btn));
      api.setStageMode?.(btn.dataset.stage);
      syncTrioFormations();
    });
  });

  document.querySelectorAll('.formation-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      api.setTrioFormation?.(btn.dataset.formation);
      syncTrioFormations();
    });
  });

  function syncTrioFormations() {
    const trio = (api.getStageMode?.() ?? 'solo') === 'trio';
    trioFormationsEl?.classList.toggle('hidden', !trio);
    if (trioThemeSyncRow) trioThemeSyncRow.hidden = !trio;
    const active = api.getTrioFormation?.() ?? 'classic';
    document.querySelectorAll('.formation-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.formation === active);
    });
    void TRIO_FORMATIONS;
  }

  document.querySelectorAll('.photo-frame-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      api.setPhotoFrame?.(btn.dataset.frame);
      syncPhotoFrames();
    });
  });

  function syncPhotoFrames() {
    const active = api.getPhotoFrame?.() ?? 'full';
    document.querySelectorAll('.photo-frame-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.frame === active);
    });
    document.getElementById('app')?.setAttribute('data-photo-frame', active);
    void PHOTO_FRAMES;
  }

  document.getElementById('btn-hide-hud').addEventListener('click', () => {
    hud.classList.add('hidden');
    document.getElementById('btn-show-hud').classList.remove('hidden');
  });
  document.getElementById('btn-show-hud').addEventListener('click', () => {
    hud.classList.remove('hidden');
    document.getElementById('btn-show-hud').classList.add('hidden');
  });

  function syncDrawerCamera() {
    const mobile = window.matchMedia('(max-width: 768px)').matches;
    const domCollapsed = panel?.classList.contains('collapsed');
    panelCollapsed = Boolean(domCollapsed);
    const open = mobile && !panelCollapsed && !photoMode;
    api.setDrawerLift?.(open ? 1 : 0);
  }

  const drawer = document.getElementById('btn-drawer');
  drawer.addEventListener('click', () => {
    panelCollapsed = !panelCollapsed;
    panel.classList.toggle('collapsed', panelCollapsed);
    drawer.classList.toggle('open', !panelCollapsed);
    syncDrawerCamera();
  });

  document.getElementById('btn-mute')?.addEventListener('click', () => {
    const muted = api.toggleMute?.();
    const btn = document.getElementById('btn-mute');
    if (btn) {
      btn.classList.toggle('active', muted);
      btn.querySelector('.icon-speaker')?.classList.toggle('hidden', muted);
      btn.querySelector('.icon-muted')?.classList.toggle('hidden', !muted);
    }
  });

  function syncFreezeButtons() {
    const label = frozen ? 'Unfreeze' : 'Freeze';
    if (freezeBtn) freezeBtn.textContent = frozen ? 'Unfreeze Frame' : 'Freeze Frame';
    if (photoFreezeBtn) photoFreezeBtn.textContent = label;
    freezeBtn?.classList.toggle('active', frozen);
    photoFreezeBtn?.classList.toggle('active', frozen);
  }

  function setFrozen(on) {
    frozen = Boolean(on);
    api.setFrozen?.(frozen);
    syncFreezeButtons();
  }

  function setPhotoMode(on) {
    photoMode = on;
    document.getElementById('app')?.classList.toggle('photo-mode', on);
    document.getElementById('photo-exit')?.classList.toggle('hidden', !on);
    if (on) {
      hideReactionToast();
      hud.classList.add('hidden');
      document.getElementById('btn-show-hud')?.classList.add('hidden');
      syncPhotoFrames();
    } else {
      hud.classList.remove('hidden');
      if (frozen) setFrozen(false);
    }
  }

  document.getElementById('btn-photo')?.addEventListener('click', () => setPhotoMode(true));
  document.getElementById('btn-photo-exit')?.addEventListener('click', () => setPhotoMode(false));
  document.getElementById('btn-photo-save')?.addEventListener('click', () => api.downloadPhoto?.());
  document.getElementById('btn-photo-showcase')?.addEventListener('click', () => {
    const next = !api.getAutoShowcase?.();
    api.setAutoShowcase?.(next);
    syncPill(autoShowcaseToggle, next);
  });
  freezeBtn?.addEventListener('click', () => setFrozen(!frozen));
  photoFreezeBtn?.addEventListener('click', () => setFrozen(!frozen));
  undoLookBtn?.addEventListener('click', () => api.undoLook?.());
  redoLookBtn?.addEventListener('click', () => api.redoLook?.());

  document.querySelectorAll('[data-quick]').forEach((btn) => {
    btn.addEventListener('click', () => api.quickAction?.(btn.dataset.quick));
  });

  document.getElementById('btn-wind-gust')?.addEventListener('click', () => api.windGust?.());
  document.getElementById('btn-reset-pose')?.addEventListener('click', () => api.resetPose?.());
  document.getElementById('btn-mirror-pose')?.addEventListener('click', () => api.mirrorPose?.());
  document.getElementById('btn-clear-acc')?.addEventListener('click', () => api.clearAccessories?.());
  document.getElementById('btn-randomize-look')?.addEventListener('click', () => api.randomizeLook?.());
  document.getElementById('btn-save-look-slot')?.addEventListener('click', () => {
    const name = prompt('Name this look', `${api.getActiveId()} look`);
    if (name) api.saveLookSlot?.(name);
  });
  document.getElementById('btn-import-look')?.addEventListener('click', () => {
    const code = prompt('Paste Look Code');
    if (code) api.importLookCode?.(code);
  });

  bindPill(fireflyToggle, () => Boolean(api.getFirefly?.()), (on) => api.setFirefly?.(on));
  bindPill(bubblesToggle, () => Boolean(api.getBubbles?.()), (on) => api.setBubbles?.(on));
  bindPill(spotlightToggle, () => Boolean(api.getSpotlight?.()), (on) => api.setSpotlight?.(on));
  bindPill(lowgToggle, () => Boolean(api.getLowG?.()), (on) => {
    api.setLowG?.(on);
    syncPill(lowgStudioToggle, on);
  });
  bindPill(lowgStudioToggle, () => Boolean(api.getLowG?.()), (on) => {
    api.setLowG?.(on);
    syncPill(lowgToggle, on);
  });
  bindPill(
    fabricShimmerToggle,
    () => Boolean(api.getOutfit?.()?.fabricShimmer),
    (on) => api.setFabricShimmer?.(on),
  );
  bindPill(autoShowcaseToggle, () => Boolean(api.getAutoShowcase?.()), (on) => api.setAutoShowcase?.(on));
  bindPill(vignetteToggle, () => Boolean(api.getStudioVignette?.()), (on) => api.setStudioVignette?.(on));

  hairSheenSlider?.addEventListener('input', () => {
    api.setHairSheen?.(Number(hairSheenSlider.value) / 100);
  });
  eyeSparkleSlider?.addEventListener('input', () => {
    api.setEyeSparkle?.(Number(eyeSparkleSlider.value) / 100);
  });

  function renderThemes() {
    if (!themeList) return;
    themeList.innerHTML = '';
    const activeTheme = api.getLastStyleTheme?.() ?? null;
    for (const theme of api.getStyleThemes?.() ?? []) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `chip${activeTheme === theme.id ? ' active' : ''}`;
      btn.textContent = theme.name;
      btn.addEventListener('click', () => api.applyStyleTheme?.(theme.id));
      themeList.appendChild(btn);
    }
    if (trioThemeSyncRow) {
      trioThemeSyncRow.hidden = (api.getStageMode?.() ?? 'solo') !== 'trio';
    }
  }

  document.getElementById('btn-style-whole-trio')?.addEventListener('click', () => {
    api.styleWholeTrio?.(api.getLastStyleTheme?.() ?? 'sakura-bloom');
  });

  function renderHairHighlights(outfit) {
    if (!hairHighlightSwatches) return;
    hairHighlightSwatches.innerHTML = '';
    const current = outfit?.hairHighlight;
    const none = document.createElement('button');
    none.type = 'button';
    none.className = `swatch${!current ? ' active' : ''}`;
    none.style.background = 'linear-gradient(135deg,#2a2228,#6e6360)';
    none.title = 'None';
    none.addEventListener('click', () => api.setHairHighlight?.(null));
    hairHighlightSwatches.appendChild(none);
    for (const hex of COLOR_PALETTES.hairHighlight ?? []) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `swatch${current?.toLowerCase() === hex.toLowerCase() ? ' active' : ''}`;
      btn.style.background = hex;
      btn.title = hex;
      btn.addEventListener('click', () => api.setHairHighlight?.(hex));
      hairHighlightSwatches.appendChild(btn);
    }
    if (hairHighlightSlider && document.activeElement !== hairHighlightSlider) {
      hairHighlightSlider.value = String(Math.round((outfit?.hairHighlightIntensity ?? 0) * 100));
    }
  }

  hairHighlightSlider?.addEventListener('input', () => {
    api.setHairHighlightIntensity?.(Number(hairHighlightSlider.value) / 100);
  });

  function renderSavedPoses() {
    if (!savedPosesEl) return;
    savedPosesEl.innerHTML = '';
    const poses = api.getSavedPoses?.() ?? [];
    if (!poses.length) {
      const empty = document.createElement('p');
      empty.className = 'section-label';
      empty.textContent = 'No saved poses yet';
      savedPosesEl.appendChild(empty);
      return;
    }
    for (const pose of poses) {
      const wrap = document.createElement('div');
      wrap.className = 'saved-look-row';
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'chip saved-look-chip';
      btn.innerHTML = `<span class="look-label">${pose.name}<span class="sub">${pose.characterId}</span></span>`;
      btn.addEventListener('click', () => api.loadSavedPose?.(pose.id));
      const del = document.createElement('button');
      del.type = 'button';
      del.className = 'chip danger';
      del.textContent = '×';
      del.title = 'Delete';
      del.addEventListener('click', (e) => {
        e.stopPropagation();
        api.deleteSavedPose?.(pose.id);
      });
      wrap.append(btn, del);
      savedPosesEl.appendChild(wrap);
    }
  }

  document.getElementById('btn-save-pose')?.addEventListener('click', () => {
    const name = prompt('Name this pose', 'Custom Pose');
    if (name) api.saveCurrentPose?.(name);
  });

  function syncLookHistoryButtons() {
    if (undoLookBtn) undoLookBtn.disabled = !api.canUndoLook?.();
    if (redoLookBtn) redoLookBtn.disabled = !api.canRedoLook?.();
  }

  function wireFineTune(id, key, scale = 0.01) {
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener('input', () => {
      api.setFineTune?.({ [key]: Number(el.value) * scale });
    });
  }
  wireFineTune('ft-head-turn', 'headTurn', 0.01);
  wireFineTune('ft-head-tilt', 'headTilt', 0.01);
  wireFineTune('ft-smile', 'smile', 0.01);
  wireFineTune('ft-wink', 'wink', 0.01);
  wireFineTune('ft-arm-lift', 'armLift', 0.01);

  function renderEmotes(activeId) {
    if (!emoteList) return;
    emoteList.innerHTML = '';
    for (const emote of EMOTES) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `chip${activeId === emote.id ? ' active' : ''}`;
      btn.textContent = emote.name;
      btn.addEventListener('click', () => api.playEmote?.(emote.id));
      emoteList.appendChild(btn);
    }
  }

  function syncFineTuneSliders() {
    const ft = api.getFineTune?.() ?? {};
    const set = (id, v, mult = 100) => {
      const el = document.getElementById(id);
      if (el && document.activeElement !== el) el.value = String(Math.round((v ?? 0) * mult));
    };
    set('ft-head-turn', ft.headTurn);
    set('ft-head-tilt', ft.headTilt);
    set('ft-smile', ft.smile);
    set('ft-wink', ft.wink);
    set('ft-arm-lift', ft.armLift);
  }

  function renderCharacters(activeId) {
    characterList.innerHTML = '';
    for (const p of PERSONALITIES) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `chip${p.id === activeId ? ' active' : ''}`;
      btn.innerHTML = `${p.name}<span class="sub">${p.tagline}</span>`;
      btn.addEventListener('click', () => api.selectCharacter(p.id));
      characterList.appendChild(btn);
    }
  }

  function renderMood(value, expression) {
    const v = Math.max(0, Math.min(100, value));
    moodFill.style.width = `${v}%`;
    if (moodSlider && document.activeElement !== moodSlider) moodSlider.value = String(Math.round(v));
    if (moodStatus) moodStatus.textContent = moodLabel(v, expression);
  }

  if (moodSlider) {
    moodSlider.addEventListener('input', () => {
      api.setMood?.(Number(moodSlider.value));
      renderMood(Number(moodSlider.value), api.getExpression?.());
    });
  }

  if (blushSlider) {
    blushSlider.addEventListener('input', () => api.setBlush?.(Number(blushSlider.value) / 100));
  }

  if (windSlider) {
    windSlider.addEventListener('input', () => api.setWind?.(Number(windSlider.value) / 100));
  }

  if (keyLightSlider) {
    keyLightSlider.addEventListener('input', () => api.setKeyLightAngle?.(Number(keyLightSlider.value)));
  }

  if (rimGlowSlider) {
    rimGlowSlider.addEventListener('input', () => api.setRimGlow?.(Number(rimGlowSlider.value) / 100));
  }

  if (holdPoseToggle) {
    holdPoseToggle.addEventListener('change', () => api.setHoldPose?.(holdPoseToggle.checked));
  }

  function renderPresets(characterId) {
    if (!presetList) return;
    presetList.innerHTML = '';
    for (const preset of presetsForCharacter(characterId)) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'chip';
      btn.textContent = preset.name;
      btn.addEventListener('click', () => api.applyPreset?.(preset.id));
      presetList.appendChild(btn);
    }
  }

  function renderRecolorChannels() {
    if (!recolorChannels) return;
    recolorChannels.innerHTML = '';
    for (const ch of RECOLOR_CHANNELS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `chip${ch.id === recolorChannel ? ' active' : ''}`;
      btn.textContent = ch.label;
      btn.addEventListener('click', () => {
        recolorChannel = ch.id;
        renderRecolorChannels();
        renderSwatches(api.getOutfit());
      });
      recolorChannels.appendChild(btn);
    }
  }

  function renderSwatches(outfit) {
    if (!colorSwatches) return;
    colorSwatches.innerHTML = '';
    if (!outfit) return;
    let palette = COLOR_PALETTES.soft;
    if (recolorChannel === 'hair') palette = COLOR_PALETTES.hair;
    else if (recolorChannel === 'eyes') palette = COLOR_PALETTES.eyes;
    else palette = [...COLOR_PALETTES.soft, ...COLOR_PALETTES.jewel, ...COLOR_PALETTES.neutrals, ...COLOR_PALETTES.vivid];

    const currentColor = outfit.colors?.[recolorChannel];
    for (const hex of palette) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `swatch${currentColor?.toLowerCase() === hex.toLowerCase() ? ' active' : ''}`;
      btn.style.background = hex;
      btn.title = hex;
      btn.addEventListener('click', () => api.setWardrobeColor(recolorChannel, hex));
      colorSwatches.appendChild(btn);
    }
    if (blushSlider && outfit.blush != null) blushSlider.value = String(Math.round(outfit.blush * 100));
  }

  function renderAccessories(outfit) {
    if (!accessorySlotsEl) return;
    accessorySlotsEl.innerHTML = '';
    const slots = outfit?.accessories ?? {};
    for (const slot of ACCESSORY_SLOTS) {
      const block = document.createElement('div');
      block.className = 'accessory-slot';
      const label = document.createElement('p');
      label.className = 'accessory-slot-label';
      label.textContent = slot.label;
      const grid = document.createElement('div');
      grid.className = 'chip-grid';
      for (const itemId of slot.items) {
        const item = getItem(itemId);
        if (!item) continue;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `chip${slots[slot.id] === itemId ? ' active' : ''}`;
        btn.textContent = item.name;
        btn.addEventListener('click', () => api.setAccessorySlot?.(slot.id, itemId));
        grid.appendChild(btn);
      }
      block.append(label, grid);
      accessorySlotsEl.appendChild(block);
    }
  }

  function renderCheekAccents(outfit) {
    if (!cheekAccentList) return;
    cheekAccentList.innerHTML = '';
    const active = outfit?.cheekAccent ?? 'none';
    for (const accent of CHEEK_ACCENTS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `chip${active === accent.id ? ' active' : ''}`;
      btn.textContent = accent.name;
      btn.addEventListener('click', () => api.setCheekAccent?.(accent.id));
      cheekAccentList.appendChild(btn);
    }
  }

  function renderSavedLooks() {
    if (!savedLooksEl) return;
    savedLooksEl.innerHTML = '';
    const looks = api.getSavedLooks?.() ?? [];
    if (!looks.length) {
      const empty = document.createElement('p');
      empty.className = 'section-label';
      empty.textContent = 'No saved looks yet';
      savedLooksEl.appendChild(empty);
      return;
    }
    for (const look of looks) {
      const wrap = document.createElement('div');
      wrap.className = 'saved-look-row';
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'chip saved-look-chip';
      const swatches = api.getLookSwatches?.(look) ?? ['#6b4a3a', '#c45c5c', '#e8b878'];
      const dots = swatches
        .map((hex) => `<span class="look-swatch" style="background:${hex}"></span>`)
        .join('');
      btn.innerHTML = `<span class="look-swatches">${dots}</span><span class="look-label">${look.name}<span class="sub">${look.characterId}</span></span>`;
      btn.addEventListener('click', () => api.loadLookSlot?.(look.id));
      const copy = document.createElement('button');
      copy.type = 'button';
      copy.className = 'chip look-copy';
      copy.textContent = '⎘';
      copy.title = 'Copy Look Code';
      copy.addEventListener('click', (e) => {
        e.stopPropagation();
        api.copyLookCode?.(look.id);
      });
      const del = document.createElement('button');
      del.type = 'button';
      del.className = 'chip danger';
      del.textContent = '×';
      del.title = 'Delete';
      del.addEventListener('click', (e) => {
        e.stopPropagation();
        api.deleteLookSlot?.(look.id);
      });
      wrap.append(btn, copy, del);
      savedLooksEl.appendChild(wrap);
    }
  }

  document.getElementById('btn-surprise').addEventListener('click', () => api.surpriseOutfit());
  document.getElementById('btn-save').addEventListener('click', () => {
    api.save();
    const btn = document.getElementById('btn-save');
    const prev = btn.textContent;
    btn.textContent = 'Saved';
    setTimeout(() => {
      btn.textContent = prev;
    }, 900);
  });

  function renderPoses(activeId) {
    poseList.innerHTML = '';
    for (const pose of POSES) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `chip${pose.id === activeId ? ' active' : ''}`;
      btn.textContent = pose.name;
      btn.addEventListener('click', () => api.setPose(pose.id));
      poseList.appendChild(btn);
    }
  }

  function renderExpressions(current) {
    if (!expressionList) return;
    expressionList.innerHTML = '';
    for (const expr of EXPRESSION_PILLS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `chip${current === expr.id ? ' active' : ''}`;
      btn.textContent = expr.name;
      btn.addEventListener('click', () => api.setExpression?.(expr.id));
      expressionList.appendChild(btn);
    }
  }

  function renderBackdrops(activeId) {
    backdropList.innerHTML = '';
    for (const b of BACKDROPS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `chip${b.id === activeId ? ' active' : ''}`;
      btn.textContent = b.name;
      btn.addEventListener('click', () => api.setBackdrop(b.id));
      backdropList.appendChild(btn);
    }
  }

  const cameraPresetList = document.getElementById('camera-preset-list');
  function renderCameraPresets(active) {
    if (!cameraPresetList) return;
    cameraPresetList.innerHTML = '';
    for (const p of [
      { id: 'full', name: 'Full Body' },
      { id: 'upper', name: 'Upper Body' },
      { id: 'face', name: 'Face Close-up' },
    ]) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `chip${p.id === active ? ' active' : ''}`;
      btn.textContent = p.name;
      btn.addEventListener('click', () => {
        api.setCameraPreset?.(p.id);
        document.getElementById('btn-back-view')?.classList.remove('active');
        document.querySelectorAll('.camera-btn').forEach((b) => {
          b.classList.toggle('active', b.dataset.camera === p.id);
        });
      });
      cameraPresetList.appendChild(btn);
    }
  }

  renderCharacters(api.getActiveId());
  renderMood(api.getMood(), api.getExpression?.());
  renderThemes();
  renderPresets(api.getActiveId());
  renderRecolorChannels();
  renderSwatches(api.getOutfit());
  renderAccessories(api.getOutfit());
  renderCheekAccents(api.getOutfit());
  renderEmotes(api.getEmote?.());
  renderPoses(api.getPose());
  renderExpressions(api.getExpression?.());
  renderBackdrops(api.getBackdrop());
  renderCameraPresets(api.getCameraPreset?.() ?? 'full');
  renderSavedLooks();
  renderSavedPoses();
  renderHairHighlights(api.getOutfit());
  if (holdPoseToggle) holdPoseToggle.checked = Boolean(api.getHoldPose?.());
  if (windSlider) windSlider.value = String(Math.round((api.getWind?.() ?? 0.15) * 100));
  if (keyLightSlider) keyLightSlider.value = String(Math.round(api.getKeyLightAngle?.() ?? 42));
  if (rimGlowSlider) rimGlowSlider.value = String(Math.round((api.getRimGlow?.() ?? 0.65) * 100));
  syncPill(fireflyToggle, Boolean(api.getFirefly?.()));
  syncPill(bubblesToggle, Boolean(api.getBubbles?.()));
  syncPill(spotlightToggle, Boolean(api.getSpotlight?.()));
  syncPill(lowgToggle, Boolean(api.getLowG?.()));
  syncPill(lowgStudioToggle, Boolean(api.getLowG?.()));
  syncPill(fabricShimmerToggle, Boolean(api.getOutfit?.()?.fabricShimmer));
  syncPill(autoShowcaseToggle, Boolean(api.getAutoShowcase?.()));
  syncPill(vignetteToggle, Boolean(api.getStudioVignette?.()));
  if (hairSheenSlider && document.activeElement !== hairSheenSlider) {
    hairSheenSlider.value = String(Math.round((api.getOutfit?.()?.hairSheen ?? 0.45) * 100));
  }
  if (eyeSparkleSlider && document.activeElement !== eyeSparkleSlider) {
    eyeSparkleSlider.value = String(Math.round((api.getOutfit?.()?.eyeSparkle ?? 0.35) * 100));
  }
  document.querySelectorAll('.stage-btn').forEach((b) => {
    b.classList.toggle('active', b.dataset.stage === (api.getStageMode?.() ?? 'solo'));
  });
  syncTrioFormations();
  syncPhotoFrames();
  syncLookHistoryButtons();
  syncFineTuneSliders();
  syncFreezeButtons();

  if (window.matchMedia('(max-width: 820px)').matches) {
    panelCollapsed = false;
    drawer.classList.add('open');
  }
  syncDrawerCamera();
  window.addEventListener('resize', () => syncDrawerCamera());

  return {
    refresh() {
      renderCharacters(api.getActiveId());
      renderMood(api.getMood(), api.getExpression?.());
      renderThemes();
      renderPresets(api.getActiveId());
      renderSwatches(api.getOutfit());
      renderAccessories(api.getOutfit());
      renderCheekAccents(api.getOutfit());
      renderHairHighlights(api.getOutfit());
      renderEmotes(api.getEmote?.());
      renderPoses(api.getPose());
      renderExpressions(api.getExpression?.());
      renderBackdrops(api.getBackdrop());
      renderCameraPresets(api.getCameraPreset?.() ?? 'full');
      renderSavedLooks();
      renderSavedPoses();
      if (holdPoseToggle) holdPoseToggle.checked = Boolean(api.getHoldPose?.());
      syncPill(fireflyToggle, Boolean(api.getFirefly?.()));
      syncPill(bubblesToggle, Boolean(api.getBubbles?.()));
      syncPill(spotlightToggle, Boolean(api.getSpotlight?.()));
      syncPill(lowgToggle, Boolean(api.getLowG?.()));
      syncPill(lowgStudioToggle, Boolean(api.getLowG?.()));
      syncPill(fabricShimmerToggle, Boolean(api.getOutfit?.()?.fabricShimmer));
      syncPill(autoShowcaseToggle, Boolean(api.getAutoShowcase?.()));
      syncPill(vignetteToggle, Boolean(api.getStudioVignette?.()));
      if (hairSheenSlider && document.activeElement !== hairSheenSlider) {
        hairSheenSlider.value = String(Math.round((api.getOutfit?.()?.hairSheen ?? 0.45) * 100));
      }
      if (eyeSparkleSlider && document.activeElement !== eyeSparkleSlider) {
        eyeSparkleSlider.value = String(Math.round((api.getOutfit?.()?.eyeSparkle ?? 0.35) * 100));
      }
      document.querySelectorAll('.stage-btn').forEach((b) => {
        b.classList.toggle('active', b.dataset.stage === (api.getStageMode?.() ?? 'solo'));
      });
      syncTrioFormations();
      syncPhotoFrames();
      syncLookHistoryButtons();
      syncFineTuneSliders();
      frozen = Boolean(api.getFrozen?.());
      syncFreezeButtons();
      syncDrawerCamera();
    },
    setMood(value) {
      renderMood(value, api.getExpression?.());
    },
    isPhotoMode: () => photoMode,
    setPhotoMode,
    isFrozen: () => frozen,
    setFrozen,
  };
}
