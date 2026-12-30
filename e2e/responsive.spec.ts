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
          await expect(page.locator('.pick-btn')).toHaveCount(18);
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
