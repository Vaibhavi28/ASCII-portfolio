// Dev season switch: hidden on narrow screens, key D brings it back.
import { expect, test } from '@playwright/test';

test('hidden below 700px wide, D shows and hides it', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  const panel = page.locator('.dev-season-switch');
  await expect(panel).toBeAttached();
  await expect(panel).toBeHidden();

  await page.keyboard.press('d');
  await expect(panel).toBeVisible();
  await page.keyboard.press('d');
  await expect(panel).toBeHidden();
});

test('shown as usual on wider screens', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/');
  await expect(page.locator('.dev-season-switch')).toBeVisible();
});
