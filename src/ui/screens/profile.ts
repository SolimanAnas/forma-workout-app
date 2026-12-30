import { getAllSettings, setSetting, type ThemePref, type Units } from '../../data/settings';
import { setState } from '../../app/state';
import { applyTheme } from '../theme';
import { icon, type IconName } from '../icons';
import { el, screen } from '../dom';

export async function renderProfile(outlet: HTMLElement): Promise<void> {
  const settings = await getAllSettings();
  const view = screen('Settings', 'Your workout history is stored on this device.');

  // ── Appearance ──
  const theme = segmented<ThemePref>(
    'Theme',
    [
      { value: 'system', label: 'Auto' },
      { value: 'light', label: 'Light' },
      { value: 'dark', label: 'Dark' },
    ],
    settings.theme,
    (v) => {
      applyTheme(v);
      void setSetting('theme', v);
    },
  );
  // Keep in sync with the header toggle.
  const onTheme = (): void => {
    if (!view.isConnected) {
      window.removeEventListener('theme:changed', onTheme);
      return;
    }
    const attr = document.documentElement.dataset.theme;
    theme.set((attr === 'light' || attr === 'dark' ? attr : 'system') as ThemePref);
  };
  window.addEventListener('theme:changed', onTheme);

  const units = segmented<Units>(
    'Units',
    [
      { value: 'metric', label: 'Metric' },
      { value: 'imperial', label: 'Imperial' },
    ],
    settings.units,
    (v) => void setSetting('units', v),
  );
  view.append(sectionCard('palette', 'Appearance', [theme.row, units.row]));

  // ── Rep counting ──
  view.append(
    sectionCard('hand', 'Rep counting', [
      toggleField(
        'Tap to count reps',
        'Tap anywhere on the workout screen to add a rep.',
        settings.tapToCount,
        (v) => void setSetting('tapToCount', v),
      ),
      toggleField(
        'Sensor counting',
        'Estimate reps from the movement of your phone. Accuracy depends on placement and hardware.',
        settings.sensorCounting,
        (v) => {
          setState({ sensorCounting: v });
          void setSetting('sensorCounting', v);
        },
      ),
    ]),
  );

  // ── Coaching ──
  view.append(
    sectionCard('volume', 'Coaching', [
      toggleField(
        'Voice coach',
        'Spoken countdown, set and rest cues, plus beeps and vibration.',
        settings.voiceCoach,
        (v) => void setSetting('voiceCoach', v),
      ),
    ]),
  );

  // ── Developer ──
  const diagLink = el('a', { class: 'btn btn--block', href: '#/sensor-diag' }, [
    icon('activity', 18),
    el('span', {}, ['Open sensor diagnostics']),
  ]);
  diagLink.hidden = !settings.devMode;
  view.append(
    sectionCard('tool', 'Developer', [
      toggleField(
        'Developer mode',
        'Shows sensor diagnostics and the tuning recorder.',
        settings.devMode,
        (v) => {
          void setSetting('devMode', v);
          setState({ devMode: v });
          diagLink.hidden = !v;
        },
      ),
      diagLink,
    ]),
  );

  // ── About ──
  view.append(aboutCard());

  view.append(
    el('p', { class: 'disclaimer', role: 'note' }, [
      'Forma is a training tool, not a medical device. Stop exercising if you experience ' +
        'significant pain, dizziness, chest pain, or unusual shortness of breath.',
    ]),
  );

  outlet.append(view);
}

function aboutCard(): HTMLElement {
  return el('div', { class: 'card about' }, [
    el('div', { class: 'card-head' }, [
      el('span', { class: 'card-head__icon' }, [icon('info', 18)]),
      el('h2', { class: 'card-head__title' }, ['About']),
    ]),

    // App identity.
    el('div', { class: 'about__app' }, [
      el('img', {
        class: 'about__logo',
        src: `${import.meta.env.BASE_URL}icons/icon-192x192.png`,
        alt: 'Forma icon',
        width: '48',
        height: '48',
      }),
      el('div', {}, [
        el('div', { class: 'about__app-name' }, ['Forma']),
        el('div', { class: 'exercise-item__meta' }, ['Offline-first workout companion.']),
      ]),
    ]),

    // Developer.
    el('div', { class: 'about__dev' }, [
      el('span', { class: 'about__avatar about__initials', 'aria-hidden': 'true' }, ['SA']),
      el('div', { class: 'about__dev-body' }, [
        el('div', { class: 'about__dev-name' }, ['Soliman Anas']),
        el('div', { class: 'about__dev-role' }, [
          'EMT, RN, MSN, MBA · Graphic Designer & Web Developer',
        ]),
        el('div', { class: 'about__dev-links' }, [
          extLink('GitHub', 'https://github.com/solimananas'),
          extLink('Live app', 'https://solimananas.github.io/forma-workout-app/'),
          el('a', { class: 'about__link', href: `${import.meta.env.BASE_URL}privacy.html` }, [
            'Privacy',
          ]),
        ]),
      ]),
    ]),

    el('div', { class: 'about__credit' }, ['Created & maintained by Soliman Anas.']),
  ]);
}

function extLink(label: string, href: string): HTMLElement {
  return el('a', { class: 'about__link', href, target: '_blank', rel: 'noopener noreferrer' }, [
    el('span', {}, [label]),
    icon('external', 14),
  ]);
}

function sectionCard(iconName: IconName, title: string, rows: HTMLElement[]): HTMLElement {
  return el('div', { class: 'card' }, [
    el('div', { class: 'card-head' }, [
      el('span', { class: 'card-head__icon' }, [icon(iconName, 18)]),
      el('h2', { class: 'card-head__title' }, [title]),
    ]),
    ...rows,
  ]);
}

function segmented<T extends string>(
  label: string,
  options: { value: T; label: string }[],
  current: T,
  onChange: (v: T) => void,
): { row: HTMLElement; set: (v: T) => void } {
  const group = el('div', {
    class: 'segmented segmented--compact',
    role: 'group',
    'aria-label': label,
  });
  const buttons = options.map((o) => {
    const b = el('button', { class: 'segmented__btn', type: 'button' }, [o.label]);
    b.dataset.value = o.value;
    b.addEventListener('click', () => {
      set(o.value);
      onChange(o.value);
    });
    group.append(b);
    return b;
  });
  const set = (v: T): void => {
    for (const b of buttons) b.setAttribute('aria-pressed', String(b.dataset.value === v));
  };
  set(current);
  return {
    row: el('div', { class: 'field' }, [el('span', { class: 'field__label' }, [label]), group]),
    set,
  };
}

function toggleField(
  label: string,
  help: string,
  checked: boolean,
  onChange: (v: boolean) => void,
): HTMLElement {
  const id = `f-${label.toLowerCase().replace(/\s+/g, '-')}`;
  const input = el('input', {
    type: 'checkbox',
    class: 'toggle',
    role: 'switch',
    id,
    'aria-describedby': `${id}-help`,
  }) as HTMLInputElement;
  input.checked = checked;
  input.addEventListener('change', () => onChange(input.checked));
  return el('div', { class: 'field field--toggle' }, [
    el('label', { for: id, class: 'field__text' }, [
      el('span', { class: 'field__label' }, [label]),
      el('span', { class: 'field__help', id: `${id}-help` }, [help]),
    ]),
    input,
  ]);
}
