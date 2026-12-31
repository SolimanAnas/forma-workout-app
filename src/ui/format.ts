import type { WorkoutMode } from '../domain/workout/types';
import { el } from './dom';

/** "quadriceps, glutes" → "Quadriceps, glutes" */
export function muscleList(muscles: string[]): string {
  const text = muscles.join(', ');
  return text ? text[0].toUpperCase() + text.slice(1) : '';
}

const DIFFICULTY_WORD = ['Easy', 'Easy', 'Moderate', 'Hard', 'Very hard', 'Elite'];

/** Five-step difficulty meter with an accessible text equivalent. */
export function difficultyMeter(level: number): HTMLElement {
  const n = Math.max(1, Math.min(5, Math.round(level)));
  const word = DIFFICULTY_WORD[n];
  const bars = el('span', { class: 'difficulty__bars', 'aria-hidden': 'true' });
  for (let i = 1; i <= 5; i++) bars.append(el('span', { class: i <= n ? 'is-on' : '' }));
  return el('span', { class: 'difficulty', title: `Difficulty ${n} of 5` }, [
    bars,
    el('span', { class: 'difficulty__word' }, [word]),
    el('span', { class: 'sr-only' }, [`, difficulty ${n} of 5`]),
  ]);
}

export const MODE_LABEL: Record<WorkoutMode, string> = {
  free: 'Free reps',
  sets: 'Sets',
  amrap: 'Timed reps',
  emom: 'EMOM',
  circuit: 'Circuit',
};

/** 75 → "1:15", 3725 → "1:02:05" */
export function clock(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = String(s % 60).padStart(2, '0');
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${sec}` : `${m}:${sec}`;
}

/** "Today", "Yesterday", weekday within the last week, otherwise a short date. */
export function relativeDay(ts: number, now: number = Date.now()): string {
  const startOf = (t: number): number => {
    const d = new Date(t);
    d.setHours(0, 0, 0, 0);
    return d.getTime();
  };
  const days = Math.round((startOf(now) - startOf(ts)) / 86_400_000);
  if (days === 0) return 'Today';
  if (days === 1) return 'Yesterday';
  if (days > 1 && days < 7) return new Date(ts).toLocaleDateString(undefined, { weekday: 'long' });
  return new Date(ts).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

/** Big number + small label tile (scoreboard style). */
export function statTile(
  value: string,
  label: string,
  tone: 'default' | 'accent' | 'amber' = 'default',
): HTMLElement {
  return el('div', { class: `stat-tile stat-tile--${tone}` }, [
    el('div', { class: 'stat-tile__value' }, [value]),
    el('div', { class: 'stat-tile__label' }, [label]),
  ]);
}

/** Section heading inside a card, optionally with a trailing element (link, count). */
export function cardHead(title: string, trailing?: Node | string): HTMLElement {
  return el('div', { class: 'card-head' }, [
    el('h2', { class: 'card-head__title' }, [title]),
    ...(trailing
      ? [
          typeof trailing === 'string'
            ? el('span', { class: 'card-head__meta' }, [trailing])
            : trailing,
        ]
      : []),
  ]);
}

/** Label/value row (settings, records, summaries). */
export function statRow(label: string, value: string): HTMLElement {
  return el('div', { class: 'field' }, [el('span', {}, [label]), el('strong', {}, [value])]);
}

const PR_LABEL: Record<string, string> = {
  maxReps: 'Most reps in a session',
  bestSet: 'Best set',
  mostRepsInTime: 'Most reps in time',
  fastestCompletion: 'Fastest finish',
  bestQuality: 'Best form',
  longestDuration: 'Longest hold',
  highestVolume: 'Session reps',
};

/** Human label for a personal-record metric id. */
export function prLabel(metric: string): string {
  return PR_LABEL[metric] ?? metric;
}
