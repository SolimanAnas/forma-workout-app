import { beforeEach, describe, expect, it, vi } from 'vitest';
import { deleteDB } from 'idb';
import { DB_NAME } from '../../src/data/schema';
import { _resetDbForTests } from '../../src/data/db';
import { renderWorkout } from '../../src/ui/screens/workout';
import { renderExercise } from '../../src/ui/screens/exercise';
import { renderActiveWorkout } from '../../src/ui/screens/active-workout';
import { setPendingLaunch, takePendingLaunch } from '../../src/app/workout-context';
import { setState } from '../../src/app/state';
import { listWorkouts } from '../../src/data/workouts';
import { setSetting } from '../../src/data/settings';

function outlet(): HTMLElement {
  const el = document.createElement('main');
  document.body.replaceChildren(el);
  return el;
}

const nextFrames = (ms = 80): Promise<void> => new Promise((r) => setTimeout(r, ms));

beforeEach(async () => {
  await _resetDbForTests();
  await deleteDB(DB_NAME);
  setState({ activeWorkout: false });
});

describe('workout picker', () => {
  it('renders exercise buttons that link to their detail pages', () => {
    const o = outlet();
    renderWorkout(o);
    const picks = [...o.querySelectorAll<HTMLAnchorElement>('a.pick-btn')];
    expect(picks.length).toBeGreaterThanOrEqual(5);
    expect(picks[0].getAttribute('href')).toMatch(/^#\/exercise\//);
  });
});

describe('exercise detail page', () => {
  it('renders hero, how-to, a mode control, and a start button', () => {
    const o = outlet();
    renderExercise(o, 'pushup');
    expect(o.querySelector('.ex-hero__name')?.textContent).toBe('Push-up');
    expect(o.querySelectorAll('.howto li').length).toBeGreaterThan(0);
    expect(o.querySelectorAll('.segmented__btn')).toHaveLength(3);
    expect(o.querySelector('button.btn--primary')?.textContent).toContain('Start');
  });

  it('exposes a seconds timer for plank instead of repetition modes', () => {
    const o = outlet();
    renderExercise(o, 'plank');
    expect(o.querySelector('.segmented__btn')).toBeNull();
    expect(o.querySelector('label[for="x-hold-time"]')?.textContent).toBe('Hold time');
    o.querySelector<HTMLButtonElement>('button.btn--primary')?.click();
    expect(takePendingLaunch()).toMatchObject({
      exerciseId: 'plank',
      mode: 'free',
      holdSeconds: 15,
    });
  });

  it('redirects to the picker for an unknown exercise', () => {
    const o = outlet();
    window.location.hash = '#/exercise/nope';
    renderExercise(o, 'nope');
    expect(window.location.hash).toBe('#/workout');
  });

  it('requests motion permission from the Start user-gesture (iOS-style)', async () => {
    const requestPermission = vi.fn().mockResolvedValue('granted');
    (globalThis as Record<string, unknown>).DeviceMotionEvent = class {
      static requestPermission = requestPermission;
    };

    const o = outlet();
    renderExercise(o, 'pushup');
    o.querySelector<HTMLButtonElement>('button.btn--primary')?.click();
    await new Promise((r) => setTimeout(r, 20));

    expect(requestPermission).toHaveBeenCalledTimes(1);
    const launch = takePendingLaunch();
    expect(launch?.exerciseId).toBe('pushup');
    expect(launch?.motionPermission).toBe('granted');

    delete (globalThis as Record<string, unknown>).DeviceMotionEvent;
  });
});

describe('active workout (no sensor → manual reps)', () => {
  it('counts a manual rep, finishes at target, persists, and coaches the finish', async () => {
    const speak = vi.fn();
    (window as unknown as Record<string, unknown>).speechSynthesis = { speak, cancel: vi.fn() };
    (window as unknown as Record<string, unknown>).SpeechSynthesisUtterance = class {
      constructor(public text: string) {}
    };

    setPendingLaunch({ mode: 'free', exerciseId: 'pushup', free: { targetReps: 1 } });
    const o = outlet();
    await renderActiveWorkout(o);

    const repCount = o.querySelector<HTMLElement>('.rep-count');
    expect(repCount?.textContent).toBe('0');
    // Tap-to-count is on by default → the whole stage (not just the number) is the tap target.
    const stage = o.querySelector<HTMLElement>('.workout__stage');
    expect(stage?.classList.contains('tappable')).toBe(true);

    stage?.click();
    await nextFrames();

    // Reaching the target finishes the workout → results view + persisted record.
    expect(o.textContent).toContain('Workout complete');
    const history = await listWorkouts();
    expect(history).toHaveLength(1);
    expect(history[0].totalReps).toBe(1);
    // The voice coach announced completion (integration wiring).
    expect(speak).toHaveBeenCalled();

    delete (window as unknown as Record<string, unknown>).speechSynthesis;
    delete (window as unknown as Record<string, unknown>).SpeechSynthesisUtterance;
  });

  it('does not save a workout when no reps were counted', async () => {
    setPendingLaunch({ mode: 'free', exerciseId: 'pushup', free: {} });
    const o = outlet();
    await renderActiveWorkout(o);
    // Rest controls only appear while resting, never in free mode.
    expect(o.querySelector<HTMLElement>('.workout__rest-controls')?.hidden).toBe(true);

    o.querySelector<HTMLButtonElement>('.btn--finish')?.click();
    await nextFrames();

    expect(o.querySelector('.screen__title')?.textContent).toBe('No reps counted');
    expect(await listWorkouts()).toHaveLength(0);
  });

  it('Finish ends a Sets workout early and saves the reps done', async () => {
    setPendingLaunch({
      mode: 'sets',
      exerciseId: 'squat',
      sets: { sets: 3, reps: 10, restMs: 30000 },
    });
    const o = outlet();
    await renderActiveWorkout(o);
    const stage = o.querySelector<HTMLElement>('.workout__stage');
    stage?.click();
    stage?.click();
    await nextFrames();
    o.querySelector<HTMLButtonElement>('.btn--finish')?.click();
    await nextFrames(150);

    expect(o.textContent).toContain('Workout complete');
    const history = await listWorkouts();
    expect(history).toHaveLength(1);
    expect(history[0].totalReps).toBe(2);
  });

  it('redirects to setup when no launch is pending', async () => {
    const o = outlet();
    window.location.hash = '#/active-workout';
    await renderActiveWorkout(o);
    expect(window.location.hash).toBe('#/workout');
  });
});

describe('motion switching and timed hold accessibility', () => {
  it('ignores stage taps during motion counting and uses a dedicated manual control', async () => {
    const { getSensorManager } = await import('../../src/sensors/SensorManager');
    const manager = getSensorManager();
    const available = vi
      .spyOn(manager.getAdapter('accelerometer')!, 'isAvailable')
      .mockReturnValue(true);
    const start = vi.spyOn(manager, 'start').mockResolvedValue(undefined);
    const stop = vi.spyOn(manager, 'stop');
    const subscribe = vi.spyOn(manager, 'subscribe').mockReturnValue(() => {});
    try {
      setPendingLaunch({
        mode: 'free',
        exerciseId: 'squat',
        free: { targetReps: 1 },
        motionPermission: 'granted',
      });
      const o = outlet();
      await renderActiveWorkout(o);
      const stage = o.querySelector<HTMLElement>('.workout__stage')!;
      const toggle = [...o.querySelectorAll('button')].find(
        (b) => b.textContent === 'Switch to manual',
      )!;
      expect(start).toHaveBeenCalled();
      expect(stage.classList.contains('tappable')).toBe(false);
      stage.click();
      expect(o.querySelector('.workout__mode')?.textContent).toContain('Estimated motion reps');
      expect(stop).not.toHaveBeenCalled();
      expect(o.querySelector('.rep-count')?.textContent).toBe('0');
      toggle.click();
      expect(stop).toHaveBeenCalled();
      expect(stage.classList.contains('tappable')).toBe(true);
      expect(o.querySelector('.rep-count')?.textContent).toBe('0');
      stage.click();
      await nextFrames(150);
      expect(o.querySelector('.screen__title')?.textContent).toBe('Workout complete');
      expect((await listWorkouts())[0].totalReps).toBe(1);
    } finally {
      available.mockRestore();
      start.mockRestore();
      stop.mockRestore();
      subscribe.mockRestore();
    }
  });

  it('keeps hold ticks quiet and records an interrupted hold explicitly', async () => {
    const hidden = vi.spyOn(document, 'hidden', 'get').mockReturnValue(false);
    try {
      setPendingLaunch({ mode: 'free', exerciseId: 'plank', free: {}, holdSeconds: 300 });
      const o = outlet();
      await renderActiveWorkout(o);
      expect(o.querySelector('.rep-count')?.getAttribute('aria-live')).toBe('off');
      await nextFrames(1100);
      hidden.mockReturnValue(true);
      document.dispatchEvent(new Event('visibilitychange'));
      hidden.mockReturnValue(false);
      await nextFrames(150);
      expect(o.querySelector('.screen__title')?.textContent).toBe('Hold interrupted');
      const history = await listWorkouts();
      expect(history).toHaveLength(1);
      expect(history[0].durationSec).toBeGreaterThanOrEqual(1);
      expect(history[0].durationSec).toBeLessThan(5);
    } finally {
      hidden.mockRestore();
    }
  }, 7000);
});

describe('content-first exercise library', () => {
  it('offers manual-only beginner movement without motion access and uses a modest default', async () => {
    const o = outlet();
    renderExercise(o, 'wall-pushup');
    expect(o.textContent).toContain('Manual reps');
    expect(o.textContent).toContain('Make it easier');
    expect(o.querySelector<HTMLInputElement>('#x-target-reps')?.value).toBe('8');
    expect(o.querySelector('.placement-steps')).toBeNull();
    o.querySelector<HTMLButtonElement>('button.btn--primary')?.click();
    expect(takePendingLaunch()).toMatchObject({
      exerciseId: 'wall-pushup',
      free: { targetReps: 8 },
    });
  });
  it('explains manual-only counting without blaming the device', async () => {
    await setSetting('tapToCount', false);
    const o = outlet();
    setPendingLaunch({ mode: 'free', exerciseId: 'wall-pushup', free: { targetReps: 8 } });
    await renderActiveWorkout(o);
    const note = o.querySelector('.workout__note')?.textContent;
    expect(note).toBe('This exercise is counted manually. Add reps with the button.');
    o.replaceChildren();
    window.dispatchEvent(new Event('hashchange'));
  });
  it('keeps exercise-specific targets instead of copying an unrelated movement', () => {
    const o = outlet();
    renderExercise(o, 'jumping-jack');
    o.querySelector<HTMLInputElement>('#x-target-reps')!.value = '100';
    o.querySelector<HTMLButtonElement>('button.btn--primary')?.click();
    takePendingLaunch();
    o.replaceChildren();
    renderExercise(o, 'pull-up');
    expect(o.querySelector<HTMLInputElement>('#x-target-reps')?.value).toBe('3');
  });
});
