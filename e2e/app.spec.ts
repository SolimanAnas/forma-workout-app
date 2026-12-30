import { test, expect } from '@playwright/test';

// Serial + shared server: avoids SW/preview contention across parallel workers.
test.describe.configure({ mode: 'serial' });

test.describe('Forma PWA', () => {
  test('loads the shell and navigates between screens', async ({ page }) => {
    await page.goto('./', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('.app-header__brand')).toHaveText('FORMA');

    await page.locator('.app-nav__item[href="#/workout"]').click();
    await expect(page.locator('.screen__title')).toHaveText('Workout');
    await expect(page.locator('a.pick-btn')).toHaveCount(18);
    await expect(page.locator('a.pick-btn').first()).toHaveAttribute('href', /#\/exercise\//);
    await expect(page.locator('.app-nav__item[href="#/workout"]')).toHaveAttribute(
      'aria-current',
      'page',
    );

    // Search narrows the library; the old Exercises link still lands here.
    await page.locator('input[type="search"]').fill('plank');
    await expect(page.locator('a.pick-btn:visible')).toHaveCount(2);
    await page.goto('./#/exercises', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('.screen__title')).toHaveText('Workout');

    await page.locator('.app-nav__item[href="#/calendar"]').click();
    await expect(page.locator('.screen__title')).toHaveText('Calendar');
  });

  test('opening an exercise shows its detail page with how-to and start', async ({ page }) => {
    await page.goto('./#/workout', { waitUntil: 'domcontentloaded' });
    await page.locator('a.pick-btn').first().click();
    await expect(page.locator('.ex-hero__name')).toBeVisible();
    await expect(page.locator('.howto li').first()).toBeVisible();
    await expect(page.locator('button.btn--primary', { hasText: 'Start' })).toBeVisible();
  });

  test('registers a service worker and works offline after first load', async ({
    page,
    context,
  }) => {
    await page.goto('./', { waitUntil: 'domcontentloaded' });
    // Wait for the SW to be ready and controlling (clientsClaim).
    await page.waitForFunction(() => navigator.serviceWorker?.ready.then(() => true), null, {
      timeout: 15_000,
    });
    await page.waitForFunction(() => navigator.serviceWorker.controller !== null, null, {
      timeout: 15_000,
    });

    await context.setOffline(true);
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.locator('.app-header__brand')).toHaveText('FORMA');
    await context.setOffline(false);
  });

  test('launches an active workout with a dominant rep count and hides the nav (no-touch)', async ({
    page,
  }) => {
    await page.goto('./#/settings', { waitUntil: 'domcontentloaded' });
    await page.locator('#f-sensor-counting').uncheck();
    await page.goto('./#/exercise/pushup', { waitUntil: 'domcontentloaded' });
    await page.locator('.segmented__btn', { hasText: 'Free' }).click();
    await page
      .locator('.pwa-banner button')
      .click({ timeout: 1500 })
      .catch(() => {});
    await page.locator('button.btn--primary', { hasText: 'Start' }).click();

    await expect(page.locator('.workout .rep-count')).toBeVisible();
    await expect(page.locator('.workout__exercise')).toContainText('Push-up');
    // During an active workout the app chrome is hidden (spec §19/§33).
    await expect(page.locator('.app-nav')).toBeHidden();
  });

  test('tap-to-count increments reps and completes a workout', async ({ page }) => {
    await page.goto('./#/settings', { waitUntil: 'domcontentloaded' });
    await page.locator('#f-sensor-counting').uncheck();
    await page.goto('./#/exercise/pushup', { waitUntil: 'domcontentloaded' });
    await page.locator('.segmented__btn', { hasText: 'Free' }).click();
    await page
      .locator('.pwa-banner button')
      .click({ timeout: 1500 })
      .catch(() => {});
    await page.locator('input[type="number"]').first().fill('2'); // target 2 reps
    await page.locator('button.btn--primary', { hasText: 'Start' }).click();

    const stage = page.locator('.workout__stage.tappable');
    await expect(stage).toBeVisible();
    await page.waitForTimeout(2600); // let the 3-2-1 countdown finish
    await stage.click({ position: { x: 40, y: 40 } });
    await stage.click({ position: { x: 40, y: 40 } });

    await expect(page.locator('.screen__title')).toHaveText('Workout complete');
  });
});
