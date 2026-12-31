import { test, expect } from '@playwright/test';
import { demonstrations } from '../src/ui/demonstrations';

test('every demonstration frame decodes offline after service worker activation', async ({
  page,
  context,
}) => {
  await page.goto('./#/gym', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
  const paths = [...demonstrations].flatMap(([id, steps]) =>
    steps.map((_, i) => 'demos/' + id + '/' + (i + 1) + '.webp'),
  );
  paths.push(...[1, 2, 3, 4].map((i) => `demos/dead-bug/side/${i}.webp`));
  expect(paths).toHaveLength(76);
  await context.setOffline(true);
  try {
    await page.evaluate(async (urls) => {
      for (const url of urls) {
        const img = new Image();
        img.src = new URL(url, document.baseURI).href;
        await img.decode();
        if (img.naturalWidth !== 416 || img.naturalHeight !== 416) throw Error(url);
      }
    }, paths);
  } finally {
    await context.setOffline(false);
  }
});

test('manual controls work in reduced motion and gym details preserve search', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('./#/exercise/burpee', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('.demo__panel')).toHaveCount(0);
  await page.locator('.demo summary').click();
  const panel = page.locator('.demo[open]');
  await expect(panel.getByText('Step 1/6')).toBeVisible();
  await expect(panel.locator('.demo__play')).toBeHidden();
  await panel.getByRole('button', { name: 'Next' }).press('Enter');
  await expect(panel.getByText('Step 2/6')).toBeVisible();
  await panel.getByRole('button', { name: 'Previous' }).click();
  await expect(panel.getByText('Step 1/6')).toBeVisible();
  await page.goto('./#/gym');
  const search = page.getByRole('searchbox', { name: 'Search gym exercises' });
  await search.fill('Romanian Deadlift');
  const trigger = page.getByRole('button', {
    name: 'View guide for Romanian Deadlift',
    exact: true,
  });
  await trigger.click();
  const dialog = page.getByRole('dialog', { name: 'Romanian Deadlift' });
  await expect(dialog.getByText('Step 1/3')).toBeVisible();
  await expect(dialog.locator('.demo__play')).toBeHidden();
  await dialog.getByRole('button', { name: 'Next' }).click();
  await expect(dialog.locator('img')).toHaveAttribute('src', /gym-romanian-deadlift\/2.webp$/);
  await page.keyboard.press('Escape');
  await expect(search).toHaveValue('Romanian Deadlift');
  await expect(dialog).toHaveCount(0);
  await expect(trigger).toBeFocused();
});

test('Dead Bug changes camera angle without changing the step', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('./#/exercise/dead-bug', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('.demo__panel')).toHaveCount(0);
  await page.locator('.demo summary').click();
  const panel = page.locator('.demo[open]');
  const front = panel.getByRole('button', { name: 'Front view' });
  const side = panel.getByRole('button', { name: 'Side view' });
  await expect(front).toHaveAttribute('aria-pressed', 'true');
  await panel.getByRole('button', { name: 'Next' }).click();
  await side.press('Enter');
  await expect(side).toHaveAttribute('aria-pressed', 'true');
  await expect(front).toHaveAttribute('aria-pressed', 'false');
  await expect(panel.getByText('Step 2/4')).toBeVisible();
  await expect(panel.locator('img')).toHaveAttribute('src', /dead-bug\/side\/2\.webp$/);
  await panel.getByRole('button', { name: 'Next' }).click();
  await expect(panel.locator('img')).toHaveAttribute('src', /dead-bug\/side\/3\.webp$/);
  await front.click();
  await expect(panel.locator('img')).toHaveAttribute('src', /dead-bug\/3\.webp$/);
});

test('gym plan name or photo opens guide without changing selected exercise', async ({
  page,
  context,
}) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('./#/gym/ppl', { waitUntil: 'domcontentloaded' });
  const slot = page.locator('.slot').first();
  const trigger = slot.getByRole('button', { name: 'View guide for Incline Bench Press' });
  await expect(trigger).toBeVisible();
  await trigger.locator('img').click();
  let guide = page.getByRole('dialog', { name: 'Incline Bench Press' });
  await expect(guide).toBeVisible();
  await expect(guide.locator('.gym-guide__steps li')).toHaveCount(3);
  await expect(guide.locator('img')).toHaveAttribute('src', /gym-incline-bench-press\.webp$/);
  expect(await guide.evaluate((d) => d.scrollWidth <= d.clientWidth + 1)).toBeTruthy();
  await guide.getByRole('button', { name: 'Close exercise guide' }).click();
  await expect(trigger).toBeFocused();
  await expect(slot.locator('.slot-picker')).toHaveCount(0);
  await slot.getByRole('button', { name: 'Change Primary Press' }).click();
  await expect(slot.locator('.slot-picker')).toBeVisible();
  await slot.locator('.opt').filter({ hasText: 'Incline Dumbbell Press' }).click();
  await expect(
    slot.getByRole('button', { name: 'View guide for Incline Dumbbell Press' }),
  ).toBeVisible();
  await page.setViewportSize({ width: 844, height: 390 });
  await slot.getByRole('button', { name: 'View guide for Incline Dumbbell Press' }).click();
  guide = page.getByRole('dialog', { name: 'Incline Dumbbell Press' });
  await expect(guide).toBeVisible();
  expect(
    await guide.evaluate(
      (d) => d.scrollWidth <= d.clientWidth + 1 && d.getBoundingClientRect().height <= innerHeight,
    ),
  ).toBeTruthy();
  await guide.getByRole('button', { name: 'Close exercise guide' }).click();
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
  await context.setOffline(true);
  try {
    await page.goto('./#/gym', { waitUntil: 'domcontentloaded' });
    await page.getByRole('searchbox', { name: 'Search gym exercises' }).fill('trap bar deadlift');
    await page.getByRole('button', { name: 'View guide for Trap-Bar Deadlift' }).click();
    guide = page.getByRole('dialog', { name: 'Trap-Bar Deadlift' });
    await expect(guide.getByText('Step 1/3')).toBeVisible();
    await guide.getByRole('button', { name: 'Next' }).click();
    await expect(guide.getByText('Step 2/3')).toBeVisible();
    await expect(guide.locator('img')).toHaveAttribute('src', /gym-trap-bar-deadlift\/2.webp$/);
    await expect
      .poll(() => guide.locator('img').evaluate((img: HTMLImageElement) => img.naturalWidth))
      .toBe(416);
  } finally {
    await context.setOffline(false);
  }
});

test('gym checklist guide leaves completed exercises and progress unchanged', async ({ page }) => {
  await page.goto('./#/gym/ppl', { waitUntil: 'domcontentloaded' });
  await page.getByRole('button', { name: 'Start workout' }).click();
  const first = page.locator('.gym-check').first();
  const checkbox = first.getByRole('checkbox');
  await expect(checkbox).not.toBeChecked();
  await first.getByRole('button', { name: /View guide for/ }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.getByRole('button', { name: 'Close exercise guide' }).click();
  await expect(checkbox).not.toBeChecked();
  await checkbox.check();
  const progress = await page.locator('.gym-session__count').textContent();
  await first.getByRole('button', { name: /View guide for/ }).click();
  await page.keyboard.press('Escape');
  await expect(checkbox).toBeChecked();
  await expect(page.locator('.gym-session__count')).toHaveText(progress!);
});

test('a slow frame never shows the previous pose under the new caption', async ({ browser }) => {
  const context = await browser.newContext({ serviceWorkers: 'block' });
  const page = await context.newPage();
  let release = (): void => {};
  const held = new Promise<void>((resolve) => (release = resolve));
  await page.route('**/demos/jump-squat/2.webp', async (route) => {
    await held;
    await route.continue();
  });
  await page.goto('./#/exercise/jump-squat', { waitUntil: 'domcontentloaded' });
  await page.locator('.demo summary').click();
  const frame = page.locator('.demo__frame');
  await expect(frame).not.toHaveClass(/is-loading/);
  await page.getByRole('button', { name: 'Next' }).click();
  await expect(page.getByText('Step 2/4')).toBeVisible();
  await expect(frame).toHaveClass(/is-loading/);
  release();
  await expect(frame).not.toHaveClass(/is-loading/);
  await context.close();
});

test('gym guide closes from Back or outside, keeps the screen and locks the page', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('./#/gym', { waitUntil: 'domcontentloaded' });
  await page.goto('./#/gym/ppl');
  const trigger = page.getByRole('button', { name: 'View guide for Incline Bench Press' });
  const guide = page.getByRole('dialog');
  await trigger.click();
  await expect(guide).toBeVisible();
  const top = await page.evaluate(() => scrollY);
  await page.mouse.move(195, 835);
  await page.mouse.wheel(0, 500);
  await page.waitForTimeout(200);
  expect(await page.evaluate(() => scrollY)).toBe(top);
  await page.goBack();
  await expect(guide).toHaveCount(0);
  await expect(page).toHaveURL(/#\/gym\/ppl$/);
  await expect(trigger).toBeFocused();
  await trigger.click();
  await guide.getByRole('heading').click();
  await expect(guide).toBeVisible();
  await page.mouse.click(5, 5);
  await expect(guide).toHaveCount(0);
  await expect(page).toHaveURL(/#\/gym\/ppl$/);
  // Closing consumed the guide's history entry, so Back now leaves the split as usual.
  await page.waitForFunction(() => !history.state?.gymGuide);
  await page.goBack();
  await expect(page).toHaveURL(/#\/gym$/);
});

test('Back and Forward restore one guide entry without redundant navigation', async ({ page }) => {
  await page.goto('./#/gym', { waitUntil: 'domcontentloaded' });
  await page.goto('./#/gym/ppl');
  const trigger = page.getByRole('button', { name: 'View guide for Incline Bench Press' });
  const guide = page.getByRole('dialog', { name: 'Incline Bench Press' });
  const initialLength = await page.evaluate(() => history.length);
  await trigger.click();
  await expect(guide).toBeVisible();
  const openLength = await page.evaluate(() => history.length);
  expect(openLength).toBe(initialLength + 1);
  await page.goBack();
  await expect(guide).toHaveCount(0);
  await expect(trigger).toBeFocused();
  await page.goForward();
  await expect(guide).toBeVisible();
  expect(await page.evaluate(() => history.length)).toBe(openLength);
  await guide.getByRole('button', { name: 'Close exercise guide' }).click();
  await expect(guide).toHaveCount(0);
  await expect(trigger).toBeFocused();
  await page.waitForFunction(() => !history.state?.gymGuide);
  await page.goBack();
  await expect(page).toHaveURL(/#\/gym$/);
  await page.goForward();
  await expect(page).toHaveURL(/#\/gym\/ppl$/);
  await expect(guide).toHaveCount(0);
  await page.goForward();
  await expect(guide).toBeVisible();
  expect(await page.evaluate(() => history.length)).toBe(openLength);
  await page.keyboard.press('Escape');
  await expect(guide).toHaveCount(0);
  await page.waitForFunction(() => !history.state?.gymGuide);
  await page.goBack();
  await expect(page).toHaveURL(/#\/gym$/);
});

test('failed illustration leaves a readable fallback and the next frame recovers', async ({
  browser,
}) => {
  const context = await browser.newContext({ serviceWorkers: 'block' });
  const page = await context.newPage();
  try {
    await page.route('**/demos/jump-squat/2.webp', (route) => route.abort());
    await page.route('**/exercises/gym-incline-bench-press.webp', (route) => route.abort());
    await page.goto('./#/exercise/jump-squat', { waitUntil: 'domcontentloaded' });
    await page.locator('.demo summary').click();
    const panel = page.locator('.demo[open]');
    await expect
      .poll(() => panel.locator('img').evaluate((img: HTMLImageElement) => img.naturalWidth))
      .toBe(416);
    await panel.getByRole('button', { name: 'Next' }).click();
    await expect(panel.getByText('Step 2/4')).toBeVisible();
    await expect(
      panel.getByText('Illustration unavailable. Follow the written step.'),
    ).toBeVisible();
    await expect(panel.locator('img')).toBeHidden();
    await expect(panel.locator('.demo__caption')).not.toBeEmpty();
    await panel.getByRole('button', { name: 'Next' }).click();
    await expect(panel.getByText('Step 3/4')).toBeVisible();
    await expect(
      panel.getByText('Illustration unavailable. Follow the written step.'),
    ).toBeHidden();
    await expect
      .poll(() => panel.locator('img').evaluate((img: HTMLImageElement) => img.naturalWidth))
      .toBe(416);
    await page.goto('./#/gym/ppl');
    await page.getByRole('button', { name: 'View guide for Incline Bench Press' }).click();
    const guide = page.getByRole('dialog', { name: 'Incline Bench Press' });
    await expect(
      guide.getByText('Illustration unavailable. Follow the written steps.'),
    ).toBeVisible();
    await expect(guide.locator('.gym-guide__steps li')).toHaveCount(3);
  } finally {
    await context.close();
  }
});
