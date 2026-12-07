import { test, expect, type Page } from '@playwright/test';
import { openSignedIn } from './support/app';
import { watchWrites } from './support/writes';
import { txAccounts, txCategories, txRows } from './fixtures/transactions';

test.use({ colorScheme: 'light' });

const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
const MANUAL_ID = 'manual:00000000-0000-4000-8000-0000000000aa';
const lockBody = { code: 'P0001', message: 'transaction is reviewed: mark it not reviewed first', hint: 'transaction_reviewed' };

// Fresh copies per test: the mocked database flips `reviewed` in place when a PATCH arrives.
const bankRow = (reviewed: boolean) => ({ ...txRows[0], reviewed });
const manualRow = (reviewed: boolean) => ({ ...txRows[0], id: MANUAL_ID, source: 'manual', kind: 'cash_expense', description: 'Sample Taxi', reviewed });
const baseTables = { v_accounts: txAccounts, categories: txCategories, transaction_tags: [] };

/** Records the URL of every PATCH, flips `reviewed` on the served rows like the database would. */
async function openWith(page: Page, rows: Array<{ reviewed: boolean }>, hash: string, reply?: { status: number; json: unknown }) {
  const patches: string[] = [];
  page.on('request', (r) => { if (r.method() === 'PATCH') patches.push(decodeURIComponent(r.url())); });
  await openSignedIn(page, { tables: { ...baseTables, v_transactions: rows }, hash });
  if (reply) await page.route('**/rest/v1/transactions*', (route) => route.request().method() === 'GET' ? route.fallback() : route.fulfill({ ...reply, headers: cors }));
  else await watchWrites(page, { onWrite: (w) => { const b = w.body as { reviewed?: boolean }; if (w.method === 'PATCH' && typeof b.reviewed === 'boolean') rows.forEach((x) => { x.reviewed = b.reviewed as boolean; }); } });
  return patches;
}

// The shared mock cannot tell the unreviewed query from the others; answer it by its filter.
async function openReview(page: Page, rows: unknown[]) {
  const patches: string[] = [];
  page.on('request', (r) => { if (r.method() === 'PATCH') patches.push(decodeURIComponent(r.url())); });
  await openSignedIn(page, { tables: baseTables });
  await watchWrites(page, { onWrite: () => rows.splice(0, 1) });
  await page.route('**/rest/v1/v_transactions*', (route) => route.request().url().includes('reviewed=eq.false') ? route.fulfill({ status: 200, headers: cors, json: rows }) : route.fallback());
  await page.goto('/#review');
  return patches;
}

test('Review page lists an unreviewed transaction', async ({ page }) => {
  // Arrange
  const rows = [bankRow(false)];

  // Act
  await openReview(page, rows);

  // Assert
  await expect(page.getByRole('button', { name: 'Mark Sample Cafe reviewed' })).toBeVisible();
});

test('marking a transaction reviewed removes it from the Review section', async ({ page }) => {
  // Arrange
  await openReview(page, [bankRow(false)]);

  // Act
  await page.getByRole('button', { name: 'Mark Sample Cafe reviewed' }).click();

  // Assert
  await expect(page.getByRole('button', { name: 'Mark Sample Cafe reviewed' })).toHaveCount(0);
});

test('marking reviewed sends one PATCH, for that id only', async ({ page }) => {
  // Arrange
  const patches = await openReview(page, [bankRow(false)]);

  // Act
  await page.getByRole('button', { name: 'Mark Sample Cafe reviewed' }).click();
  await page.getByRole('button', { name: 'Mark Sample Cafe reviewed' }).waitFor({ state: 'detached' });

  // Assert
  expect(patches.filter((u) => u.includes('/transactions?') && u.includes('id=eq.tx-1'))).toHaveLength(1);
});

test('a reviewed transaction opens locked with the explanation', async ({ page }) => {
  // Arrange
  await openWith(page, [bankRow(true)], '#transactions');

  // Act
  await page.getByRole('button', { name: /Sample Cafe/ }).click();

  // Assert
  await expect(page.getByText('Reviewed and locked')).toBeVisible();
});

test('a reviewed bank transaction has Save disabled', async ({ page }) => {
  // Arrange
  await openWith(page, [bankRow(true)], '#transactions');

  // Act
  await page.getByRole('button', { name: /Sample Cafe/ }).click();

  // Assert
  await expect(page.getByRole('button', { name: 'Save' })).toBeDisabled();
});

test('Mark not reviewed enables Save again', async ({ page }) => {
  // Arrange
  await openWith(page, [bankRow(true)], '#transactions');
  await page.getByRole('button', { name: /Sample Cafe/ }).click();

  // Act
  await page.getByRole('button', { name: 'Mark not reviewed' }).click();

  // Assert
  await expect(page.getByRole('button', { name: 'Save' })).toBeEnabled();
});

test('a reviewed manual transaction opens with Edit disabled', async ({ page }) => {
  // Arrange
  await openWith(page, [manualRow(true)], '#transactions');

  // Act
  await page.getByRole('button', { name: /Sample Taxi/ }).click();

  // Assert
  await expect(page.getByRole('button', { name: 'Edit' })).toBeDisabled();
});

test('unmarking a manual transaction enables Edit', async ({ page }) => {
  // Arrange
  await openWith(page, [manualRow(true)], '#transactions');
  await page.getByRole('button', { name: /Sample Taxi/ }).click();

  // Act
  await page.getByRole('button', { name: 'Mark not reviewed' }).click();

  // Assert
  await expect(page.getByRole('button', { name: 'Edit' })).toBeEnabled();
});

test('unmarking a manual transaction keeps the colon in the request id', async ({ page }) => {
  // Arrange
  const patches = await openWith(page, [manualRow(true)], '#transactions');
  await page.getByRole('button', { name: /Sample Taxi/ }).click();

  // Act
  await page.getByRole('button', { name: 'Mark not reviewed' }).click();
  await page.getByRole('button', { name: 'Edit' }).and(page.locator(':enabled')).waitFor();

  // Assert
  expect(patches.filter((u) => u.includes(`id=eq.${MANUAL_ID}`))).toHaveLength(1);
});

test('a write rejected by the reviewed lock shows the lock message', async ({ page }) => {
  // Arrange
  await openWith(page, [bankRow(false)], '#transactions', { status: 400, json: lockBody });
  await page.getByRole('button', { name: /Sample Cafe/ }).click();

  // Act
  await page.getByRole('button', { name: 'Save' }).click();

  // Assert
  await expect(page.locator('.MuiSnackbarContent-message')).toHaveText('This transaction is reviewed and locked. Mark it not reviewed in Transactions first.');
});
