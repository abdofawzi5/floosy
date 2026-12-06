import { test, expect } from '@playwright/test';
import { mockSupabase, openSignedIn, signIn } from './support/app';
import { linkedTables } from './fixtures/subscriptionLink';
import { reviewRows } from './fixtures/tables';

test.use({ colorScheme: 'light' });

const categories = [{ id: 'food', name: 'Food', name_ar: null, type: 'expense', icon: 'utensils', color: 0, color_hex: null, disabled: false }];
const tables = { v_review: reviewRows, categories, merchants: [] };

test('the inbox lists every merchant to sort', async ({ page }) => {
  // Arrange / Act
  await openSignedIn(page, { tables, hash: '#review' });

  // Assert
  await expect(page.getByRole('group', { name: /Total of m-1/ })).toBeVisible();
});

test('selecting a row shows the bulk bar', async ({ page }) => {
  // Arrange
  await openSignedIn(page, { tables, hash: '#review' });

  // Act
  await page.getByRole('checkbox', { name: 'm-1' }).check();

  // Assert
  await expect(page.getByRole('region', { name: '1 selected' })).toBeVisible();
});

test('assigning without a category asks for one', async ({ page }) => {
  // Arrange
  await openSignedIn(page, { tables, hash: '#review' });

  // Act
  await page.getByRole('button', { name: 'Assign' }).first().click();

  // Assert
  await expect(page.getByText('Choose a category first.')).toBeVisible();
});

// What is missing (cards B to G). Made-up subscription rows: one link without a website, one stopped subscription with no link.
const missingTables = { ...linkedTables, v_review: [], categories };
const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };

test('a link without a website gets its own card', async ({ page }) => {
  // Arrange / Act
  await openSignedIn(page, { tables: missingTables, hash: '#review' });

  // Assert
  await expect(page.getByRole('heading', { name: 'Needs a website' })).toBeVisible();
});

test('a subscription with no app gets its own card', async ({ page }) => {
  // Arrange / Act
  await openSignedIn(page, { tables: missingTables, hash: '#review' });

  // Assert
  await expect(page.getByRole('heading', { name: 'Not linked to an app' })).toBeVisible();
});

test('asking one by one opens the website question', async ({ page }) => {
  // Arrange
  await openSignedIn(page, { tables: missingTables, hash: '#review' });

  // Act
  await page.locator('[data-case="B"]').click();

  // Assert
  await expect(page.getByRole('dialog', { name: 'What is the website of Acme Video?' })).toBeVisible();
});

test('a website with a path is refused', async ({ page }) => {
  // Arrange
  await openSignedIn(page, { tables: missingTables, hash: '#review' });
  await page.locator('[data-case="B"]').click();

  // Act
  await page.getByRole('textbox', { name: 'Website' }).fill('https://acme.example/pay');
  await page.getByRole('button', { name: 'Save website' }).click();

  // Assert
  await expect(page.getByText(/Type only the website name/)).toBeVisible();
});

test('saving a website writes only the website', async ({ page }) => {
  // Arrange
  await mockSupabase(page, missingTables);
  await signIn(page);
  await page.route('**/rest/v1/subscription_links*', (route) => (route.request().method() === 'PATCH'
    ? route.fulfill({ status: 204, headers: cors }) : route.fallback()));
  await page.goto('/next.html#review');
  await page.locator('[data-case="B"]').click();
  await page.getByRole('textbox', { name: 'Website' }).fill('Acme.example');

  // Act
  const sent = page.waitForRequest((r) => r.method() === 'PATCH' && r.url().includes('subscription_links'));
  await page.getByRole('button', { name: 'Save website' }).click();

  // Assert
  expect((await sent).postDataJSON()).toEqual({ app_domain: 'acme.example' });
});

test('a card row opens the charges of its subscription', async ({ page }) => {
  // Arrange
  await openSignedIn(page, { tables: missingTables, hash: '#review' });

  // Act
  await page.getByRole('button', { name: 'Show charges of Gone Music' }).click();

  // Assert
  await expect(page.getByRole('dialog', { name: 'Charges of Gone Music' })).toBeVisible();
});

test('nothing missing shows the empty state', async ({ page }) => {
  // Arrange / Act
  await openSignedIn(page, { tables: { ...missingTables, subscriptions: [], subscription_links: [], v_transactions: [] }, hash: '#review' });

  // Assert
  await expect(page.getByText('Nothing is missing')).toBeVisible();
});
