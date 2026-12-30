import { HOME_ROUTINES } from '../../domain/exercise/routines';
import { getGuide } from '../../domain/exercise/howto';
import { EXERCISE_DEFINITIONS, getExerciseById } from '../../domain/exercise/definitions';
import type { ExerciseCategory, ExerciseDefinition } from '../../domain/exercise/types';
import { exerciseEmoji, exerciseImage } from '../exercise-image';
import { icon } from '../icons';
import { difficultyMeter, muscleList } from '../format';
import { el, screen } from '../dom';

type Filter = 'all' | ExerciseCategory;

const FILTERS: { id: Filter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'strength', label: 'Strength' },
  { id: 'core', label: 'Core' },
  { id: 'cardio', label: 'Cardio' },
];

// Remembered while the app is open, so coming back from an exercise keeps your place.
let activeFilter: Filter = 'all';
let query = '';

/** Workout tab = the exercise library. Tapping an exercise opens its detail/setup page. */
export function renderWorkout(outlet: HTMLElement): void {
  const view = screen(
    'Workout',
    'Train at your pace. Choose estimated motion counting, manual reps, or a hold timer.',
  );

  // Search.
  const search = el('input', {
    type: 'search',
    class: 'search__input',
    placeholder: 'Search exercises or muscles',
    'aria-label': 'Search exercises',
    autocomplete: 'off',
    enterkeyhint: 'search',
  }) as HTMLInputElement;
  search.value = query;
  const searchBox = el('label', { class: 'search' }, [
    icon('search', 18, 'icon search__icon'),
    search,
  ]);

  // Category filter.
  const filterBar = el('div', {
    class: 'filter-bar',
    role: 'group',
    'aria-label': 'Filter by category',
  });
  const filterButtons = FILTERS.map((f) => {
    const count =
      f.id === 'all'
        ? EXERCISE_DEFINITIONS.length
        : EXERCISE_DEFINITIONS.filter((e) => e.category === f.id).length;
    const btn = el('button', { class: 'filter-chip', type: 'button' }, [
      f.label,
      el('span', { class: 'filter-chip__count' }, [String(count)]),
    ]);
    btn.dataset.filter = f.id;
    btn.addEventListener('click', () => {
      activeFilter = f.id;
      apply();
    });
    filterBar.append(btn);
    return btn;
  });

  // Grid.
  const grid = el('ul', { class: 'pick-grid', 'aria-label': 'Exercises' });
  const items = EXERCISE_DEFINITIONS.map((ex) => {
    const li = el('li', { class: 'pick-grid__item' }, [pickCard(ex)]);
    return {
      ex,
      li,
      haystack:
        `${ex.name} ${getGuide(ex.id)?.equipment ?? ''} ${ex.category} ${[...ex.muscleGroups.primary, ...ex.muscleGroups.secondary].join(' ')}`.toLowerCase(),
    };
  });
  grid.append(...items.map((i) => i.li));

  const empty = el('div', { class: 'empty-state' });
  const status = el('p', { class: 'sr-only', role: 'status', 'aria-live': 'polite' });

  const apply = (): void => {
    const q = query.trim().toLowerCase();
    let shown = 0;
    for (const item of items) {
      const visible =
        (activeFilter === 'all' || item.ex.category === activeFilter) &&
        (!q || item.haystack.includes(q));
      item.li.hidden = !visible;
      if (visible) shown++;
    }
    for (const b of filterButtons)
      b.setAttribute('aria-pressed', String(b.dataset.filter === activeFilter));

    empty.hidden = shown > 0;
    if (shown === 0) {
      const clear = el('button', { class: 'btn btn--ghost', type: 'button' }, ['Clear search']);
      clear.addEventListener('click', () => {
        query = '';
        search.value = '';
        activeFilter = 'all';
        apply();
        search.focus();
      });
      empty.replaceChildren(
        el('p', { class: 'empty-state__title' }, ['No exercises match']),
        el('p', { class: 'empty-state__text' }, [
          'Try another name or muscle, or show every category.',
        ]),
        clear,
      );
    }
    status.textContent = `${shown} exercise${shown === 1 ? '' : 's'} shown`;
  };

  search.addEventListener('input', () => {
    query = search.value;
    apply();
  });

  view.append(
    el('details', { class: 'card routine-list' }, [
      el('summary', { class: 'routine-list__summary' }, ['Start with a routine']),
      el('p', { class: 'exercise-item__meta' }, [
        'Choose a movement, complete what feels comfortable, rest, then return to the list. These are starter ideas, not a timed circuit.',
      ]),
      ...HOME_ROUTINES.map((routine) =>
        el('div', { class: 'routine' }, [
          el('h3', {}, [routine.name]),
          el('p', { class: 'exercise-item__meta' }, [routine.description]),
          el(
            'ol',
            { class: 'routine__steps' },
            routine.movements.map(({ id, target }) => {
              const exercise = getExerciseById(id)!;
              return el('li', {}, [
                el('a', { href: `#/exercise/${id}?target=${target}` }, [
                  exercise.name,
                  el('span', { class: 'exercise-item__meta' }, [
                    `${target} ${exercise.type === 'duration' ? 's' : 'reps'}${id === 'side-plank' ? ' per side' : ''}`,
                  ]),
                ]),
              ]);
            }),
          ),
        ]),
      ),
    ]),
    el('div', { class: 'library-tools' }, [searchBox, filterBar]),
    grid,
    empty,
    status,
    el('details', { class: 'card routine-list' }, [
      el('summary', { class: 'routine-list__summary' }, ['Training safely']),
      el('p', { class: 'guide-tip' }, [
        'General fitness for healthy adults. Start gradually, warm up before harder efforts, use a comfortable range and rest as needed. Seek professional advice if you have an injury, medical condition, recent surgery, pregnancy or uncertainty about exercise suitability. Stop if you feel pain or unwell; seek urgent help for chest pain, fainting or severe breathing difficulty.',
      ]),
    ]),
  );
  apply();
  outlet.append(view);
}

function pickCard(ex: ExerciseDefinition): HTMLElement {
  const img = el('img', {
    class: ex.detectionProfile === null ? 'pick-btn__img exercise-art--photo' : 'pick-btn__img',
    src: exerciseImage(ex.id),
    alt: '',
    loading: 'lazy',
    decoding: 'async',
    width: '96',
    height: '96',
  }) as HTMLImageElement;
  img.addEventListener('error', () => {
    img.replaceWith(
      el('span', { class: 'pick-btn__icon', 'aria-hidden': 'true' }, [exerciseEmoji(ex.id)]),
    );
  });

  return el('a', { class: 'pick-btn', href: `#/exercise/${ex.id}` }, [
    img,
    el('span', { class: 'pick-btn__name' }, [ex.name]),
    el('span', { class: 'pick-btn__meta' }, [muscleList(ex.muscleGroups.primary)]),
    el('div', { class: 'pick-btn__footer' }, [
      difficultyMeter(ex.difficulty),
      el('span', { class: 'pick-btn__kind' }, [
        ex.type === 'duration' ? 'Timer' : ex.detectionProfile === null ? 'Manual' : 'Reps',
      ]),
    ]),
  ]);
}
