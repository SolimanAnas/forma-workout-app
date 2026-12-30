import { registerSW } from 'virtual:pwa-register';
import { getState, subscribe } from './state';
import { el } from '../ui/dom';

/**
 * Wires the service-worker update flow. `registerType: 'prompt'` means updates never apply
 * silently — the user chooses to reload. App cache and user data (IndexedDB) stay separate,
 * so an update never touches workout data (spec §18/§31).
 */
export function setupPWA(): void {
  let refreshPending = false;
  const showUpdate = (): void => {
    if (getState().activeWorkout || !refreshPending) return;
    showBanner('A new version is available.', 'Reload', () => { refreshPending = false; void updateSW(true); });
  };
  const updateSW = registerSW({
    onNeedRefresh() {
      refreshPending = true;
      showUpdate();
    },
    onOfflineReady() {
      // Informational — auto-dismiss so it never sits over the primary CTA.
      if (!getState().activeWorkout && !refreshPending) showBanner('Ready to work offline.', 'Dismiss', undefined, 5000);
    },
  });
  subscribe((state) => {
    if (state.activeWorkout) document.querySelector('.pwa-banner')?.remove();
    else showUpdate();
  });
}

function showBanner(
  text: string,
  actionLabel: string,
  onAction?: () => void,
  autoDismissMs?: number,
): void {
  document.querySelector('.pwa-banner')?.remove();

  const button = el('button', { class: 'btn', type: 'button' }, [actionLabel]);
  const banner = el('div', { class: 'pwa-banner', role: 'status' }, [
    el('span', { class: 'pwa-banner__text' }, [text]),
    button,
  ]);
  button.addEventListener('click', () => {
    banner.remove();
    onAction?.();
  });
  document.body.append(banner);
  if (autoDismissMs) {
    window.setTimeout(() => banner.remove(), autoDismissMs);
  }
}
