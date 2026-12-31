import { loadDashboard, type DashboardData } from '../../services/dashboard';
import { getExerciseById } from '../../domain/exercise/definitions';
import { levelRing, streakStrip, weekBars } from '../components/charts';
import { clock, prLabel, relativeDay, MODE_LABEL } from '../format';
import { backLink } from './exercise';
import { el, screen } from '../dom';

export async function renderProgress(outlet: HTMLElement): Promise<void> {
  const data = await loadDashboard();
  const view = screen('Progress', `Level ${data.progress.level} · ${data.streak}-day streak`);

  view.prepend(backLink('#/home', 'Today'));
  view.append(levelCard(data));
  view.append(streakCard(data));
  view.append(weekCard(data));
  view.append(totalsCard(data));
  if (Object.keys(data.muscle).length > 0) view.append(muscleCard(data));
  if (data.prs.length > 0) view.append(prCard(data));
  if (data.perExercise.length > 0) view.append(progressionCard(data));
  view.append(recentCard(data));

  outlet.append(view);
}

function levelCard(d: DashboardData): HTMLElement {
  const pct =
    d.progress.xpForNextLevel > 0 ? d.progress.xpIntoLevel / d.progress.xpForNextLevel : 0;
  return el('div', { class: 'card hero-card' }, [
    levelRing(pct, String(d.progress.level), 'Level'),
    el('div', { class: 'exercise-item__meta hero-card__xp' }, [
      `${d.progress.xpIntoLevel} / ${d.progress.xpForNextLevel} XP to next level · ${d.xp} total`,
    ]),
  ]);
}

function streakCard(d: DashboardData): HTMLElement {
  return el('div', { class: 'card' }, [
    el('div', { class: 'eyebrow' }, ['Streak']),
    streakStrip(
      d.week.map((day) => day.active),
      d.streak,
    ),
  ]);
}

function weekCard(d: DashboardData): HTMLElement {
  const total = d.week.reduce((s, day) => s + day.reps, 0);
  return el('div', { class: 'card' }, [
    el('div', { class: 'eyebrow' }, [`This week · ${total} reps`]),
    weekBars(d.week),
  ]);
}

function totalsCard(d: DashboardData): HTMLElement {
  return el('div', { class: 'card' }, [
    stat('Workouts', String(d.totalWorkouts)),
    stat('Total reps', String(d.totalReps)),
    stat('Today', `${d.today.reps} reps · +${d.today.xp} XP`),
  ]);
}

function muscleCard(d: DashboardData): HTMLElement {
  const max = Math.max(1, ...Object.values(d.muscle));
  const card = el('div', { class: 'card' }, [
    el('div', { class: 'eyebrow' }, ['Estimated muscle activity']),
  ]);
  for (const [muscle, reps] of Object.entries(d.muscle).sort((a, b) => b[1] - a[1])) {
    const bar = el('div', { class: 'bar' }, [
      el('div', { class: 'bar__fill', style: `width:${Math.round((reps / max) * 100)}%` }, []),
    ]);
    card.append(
      el('div', { class: 'muscle-row' }, [
        el('span', { class: 'muscle-row__name' }, [muscle]),
        bar,
        el('span', { class: 'muscle-row__val' }, [String(Math.round(reps))]),
      ]),
    );
  }
  card.append(
    el('div', { class: 'disclaimer' }, [
      'Repetition-based estimate, not a measure of muscle growth, load or effort.',
    ]),
  );
  return card;
}

function prCard(d: DashboardData): HTMLElement {
  const card = el('div', { class: 'card' }, [
    el('div', { class: 'eyebrow' }, ['Personal records']),
  ]);
  for (const pr of d.prs) {
    if (
      pr.metric === 'highestVolume' &&
      d.prs.some(
        (p) => p.exerciseId === pr.exerciseId && p.metric === 'maxReps' && p.value === pr.value,
      )
    )
      continue;
    const name = getExerciseById(pr.exerciseId)?.name ?? pr.exerciseId;
    card.append(stat(`${name} · ${prLabel(pr.metric)}`, String(pr.value)));
  }
  return card;
}

function progressionCard(d: DashboardData): HTMLElement {
  const card = el('div', { class: 'card' }, [
    el('div', { class: 'eyebrow' }, ['Exercise activity levels']),
  ]);
  for (const p of d.perExercise) {
    const ex = getExerciseById(p.exerciseId);
    if (ex?.type === 'duration') continue;
    const name = ex?.name ?? p.exerciseId;
    card.append(stat(name, `Level ${p.level} · activity milestone`));
  }
  card.append(
    el('p', { class: 'disclaimer' }, [
      'Levels celebrate logged activity. They are not exercise prescriptions.',
    ]),
  );
  return card;
}

function recentCard(d: DashboardData): HTMLElement {
  const card = el('div', { class: 'card' }, [el('div', { class: 'eyebrow' }, ['Recent workouts'])]);
  if (d.recent.length === 0) {
    card.append(el('div', { class: 'exercise-item__meta' }, ['No workouts yet — get started!']));
    return card;
  }
  for (const w of d.recent) {
    const entries = (w.exercises as { exerciseId?: string }[]).filter((e) => !!e?.exerciseId);
    const names =
      entries.map((e) => getExerciseById(e.exerciseId!)?.name ?? e.exerciseId).join(', ') ||
      'Workout';
    const hold =
      w.totalReps === 0 &&
      entries.length === 1 &&
      getExerciseById(entries[0].exerciseId!)?.type === 'duration';
    const mode = hold ? 'Timed hold' : (MODE_LABEL[w.mode as keyof typeof MODE_LABEL] ?? w.mode);
    card.append(
      stat(
        `${names} · ${relativeDay(w.date)} · ${mode}`,
        hold ? `${clock(w.durationSec)} hold` : `${w.totalReps} reps`,
      ),
    );
  }
  return card;
}

function stat(label: string, value: string): HTMLElement {
  return el('div', { class: 'field' }, [el('span', {}, [label]), el('strong', {}, [value])]);
}
