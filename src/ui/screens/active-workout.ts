import { setPendingLaunch, takePendingLaunch } from '../../app/workout-context';
import { setState } from '../../app/state';
import { createEngine, type WorkoutLaunch } from '../../services/workout-factory';
import { ActiveWorkout } from '../../services/active-workout';
import { WorkoutWakeLock } from '../../services/workout-wake-lock';
import { getSensorManager } from '../../sensors/SensorManager';
import { getDetectionProfile } from '../../domain/exercise/detection-profiles';
import { getExerciseById } from '../../domain/exercise/definitions';
import { ACHIEVEMENTS } from '../../domain/progression/achievements';
import { levelProgress } from '../../domain/progression/xp';
import type { WorkoutResult, WorkoutSnapshot } from '../../domain/workout/types';
import { saveWorkout } from '../../data/workouts';
import { recordWorkout, type WorkoutOutcome } from '../../services/progression-service';
import { VoiceCoach } from '../../services/voice-coach';
import { COACH } from '../../domain/coach/messages';
import { getAllSettings } from '../../data/settings';
import { icon, type IconName } from '../icons';
import { MODE_LABEL, clock, prLabel, statTile } from '../format';
import { el, screen } from '../dom';

export async function renderActiveWorkout(outlet: HTMLElement): Promise<void> {
  const launch = takePendingLaunch();
  if (!launch) {
    window.location.hash = '#/workout';
    return;
  }

  const settings = await getAllSettings();
  if (!outlet.isConnected) return;
  const isHold = launch.holdSeconds !== undefined;
  setState({ activeWorkout: true });

  // touch-action: manipulation prevents accidental double-tap zoom while preserving pinch zoom.
  const coach = new VoiceCoach(settings.voiceCoach);

  const engine = createEngine(launch);
  const session = new ActiveWorkout(engine, launch.exerciseId);
  const exercise = getExerciseById(launch.exerciseId);
  const exerciseName = exercise?.name ?? launch.exerciseId;

  const view = el('section', { class: 'workout', 'aria-label': 'Active workout' });

  // Top bar: what you're doing + elapsed time.
  const elapsed = el('span', { class: 'workout__clock', 'aria-label': 'Elapsed time' }, ['0:00']);
  view.append(
    el('div', { class: 'workout__top' }, [
      el('div', {}, [
        el('h1', { class: 'workout__exercise' }, [exerciseName]),
        el('div', { class: 'workout__mode' }, [isHold ? 'Timed hold' : MODE_LABEL[launch.mode]]),
      ]),
      el('div', { class: 'workout__timer' }, [icon('clock', 16), elapsed]),
    ]),
  );

  // Stage: the rep count dominates and stays vertically centered.
  const stage = el('div', { class: 'workout__stage' });
  const detail = el('div', { class: 'workout__detail' }, ['']);
  const big = el(
    'div',
    { class: 'rep-count', 'aria-live': isHold ? 'off' : 'polite', 'aria-atomic': 'true' },
    ['0'],
  );
  const label = el('div', { class: 'rep-count__label' }, [isHold ? 'seconds' : 'reps']);
  const meter = el('div', { class: 'workout__meter', 'aria-hidden': 'true' }, [
    el('div', { class: 'workout__meter-fill' }),
  ]);
  const meterFill = meter.firstElementChild as HTMLElement;
  stage.append(detail, big, label, meter);
  view.append(stage);

  const hint = el('div', { class: 'workout__hint' });
  const setHint = (iconName: IconName, text: string): void =>
    hint.replaceChildren(icon(iconName, 16), el('span', {}, [text]));

  // Touch counting is enabled only in explicit manual mode; accidental sensor-mode taps do nothing.
  if (settings.tapToCount && !isHold) {
    const tap = (): void => {
      if (!ready) return;
      if (motionCounting) return;
      session.simulateRep();
      stage.classList.remove('is-tapped');
      void stage.offsetWidth; // restart the tap pulse
      stage.classList.add('is-tapped');
    };
    stage.addEventListener('click', tap);
    stage.addEventListener('keydown', (e) => {
      if (!motionCounting && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        tap();
      }
    });
    setHint('hand', 'Tap anywhere here to count a rep');
    stage.append(hint);
  }

  // Lower third: session controls. Rest controls only appear while resting.
  const controls = el('div', { class: 'workout__controls' });
  const restControls = el('div', { class: 'workout__rest-controls' });
  const skip = el('button', { class: 'btn', type: 'button' }, ['Skip rest']);
  const add30 = el('button', { class: 'btn', type: 'button' }, ['+30 s']);
  const finish = el('button', { class: 'btn btn--finish', type: 'button' }, [
    icon('flag', 18),
    el('span', {}, ['Finish']),
  ]);
  skip.addEventListener('click', () => session.skipRest());
  add30.addEventListener('click', () => session.addRest(30000));
  let ready = false;
  finish.addEventListener('click', () => {
    if (ready) session.finish();
    else {
      cleanup();
      window.location.hash = `#/exercise/${launch.exerciseId}`;
    }
  });
  restControls.append(skip, add30);
  restControls.hidden = true;
  const manualSwitch = el('button', { class: 'btn btn--ghost', type: 'button' }, [
    'Switch to manual',
  ]);
  manualSwitch.hidden = true;
  manualSwitch.disabled = true;
  manualSwitch.addEventListener('click', () => {
    if (ready) {
      switchToManual();
      if (settings.tapToCount) stage.focus();
      else stage.querySelector<HTMLButtonElement>('button')?.focus();
    }
  });
  const wakeNotice = el('p', { class: 'workout__note', role: 'status' }, [
    'Keep the screen on during your hold.',
  ]);
  wakeNotice.hidden = true;
  const wakeLock = new WorkoutWakeLock((held) => {
    wakeNotice.hidden = !isHold || held;
    wakeNotice.textContent = 'Keep the screen on to avoid interrupting your hold.';
  });
  controls.append(restControls, manualSwitch, wakeNotice, finish);
  view.append(controls);

  // Decide whether the sensor can actually drive this workout: the API must exist AND motion
  // permission must be granted. Feature-detection alone isn't enough (spec §8/§53).
  const profile = getDetectionProfile(launch.exerciseId);
  const sensorAvailable = profile
    ? (getSensorManager().getAdapter(profile.sensor)?.isAvailable() ?? false)
    : false;
  const permission = launch.motionPermission ?? 'granted';
  const sensorUsable =
    !isHold && sensorAvailable && permission === 'granted' && settings.sensorCounting;
  let motionCounting = sensorUsable;
  const setInputMode = (): void => {
    if (isHold) return;
    const mode = motionCounting ? 'Estimated motion reps' : 'Manual reps';
    view.querySelector('.workout__mode')!.textContent = `${MODE_LABEL[launch.mode]} · ${mode}`;
    manualSwitch.hidden = !motionCounting;
    manualSwitch.disabled = !ready || !motionCounting;
    if (!motionCounting && !settings.tapToCount) hint.remove();
    if (motionCounting && !settings.tapToCount) {
      if (!hint.isConnected) stage.append(hint);
      setHint(
        'hand',
        session.sensorReady
          ? 'Motion counting is on. Complete the whole movement.'
          : 'Hold still in the starting position until ready.',
      );
    }
    if (settings.tapToCount) {
      stage.classList.toggle('tappable', !motionCounting);
      if (motionCounting) {
        stage.removeAttribute('role');
        stage.removeAttribute('tabindex');
        stage.removeAttribute('aria-label');
        setHint(
          'hand',
          session.sensorReady
            ? 'Motion counting is on. Complete the whole movement.'
            : 'Hold still in the starting position until ready.',
        );
      } else {
        stage.setAttribute('role', 'button');
        stage.setAttribute('tabindex', '0');
        stage.setAttribute('aria-label', 'Tap anywhere to count a rep');
        setHint('hand', 'Tap anywhere here to count a rep');
      }
    }
  };
  const switchToManual = (): void => {
    if (!motionCounting) return;
    motionCounting = false;
    session.disableSensor();
    setInputMode();
    if (!settings.tapToCount) addManualControl('Manual counting is on. Add reps with the button.');
  };

  // Idempotent manual-rep fallback. Only needed when tap-to-count is OFF and the sensor can't
  // drive the workout — otherwise tapping already guarantees the workout is never a dead end.
  let manualAdded = false;
  const manualNote = el('p', { class: 'workout__note', role: 'status' });
  const addManualControl = (note: string): void => {
    if (manualAdded || settings.tapToCount) return;
    manualAdded = true;
    const simulate = el('button', { class: 'btn btn--primary btn--lg', type: 'button' }, [
      icon('plus', 20),
      el('span', {}, ['Add rep']),
    ]);
    simulate.addEventListener('click', () => {
      if (motionCounting) switchToManual();
      if (ready) session.simulateRep();
    });
    manualNote.textContent = note;
    stage.append(manualNote, simulate);
  };

  if (!sensorUsable && !settings.tapToCount && !isHold) {
    addManualControl(
      exercise?.detectionProfile === null
        ? 'This exercise is counted manually. Add reps with the button.'
        : permission === 'denied'
          ? 'Motion access is off, so add reps with the button. You can allow motion in your browser settings.'
          : !sensorAvailable
            ? 'This device has no motion sensor Forma can use. Add reps with the button.'
            : !settings.sensorCounting
              ? 'Motion counting is disabled. Add reps with the button.'
              : 'The motion sensor isn’t ready. Add reps with the button.',
    );
  }

  if (isHold) {
    setHint('clock', 'Manual timer — stop whenever you need to.');
    stage.append(hint);
  } else {
    setInputMode();
  }
  outlet.append(view);

  // Progress toward the current goal (target reps, set reps, rest, or time box).
  const progressFor = (s: WorkoutSnapshot, elapsedMs: number): number | null => {
    if (isHold && launch.holdSeconds) return s.primaryValue / launch.holdSeconds;
    if (s.phase === 'RESTING' && s.restRemainingMs !== undefined && launch.sets?.restMs) {
      return s.restRemainingMs / launch.sets.restMs;
    }
    if (launch.mode === 'free' && launch.free?.targetReps)
      return s.primaryValue / launch.free.targetReps;
    if (launch.mode === 'sets' && launch.sets) return s.primaryValue / launch.sets.reps;
    if (launch.mode === 'amrap' && launch.amrap) return elapsedMs / launch.amrap.durationMs;
    return null;
  };

  // Coaching: announce phase transitions + subtle per-rep haptics/cues (spec §24, kept sparse).
  let startedAt = 0;
  let lastSecond = -1;
  let prevPhase = '';
  let prevValue = 0;
  let wasSensorReady = false;
  const paint = (s: WorkoutSnapshot): void => {
    const resting = s.phase === 'RESTING';
    // Reps may be announced, but time ticks and rest countdowns must not flood assistive tech.
    big.setAttribute('aria-live', isHold || resting ? 'off' : 'polite');
    const value = resting && s.primaryValue >= 60 ? clock(s.primaryValue) : String(s.primaryValue);
    if (big.textContent !== value) big.textContent = value;
    label.textContent = resting ? 'rest' : s.primaryLabel;
    detail.textContent = s.detail ?? '';
    view.dataset.phase = s.phase;
    restControls.hidden = !resting;

    const elapsedMs = startedAt ? performance.now() - startedAt : 0;
    const second = Math.floor(elapsedMs / 1000);
    if (second !== lastSecond) {
      lastSecond = second;
      elapsed.textContent = clock(second);
    }

    const p = progressFor(s, elapsedMs);
    meter.hidden = p === null;
    if (p !== null) meterFill.style.transform = `scaleX(${Math.max(0, Math.min(1, p))})`;

    if (motionCounting && !resting && wasSensorReady !== session.sensorReady) {
      wasSensorReady = session.sensorReady;
      setInputMode();
      if (wasSensorReady) {
        coach.beep();
        coach.speak('Ready. Go');
      }
    }
    if (resting && motionCounting) wasSensorReady = false;
    if (!isHold && (settings.tapToCount || motionCounting) && prevPhase !== s.phase) {
      if (resting) setHint('clock', 'Rest. The next set starts automatically.');
      else setInputMode();
    }

    if (prevPhase && s.phase !== prevPhase) {
      if (resting) {
        coach.speak(`${COACH.setComplete()}. ${COACH.rest()}`);
        coach.vibrate([120, 60, 120]);
      } else if (prevPhase === 'RESTING' && s.phase === 'ACTIVE_SET') {
        if (!motionCounting) coach.speak(COACH.go());
        else coach.speak('Hold your starting position');
      }
    }
    if (!isHold && s.phase !== 'RESTING' && s.primaryValue > prevValue) {
      coach.beep();
      coach.vibrate(30);
      bump(big);
    }
    prevPhase = s.phase;
    prevValue = s.primaryValue;
  };
  session.onUpdate(paint);
  session.onFinish(() => {
    coach.speak(COACH.finished());
    coach.vibrate([200, 80, 200]);
    void showResults().catch(() => {
      if (outlet.isConnected)
        outlet.replaceChildren(
          screen(
            'Could not save workout',
            'Your session could not be saved. Check device storage before trying again.',
          ),
        );
    });
  });

  // Lifecycle: release sensors and restore app navigation. Runs once, on finish or when leaving.
  let cleanedUp = false;
  let interrupted = false;
  const cleanup = (): void => {
    if (cleanedUp) return;
    cleanedUp = true;
    session.stop();
    wakeLock.stop();
    setState({ activeWorkout: false });
    window.removeEventListener('hashchange', onLeave);
    document.removeEventListener('visibilitychange', onVisibility);
  };
  const onLeave = (): void => {
    if (!view.isConnected) cleanup();
  };
  const onVisibility = (): void => {
    wakeLock.syncVisibility();
    if (!isHold) session.suspendMotion(document.hidden);
    if (!isHold || !document.hidden) return;
    if (ready) {
      interrupted = true;
      session.finish();
      wakeLock.stop();
    } else {
      cleanup();
      window.location.hash = `#/exercise/${launch.exerciseId}`;
    }
  };
  window.addEventListener('hashchange', onLeave);
  document.addEventListener('visibilitychange', onVisibility);

  const showResults = async (): Promise<void> => {
    cleanup();
    const res = session.result();
    if (!outlet.isConnected) return;

    // Nothing counted → nothing to save. Don't pollute history or streaks with empty sessions.
    if (isHold ? res.durationMs < 1000 : res.totalReps === 0) {
      outlet.replaceChildren(
        isHold
          ? holdResults(exerciseName, launch, 0, false, interrupted)
          : emptyResults(exerciseName, launch),
      );
      return;
    }

    await saveWorkout({
      id: `w_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      date: Date.now(),
      mode: res.mode,
      exercises: [{ exerciseId: launch.exerciseId, reps: res.totalReps }],
      totalReps: res.totalReps,
      durationSec: isHold ? Math.floor(res.durationMs / 1000) : Math.round(res.durationMs / 1000),
      xpEarned: 0,
    });
    if (isHold) {
      if (outlet.isConnected)
        outlet.replaceChildren(
          holdResults(exerciseName, launch, Math.floor(res.durationMs / 1000), true, interrupted),
        );
      return;
    }
    const outcome = await recordWorkout(res, launch.exerciseId);
    if (outlet.isConnected) outlet.replaceChildren(resultsView(exerciseName, launch, res, outcome));
  };

  wakeLock.start();

  // No-Touch mode: on a real sensor-driven workout, run a hands-free 3-2-1 countdown before
  // starting. In manual mode (no sensor/permission) start immediately so controls are usable.
  if (sensorUsable || isHold) {
    finish.textContent = 'Cancel';
    await runCountdown(
      big,
      label,
      detail,
      meter,
      coach,
      () => view.isConnected && !cleanedUp,
      sensorUsable ? 'Hold still in the starting position' : COACH.start(),
    );
    if (!view.isConnected || cleanedUp) return;
    finish.replaceChildren(icon('flag', 18), el('span', {}, ['Finish']));
  }
  ready = true;
  setInputMode();
  startedAt = performance.now();
  void session.start(sensorUsable);

  // Watchdog: if the sensor was supposed to drive the workout but no samples arrive, the feed is
  // dead (no real hardware, blocked by a non-secure context, etc.) — reveal manual reps.
  if (sensorUsable) {
    window.setTimeout(() => {
      if (view.isConnected && motionCounting && session.sampleCount === 0) {
        switchToManual();
        if (settings.tapToCount)
          setHint('hand', 'No sensor samples. Tap anywhere here to count a rep.');
        else manualNote.textContent = 'No sensor samples. Add reps with the button.';
      }
    }, 4000);
    window.setTimeout(() => {
      if (
        view.isConnected &&
        motionCounting &&
        !session.sensorCalibratedOnce &&
        session.sampleCount > 0
      ) {
        switchToManual();
        if (settings.tapToCount)
          setHint('hand', 'Starting position not detected. Tap to count manually.');
        else manualNote.textContent = 'Starting position not detected. Add reps manually.';
      }
    }, 8000);
  }
}

function holdResults(
  name: string,
  launch: WorkoutLaunch,
  seconds: number,
  saved: boolean,
  interrupted = false,
): HTMLElement {
  const result = screen(
    interrupted ? 'Hold interrupted' : saved ? 'Hold complete' : 'No hold recorded',
    name,
  );
  result.append(
    el('p', { class: 'sr-only', role: 'status' }, [
      `${interrupted ? 'Hold interrupted' : saved ? 'Hold complete' : 'No hold recorded'}. ${seconds} seconds.`,
    ]),
  );
  result.append(
    el('div', { class: 'card' }, [
      statTile(clock(seconds), 'Timed hold', 'accent'),
      ...(interrupted
        ? [
            el('p', { class: 'disclaimer' }, [
              'The screen locked or the app was hidden. Only time before the interruption counts.',
            ]),
          ]
        : []),
      el('p', { class: 'disclaimer' }, [
        saved
          ? 'Time recorded in your history. This was a manual timer, not a verified posture measurement.'
          : 'Hold for at least one second to record a session.',
      ]),
    ]),
    el('div', { class: 'results__actions' }, [
      el('a', { class: 'btn btn--primary btn--lg', href: '#/home' }, ['Done']),
      goAgain(launch),
    ]),
  );
  return result;
}

function resultsView(
  name: string,
  launch: WorkoutLaunch,
  res: WorkoutResult,
  outcome: WorkoutOutcome,
): HTMLElement {
  const results = screen('Workout complete', `${name}, ${MODE_LABEL[res.mode].toLowerCase()}`);
  results.classList.add('results');

  results.append(
    el('div', { class: 'stat-tiles stat-tiles--3' }, [
      statTile(String(res.totalReps), res.totalReps === 1 ? 'rep' : 'reps', 'accent'),
      statTile(clock(res.durationMs / 1000), 'time'),
      statTile(`+${outcome.xpEarned}`, 'XP'),
    ]),
  );

  // Level progress after this workout.
  const lp = levelProgress(outcome.totalXp);
  const pct = lp.xpForNextLevel > 0 ? Math.round((lp.xpIntoLevel / lp.xpForNextLevel) * 100) : 0;
  results.append(
    el('div', { class: 'card level-card' }, [
      el('div', { class: 'level-card__row' }, [
        el('span', { class: 'level-card__level' }, [`Level ${outcome.level}`]),
        el('span', { class: 'level-card__xp' }, [`${lp.xpIntoLevel} / ${lp.xpForNextLevel} XP`]),
      ]),
      el(
        'div',
        {
          class: 'bar',
          role: 'progressbar',
          'aria-valuemin': '0',
          'aria-valuemax': '100',
          'aria-valuenow': String(pct),
          'aria-label': 'Progress to next level',
        },
        [el('div', { class: 'bar__fill', style: `--p:${pct / 100}` })],
      ),
    ]),
  );

  const wins: HTMLElement[] = [];
  if (outcome.leveledUp) wins.push(win('star', `Level up! You’re now level ${outcome.level}.`));
  if (outcome.newPRs.length > 0) {
    const metric = outcome.newPRs.includes('maxReps') ? 'maxReps' : outcome.newPRs[0];
    wins.push(
      win('trophy', `New personal best: ${prLabel(metric).toLowerCase()} (${res.totalReps}).`),
    );
  }
  for (const id of outcome.newAchievements) {
    const def = ACHIEVEMENTS.find((a) => a.id === id);
    wins.push(win('star', `Achievement unlocked: ${def?.name ?? id}`));
  }
  if (outcome.streak > 1)
    wins.push(win('flame', `${outcome.streak}-day streak. Keep it going tomorrow.`));
  wins.forEach((item, i) => item.style.setProperty('--i', String(i)));
  if (wins.length > 0) results.append(el('ul', { class: 'wins' }, wins));

  results.append(
    el('div', { class: 'results__actions' }, [
      el('a', { class: 'btn btn--primary btn--lg', href: '#/home' }, ['Done']),
      goAgain(launch),
    ]),
  );
  return results;
}

function emptyResults(name: string, launch: WorkoutLaunch): HTMLElement {
  const results = screen('No reps counted', name);
  results.classList.add('results');
  results.append(
    el('div', { class: 'card empty-state' }, [
      el('p', { class: 'empty-state__text' }, [
        'This session wasn’t saved because no reps were counted. Check the phone placement, or tap the screen to count each rep.',
      ]),
    ]),
    el('div', { class: 'results__actions' }, [
      goAgain(launch, 'Try again'),
      el('a', { class: 'btn btn--ghost btn--lg', href: `#/exercise/${launch.exerciseId}` }, [
        'Change setup',
      ]),
    ]),
  );
  return results;
}

/** Re-runs the exact same workout (fresh session, same settings). */
function goAgain(launch: WorkoutLaunch, label = 'Go again'): HTMLElement {
  const btn = el('button', { class: 'btn btn--lg', type: 'button' }, [
    icon('rotate', 18),
    el('span', {}, [label]),
  ]);
  btn.addEventListener('click', () => {
    setPendingLaunch({ ...launch });
    // Same route → change the query so the router re-renders a fresh session.
    window.location.hash = `#/active-workout?run=${Date.now()}`;
  });
  return btn;
}

function win(iconName: IconName, text: string): HTMLElement {
  return el('li', { class: 'win' }, [
    el('span', { class: 'win__icon' }, [icon(iconName, 18)]),
    el('span', {}, [text]),
  ]);
}

async function runCountdown(
  big: HTMLElement,
  label: HTMLElement,
  detail: HTMLElement,
  meter: HTMLElement,
  coach: VoiceCoach,
  stillActive: () => boolean,
  startMessage = COACH.start(),
): Promise<void> {
  label.textContent = 'get ready';
  detail.textContent = '';
  meter.hidden = true;
  coach.speak(COACH.getReady());
  for (let n = 3; n >= 1; n--) {
    if (!stillActive()) return;
    big.textContent = String(n);
    bump(big);
    coach.beep(660, 100);
    coach.vibrate(40);
    await delay(700);
  }
  if (!stillActive()) return;
  big.textContent = '0';
  label.textContent = '';
  coach.speak(startMessage);
}

/** Restart the short count animation, even when the previous one is still running. */
function bump(node: HTMLElement): void {
  node.classList.remove('is-bump');
  void node.offsetWidth;
  node.classList.add('is-bump');
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
