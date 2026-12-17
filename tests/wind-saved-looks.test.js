import { describe, expect, it } from 'vitest';
import {
  createWindState,
  setWindStrength,
  triggerWindGust,
  stepWind,
  windForce,
} from '../src/core/wind.js';
import {
  addSavedLook,
  deleteSavedLook,
  deserializeSavedLooks,
  serializeSavedLooks,
  createSavedLooksStore,
  MAX_SAVED_LOOKS,
} from '../src/core/saved-looks.js';
import { moodLabel } from '../src/core/mood.js';
import { getAccessoryDef, ACCESSORY_DEFS } from '../src/characters/accessories.js';
import { starterOutfit, itemsByCategory } from '../src/core/wardrobe-catalog.js';

describe('wind', () => {
  it('clamps strength and produces force', () => {
    let w = createWindState({ strength: 0 });
    w = setWindStrength(w, 1.5);
    expect(w.strength).toBe(1);
    const f = windForce(w);
    expect(f.magnitude).toBeGreaterThan(0);
  });

  it('gust bursts then decays', () => {
    let w = createWindState({ strength: 0.2 });
    w = triggerWindGust(w, 1);
    expect(w.gust).toBeGreaterThan(0.5);
    const before = w.gust;
    for (let i = 0; i < 120; i++) w = stepWind(w, 1 / 60);
    expect(w.gust).toBeLessThan(before);
  });
});

describe('saved looks', () => {
  it('round-trips and caps list size', () => {
    let looks = [];
    for (let i = 0; i < MAX_SAVED_LOOKS + 3; i++) {
      looks = addSavedLook(
        {
          name: `Look ${i}`,
          characterId: 'clara',
          outfit: starterOutfit('clara'),
          pose: 'wave',
        },
        looks,
      );
    }
    expect(looks.length).toBe(MAX_SAVED_LOOKS);
    const json = serializeSavedLooks(looks);
    const restored = deserializeSavedLooks(JSON.parse(json));
    expect(restored[0].pose).toBe('wave');
    looks = deleteSavedLook(looks[0].id, looks);
    expect(looks.length).toBe(MAX_SAVED_LOOKS - 1);
  });

  it('storage adapter persists', () => {
    const mem = {
      store: {},
      getItem(k) {
        return this.store[k] ?? null;
      },
      setItem(k, v) {
        this.store[k] = v;
      },
    };
    const store = createSavedLooksStore(mem);
    store.add({
      name: 'Test',
      characterId: 'lyra',
      outfit: starterOutfit('lyra'),
      pose: 'cozy',
    });
    expect(store.load()).toHaveLength(1);
    expect(store.load()[0].characterId).toBe('lyra');
  });
});

describe('mood labels & accessories', () => {
  it('maps mood to status labels', () => {
    expect(moodLabel(80)).toBe('Warm');
    expect(moodLabel(50, 'flustered')).toBe('Flustered');
    expect(moodLabel(50, 'surprised')).toBe('Surprised');
    expect(moodLabel(30)).toBe('Cool');
  });

  it('ships refined accessory defs including halo and wand', () => {
    expect(ACCESSORY_DEFS.length).toBeGreaterThanOrEqual(10);
    expect(getAccessoryDef('acc-halo')?.name).toMatch(/halo/i);
    expect(getAccessoryDef('acc-wand')?.name).toMatch(/wand/i);
    expect(getAccessoryDef('acc-bow')?.build).toBeTypeOf('function');
  });

  it('clara signature defaults to no giant accessory', () => {
    expect(starterOutfit('clara').accessory).toBe('acc-none');
    expect(itemsByCategory('accessory').some((i) => i.id === 'acc-halo')).toBe(true);
  });
});
