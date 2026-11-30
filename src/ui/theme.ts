import type { ThemePref } from '../data/settings';

let systemListenerBound = false;

/**
 * Applies a theme preference by setting (or clearing) `data-theme` on <html>.
 * CSS in tokens.css resolves the actual palette (spec §19/§20 — theme-aware).
 */
export function applyTheme(pref: ThemePref): void {
  const root = document.documentElement;
  if (pref === 'system') {
    delete root.dataset.theme;
  } else {
    root.dataset.theme = pref;
  }
  syncThemeColor();
  window.dispatchEvent(new CustomEvent('theme:changed'));

  // Follow OS light/dark switches live while on "system".
  if (!systemListenerBound && window.matchMedia) {
    systemListenerBound = true;
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', () => {
      if (!document.documentElement.dataset.theme) {
        syncThemeColor();
        window.dispatchEvent(new CustomEvent('theme:changed'));
      }
    });
  }
}

/** The theme currently in effect (resolving `system` against the OS preference). */
export function effectiveTheme(): 'light' | 'dark' {
  const attr = document.documentElement.dataset.theme;
  if (attr === 'dark' || attr === 'light') return attr;
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

/** Match the browser/OS status bar to the app background. */
function syncThemeColor(): void {
  const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (!meta) return;
  meta.content = effectiveTheme() === 'dark' ? '#0b0c0f' : '#f5f6f1';
}
