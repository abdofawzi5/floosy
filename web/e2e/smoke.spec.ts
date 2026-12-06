import { test, expect } from '@playwright/test';

test('next.html shows the Floosy title', async ({ page }) => {
  // Arrange
  const title = page.getByRole('heading', { name: 'Floosy' });

  // Act
  await page.goto('/next.html');

  // Assert
  await expect(title).toBeVisible();
});
