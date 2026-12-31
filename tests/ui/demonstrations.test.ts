import { afterEach, expect, it, vi } from 'vitest';
import { EXERCISE_DEFINITIONS } from '../../src/domain/exercise/definitions';
import { demonstrations } from '../../src/ui/demonstrations';
import { demo } from '../../src/ui/components/demo';
import { GYM_IMAGES } from '../../src/ui/gym-images';

afterEach(() => {
  document.body.replaceChildren();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it('uses known exercise IDs with the requested frame counts', () => {
  const home = new Set(EXERCISE_DEFINITIONS.map((e) => e.id));
  const gym = new Set(GYM_IMAGES.values());
  expect(demonstrations.size).toBe(21);
  for (const [id, steps] of demonstrations) {
    expect((id.startsWith('gym-') ? gym : home).has(id)).toBe(true);
    expect(steps).toHaveLength(
      id === 'burpee' ? 6 : id.startsWith('gym-') || id === 'russian-twist' ? 3 : 4,
    );
  }
  expect(demo('squat', 'Squat')).toEqual([]);
});

it('starts paused, steps in order, loops only by request and stops after navigation', () => {
  vi.useFakeTimers();
  const [box] = demo('burpee', 'Burpee');
  document.body.append(box);
  expect(box.querySelector('img')).toBeNull();
  (box as HTMLDetailsElement).open = true;
  box.dispatchEvent(new Event('toggle'));
  const [prev, play, next] = box.querySelectorAll('button');
  const image = box.querySelector('img')!;
  vi.advanceTimersByTime(4000);
  expect(prev.disabled).toBe(true);
  for (let i = 1; i <= 6; i++) {
    expect(image.src).toContain('/demos/burpee/' + i + '.webp');
    expect(box.textContent).toContain('Step ' + i + '/6');
    if (i < 6) next.click();
  }
  expect(next.disabled).toBe(true);
  play.click();
  vi.advanceTimersByTime(3000);
  expect(prev.disabled).toBe(true);
  next.click();
  vi.advanceTimersByTime(4000);
  expect(play.textContent).toBe('Play');
  expect(image.src).toContain('2.webp');
  prev.click();
  play.click();
  box.remove();
  vi.advanceTimersByTime(4000);
  expect(play.textContent).toBe('Play');
});

it('opens an embedded gym sequence on the first step and respects reduced motion', () => {
  vi.useFakeTimers();
  vi.stubGlobal('matchMedia', () => ({ matches: true }));
  const [box] = demo('gym-deadlift', 'Deadlift', true);
  document.body.append(box);
  expect(box.querySelector('summary')).toBeNull();
  expect(box.querySelector('img')?.src).toContain('/demos/gym-deadlift/1.webp');
  const [, play, next] = box.querySelectorAll('button');
  play.click();
  vi.advanceTimersByTime(4000);
  expect(box.textContent).toContain('Step 1/3');
  next.click();
  expect(box.textContent).toContain('Step 2/3');
});

it('keeps the written step visible when a frame fails and clears the fallback on Next', () => {
  const [box] = demo('gym-deadlift', 'Deadlift', true);
  document.body.append(box);
  const image = box.querySelector<HTMLImageElement>('img')!;
  const fallback = box.querySelector<HTMLElement>('.guide-image-fallback')!;
  expect(fallback.hidden).toBe(true);
  image.dispatchEvent(new Event('error'));
  expect(image.hidden).toBe(true);
  expect(fallback.hidden).toBe(false);
  expect(box.querySelector('.demo__caption')?.textContent).toContain('Set the bar over midfoot');
  box.querySelectorAll('button')[2].click();
  expect(box.textContent).toContain('Step 2/3');
  expect(image.hidden).toBe(false);
  expect(fallback.hidden).toBe(true);
});
