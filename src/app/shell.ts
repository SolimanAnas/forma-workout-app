import { el } from '../ui/dom';
import { icon, type IconName } from '../ui/icons';
import { subscribe, getState } from './state';
import { ROUTE_CHANGED } from './router';
import { applyTheme, effectiveTheme } from '../ui/theme';
import { setSetting } from '../data/settings';

interface NavItem {
  path: string;
  label: string;
  icon: IconName;
}

const NAV_ITEMS: NavItem[] = [
  { path: 'home', label: 'Home', icon: 'home' },
  { path: 'workout', label: 'Workout', icon: 'activity' },
  { path: 'gym', label: 'Gym', icon: 'dumbbell' },
  { path: 'calendar', label: 'Calendar', icon: 'calendar' },
  { path: 'settings', label: 'Settings', icon: 'sliders' },
];

/** Sub-pages that belong under a nav tab. */
const PARENT_TAB: Record<string, string> = {
  exercise: 'workout',
  'active-workout': 'workout',
  progress: 'home',
  'sensor-diag': 'settings',
};

/** Builds the app shell (header + outlet + bottom nav) and returns the router outlet. */
export function mountShell(root: HTMLElement): HTMLElement {
  const outlet = el('main', { class: 'app-main', id: 'outlet' });

  const nav = el('nav', { class: 'app-nav', 'aria-label': 'Primary' });
  const links = NAV_ITEMS.map((item) => {
    const link = el('a', { class: 'app-nav__item', href: `#/${item.path}` }, [
      el('span', { class: 'app-nav__icon', 'aria-hidden': 'true' }, [icon(item.icon, 22)]),
      el('span', { class: 'app-nav__label' }, [item.label]),
    ]);
    link.dataset.path = item.path;
    return link;
  });
  nav.append(...links);

  // A single highlight moves between tabs. Layout updates at once; the travel is decoration.
  const pill = el('span', { class: 'app-nav__pill' });
  const movePill = (link: HTMLElement): void => {
    const target = link.querySelector<HTMLElement>('.app-nav__icon');
    if (!target || pill.parentElement === target) return;
    const from = pill.isConnected ? pill.getBoundingClientRect() : undefined;
    for (const running of pill.getAnimations?.() ?? []) running.cancel();
    target.prepend(pill);
    if (!from?.width || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const offset = from.left - pill.getBoundingClientRect().left;
    pill.animate?.([{ transform: `translateX(${offset}px)` }, { transform: 'none' }], {
      duration: 260,
      easing: 'cubic-bezier(0.2, 0.7, 0.2, 1)',
    });
  };

  // Quick theme toggle (dark ⇄ light), persisted.
  const themeBtn = el('button', { class: 'icon-btn', type: 'button' });
  const syncThemeBtn = (): void => {
    const dark = effectiveTheme() === 'dark';
    themeBtn.replaceChildren(icon(dark ? 'sun' : 'moon', 20));
    themeBtn.setAttribute('aria-label', dark ? 'Switch to light theme' : 'Switch to dark theme');
  };
  themeBtn.addEventListener('click', () => {
    const next = effectiveTheme() === 'dark' ? 'light' : 'dark';
    applyTheme(next);
    void setSetting('theme', next);
    syncThemeBtn();
  });
  syncThemeBtn();
  // Keep the icon right when the theme changes elsewhere (Settings screen, OS preference).
  window.addEventListener('theme:changed', syncThemeBtn);

  const header = el('header', { class: 'app-header' }, [
    el('a', { class: 'app-header__brand', href: '#/home', 'aria-label': 'Forma home' }, ['FORMA']),
    el('div', { class: 'app-header__actions' }, [themeBtn]),
  ]);

  // Skip link for keyboard users.
  const skip = el('a', { class: 'skip-link', href: '#outlet' }, ['Skip to content']);
  skip.addEventListener('click', (e) => {
    e.preventDefault();
    const heading = outlet.querySelector<HTMLElement>('h1');
    if (heading) {
      heading.tabIndex = -1;
      heading.focus();
    }
  });

  const shell = el('div', { class: 'app-shell' }, [skip, header, outlet, nav]);
  root.replaceChildren(shell);

  window.addEventListener(ROUTE_CHANGED, (event) => {
    const path = (event as CustomEvent<{ path: string }>).detail.path;
    const current = PARENT_TAB[path] ?? path;
    for (const link of links) {
      if (link.dataset.path === current) {
        link.setAttribute('aria-current', 'page');
        movePill(link);
      } else link.removeAttribute('aria-current');
    }
  });

  // Hide chrome during an active workout (spec §19/§33).
  const applyChrome = (): void => {
    const active = getState().activeWorkout;
    nav.hidden = active;
    header.hidden = active;
    shell.classList.toggle('is-focus-mode', active);
  };
  subscribe(applyChrome);
  applyChrome();

  return outlet;
}
