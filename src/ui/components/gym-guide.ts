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

function openGymGuide(button: HTMLButtonElement, option: SlotOption, meta: string): void {
  if (!button.isConnected) return;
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
    image.onerror = () => image.remove();
    if (id) {
      image.src = exerciseImage(id);
      body.append(image);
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
  close.onclick = () => dialog.close();
  dialog.addEventListener('click', (event) => {
    const box = dialog.getBoundingClientRect();
    const inside =
      event.clientX >= box.left &&
      event.clientX <= box.right &&
      event.clientY >= box.top &&
      event.clientY <= box.bottom;
    if (event.target === dialog && !inside) dialog.close();
  });
  // Give the guide its own history entry so Back closes it instead of leaving the gym screen.
  let leftByHistory = false;
  const onPopState = (): void => {
    leftByHistory = true;
    dialog.close();
  };
  dialog.addEventListener(
    'close',
    () => {
      window.removeEventListener('popstate', onPopState);
      if (!leftByHistory) window.history.back();
      dialog.remove();
      if (button.isConnected) button.focus({ preventScroll: true });
    },
    { once: true },
  );
  // Keep the dialog within the route so navigation also removes it and stops playback.
  (button.closest('.route-view') ?? document.body).append(dialog);
  dialog.showModal();
  window.history.pushState({ gymGuide: true }, '');
  window.addEventListener('popstate', onPopState);
}
