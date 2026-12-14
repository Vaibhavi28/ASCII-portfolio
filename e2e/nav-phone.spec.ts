// Phone nav menu with JavaScript on.
import { expect, test } from '@playwright/test';
import { SECTIONS, box, expectLandedBelowBar } from './helpers';

test.beforeEach(async ({ page }) => {
  await page.goto('/');
});

test('the bar shows ~/vaibhavi and a menu label, not the row of links', async ({ page }) => {
  const toggle = page.locator('.site-menu__toggle');
  await expect(toggle).toBeVisible();
  await expect(toggle).toContainText('~/vaibhavi');
  await expect(toggle).toContainText('menu');
  await expect(page.locator('.site-nav__links')).toBeHidden();
  await expect(page.locator('.site-nav__home')).toBeHidden();
  await expect(page.locator('.site-menu__links')).toBeHidden();
});

test('keyboard: Enter and Space toggle it, every link shows a whole focus ring', async ({
  page,
}) => {
  const menu = page.locator('details.site-menu');
  const toggle = page.locator('.site-menu__toggle');

  // Skip link first, then the menu toggle.
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  await expect(toggle).toBeFocused();

  await page.keyboard.press('Enter');
  await expect(menu).toHaveAttribute('open', '');
  await page.keyboard.press('Space');
  await expect(menu).not.toHaveAttribute('open', '');
  await page.keyboard.press('Space');
  await expect(menu).toHaveAttribute('open', '');

  const list = page.locator('.site-menu__links');
  const listBox = await box(list);
  const viewport = page.viewportSize();
  if (!viewport) throw new Error('No viewport');
  let lastY = -1;
  let firstX: number | null = null;

  for (const id of SECTIONS) {
    await page.keyboard.press('Tab');
    const link = list.locator(`a[href="#${id}"]`);
    await expect(link).toBeFocused();
    await expect(link).toHaveText(id);

    const ring = await link.evaluate((a) => {
      const s = getComputedStyle(a);
      return { style: s.outlineStyle, width: parseFloat(s.outlineWidth) };
    });
    expect(ring.style).not.toBe('none');
    expect(ring.width).toBeGreaterThanOrEqual(2);

    // A vertical list: same left edge, each one lower than the last, and
    // fully inside the open panel and the screen (so the ring is not cut off).
    const b = await box(link);
    firstX ??= b.x;
    expect(b.x).toBe(firstX);
    expect(b.y).toBeGreaterThan(lastY);
    lastY = b.y;
    expect(b.y).toBeGreaterThanOrEqual(listBox.y);
    expect(b.y + b.height).toBeLessThanOrEqual(listBox.y + listBox.height);
    expect(b.x + b.width).toBeLessThanOrEqual(viewport.width);
  }
});

test('picking a link closes the menu and lands below the bar', async ({ page }) => {
  const menu = page.locator('details.site-menu');
  await page.locator('.site-menu__toggle').tap();
  await expect(menu).toHaveAttribute('open', '');
  await page.locator('.site-menu__links a[href="#experience"]').tap();
  await expect(menu).not.toHaveAttribute('open', '');
  await expectLandedBelowBar(page, 'experience');
});

test('Escape closes the menu and puts focus back on the toggle', async ({ page }) => {
  const menu = page.locator('details.site-menu');
  const toggle = page.locator('.site-menu__toggle');
  await toggle.focus();
  await page.keyboard.press('Enter');
  await expect(menu).toHaveAttribute('open', '');
  await page.keyboard.press('Tab');
  await expect(page.locator('.site-menu__links a').first()).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(menu).not.toHaveAttribute('open', '');
  await expect(toggle).toBeFocused();
});

test('a tap on plain text outside closes the menu and leaves the page alone', async ({ page }) => {
  const menu = page.locator('details.site-menu');
  const toggle = page.locator('.site-menu__toggle');
  await toggle.tap();
  await expect(menu).toHaveAttribute('open', '');
  const scrollBefore = await page.evaluate(() => window.scrollY);

  // The bottom of the intro panel, well below the open list.
  await page
    .locator('.panel--intro p')
    .last()
    .tap({ position: { x: 10, y: 5 } });
  await expect(menu).not.toHaveAttribute('open', '');
  await expect(toggle).not.toBeFocused();
  expect(await page.evaluate(() => window.scrollY)).toBe(scrollBefore);
  await expect(page).not.toHaveURL(/#/);
});

test('a tap on a link outside closes the menu and still follows the link', async ({ page }) => {
  const menu = page.locator('details.site-menu');
  // The in-page "Published at ACM SIGCITE '26" link in the projects panel.
  const outside = page.locator('#projects a[href="#publication"]');
  await outside.evaluate((a) => a.scrollIntoView({ block: 'end' }));
  await page.locator('.site-menu__toggle').tap();
  await expect(menu).toHaveAttribute('open', '');

  // The link must sit below the open list for this to be a tap outside it.
  const listBox = await box(page.locator('.site-menu__links'));
  expect((await box(outside)).y).toBeGreaterThan(listBox.y + listBox.height);

  await outside.tap();
  await expect(menu).not.toHaveAttribute('open', '');
  await expectLandedBelowBar(page, 'publication');
});
