import { describe, expect, it } from 'vitest';
import {
  beginPull,
  clampReach,
  createPullState,
  endPull,
  leanFromPull,
  pullConfigForPersonality,
  resistBlend,
  stepPull,
  updatePullTarget,
} from '../src/core/ik.js';

describe('ik pull solver', () => {
  it('clamps reach from origin', () => {
    const p = clampReach({ x: 0, y: 0, z: 0 }, { x: 10, y: 0, z: 0 }, 0.5);
    expect(Math.hypot(p.x, p.y, p.z)).toBeCloseTo(0.5, 5);
  });

  it('resistance reduces follow distance', () => {
    const current = { x: 0, y: 0, z: 0 };
    const desired = { x: 1, y: 0, z: 0 };
    const soft = resistBlend(current, desired, 0.1, 1);
    const hard = resistBlend(current, desired, 0.9, 1);
    expect(soft.x).toBeGreaterThan(hard.x);
  });

  it('follows grab then springs back', () => {
    let state = createPullState({
      origin: { x: 0, y: 1, z: 0 },
      maxReach: 0.4,
      resistance: 0.1,
      follow: 1,
    });
    state = beginPull(state, { x: 1, y: 1, z: 0 });
    for (let i = 0; i < 30; i++) state = stepPull(state, 1 / 60);
    expect(state.current.x).toBeGreaterThan(0.2);

    state = endPull(state);
    for (let i = 0; i < 120; i++) state = stepPull(state, 1 / 60);
    expect(Math.abs(state.current.x - state.origin.x)).toBeLessThan(0.05);
  });

  it('updatePullTarget ignores when not grabbing', () => {
    const state = createPullState();
    const next = updatePullTarget(state, { x: 2, y: 2, z: 2 });
    expect(next.grabPoint).toBeNull();
  });

  it('leanFromPull produces angles from offset', () => {
    const state = createPullState({
      origin: { x: 0, y: 0, z: 0 },
      current: { x: 0.3, y: 0.1, z: -0.2 },
    });
    const lean = leanFromPull(state);
    expect(lean.stretch).toBeGreaterThan(0.3);
    expect(Number.isFinite(lean.yaw)).toBe(true);
  });

  it('personality configs differ', () => {
    const c = pullConfigForPersonality('clara');
    const s = pullConfigForPersonality('sera');
    expect(c.resistance).toBeLessThan(s.resistance);
    expect(c.follow).toBeGreaterThan(s.follow);
  });
});
