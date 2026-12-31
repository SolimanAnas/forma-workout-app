import { beforeEach, describe, expect, it } from 'vitest';
import { deleteDB } from 'idb';
import { DB_NAME } from '../../src/data/schema';
import { _resetDbForTests } from '../../src/data/db';
import { renderHome } from '../../src/ui/screens/home';
import { renderWorkout } from '../../src/ui/screens/workout';
import { renderProgress } from '../../src/ui/screens/progress';
import { renderProfile } from '../../src/ui/screens/profile';
import { renderSensorDiag } from '../../src/ui/screens/sensor-diag';
import { renderGym } from '../../src/ui/screens/gym';
import { EXERCISE_DEFINITIONS } from '../../src/domain/exercise/definitions';
import { GYM_IMAGES } from '../../src/ui/gym-images';
import { GYM_TECHNIQUE } from '../../src/domain/gym/technique';
import { demonstrations } from '../../src/ui/demonstrations';
import { getHowto } from '../../src/domain/exercise/howto';
import { ACCESSORY_POOL, GYM_SPLITS } from '../../src/domain/gym/splits';

function outlet(): HTMLElement {
  const el = document.createElement('main');
  document.body.replaceChildren(el);
  return el;
}

beforeEach(async () => {
  await _resetDbForTests();
  await deleteDB(DB_NAME);
});

describe('screen render smoke tests (jsdom)', () => {
  it('Home renders a title and a start action', async () => {
    const o = outlet();
    await renderHome(o);
    expect(o.querySelector('.screen__title')?.textContent).toBe('Today');
    // The daily challenge is the primary action and links straight to its exercise.
    expect(o.querySelector('.challenge a.btn--primary')?.getAttribute('href')).toMatch(
      /^#\/exercise\//,
    );
    // The full library is always one tap away.
    expect(o.querySelector('a[href="#/workout"]')).not.toBeNull();
  });

  it('Workout renders an exercise picker whose buttons link to detail pages (no combo box)', () => {
    const o = outlet();
    renderWorkout(o);
    expect(o.querySelectorAll('select')).toHaveLength(0); // exercises are buttons, not a dropdown
    const picks = o.querySelectorAll<HTMLAnchorElement>('a.pick-btn');
    expect(picks).toHaveLength(EXERCISE_DEFINITIONS.length);
    expect(picks[0].getAttribute('href')).toBe(`#/exercise/${EXERCISE_DEFINITIONS[0].id}`);
    // Mode + Start moved to the detail page.
    expect(o.querySelector('.segmented__btn')).toBeNull();
    expect(o.querySelector('button.btn--primary')).toBeNull();
  });

  it('Workout library filters by category and search, with an empty state', () => {
    const o = outlet();
    renderWorkout(o);
    const visible = (): number =>
      [...o.querySelectorAll<HTMLElement>('.pick-grid__item')].filter((li) => !li.hidden).length;
    expect(visible()).toBe(EXERCISE_DEFINITIONS.length);
    expect(o.textContent).toContain('Push-up');

    o.querySelector<HTMLButtonElement>('.filter-chip[data-filter="core"]')?.click();
    expect(visible()).toBe(EXERCISE_DEFINITIONS.filter((e) => e.category === 'core').length);

    o.querySelector<HTMLButtonElement>('.filter-chip[data-filter="all"]')?.click();
    const search = o.querySelector<HTMLInputElement>('input[type="search"]')!;
    search.value = 'glutes';
    search.dispatchEvent(new Event('input'));
    expect(visible()).toBe(
      EXERCISE_DEFINITIONS.filter((e) =>
        [...e.muscleGroups.primary, ...e.muscleGroups.secondary].includes('glutes'),
      ).length,
    );

    search.value = 'zzz-no-match';
    search.dispatchEvent(new Event('input'));
    expect(visible()).toBe(0);
    expect(o.querySelector<HTMLElement>('.empty-state')?.hidden).toBe(false);

    // Reset for other tests (filter state is remembered across renders).
    o.querySelector<HTMLButtonElement>('.empty-state button')?.click();
    expect(visible()).toBe(EXERCISE_DEFINITIONS.length);
  });

  it('Progress renders without throwing', async () => {
    const o = outlet();
    await renderProgress(o);
    expect(o.querySelector('.screen__title')?.textContent).toBe('Progress');
  });

  it('Gym lists splits, each linking to its detail page', () => {
    const o = outlet();
    renderGym(o);
    expect(o.querySelectorAll('a.gym-card')).toHaveLength(GYM_SPLITS.length);
    expect(o.querySelector('a.gym-card')?.getAttribute('href')).toBe(`#/gym/${GYM_SPLITS[0].id}`);
  });

  it('maps every gym option to a distinct illustration across all splits and accessories', () => {
    const names = new Set(ACCESSORY_POOL.map((o) => o.name));
    for (const split of GYM_SPLITS) {
      for (const day of split.days) {
        for (const slot of day.slots) {
          for (const option of slot.options) names.add(option.name);
        }
      }
      const o = outlet();
      renderGym(o, split.id);
      const slots = o.querySelectorAll('.slot__pick');
      expect(slots.length).toBeGreaterThan(0);
      for (const slot of slots) {
        const name = slot.querySelector('.slot__exercise')!.textContent!;
        expect(slot.querySelector('img')?.src).toMatch(
          new RegExp('/exercises/' + GYM_IMAGES.get(name) + '\\.webp$'),
        );
      }
    }
    expect(new Set(GYM_IMAGES.keys())).toEqual(names);
    expect(new Set(GYM_IMAGES.values()).size).toBe(71);
    // No missing/aliased exercise guide: every name has a sequence or reference plus technique.
    for (const [name, id] of GYM_IMAGES) {
      const cues = demonstrations.get(id) ?? GYM_TECHNIQUE.get(name) ?? getHowto(id);
      expect(cues.length, name).toBeGreaterThanOrEqual(3);
      expect(
        cues.every((cue) => cue.trim().length > 0),
        name,
      ).toBe(true);
    }
    for (const name of GYM_TECHNIQUE.keys()) expect(GYM_IMAGES.has(name), name).toBe(true);
  });

  it('Gym slot presents the name and thumbnail as a button separate from Change', () => {
    const o = outlet();
    renderGym(o, 'ppl');
    const slot = o.querySelector('.slot')!;
    const trigger = slot.querySelector<HTMLButtonElement>('.gym-guide-trigger')!;
    expect(trigger.tagName).toBe('BUTTON');
    expect(trigger.getAttribute('aria-haspopup')).toBe('dialog');
    expect(trigger.querySelector('.slot__exercise')?.textContent).toBe('Incline Bench Press');
    expect(trigger.querySelector('img')).not.toBeNull();
    expect(trigger.contains(slot.querySelector('.slot__change'))).toBe(false);
    expect(trigger.getAttribute('aria-label')).toBe('View guide for Incline Bench Press');
    expect(o.querySelector('.demo__frame, .gym-guide')).toBeNull();
  });

  it('Gym search finds unique exercises by name or muscle and clears to splits', () => {
    const o = outlet();
    renderGym(o);
    const search = o.querySelector<HTMLInputElement>('input[aria-label="Search gym exercises"]')!;
    const find = (query: string): void => {
      search.value = query;
      search.dispatchEvent(new Event('input'));
    };
    find('trap bar deadlift');
    expect(o.querySelectorAll('.gym-result')).toHaveLength(1);
    expect(o.querySelector('.gym-result .slot__exercise')?.textContent).toBe('Trap-Bar Deadlift');
    expect(o.querySelector('.gym-result a')?.getAttribute('href')).toContain(
      'exercise=Trap-Bar+Deadlift',
    );
    expect(o.querySelector<HTMLElement>('.gym-grid')?.hidden).toBe(true);
    const image = o.querySelector<HTMLImageElement>('.gym-result img')!;
    expect(image.alt).toBe('');
    expect(image.src).toContain('/exercises/gym-trap-bar-deadlift.webp');
    image.dispatchEvent(new Event('error'));
    expect(o.querySelector('.gym-result img')).toBeNull();
    expect(o.querySelector('.gym-result a')).toBeTruthy();
    find('hamstrings');
    expect(
      [...o.querySelectorAll('.gym-result .slot__exercise')].map((n) => n.textContent),
    ).toContain('Lying Leg Curl');
    find('nonexistent');
    expect(o.querySelectorAll('.gym-result')).toHaveLength(0);
    o.querySelector<HTMLButtonElement>('.empty-state button')?.click();
    expect(o.querySelector<HTMLElement>('.gym-grid')?.hidden).toBe(false);
    expect(search.value).toBe('');
  });

  it('Gym picker filters by equipment and region without changing selected exercise', () => {
    const o = outlet();
    renderGym(o, 'ppl');
    const firstSlot = o.querySelector<HTMLElement>('.slot')!;
    const selected = firstSlot.querySelector('.slot__exercise')?.textContent;
    firstSlot.querySelector<HTMLButtonElement>('.slot__change')?.click();
    const search = firstSlot.querySelector<HTMLInputElement>('input[type="search"]')!;
    search.value = 'dumbbell';
    search.dispatchEvent(new Event('input'));
    const visible = [...firstSlot.querySelectorAll<HTMLButtonElement>('.opt')].filter(
      (b) => !b.hidden,
    );
    expect(visible.length).toBe(2);
    expect(visible.every((b) => b.textContent?.includes('Dumbbell'))).toBe(true);
    expect(firstSlot.querySelector('.slot__exercise')?.textContent).toBe(selected);
    search.value = 'no such equipment';
    search.dispatchEvent(new Event('input'));
    expect(firstSlot.querySelector<HTMLElement>('.slot-picker [role="status"]')?.hidden).toBe(
      false,
    );
    search.value = '';
    search.dispatchEvent(new Event('input'));
    expect([...firstSlot.querySelectorAll<HTMLButtonElement>('.opt')].every((b) => !b.hidden)).toBe(
      true,
    );
  });

  it('Gym split detail renders day tabs, category groups, and slots', () => {
    const o = outlet();
    renderGym(o, 'ppl');
    expect(o.querySelectorAll('.day-tab')).toHaveLength(3); // Push / Pull / Legs
    expect([...o.querySelectorAll('.gym-cat')].map((n) => n.textContent)).toContain('Chest');
    expect(o.querySelectorAll('.slot').length).toBeGreaterThan(0);
    expect(o.querySelector('.slot__change')).not.toBeNull();
    expect(
      [...o.querySelectorAll('button')].some((b) => b.textContent?.includes('Start workout')),
    ).toBe(true);
  });

  it('Gym slot: Change reveals region-aware options and picking one updates the slot', () => {
    const o = outlet();
    renderGym(o, 'ppl');
    const firstSlot = o.querySelector('.slot') as HTMLElement;
    (firstSlot.querySelector('.slot__change') as HTMLButtonElement).click();
    const options = firstSlot.querySelectorAll('.opt');
    expect(options.length).toBeGreaterThan(1);
    // Pick the last option → its name becomes the slot's selected exercise.
    const last = options[options.length - 1] as HTMLButtonElement;
    const name = last.querySelector('.opt__name')?.textContent ?? '';
    last.click();
    expect(o.querySelector('.slot__exercise')?.textContent).toBe(name);
  });

  it('Profile renders settings controls (async)', async () => {
    const o = outlet();
    await renderProfile(o);
    // Theme + units are segmented controls (no dropdowns), with the saved value pressed.
    expect(o.querySelectorAll('select')).toHaveLength(0);
    const groups = o.querySelectorAll('.segmented');
    expect(groups).toHaveLength(2);
    expect(groups[0].querySelector('[aria-pressed="true"]')?.textContent).toBe('Dark');
    // Toggles are switches with a description.
    const toggle = o.querySelector('input.toggle');
    expect(toggle?.getAttribute('role')).toBe('switch');
    expect(toggle?.getAttribute('aria-describedby')).toBeTruthy();
    expect(o.querySelector('.disclaimer')).not.toBeNull();
  });

  it('Sensor diagnostics renders capability badges, detection mode, and the tuning recorder', () => {
    const o = outlet();
    renderSensorDiag(o);
    expect(o.textContent).toContain('Detection mode');
    // Under jsdom (no motion APIs) every sensor is honestly Unsupported.
    expect(o.querySelectorAll('.badge').length).toBeGreaterThan(0);
    expect(o.textContent).toContain('Unsupported');
    // Tuning recorder: exercise select + a Record button.
    expect(o.querySelector('select[aria-label="Exercise to record"]')).not.toBeNull();
    expect([...o.querySelectorAll('button')].some((b) => b.textContent?.includes('Record'))).toBe(
      true,
    );
  });
});
