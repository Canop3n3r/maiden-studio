import { PERSONALITIES } from '../core/personalities.js';
import {
  COLOR_PALETTES,
  RECOLOR_CHANNELS,
  itemsByCategory,
  presetsForCharacter,
} from '../core/wardrobe-catalog.js';
import { POSES } from '../core/poses.js';
import { EXPRESSION_PILLS } from '../core/expressions.js';
import { BACKDROPS } from '../studio/scene.js';

/**
 * Wire HUD controls to game callbacks.
 * @param {object} api
 */
export function createHUD(api) {
  const hud = document.getElementById('hud');
  const panel = document.getElementById('panel');
  const moodFill = document.getElementById('mood-fill');
  const moodSlider = document.getElementById('mood-slider');
  const blushSlider = document.getElementById('blush-slider');
  const characterList = document.getElementById('character-list');
  const presetList = document.getElementById('preset-list');
  const recolorChannels = document.getElementById('recolor-channels');
  const colorSwatches = document.getElementById('color-swatches');
  const accessoryList = document.getElementById('accessory-list');
  const poseList = document.getElementById('pose-list');
  const expressionList = document.getElementById('expression-list');
  const backdropList = document.getElementById('backdrop-list');
  const holdPoseToggle = document.getElementById('hold-pose-toggle');

  let activeTab = 'characters';
  let recolorChannel = 'hair';
  let panelCollapsed = false;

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

  function renderMood(value) {
    const v = Math.max(0, Math.min(100, value));
    moodFill.style.width = `${v}%`;
    if (moodSlider && document.activeElement !== moodSlider) moodSlider.value = String(Math.round(v));
  }

  if (moodSlider) {
    moodSlider.addEventListener('input', () => {
      api.setMood?.(Number(moodSlider.value));
      renderMood(Number(moodSlider.value));
    });
  }

  if (blushSlider) {
    blushSlider.addEventListener('input', () => {
      api.setBlush?.(Number(blushSlider.value) / 100);
    });
  }

  if (holdPoseToggle) {
    holdPoseToggle.addEventListener('change', () => {
      api.setHoldPose?.(holdPoseToggle.checked);
    });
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

    if (blushSlider && outfit.blush != null) {
      blushSlider.value = String(Math.round(outfit.blush * 100));
    }
  }

  function renderAccessories(outfit) {
    if (!accessoryList) return;
    accessoryList.innerHTML = '';
    const items = itemsByCategory('accessory');
    for (const item of items) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `chip${outfit?.accessory === item.id ? ' active' : ''}`;
      btn.textContent = item.name;
      btn.addEventListener('click', () => api.setWardrobeItem('accessory', item.id));
      accessoryList.appendChild(btn);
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
  renderMood(api.getMood());
  renderPresets(api.getActiveId());
  renderRecolorChannels();
  renderSwatches(api.getOutfit());
  renderAccessories(api.getOutfit());
  renderPoses(api.getPose());
  renderExpressions(api.getExpression?.());
  renderBackdrops(api.getBackdrop());
  renderCameraPresets(api.getCameraPreset?.() ?? 'full');
  if (holdPoseToggle) holdPoseToggle.checked = Boolean(api.getHoldPose?.());

  if (window.matchMedia('(max-width: 820px)').matches) {
    panelCollapsed = false;
    drawer.classList.add('open');
  }

  return {
    refresh() {
      renderCharacters(api.getActiveId());
      renderMood(api.getMood());
      renderPresets(api.getActiveId());
      renderSwatches(api.getOutfit());
      renderAccessories(api.getOutfit());
      renderPoses(api.getPose());
      renderExpressions(api.getExpression?.());
      renderBackdrops(api.getBackdrop());
      renderCameraPresets(api.getCameraPreset?.() ?? 'full');
      if (holdPoseToggle) holdPoseToggle.checked = Boolean(api.getHoldPose?.());
    },
    setMood(value) {
      renderMood(value);
    },
  };
}
