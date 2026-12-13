import { defineConfig } from '@playwright/test';

const baseURL = process.env.MARKETING_TEST_URL;
if (!baseURL || !/^http:\/\/127\.0\.0\.1:\d+$/.test(baseURL))
  throw new Error('Run through the local production marketing gate.');

export default defineConfig({
  testDir: './tests/e2e',
  testMatch: 'marketing.spec.ts',
  workers: 1,
  retries: 0,
  forbidOnly: true,
  reporter: 'line',
  outputDir: 'output/playwright/marketing-results',
  use: {
    baseURL,
    browserName: 'chromium',
    channel: process.env.MARKETING_USE_CHROME === '1' ? 'chrome' : undefined,
  },
});
