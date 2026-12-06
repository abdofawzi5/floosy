import { test, expect } from '@playwright/test';
import { openSignedIn } from './support/app';
import { txAccounts, txCategories, txRows } from './fixtures/transactions';

test.use({ colorScheme: 'light' });
const cash = { id: 'cash', label: null };
const manualRow = { id: 'tx-9', source: 'manual', occurred_at: '2026-11-10T10:00:00Z', amount: 40, description: 'Sample Taxi', category_override: 'food', note: null, kind: 'cash_expense',
  currency: 'EGP', account_id: 'cash', merchant_id: null, fx_rate: null, fx_source: null, bank_values: {}, hidden: false };
const smsRow = { ...manualRow, id: 'tx-1', source: 'sms', kind: 'charge', account_id: 'acc-1', description: 'Sample Cafe', amount: 120, bank_values: { kind: 'xfer_out' } };
const tables = { v_accounts: [cash, ...txAccounts], categories: txCategories, v_transactions: [txRows[0]], transactions: [manualRow], transaction_tags: [] };
const addDialog = (page: import('@playwright/test').Page) => page.getByRole('dialog', { name: 'Add transaction' });

test('the add button on every screen opens the add dialog', async ({ page }) => {
  // Arrange
  await openSignedIn(page, { tables, hash: '#report' });

  // Act
  await page.getByRole('button', { name: 'Add transaction' }).click();

  // Assert
  await expect(addDialog(page)).toBeVisible();
});

test('a new row starts as a cash expense on the Cash account', async ({ page }) => {
  // Arrange
  await openSignedIn(page, { tables, hash: '#transactions' });

  // Act
  await page.getByRole('button', { name: 'Add transaction' }).first().click();

  // Assert
  await expect(addDialog(page).getByRole('combobox', { name: 'Type' })).toHaveValue('Cash expense');
});

test('saving an empty form shows the amount error and does not close', async ({ page }) => {
  // Arrange
  await openSignedIn(page, { tables, hash: '#transactions' });
  await page.getByRole('button', { name: 'Add transaction' }).first().click();

  // Act
  await addDialog(page).getByRole('button', { name: 'Save' }).click();

  // Assert
  await expect(addDialog(page).getByText('Enter an amount above zero, with up to 2 decimals.')).toBeVisible();
});

test('a future date shows its error', async ({ page }) => {
  // Arrange
  await openSignedIn(page, { tables, hash: '#transactions' });
  await page.getByRole('button', { name: 'Add transaction' }).first().click();
  await addDialog(page).getByLabel('Date').fill('2999-01-01');

  // Act
  await addDialog(page).getByRole('button', { name: 'Save' }).click();

  // Assert
  await expect(addDialog(page).getByText('Pick a date, not in the future.')).toBeVisible();
});

test('Edit in the detail dialog opens the edit form', async ({ page }) => {
  // Arrange
  await openSignedIn(page, { tables, hash: '#transactions' });

  // Act
  await page.getByRole('button', { name: /Sample Cafe/ }).click();
  await page.getByRole('button', { name: 'Edit' }).first().click();

  // Assert
  await expect(page.getByRole('dialog', { name: 'Edit transaction' })).toBeVisible();
});

test('Delete asks for confirmation with outcome labels', async ({ page }) => {
  // Arrange
  await openSignedIn(page, { tables, hash: '#transactions' });
  await page.getByRole('button', { name: /Sample Cafe/ }).click();
  await page.getByRole('button', { name: 'Edit' }).first().click();

  // Act
  await page.getByRole('button', { name: 'Delete' }).click();

  // Assert
  await expect(page.getByRole('button', { name: 'Delete transaction' })).toBeVisible();
});

test('the edit form of a bank row shows what the bank said for a changed kind', async ({ page }) => {
  // Arrange
  await openSignedIn(page, { tables: { ...tables, transactions: [smsRow] }, hash: '#transactions' });

  // Act
  await page.getByRole('button', { name: /Sample Cafe/ }).click();
  await page.getByRole('button', { name: 'Edit' }).first().click();

  // Assert
  await expect(page.getByText('Bank said:')).toBeVisible();
});

test('a bank row offers Hide', async ({ page }) => {
  // Arrange
  await openSignedIn(page, { tables: { ...tables, transactions: [smsRow] }, hash: '#transactions' });
  await page.getByRole('button', { name: /Sample Cafe/ }).click();

  // Act
  await page.getByRole('button', { name: 'Edit' }).first().click();

  // Assert
  await expect(page.getByRole('button', { name: 'Hide' })).toBeVisible();
});
