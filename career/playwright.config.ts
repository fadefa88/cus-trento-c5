import { defineConfig, devices } from '@playwright/test';

// Le prove girano contro _site servito in locale: prima serve "npm run build".
const PORT = 4179;

export default defineConfig({
  testDir: './e2e',
  outputDir: './test-results',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: 0,
  reporter: [['list']],
  timeout: 120_000,
  use: { baseURL: `http://127.0.0.1:${PORT}`, locale: 'it-IT', trace: 'retain-on-failure' },
  webServer: {
    command: `node scripts/serve-site.mjs --port ${PORT}`,
    cwd: import.meta.dirname,
    url: `http://127.0.0.1:${PORT}/career/`,
    reuseExistingServer: !process.env.CI,
    timeout: 30_000,
  },
  projects: [
    { name: 'chromium-telefono', use: { ...devices['Pixel 7'] } },
    { name: 'chromium-desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } } },
    { name: 'webkit-iphone', use: { ...devices['iPhone 14'] } },
  ],
});
