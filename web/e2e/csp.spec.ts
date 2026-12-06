import { test, expect } from '@playwright/test';
import middleware from '../middleware';

// Runs the real Vercel middleware locally: / is answered by it, and it fetches /index.html from the preview server.
test.beforeEach(async ({ page }) => {
  await page.route((url) => url.pathname === '/', async (route) => {
    const response = await middleware(new Request(route.request().url()));
    await route.fulfill({
      status: response.status,
      headers: Object.fromEntries(response.headers),
      body: await response.text(),
    });
  });
});

test('/ renders MUI without a CSP violation', async ({ page }) => {
  // Arrange
  const violations: string[] = [];
  page.on('console', (message) => {
    if (message.text().includes('Content Security Policy')) violations.push(message.text());
  });
  await page.addInitScript(() => {
    document.addEventListener('securitypolicyviolation', (event) => {
      console.error(`Content Security Policy violation: ${event.violatedDirective}`);
    });
  });

  // Act
  await page.goto('/');
  // The theme's h4 is 16px (MUI default 34px): reaching it means the nonce'd Emotion styles applied.
  await page.waitForFunction(() => getComputedStyle(document.querySelector('h1') ?? document.body).fontSize === '16px');

  // Assert
  expect(violations).toEqual([]);
});

test('two loads of / get different nonces', async ({ page }) => {
  // Arrange
  const nonceMeta = page.locator('meta[name="csp-nonce"]');
  await page.goto('/');
  const first = await nonceMeta.getAttribute('content');

  // Act
  await page.reload();

  // Assert
  await expect(nonceMeta).not.toHaveAttribute('content', first ?? '');
});
