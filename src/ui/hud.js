import { PERSONALITIES } from '../core/personalities.js';
import { CATEGORIES, COLOR_PALETTES, FINISHES, itemsByCategory, getItem } from '../core/wardrobe-catalog.js';
import { POSES } from '../core/poses.js';
import { BACKDROPS } from '../studio/scene.js';

/**
 * Wire HUD controls to game callbacks.
 * @param {object} api
 */
export function createHUD(api) {
  const hud = document.getElementById('hud');
  const panel = document.getElementById('panel');
  const moodFill = document.getElementById('mood-fill');
  const characterList = document.getElementById('character-list');
  const wardrobeCategories = document.getElementById('wardrobe-categories');
  const wardrobeItems = document.getElementById('wardrobe-items');
  const colorSwatches = document.getElementById('color-swatches');
  const finishSwatches = document.getElementById('finish-swatches');
  const poseList = document.getElementById('pose-list');
  const backdropList = document.getElementById('backdrop-list');

  let activeTab = 'characters';
  let wardrobeCategory = 'hair';
  let panelCollapsed = false;

  // Tabs
  document.querySelectorAll('.tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      activeTab = tab.dataset.tab;
      document.querySelectorAll('.tab').forEach((t) => t.classList.toggle('active', t === tab));
      document.querySelectorAll('.tab-panel').forEach((p) => {
        p.classList.toggle('active', p.id === `tab-${activeTab}`);
      });
    });
  });

  // Mode buttons (exclude camera framing toggles)
  document.querySelectorAll('.mode-btn[data-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.mode-btn[data-mode]').forEach((b) => b.classList.toggle('active', b === btn));
      api.setMode(btn.dataset.mode);
    });
  });

  // Camera framing
  document.querySelectorAll('.camera-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.camera-btn').forEach((b) => b.classList.toggle('active', b === btn));
      api.setCameraPreset?.(btn.dataset.camera);
    });
  });

  // Hide / show HUD
  document.getElementById('btn-hide-hud').addEventListener('click', () => {
    hud.classList.add('hidden');
    document.getElementById('btn-show-hud').classList.remove('hidden');
  });
  document.getElementById('btn-show-hud').addEventListener('click', () => {
    hud.classList.remove('hidden');
    document.getElementById('btn-show-hud').classList.add('hidden');
  });

  // Mobile drawer
  const drawer = document.getElementById('btn-drawer');
  drawer.addEventListener('click', () => {
    panelCollapsed = !panelCollapsed;
    panel.classList.toggle('collapsed', panelCollapsed);
    drawer.classList.toggle('open', !panelCollapsed);
  });

  // Characters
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
    moodFill.style.width = `${Math.max(0, Math.min(100, value))}%`;
  }

  // Wardrobe
  const catLabels = {
    hair: 'Hair',
    top: 'Tops',
    bottom: 'Bottoms',
    outerwear: 'Outer',
    footwear: 'Shoes',
    accessory: 'Extras',
  };

  function renderWardrobeCategories() {
    wardrobeCategories.innerHTML = '';
    for (const cat of CATEGORIES) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `chip${cat === wardrobeCategory ? ' active' : ''}`;
      btn.textContent = catLabels[cat] ?? cat;
      btn.addEventListener('click', () => {
        wardrobeCategory = cat;
        renderWardrobeCategories();
        renderWardrobeItems(api.getOutfit());
      });
      wardrobeCategories.appendChild(btn);
    }
  }

  function renderWardrobeItems(outfit) {
    wardrobeItems.innerHTML = '';
    const items = itemsByCategory(wardrobeCategory);
    for (const item of items) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `chip${outfit?.[wardrobeCategory] === item.id ? ' active' : ''}`;
      btn.textContent = item.name;
      btn.addEventListener('click', () => api.setWardrobeItem(wardrobeCategory, item.id));
      wardrobeItems.appendChild(btn);
    }
    renderSwatches(outfit);
  }

  function renderSwatches(outfit) {
    colorSwatches.innerHTML = '';
    finishSwatches.innerHTML = '';
    if (!outfit) return;

    const palette =
      wardrobeCategory === 'hair'
        ? COLOR_PALETTES.hair
        : [...COLOR_PALETTES.soft, ...COLOR_PALETTES.jewel, ...COLOR_PALETTES.neutrals, ...COLOR_PALETTES.vivid];

    const currentColor = outfit.colors[wardrobeCategory] ?? getItem(outfit[wardrobeCategory])?.defaultColor;
    for (const hex of palette) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `swatch${currentColor?.toLowerCase() === hex.toLowerCase() ? ' active' : ''}`;
      btn.style.background = hex;
      btn.title = hex;
      btn.addEventListener('click', () => api.setWardrobeColor(wardrobeCategory, hex));
      colorSwatches.appendChild(btn);
    }

    if (wardrobeCategory === 'hair') return;

    const currentFinish = outfit.finishes[wardrobeCategory] ?? getItem(outfit[wardrobeCategory])?.defaultFinish ?? 'matte';
    for (const finish of FINISHES) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `swatch finish${currentFinish === finish ? ' active' : ''}`;
      btn.textContent = finish;
      btn.addEventListener('click', () => api.setWardrobeFinish(wardrobeCategory, finish));
      finishSwatches.appendChild(btn);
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

  // Poses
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

  // Backdrops + camera presets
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

  // Initial paint
  renderCharacters(api.getActiveId());
  renderMood(api.getMood());
  renderWardrobeCategories();
  renderWardrobeItems(api.getOutfit());
  renderPoses(api.getPose());
  renderBackdrops(api.getBackdrop());
  renderCameraPresets(api.getCameraPreset?.() ?? 'full');

  // Collapse panel by default on narrow screens after first paint
  if (window.matchMedia('(max-width: 820px)').matches) {
    panelCollapsed = false;
    drawer.classList.add('open');
  }

  return {
    refresh() {
      renderCharacters(api.getActiveId());
      renderMood(api.getMood());
      renderWardrobeItems(api.getOutfit());
      renderPoses(api.getPose());
      renderBackdrops(api.getBackdrop());
      renderCameraPresets(api.getCameraPreset?.() ?? 'full');
    },
    setMood(value) {
      renderMood(value);
    },
  };
}
