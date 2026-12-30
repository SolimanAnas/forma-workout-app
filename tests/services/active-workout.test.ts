import { describe, expect, it, vi } from 'vitest';
import { ActiveWorkout } from '../../src/services/active-workout';
import { FreeRepsEngine } from '../../src/domain/workout/free-reps';
import { SensorManager } from '../../src/sensors/SensorManager';

describe('workout sensor control', () => {
  it('does not start sensors when permission or settings disable them', async () => {
    const manager = new SensorManager([]);
    const start = vi.spyOn(manager, 'start');
    const engine = new FreeRepsEngine({ exerciseId: 'pushup', targetReps: 5 });
    const workout = new ActiveWorkout(engine, 'pushup', manager);
    await workout.start(false);
    workout.simulateRep();
    expect(start).not.toHaveBeenCalled();
    expect(workout.snapshot().primaryValue).toBe(1);
    workout.stop();
  });
  it('does not subscribe or restart an ended session after delayed sensor startup', async () => {
    const manager = new SensorManager([]);
    let resolve!: () => void;
    vi.spyOn(manager, 'start').mockImplementation(
      () =>
        new Promise<void>((r) => {
          resolve = r;
        }),
    );
    const subscribe = vi.spyOn(manager, 'subscribe');
    const stop = vi.spyOn(manager, 'stop');
    const workout = new ActiveWorkout(
      new FreeRepsEngine({ exerciseId: 'pushup' }),
      'pushup',
      manager,
    );
    const pending = workout.start();
    workout.stop();
    resolve();
    await pending;
    expect(subscribe).not.toHaveBeenCalled();
    expect(stop).toHaveBeenCalledWith('accelerometer');
  });
});
