// Shared helpers for the browser checks.
import { expect, type Locator, type Page } from '@playwright/test';

// The section links, in page order (the same list as build/render-content.ts).
export const SECTIONS = [
  'projects',
  'publication',
  'experience',
  'skills',
  'education',
  'contact',
] as const;

export async function box(
  locator: Locator,
): Promise<{ x: number; y: number; width: number; height: number }> {
  const b = await locator.boundingBox();
  if (!b) throw new Error('Element has no box (not visible)');
  return b;
}

// Bottom edge of the fixed top bar.
export async function barBottom(page: Page): Promise<number> {
  const b = await box(page.locator('.site-header'));
  return b.y + b.height;
}

// The section the hash points at starts below the top bar, not under it.
export async function expectLandedBelowBar(page: Page, id: string): Promise<void> {
  await expect(page).toHaveURL(new RegExp(`#${id}$`));
  const bottom = await barBottom(page);
  await expect
    .poll(async () => (await box(page.locator(`#${id}`))).y, { message: `#${id} below bar` })
    .toBeGreaterThanOrEqual(bottom - 1);
  // And it actually scrolled there, so its top is near the top of the screen.
  expect((await box(page.locator(`#${id}`))).y).toBeLessThan(bottom + 40);
}
