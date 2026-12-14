// Phone nav menu with JavaScript off: the <details> menu still works.
import { expect, test } from '@playwright/test';
import { expectLandedBelowBar } from './helpers';

test('opens, navigates below the bar and closes with no JavaScript', async ({ page }) => {
  await page.goto('/');
  const menu = page.locator('details.site-menu');
  const toggle = page.locator('.site-menu__toggle');

  await expect(toggle).toContainText('~/vaibhavi');
  await expect(page.locator('.site-nav__links')).toBeHidden();

  await toggle.tap();
  await expect(menu).toHaveAttribute('open', '');
  await expect(page.locator('.site-menu__links a')).toHaveCount(6);

  await page.locator('.site-menu__links a[href="#skills"]').tap();
  await expectLandedBelowBar(page, 'skills');

  // Without the script the menu stays open after a pick; the toggle closes it.
  await toggle.tap();
  await expect(menu).not.toHaveAttribute('open', '');
});

test('keyboard opens it with no JavaScript', async ({ page }) => {
  await page.goto('/');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  await expect(page.locator('.site-menu__toggle')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('details.site-menu')).toHaveAttribute('open', '');
});
