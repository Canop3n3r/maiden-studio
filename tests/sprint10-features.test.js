/** @vitest-environment jsdom */
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { BACKDROPS } from '../src/studio/scene.js';
import { CHEEK_ACCENTS, normalizeCheekAccent, buildCheekAccent } from '../src/core/cheek-accents.js';
import {
  STRIKE_SOLO_CYCLE,
  nextStrikeIndex,
  strikePoseFor,
  strikeSoloAt,
} from '../src/core/strike-pose.js';
import { validateOutfit, ACCESSORY_SLOTS, getItem } from '../src/core/wardrobe-catalog.js';
import { getAccessoryDef } from '../src/characters/accessories.js';
import { createSoapBubbles } from '../src/studio/soap-bubbles.js';
import { createCursorSpotlight } from '../src/studio/cursor-spotlight.js';

describe('sakura courtyard stage', () => {
  it('lists Sakura Courtyard among backdrops', () => {
    expect(BACKDROPS.some((b) => b.id === 'sakura-courtyard')).toBe(true);
    const sakura = BACKDROPS.find((b) => b.id === 'sakura-courtyard');
    expect(sakura?.name).toMatch(/Sakura/i);
  });
});

describe('sprint 10 accessories', () => {
  it('registers filigree halo, plush ears, and star lantern in catalog slots', () => {
    const head = ACCESSORY_SLOTS.find((s) => s.id === 'head');
    const shoulders = ACCESSORY_SLOTS.find((s) => s.id === 'shoulders');
    expect(head?.items).toContain('acc-filigree-halo');
    expect(head?.items).toContain('acc-plush-ears');
    expect(shoulders?.items).toContain('acc-star-lantern');
    expect(getItem('acc-filigree-halo')?.name).toMatch(/Filigree Halo/i);
    expect(getItem('acc-plush-ears')?.name).toMatch(/Ribbon Ears/i);
    expect(getItem('acc-star-lantern')?.name).toMatch(/Lantern/i);
  });

  it('builds accessory defs with expected bone mounts', () => {
    expect(getAccessoryDef('acc-filigree-halo')?.bone).toBeTruthy();
    expect(getAccessoryDef('acc-plush-ears')?.bone).toBeTruthy();
    expect(getAccessoryDef('acc-star-lantern')?.bone).toBeTruthy();
    expect(getAccessoryDef('acc-back-bow')?.id).toBe('acc-back-bow');
  });

  it('builds sculpted back silk bow with sway tails', () => {
    const def = getAccessoryDef('acc-back-bow');
    const mesh = def.build(new THREE.Color('#c45c5c'), 'silk');
    expect(mesh.userData.bowSway).toBe(true);
    let tails = 0;
    mesh.traverse((c) => {
      if (c.userData?.bowTail) tails += 1;
    });
    expect(tails).toBeGreaterThanOrEqual(2);
    // Spine origin is hip-low on these VRMs — positive Y lifts to sash/waist
    expect(mesh.position.y).toBeGreaterThan(0.12);
    expect(mesh.position.y).toBeLessThan(0.35);
  });

  it('keeps fairy wing root snug to upper back', () => {
    const proto = globalThis.HTMLCanvasElement?.prototype;
    const prev = proto?.getContext;
    if (proto) {
      proto.getContext = () =>
        ({
          clearRect() {},
          beginPath() {},
          moveTo() {},
          bezierCurveTo() {},
          closePath() {},
          fill() {},
          stroke() {},
          quadraticCurveTo() {},
          createLinearGradient: () => ({ addColorStop() {} }),
        });
    }
    try {
      const def = getAccessoryDef('acc-wings');
      const mesh = def.build(new THREE.Color('#a8d8ff'), 'silk');
      expect(mesh.position.z).toBeGreaterThanOrEqual(0.015);
      expect(mesh.position.z).toBeLessThanOrEqual(0.04);
    } finally {
      if (proto && prev) proto.getContext = prev;
    }
  });
});

describe('cheek accents', () => {
  it('normalizes known ids and falls back to none', () => {
    expect(normalizeCheekAccent('freckles')).toBe('freckles');
    expect(normalizeCheekAccent('star')).toBe('star');
    expect(normalizeCheekAccent('heart')).toBe('heart');
    expect(normalizeCheekAccent('nope')).toBe('none');
    expect(CHEEK_ACCENTS.map((a) => a.id)).toEqual(['none', 'freckles', 'star', 'heart']);
  });

  it('validates cheekAccent on outfits', () => {
    const { outfit } = validateOutfit({ cheekAccent: 'star' });
    expect(outfit.cheekAccent).toBe('star');
    const bad = validateOutfit({ cheekAccent: 'banana' });
    expect(bad.outfit.cheekAccent).toBe('none');
  });

  it('builds sticker groups with depthTest and no depthWrite', () => {
    const g = buildCheekAccent('heart', '#c87858');
    expect(g.children.length).toBeGreaterThan(0);
    g.traverse((obj) => {
      if (!obj.isMesh || !obj.material) return;
      expect(obj.material.depthTest).toBe(true);
      expect(obj.material.depthWrite).toBe(false);
    });
  });
});

describe('strike a pose', () => {
  it('cycles solo poses with matching expressions', () => {
    expect(STRIKE_SOLO_CYCLE.length).toBeGreaterThanOrEqual(6);
    expect(nextStrikeIndex(0)).toBe(1);
    const beat = strikeSoloAt(0);
    expect(beat.pose).toBe(STRIKE_SOLO_CYCLE[0]);
    expect(beat.expression).toBeTruthy();
  });

  it('gives coordinated center + flank roles', () => {
    const center = strikePoseFor('center', 0);
    const left = strikePoseFor('left', 0);
    const right = strikePoseFor('right', 0);
    expect(center.pose).not.toBe(left.pose);
    expect(left.pose).toBeTruthy();
    expect(right.pose).toBeTruthy();
    expect(center.expression).toBeTruthy();
  });
});

describe('soap bubbles + cursor spotlight', () => {
  it('creates disabled soap bubbles that can be enabled', () => {
    const scene = new THREE.Scene();
    const toy = createSoapBubbles(scene);
    expect(toy.enabled).toBe(false);
    toy.setEnabled(true);
    expect(toy.enabled).toBe(true);
    toy.update(0.016, new THREE.Object3D());
    expect(toy.root.children.length).toBeGreaterThan(0);
    toy.dispose();
  });

  it('creates a warm cursor spotlight', () => {
    const scene = new THREE.Scene();
    const spot = createCursorSpotlight(scene);
    expect(spot.enabled).toBe(false);
    spot.setEnabled(true);
    expect(spot.enabled).toBe(true);
    expect(spot.light.isSpotLight).toBe(true);
    spot.dispose();
  });
});
