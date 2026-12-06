import { test, expect } from '@playwright/test';
import middleware from '../middleware';
import { mockSupabase, signIn } from './support/app';
import { settingsRow } from './fixtures/tables';
import { ROUTES } from '../src/services/routes';

// The app is served through the real middleware (the nonce CSP), as on Vercel; the preview server alone sends no CSP.
test.beforeEach(async ({ page }) => {
  await page.route((url) => url.pathname === '/', async (route) => {
    const response = await middleware(new Request(route.request().url()));
    await route.fulfill({ status: response.status, headers: Object.fromEntries(response.headers), body: await response.text() });
  });
});

const LOOKS = [
  { name: 'EN-light', lang: 'en', theme: 'light' },
  { name: 'AR-dark', lang: 'ar', theme: 'dark' },
] as const;

for (const look of LOOKS) {
  for (const route of ROUTES) {
    test(`#${route} in ${look.name} has no console error and no CSP violation`, async ({ page }) => {
      // Arrange
      const problems: string[] = [];
      page.on('console', (m) => { if (m.type() === 'error') problems.push(m.text()); });
      page.on('pageerror', (e) => problems.push(e.message));
      await page.addInitScript(({ lang, theme }) => {
        localStorage.setItem('floosy.lang', lang);
        localStorage.setItem('floosy.theme', theme);
        document.addEventListener('securitypolicyviolation', (e) => console.error(`CSP violation: ${e.violatedDirective} ${e.blockedURI}`));
      }, look);
      // The check-in route is a settings flag: turn it on so that route renders its own screen.
      await mockSupabase(page, { settings: [settingsRow({ checkin: true })] });
      await signIn(page);

      // Act
      await page.goto(`/#${route}`);
      await page.locator('main').waitFor();
      await page.getByRole('status', { name: 'Loading' }).first().waitFor({ state: 'detached' });

      // Assert
      expect(problems).toEqual([]);
    });
  }
}
