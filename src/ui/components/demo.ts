import { el } from '../dom';
import { demonstrations } from '../demonstrations';

export function demo(id: string, name: string, embedded = false): HTMLElement[] {
  const steps = demonstrations.get(id) ?? [];
  if (!steps.length) return [];
  const disclosure = embedded ? undefined : el('details', { class: 'demo card' });
  const box = disclosure ?? el('div', { class: 'demo' });
  if (disclosure) {
    disclosure.append(
      el('summary', {}, ['Step by step', el('span', { class: 'sr-only' }, [' for ' + name])]),
    );
  }
  const isOpen = () => !disclosure || disclosure.open;
  let timer: number | undefined;
  const motion = window.matchMedia?.('(prefers-reduced-motion: reduce)');
  const panel = el('div', { class: 'demo__panel' });
  const image = el('img', { class: 'demo__frame', alt: '', width: 416, height: 416 });
  const fallback = el('p', { class: 'guide-image-fallback', role: 'status', hidden: true }, [
    'Illustration unavailable. Follow the written step.',
  ]);
  const count = el('strong', { class: 'demo__count' });
  const caption = el('p', { class: 'demo__caption' });
  const status = el('div', { 'aria-live': 'polite', 'aria-atomic': 'true' }, [count, caption]);
  const button = (label: string) =>
    el('button', { type: 'button', class: 'demo__button' }, [label]);
  const prev = button('Previous'),
    next = button('Next'),
    play = button('Play');
  play.classList.add('demo__play');
  const actions = el('div', { class: 'demo__controls' }, [prev, play, next]);
  let angle = '';
  if (id === 'dead-bug') {
    const views = el('div', {
      class: 'segmented demo__views',
      role: 'group',
      'aria-label': 'Camera angle',
    });
    for (const [label, path] of [
      ['Front view', ''],
      ['Side view', 'side/'],
    ]) {
      const choice = el(
        'button',
        { type: 'button', class: 'segmented__btn', 'aria-pressed': String(path === angle) },
        [label],
      );
      choice.onclick = () => {
        if (path === angle) return;
        stop();
        angle = path;
        for (const item of views.children)
          item.setAttribute('aria-pressed', String(item === choice));
        show(index);
      };
      views.append(choice);
    }
    panel.append(views);
  }
  panel.append(image, fallback, el('div', { class: 'demo__copy' }, [status, actions]));
  image.onload = () => {
    image.classList.remove('is-loading');
    // Soften the change of pose; the caption and picture are already the new step.
    if (!motion?.matches)
      image.animate?.([{ opacity: 0.4 }, { opacity: 1 }], { duration: 160, easing: 'ease-out' });
  };
  let index = 0;
  function stop() {
    window.clearInterval(timer);
    timer = undefined;
    play.textContent = 'Play';
    status.setAttribute('aria-live', 'polite');
  }
  const frameUrl = (i: number): string =>
    import.meta.env.BASE_URL + 'demos/' + id + '/' + angle + (i + 1) + '.webp';
  function show(i: number) {
    index = i;
    image.hidden = false;
    fallback.hidden = true;
    image.src = frameUrl(index);
    // Never leave the previous pose under the new caption while a frame is still loading.
    image.classList.toggle('is-loading', !image.complete);
    new Image().src = frameUrl((index + 1) % steps.length);
    count.textContent = 'Step ' + (index + 1) + '/' + steps.length;
    caption.textContent = steps[index];
    prev.disabled = index === 0;
    next.disabled = index === steps.length - 1;
  }
  image.onerror = () => {
    stop();
    image.hidden = true;
    image.classList.remove('is-loading');
    fallback.hidden = false;
  };
  prev.onclick = () => {
    stop();
    show(index - 1);
  };
  next.onclick = () => {
    stop();
    show(index + 1);
  };
  play.onclick = () => {
    if (timer !== undefined || motion?.matches) {
      stop();
      return;
    }
    play.textContent = 'Pause';
    status.setAttribute('aria-live', 'off');
    timer = window.setInterval(() => {
      if (!box.isConnected || !isOpen() || document.hidden || motion?.matches) {
        stop();
        return;
      }
      show((index + 1) % steps.length);
    }, 3000);
  };
  let wasOpen = false;
  function sync() {
    stop();
    wasOpen = isOpen();
    // Keep the panel when closing so the disclosure can collapse smoothly.
    if (wasOpen) {
      box.append(panel);
      show(0);
    }
  }
  disclosure?.addEventListener('toggle', () => {
    if (isOpen() !== wasOpen) sync();
  });
  if (isOpen()) sync();
  return [box];
}
