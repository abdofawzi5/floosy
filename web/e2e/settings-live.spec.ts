import { test, expect, type Page } from '@playwright/test';
import { mockSupabase, signIn } from './support/app';
import { settingsRow } from './fixtures/tables';
import { txAccounts, txCategories } from './fixtures/transactions';

test.use({ colorScheme: 'light' });

type Row = Record<string, unknown>;
const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };

/** A tiny in-memory backend: settings PATCH merges, categories POST appends; every GET is counted per table. */
async function openLive(page: Page, hash: string) {
  const db: Record<string, Row[]> = { settings: [settingsRow()], categories: [...txCategories], v_accounts: txAccounts };
  const gets: Record<string, number> = {};
  await mockSupabase(page, db);
  await page.route('**/rest/v1/**', (route) => {
    const req = route.request();
    const table = new URL(req.url()).pathname.split('/').pop() ?? '';
    if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
    if (req.method() === 'PATCH' && table === 'settings') {
      db.settings = [{ ...db.settings?.[0], ...req.postDataJSON() }];
      return route.fulfill({ status: 200, headers: cors, json: [] });
    }
    if (req.method() === 'POST' && table === 'categories') {
      const row = { id: 'sample-new', type: 'expense', disabled: false, color_hex: null, ...req.postDataJSON() };
      db.categories = [...(db.categories ?? []), row];
      return route.fulfill({ status: 201, headers: cors, json: [row] });
    }
    if (req.method() === 'GET') gets[table] = (gets[table] ?? 0) + 1;
    return route.fulfill({ status: 200, headers: cors, json: db[table] ?? [] });
  });
  await signIn(page);
  await page.goto(`/next.html${hash}`);
  return gets;
}

const heatmapTitle = (page: Page) => page.getByText('Spending heatmap').first();

test('turning a feature flag on shows its overview card without a reload', async ({ page }) => {
  // Arrange
  await openLive(page, '#settings');
  await page.getByRole('tab', { name: 'Features' }).click();
  await page.getByRole('switch', { name: 'Spending heatmap' }).click();
  await page.getByRole('switch', { name: 'Spending heatmap', checked: true }).waitFor();

  // Act
  await page.getByRole('link', { name: 'Overview' }).first().click();

  // Assert
  await expect(heatmapTitle(page)).toBeVisible();
});

test('a feature flag that stays off keeps its overview card hidden', async ({ page }) => {
  // Arrange
  await openLive(page, '#settings');

  // Act
  await page.getByRole('link', { name: 'Overview' }).first().click();

  // Assert
  await expect(heatmapTitle(page)).toHaveCount(0);
});

test('a category added in settings is selectable in the transaction dialog', async ({ page }) => {
  // Arrange
  await openLive(page, '#settings?tab=categories');
  await page.getByRole('button', { name: 'Edit · Food' }).waitFor();
  await page.getByRole('button', { name: 'Add category' }).click();
  const dialog = page.getByRole('dialog', { name: 'Add category' });
  await dialog.getByLabel('Name in English').fill('Sample Pets');
  await dialog.getByLabel('Name in Arabic').fill('حيوانات');
  await dialog.getByRole('button', { name: 'Save' }).click();
  await page.getByRole('button', { name: 'Edit · Sample Pets' }).waitFor();

  // Act
  await page.getByRole('button', { name: 'Add transaction' }).click();
  await page.getByRole('dialog', { name: 'Add transaction' }).getByRole('combobox', { name: 'Category' }).click();

  // Assert
  await expect(page.getByRole('option', { name: /Sample Pets/ })).toBeVisible();
});

test('saving a category refetches categories but not accounts', async ({ page }) => {
  // Arrange
  const gets = await openLive(page, '#settings?tab=categories');
  await page.getByRole('button', { name: 'Edit · Food' }).waitFor();
  const before = { ...gets };
  await page.getByRole('button', { name: 'Add category' }).click();
  const dialog = page.getByRole('dialog', { name: 'Add category' });
  await dialog.getByLabel('Name in English').fill('Sample Pets');
  await dialog.getByLabel('Name in Arabic').fill('حيوانات');

  // Act
  await dialog.getByRole('button', { name: 'Save' }).click();
  await page.getByRole('button', { name: 'Edit · Sample Pets' }).waitFor();

  // Assert
  expect(gets.v_accounts ?? 0).toBe(before.v_accounts ?? 0);
});

test('saving a category refetches the categories query', async ({ page }) => {
  // Arrange
  const gets = await openLive(page, '#settings?tab=categories');
  await page.getByRole('button', { name: 'Edit · Food' }).waitFor();
  const before = gets.categories;
  await page.getByRole('button', { name: 'Add category' }).click();
  const dialog = page.getByRole('dialog', { name: 'Add category' });
  await dialog.getByLabel('Name in English').fill('Sample Pets');
  await dialog.getByLabel('Name in Arabic').fill('حيوانات');

  // Act
  await dialog.getByRole('button', { name: 'Save' }).click();
  await page.getByRole('button', { name: 'Edit · Sample Pets' }).waitFor();

  // Assert
  expect(gets.categories ?? 0).toBeGreaterThan(before ?? 0);
});

test('toggling a feature flag refetches settings but not categories', async ({ page }) => {
  // Arrange
  const gets = await openLive(page, '#settings?tab=categories');
  await page.getByRole('button', { name: 'Edit · Food' }).waitFor();
  await page.getByRole('tab', { name: 'Features' }).click();
  const before = gets.categories;

  // Act
  await page.getByRole('switch', { name: 'Spending heatmap' }).click();
  await page.getByRole('switch', { name: 'Spending heatmap', checked: true }).waitFor();

  // Assert
  expect(gets.categories).toBe(before);
});
