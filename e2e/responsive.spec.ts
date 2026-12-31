import { GYM_IMAGES } from '../src/ui/gym-images';
import { test, expect, type Page } from '@playwright/test';

async function noPageOverflow(page: Page): Promise<void> {
  const bounds = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    scroll: Math.max(document.documentElement.scrollWidth, document.body.scrollWidth),
  }));
  expect(bounds.scroll, JSON.stringify(bounds)).toBeLessThanOrEqual(bounds.viewport + 1);
}

const sizes = [
  { name: 'compact phone', width: 320, height: 640 },
  { name: 'phone', width: 390, height: 844 },
  { name: 'foldable inner screen', width: 672, height: 800 },
  { name: 'short landscape', width: 844, height: 390 },
  { name: 'tablet', width: 1024, height: 768 },
];

for (const { name, width, height } of sizes) {
  test(`${name}: navigable screens fit in both themes`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    const routes = [
      ['home', 'Today'],
      ['workout', 'Workout'],
      ['exercise/standing-knee-raises', 'Standing Knee Raises'],
      ['gym/ppl', 'Push / Pull / Legs'],
      ['calendar', 'Calendar'],
      ['settings', 'Settings'],
      ['progress', 'Progress'],
    ];
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    for (const [themeIndex, theme] of ['light', 'dark'].entries()) {
      await page.goto('./#/settings', { waitUntil: 'domcontentloaded' });
      await page
        .getByRole('button', { name: theme === 'light' ? 'Light' : 'Dark', exact: true })
        .click();
      for (const [route, title] of routes) {
        await page.goto(`./#/${route}`, { waitUntil: 'domcontentloaded' });
        await expect(page.getByRole('heading', { level: 1, name: title })).toBeVisible();
        await noPageOverflow(page);
        if (route === 'workout') {
          await expect(page.locator('.pick-btn')).toHaveCount(24);
        }
        if (route === 'calendar' && themeIndex === 0) {
          const titleInput = page.getByRole('textbox', { name: 'Workout name' });
          await titleInput.fill('AReallyLongUnbrokenWorkoutNameForCheckingOverflow');
          await page.getByRole('button', { name: 'Add to day' }).click();
          await expect(page.locator('.cal-ev__title')).toContainText(
            'AReallyLongUnbrokenWorkoutName',
          );
          await noPageOverflow(page);
        }
      }
    }
    expect(errors).toEqual([]);
  });
}

test('hold setup runs a timer, saves elapsed time without artificial reps, and returns to progress', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('./#/exercise/plank', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('input#x-hold-time')).toBeVisible();
  await expect(page.locator('.segmented__btn')).toHaveCount(0);
  await page.locator('input#x-hold-time').fill('5');
  await page
    .locator('.pwa-banner button')
    .click({ timeout: 1500 })
    .catch(() => {});
  await page.getByRole('button', { name: 'Start workout' }).click();
  await expect(page.locator('.workout__mode')).toHaveText('Timed hold');
  await expect(page.locator('.workout__stage')).not.toHaveClass(/tappable/);
  await expect(page.locator('.rep-count__label')).toHaveText('seconds', { timeout: 6000 });
  await noPageOverflow(page);
  await expect(page.getByRole('heading', { name: 'Hold complete' })).toBeVisible({
    timeout: 12000,
  });
  await expect(page.locator('.stat-tile__value')).toHaveText('0:05');
  await page.getByRole('link', { name: 'Done' }).click();
  await expect(page.locator('.recent__reps')).toContainText('0:05 hold');
});

test('challenge starts at the displayed goal, not the last used workout', async ({ page }) => {
  await page.goto('./', { waitUntil: 'domcontentloaded' });
  const link = page.locator('.challenge__actions .btn--primary');
  const href = await link.getAttribute('href');
  const target = Number(href?.split('target=')[1]);
  expect(target).toBeGreaterThan(0);
  await link.click();
  const input = page.locator('#x-target-reps:visible, #x-hold-time:visible');
  await expect(input).toHaveValue(String(target));
});

test('motion taps are inert, explicit manual mode counts, and wake lock releases', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 640 });
  // Mock platform capabilities, not app logic: real browser click and route lifecycle.
  await page.addInitScript(() => {
    Object.defineProperty(window, 'Accelerometer', { value: undefined, configurable: true });
    Object.defineProperty(window, 'DeviceMotionEvent', { value: Event, configurable: true });
    document.documentElement?.setAttribute('data-wake', 'idle');
    class Lock extends EventTarget {
      released = false;
      async release() {
        this.released = true;
        document.documentElement.dataset.wake = 'released';
        this.dispatchEvent(new Event('release'));
      }
    }
    Object.defineProperty(navigator, 'wakeLock', {
      configurable: true,
      value: {
        request: async () => {
          document.documentElement.dataset.wake = 'held';
          return new Lock();
        },
      },
    });
  });
  await page.goto('./#/exercise/squat', { waitUntil: 'domcontentloaded' });
  await page.locator('.segmented__btn', { hasText: 'Free' }).click();
  await page.locator('#x-target-reps').fill('1');
  await page
    .locator('.pwa-banner button')
    .click({ timeout: 1500 })
    .catch(() => {});
  await page.getByRole('button', { name: 'Start workout' }).click();
  const change = page.getByRole('button', { name: 'Switch to manual' });
  await expect(change).toBeEnabled({ timeout: 6000 });
  await expect(page.locator('html')).toHaveAttribute('data-wake', 'held');
  await noPageOverflow(page);
  const stage = page.locator('.workout__stage');
  await stage.click();
  await expect(page.locator('.workout__mode')).toContainText('Estimated motion reps');
  await expect(page.locator('.rep-count')).toHaveText('0');
  await change.click();
  await expect(stage).toHaveClass(/tappable/);
  await expect(page.locator('.rep-count')).toHaveText('0');
  await stage.click();
  await expect(page.getByRole('heading', { name: 'Workout complete' })).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('data-wake', 'released');
});

test('beginner routine opens a manual-only exercise with the suggested target', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('./#/workout', { waitUntil: 'domcontentloaded' });
  await page.getByText('Start with a routine', { exact: true }).click();
  await page
    .locator('.routine')
    .first()
    .getByRole('link', { name: /Chair Sit-to-Stand/ })
    .click();
  await expect(page.getByRole('heading', { name: 'Chair Sit-to-Stand', level: 1 })).toBeVisible();
  await expect(page.locator('.guide-summary')).toContainText('Manual reps');
  await expect(page.locator('.exercise-guide')).toContainText('Make it easier:');
  await expect(page.locator('#x-target-reps')).toHaveValue('5');
  await expect(page.locator('.placement-steps')).toHaveCount(0);
  await expect(page.locator('.guide-art')).toHaveJSProperty('complete', true);
  await noPageOverflow(page);
  await page
    .locator('.pwa-banner button')
    .click({ timeout: 1500 })
    .catch(() => {});
  await page.getByRole('button', { name: 'Start workout' }).click();
  await expect(page.locator('.workout__mode')).toContainText('Manual reps');
  const stage = page.locator('.workout__stage.tappable');
  for (let i = 0; i < 5; i++) await stage.click();
  await expect(page.getByRole('heading', { name: 'Workout complete' })).toBeVisible();
});

test('home and gym exercise illustrations decode offline', async ({ page, context }) => {
  await page.goto('./#/workout', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null, null, {
    timeout: 15000,
  });
  const ids = [
    'squat',
    'jump-squat',
    'calf-raises',
    'pushup',
    'pull-up',
    'plank',
    'side-plank',
    'situp',
    'crunch',
    'leg-raises',
    'leg-flutters',
    'russian-twist',
    'jumping-jack',
    'high-knees',
    'standing-knee-raises',
    'mountain-climbers',
    'jump-rope',
    'burpee',
    'wall-pushup',
    'chair-squat',
    'glute-bridge',
    'reverse-lunge',
    'bird-dog',
    'dead-bug',
    ...[...GYM_IMAGES.values()].filter((id) => id.startsWith('gym-')),
  ];
  await context.setOffline(true);
  try {
    const decoded = await page.evaluate(async (names) => {
      return Promise.all(
        names.map(async (id) => {
          const img = new Image();
          img.src = new URL(`exercises/${id}.webp`, document.baseURI).href;
          await img.decode();
          return [img.naturalWidth, img.naturalHeight];
        }),
      );
    }, ids);
    expect(decoded).toEqual(ids.map(() => [416, 416]));
  } finally {
    await context.setOffline(false);
  }
});

for (const { id, peak } of [
  { id: 'pushup', peak: 55 },
  { id: 'burpee', peak: 85 },
]) {
  test(`${id}: sensor counts the complete sequence, not its halfway position`, async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(window, 'Accelerometer', { value: undefined, configurable: true });
      Object.defineProperty(window, 'DeviceMotionEvent', { value: Event, configurable: true });
    });
    await page.goto(`./#/exercise/${id}`, { waitUntil: 'domcontentloaded' });
    await page.locator('.segmented__btn', { hasText: 'Free' }).click();
    await page.locator('#x-target-reps').fill('2');
    await page
      .locator('.pwa-banner button')
      .click({ timeout: 1500 })
      .catch(() => {});
    await page.getByRole('button', { name: 'Start workout' }).click();
    await expect(page.getByRole('button', { name: 'Switch to manual' })).toBeEnabled({
      timeout: 6000,
    });
    const movement = async (from: number, to: number, duration: number) => {
      await page.evaluate(
        async ({ from, to, duration }) => {
          const count = Math.ceil(duration / 20);
          for (let i = 1; i <= count; i++) {
            const a = ((from + ((to - from) * i) / count) * Math.PI) / 180;
            const event = new Event('devicemotion');
            Object.defineProperty(event, 'accelerationIncludingGravity', {
              value: { x: 9.81 * Math.sin(a), y: 0, z: 9.81 * Math.cos(a) },
            });
            window.dispatchEvent(event);
            await new Promise((resolve) => setTimeout(resolve, 20));
          }
        },
        { from, to, duration },
      );
    };
    await movement(0, 0, 500);
    await expect(page.locator('.workout__hint')).toContainText('Complete the whole movement');
    await movement(0, peak, 600);
    await movement(peak, peak, 300);
    await expect(page.locator('.rep-count')).toHaveText('0');
    await movement(peak, 0, 600);
    await movement(0, 0, 250);
    await expect(page.locator('.rep-count')).toHaveText('1');
    await movement(0, peak, 600);
    await movement(peak, peak, 300);
    await expect(page.locator('.rep-count')).toHaveText('1');
    await movement(peak, 0, 600);
    await movement(0, 0, 250);
    await expect(page.getByRole('heading', { name: 'Workout complete' })).toBeVisible();
  });
}

test('gym catalogue search opens a compatible training day and filters the picker', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('./#/gym', { waitUntil: 'domcontentloaded' });
  const field = page.getByRole('searchbox', { name: 'Search gym exercises' });
  await field.fill('trap bar deadlift');
  await expect(page.locator('.gym-result')).toHaveCount(1);
  await expect(page.locator('.gym-grid')).toBeHidden();
  await noPageOverflow(page);
  await page.getByRole('link', { name: 'Trap-Bar Deadlift in PPL · Pull' }).click();
  await expect(page.getByRole('button', { name: 'Pull', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  const picker = page.locator('.slot-picker');
  await expect(picker).toHaveCount(1);
  await expect(picker.locator('.opt:visible')).toHaveCount(1);
  await expect(picker.locator('.opt:visible')).toContainText('Trap-Bar Deadlift');
  const search = picker.getByRole('searchbox');
  await search.fill('rack');
  await expect(picker.locator('.opt:visible')).toHaveCount(1);
  await expect(picker.locator('.opt:visible')).toContainText('Rack Pull');
  await noPageOverflow(page);
  await expect(picker.locator('.opt:visible img')).toHaveAttribute('src', /gym-rack-pull\.webp$/);
  await search.fill('no match');
  await expect(picker.getByText('No matching options')).toBeVisible();
  await search.fill('rack');
  await picker.locator('.opt:visible').click();
  await expect(page.locator('.slot__exercise', { hasText: 'Rack Pull' })).toBeVisible();
  await expect(
    page.locator('.slot__pick').filter({ hasText: 'Rack Pull' }).locator('img'),
  ).toHaveAttribute('src', /gym-rack-pull\.webp$/);
  await page.getByRole('link', { name: 'All splits' }).click();
  await expect(field).toHaveValue('trap bar deadlift');
  await field.fill('no match');
  await expect(page.getByText('No gym exercises match')).toBeVisible();
  await page.getByRole('button', { name: 'Clear search' }).click();
  await expect(page.locator('.gym-card:visible')).toHaveCount(4);
  await noPageOverflow(page);
});
