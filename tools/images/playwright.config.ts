// Config for npm run images (see images.spec.ts). Separate from the
// browser checks so npm run test:e2e never rewrites the images.
import { defineConfig, devices } from '@playwright/test';

const DEV = 'http://localhost:5175';

export default defineConfig({
  testDir: '.',
  testMatch: 'images.spec.ts',
  reporter: 'list',
  use: {
    ...devices['Desktop Chrome'],
    baseURL: DEV,
    deviceScaleFactor: 1,
  },
  webServer: {
    command: 'npm run dev -- --port 5175 --strictPort',
    url: DEV,
    reuseExistingServer: false,
    timeout: 60_000,
  },
});
