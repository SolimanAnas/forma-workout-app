import {
  addCalendarEvent,
  deleteCalendarEvent,
  eventsByDateInRange,
  eventsForDate,
  listCalendarEvents,
  type CalendarEvent,
} from '../../data/calendar';
import { googleCalendarUrl, toICS } from '../../services/calendar-export';
import { toast } from '../components/toast';
import { icon } from '../icons';
import { cardHead } from '../format';
import { el, screen } from '../dom';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];
const QUICK: { label: string; kind: string }[] = [
  { label: 'Push', kind: 'gym' },
  { label: 'Pull', kind: 'gym' },
  { label: 'Legs', kind: 'gym' },
  { label: 'Upper', kind: 'gym' },
  { label: 'Lower', kind: 'gym' },
  { label: 'Full Body', kind: 'gym' },
  { label: 'Cardio', kind: 'bodyweight' },
  { label: 'Rest', kind: 'rest' },
];

const pad = (n: number): string => String(n).padStart(2, '0');
const isoLocal = (d: Date): string =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export async function renderCalendar(outlet: HTMLElement): Promise<void> {
  const view = screen('Calendar', 'Plan your training week and sync it to your calendar app.');
  const root = el('div', { class: 'cal' });
  view.append(root);
  outlet.append(view);

  const today = new Date();
  let year = today.getFullYear();
  let month = today.getMonth();
  let selected = isoLocal(today);
  let addingKind = 'custom';
  let focusSelectedCell = false;
  let paintSeq = 0;

  const paint = async (): Promise<void> => {
    const seq = ++paintSeq;
    const first = new Date(year, month, 1);
    const gridStart = new Date(year, month, 1 - first.getDay());
    const gridEnd = new Date(gridStart);
    gridEnd.setDate(gridEnd.getDate() + 41);
    const [eventsMap, dayEvents] = await Promise.all([
      eventsByDateInRange(isoLocal(gridStart), isoLocal(gridEnd)),
      eventsForDate(selected),
    ]);

    if (seq !== paintSeq) return;
    root.replaceChildren(
      el('div', { class: 'card cal-month' }, [
        monthHeader(),
        weekdayRow(),
        monthGrid(gridStart, eventsMap),
      ]),
      dayPanel(dayEvents),
      syncBar(),
    );
    if (focusSelectedCell) {
      focusSelectedCell = false;
      root.querySelector<HTMLElement>('.cal-cell.is-selected')?.focus();
    }
  };

  // ── Month header ──
  function monthHeader(): HTMLElement {
    const prev = navBtn('chevronLeft', 'Previous month', () => {
      month--;
      if (month < 0) {
        month = 11;
        year--;
      }
      void paint();
    });
    const next = navBtn('chevronRight', 'Next month', () => {
      month++;
      if (month > 11) {
        month = 0;
        year++;
      }
      void paint();
    });
    const isCurrent =
      year === today.getFullYear() &&
      month === today.getMonth() &&
      selected === isoLocal(new Date());
    const todayBtn = el('button', { class: 'cal-today', type: 'button' }, [
      'Today',
    ]) as HTMLButtonElement;
    todayBtn.disabled = isCurrent;
    todayBtn.addEventListener('click', () => {
      const t = new Date();
      year = t.getFullYear();
      month = t.getMonth();
      selected = isoLocal(t);
      void paint();
    });
    return el('div', { class: 'cal-head' }, [
      el('h2', { class: 'cal-title', 'aria-live': 'polite' }, [`${MONTHS[month]} ${year}`]),
      todayBtn,
      prev,
      next,
    ]);
  }

  function weekdayRow(): HTMLElement {
    return el(
      'div',
      { class: 'cal-week', 'aria-hidden': 'true' },
      WEEKDAYS.map((d) => el('div', { class: 'cal-wd' }, [d.slice(0, 1)])),
    );
  }

  function monthGrid(gridStart: Date, map: Map<string, CalendarEvent[]>): HTMLElement {
    const grid = el('div', {
      class: 'cal-grid',
      role: 'group',
      'aria-label': `${MONTHS[month]} ${year}`,
    });
    const todayStr = isoLocal(new Date());
    for (let i = 0; i < 42; i++) {
      const d = new Date(gridStart);
      d.setDate(d.getDate() + i);
      const ds = isoLocal(d);
      const inMonth = d.getMonth() === month;
      const events = map.get(ds) ?? [];
      const fullDate = d.toLocaleDateString(undefined, {
        weekday: 'long',
        month: 'long',
        day: 'numeric',
      });
      const cell = el(
        'button',
        {
          class: `cal-cell${inMonth ? '' : ' is-out'}${ds === selected ? ' is-selected' : ''}${ds === todayStr ? ' is-today' : ''}`,
          type: 'button',
          'aria-pressed': String(ds === selected),
          'aria-label': `${fullDate}${ds === todayStr ? ', today' : ''}${events.length ? `, ${events.length} planned` : ''}`,
        },
        [
          el('span', { class: 'cal-num' }, [String(d.getDate())]),
          el(
            'span',
            { class: 'cal-dots' },
            events.slice(0, 3).map((e) => el('span', { class: `cal-dot cal-dot--${e.kind}` })),
          ),
        ],
      );
      if (ds === todayStr) cell.setAttribute('aria-current', 'date');
      cell.addEventListener('click', () => {
        selected = ds;
        if (!inMonth) {
          year = d.getFullYear();
          month = d.getMonth();
        }
        void paint();
      });
      // Arrow-key navigation between days.
      cell.addEventListener('keydown', (e) => {
        const delta = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key];
        if (!delta) return;
        e.preventDefault();
        const nd = new Date(d);
        nd.setDate(nd.getDate() + delta);
        selected = isoLocal(nd);
        year = nd.getFullYear();
        month = nd.getMonth();
        focusSelectedCell = true;
        void paint();
      });
      grid.append(cell);
    }
    return grid;
  }

  // ── Day panel ──
  function dayPanel(events: CalendarEvent[]): HTMLElement {
    const d = new Date(`${selected}T00:00:00`);
    const heading = d.toLocaleDateString(undefined, {
      weekday: 'long',
      month: 'short',
      day: 'numeric',
    });
    const panel = el('section', { class: 'card cal-day', 'aria-label': heading }, [
      cardHead(heading, events.length ? `${events.length} planned` : undefined),
    ]);

    if (events.length === 0) {
      panel.append(
        el('p', { class: 'exercise-item__meta cal-day__empty' }, [
          'Nothing planned. Pick a workout below to add it.',
        ]),
      );
    } else {
      const list = el('ul', { class: 'cal-events' });
      for (const e of events) list.append(eventRow(e));
      panel.append(list);
    }
    panel.append(addForm());
    return panel;
  }

  function eventRow(e: CalendarEvent): HTMLElement {
    const gcal = el(
      'a',
      {
        class: 'cal-ev__act',
        href: googleCalendarUrl(e),
        target: '_blank',
        rel: 'noopener noreferrer',
        'aria-label': `Add ${e.title} to Google Calendar`,
        title: 'Add to Google Calendar',
      },
      [icon('calendarPlus', 18)],
    );
    const del = el(
      'button',
      {
        class: 'cal-ev__act cal-ev__act--danger',
        type: 'button',
        'aria-label': `Delete ${e.title}`,
        title: 'Delete',
      },
      [icon('trash', 18)],
    );
    del.addEventListener('click', async () => {
      await deleteCalendarEvent(e.id);
      await paint();
      toast(`Deleted ${e.title}`, {
        action: {
          label: 'Undo',
          onClick: () => {
            void addCalendarEvent({
              date: e.date,
              time: e.time,
              title: e.title,
              kind: e.kind,
              notes: e.notes,
            }).then(paint);
          },
        },
      });
    });
    return el('li', { class: `cal-ev cal-ev--${e.kind}` }, [
      el('span', { class: 'cal-ev__time' }, [e.time || 'Any time']),
      el('div', { class: 'cal-ev__body' }, [
        el('div', { class: 'cal-ev__title' }, [e.title]),
        ...(e.notes ? [el('div', { class: 'cal-ev__notes' }, [e.notes])] : []),
      ]),
      gcal,
      del,
    ]);
  }

  function addForm(): HTMLElement {
    const title = el('input', {
      type: 'text',
      class: 'input',
      placeholder: 'Workout name',
      'aria-label': 'Workout name',
      enterkeyhint: 'done',
    }) as HTMLInputElement;
    const time = el('input', {
      type: 'time',
      class: 'input',
      'aria-label': 'Time (optional)',
    }) as HTMLInputElement;
    const notes = el('input', {
      type: 'text',
      class: 'input',
      placeholder: 'Notes (optional)',
      'aria-label': 'Notes (optional)',
      enterkeyhint: 'done',
    }) as HTMLInputElement;

    const chips = el('div', { class: 'cal-chips', role: 'group', 'aria-label': 'Quick pick' });
    const chipButtons: HTMLButtonElement[] = [];
    for (const q of QUICK) {
      const chip = el('button', { class: 'filter-chip', type: 'button', 'aria-pressed': 'false' }, [
        q.label,
      ]) as HTMLButtonElement;
      chip.addEventListener('click', () => {
        title.value = q.label === 'Rest' ? 'Rest day' : `${q.label} workout`;
        addingKind = q.kind;
        for (const c of chipButtons) c.setAttribute('aria-pressed', String(c === chip));
      });
      chipButtons.push(chip);
      chips.append(chip);
    }
    // Typing a custom name clears the quick pick.
    title.addEventListener('input', () => {
      addingKind = 'custom';
      for (const c of chipButtons) c.setAttribute('aria-pressed', 'false');
    });

    const save = el('button', { class: 'btn btn--primary', type: 'submit' }, [
      icon('plus', 18),
      el('span', {}, ['Add to day']),
    ]);
    const form = el('form', { class: 'cal-add' }, [
      el('p', { class: 'cal-add__label' }, ['Add a workout']),
      chips,
      title,
      el('div', { class: 'cal-add__row' }, [time, notes]),
      save,
    ]);
    form.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      if ((save as HTMLButtonElement).disabled) return;
      const t = title.value.trim();
      if (!t) {
        title.focus();
        title.setAttribute('aria-invalid', 'true');
        toast('Give the workout a name, or pick one above.');
        return;
      }
      (save as HTMLButtonElement).disabled = true;
      try {
        await addCalendarEvent({
          date: selected,
          time: time.value || undefined,
          title: t,
          kind: addingKind,
          notes: notes.value.trim() || undefined,
        });
        addingKind = 'custom';
        await paint();
        toast(`Added ${t}`);
      } catch {
        (save as HTMLButtonElement).disabled = false;
        toast('Could not add the workout. Check device storage and try again.');
      }
    });
    return form;
  }

  // ── Sync bar ──
  function syncBar(): HTMLElement {
    const exportBtn = el('button', { class: 'btn btn--block', type: 'button' }, [
      icon('download', 18),
      el('span', {}, ['Export all as .ics']),
    ]);
    exportBtn.addEventListener('click', async () => {
      const all = await listCalendarEvents();
      if (all.length === 0) {
        toast('Nothing to export yet. Add a workout to a day first.');
        return;
      }
      download('forma-workouts.ics', toICS(all), 'text/calendar');
      toast(`Exported ${all.length} workout${all.length === 1 ? '' : 's'}`);
    });
    return el('div', { class: 'card' }, [
      cardHead('Sync with your calendar'),
      el('p', { class: 'exercise-item__meta cal-sync__text' }, [
        'Use the calendar button on a workout to add it to Google Calendar, or export everything as an .ics file for Google, Apple or Outlook.',
      ]),
      exportBtn,
    ]);
  }

  await paint();
}

function navBtn(
  iconName: 'chevronLeft' | 'chevronRight',
  label: string,
  onClick: () => void,
): HTMLElement {
  const b = el('button', { class: 'icon-btn', type: 'button', 'aria-label': label }, [
    icon(iconName, 20),
  ]);
  b.addEventListener('click', onClick);
  return b;
}

function download(filename: string, content: string, type: string): void {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = el('a', { href: url, download: filename });
  document.body.append(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
