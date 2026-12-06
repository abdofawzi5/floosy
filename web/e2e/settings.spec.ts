import { test, expect } from '@playwright/test';
import { openSignedIn } from './support/app';
import { settingsRow } from './fixtures/tables';

test('settings opens on View and the Features tab lists the flags', async ({ page }) => {
  // Arrange
  await openSignedIn(page, { tables: { settings: [settingsRow()] }, hash: '#settings' });

  // Act
  await page.getByRole('tab', { name: 'Features' }).click();

  // Assert
  await expect(page.getByRole('switch', { name: 'Weekly check-in' })).toBeVisible();
});
