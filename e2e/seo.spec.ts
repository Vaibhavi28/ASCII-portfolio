// Head tags, link preview image, icons, robots.txt and sitemap.xml.
import { expect, test, type Page } from '@playwright/test';
import { SITE_URL } from '../build/site';

async function meta(page: Page, selector: string): Promise<string> {
  const value = await page.locator(selector).getAttribute('content');
  if (value === null) throw new Error(`Missing ${selector}`);
  return value;
}

// The body of a response as bytes. Playwright returns a Node Buffer, which
// is a Uint8Array; the project has no Node types, so say so here.
async function bytes(response: { body(): Promise<unknown> }): Promise<Uint8Array> {
  const body = await response.body();
  if (!(body instanceof Uint8Array)) throw new Error('Expected bytes');
  return body;
}

// Width and height from a PNG's header.
function pngSize(body: Uint8Array): { width: number; height: number } {
  expect(String.fromCharCode(...body.subarray(1, 4))).toBe('PNG');
  const view = new DataView(body.buffer, body.byteOffset, body.byteLength);
  return { width: view.getUint32(16), height: view.getUint32(20) };
}

test('title, description, canonical link and preview tags', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveTitle('Vaibhavi Kathepuri | Cybersecurity, Red Team, AI Security');
  expect(await meta(page, 'meta[name="description"]')).not.toBe('');

  const canonical = page.locator('link[rel="canonical"]');
  await expect(canonical).toHaveCount(1);
  await expect(canonical).toHaveAttribute('href', `${SITE_URL}/`);
  expect(await meta(page, 'meta[property="og:url"]')).toBe(`${SITE_URL}/`);

  for (const selector of ['meta[property="og:image"]', 'meta[name="twitter:image"]']) {
    expect(await meta(page, selector)).toBe(`${SITE_URL}/og-image.png`);
  }
  expect(await meta(page, 'meta[property="og:image:width"]')).toBe('1200');
  expect(await meta(page, 'meta[property="og:image:height"]')).toBe('630');
  expect(await meta(page, 'meta[name="twitter:card"]')).toBe('summary_large_image');
  for (const selector of [
    'meta[property="og:title"]',
    'meta[property="og:description"]',
    'meta[property="og:image:alt"]',
    'meta[name="twitter:title"]',
    'meta[name="twitter:description"]',
    'meta[name="twitter:image:alt"]',
  ]) {
    expect(await meta(page, selector)).not.toBe('');
  }
});

test('the preview image is a 1200 by 630 PNG', async ({ request }) => {
  const response = await request.get('/og-image.png');
  expect(response.status()).toBe(200);
  expect(response.headers()['content-type']).toBe('image/png');
  expect(pngSize(await bytes(response))).toEqual({ width: 1200, height: 630 });
});

test('every icon in the head is served', async ({ page, request }) => {
  await page.goto('/');
  const hrefs = await page
    .locator('link[rel="icon"], link[rel="apple-touch-icon"]')
    .evaluateAll((links) => links.map((l) => l.getAttribute('href') ?? ''));
  expect(hrefs).toEqual(['/favicon.svg', '/favicon-32.png', '/apple-touch-icon.png']);
  const sizes: Record<string, number> = { '/favicon-32.png': 32, '/apple-touch-icon.png': 180 };
  for (const href of hrefs) {
    const response = await request.get(href);
    expect(response.status(), href).toBe(200);
    const size = sizes[href];
    if (size) expect(pngSize(await bytes(response))).toEqual({ width: size, height: size });
  }
});

test('robots.txt and sitemap.xml point at SITE_URL', async ({ request }) => {
  const robots = await request.get('/robots.txt');
  expect(robots.status()).toBe(200);
  expect(await robots.text()).toContain(`Sitemap: ${SITE_URL}/sitemap.xml`);

  const sitemap = await request.get('/sitemap.xml');
  expect(sitemap.status()).toBe(200);
  expect(await sitemap.text()).toContain(`<loc>${SITE_URL}/</loc>`);
});
