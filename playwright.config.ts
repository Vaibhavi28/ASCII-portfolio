// Browser checks for the phone nav menu and the dev season switch.
// Chromium only. Get the browser once with npm run test:e2e:install, then
// run npm run test:e2e.
import { defineConfig, devices } from '@playwright/test';

const PREVIEW = 'http://localhost:4173';
const DEV = 'http://localhost:5174';

// A phone-sized Chromium (Pixel 7 size, touch, mobile viewport).
const phone = {
  ...devices['Pixel 7'],
  viewport: { width: 390, height: 844 },
};

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  reporter: 'list',
  use: {
    baseURL: PREVIEW,
    // Calm, still scene: the checks are about the page, not the animation.
    reducedMotion: 'reduce',
  },
  projects: [
    { name: 'phone', testMatch: ['nav-phone.spec.ts', 'csp.spec.ts'], use: phone },
    {
      name: 'phone-nojs',
      testMatch: 'nav-nojs.spec.ts',
      use: { ...phone, javaScriptEnabled: false },
    },
    {
      name: 'desktop',
      testMatch: ['nav-desktop.spec.ts', 'seo.spec.ts', 'csp.spec.ts'],
      use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 } },
    },
    {
      name: 'dev',
      testMatch: 'dev-panel.spec.ts',
      use: { ...devices['Desktop Chrome'], baseURL: DEV },
    },
  ],
  webServer: [
    {
      // The built site with the placeholder SITE_URL allowed, served with
      // the live CSP (see vite.config.ts).
      command: 'npm run build:local && npm run preview -- --port 4173 --strictPort',
      url: PREVIEW,
      reuseExistingServer: false,
      timeout: 120_000,
    },
    {
      // The dev server, only for the dev season switch check.
      command: 'npm run dev -- --port 5174 --strictPort',
      url: DEV,
      reuseExistingServer: false,
      timeout: 60_000,
    },
  ],
});
