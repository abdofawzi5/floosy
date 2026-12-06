import { test, expect, type Page } from '@playwright/test';
import { openSignedIn } from './support/app';
import { overviewTotals, settingsRow } from './fixtures/tables';
import { txAccounts, txCategories, txRows } from './fixtures/transactions';

test.use({ colorScheme: 'light' });

const tables = {
  v_monthly_totals: overviewTotals, settings: [settingsRow({ worth_it: true })],
  v_transactions: [txRows[0]], v_accounts: txAccounts, categories: txCategories,
};

const none = (month: string) => `Nothing marked not worth it in ${month}.`;

/** The month's cards have all finished loading: the not-worth-it card (last to need settings) shows and no skeleton is left. */
async function settled(page: Page, month: string) {
  await page.getByText(none(month)).waitFor();
  await page.getByRole('status', { name: 'Loading' }).first().waitFor({ state: 'detached' });
}

/** Counts every REST read from now on, per table; also answers the rating update with the changed row. */
async function countReads(page: Page) {
  const reads: Record<string, number> = {};
  const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
  await page.route('**/rest/v1/**', (route) => {
    const req = route.request();
    const table = new URL(req.url()).pathname.split('/').pop() ?? '';
    if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
    if (req.method() === 'PATCH') return route.fulfill({ status: 200, headers: cors, json: [{ id: 'tx-1' }] });
    reads[table] = (reads[table] ?? 0) + 1;
    return route.fallback();
  });
  return reads;
}

test('changing the month requests only month-keyed data', async ({ page }) => {
  // Arrange
  const urls: string[] = [];
  page.on('request', (r) => { if (r.url().includes('/rest/v1/')) urls.push(r.url()); });
  await openSignedIn(page, { tables, hash: '#overview?month=2026-02' });
  await settled(page, 'February 2026');
  const before = urls.length;

  // Act
  await page.getByRole('button', { name: 'Previous month' }).click();
  await settled(page, 'January 2026');

  // Assert
  expect(urls.slice(before).filter((u) => !decodeURIComponent(u).includes('2026-01'))).toEqual([]);
});

test('changing the month refetches the month-scoped totals once', async ({ page }) => {
  // Arrange
  await openSignedIn(page, { tables, hash: '#overview?month=2026-02' });
  await settled(page, 'February 2026');
  const reads = await countReads(page);

  // Act
  await page.getByRole('button', { name: 'Previous month' }).click();
  await settled(page, 'January 2026');

  // Assert
  expect(reads.v_monthly_totals).toBe(1);
});

/** Overview, then the transaction detail (where ratings live), rate it, and come back. */
async function rateAndReturn(page: Page) {
  await openSignedIn(page, { tables, hash: '#overview?month=2026-02' });
  await settled(page, 'February 2026');
  const reads = await countReads(page);
  await page.getByRole('link', { name: /Transactions.*25/ }).click();
  await page.getByRole('button', { name: /Sample Cafe/ }).click();
  await page.getByRole('button', { name: 'Worth it', exact: true }).click();
  await page.getByText('Saved', { exact: true }).waitFor({ state: 'attached' });
  await page.getByRole('button', { name: 'Cancel' }).click();
  await page.goBack();
  await settled(page, 'February 2026');
  return reads;
}

test('a worth-it rating refetches the not-worth-it card', async ({ page }) => {
  // Arrange / Act
  const reads = await rateAndReturn(page);

  // Assert
  expect(reads.v_monthly_regret).toBe(1);
});

test('a worth-it rating does not refetch the month totals', async ({ page }) => {
  // Arrange / Act
  const reads = await rateAndReturn(page);

  // Assert
  expect(reads.v_monthly_totals ?? 0).toBe(0);
});

test('a worth-it rating does not refetch the category chart', async ({ page }) => {
  // Arrange / Act
  const reads = await rateAndReturn(page);

  // Assert
  expect(reads.v_monthly_summary ?? 0).toBe(0);
});
