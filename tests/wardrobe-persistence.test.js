import { describe, expect, it } from 'vitest';
import {
  CATEGORIES,
  FINISHES,
  applyWardrobePreset,
  getItem,
  isDressOutfit,
  itemsByCategory,
  presetsForCharacter,
  starterOutfit,
  surpriseOutfit,
  validateOutfit,
  WARDROBE_ITEMS,
} from '../src/core/wardrobe-catalog.js';
import {
  CHARACTER_IDS,
  createDefaultSave,
  createPersistence,
  deserializeSave,
  serializeSave,
  STORAGE_KEY,
} from '../src/core/persistence.js';
import { getPose, lerpPoses, requestPose, createPoseBlend, samplePose, stepPoseBlend, POSES } from '../src/core/poses.js';
import { getPersonality, PERSONALITIES } from '../src/core/personalities.js';
import { VRM_PATHS } from '../src/characters/vrm-loader.js';
import { endPull, beginPull, createPullState, stepPull, setHoldPose } from '../src/core/ik.js';

describe('wardrobe catalog', () => {
  it('has items in every category', () => {
    for (const cat of CATEGORIES) {
      expect(itemsByCategory(cat).length).toBeGreaterThan(0);
    }
    expect(WARDROBE_ITEMS.length).toBeGreaterThan(20);
  });

  it('validates and repairs bad outfits', () => {
    const result = validateOutfit({ hair: 'nope', top: 'top-sundress', finishes: { top: 'glitter' } });
    expect(result.ok).toBe(false);
    expect(getItem(result.outfit.hair)).toBeTruthy();
    expect(result.outfit.finishes.top).toBeUndefined();
    expect(isDressOutfit(result.outfit)).toBe(true);
  });

  it('surprise outfit is always valid', () => {
    let seed = 0.13;
    const rng = () => {
      seed = (seed * 17 + 0.3) % 1;
      return seed;
    };
    for (let i = 0; i < 20; i++) {
      const outfit = surpriseOutfit(rng);
      expect(validateOutfit(outfit).ok).toBe(true);
      for (const cat of CATEGORIES) {
        expect(getItem(outfit[cat])?.category).toBe(cat);
      }
      for (const f of Object.values(outfit.finishes)) {
        expect(FINISHES.includes(f)).toBe(true);
      }
    }
  });

  it('starter outfits per character', () => {
    for (const id of CHARACTER_IDS) {
      expect(validateOutfit(starterOutfit(id)).ok).toBe(true);
    }
  });

  it('has four wardrobe presets per cast member', () => {
    for (const id of CHARACTER_IDS) {
      const presets = presetsForCharacter(id);
      expect(presets.length).toBe(4);
      for (const p of presets) {
        expect(validateOutfit(applyWardrobePreset(id, p.id)).ok).toBe(true);
      }
    }
  });

  it('includes bone-mounted accessories', () => {
    const ids = itemsByCategory('accessory').map((i) => i.id);
    expect(ids).toContain('acc-cat-ears');
    expect(ids).toContain('acc-wings');
    expect(ids).toContain('acc-choker');
  });
});

describe('persistence', () => {
  it('round-trips save data', () => {
    const save = createDefaultSave();
    save.characters.clara.mood = 77;
    save.activeCharacter = 'lyra';
    const json = serializeSave(save);
    const restored = deserializeSave(JSON.parse(json));
    expect(restored.ok).toBe(true);
    expect(restored.data.activeCharacter).toBe('lyra');
    expect(restored.data.characters.clara.mood).toBe(77);
  });

  it('handles corrupt storage via adapter', () => {
    const mem = {
      store: { [STORAGE_KEY]: '{bad' },
      getItem(k) {
        return this.store[k] ?? null;
      },
      setItem(k, v) {
        this.store[k] = v;
      },
      removeItem(k) {
        delete this.store[k];
      },
    };
    const p = createPersistence(mem);
    const data = p.load();
    expect(data.activeCharacter).toBe('clara');
    p.save({ ...data, activeCharacter: 'sera' });
    expect(p.load().activeCharacter).toBe('sera');
  });

  it('rejects unknown character ids softly', () => {
    const result = deserializeSave({ activeCharacter: 'nova', characters: {} });
    expect(result.data.activeCharacter).toBe('clara');
    expect(result.errors.length).toBeGreaterThan(0);
  });
});

describe('poses & personalities', () => {
  it('blends poses smoothly', () => {
    let blend = createPoseBlend('relaxed');
    blend = requestPose(blend, 'wave', 0.5);
    expect(blend.activeId).toBe('wave');
    expect(blend.t).toBe(0);
    blend = stepPoseBlend(blend, 0.25);
    const mid = samplePose(blend);
    expect(mid.r_upperArm).toBeTruthy();
    const a = getPose('relaxed').joints;
    const b = getPose('wave').joints;
    const lerped = lerpPoses(a, b, 0.5);
    expect(lerped.r_upperArm.x).toBeCloseTo(((a.r_upperArm?.x ?? 0) + (b.r_upperArm?.x ?? 0)) / 2);
  });

  it('ships eight or more expressive poses', () => {
    expect(POSES.length).toBeGreaterThanOrEqual(8);
    expect(getPose('curtsy')).toBeTruthy();
    expect(getPose('stretch')).toBeTruthy();
    expect(getPose('cozy')).toBeTruthy();
  });

  it('defines three distinct personalities', () => {
    expect(PERSONALITIES).toHaveLength(3);
    expect(getPersonality('sera')?.tagline).toMatch(/cool/i);
    expect(getPersonality('clara')?.idle.bounce).toBeGreaterThan(getPersonality('sera').idle.bounce);
  });

  it('maps Lyra to the CC0 HairSample female VRM', () => {
    expect(VRM_PATHS.lyra).toMatch(/HairSample_Female_CC0\.vrm$/);
    expect(VRM_PATHS.clara).toMatch(/AvatarSample_A\.vrm$/);
    expect(VRM_PATHS.sera).toMatch(/AvatarSample_B\.vrm$/);
  });
});

describe('hold pose pull', () => {
  it('freezes offset when holdPose is on', () => {
    let state = createPullState({
      origin: { x: 0, y: 1, z: 0 },
      maxReach: 0.5,
      resistance: 0,
      follow: 1,
      holdPose: true,
    });
    state = beginPull(state, { x: 0.4, y: 1, z: 0 }, 'arm');
    for (let i = 0; i < 40; i++) state = stepPull(state, 1 / 60);
    const heldX = state.current.x;
    state = endPull(state);
    expect(state.origin.x).toBeCloseTo(heldX, 2);
    for (let i = 0; i < 60; i++) state = stepPull(state, 1 / 60);
    expect(Math.abs(state.current.x - heldX)).toBeLessThan(0.08);
  });

  it('can clear hold pose back to spring origin', () => {
    let state = createPullState({ holdPose: true, origin: { x: 0.3, y: 1, z: 0 }, current: { x: 0.3, y: 1, z: 0 } });
    state = setHoldPose(state, false);
    expect(state.holdPose).toBe(false);
    expect(state.origin.x).toBe(0);
  });
});
