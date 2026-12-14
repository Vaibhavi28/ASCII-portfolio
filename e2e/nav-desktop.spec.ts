// Desktop nav stays a single row of links; the phone menu is hidden.
import { expect, test } from '@playwright/test';
import { SECTIONS, box } from './helpers';

test('desktop shows the home link and one row of section links', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.site-menu')).toBeHidden();
  await expect(page.locator('.site-nav__home')).toHaveText('~/vaibhavi');

  const links = page.locator('.site-nav__links a');
  await expect(links).toHaveText([...SECTIONS]);
  const top = (await box(links.first())).y;
  for (const link of await links.all()) {
    await expect(link).toBeVisible();
    expect((await box(link)).y).toBe(top);
  }
});

test('the production build has no dev season switch', async ({ page }) => {
  await page.goto('/');
  await page.waitForLoadState('networkidle');
  await expect(page.locator('.dev-season-switch')).toHaveCount(0);
});
