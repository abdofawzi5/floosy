import { test, expect } from '@playwright/test';
import { openSignedIn } from './support/app';
import { checkinTables } from './fixtures/checkin';

test.use({ colorScheme: 'light' });

test('Start opens the uncategorised card first', async ({ page }) => {
  // Arrange
  await openSignedIn(page, { tables: checkinTables(), hash: '#checkin' });

  // Act
  await page.getByRole('button', { name: 'Start check-in' }).click();

  // Assert
  await expect(page.getByRole('group', { name: 'Sample Shop' })).toBeVisible();
});

test('with the checkin flag off the route goes back to Overview', async ({ page }) => {
  // Arrange / Act
  await openSignedIn(page, { hash: '#checkin' });

  // Assert
  await expect(page).toHaveURL(/#overview$/);
});
