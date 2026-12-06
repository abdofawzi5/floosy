import { test, expect } from '@playwright/test';

test('/ shows the sign-in page when signed out', async ({ page }) => {
  // Arrange
  const title = page.getByRole('heading', { name: 'Sign in' });

  // Act
  await page.goto('/');

  // Assert
  await expect(title).toBeVisible();
});
