import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: 'e2e',
  use: { baseURL: 'http://127.0.0.1:4173' },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: [
    {
      command: 'npm run build && npm run preview -- --port 4173 --strictPort',
      url: 'http://127.0.0.1:4173/next.html',
      reuseExistingServer: !process.env.CI,
    },
    {
      // #theme-preview exists only in the dev build, so components.spec.ts runs against the dev server.
      command: 'npm run dev -- --port 5174 --strictPort --host 127.0.0.1',
      url: 'http://127.0.0.1:5174/next.html',
      reuseExistingServer: !process.env.CI,
    },
  ],
});
