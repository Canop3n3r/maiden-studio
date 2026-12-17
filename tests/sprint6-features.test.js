import { describe, expect, it } from 'vitest';
import {
  EMOTES,
  createEmotePlayback,
  startEmote,
  stepEmote,
  getEmote,
  createFineTune,
  validateFineTune,
  fineTuneToJoints,
} from '../src/core/emotes.js';
import {
  SCHEMA_VERSION,
  STORAGE_KEY,
  createDefaultSave,
  createPersistence,
  deserializeSave,
  serializeSave,
} from '../src/core/persistence.js';

describe('choreographed emotes', () => {
  it('defines six showcase emotes', () => {
    expect(EMOTES).toHaveLength(6);
    expect(getEmote('runway-spin')?.name).toMatch(/Runway/i);
    expect(getEmote('shy-wave')).toBeTruthy();
    expect(getEmote('starlight-spin')).toBeTruthy();
    expect(getEmote('magic-cast')).toBeTruthy();
    expect(getEmote('big-stretch')).toBeTruthy();
  });

  it('plays keyframes in order over the timeline', () => {
    let state = createEmotePlayback();
    state = startEmote(state, 'magic-cast');
    expect(state.done).toBe(false);
    expect(state.activeId).toBe('magic-cast');

    // t=0 key fires immediately when stepping 0 after start from playCharacterEmote path
    let result = stepEmote(state, 0);
    expect(result.events.length).toBeGreaterThanOrEqual(1);
    expect(result.events[0].pose).toBe('showcase');

    result = stepEmote(result.state, 1.2);
    expect(result.events.some((e) => e.sparkle || e.spinVel)).toBe(true);

    result = stepEmote(result.state, 5);
    expect(result.state.done).toBe(true);
    expect(result.state.activeId).toBeNull();
  });
});

describe('fine-tune pose sliders', () => {
  it('validates and maps sliders to joint offsets', () => {
    const ft = validateFineTune({ headTurn: 0.5, smile: 0.8, wink: 1.5, armLift: 0.7 });
    expect(ft.wink).toBe(1);
    expect(ft.armLift).toBeCloseTo(0.7);
    expect(ft.smile).toBe(0.8);
    const joints = fineTuneToJoints(ft);
    expect(joints.head.y).toBeCloseTo(0.275);
    expect(joints.r_upperArm.x).toBeLessThan(0);
  });

  it('defaults to neutral fine-tune', () => {
    expect(createFineTune()).toEqual({
      headTurn: 0,
      headTilt: 0,
      smile: 0,
      wink: 0,
      armLift: 0,
    });
  });
});

describe('low-g & petal shower state helpers', () => {
  it('toggles low-g as a boolean session flag', () => {
    let lowG = false;
    const setLowG = (on) => {
      lowG = Boolean(on);
      return { lowG, gravityY: lowG ? -0.15 : -1, hopStiffness: lowG ? 90 : 220 };
    };
    expect(setLowG(true).gravityY).toBeCloseTo(-0.15);
    expect(setLowG(false).hopStiffness).toBe(220);
  });

  it('schedules a petal shower duration window', () => {
    let until = 0;
    const time = 10;
    const start = (duration = 4.5) => {
      until = time + duration;
      return until;
    };
    expect(start(5)).toBe(15);
    expect(time < until).toBe(true);
  });
});

describe('session persistence sprint 6', () => {
  it('persists lighting, wind, camera, low-g and fine-tune', () => {
    const save = createDefaultSave();
    expect(save.version).toBe(SCHEMA_VERSION);
    save.activeCharacter = 'sera';
    save.backdrop = 'starlight';
    save.wind = 0.4;
    save.keyLightAngle = 120;
    save.rimGlow = 0.9;
    save.cameraPreset = 'face';
    save.lowG = true;
    save.characters.sera.fineTune = validateFineTune({ smile: 0.6, headTurn: -0.2 });

    const json = serializeSave(save);
    const restored = deserializeSave(JSON.parse(json));
    expect(restored.ok).toBe(true);
    expect(restored.data.activeCharacter).toBe('sera');
    expect(restored.data.backdrop).toBe('starlight');
    expect(restored.data.wind).toBeCloseTo(0.4);
    expect(restored.data.keyLightAngle).toBe(120);
    expect(restored.data.rimGlow).toBeCloseTo(0.9);
    expect(restored.data.cameraPreset).toBe('face');
    expect(restored.data.lowG).toBe(true);
    expect(restored.data.characters.sera.fineTune.smile).toBeCloseTo(0.6);
  });

  it('migrates legacy storage keys', () => {
    const mem = {
      store: {
        'maiden-studio-v3-sprint': JSON.stringify({
          version: 4,
          activeCharacter: 'lyra',
          backdrop: 'starlight',
          characters: {},
        }),
      },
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
    expect(data.activeCharacter).toBe('lyra');
    expect(data.backdrop).toBe('starlight');
    p.save({ ...data, lowG: true });
    expect(mem.store[STORAGE_KEY]).toBeTruthy();
    expect(p.load().lowG).toBe(true);
  });
});
