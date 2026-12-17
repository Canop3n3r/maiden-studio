import { describe, expect, it } from 'vitest';
import {
  createLookHistory,
  seedLook,
  pushLook,
  undoLook,
  redoLook,
  canUndo,
  canRedo,
} from '../src/core/look-history.js';
import { STYLE_THEMES, applyStyleTheme, getStyleTheme } from '../src/core/style-themes.js';
import { createAutoShowcaseState, stepAutoShowcase } from '../src/studio/auto-showcase.js';
import {
  ACCESSORY_SLOTS,
  emptyAccessorySlots,
  validateOutfit,
  getItem,
} from '../src/core/wardrobe-catalog.js';
import { getAccessoryDef } from '../src/characters/accessories.js';

describe('spring-bone reset contract', () => {
  it('exposes resetSpringBones helper for stage teleports', async () => {
    const mod = await import('../src/characters/character.js');
    expect(typeof mod.resetSpringBones).toBe('function');
  });
});

describe('look undo/redo', () => {
  it('pushes, undoes, and redoes outfit snapshots', () => {
    let hist = createLookHistory();
    seedLook(hist, { colors: { hair: '#111111' } });
    pushLook(hist, { colors: { hair: '#222222' } });
    pushLook(hist, { colors: { hair: '#333333' } });
    expect(canUndo(hist)).toBe(true);
    expect(hist.present.outfit.colors.hair).toBe('#333333');

    let r = undoLook(hist);
    expect(r.outfit.colors.hair).toBe('#222222');
    expect(canRedo(hist)).toBe(true);

    r = redoLook(hist);
    expect(r.outfit.colors.hair).toBe('#333333');
  });
});

describe('style themes', () => {
  it('defines six curated themes', () => {
    expect(STYLE_THEMES).toHaveLength(6);
    expect(getStyleTheme('cyber-neon')?.name).toMatch(/Cyber/i);
  });

  it('applies harmonious recolors + polish fields', () => {
    const base = validateOutfit({}).outfit;
    const next = applyStyleTheme(base, 'sakura-bloom');
    expect(next.colors.hair).toBe('#e8b0c0');
    expect(next.colors.eyes).toBeTruthy();
    expect(next.fabricShimmer).toBe(true);
    expect(next.eyeSparkle).toBeGreaterThan(0.2);
  });
});

describe('auto-showcase', () => {
  it('orbits and breathes when enabled', () => {
    const state = createAutoShowcaseState();
    state.enabled = true;
    const a = stepAutoShowcase(state, 0.5, { baseRadius: 4, baseLookHeight: 1 });
    const b = stepAutoShowcase(state, 0.5, { baseRadius: 4, baseLookHeight: 1 });
    expect(b.theta).toBeGreaterThan(a.theta);
    expect(b.radius).toBeGreaterThan(3);
  });

  it('returns base framing when disabled', () => {
    const state = createAutoShowcaseState();
    const r = stepAutoShowcase(state, 1, { baseRadius: 3.5, baseLookHeight: 0.9, baseTheta: 0.2 });
    expect(r.theta).toBeCloseTo(0.2);
    expect(r.radius).toBe(3.5);
  });
});

describe('zero-clip luxury accessories', () => {
  it('lists pearl necklace, back bow, and orbit stars', () => {
    expect(getItem('acc-pearl-necklace')?.name).toMatch(/Pearl/i);
    expect(getItem('acc-back-bow')?.name).toMatch(/Bow/i);
    expect(getItem('acc-orbit-stars')?.name).toMatch(/Orbit/i);
    expect(getAccessoryDef('acc-pearl-necklace').id).toBe('acc-pearl-necklace');
    expect(getAccessoryDef('acc-wings').name).toMatch(/Fairy/i);
  });

  it('migrates legacy UFO shawl/sash into new pieces', () => {
    const { outfit } = validateOutfit({
      accessories: {
        ...emptyAccessorySlots(),
        shoulders: 'acc-shawl',
        hips: 'acc-sash',
      },
    });
    expect(outfit.accessories.face).toBe('acc-pearl-necklace');
    expect(outfit.accessories.hips).toBe('acc-back-bow');
    expect(outfit.accessories.shoulders).toBe('acc-none');
  });

  it('slots include aura orbit and back bow pools', () => {
    const shoulders = ACCESSORY_SLOTS.find((s) => s.id === 'shoulders');
    const hips = ACCESSORY_SLOTS.find((s) => s.id === 'hips');
    const face = ACCESSORY_SLOTS.find((s) => s.id === 'face');
    expect(shoulders.items).toContain('acc-orbit-stars');
    expect(hips.items).toContain('acc-back-bow');
    expect(face.items).toContain('acc-pearl-necklace');
  });
});
