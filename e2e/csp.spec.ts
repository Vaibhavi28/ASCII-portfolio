// The built site runs under the live CSP ('self' only) with no violations
// and no console errors. Runs on phone and desktop.
import { expect, test } from '@playwright/test';

// Run the animated scene, not the reduced motion still frame.
test.use({ reducedMotion: 'no-preference' });

test('no CSP violations or console errors', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  page.on('pageerror', (error) => errors.push(error.message));

  const response = await page.goto('/');
  expect(response?.headers()['content-security-policy']).toContain("script-src 'self'");

  // Collect violations the page reports, then let the scene run a while.
  await page.evaluate(() => {
    const seen: string[] = [];
    document.addEventListener('securitypolicyviolation', (event) => {
      seen.push(`${event.violatedDirective} ${event.blockedURI}`);
    });
    Object.assign(window, { cspViolations: seen });
  });
  await page.waitForTimeout(3000);
  await page.mouse.wheel(0, 2000);
  await page.waitForTimeout(500);

  const violations = await page.evaluate(
    () => (window as unknown as { cspViolations: string[] }).cspViolations,
  );
  expect(violations).toEqual([]);
  expect(errors).toEqual([]);
  // The scene drew under the CSP.
  await expect(page.locator('canvas.ascii-canvas')).toHaveClass(/is-ready/);
});

test.describe('reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });

  test('the still frame is drawn once the page has loaded', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('canvas.ascii-canvas')).toHaveClass(/is-ready/);
  });
});
