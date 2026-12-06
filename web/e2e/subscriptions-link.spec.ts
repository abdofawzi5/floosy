import { test, expect, type Page } from '@playwright/test';
import { mockSupabase, signIn } from './support/app';
import { linkedTables, linkRow } from './fixtures/subscriptionLink';

test.use({ colorScheme: 'light' });

const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };

/** Opens the page with a link table that remembers a PATCH, and counts the REST reads per table. */
async function openWithStatefulLinks(page: Page) {
  const reads: Record<string, number> = {};
  const patches: unknown[] = [];
  let link = { ...linkRow };
  await mockSupabase(page, linkedTables);
  await signIn(page);
  await page.route('**/rest/v1/**', (route) => {
    const req = route.request();
    const table = new URL(req.url()).pathname.split('/').pop() ?? '';
    if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
    if (table === 'subscription_links' && req.method() === 'PATCH') {
      patches.push(req.postDataJSON());
      link = { ...link, ...req.postDataJSON() };
      return route.fulfill({ status: 204, headers: cors });
    }
    if (req.method() === 'GET') reads[table] = (reads[table] ?? 0) + 1;
    if (table === 'subscription_links') return route.fulfill({ status: 200, headers: cors, json: [link] });
    return route.fallback();
  });
  await page.goto('/next.html#subscriptions');
  await page.getByRole('button', { name: /^Edit Acme Video/ }).waitFor();
  return { reads, patches };
}

/** Edit the link, pick Bills, save, and wait until the row shows the new category. */
async function changeCategoryToBills(page: Page) {
  await page.getByRole('button', { name: /^Edit Acme Video/ }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('combobox', { name: 'Category' }).click();
  await page.getByRole('option', { name: 'Bills' }).click();
  await dialog.getByRole('button', { name: 'Save' }).click();
  await page.getByRole('button', { name: /^Edit Acme Video/ }).getByText('Bills').waitFor();
}

test('the row shows the link category before any edit', async ({ page }) => {
  // Arrange / Act
  await openWithStatefulLinks(page);

  // Assert
  await expect(page.getByRole('button', { name: /^Edit Acme Video/ }).getByText('Fun')).toBeVisible();
});

test('changing the link category updates the row without a reload', async ({ page }) => {
  // Arrange
  await openWithStatefulLinks(page);

  // Act
  await changeCategoryToBills(page);

  // Assert
  await expect(page.getByRole('button', { name: /^Edit Acme Video/ }).getByText('Fun')).toHaveCount(0);
});

test('saving sends the new category in one PATCH', async ({ page }) => {
  // Arrange
  const { patches } = await openWithStatefulLinks(page);

  // Act
  await changeCategoryToBills(page);

  // Assert
  expect(patches).toHaveLength(1);
});

test('saving refetches the subscription links', async ({ page }) => {
  // Arrange
  const { reads } = await openWithStatefulLinks(page);
  const before = reads.subscription_links ?? 0;

  // Act
  await changeCategoryToBills(page);

  // Assert
  expect(reads.subscription_links).toBeGreaterThan(before);
});

test('saving does not refetch the categories (a key outside the link keys)', async ({ page }) => {
  // Arrange
  const { reads } = await openWithStatefulLinks(page);
  const before = reads.categories;

  // Act
  await changeCategoryToBills(page);

  // Assert
  expect(reads.categories).toBe(before);
});

test('saving does not refetch the tags (a key outside the link keys)', async ({ page }) => {
  // Arrange
  const { reads } = await openWithStatefulLinks(page);
  const before = reads.tags ?? 0;

  // Act
  await changeCategoryToBills(page);

  // Assert
  expect(reads.tags ?? 0).toBe(before);
});
