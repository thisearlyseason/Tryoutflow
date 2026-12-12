import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests/e2e',
  testMatch: 'event-desk.spec.ts',
  workers: 1,
  webServer: {
    command: 'npm exec -- next dev tests/fixtures/mobile-layout --webpack -H 127.0.0.1 -p 3197',
    url: 'http://127.0.0.1:3197/app/local/home',
  },
  use: { baseURL: 'http://127.0.0.1:3197' },
  projects: [
    { name: 'Desktop Chrome', use: { ...devices['Desktop Chrome'], channel: 'chrome' } },
    { name: 'Mobile Safari', use: devices['iPhone 15'] },
  ],
});
