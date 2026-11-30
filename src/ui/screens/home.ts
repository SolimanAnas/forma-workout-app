import { loadDashboard, type DashboardData } from '../../services/dashboard';
import { getExerciseById } from '../../domain/exercise/definitions';
import { eventsForDate, type CalendarEvent } from '../../data/calendar';
import { weekBars } from '../components/charts';
import { exerciseEmoji, exerciseImage } from '../exercise-image';
import { icon } from '../icons';
import { MODE_LABEL, cardHead, prLabel, relativeDay, statRow, statTile } from '../format';
import { el, screen } from '../dom';

const pad = (n: number): string => String(n).padStart(2, '0');
const isoLocal = (d: Date): string => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export async function renderHome(outlet: HTMLElement): Promise<void> {
  const now = new Date();
  const [data, planned] = await Promise.all([
    loadDashboard(),
    eventsForDate(isoLocal(now)).catch((): CalendarEvent[] => []),
  ]);
  const dateLine = now.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });
  const view = screen('Today', `${greeting(now)}. ${dateLine}.`);

  view.append(challengeCard(data));
  view.append(statsRow(data));
  view.append(planCard(planned));

  const weekTotal = data.week.reduce((s, day) => s + day.reps, 0);
  view.append(el('div', { class: 'card' }, [cardHead('This week', `${weekTotal} reps`), weekBars(data.week)]));

  view.append(recentCard(data));

  if (data.prs.length > 0) {
    // highestVolume mirrors maxReps for single-exercise sessions; show one of them.
    const prs = data.prs.filter((p) => p.metric !== 'highestVolume');
    const card = el('div', { class: 'card' }, [cardHead('Personal bests')]);
    for (const pr of prs) {
      const name = getExerciseById(pr.exerciseId)?.name ?? pr.exerciseId;
      card.append(statRow(`${name}, ${prLabel(pr.metric).toLowerCase()}`, String(pr.value)));
    }
    view.append(card);
  }

  if (data.perExercise.length > 0) {
    const card = el('div', { class: 'card' }, [cardHead('Exercise levels')]);
    for (const p of data.perExercise) {
      const name = getExerciseById(p.exerciseId)?.name ?? p.exerciseId;
      card.append(statRow(name, `Lv ${p.level}, next ${p.target.sets}×${p.target.reps}`));
    }
    view.append(card);
  }

  if (Object.keys(data.muscle).length > 0) {
    const max = Math.max(1, ...Object.values(data.muscle));
    const card = el('div', { class: 'card' }, [cardHead('Muscle volume')]);
    for (const [muscle, reps] of Object.entries(data.muscle).sort((a, b) => b[1] - a[1])) {
      card.append(
        el('div', { class: 'muscle-row' }, [
          el('span', { class: 'muscle-row__name' }, [muscle]),
          el('div', { class: 'bar' }, [
            el('div', { class: 'bar__fill', style: `width:${Math.round((reps / max) * 100)}%` }),
          ]),
          el('span', { class: 'muscle-row__val' }, [String(Math.round(reps))]),
        ]),
      );
    }
    card.append(el('p', { class: 'disclaimer' }, ['Training guidance, not a physiological measurement.']));
    view.append(card);
  }

  outlet.append(view);
}

function greeting(d: Date): string {
  const h = d.getHours();
  if (h < 5) return 'Late session';
  if (h < 12) return 'Good morning';
  if (h < 18) return 'Good afternoon';
  return 'Good evening';
}

/** The one thing to do now: today's challenge, with real progress and a direct start. */
function challengeCard(data: DashboardData): HTMLElement {
  const c = data.challenge;
  const ex = getExerciseById(c.exerciseId);
  const name = ex?.name ?? c.exerciseId;
  const done = data.todayByExercise[c.exerciseId] ?? 0;
  const complete = c.kind === 'reps' && done >= c.target;

  const img = el('img', {
    class: 'challenge__img',
    src: exerciseImage(c.exerciseId),
    alt: '',
    width: '88',
    height: '88',
    decoding: 'async',
  }) as HTMLImageElement;
  img.addEventListener('error', () => {
    img.replaceWith(el('span', { class: 'challenge__img challenge__img--emoji', 'aria-hidden': 'true' }, [exerciseEmoji(c.exerciseId)]));
  });

  const goal = c.kind === 'duration' ? `Hold ${name.toLowerCase()} for ${c.target} s` : `${c.target} ${name.toLowerCase()}`;
  const card = el('section', { class: `card challenge${complete ? ' is-complete' : ''}`, 'aria-label': "Today's challenge" }, [
    el('div', { class: 'challenge__top' }, [
      el('div', { class: 'challenge__body' }, [
        el('p', { class: 'challenge__kicker' }, [complete ? 'Challenge complete' : "Today's challenge"]),
        el('h2', { class: 'challenge__goal' }, [goal]),
      ]),
      img,
    ]),
  ]);

  if (c.kind === 'reps') {
    const pct = Math.min(100, Math.round((done / c.target) * 100));
    card.append(
      el('div', { class: 'challenge__progress' }, [
        el('div', { class: 'bar', role: 'progressbar', 'aria-label': 'Challenge progress', 'aria-valuemin': '0', 'aria-valuemax': String(c.target), 'aria-valuenow': String(Math.min(done, c.target)) }, [
          el('div', { class: 'bar__fill', style: `width:${pct}%` }),
        ]),
        el('span', { class: 'challenge__count' }, [`${done} / ${c.target}`]),
      ]),
    );
  }

  card.append(
    el('div', { class: 'challenge__actions' }, [
      el('a', { class: 'btn btn--primary', href: `#/exercise/${c.exerciseId}` }, [
        icon('play', 16, 'icon icon--fill'),
        el('span', {}, [complete ? 'Keep going' : done > 0 ? 'Continue challenge' : 'Start challenge']),
      ]),
      el('a', { class: 'btn btn--ghost', href: '#/workout' }, ['All exercises']),
    ]),
  );
  return card;
}

function statsRow(data: DashboardData): HTMLElement {
  const p = data.progress;
  const pct = p.xpForNextLevel > 0 ? Math.round((p.xpIntoLevel / p.xpForNextLevel) * 100) : 0;
  const level = statTile(String(p.level), 'level', 'accent');
  level.append(
    el('div', { class: 'bar bar--thin', role: 'progressbar', 'aria-label': `${p.xpIntoLevel} of ${p.xpForNextLevel} XP to level ${p.level + 1}`, 'aria-valuemin': '0', 'aria-valuemax': '100', 'aria-valuenow': String(pct) }, [
      el('div', { class: 'bar__fill', style: `width:${pct}%` }),
    ]),
  );
  const streak = statTile(String(data.streak), 'day streak', data.streak > 0 ? 'amber' : 'default');
  streak.prepend(el('span', { class: 'stat-tile__icon' }, [icon('flame', 18)]));
  return el('div', { class: 'stat-tiles stat-tiles--3' }, [
    level,
    streak,
    statTile(String(data.today.reps), 'reps today'),
  ]);
}

function planCard(events: CalendarEvent[]): HTMLElement {
  const card = el('div', { class: 'card plan' }, [
    cardHead('Planned today', el('a', { class: 'text-link', href: '#/calendar' }, [events.length ? 'Calendar' : 'Plan your week'])),
  ]);
  if (events.length === 0) {
    card.append(el('p', { class: 'exercise-item__meta' }, ['Nothing scheduled. Add workouts to your calendar to build a routine.']));
    return card;
  }
  const list = el('ul', { class: 'plan__list' });
  for (const e of events) {
    list.append(
      el('li', { class: `plan__item plan__item--${e.kind}` }, [
        el('span', { class: 'plan__time' }, [e.time || 'Any time']),
        el('span', { class: 'plan__title' }, [e.title]),
      ]),
    );
  }
  card.append(list);
  return card;
}

function recentCard(data: DashboardData): HTMLElement {
  const card = el('div', { class: 'card' }, [cardHead('Recent workouts')]);
  if (data.recent.length === 0) {
    card.append(
      el('div', { class: 'empty-inline' }, [
        el('p', { class: 'exercise-item__meta' }, ['Your finished workouts show up here.']),
        el('a', { class: 'text-link', href: '#/workout' }, ['Start your first one']),
      ]),
    );
    return card;
  }
  const list = el('ul', { class: 'recent' });
  for (const w of data.recent) {
    const entries = (w.exercises as { exerciseId?: string }[]).filter((e) => typeof e?.exerciseId === 'string');
    const names = entries.map((e) => getExerciseById(e.exerciseId as string)?.name ?? e.exerciseId).join(', ') || 'Workout';
    const mode = MODE_LABEL[w.mode as keyof typeof MODE_LABEL] ?? w.mode;
    list.append(
      el('li', { class: 'recent__item' }, [
        el('div', { class: 'recent__body' }, [
          el('div', { class: 'recent__name' }, [names]),
          el('div', { class: 'recent__meta' }, [`${relativeDay(w.date)}, ${mode.toLowerCase()}`]),
        ]),
        el('div', { class: 'recent__reps' }, [String(w.totalReps), el('span', {}, [' reps'])]),
      ]),
    );
  }
  card.append(list);
  return card;
}
