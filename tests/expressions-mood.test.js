import { describe, expect, it } from 'vitest';
import {
  createExpressionState,
  expressionForPoke,
  faceParamsFromWeights,
  stepExpression,
  triggerExpression,
} from '../src/core/expressions.js';
import { applyMoodEvent, createMoodState, moodDelta, stepMood } from '../src/core/mood.js';

describe('expressions', () => {
  it('triggers and holds then returns to default', () => {
    let state = createExpressionState('neutral');
    state = triggerExpression(state, 'happy', 0, 1);
    expect(state.current).toBe('happy');
    state = stepExpression(state, 0.2, 1 / 60);
    expect(state.weights.happy).toBeGreaterThan(0.05);
    state = stepExpression(state, 2, 1 / 30);
    expect(state.current).toBe('neutral');
  });

  it('ignores unknown expressions', () => {
    const state = createExpressionState();
    expect(triggerExpression(state, 'angry', 0)).toBe(state);
  });

  it('maps poke zones by personality', () => {
    expect(expressionForPoke('hair', 'clara')).toBe('happy');
    expect(expressionForPoke('face', 'clara')).toBe('surprised');
    expect(expressionForPoke('face', 'sera')).toBe('skeptical');
    expect(expressionForPoke('face', 'lyra')).toBe('flustered');
  });

  it('derives face params from weights', () => {
    const params = faceParamsFromWeights({ flustered: 1, happy: 0, amused: 0, surprised: 0, skeptical: 0, dizzy: 0, neutral: 0 });
    expect(params.blush).toBeGreaterThan(0.9);
    expect(params.handRaise).toBeGreaterThan(0.5);
  });
});

describe('mood', () => {
  it('applies personality deltas', () => {
    expect(moodDelta('clara', 'spin')).toBeGreaterThan(moodDelta('sera', 'spin'));
    let mood = createMoodState(50);
    mood = applyMoodEvent(mood, 'clara', 'twirl', 10);
    expect(mood.value).toBeGreaterThan(50);
  });

  it('cools down rapid spam', () => {
    let mood = createMoodState(50);
    mood = applyMoodEvent(mood, 'clara', 'poke', 1);
    const afterFirst = mood.value;
    mood = applyMoodEvent(mood, 'clara', 'poke', 1.1);
    expect(mood.value - afterFirst).toBeLessThan(moodDelta('clara', 'poke'));
  });

  it('drifts toward rest', () => {
    let mood = createMoodState(90);
    for (let i = 0; i < 200; i++) mood = stepMood(mood, 1);
    expect(mood.value).toBeLessThan(90);
    expect(mood.value).toBeGreaterThan(50);
  });
});
