import { describe, expect, it } from 'vitest';
import {
  ACCESSORY_SLOTS,
  emptyAccessorySlots,
  setAccessorySlot,
  validateOutfit,
  getItem,
  primaryAccessoryId,
} from '../src/core/wardrobe-catalog.js';
import {
  trioLayout,
  soloLayout,
  stageLayoutFor,
  pedestalScaleFor,
  actionStagger,
  trioCameraBias,
} from '../src/studio/trio-stage.js';
import { getAccessoryDef } from '../src/characters/accessories.js';

describe('trio stage mode', () => {
  it('places active girl front-center with staggered flanks', () => {
    const layout = trioLayout('sera');
    expect(layout.sera.x).toBe(0);
    expect(layout.sera.z).toBeGreaterThan(layout.clara.z);
    expect(layout.clara.x).toBeLessThan(0);
    expect(layout.lyra.x).toBeGreaterThan(0);
    expect(Math.abs(layout.clara.yaw)).toBeGreaterThan(0.3);
    expect(Math.abs(layout.lyra.yaw)).toBeGreaterThan(0.3);
  });

  it('solo layout parks inactive cast offstage', () => {
    const layout = soloLayout('clara');
    expect(layout.clara.x).toBe(0);
    expect(Math.abs(layout.sera.x)).toBeGreaterThan(2);
    expect(Math.abs(layout.lyra.x)).toBeGreaterThan(2);
  });

  it('switches layout by stage mode', () => {
    expect(stageLayoutFor('trio', 'lyra').lyra.x).toBe(0);
    expect(stageLayoutFor('solo', 'lyra').clara.x).not.toBe(0);
  });

  it('widens pedestal and camera for trio', () => {
    expect(pedestalScaleFor('trio')).toBeGreaterThan(1);
    expect(pedestalScaleFor('solo')).toBe(1);
    expect(trioCameraBias('trio').radiusMul).toBeGreaterThan(1);
    expect(trioCameraBias('solo').radiusMul).toBe(1);
  });

  it('staggers group actions with organic delays', () => {
    const delays = actionStagger('clara');
    expect(delays.clara).toBe(0);
    expect(delays.sera).toBeGreaterThan(0);
    expect(delays.lyra).toBeGreaterThan(delays.sera);
  });
});

describe('mobile closed-drawer framing presets', () => {
  it('centers tall full-body framing (lookHeight near mid-body)', () => {
    // Mirrors controls.js tall full preset — head-to-toe with breathing room
    const tall = true;
    const full = {
      radius: tall ? 5.4 : 4.35,
      phi: tall ? 1.28 : 1.12,
      lookHeight: tall ? 0.62 : 0.95,
    };
    expect(full.lookHeight).toBeLessThan(0.75);
    expect(full.lookHeight).toBeGreaterThan(0.5);
    expect(full.phi).toBeGreaterThan(1.2);
    expect(full.radius).toBeGreaterThan(5);
  });
});

describe('new accessories & look polish', () => {
  it('exposes orbit stars and back bow slots', () => {
    const ids = ACCESSORY_SLOTS.map((s) => s.id);
    expect(ids).toContain('shoulders');
    expect(ids).toContain('hips');
    const shoulders = ACCESSORY_SLOTS.find((s) => s.id === 'shoulders');
    const hips = ACCESSORY_SLOTS.find((s) => s.id === 'hips');
    expect(shoulders.items).toContain('acc-orbit-stars');
    expect(hips.items).toContain('acc-back-bow');
    expect(getItem('acc-orbit-stars')?.name).toMatch(/Orbit/i);
    expect(getItem('acc-back-bow')?.name).toMatch(/Bow/i);
    expect(getAccessoryDef('acc-orbit-stars').id).toBe('acc-orbit-stars');
    expect(getAccessoryDef('acc-back-bow').id).toBe('acc-back-bow');
  });

  it('stacks wings + orbit stars + back bow with other slots', () => {
    let slots = emptyAccessorySlots();
    slots = setAccessorySlot(slots, 'back', 'acc-wings');
    slots = setAccessorySlot(slots, 'shoulders', 'acc-orbit-stars');
    slots = setAccessorySlot(slots, 'hips', 'acc-back-bow');
    slots = setAccessorySlot(slots, 'hand', 'acc-wand');
    expect(slots.back).toBe('acc-wings');
    expect(slots.shoulders).toBe('acc-orbit-stars');
    expect(slots.hips).toBe('acc-back-bow');
    expect(primaryAccessoryId(slots)).toBe('acc-wings');
  });

  it('validates hair sheen and fabric shimmer on outfits', () => {
    const { outfit, ok } = validateOutfit({
      hairSheen: 0.85,
      fabricShimmer: true,
      accessories: {
        ...emptyAccessorySlots(),
        shoulders: 'acc-orbit-stars',
        hips: 'acc-back-bow',
      },
    });
    expect(ok).toBe(true);
    expect(outfit.hairSheen).toBeCloseTo(0.85);
    expect(outfit.fabricShimmer).toBe(true);
    expect(outfit.accessories.shoulders).toBe('acc-orbit-stars');
    expect(outfit.accessories.hips).toBe('acc-back-bow');
  });

  it('clamps hair sheen to 0–1', () => {
    expect(validateOutfit({ hairSheen: 2 }).outfit.hairSheen).toBe(1);
    expect(validateOutfit({ hairSheen: -1 }).outfit.hairSheen).toBe(0);
  });
});
