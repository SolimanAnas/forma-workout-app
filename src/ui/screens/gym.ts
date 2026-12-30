import { ACCESSORY_POOL, GYM_SPLITS, getGymSplit } from '../../domain/gym/splits';
import type { GymDay, GymSlot, SlotOption } from '../../domain/gym/types';
import { clearGymSelections, loadGymSelections, saveGymSelection } from '../../data/gym-selections';
import { el, screen } from '../dom';
import { icon } from '../icons';
import { toast } from '../components/toast';
import { backLink } from './exercise';

/** Gym tab. `#/gym` lists splits; `#/gym/<splitId>` is the slot-based workout builder. */
export function renderGym(outlet: HTMLElement, splitId?: string): void {
  if (splitId) renderSplitDetail(outlet, splitId);
  else renderSplitList(outlet);
}

// ── Selection state (mirrors persisted store; loaded once at boot via initGymSelections) ──
const selections = new Map<string, string>(); // `${splitId}:${dayId}:${slotId}` → option name
const addedSlots = new Map<string, GymSlot[]>(); // `${splitId}:${dayId}` → user-added slots

/** Hydrate the in-memory selection cache from persistence. Call once during app bootstrap. */
export async function initGymSelections(): Promise<void> {
  const saved = await loadGymSelections();
  for (const [k, v] of Object.entries(saved)) selections.set(k, v);
}

const key = (splitId: string, dayId: string, slotId: string): string =>
  `${splitId}:${dayId}:${slotId}`;

/** Recommended default for a slot (falls back to first option). */
function defaultOption(slot: GymSlot): SlotOption {
  return slot.options.find((o) => o.name === slot.recommendedOption) ?? slot.options[0];
}

/** Saved choice (if still valid) → recommended default → first option. */
function selectedOption(splitId: string, dayId: string, slot: GymSlot): SlotOption {
  const chosen = selections.get(key(splitId, dayId, slot.id));
  return slot.options.find((o) => o.name === chosen) ?? defaultOption(slot);
}

function setSelection(splitId: string, dayId: string, slotId: string, name: string): void {
  const k = key(splitId, dayId, slotId);
  selections.set(k, name);
  void saveGymSelection(k, name).catch(() => {});
}

function daySlots(splitId: string, day: GymDay): GymSlot[] {
  return [...day.slots, ...(addedSlots.get(`${splitId}:${day.id}`) ?? [])];
}

// ── Split list ──
function renderSplitList(outlet: HTMLElement): void {
  const view = screen('Gym', 'Pick a training split, then tailor each day to your equipment.');
  const grid = el('div', { class: 'gym-grid' });
  for (const split of GYM_SPLITS) {
    grid.append(
      el('a', { class: 'card gym-card', href: `#/gym/${split.id}` }, [
        el('div', { class: 'gym-card__head' }, [
          el('span', { class: 'gym-card__badge' }, [split.short]),
          el('span', { class: 'gym-card__name' }, [split.name]),
          el('span', { class: 'gym-card__chevron', 'aria-hidden': 'true' }, [
            icon('chevronRight', 20),
          ]),
        ]),
        el('div', { class: 'exercise-item__meta' }, [split.description]),
        el('div', { class: 'gym-card__level' }, [
          split.level,
          ...(split.id === 'full-body' ? [' · Start here'] : []),
        ]),
        el(
          'div',
          { class: 'gym-card__days' },
          split.days.map((d) => el('span', { class: 'tag' }, [d.name])),
        ),
      ]),
    );
  }
  view.append(grid);
  outlet.append(view);
}

// ── Split detail (builder) ──
function renderSplitDetail(outlet: HTMLElement, splitId: string): void {
  const split = getGymSplit(splitId);
  if (!split) {
    window.location.hash = '#/gym';
    return;
  }

  const view = el('section', { class: 'screen', 'aria-label': split.name });
  view.append(backLink('#/gym', 'All splits'));
  view.append(
    el('div', { class: 'ex-detail__head' }, [
      el('div', { class: 'gym-card__head' }, [
        el('span', { class: 'gym-card__badge' }, [split.short]),
        el('h1', { class: 'ex-hero__name' }, [split.name]),
      ]),
      el('div', { class: 'gym-card__level' }, [split.level]),
      el('p', { class: 'exercise-item__meta gym-detail__desc' }, [split.description]),
      el('p', { class: 'guide-tip' }, [el('strong', {}, ['Example week: ']), split.schedule]),
    ]),
  );

  const tabs = el('div', { class: 'day-tabs', role: 'group', 'aria-label': 'Training day' });
  const container = el('div', { class: 'gym-build' });
  const buttons: HTMLButtonElement[] = [];

  const showDay = (day: GymDay, active: HTMLButtonElement): void => {
    for (const b of buttons) b.setAttribute('aria-pressed', String(b === active));
    renderBuilder(splitId, day, container);
  };
  split.days.forEach((day, i) => {
    const btn = el('button', { class: 'day-tab', type: 'button' }, [day.name]) as HTMLButtonElement;
    btn.setAttribute('aria-pressed', String(i === 0));
    btn.addEventListener('click', () => showDay(day, btn));
    buttons.push(btn);
    tabs.append(btn);
  });

  view.append(tabs, container);
  showDay(split.days[0], buttons[0]);
  outlet.append(view);
}

// ── Builder view ──
function renderBuilder(splitId: string, day: GymDay, container: HTMLElement): void {
  const rerender = (): void => renderBuilder(splitId, day, container);
  container.replaceChildren();
  container.append(
    el('div', { class: 'gym-day__focus' }, [day.focus]),
    el('p', { class: 'gym-session-note' }, [
      'Start at the low end. Use a weight you can control with a few reps left. Rest about 1–3 min between sets (longer if needed); build gradually. Accessories are optional. Extra exercises are session-only.',
    ]),
  );

  // Group slots by category, preserving order.
  const groups = new Map<string, GymSlot[]>();
  for (const s of daySlots(splitId, day)) {
    const list = groups.get(s.category) ?? [];
    list.push(s);
    groups.set(s.category, list);
  }

  for (const [category, slots] of groups) {
    container.append(el('div', { class: 'gym-cat' }, [category]));
    for (const s of slots) container.append(slotCard(splitId, day, s, rerender));
  }

  const addBtn = el('button', { class: 'btn gym-add', type: 'button' }, [
    icon('plus', 18),
    el('span', {}, ['Add exercise']),
  ]);
  addBtn.addEventListener('click', () => {
    const listKey = `${splitId}:${day.id}`;
    const added = addedSlots.get(listKey) ?? [];
    added.push({
      id: `added-${day.id}-${added.length + 1}`,
      category: 'Extra',
      target: 'Accessory',
      sets: '1–2',
      reps: '10–15',
      optional: true,
      options: ACCESSORY_POOL,
    });
    addedSlots.set(listKey, added);
    rerender();
  });

  const resetBtn = el('button', { class: 'btn gym-reset', type: 'button' }, [
    icon('rotate', 16),
    el('span', {}, ['Reset to recommended']),
  ]);
  resetBtn.addEventListener('click', () => {
    const prefix = `${splitId}:${day.id}:`;
    for (const k of [...selections.keys()]) if (k.startsWith(prefix)) selections.delete(k);
    void clearGymSelections(prefix).catch(() => {});
    rerender();
    toast(`${day.name} reset to the recommended exercises`);
  });

  const startBtn = el('button', { class: 'btn btn--primary btn--lg', type: 'button' }, [
    icon('play', 16, 'icon icon--fill'),
    el('span', {}, ['Start workout']),
  ]);
  startBtn.addEventListener('click', () => {
    renderSession(splitId, day, container);
    container.scrollIntoView?.({ block: 'start' });
  });

  container.append(addBtn, resetBtn, el('div', { class: 'sticky-cta' }, [startBtn]));
}

function slotCard(splitId: string, day: GymDay, s: GymSlot, rerender: () => void): HTMLElement {
  const selected = selectedOption(splitId, day.id, s);
  const duplicate = isDuplicateRegion(splitId, day, s, selected.region);

  const indicator = duplicate
    ? el('span', { class: 'slot__flag slot__flag--warn', title: 'Overlaps another slot' }, [
        icon('info', 16),
        el('span', { class: 'sr-only' }, ['Overlaps another slot']),
      ])
    : el('span', { class: 'slot__flag slot__flag--ok', 'aria-hidden': 'true' }, [
        icon('check', 16),
      ]);

  const card = el('div', { class: 'card slot' }, [
    el('div', { class: 'slot__head' }, [
      el('span', { class: 'slot__target' }, [s.target + (s.optional ? ' · Optional' : '')]),
      indicator,
    ]),
    el('div', { class: 'slot__pick' }, [
      el('div', {}, [
        el('div', { class: 'slot__exercise' }, [selected.name]),
        el('div', { class: 'slot__meta' }, [`${selected.region} · ${prescription(s, selected)}`]),
      ]),
    ]),
  ]);

  const changeBtn = el(
    'button',
    {
      class: 'slot__change',
      type: 'button',
      'aria-expanded': 'false',
      'aria-label': `Change ${s.target}`,
    },
    ['Change'],
  );
  card.querySelector('.slot__pick')?.append(changeBtn);
  changeBtn.addEventListener('click', () => {
    const existing = card.querySelector('.slot-picker');
    if (existing) {
      existing.remove();
      changeBtn.setAttribute('aria-expanded', 'false');
      return;
    }
    changeBtn.setAttribute('aria-expanded', 'true');
    card.append(picker(splitId, day, s, rerender));
  });

  if (duplicate) {
    card.append(
      el('div', { class: 'slot__dup-note' }, [
        `Similar focus (${selected.region}). Repeating a movement pattern can be useful; choose based on comfort and overall volume.`,
      ]),
    );
  }
  return card;
}

function prescription(slot: GymSlot, option: SlotOption): string {
  return option.name === 'Plank'
    ? `${slot.sets} × 10–20 s (or less)`
    : `${slot.sets} × ${slot.reps} reps${/Split Squat|Lunge|Dead Bug/.test(option.name) ? ' · alternate sides' : ''}`;
}

function picker(splitId: string, day: GymDay, s: GymSlot, rerender: () => void): HTMLElement {
  const covered = coveredRegions(splitId, day, s);
  const selected = selectedOption(splitId, day.id, s);
  const box = el('div', { class: 'slot-picker' });

  if (covered.size > 0) {
    box.append(
      el('div', { class: 'slot-picker__hint' }, [`Already covering: ${[...covered].join(', ')}`]),
    );
  }

  const sorted = [...s.options].sort(
    (a, b) => (covered.has(a.region) ? 1 : 0) - (covered.has(b.region) ? 1 : 0),
  );
  for (const o of sorted) {
    const isSel = o.name === selected.name;
    const isCov = covered.has(o.region) && !isSel;
    const btn = el(
      'button',
      { class: `opt${isSel ? ' is-sel' : ''}${isCov ? ' is-covered' : ''}`, type: 'button' },
      [
        el('span', { class: 'opt__name' }, [o.name]),
        el('span', { class: 'opt__region' }, [isCov ? `${o.region} · already covered` : o.region]),
      ],
    );
    btn.addEventListener('click', () => {
      setSelection(splitId, day.id, s.id, o.name);
      rerender();
    });
    box.append(btn);
  }
  return box;
}

/** Regions selected in OTHER slots of the same category. */
function coveredRegions(splitId: string, day: GymDay, slot: GymSlot): Set<string> {
  const set = new Set<string>();
  for (const other of daySlots(splitId, day)) {
    if (other.category === slot.category && other.id !== slot.id) {
      set.add(selectedOption(splitId, day.id, other).region);
    }
  }
  return set;
}

function isDuplicateRegion(splitId: string, day: GymDay, slot: GymSlot, region: string): boolean {
  return coveredRegions(splitId, day, slot).has(region);
}

// ── Session view (checklist) ──
function renderSession(splitId: string, day: GymDay, container: HTMLElement): void {
  container.replaceChildren();
  container.append(
    el('p', { class: 'gym-session-note' }, [
      'Gym checklist only. Skip optional work as needed; weights and completed sets are not logged.',
    ]),
  );

  const back = el('button', { class: 'slot__change', type: 'button' }, [
    icon('chevronLeft', 16),
    el('span', {}, ['Edit']),
  ]);
  back.addEventListener('click', () => renderBuilder(splitId, day, container));
  const counter = el('span', { class: 'gym-session__count', 'aria-live': 'polite' }, ['0 done']);
  const fill = el('div', { class: 'bar__fill', style: 'width:0%' });
  container.append(
    el('div', { class: 'gym-session__bar' }, [
      back,
      el('div', { class: 'gym-session__progress' }, [
        counter,
        el('div', { class: 'bar bar--thin' }, [fill]),
      ]),
    ]),
  );

  const groups = new Map<string, GymSlot[]>();
  for (const s of daySlots(splitId, day)) {
    const list = groups.get(s.category) ?? [];
    list.push(s);
    groups.set(s.category, list);
  }

  let total = 0;
  const done = new Set<string>();
  const update = (): void => {
    counter.textContent = `${done.size} of ${total} done`;
    fill.style.width = `${total ? Math.round((done.size / total) * 100) : 0}%`;
  };

  for (const [category, slots] of groups) {
    const card = el('div', { class: 'card' }, [el('div', { class: 'gym-cat' }, [category])]);
    for (const s of slots) {
      total++;
      const selected = selectedOption(splitId, day.id, s);
      const row = el('label', { class: 'gym-check' }, [
        (() => {
          const cb = el('input', { type: 'checkbox', class: 'check' }) as HTMLInputElement;
          cb.addEventListener('change', () => {
            if (cb.checked) done.add(s.id);
            else done.delete(s.id);
            row.classList.toggle('is-done', cb.checked);
            update();
          });
          return cb;
        })(),
        el('div', { class: 'gym-check__body' }, [
          el('div', { class: 'slot__exercise' }, [selected.name]),
          el('div', { class: 'slot__meta' }, [
            prescription(s, selected) + (s.optional ? ' · Optional' : ''),
          ]),
        ]),
      ]);
      card.append(row);
    }
    container.append(card);
  }

  update();
  const finish = el('button', { class: 'btn btn--primary btn--lg', type: 'button' }, [
    icon('flag', 18),
    el('span', {}, ['Finish session']),
  ]);
  finish.addEventListener('click', () => {
    const msg =
      done.size === total
        ? `${day.name} finished. Every exercise done.`
        : `${day.name} finished: ${done.size} of ${total} exercises done.`;
    renderBuilder(splitId, day, container);
    toast(msg);
  });
  container.append(el('div', { class: 'sticky-cta' }, [finish]));
}
