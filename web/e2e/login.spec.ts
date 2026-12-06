import { test, expect } from '@playwright/test';

test('a refused sign-up (422) still shows "Check your email"', async ({ page }) => {
  // Arrange
  await page.route('**/auth/v1/otp**', (route) => route.fulfill({ status: 422, json: { code: 'otp_disabled', msg: 'Signups not allowed' } }));
  await page.goto('/next.html');

  // Act
  await page.getByLabel('Email').fill('someone@example.com');
  await page.getByRole('button', { name: 'Send link' }).click();

  // Assert
  await expect(page.getByRole('heading', { name: 'Check your email' })).toBeFocused();
});

test('a leftover ?code= is removed and the hash route kept', async ({ page }) => {
  // Arrange
  const target = '/next.html?code=made-up-code#transactions?cat=1';

  // Act
  await page.goto(target);

  // Assert
  await expect(page).toHaveURL(/\/next\.html#transactions\?cat=1$/);
});

test('an accepted sign-in request shows "Check your email"', async ({ page }) => {
  // Arrange
  await page.route('**/auth/v1/otp**', (route) => route.fulfill({ status: 200, json: {} }));
  await page.goto('/next.html');

  // Act
  await page.getByLabel('Email').fill('someone@example.com');
  await page.getByRole('button', { name: 'Send link' }).click();

  // Assert
  await expect(page.getByRole('heading', { name: 'Check your email' })).toBeVisible();
});
