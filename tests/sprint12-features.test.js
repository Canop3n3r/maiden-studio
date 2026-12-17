/** @vitest-environment jsdom */
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import {
  addSavedPose,
  deleteSavedPose,
  deserializeSavedPoses,
  serializeSavedPoses,
  createSavedPosesStore,
} from '../src/core/saved-poses.js';
import { applyStyleTheme, trioThemeHueShift, getStyleTheme } from '../src/core/style-themes.js';
import { getAccessoryDef } from '../src/characters/accessories.js';
import { ACCESSORY_SLOTS, validateOutfit, defaultOutfit } from '../src/core/wardrobe-catalog.js';
import { createGrabGizmos } from '../src/studio/fx.js';

describe('saved poses', () => {
  it('persists limb offsets + fine-tune + expression', () => {
    const list = addSavedPose({
      name: 'Sculpted Wave',
      characterId: 'sera',
      limbOffsets: { hand: { dx: 0.1, dy: 0.05, dz: 0, side: 'right' } },
      fineTune: { headTurn: 0.4, headTilt: -0.2, smile: 0.5, wink: 0, armLift: 0.3 },
      expression: 'amused',
      pose: 'wave',
    });
    expect(list).toHaveLength(1);
    expect(list[0].limbOffsets.hand.dx).toBeCloseTo(0.1);
    expect(list[0].fineTune.headTurn).toBeCloseTo(0.4);
    expect(list[0].expression).toBe('amused');
    const roundTrip = deserializeSavedPoses(JSON.parse(serializeSavedPoses(list)));
    expect(roundTrip[0].name).toBe('Sculpted Wave');
    expect(deleteSavedPose(list[0].id, list)).toHaveLength(0);
  });

  it('stores via localStorage adapter', () => {
    /** @type {Record<string, string>} */
    const mem = {};
    const store = createSavedPosesStore({
      getItem: (k) => mem[k] ?? null,
      setItem: (k, v) => {
        mem[k] = v;
      },
    });
    store.add({
      name: 'A',
      characterId: 'lyra',
      limbOffsets: {},
      fineTune: {},
      expression: 'happy',
      pose: 'relaxed',
    });
    expect(store.load()).toHaveLength(1);
    store.remove(store.load()[0].id);
    expect(store.load()).toHaveLength(0);
  });
});

describe('style whole trio hue shifts', () => {
  it('offsets complementary palettes per maiden', () => {
    expect(trioThemeHueShift('clara')).toBe(0);
    expect(trioThemeHueShift('sera')).toBeGreaterThan(0);
    expect(trioThemeHueShift('lyra')).toBeLessThan(0);
    const theme = getStyleTheme('sakura-bloom');
    const base = applyStyleTheme(defaultOutfit(), 'sakura-bloom');
    const sera = applyStyleTheme(defaultOutfit(), 'sakura-bloom', { hueShift: trioThemeHueShift('sera') });
    expect(sera.colors.top).not.toBe(base.colors.top);
    expect(theme).toBeTruthy();
  });
});

describe('sprint 12 accessories', () => {
  it('builds wire-frame glasses with depth-tested tinted lenses', () => {
    const def = getAccessoryDef('acc-wire-glasses');
    expect(def.name).toMatch(/Wire-Frame/i);
    const mesh = def.build(new THREE.Color('#d4a574'), 'metallic');
    let lenses = 0;
    mesh.traverse((obj) => {
      if (!obj.isMesh) return;
      if (obj.geometry?.type === 'CircleGeometry') {
        lenses += 1;
        expect(obj.material.transparent).toBe(true);
        expect(obj.material.depthTest).toBe(true);
      }
    });
    expect(lenses).toBeGreaterThanOrEqual(2);
  });

  it('sculpts side silk ribbon as a head-mounted bow', () => {
    const def = getAccessoryDef('acc-side-ribbon');
    expect(def.name).toMatch(/Side Silk/i);
    const mesh = def.build(new THREE.Color('#c45c7a'), 'silk');
    expect(mesh.position.x).toBeGreaterThan(0.05);
    let parts = 0;
    let spheres = 0;
    mesh.traverse((obj) => {
      if (!obj.isMesh) return;
      parts += 1;
      if (obj.geometry?.type === 'SphereGeometry') spheres += 1;
    });
    expect(parts).toBeGreaterThanOrEqual(5);
    expect(spheres).toBeGreaterThanOrEqual(3);
  });

  it('lists new accessories in wardrobe slots', () => {
    const head = ACCESSORY_SLOTS.find((s) => s.id === 'head');
    const face = ACCESSORY_SLOTS.find((s) => s.id === 'face');
    expect(head.items).toContain('acc-side-ribbon');
    expect(face.items).toContain('acc-wire-glasses');
  });
});

describe('hair highlight outfit fields', () => {
  it('validates highlight color + intensity', () => {
    const { outfit } = validateOutfit({
      hairHighlight: '#c8b8e8',
      hairHighlightIntensity: 0.6,
    });
    expect(outfit.hairHighlight).toBe('#c8b8e8');
    expect(outfit.hairHighlightIntensity).toBeCloseTo(0.6);
  });
});

describe('move-mode gaze gizmo', () => {
  it('includes a gold gaze handle in grab gizmos', () => {
    const scene = new THREE.Scene();
    const gizmos = createGrabGizmos(scene);
    expect(gizmos.defs.some((d) => d.id === 'gaze' && d.isGaze)).toBe(true);
    expect(gizmos.handles.gaze).toBeTruthy();
  });
});
