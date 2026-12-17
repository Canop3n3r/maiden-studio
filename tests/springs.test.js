import { describe, expect, it } from 'vitest';
import {
  createSpring1D,
  createSpring3D,
  createSpringChain,
  impulse1D,
  springDisplacement,
  stepSpring1D,
  stepSpring3D,
  stepSpringChain,
} from '../src/core/springs.js';

describe('springs', () => {
  it('creates 1D spring with defaults', () => {
    const s = createSpring1D({ pos: 1 });
    expect(s.pos).toBe(1);
    expect(s.target).toBe(1);
    expect(s.stiffness).toBeGreaterThan(0);
  });

  it('settles toward target over time', () => {
    let s = createSpring1D({ pos: 0, target: 1, stiffness: 120, damping: 20 });
    for (let i = 0; i < 120; i++) s = stepSpring1D(s, 1 / 60);
    expect(Math.abs(s.pos - 1)).toBeLessThan(0.05);
    expect(Math.abs(s.vel)).toBeLessThan(0.2);
  });

  it('impulse increases velocity', () => {
    const s = createSpring1D();
    const next = impulse1D(s, 5);
    expect(next.vel).toBeGreaterThan(s.vel);
  });

  it('clamps huge dt', () => {
    let s = createSpring1D({ pos: 0, target: 10, stiffness: 200, damping: 5 });
    s = stepSpring1D(s, 5);
    expect(Number.isFinite(s.pos)).toBe(true);
    expect(Math.abs(s.pos)).toBeLessThan(50);
  });

  it('steps 3D springs', () => {
    let s = createSpring3D({
      pos: { x: 0, y: 0, z: 0 },
      target: { x: 1, y: 2, z: -1 },
      stiffness: 100,
      damping: 18,
    });
    for (let i = 0; i < 150; i++) s = stepSpring3D(s, 1 / 60);
    expect(springDisplacement(s)).toBeLessThan(0.08);
  });

  it('propagates motion through a chain', () => {
    let chain = createSpringChain(4, { rest: 0.1, stiffness: 70, damping: 12 });
    for (let i = 0; i < 90; i++) {
      chain = stepSpringChain(chain, Math.sin(i * 0.2) * 0.3, 0.1, 1 / 60);
    }
    expect(chain[0].pos).not.toBe(0);
    expect(Math.abs(chain[3].pos)).toBeGreaterThan(0);
  });
});
