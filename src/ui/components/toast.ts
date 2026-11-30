import { el } from '../dom';

export interface ToastOptions {
  /** Optional inline action, e.g. Undo. The toast closes when it is used. */
  action?: { label: string; onClick: () => void };
  /** Auto-dismiss delay; defaults to 4s (6s when there is an action to reach). */
  durationMs?: number;
}

let region: HTMLElement | null = null;
let timer = 0;

function ensureRegion(): HTMLElement {
  if (region && region.isConnected) return region;
  region = el('div', { class: 'toast-region', role: 'status', 'aria-live': 'polite' });
  document.body.append(region);
  return region;
}

/**
 * Shows a short, non-blocking confirmation above the bottom nav. Only one toast is visible at a
 * time — a new one replaces the previous. Announced politely to screen readers.
 */
export function toast(message: string, options: ToastOptions = {}): void {
  const host = ensureRegion();
  window.clearTimeout(timer);

  const node = el('div', { class: 'toast' }, [el('span', { class: 'toast__text' }, [message])]);
  const close = (): void => {
    window.clearTimeout(timer);
    node.classList.add('is-leaving');
    window.setTimeout(() => node.remove(), 180);
  };

  if (options.action) {
    const { label, onClick } = options.action;
    const btn = el('button', { class: 'toast__action', type: 'button' }, [label]);
    btn.addEventListener('click', () => {
      close();
      onClick();
    });
    node.append(btn);
  }

  host.replaceChildren(node);
  timer = window.setTimeout(close, options.durationMs ?? (options.action ? 6000 : 4000));
}
