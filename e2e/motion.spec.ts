import { test, expect, type Page } from '@playwright/test';

const settled = (page: Page) =>
  page.waitForFunction(() =>
    document.getAnimations().every((animation) => animation.playState !== 'running'),
  );

test('navigation highlight follows rapid taps and ends on the current tab', async ({ page }) => {
  await page.goto('./#/home', { waitUntil: 'domcontentloaded' });
  const nav = page.getByRole('navigation', { name: 'Primary' });
  for (const name of ['Settings', 'Workout', 'Calendar', 'Gym'])
    await nav.getByRole('link', { name }).click();
  const current = nav.locator('[aria-current="page"]');
  await expect(current).toHaveText('Gym');
  await expect(nav.locator('.app-nav__pill')).toHaveCount(1);
  await settled(page);
  const [pill, icon] = await Promise.all([
    nav.locator('.app-nav__pill').boundingBox(),
    current.locator('.app-nav__icon').boundingBox(),
  ]);
  expect(Math.abs(pill!.x - icon!.x)).toBeLessThan(1);
});

test('screens arrive in the direction of travel without sideways scrolling', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('./#/gym', { waitUntil: 'domcontentloaded' });
  const view = page.locator('.route-view');
  await page.locator('.gym-card').first().click();
  await expect(view).toHaveAttribute('data-direction', 'forward');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  await page.goBack();
  await expect(view).toHaveAttribute('data-direction', 'back');
  await page.getByRole('navigation').getByRole('link', { name: 'Settings' }).click();
  await expect(page.getByRole('heading', { name: 'Settings', level: 1 })).toBeVisible();
  await expect(view).not.toHaveAttribute('data-direction');
});

test('segmented thumb sits under the pressed option', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('./#/settings', { waitUntil: 'domcontentloaded' });
  const group = page.locator('.segmented').first();
  for (const index of [0, 1, 2]) {
    const option = group.locator('.segmented__btn').nth(index);
    await option.click();
    await expect(option).toHaveAttribute('aria-pressed', 'true');
    await settled(page);
    const drift = await group.evaluate((el, i) => {
      const thumb = getComputedStyle(el, '::before');
      const button = el.children[i] as HTMLElement;
      const x = parseFloat(thumb.left) + new DOMMatrix(thumb.transform).m41;
      return Math.max(
        Math.abs(x - button.offsetLeft),
        Math.abs(parseFloat(thumb.width) - button.offsetWidth),
      );
    }, index);
    expect(drift).toBeLessThanOrEqual(1);
  }
});

test('disclosure can be reversed quickly and hides its controls when closed', async ({ page }) => {
  await page.goto('./#/exercise/burpee', { waitUntil: 'domcontentloaded' });
  const summary = page.locator('.demo summary');
  const next = page.getByRole('button', { name: 'Next' });
  await summary.click();
  await summary.click();
  await summary.click();
  await expect(next).toBeVisible();
  await expect(page.getByText('Step 1/6')).toBeVisible();
  await summary.click();
  await expect(next).toBeHidden();
});

test('reduced motion removes travel but keeps every state', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./#/gym/ppl', { waitUntil: 'domcontentloaded' });
  await page.getByRole('button', { name: 'View guide for Incline Bench Press' }).click();
  const guide = page.getByRole('dialog');
  await expect(guide).toHaveCSS('opacity', '1');
  await expect(guide).toHaveCSS('transform', 'none');
  await page.keyboard.press('Escape');
  await expect(page.locator('.gym-guide')).toHaveCount(0);
  await page.getByRole('navigation').getByRole('link', { name: 'Home' }).click();
  expect(await page.locator('.app-nav__pill').evaluate((pill) => pill.getAnimations().length)).toBe(
    0,
  );
});

test('sticky start button leaves no gap above the navigation', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('./#/gym/ppl', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('.sticky-cta')).toBeVisible();
  await settled(page);
  const [cta, nav] = await Promise.all([
    page.locator('.sticky-cta').boundingBox(),
    page.locator('.app-nav').boundingBox(),
  ]);
  expect(Math.abs(cta!.y + cta!.height - nav!.y)).toBeLessThanOrEqual(1);
});

test('the Workout tab stays current when results bring the navigation back', async ({ page }) => {
  await page.goto('./#/exercise/squat', { waitUntil: 'domcontentloaded' });
  await page.locator('.segmented__btn', { hasText: 'Free' }).click();
  await page.getByRole('button', { name: 'Start workout' }).click();
  await page.getByRole('button', { name: 'Finish' }).click();
  await expect(page.getByRole('heading', { name: 'No reps counted' })).toBeVisible();
  await expect(page.locator('.app-nav [aria-current="page"]')).toHaveText('Workout');
});
