import { describe, expect, it } from 'vitest';
import { HoldEngine } from '../../src/domain/workout/hold';
import { createEngine } from '../../src/services/workout-factory';
import { generateDailyChallenge } from '../../src/domain/progression/challenges';
import { localDayIndex, localDayKey } from '../../src/domain/progression/local-day';
import { computeStreak } from '../../src/domain/progression/streak';

describe('manual holds and local calendar days', () => {
  it('does not invent reps and caps elapsed time at the target', () => {
    const engine = new HoldEngine(20000);
    engine.start(100);
    engine.registerRep();
    engine.tick(1100);
    expect(engine.snapshot(1100)).toMatchObject({
      primaryValue: 1,
      primaryLabel: 'seconds',
      finished: false,
    });
    engine.tick(25000);
    expect(engine.result()).toMatchObject({ totalReps: 0, validReps: 0, durationMs: 20000 });
    expect(engine.finished).toBe(true);
  });
  it('finishes early with the actual elapsed timer', () => {
    const engine = createEngine({ mode: 'free', exerciseId: 'plank', holdSeconds: 20 });
    engine.start(1000);
    expect(engine).toBeInstanceOf(HoldEngine);
    (engine as HoldEngine).finish(4500);
    expect(engine.result().durationMs).toBe(3500);
  });
  it('challenge goals are modest and distinguish durations from repetitions', () => {
    for (let n = 1; n <= 28; n++) {
      const date = `2026-12-${String(n).padStart(2, '0')}`;
      expect(
        generateDailyChallenge(date, [{ id: 'pull-up', type: 'repetition', difficulty: 5 }]).target,
      ).toBeLessThanOrEqual(6);
      expect(
        generateDailyChallenge(date, [{ id: 'plank', type: 'duration', difficulty: 2 }]).target,
      ).toBeLessThanOrEqual(25);
    }
  });
  it('local midnight advances the day regardless of UTC or DST', () => {
    const before = new Date(2026, 11, 30, 23, 59).getTime();
    const after = new Date(2026, 11, 31, 0, 1).getTime();
    expect(localDayKey(before)).toBe('2026-12-30');
    expect(localDayKey(after)).toBe('2026-12-31');
    expect(localDayIndex(after) - localDayIndex(before)).toBe(1);
    expect(computeStreak([before, after], after)).toBe(2);
    const dst = new Date(2026, 2, 8, 23, 59).getTime();
    expect(localDayIndex(new Date(2026, 2, 9, 0, 1).getTime()) - localDayIndex(dst)).toBe(1);
  });
});
