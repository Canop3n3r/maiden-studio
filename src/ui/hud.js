import { PERSONALITIES } from '../core/personalities.js';
import {
  ACCESSORY_SLOTS,
  COLOR_PALETTES,
  RECOLOR_CHANNELS,
  getItem,
  presetsForCharacter,
} from '../core/wardrobe-catalog.js';
import { POSES } from '../core/poses.js';
import { EXPRESSION_PILLS } from '../core/expressions.js';
import { BACKDROPS } from '../studio/scene.js';
import { moodLabel } from '../core/mood.js';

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
  const freezeBtn = document.getElementById('btn-freeze');
  const photoFreezeBtn = document.getElementById('btn-photo-freeze');

  let activeTab = 'characters';
  let recolorChannel = 'hair';
  let panelCollapsed = false;
  let photoMode = false;
  let frozen = false;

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
      api.setCameraPreset?.(btn.dataset.camera);
    });
  });

  document.getElementById('btn-hide-hud').addEventListener('click', () => {
    hud.classList.add('hidden');
    document.getElementById('btn-show-hud').classList.remove('hidden');
  });
  document.getElementById('btn-show-hud').addEventListener('click', () => {
    hud.classList.remove('hidden');
    document.getElementById('btn-show-hud').classList.add('hidden');
  });

  const drawer = document.getElementById('btn-drawer');
  drawer.addEventListener('click', () => {
    panelCollapsed = !panelCollapsed;
    panel.classList.toggle('collapsed', panelCollapsed);
    drawer.classList.toggle('open', !panelCollapsed);
  });

  document.getElementById('btn-mute')?.addEventListener('click', () => {
    const muted = api.toggleMute?.();
    const btn = document.getElementById('btn-mute');
    if (btn) {
      btn.textContent = muted ? '🔇' : '♪';
      btn.classList.toggle('active', muted);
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
      hud.classList.add('hidden');
      document.getElementById('btn-show-hud')?.classList.add('hidden');
    } else {
      hud.classList.remove('hidden');
      if (frozen) setFrozen(false);
    }
  }

  document.getElementById('btn-photo')?.addEventListener('click', () => setPhotoMode(true));
  document.getElementById('btn-photo-exit')?.addEventListener('click', () => setPhotoMode(false));
  document.getElementById('btn-photo-save')?.addEventListener('click', () => api.downloadPhoto?.());
  freezeBtn?.addEventListener('click', () => setFrozen(!frozen));
  photoFreezeBtn?.addEventListener('click', () => setFrozen(!frozen));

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

  if (fireflyToggle) {
    fireflyToggle.addEventListener('change', () => api.setFirefly?.(fireflyToggle.checked));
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
      btn.className = 'chip';
      btn.innerHTML = `${look.name}<span class="sub">${look.characterId}</span>`;
      btn.addEventListener('click', () => api.loadLookSlot?.(look.id));
      const del = document.createElement('button');
      del.type = 'button';
      del.className = 'chip danger';
      del.textContent = '×';
      del.title = 'Delete';
      del.addEventListener('click', (e) => {
        e.stopPropagation();
        api.deleteLookSlot?.(look.id);
      });
      wrap.append(btn, del);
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
        document.querySelectorAll('.camera-btn').forEach((b) => {
          b.classList.toggle('active', b.dataset.camera === p.id);
        });
      });
      cameraPresetList.appendChild(btn);
    }
  }

  renderCharacters(api.getActiveId());
  renderMood(api.getMood(), api.getExpression?.());
  renderPresets(api.getActiveId());
  renderRecolorChannels();
  renderSwatches(api.getOutfit());
  renderAccessories(api.getOutfit());
  renderPoses(api.getPose());
  renderExpressions(api.getExpression?.());
  renderBackdrops(api.getBackdrop());
  renderCameraPresets(api.getCameraPreset?.() ?? 'full');
  renderSavedLooks();
  if (holdPoseToggle) holdPoseToggle.checked = Boolean(api.getHoldPose?.());
  if (windSlider) windSlider.value = String(Math.round((api.getWind?.() ?? 0.15) * 100));
  if (keyLightSlider) keyLightSlider.value = String(Math.round(api.getKeyLightAngle?.() ?? 42));
  if (rimGlowSlider) rimGlowSlider.value = String(Math.round((api.getRimGlow?.() ?? 0.65) * 100));
  if (fireflyToggle) fireflyToggle.checked = Boolean(api.getFirefly?.());
  syncFreezeButtons();

  if (window.matchMedia('(max-width: 820px)').matches) {
    panelCollapsed = false;
    drawer.classList.add('open');
  }

  return {
    refresh() {
      renderCharacters(api.getActiveId());
      renderMood(api.getMood(), api.getExpression?.());
      renderPresets(api.getActiveId());
      renderSwatches(api.getOutfit());
      renderAccessories(api.getOutfit());
      renderPoses(api.getPose());
      renderExpressions(api.getExpression?.());
      renderBackdrops(api.getBackdrop());
      renderCameraPresets(api.getCameraPreset?.() ?? 'full');
      renderSavedLooks();
      if (holdPoseToggle) holdPoseToggle.checked = Boolean(api.getHoldPose?.());
      if (fireflyToggle) fireflyToggle.checked = Boolean(api.getFirefly?.());
      frozen = Boolean(api.getFrozen?.());
      syncFreezeButtons();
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
