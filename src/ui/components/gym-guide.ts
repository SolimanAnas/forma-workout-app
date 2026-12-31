import { ROUTE_CHANGED } from '../../app/router';
import { getHowto } from '../../domain/exercise/howto';
import { GYM_TECHNIQUE } from '../../domain/gym/technique';
import type { SlotOption } from '../../domain/gym/types';
import { demonstrations } from '../demonstrations';
import { el } from '../dom';
import { exerciseImage } from '../exercise-image';
import { GYM_IMAGES } from '../gym-images';
import { icon } from '../icons';
import { demo } from './demo';

/** A view-only action: never modifies a selected exercise, workout or completed checkbox. */
export function gymGuideButton(
  option: SlotOption,
  thumbnail: HTMLElement,
  meta: string,
): HTMLButtonElement {
  const button = el(
    'button',
    {
      type: 'button',
      class: 'gym-guide-trigger',
      'aria-label': 'View guide for ' + option.name,
      'aria-haspopup': 'dialog',
    },
    [
      thumbnail,
      el('span', { class: 'slot__description' }, [
        el('span', { class: 'slot__exercise' }, [option.name]),
        el('span', { class: 'slot__meta' }, [meta]),
        el('span', { class: 'gym-guide-trigger__hint' }, ['View guide ', icon('chevronRight', 12)]),
      ]),
    ],
  );
  button.onclick = () => openGymGuide(button, option, meta);
  return button;
}

/** History owns the guide entry. Back closes it and Forward restores it without another push. */
interface GuideEntry {
  token: string;
  hash: string;
  option: SlotOption;
  meta: string;
}
interface OpenGuide {
  entry: GuideEntry;
  dialog: HTMLDialogElement;
  button?: HTMLButtonElement;
  closing: boolean;
}
let active: OpenGuide | undefined;
let preferred: { token: string; button: HTMLButtonElement } | undefined;
let sequence = 0;
let syncFrame = 0;

function guideEntry(): GuideEntry | undefined {
  const entry = window.history.state?.gymGuide as GuideEntry | undefined;
  return entry &&
    typeof entry.token === 'string' &&
    entry.hash === location.hash &&
    /^#\/gym(?:[/?]|$)/.test(entry.hash) &&
    GYM_IMAGES.has(entry.option?.name) &&
    typeof entry.option.region === 'string' &&
    typeof entry.meta === 'string'
    ? entry
    : undefined;
}

/** Matches --motion-exit in tokens.css. */
const EXIT_MS = 150;

function dismiss(restoreFocus: boolean): void {
  const guide = active;
  if (!guide) return;
  active = undefined;
  if (guide.dialog.open) guide.dialog.close();
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) guide.dialog.remove();
  else {
    // Already closed and unreachable; it stays only long enough for the CSS exit to play.
    guide.dialog.inert = true;
    window.setTimeout(() => guide.dialog.remove(), EXIT_MS);
  }
  if (restoreFocus && guide.entry.hash === location.hash) {
    if (guide.button?.isConnected) guide.button.focus({ preventScroll: true });
    else document.querySelector<HTMLElement>('.route-view h1')?.focus({ preventScroll: true });
  }
}

function syncGuideHistory(): void {
  syncFrame = 0;
  const entry = guideEntry();
  if (preferred && !preferred.button.isConnected) preferred = undefined;
  if (active?.entry.token === entry?.token && active?.dialog.isConnected && active.dialog.open)
    return;
  // A route replacement can detach a dialog before the history traversal has finished.
  dismiss(!entry);
  if (!entry) return;
  const route = document.querySelector<HTMLElement>('.route-view');
  if (!route) return;
  const button =
    preferred?.token === entry.token && preferred.button.isConnected
      ? preferred.button
      : [...route.querySelectorAll<HTMLButtonElement>('.gym-guide-trigger')].find(
          (candidate) =>
            candidate.getAttribute('aria-label') === 'View guide for ' + entry.option.name,
        );
  mountGuide(entry, route, button);
}

function scheduleHistorySync(): void {
  // Popstate can precede hashchange; wait until the router has rendered the destination.
  if (!syncFrame) syncFrame = requestAnimationFrame(syncGuideHistory);
}
window.addEventListener('popstate', scheduleHistorySync);
window.addEventListener(ROUTE_CHANGED, scheduleHistorySync);

function openGymGuide(button: HTMLButtonElement, option: SlotOption, meta: string): void {
  if (!button.isConnected || active) return;
  const route = button.closest<HTMLElement>('.route-view') ?? document.body;
  const entry: GuideEntry = {
    token: Date.now() + ':' + ++sequence,
    hash: location.hash,
    option,
    meta,
  };
  preferred = { token: entry.token, button };
  const state = { ...window.history.state, gymGuide: entry };
  // An existing guide entry (e.g. after a reload) must not produce a second Back step.
  if (guideEntry()) window.history.replaceState(state, '');
  else window.history.pushState(state, '');
  mountGuide(entry, route, button);
}

function mountGuide(entry: GuideEntry, route: HTMLElement, button?: HTMLButtonElement): void {
  const { option, meta } = entry;
  const id = GYM_IMAGES.get(option.name) ?? '';
  const dialog = el('dialog', { class: 'gym-guide', 'aria-label': option.name });
  const close = el(
    'button',
    {
      class: 'gym-guide__close',
      type: 'button',
      'aria-label': 'Close exercise guide',
      autofocus: true,
    },
    [icon('x', 22)],
  );
  const body = el('div', { class: 'gym-guide__body' });
  const frames = demonstrations.has(id);
  dialog.append(
    el('header', { class: 'gym-guide__head' }, [
      el('div', {}, [
        el('span', { class: 'gym-guide__eyebrow' }, [frames ? 'STEP BY STEP' : 'EXERCISE GUIDE']),
        el('h2', {}, [option.name]),
        el('p', { class: 'slot__meta' }, [meta]),
      ]),
      close,
    ]),
    body,
  );
  if (frames) {
    body.append(...demo(id, option.name, true));
  } else {
    const image = el('img', {
      class: 'gym-guide__reference',
      alt: option.name + ' reference illustration',
      width: 416,
      height: 416,
    });
    const fallback = el('p', { class: 'guide-image-fallback', role: 'status', hidden: true }, [
      'Illustration unavailable. Follow the written steps.',
    ]);
    image.onerror = () => {
      image.hidden = true;
      fallback.hidden = false;
    };
    if (id) {
      image.src = exerciseImage(id);
      body.append(image, fallback);
    }
    const cues = GYM_TECHNIQUE.get(option.name) ?? getHowto(id);
    body.append(
      el(
        'ol',
        { class: 'gym-guide__steps' },
        cues.map((cue) => el('li', {}, [cue])),
      ),
    );
  }
  body.append(
    el('p', { class: 'gym-guide__note' }, ['Use controlled movement and a comfortable range.']),
  );
  const opened: OpenGuide = { entry, dialog, button, closing: false };
  const requestClose = (): void => {
    if (active !== opened || opened.closing) return;
    if (guideEntry()?.token === entry.token) {
      opened.closing = true;
      // The popstate reconciliation dismisses the dialog; a second close cannot navigate twice.
      window.history.back();
    } else dismiss(true);
  };
  close.onclick = requestClose;
  dialog.addEventListener('cancel', (event) => {
    event.preventDefault();
    requestClose();
  });
  dialog.addEventListener('click', (event) => {
    const box = dialog.getBoundingClientRect();
    const inside =
      event.clientX >= box.left &&
      event.clientX <= box.right &&
      event.clientY >= box.top &&
      event.clientY <= box.bottom;
    if (event.target === dialog && !inside) requestClose();
  });
  // A browser-initiated close must consume the entry too, unless history already dismissed it.
  dialog.addEventListener('close', requestClose, { once: true });
  route.append(dialog);
  active = opened;
  dialog.showModal();
  if (button) {
    const from = button.getBoundingClientRect();
    const x = from.left + from.width / 2 - dialog.offsetLeft;
    const y = from.top + from.height / 2 - dialog.offsetTop;
    dialog.style.transformOrigin = `${x}px ${y}px`;
  }
}
