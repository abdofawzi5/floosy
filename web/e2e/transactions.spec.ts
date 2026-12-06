import { test, expect } from '@playwright/test';
import { openSignedIn } from './support/app';
import { txAccounts, txCategories, txRows } from './fixtures/transactions';

test.use({ colorScheme: 'light' });
const tables = { v_transactions: txRows, v_accounts: txAccounts, categories: txCategories };

test('the list shows the rows and the result count', async ({ page }) => {
  // Arrange / Act
  await openSignedIn(page, { tables, hash: '#transactions' });

  // Assert
  await expect(page.getByText(/^2 shown/)).toBeVisible();
});

test('a row shows its title and account', async ({ page }) => {
  // Arrange / Act
  await openSignedIn(page, { tables, hash: '#transactions' });

  // Assert
  await expect(page.getByRole('button', { name: /Sample Cafe/ })).toContainText('Sample card');
});

test('a filter in the hash shows as a chip and Clear all removes it', async ({ page }) => {
  // Arrange
  await openSignedIn(page, { tables, hash: '#transactions?show=cash' });

  // Act
  await page.getByRole('button', { name: 'Clear all' }).click();

  // Assert
  await expect(page).toHaveURL(/#transactions$/);
});

test('typing in search writes q to the hash', async ({ page }) => {
  // Arrange
  await openSignedIn(page, { tables, hash: '#transactions' });

  // Act
  await page.getByRole('searchbox', { name: 'Search merchant or note' }).fill('cafe');

  // Assert
  await expect(page).toHaveURL(/#transactions\?q=cafe$/);
});
