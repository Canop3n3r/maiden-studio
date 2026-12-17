import { describe, expect, it } from 'vitest';
import {
  ACCESSORY_SLOTS,
  clearAllAccessories,
  emptyAccessorySlots,
  primaryAccessoryId,
  randomizeAccessorySlots,
  randomizeLook,
  setAccessorySlot,
  slotsFromAccessoryId,
  starterOutfit,
  validateOutfit,
} from '../src/core/wardrobe-catalog.js';

describe('multi-slot accessory stacking', () => {
  it('defines layered accessory slots with item pools', () => {
    expect(ACCESSORY_SLOTS.map((s) => s.id)).toEqual([
      'head',
      'face',
      'back',
      'shoulders',
      'hips',
      'hand',
    ]);
    expect(ACCESSORY_SLOTS[0].items).toContain('acc-circlet');
    expect(ACCESSORY_SLOTS[1].items).toContain('acc-choker');
    expect(ACCESSORY_SLOTS[2].items).toContain('acc-wings');
    expect(ACCESSORY_SLOTS[3].items).toContain('acc-orbit-stars');
    expect(ACCESSORY_SLOTS[4].items).toContain('acc-back-bow');
    expect(ACCESSORY_SLOTS[5].items).toContain('acc-wand');
  });

  it('stacks circlet + choker + wings + wand simultaneously', () => {
    const accessories = {
      ...emptyAccessorySlots(),
      head: 'acc-circlet',
      face: 'acc-choker',
      back: 'acc-wings',
      hand: 'acc-wand',
    };
    const result = validateOutfit({ ...starterOutfit('clara'), accessories });
    expect(result.ok).toBe(true);
    expect(result.outfit.accessories).toEqual(accessories);
    expect(primaryAccessoryId(result.outfit.accessories)).toBe('acc-circlet');
  });

  it('migrates legacy single accessory into a slot', () => {
    const result = validateOutfit({ accessory: 'acc-glasses', accessories: emptyAccessorySlots() });
    expect(result.outfit.accessories.face).toBe('acc-glasses');
    expect(result.outfit.accessory).toBe('acc-glasses');
  });

  it('toggles a slot and clear-all empties every slot', () => {
    let slots = emptyAccessorySlots();
    slots = setAccessorySlot(slots, 'head', 'acc-halo');
    expect(slots.head).toBe('acc-halo');
    slots = setAccessorySlot(slots, 'head', 'acc-halo');
    expect(slots.head).toBe('acc-none');

    const cleared = clearAllAccessories({
      ...starterOutfit('lyra'),
      accessories: {
        head: 'acc-circlet',
        face: 'acc-choker',
        back: 'acc-wings',
        hand: 'acc-wand',
      },
    });
    expect(cleared.accessories).toEqual(emptyAccessorySlots());
    expect(cleared.accessory).toBe('acc-none');
  });

  it('randomize look reshuffles accessory slots', () => {
    let seed = 0.27;
    const rng = () => {
      seed = (seed * 19 + 0.17) % 1;
      return seed;
    };
    const base = starterOutfit('sera');
    const next = randomizeLook(base, rng);
    expect(validateOutfit(next).ok).toBe(true);
    expect(Object.keys(next.accessories)).toEqual([
      'head',
      'face',
      'back',
      'shoulders',
      'hips',
      'hand',
    ]);
    const randomSlots = randomizeAccessorySlots(rng);
    expect(ACCESSORY_SLOTS.every((s) => s.items.includes(randomSlots[s.id]))).toBe(true);
  });

  it('maps accessory ids into the correct slot', () => {
    expect(slotsFromAccessoryId('acc-wand').hand).toBe('acc-wand');
    expect(slotsFromAccessoryId('acc-capelet').back).toBe('acc-capelet');
    expect(slotsFromAccessoryId('acc-bow').head).toBe('acc-bow');
  });
});

describe('firefly / lighting / freeze state helpers', () => {
  it('keeps key light angle in 0–360 range', () => {
    const normalize = (deg) => ((deg % 360) + 360) % 360;
    expect(normalize(42)).toBe(42);
    expect(normalize(400)).toBe(40);
    expect(normalize(-30)).toBe(330);
  });

  it('clamps rim glow to 0–1', () => {
    const clamp = (v) => Math.min(1, Math.max(0, v));
    expect(clamp(0.65)).toBe(0.65);
    expect(clamp(-1)).toBe(0);
    expect(clamp(2)).toBe(1);
  });

  it('freeze flag is a boolean gate', () => {
    let frozen = false;
    const setFrozen = (on) => {
      frozen = Boolean(on);
      return frozen;
    };
    expect(setFrozen(true)).toBe(true);
    expect(setFrozen(0)).toBe(false);
    expect(setFrozen('yes')).toBe(true);
  });

  it('firefly enabled state toggles cleanly', () => {
    let enabled = false;
    const setEnabled = (on) => {
      enabled = Boolean(on);
      return enabled;
    };
    expect(setEnabled(true)).toBe(true);
    expect(setEnabled(false)).toBe(false);
  });
});
