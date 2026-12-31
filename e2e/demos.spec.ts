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
  expect(paths).toHaveLength(72);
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
  const summary = page.locator('summary', { hasText: 'Romanian Deadlift' }).first();
  await summary.click();
  await expect(panel.getByText('Step 1/3')).toBeVisible();
  await panel.getByRole('button', { name: 'Next' }).click();
  await expect(panel.locator('img')).toHaveAttribute('src', /gym-romanian-deadlift\/2.webp$/);
  await summary.click();
  await expect(search).toHaveValue('Romanian Deadlift');
  await expect(page.locator('.demo[open]')).toHaveCount(0);
});
