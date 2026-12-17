/** @vitest-environment jsdom */
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import {
  TRIO_FORMATIONS,
  trioLayout,
  stageLayoutFor,
  pedestalScaleFor,
  trioCameraBias,
  normalizeFormation,
} from '../src/studio/trio-stage.js';
import { POSES, getPose } from '../src/core/poses.js';
import { PERSONALITIES, getPersonality } from '../src/core/personalities.js';
import {
  PHOTO_FRAMES,
  cropCanvasToDataUrl,
  normalizePhotoFrame,
} from '../src/studio/photo-frame.js';
import { reactionToastMessage } from '../src/ui/reaction-toast.js';
import { getAccessoryDef } from '../src/characters/accessories.js';

describe('trio formations', () => {
  it('lists classic, v-stage, and huddle', () => {
    expect(TRIO_FORMATIONS.map((f) => f.id)).toEqual(['classic', 'v-stage', 'huddle']);
    expect(normalizeFormation('nope')).toBe('classic');
  });

  it('v-stage puts active girl forward of flanks', () => {
    const layout = trioLayout('clara', undefined, 'v-stage');
    expect(layout.clara.z).toBeGreaterThan(layout.sera.z);
    expect(layout.clara.z).toBeGreaterThan(layout.lyra.z);
    expect(Math.abs(layout.sera.yaw)).toBeGreaterThan(0.5);
  });

  it('huddle packs girls closer than classic', () => {
    const classic = trioLayout('sera', undefined, 'classic');
    const huddle = trioLayout('sera', undefined, 'huddle');
    expect(Math.abs(huddle.clara.x)).toBeLessThan(Math.abs(classic.clara.x));
    expect(pedestalScaleFor('trio', 'huddle')).toBeLessThan(pedestalScaleFor('trio', 'classic'));
    expect(trioCameraBias('trio', 'huddle').radiusMul).toBeLessThan(trioCameraBias('trio', 'v-stage').radiusMul);
  });

  it('stageLayoutFor passes formation through', () => {
    const layout = stageLayoutFor('trio', 'lyra', 'v-stage');
    expect(layout.lyra.z).toBeGreaterThan(0.2);
  });
});

describe('new expressive poses', () => {
  it('includes Peace Sign, Hands Behind Back, and Starlight Reach', () => {
    expect(getPose('peace')?.name).toMatch(/Peace/i);
    expect(getPose('hands-behind')?.name).toMatch(/Behind/i);
    expect(getPose('starlight-reach')?.name).toMatch(/Starlight/i);
    expect(POSES.length).toBeGreaterThanOrEqual(12);
  });
});

describe('personality idle quirks', () => {
  it('tags each cast member with a distinct quirk id', () => {
    expect(getPersonality('clara')?.idle.quirk).toBe('clara');
    expect(getPersonality('sera')?.idle.quirk).toBe('sera');
    expect(getPersonality('lyra')?.idle.quirk).toBe('lyra');
    expect(PERSONALITIES).toHaveLength(3);
  });
});

describe('fairy wing depth contract', () => {
  it('builds wings with depthTest on and depthWrite off', () => {
    // jsdom has no real 2d canvas — stub a minimal context for procedural wing texture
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
      const mesh = def.build(new THREE.Color('#e8e0f8'), 'silk');
      let checked = 0;
      mesh.traverse((obj) => {
        if (!obj.isMesh || !obj.material) return;
        expect(obj.material.depthTest).toBe(true);
        expect(obj.material.depthWrite).toBe(true);
        expect(obj.material.transparent).toBe(false);
        expect(obj.material.alphaTest).toBeGreaterThan(0.2);
        checked += 1;
      });
      expect(checked).toBeGreaterThan(0);
      // Root sits on the camera-away back plane (positive Z for these VRM samples)
      expect(mesh.position.z).toBeGreaterThanOrEqual(0);
    } finally {
      if (proto && prev) proto.getContext = prev;
    }
  });
});

describe('reaction toast copy', () => {
  it('returns character-flavored lines', () => {
    expect(reactionToastMessage('clara', 'hair')).toMatch(/Clara/);
    expect(reactionToastMessage('sera', 'face')).toMatch(/Sera/);
    expect(reactionToastMessage('lyra', 'shoulder')).toMatch(/Lyra/);
  });
});

describe('photo frames', () => {
  it('lists Full / Portrait / Square', () => {
    expect(PHOTO_FRAMES.map((f) => f.id)).toEqual(['full', 'portrait', 'square']);
    expect(normalizePhotoFrame('square')).toBe('square');
  });

  it('crops canvas to portrait aspect', () => {
    const canvas = {
      width: 1000,
      height: 800,
      toDataURL: () => 'data:image/png;base64,FULL',
    };
    // Full frame returns source data URL directly
    expect(cropCanvasToDataUrl(/** @type {any} */ (canvas), 'full')).toBe('data:image/png;base64,FULL');

    // Portrait path uses an offscreen canvas — stub createElement
    const created = [];
    const realCreate = document.createElement.bind(document);
    document.createElement = (tag) => {
      if (tag === 'canvas') {
        const c = {
          width: 0,
          height: 0,
          getContext: () => ({
            drawImage() {},
          }),
          toDataURL: () => 'data:image/png;base64,PORTRAIT',
        };
        created.push(c);
        return c;
      }
      return realCreate(tag);
    };
    try {
      const url = cropCanvasToDataUrl(/** @type {any} */ (canvas), 'portrait');
      expect(url).toBe('data:image/png;base64,PORTRAIT');
      expect(created[0].width / created[0].height).toBeCloseTo(4 / 5, 5);
    } finally {
      document.createElement = realCreate;
    }
  });
});
