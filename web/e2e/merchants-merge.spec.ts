import { test, expect, type Page } from '@playwright/test';
import { openSignedIn } from './support/app';
import { watchWrites } from './support/writes';
import { merchantTables } from './fixtures/merchants';

test.use({ colorScheme: 'light' });

/** Open the merge dialog for Sample Shop, add Demo Cafe, and go to the confirmation. */
async function toConfirm(page: Page) {
  const seen = await openSignedIn(page, { tables: merchantTables, hash: '#merchants' }).then(() => watchWrites(page, { rpcReply: { moved_tx: 2 } }));
  await page.getByRole('button', { name: 'Merge Sample Shop with other merchants' }).click();
  await page.getByRole('combobox', { name: 'Add a merchant' }).click();
  await page.getByRole('option', { name: 'Demo Cafe' }).click();
  await page.getByRole('button', { name: 'Review merge' }).click();
  await page.getByText('This is permanent and cannot be undone.').waitFor();
  return seen;
}

test('going back from the confirmation sends no merge', async ({ page }) => {
  // Arrange
  const { writes } = await toConfirm(page);

  // Act
  await page.getByRole('button', { name: 'Back' }).click();
  await page.getByRole('dialog', { name: 'Merge merchants' }).waitFor();

  // Assert
  expect(writes).toEqual([]);
});

test('closing the confirmation with Escape sends no merge', async ({ page }) => {
  // Arrange
  const { writes } = await toConfirm(page);

  // Act
  await page.keyboard.press('Escape');
  await page.getByText('This is permanent and cannot be undone.').waitFor({ state: 'hidden' });

  // Assert
  expect(writes).toEqual([]);
});

test('confirming sends one merge call with the kept and merged ids', async ({ page }) => {
  // Arrange
  const { writes } = await toConfirm(page);

  // Act
  await page.getByRole('button', { name: /^Merge and delete/ }).click();
  await page.getByText('This is permanent and cannot be undone.').waitFor({ state: 'hidden' });

  // Assert
  expect(writes).toEqual([{ method: 'POST', table: 'merge_merchants', body: { keep: 'SAMPLE SHOP 1', merge: ['DEMO CAFE 2'] } }]);
});

test('a merge refetches the merchants list once', async ({ page }) => {
  // Arrange
  const { reads } = await toConfirm(page);

  // Act
  await page.getByRole('button', { name: /^Merge and delete/ }).click();
  await page.getByText('This is permanent and cannot be undone.').waitFor({ state: 'hidden' });

  // Assert
  expect(reads['v_merchants']).toBe(2);
});

test('a merge does not refetch accounts', async ({ page }) => {
  // Arrange
  const { reads } = await toConfirm(page);

  // Act
  await page.getByRole('button', { name: /^Merge and delete/ }).click();
  await page.getByText('This is permanent and cannot be undone.').waitFor({ state: 'hidden' });

  // Assert
  expect(reads['v_accounts'] ?? 0).toBe(0);
});

test('the confirmation names both merchants', async ({ page }) => {
  // Arrange / Act
  await toConfirm(page);

  // Assert
  await expect(page.getByRole('dialog', { name: /^Merge 2 merchants into/ })).toContainText('Demo Cafe');
});
