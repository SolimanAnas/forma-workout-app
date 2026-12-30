import { chromium } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
const base = 'http://127.0.0.1:4173/forma-workout-app/';
await mkdir('screenshots', { recursive: true });
const browser = await chromium.launch({ headless: true });
try {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, colorScheme: 'light' });
  const page = await context.newPage();
  async function open(path) {
    await page.goto(base + '#/' + path, { waitUntil: 'domcontentloaded' });
    await page.locator('.screen').waitFor({ state: 'visible' });
    await page.evaluate(() => document.fonts.ready);
    const banner = page.locator('.pwa-banner button');
    if (await banner.isVisible()) await banner.click();
  }
  async function capture(name, fullPage = false) {
    await page.evaluate(async () => {
      await Promise.all([...document.images].filter(img => img.getBoundingClientRect().bottom > 0 && img.getBoundingClientRect().top < innerHeight).map(img => img.decode().catch(() => {})));
    });
    await page.screenshot({path: 'screenshots/' + name + '.jpg', type: 'jpeg', quality: 85, fullPage, animations: 'disabled'});
  }
  await open('settings');
  await page.getByRole('button', { name: 'Light', exact: true }).click();
  await open('workout');
  await page.locator('[data-filter="strength"]').click();
  await page.locator('a[href="#/exercise/wall-pushup"]').scrollIntoViewIfNeeded();
  await page.locator('a[href="#/exercise/chair-squat"]').scrollIntoViewIfNeeded();
  await capture('Forma-gallery-strength');
  await open('exercise/wall-pushup');
  await page.locator('.guide-art--photo').evaluate(img => img.decode());
  await capture('Forma-wall-push-up', true);
  await open('exercise/dead-bug');
  await page.locator('.guide-art--photo').evaluate(img => img.decode());
  await capture('Forma-dead-bug', true);
  await open('settings');
  await page.getByRole('button', { name: 'Dark', exact: true }).click();
  await open('exercise/glute-bridge');
  await page.locator('.guide-art--photo').evaluate(img => img.decode());
  await capture('Forma-glute-bridge-dark', true);
  await context.close();
} finally { await browser.close(); }
