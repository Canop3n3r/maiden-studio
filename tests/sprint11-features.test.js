/** @vitest-environment jsdom */
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import {
  makeBokehTexture,
  makePetalTexture,
  makeSparkleTexture,
  softPointsMaterial,
} from '../src/studio/particle-textures.js';
import { createSoapBubbles } from '../src/studio/soap-bubbles.js';
import { getAccessoryDef } from '../src/characters/accessories.js';
import { EMOTES, getEmote } from '../src/core/emotes.js';
import {
  lookSwatchColors,
  encodeLookCode,
  decodeLookCode,
} from '../src/core/saved-looks.js';
import { BACKDROPS } from '../src/studio/scene.js';

describe('soft particle textures', () => {
  it('builds bokeh / petal / sparkle canvas maps', () => {
    const bokeh = makeBokehTexture(32);
    const petal = makePetalTexture(32);
    const sparkle = makeSparkleTexture(32);
    expect(bokeh.isTexture).toBe(true);
    expect(petal.isTexture).toBe(true);
    expect(sparkle.isTexture).toBe(true);
    const mat = softPointsMaterial(bokeh, { size: 0.05 });
    expect(mat.map).toBe(bokeh);
    expect(mat.transparent).toBe(true);
    expect(mat.depthWrite).toBe(false);
  });
});

describe('iridescent soap bubbles', () => {
  it('uses shader materials with fresnel uniforms', () => {
    const scene = new THREE.Scene();
    const toy = createSoapBubbles(scene);
    toy.setEnabled(true);
    toy.update(0.016, new THREE.Object3D());
    const mesh = toy.root.children[0];
    expect(mesh.material.isShaderMaterial).toBe(true);
    expect(mesh.material.uniforms.uOpacity).toBeTruthy();
    expect(mesh.material.transparent).toBe(true);
    expect(mesh.material.depthWrite).toBe(false);
    toy.dispose();
  });
});

describe('pearl necklace + plush ears', () => {
  it('builds ~16 individual pearl beads (no torus collar)', () => {
    const def = getAccessoryDef('acc-pearl-necklace');
    const mesh = def.build(new THREE.Color('#c45c5c'), 'silk');
    let spheres = 0;
    let toruses = 0;
    mesh.traverse((obj) => {
      if (!obj.isMesh) return;
      if (obj.geometry?.type === 'SphereGeometry') spheres += 1;
      if (obj.geometry?.type === 'TorusGeometry') toruses += 1;
    });
    expect(spheres).toBeGreaterThanOrEqual(16);
    expect(toruses).toBe(0);
  });

  it('sculpts plush ears as flattened spheres rather than cones', () => {
    const def = getAccessoryDef('acc-plush-ears');
    const mesh = def.build(new THREE.Color('#f0c0d0'), 'silk');
    let cones = 0;
    let spheres = 0;
    mesh.traverse((obj) => {
      if (!obj.isMesh) return;
      if (obj.geometry?.type === 'ConeGeometry') cones += 1;
      if (obj.geometry?.type === 'SphereGeometry') spheres += 1;
    });
    expect(cones).toBe(0);
    expect(spheres).toBeGreaterThanOrEqual(4);
  });
});

describe('sprint 11 emotes + look codes', () => {
  it('includes Shy Wave and Starlight Spin among six emotes', () => {
    expect(EMOTES.length).toBe(6);
    expect(getEmote('shy-wave')?.name).toMatch(/Shy Wave/i);
    expect(getEmote('starlight-spin')?.name).toMatch(/Starlight Spin/i);
  });

  it('round-trips look codes and extracts swatches', () => {
    const outfit = {
      hair: 'hair-waves',
      top: 'top-sweater',
      bottom: 'bottom-pleated',
      outerwear: 'outer-none',
      footwear: 'feet-sneakers',
      accessory: 'acc-none',
      accessories: {},
      colors: { hair: '#112233', top: '#445566', bottom: '#778899' },
      finishes: {},
    };
    const code = encodeLookCode({
      name: 'Test',
      characterId: 'clara',
      outfit,
      pose: 'wave',
    });
    expect(code.startsWith('maiden1:')).toBe(true);
    const decoded = decodeLookCode(code);
    expect(decoded?.characterId).toBe('clara');
    expect(decoded?.pose).toBe('wave');
    expect(lookSwatchColors(decoded.outfit)).toEqual(['#112233', '#445566', '#778899']);
  });
});

describe('sakura courtyard still listed', () => {
  it('keeps sakura-courtyard backdrop', () => {
    expect(BACKDROPS.some((b) => b.id === 'sakura-courtyard')).toBe(true);
  });
});
