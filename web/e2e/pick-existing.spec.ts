import { test, expect, type Page } from '@playwright/test';
import { mockSupabase, openSignedIn, signIn } from './support/app';
import { watchWrites } from './support/writes';
import { autoCharges, dChargeIds, pickD, pickH, pickTx } from './fixtures/pickExisting';

test.use({ colorScheme: 'light' });

const cors = { 'access-control-allow-origin': '*' };
type Tables = Parameters<typeof mockSupabase>[1];

// The shared mock cannot tell the automatic-charges query from the others, so this route answers only that one.
async function openReview(page: Page, tables: Tables, autoRows: unknown[]) {
  await mockSupabase(page, tables);
  await page.route('**/rest/v1/v_transactions*', (route) => (
    route.request().url().includes('subscription_link_source=eq.auto') ? route.fulfill({ status: 200, headers: cors, json: autoRows }) : route.fallback()
  ));
  await signIn(page);
  const watch = await watchWrites(page);
  await page.goto('/#review');
  return watch;
}

// D: ask about Acme Video, answer Yes, open the app list.
async function dToPicker(page: Page) {
  const watch = await openReview(page, pickD, dChargeIds);
  await page.getByRole('button', { name: /^Acme Video/ }).first().click();
  await page.getByRole('button', { name: 'Yes, link it' }).click();
  return watch;
}

// H: Not this, "new subscription", Continue.
async function hToPicker(page: Page) {
  const watch = await openReview(page, pickH, autoCharges);
  await page.getByRole('button', { name: /^Not .*Alpha/ }).click();
  await page.getByRole('button', { name: 'It\'s a new subscription' }).click();
  await page.getByRole('button', { name: 'Continue' }).click();
  return watch;
}

const chooseApp = async (page: Page, app: string) => {
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('combobox', { name: 'App' }).click();
  await page.getByRole('option', { name: new RegExp(app) }).click();
};

test('Review D: Yes offers the saved apps', async ({ page }) => {
  // Arrange
  await dToPicker(page);

  // Act
  await page.getByRole('dialog').getByRole('combobox', { name: 'App' }).click();

  // Assert
  await expect(page.getByRole('option', { name: /Beta/ })).toBeVisible();
});

test('Review D: picking an app links the merchant charges to it', async ({ page }) => {
  // Arrange
  const { writes } = await dToPicker(page);
  await chooseApp(page, 'Beta');

  // Act
  await page.getByRole('button', { name: /Link 2 charges to .*Beta/ }).click();
  await page.getByRole('status').getByText('Linked 2 charges to Beta.').waitFor();

  // Assert
  expect(writes).toEqual([{ method: 'PATCH', table: 'transactions', body: { subscription_link_id: 2, subscription_link_source: 'manual' } }]);
});

test('Review D: picking an app writes nothing to the app itself', async ({ page }) => {
  // Arrange
  const { writes } = await dToPicker(page);
  await chooseApp(page, 'Beta');

  // Act
  await page.getByRole('button', { name: /Link 2 charges to .*Beta/ }).click();
  await page.getByRole('status').getByText('Linked 2 charges to Beta.').waitFor();

  // Assert
  expect(writes.filter((w) => w.table === 'subscription_links')).toEqual([]);
});

test('Review D: "+ New subscription" shows the add form', async ({ page }) => {
  // Arrange
  await dToPicker(page);

  // Act
  await chooseApp(page, '\\+ New subscription');

  // Assert
  await expect(page.getByRole('dialog').getByLabel('Name')).toBeVisible();
});

test('Review D: "+ New subscription" still only creates the link (the merchant matches its charges)', async ({ page }) => {
  // Arrange
  const { writes } = await dToPicker(page);
  // Answers the insert like PostgREST would for `.single()`: one object with the new id.
  await page.route('**/rest/v1/subscription_links*', (route) => (route.request().method() === 'POST' ? route.fulfill({ status: 201, headers: cors, json: { id: 11 } }) : route.fallback()));
  await chooseApp(page, '\\+ New subscription');
  await page.getByRole('dialog').getByLabel('Name').fill('Delta');
  await page.getByRole('dialog').getByLabel('Price').fill('50');

  // Act
  await page.getByRole('dialog').getByRole('button', { name: 'Save' }).click();
  await page.getByRole('status').getByText('Saved').waitFor();

  // Assert
  expect(writes.filter((w) => w.table === 'transactions')).toEqual([]);
});

test('Review H: the suggested app is not offered, the others are', async ({ page }) => {
  // Arrange
  await hToPicker(page);

  // Act
  await page.getByRole('dialog').getByRole('combobox', { name: 'App' }).click();

  // Assert
  await expect(page.getByRole('option', { name: /Alpha/ })).toHaveCount(0);
});

test('Review H: picking an app moves the suggestion charges to it', async ({ page }) => {
  // Arrange
  const { writes } = await hToPicker(page);
  await chooseApp(page, 'Gamma');

  // Act
  await page.getByRole('button', { name: /Link 2 charges to .*Gamma/ }).click();
  await page.getByRole('status').getByText('Linked 2 charges to Gamma.').waitFor();

  // Assert
  expect(writes).toEqual([{ method: 'PATCH', table: 'transactions', body: { subscription_link_id: 3, subscription_link_source: 'manual' } }]);
});

test('Transaction detail: picking an app selects it in the transaction', async ({ page }) => {
  // Arrange
  await openSignedIn(page, { tables: pickTx, hash: '#transactions' });
  await page.getByRole('button', { name: /Sample Cafe/ }).click();
  await page.getByRole('button', { name: 'Link to a subscription' }).click();
  await chooseApp(page, 'Beta');

  // Act
  await page.getByRole('button', { name: /Use .*Beta/ }).click();

  // Assert
  await expect(page.getByRole('dialog', { name: 'Transaction' }).getByRole('combobox', { name: 'Subscription' })).toHaveValue(/Beta/);
});

test('Transaction detail: picking an app shows the toast', async ({ page }) => {
  // Arrange
  await openSignedIn(page, { tables: pickTx, hash: '#transactions' });
  await page.getByRole('button', { name: /Sample Cafe/ }).click();
  await page.getByRole('button', { name: 'Link to a subscription' }).click();
  await chooseApp(page, 'Beta');

  // Act
  await page.getByRole('button', { name: /Use .*Beta/ }).click();

  // Assert
  // The toast sits outside the open dialog, so getByRole('status') cannot see it (the dialog hides the rest of the page).
  await expect(page.locator('.MuiSnackbarContent-message', { hasText: 'Beta selected. Save the transaction to keep it.' })).toBeVisible();
});

test('Transaction detail: picking an app writes nothing until Save', async ({ page }) => {
  // Arrange
  await openSignedIn(page, { tables: pickTx, hash: '#transactions' });
  const { writes } = await watchWrites(page);
  await page.getByRole('button', { name: /Sample Cafe/ }).click();
  await page.getByRole('button', { name: 'Link to a subscription' }).click();
  await chooseApp(page, 'Beta');

  // Act
  await page.getByRole('button', { name: /Use .*Beta/ }).click();
  await page.getByRole('dialog', { name: 'Transaction' }).waitFor();

  // Assert
  expect(writes).toEqual([]);
});

test('Transaction detail: Save after picking writes the manual link', async ({ page }) => {
  // Arrange
  await openSignedIn(page, { tables: pickTx, hash: '#transactions' });
  const { writes } = await watchWrites(page);
  await page.getByRole('button', { name: /Sample Cafe/ }).click();
  await page.getByRole('button', { name: 'Link to a subscription' }).click();
  await chooseApp(page, 'Beta');
  await page.getByRole('button', { name: /Use .*Beta/ }).click();

  // Act
  await page.getByRole('dialog', { name: 'Transaction' }).getByRole('button', { name: 'Save' }).click();
  await page.getByRole('status').getByText('Saved').waitFor();

  // Assert
  expect(writes.map((w) => (w.body as { subscription_link_id?: number }).subscription_link_id)).toContain(2);
});

test('Transaction detail: the button is renamed when saved apps exist', async ({ page }) => {
  // Arrange / Act
  await openSignedIn(page, { tables: pickTx, hash: '#transactions' });
  await page.getByRole('button', { name: /Sample Cafe/ }).click();

  // Assert
  await expect(page.getByRole('button', { name: 'Link to a subscription' })).toBeVisible();
});

test('Transaction detail: with no saved apps the button keeps its "new" wording', async ({ page }) => {
  // Arrange / Act
  await openSignedIn(page, { tables: { ...pickTx, subscription_links: [] }, hash: '#transactions' });
  await page.getByRole('button', { name: /Sample Cafe/ }).click();

  // Assert
  await expect(page.getByRole('button', { name: 'Link to a subscription' })).toHaveCount(0);
});

test('Subscriptions page: a detected row "Link to an app" has no existing-app picker yet', async ({ page }) => {
  // Arrange
  await openSignedIn(page, { tables: pickD, hash: '#subscriptions' });

  // Act
  await page.getByRole('button', { name: /^Link Acme Video/ }).first().click();

  // Assert
  await expect(page.getByRole('dialog').getByRole('combobox', { name: 'App' })).toHaveCount(0);
});
