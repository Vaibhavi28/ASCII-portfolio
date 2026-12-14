// npm run images: makes the committed images in public/ from our own
// pages and engine. Run it again when the scene, the content or the
// favicon changes, and commit the results.
//   og-image.png          1200 by 630 link preview (tools/images/og.html)
//   favicon-32.png        32 by 32 fallback for public/favicon.svg
//   apple-touch-icon.png  180 by 180 home screen icon
import { expect, test } from '@playwright/test';

test('og-image.png', async ({ page }) => {
  await page.setViewportSize({ width: 1200, height: 630 });
  await page.goto('/tools/images/og.html');
  await expect(page.locator('html')).toHaveAttribute('data-ready', 'true');
  await page.screenshot({ path: 'public/og-image.png' });
});

for (const [file, size] of [
  ['favicon-32.png', 32],
  ['apple-touch-icon.png', 180],
] as const) {
  test(file, async ({ page }) => {
    await page.setViewportSize({ width: size, height: size });
    await page.goto('/tools/images/icon.html');
    await expect(page.locator('.icon')).toHaveJSProperty('complete', true);
    await page.screenshot({ path: `public/${file}`, omitBackground: true });
  });
}
