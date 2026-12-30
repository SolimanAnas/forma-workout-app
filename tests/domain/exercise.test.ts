import { describe, expect, it } from 'vitest';
import { EXERCISE_DEFINITIONS, getExerciseById } from '../../src/domain/exercise/definitions';
import { getDetectionProfile } from '../../src/domain/exercise/detection-profiles';
import { GUIDES, getGuide } from '../../src/domain/exercise/howto';
import { HOME_ROUTINES } from '../../src/domain/exercise/routines';
import { getPlacement } from '../../src/domain/exercise/placement';

describe('exercise definitions', () => {
  it('defines the full exercise library', () => {
    expect(EXERCISE_DEFINITIONS).toHaveLength(24);
    expect(EXERCISE_DEFINITIONS.map((e) => e.id).sort()).toEqual(
      [
        'bird-dog',
        'chair-squat',
        'dead-bug',
        'glute-bridge',
        'reverse-lunge',
        'wall-pushup',
        'burpee',
        'calf-raises',
        'crunch',
        'high-knees',
        'jump-rope',
        'jump-squat',
        'jumping-jack',
        'leg-flutters',
        'leg-raises',
        'mountain-climbers',
        'plank',
        'pull-up',
        'pushup',
        'russian-twist',
        'side-plank',
        'situp',
        'squat',
        'standing-knee-raises',
      ].sort(),
    );
  });

  it('is arranged by category (strength → core → cardio)', () => {
    const order = EXERCISE_DEFINITIONS.map((e) => e.category);
    const firstCore = order.indexOf('core');
    const firstCardio = order.indexOf('cardio');
    // No strength after the first core, and no core after the first cardio.
    expect(order.slice(firstCore).includes('strength')).toBe(false);
    expect(order.slice(firstCardio).includes('core')).toBe(false);
  });

  it('has unique ids', () => {
    const ids = EXERCISE_DEFINITIONS.map((e) => e.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('every exercise resolves a detection profile and placement', () => {
    for (const ex of EXERCISE_DEFINITIONS) {
      if (ex.detectionProfile !== null)
        expect(getDetectionProfile(ex.id), `detection profile for ${ex.id}`).toBeDefined();
      else expect(getDetectionProfile(ex.id)).toBeUndefined();
      expect(getPlacement(ex.placement), `placement for ${ex.id}`).toBeDefined();
    }
  });

  it('every exercise has required metadata', () => {
    for (const ex of EXERCISE_DEFINITIONS) {
      expect(ex.name).toBeTruthy();
      expect(ex.muscleGroups.primary.length).toBeGreaterThan(0);
      if (ex.detectionProfile !== null) expect(ex.requiredSensors.length).toBeGreaterThan(0);
      else expect(ex.requiredSensors).toEqual([]);
      expect(ex.difficulty).toBeGreaterThanOrEqual(1);
    }
  });

  it('has readable guidance and moderate suggestions for every exercise', () => {
    expect(Object.keys(GUIDES).sort()).toEqual(EXERCISE_DEFINITIONS.map((e) => e.id).sort());
    for (const ex of EXERCISE_DEFINITIONS) {
      const guide = getGuide(ex.id)!;
      expect(guide.steps.length).toBeGreaterThanOrEqual(3);
      expect(
        [guide.equipment, guide.purpose, guide.watch, guide.easier, guide.count].every(Boolean),
      ).toBe(true);
      expect(guide.start).toBeGreaterThan(0);
      expect(guide.start).toBeLessThanOrEqual(ex.type === 'duration' ? 25 : 15);
    }
  });
  it('keeps legacy challenge rotation fixed and all routine targets resolvable', () => {
    const legacy = EXERCISE_DEFINITIONS.filter((ex) => ex.detectionProfile !== null);
    expect(legacy.map((ex) => ex.id)).toEqual([
      'squat',
      'jump-squat',
      'calf-raises',
      'pushup',
      'pull-up',
      'plank',
      'side-plank',
      'situp',
      'crunch',
      'leg-raises',
      'leg-flutters',
      'russian-twist',
      'jumping-jack',
      'high-knees',
      'standing-knee-raises',
      'mountain-climbers',
      'jump-rope',
      'burpee',
    ]);
    for (const routine of HOME_ROUTINES) {
      expect(routine.movements.length).toBeGreaterThan(2);
      for (const { id, target } of routine.movements) {
        expect(getExerciseById(id)).toBeDefined();
        expect(target).toBeGreaterThan(0);
      }
    }
  });
  it('looks up by id', () => {
    expect(getExerciseById('pushup')?.name).toBe('Push-up');
    expect(getExerciseById('nope')).toBeUndefined();
  });
});
