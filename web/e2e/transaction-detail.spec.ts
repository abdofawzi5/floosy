import { test, expect } from '@playwright/test';
import { openSignedIn } from './support/app';
import { reportTables } from './fixtures/report';
import { txAccounts, txCategories, txRows } from './fixtures/transactions';

test.use({ colorScheme: 'light' });
// The mock ignores filters, so the detail read gets one row.
const tables = { v_transactions: [txRows[0]], v_accounts: txAccounts, categories: txCategories };

test('clicking a transaction row opens its detail dialog', async ({ page }) => {
  // Arrange
  await openSignedIn(page, { tables, hash: '#transactions' });

  // Act
  await page.getByRole('button', { name: /Sample Cafe/ }).click();

  // Assert
  await expect(page.getByRole('dialog', { name: 'Transaction' })).toBeVisible();
});

test('the detail dialog of a bank row offers Save', async ({ page }) => {
  // Arrange
  await openSignedIn(page, { tables, hash: '#transactions' });

  // Act
  await page.getByRole('button', { name: /Sample Cafe/ }).click();

  // Assert
  await expect(page.getByRole('button', { name: 'Save' })).toBeEnabled();
});

test('the detail dialog closes with Cancel', async ({ page }) => {
  // Arrange
  await openSignedIn(page, { tables, hash: '#transactions' });
  await page.getByRole('button', { name: /Sample Cafe/ }).click();

  // Act
  await page.getByRole('button', { name: 'Cancel' }).click();

  // Assert
  await expect(page.getByRole('dialog')).toHaveCount(0);
});

test('a biggest-transaction row on the report opens the detail dialog', async ({ page }) => {
  // Arrange
  await openSignedIn(page, { tables: reportTables, hash: '#report?from=2026-11-01&to=2026-11-30' });

  // Act
  await page.getByRole('button', { name: /Sample Shop, EGP −120/ }).click();

  // Assert
  await expect(page.getByRole('dialog', { name: 'Transaction' })).toBeVisible();
});
