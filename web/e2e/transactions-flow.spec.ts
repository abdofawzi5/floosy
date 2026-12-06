import { test, expect } from '@playwright/test';
import { openWithBackend } from './fixtures/transactionsFlow';

test.use({ colorScheme: 'light' });

test('filtering by category keeps only that category in the list', async ({ page }) => {
  // Arrange
  await openWithBackend(page, '#transactions');
  await page.getByRole('button', { name: 'Filters' }).click();

  // Act
  await page.getByRole('combobox', { name: 'Category' }).click();
  await page.getByRole('option', { name: 'Food' }).click();
  await page.getByRole('button', { name: 'Done' }).click();

  // Assert
  await expect(page.getByText(/^1 shown/)).toBeVisible();
});

test('going back after a category filter restores the unfiltered list', async ({ page }) => {
  // Arrange
  await openWithBackend(page, '#transactions');
  await page.getByRole('button', { name: 'Filters' }).click();
  await page.getByRole('combobox', { name: 'Category' }).click();
  await page.getByRole('option', { name: 'Food' }).click();
  await page.getByRole('button', { name: 'Done' }).click();
  await page.waitForURL(/category=food/);

  // Act
  await page.goBack();

  // Assert
  await expect(page.getByText(/^2 shown/)).toBeVisible();
});

test('a category filter in the hash shows as a removable chip', async ({ page }) => {
  // Arrange / Act
  await openWithBackend(page, '#transactions?category=food');

  // Assert
  await expect(page.getByRole('button', { name: /Remove filter/ })).toBeVisible();
});

test('changing a row category updates the row chip', async ({ page }) => {
  // Arrange
  await openWithBackend(page, '#transactions');
  await page.getByRole('button', { name: /Sample Cafe/ }).click();

  // Act
  await page.getByRole('combobox', { name: 'Category' }).click();
  await page.getByRole('option', { name: 'Fun' }).click();
  await page.getByRole('dialog', { name: 'Transaction' }).getByRole('button', { name: 'Save' }).click();

  // Assert
  await expect(page.getByRole('button', { name: /Sample Cafe/ })).toContainText('Not an expense');
});

test('changing a row category updates the month total', async ({ page }) => {
  // Arrange
  await openWithBackend(page, '#transactions');
  await page.getByText(/Expenses shown/).filter({ hasText: '120' }).waitFor();
  await page.getByRole('button', { name: /Sample Cafe/ }).click();

  // Act
  await page.getByRole('combobox', { name: 'Category' }).click();
  await page.getByRole('option', { name: 'Fun' }).click();
  await page.getByRole('dialog', { name: 'Transaction' }).getByRole('button', { name: 'Save' }).click();

  // Assert
  await expect(page.getByText(/^2 shown$/)).toBeVisible();
});

test('saving a category does not reload the page', async ({ page }) => {
  // Arrange
  await openWithBackend(page, '#transactions');
  await page.evaluate(() => { (window as unknown as { kept: boolean }).kept = true; });
  await page.getByRole('button', { name: /Sample Cafe/ }).click();

  // Act
  await page.getByRole('combobox', { name: 'Category' }).click();
  await page.getByRole('option', { name: 'Fun' }).click();
  await page.getByRole('dialog', { name: 'Transaction' }).getByRole('button', { name: 'Save' }).click();
  await page.getByRole('dialog').waitFor({ state: 'detached' });

  // Assert
  expect(await page.evaluate(() => (window as unknown as { kept?: boolean }).kept)).toBe(true);
});

test('a cash expense added with the button appears in the list', async ({ page }) => {
  // Arrange
  await openWithBackend(page, '#transactions');
  await page.getByRole('button', { name: 'Add transaction' }).first().click();
  const dialog = page.getByRole('dialog', { name: 'Add transaction' });
  await dialog.getByLabel('Amount (EGP)').fill('45');
  await dialog.getByLabel('Where or what').fill('Sample Taxi');
  await dialog.getByRole('combobox', { name: 'Category' }).click();
  await page.getByRole('option', { name: 'Food' }).click();

  // Act
  await dialog.getByRole('button', { name: 'Save' }).click();

  // Assert
  await expect(page.getByRole('button', { name: /Sample Taxi/ })).toBeVisible();
});

test('adding a cash expense sends it to the cash account as a manual row', async ({ page }) => {
  // Arrange
  const backend = await openWithBackend(page, '#transactions');
  await page.getByRole('button', { name: 'Add transaction' }).first().click();
  const dialog = page.getByRole('dialog', { name: 'Add transaction' });
  await dialog.getByLabel('Amount (EGP)').fill('45');
  await dialog.getByLabel('Where or what').fill('Sample Taxi');
  await dialog.getByRole('combobox', { name: 'Category' }).click();
  await page.getByRole('option', { name: 'Food' }).click();

  // Act
  await dialog.getByRole('button', { name: 'Save' }).click();
  await page.getByRole('button', { name: /Sample Taxi/ }).waitFor();

  // Assert
  expect(backend.writes[0]?.body).toMatchObject({ source: 'manual', kind: 'cash_expense', account_id: 'cash', amount: 45 });
});
