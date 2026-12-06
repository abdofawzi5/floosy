import { test, expect, type Page } from '@playwright/test';
import { mockSupabase, signIn } from './support/app';
import { watchWrites } from './support/writes';
import { autoCharges, flowCategories, flowReviewRows, suggestTables } from './fixtures/reviewFlow';

test.use({ colorScheme: 'light' });

const cors = { 'access-control-allow-origin': '*' };

// The shared v_transactions mock cannot tell card H's query from the others, so this route answers by query: only the
// auto-linked, unlinked charges query (card H) gets rows. `charges` is mutable so a write can empty it.
async function openReview(page: Page, tables: Parameters<typeof mockSupabase>[1], charges: unknown[] = []) {
  const seen = { cardH: 0 };
  await mockSupabase(page, tables);
  await page.route('**/rest/v1/v_transactions*', (route) => {
    if (!route.request().url().includes('subscription_link_source=eq.auto')) return route.fallback();
    seen.cardH += 1;
    return route.fulfill({ status: 200, headers: cors, json: charges });
  });
  await signIn(page);
  const go = async () => { await page.goto('/next.html#review'); };
  return Object.assign(go, { seen });
}

const inboxTables = () => ({ v_review: flowReviewRows(), categories: flowCategories, merchants: [] });

// An Assign that empties the item from the mocked list, like the database would.
async function assignFlow(page: Page) {
  const tables = { ...suggestTables, ...inboxTables() };
  const go = await openReview(page, tables, autoCharges);
  const watch = await watchWrites(page, { onWrite: (w) => { if (w.table === 'merchants') tables.v_review.splice(0, 1); } });
  await go();
  await page.getByRole('combobox', { name: 'Category for m-new-1' }).click();
  await page.getByRole('option', { name: 'Food' }).click();
  await page.getByRole('group', { name: /Total of m-new-1/ }).waitFor();
  return { ...watch, seen: go.seen };
}

test('a merchant last seen before 2025 is not listed', async ({ page }) => {
  // Arrange
  const go = await openReview(page, inboxTables());

  // Act
  await go();
  await page.getByRole('group', { name: /Total of m-new-1/ }).waitFor();

  // Assert
  await expect(page.getByRole('group', { name: /Total of m-old/ })).toHaveCount(0);
});

test('the Review badge counts the visible merchants, not the pre-2025 one', async ({ page }) => {
  // Arrange
  const go = await openReview(page, inboxTables());

  // Act
  await go();

  // Assert
  await expect(page.getByRole('link', { name: 'Review, 2 to review' })).toBeVisible();
});

test('an assigned merchant leaves the list', async ({ page }) => {
  // Arrange
  await assignFlow(page);

  // Act
  await page.getByRole('button', { name: 'Assign' }).first().click();

  // Assert
  await expect(page.getByRole('group', { name: /Total of m-new-1/ })).toHaveCount(0);
});

test('an assigned merchant lowers the badge', async ({ page }) => {
  // Arrange
  await assignFlow(page);

  // Act
  await page.getByRole('button', { name: 'Assign' }).first().click();

  // Assert
  await expect(page.getByRole('link', { name: 'Review, 1 to review' })).toBeVisible();
});

test('assigning writes the category to that merchant only', async ({ page }) => {
  // Arrange
  const { writes } = await assignFlow(page);

  // Act
  await page.getByRole('button', { name: 'Assign' }).first().click();
  await page.getByRole('group', { name: /Total of m-new-1/ }).waitFor({ state: 'detached' });

  // Assert
  expect(writes).toEqual([{ method: 'PATCH', table: 'merchants', body: { category_id: 'food' } }]);
});

test('assigning refreshes the review list and badge reads', async ({ page }) => {
  // Arrange
  const { reads } = await assignFlow(page);
  const before = reads.v_review ?? 0;

  // Act
  await page.getByRole('button', { name: 'Assign' }).first().click();
  await page.getByRole('group', { name: /Total of m-new-1/ }).waitFor({ state: 'detached' });

  // Assert
  expect(reads.v_review).toBeGreaterThan(before);
});

test('assigning does not refetch the same-price suggestions card', async ({ page }) => {
  // Arrange
  const { seen } = await assignFlow(page);
  await page.getByRole('button', { name: 'Yes, link 2 charges to Alpha' }).waitFor();
  const before = seen.cardH;

  // Act
  await page.getByRole('button', { name: 'Assign' }).first().click();
  await page.getByRole('group', { name: /Total of m-new-1/ }).waitFor({ state: 'detached' });

  // Assert
  expect(seen.cardH).toBe(before);
});

// Card H, answered by its own query.
test('card H lists a charge group that matches one app price', async ({ page }) => {
  // Arrange
  const go = await openReview(page, suggestTables, autoCharges);

  // Act
  await go();

  // Assert
  await expect(page.getByRole('button', { name: 'Yes, link 2 charges to Alpha' })).toBeVisible();
});

test('card H does not suggest an app whose price matches no charge', async ({ page }) => {
  // Arrange
  const go = await openReview(page, suggestTables, autoCharges);

  // Act
  await go();
  await page.getByRole('heading', { name: 'Looks like an app you track' }).waitFor();

  // Assert
  await expect(page.getByRole('button', { name: /Yes, link .* to Beta/ })).toHaveCount(0);
});

test('card H is absent when no charge is waiting', async ({ page }) => {
  // Arrange
  const go = await openReview(page, suggestTables, []);

  // Act
  await go();

  // Assert
  await expect(page.getByRole('heading', { name: 'Looks like an app you track' })).toHaveCount(0);
});

test('confirming card H links exactly the matched charges', async ({ page }) => {
  // Arrange
  const go = await openReview(page, suggestTables, autoCharges);
  const { writes } = await watchWrites(page);
  await go();

  // Act
  await page.getByRole('button', { name: 'Yes, link 2 charges to Alpha' }).click();
  await page.getByRole('status').getByText('Linked 2 charges to Alpha.').waitFor();

  // Assert
  expect(writes).toEqual([{ method: 'PATCH', table: 'transactions', body: { subscription_link_id: 1, subscription_link_source: 'manual' } }]);
});
