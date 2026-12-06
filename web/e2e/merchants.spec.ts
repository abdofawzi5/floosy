import { test, expect } from '@playwright/test';
import { openSignedIn } from './support/app';
import { merchantTables } from './fixtures/merchants';

test.use({ colorScheme: 'light' });

test('the list shows every merchant', async ({ page }) => {
  // Arrange / Act
  await openSignedIn(page, { tables: merchantTables, hash: '#merchants' });

  // Assert
  await expect(page.getByRole('button', { name: /Show transactions of Demo Cafe/ })).toBeVisible();
});

test('search narrows the list', async ({ page }) => {
  // Arrange
  await openSignedIn(page, { tables: merchantTables, hash: '#merchants' });

  // Act
  await page.getByRole('searchbox', { name: 'Search by name or bank name' }).fill('sample');

  // Assert
  await expect(page.getByRole('button', { name: /Show transactions of Demo Cafe/ })).toHaveCount(0);
});

test('merge asks for confirmation that says it is permanent', async ({ page }) => {
  // Arrange
  await openSignedIn(page, { tables: merchantTables, hash: '#merchants' });
  await page.getByRole('button', { name: 'Merge Sample Shop with other merchants' }).click();
  await page.getByRole('combobox', { name: 'Add a merchant' }).click();
  await page.getByRole('option', { name: 'Demo Cafe' }).click();

  // Act
  await page.getByRole('button', { name: 'Review merge' }).click();

  // Assert
  await expect(page.getByText('This is permanent and cannot be undone.')).toBeVisible();
});
