import { demo } from '../components/demo';
import { getState } from '../../app/state';
import { getExerciseById } from '../../domain/exercise/definitions';
import { getDetectionProfile } from '../../domain/exercise/detection-profiles';
import { getGuide } from '../../domain/exercise/howto';
import { getPlacement } from '../../domain/exercise/placement';
import type { WorkoutMode } from '../../domain/workout/types';
import { setPendingLaunch } from '../../app/workout-context';
import type { WorkoutLaunch } from '../../services/workout-factory';
import { motionSupported, requestMotionPermission } from '../../sensors/permissions';
import { exerciseEmoji, exerciseImage } from '../exercise-image';
import { icon } from '../icons';
import { cardHead, difficultyMeter } from '../format';
import { el } from '../dom';

const MOTION_SENSORS = new Set(['accelerometer', 'gyroscope', 'orientation']);

const STARTABLE: { mode: WorkoutMode; label: string; hint: string }[] = [
  {
    mode: 'free',
    label: 'Free',
    hint: 'Go at your own pace. Set a target to finish automatically, or leave it open.',
  },
  {
    mode: 'sets',
    label: 'Sets',
    hint: 'Fixed sets with a rest timer between them. Forma moves you to the next set.',
  },
  {
    mode: 'amrap',
    label: 'Timed',
    hint: 'Log controlled reps during a time window. Rest between efforts or finish early when needed.',
  },
];

// Remember setup per exercise, not across unrelated movements.
interface Setup {
  mode: WorkoutMode;
  target: number;
  sets: number;
  reps: number;
  rest: number;
  minutes: number;
}
const setups = new Map<string, Setup>();

/** Exercise detail + setup page. Opened from the Workout library via `#/exercise/<id>`. */
export function renderExercise(outlet: HTMLElement, id?: string): void {
  const exercise = id ? getExerciseById(id) : undefined;
  if (!exercise) {
    window.location.hash = '#/workout';
    return;
  }

  const isHold = exercise.type === 'duration';
  const guide = getGuide(exercise.id);
  const suggested = guide?.start ?? 5;
  const lastSetup = setups.get(exercise.id) ?? {
    mode: 'free' as WorkoutMode,
    target: suggested,
    sets: 2,
    reps: suggested,
    rest: 90,
    minutes: 1,
  };
  setups.set(exercise.id, lastSetup);
  const view = el('section', { class: 'screen ex-detail', 'aria-label': exercise.name });

  view.append(backLink('#/workout', 'Workout'));

  // Header.
  view.append(
    el('div', { class: 'ex-detail__head' }, [
      el('h1', { class: 'ex-hero__name' }, [exercise.name]),
      el('div', { class: 'ex-hero__meta' }, [
        difficultyMeter(exercise.difficulty),
        ...exercise.muscleGroups.primary.map((m) => el('span', { class: 'tag tag--muscle' }, [m])),
      ]),
    ]),
  );

  // The old mascot posters contain small, inconsistent embedded instructions.
  // Keep the artwork decorative; readable original text is the source of guidance.
  if (guide) {
    const picture = el('img', {
      class: 'guide-art guide-art--photo',
      src: exerciseImage(exercise.id),
      alt: '',
      width: '116',
      height: '116',
    });
    picture.addEventListener('error', () =>
      picture.replaceWith(
        el('span', { class: 'guide-art', 'aria-hidden': 'true' }, [exerciseEmoji(exercise.id)]),
      ),
    );
    view.append(
      el('div', { class: 'card guide-summary' }, [
        picture,
        el('div', { class: 'guide-summary__copy' }, [
          el('strong', {}, [guide.purpose]),
          el('p', { class: 'exercise-item__meta' }, [guide.equipment]),
          ...(exercise.id === 'dead-bug'
            ? [el('p', { class: 'exercise-item__meta' }, ['Shown: leg-only variation'])]
            : []),
          el('p', { class: 'exercise-item__meta' }, [
            isHold
              ? 'Manual timer'
              : exercise.detectionProfile === null
                ? 'Manual reps'
                : 'Manual or estimated motion reps',
          ]),
        ]),
      ]),
    );
    view.append(...demo(exercise.id, exercise.name));
    const list = el(
      'ol',
      { class: 'howto' },
      guide.steps.map((step) => el('li', {}, [step])),
    );
    view.append(
      el('div', { class: 'card exercise-guide' }, [
        cardHead('Technique'),
        list,
        el('p', { class: 'guide-tip' }, [el('strong', {}, ['Watch for: ']), guide.watch]),
        el('p', { class: 'guide-tip' }, [el('strong', {}, ['Make it easier: ']), guide.easier]),
        el('p', { class: 'guide-tip' }, [
          el('strong', {}, [isHold ? 'Timer: ' : 'Rep counting: ']),
          guide.count,
        ]),
      ]),
    );
  }

  // Setup: mode + params.
  const hash = window.location.hash;
  const requestedTarget =
    hash.split('?')[0] === `#/exercise/${exercise.id}`
      ? Number(new URLSearchParams(hash.split('?')[1] ?? '').get('target'))
      : 0;
  const challengeTarget =
    Number.isInteger(requestedTarget) && requestedTarget > 0 ? requestedTarget : 0;
  let selectedMode: WorkoutMode = challengeTarget || isHold ? 'free' : lastSetup.mode;
  const card = el('div', { class: 'card setup-card' }, [cardHead('Set up')]);

  const segmented = el('div', { class: 'segmented', role: 'group', 'aria-label': 'Workout mode' });
  const modeHint = el('p', { class: 'setup-card__hint' });
  const modeButtons: HTMLButtonElement[] = [];
  for (const m of STARTABLE) {
    const btn = el('button', { class: 'segmented__btn', type: 'button' }, [
      m.label,
    ]) as HTMLButtonElement;
    btn.dataset.mode = m.mode;
    btn.addEventListener('click', () => {
      selectedMode = m.mode;
      applyMode();
    });
    modeButtons.push(btn);
    segmented.append(btn);
  }
  if (!isHold) card.append(segmented, modeHint);

  const targetReps = stepper('Target reps', challengeTarget || lastSetup.target, {
    min: 0,
    max: 500,
    step: 5,
    zeroLabel: 'No target',
  });
  const setsCount = stepper('Sets', lastSetup.sets, { min: 1, max: 20, step: 1 });
  const setsReps = stepper('Reps per set', lastSetup.reps, { min: 1, max: 200, step: 1 });
  const restSec = stepper('Rest between sets', lastSetup.rest, {
    min: 0,
    max: 600,
    step: 15,
    unit: 's',
  });
  const amrapMin = stepper('Time limit', lastSetup.minutes, {
    min: 1,
    max: 60,
    step: 1,
    unit: 'min',
  });

  const freeGroup = group([targetReps.row]);
  const setsGroup = group([setsCount.row, setsReps.row, restSec.row]);
  const amrapGroup = group([amrapMin.row]);
  const holdTime = stepper('Hold time', challengeTarget || suggested, {
    min: 5,
    max: 300,
    step: 5,
    unit: 's',
  });
  if (isHold)
    card.append(
      holdTime.row,
      el('p', { class: 'setup-card__hint' }, [
        'Manual timer. Forma cannot verify your posture or a continuous hold. Stop whenever you need to.',
      ]),
    );
  else card.append(freeGroup, setsGroup, amrapGroup);

  const applyMode = (): void => {
    for (const b of modeButtons)
      b.setAttribute('aria-pressed', String(b.dataset.mode === selectedMode));
    modeHint.textContent = STARTABLE.find((m) => m.mode === selectedMode)?.hint ?? '';
    freeGroup.hidden = selectedMode !== 'free';
    setsGroup.hidden = selectedMode !== 'sets';
    amrapGroup.hidden = selectedMode !== 'amrap';
  };
  applyMode();

  const profile = getDetectionProfile(exercise.id);
  const needsMotion =
    !isHold &&
    getState().sensorCounting &&
    !!profile &&
    MOTION_SENSORS.has(profile.sensor) &&
    motionSupported();
  card.append(
    el('p', { class: 'setup-card__note' }, [
      icon('info', 16),
      el('span', {}, [
        isHold
          ? 'Position your phone where you can see the timer, then get into position safely.'
          : needsMotion
            ? 'Motion counting estimates completed cycles based on phone position. Hold your starting pose until Ready; use manual counting if the mount or movement is not detected.'
            : 'Count reps manually during the workout.',
      ]),
    ]),
  );
  card.append(
    el('p', { class: 'setup-card__hint' }, [
      'Start small. Warm up first, breathe normally, and leave a few comfortable reps in reserve. Stop if you feel pain or unwell.',
    ]),
  );
  view.append(card);

  // Phone placement (so the sensor can actually see the movement).
  const placement = getPlacement(exercise.placement);
  if (placement && needsMotion) {
    const steps = el('ul', { class: 'howto placement-steps' });
    for (const step of placement.steps) steps.append(el('li', {}, [step]));
    view.append(
      el('div', { class: 'card' }, [
        el('div', { class: 'card-head' }, [
          el('span', { class: 'card-head__icon' }, [icon('phone', 18)]),
          el('h2', { class: 'card-head__title' }, [placement.title]),
        ]),
        steps,
        ...(placement.recommendedDistance
          ? [
              el('p', { class: 'exercise-item__meta' }, [
                `Distance: ${placement.recommendedDistance}`,
              ]),
            ]
          : []),
      ]),
    );
  }

  // Sticky start bar — always reachable, sits above the bottom nav.
  const start = el('button', { class: 'btn btn--primary btn--lg', type: 'button' }, [
    icon('play', 18, 'icon icon--fill'),
    el('span', {}, ['Start workout']),
  ]) as HTMLButtonElement;
  view.append(el('div', { class: 'sticky-cta' }, [start]));

  start.addEventListener('click', async () => {
    if (start.disabled) return;
    if (!isHold)
      Object.assign(lastSetup, {
        mode: selectedMode,
        target: targetReps.value(),
        sets: setsCount.value(),
        reps: setsReps.value(),
        rest: restSec.value(),
        minutes: amrapMin.value(),
      });

    const launch: WorkoutLaunch = { mode: selectedMode, exerciseId: exercise.id };
    if (isHold) {
      launch.holdSeconds = holdTime.value();
    } else if (selectedMode === 'free') {
      const t = targetReps.value();
      launch.free = t > 0 ? { targetReps: t } : {};
    } else if (selectedMode === 'sets') {
      launch.sets = {
        sets: Math.max(1, setsCount.value() || 3),
        reps: Math.max(1, setsReps.value() || 12),
        restMs: Math.max(0, restSec.value()) * 1000,
      };
    } else if (selectedMode === 'amrap') {
      launch.amrap = { durationMs: Math.max(1, amrapMin.value() || 5) * 60000 };
    }

    // Request motion permission NOW, inside the user gesture (required on iOS 13+).
    if (needsMotion && getState().sensorCounting) {
      start.disabled = true;
      start.replaceChildren(el('span', {}, ['Waiting for motion access…']));
      launch.motionPermission = await requestMotionPermission();
    }

    if (!view.isConnected) return;
    setPendingLaunch(launch);
    window.location.hash = '#/active-workout';
  });

  outlet.append(view);
}

export function backLink(href: string, label: string): HTMLElement {
  return el('a', { class: 'back-link', href }, [icon('chevronLeft', 18), el('span', {}, [label])]);
}

function group(children: HTMLElement[]): HTMLElement {
  return el('div', { class: 'form-group' }, children);
}

interface StepperOpts {
  min: number;
  max: number;
  step: number;
  unit?: string;
  zeroLabel?: string;
}

/** − [value] + control. The number stays directly editable for quick typing. */
function stepper(
  label: string,
  initial: number,
  opts: StepperOpts,
): { row: HTMLElement; value: () => number } {
  const fid = `x-${label.toLowerCase().replace(/[^a-z]+/g, '-')}`;
  const input = el('input', {
    type: 'number',
    inputmode: 'numeric',
    min: String(opts.min),
    max: String(opts.max),
    step: '1',
    id: fid,
    class: 'stepper__input',
  }) as HTMLInputElement;
  input.value = String(Math.min(opts.max, Math.max(opts.min, initial)));

  const read = (): number => {
    const n = Math.round(Number(input.value));
    return Number.isFinite(n) ? Math.min(opts.max, Math.max(opts.min, n)) : opts.min;
  };

  const suffix = el('span', { class: 'stepper__unit', 'aria-hidden': 'true' });
  const sync = (): void => {
    const v = read();
    suffix.textContent = v === 0 && opts.zeroLabel ? opts.zeroLabel : (opts.unit ?? '');
    dec.disabled = v <= opts.min;
    inc.disabled = v >= opts.max;
  };

  const bump = (dir: 1 | -1): void => {
    const v = read();
    // Snap to the step grid so +5 from 12 goes to 15, not 17.
    const next =
      dir > 0
        ? Math.floor(v / opts.step) * opts.step + opts.step
        : Math.ceil(v / opts.step) * opts.step - opts.step;
    input.value = String(Math.min(opts.max, Math.max(opts.min, next)));
    sync();
  };

  const dec = el(
    'button',
    { class: 'stepper__btn', type: 'button', 'aria-label': `Decrease ${label.toLowerCase()}` },
    [icon('minus', 18)],
  ) as HTMLButtonElement;
  const inc = el(
    'button',
    { class: 'stepper__btn', type: 'button', 'aria-label': `Increase ${label.toLowerCase()}` },
    [icon('plus', 18)],
  ) as HTMLButtonElement;
  dec.addEventListener('click', () => bump(-1));
  inc.addEventListener('click', () => bump(1));
  input.addEventListener('input', sync);
  input.addEventListener('change', () => {
    input.value = String(read());
    sync();
  });
  input.addEventListener('focus', () => input.select());

  const control = el('div', { class: 'stepper' }, [
    dec,
    el('div', { class: 'stepper__value' }, [input, suffix]),
    inc,
  ]);
  sync();

  return {
    row: el('div', { class: 'field field--stepper' }, [
      el('label', { for: fid }, [label]),
      control,
    ]),
    value: read,
  };
}
