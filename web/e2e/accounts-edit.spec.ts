import { test, expect } from '@playwright/test';
import { openSignedIn } from './support/app';
import { watchWrites } from './support/writes';
import { accountRows, tagRows } from './fixtures/accounts';

/** The accounts table the mock serves; a label write changes it, so the next read shows the new name. */
async function openAccounts(page: Parameters<typeof openSignedIn>[0]) {
  const rows = accountRows.map((r) => ({ ...r }));
  const tables = { v_accounts: rows, tags: tagRows };
  await openSignedIn(page, { tables, hash: '#accounts' });
  const seen = await watchWrites(page, {
    onWrite: (w) => {
      const label = (w.body as { label?: string | null } | null)?.label;
      if (w.table === 'accounts' && label !== undefined && rows[0]) rows[0].label = label;
    },
  });
  return seen;
}

const nameInput = (page: Parameters<typeof openSignedIn>[0]) => page.getByRole('textbox', { name: 'Name' });

test('renaming an account updates its row without a reload', async ({ page }) => {
  // Arrange
  await openAccounts(page);
  await page.getByRole('button', { name: /^Edit Everyday/ }).click();
  await nameInput(page).fill('Holiday card');

  // Act
  await page.getByRole('button', { name: 'Save' }).click();

  // Assert
  await expect(page.getByRole('button', { name: /Show transactions of Holiday card/ })).toBeVisible();
});

test('renaming closes the dialog', async ({ page }) => {
  // Arrange
  await openAccounts(page);
  await page.getByRole('button', { name: /^Edit Everyday/ }).click();
  await nameInput(page).fill('Holiday card');

  // Act
  await page.getByRole('button', { name: 'Save' }).click();

  // Assert
  await expect(page.getByRole('dialog', { name: 'Edit account' })).toBeHidden();
});

test('a rename writes only the label of that account', async ({ page }) => {
  // Arrange
  const { writes } = await openAccounts(page);
  await page.getByRole('button', { name: /^Edit Everyday/ }).click();
  await nameInput(page).fill('Holiday card');

  // Act
  await page.getByRole('button', { name: 'Save' }).click();
  await page.getByRole('button', { name: /Show transactions of Holiday card/ }).waitFor();

  // Assert
  expect(writes).toEqual([{ method: 'PATCH', table: 'accounts', body: { label: 'Holiday card' } }]);
});

test('a rename refetches the accounts list but not the tags', async ({ page }) => {
  // Arrange
  const { reads } = await openAccounts(page);
  await page.getByRole('button', { name: /^Edit Everyday/ }).click();
  await nameInput(page).fill('Holiday card');

  // Act
  await page.getByRole('button', { name: 'Save' }).click();
  await page.getByRole('button', { name: /Show transactions of Holiday card/ }).waitFor();

  // Assert
  expect(reads['tags']).toBe(1);
});

test('adding a tag inserts one account_tags row', async ({ page }) => {
  // Arrange
  const { writes } = await openAccounts(page);
  await page.getByRole('button', { name: /^Edit Cash/ }).click();
  await page.getByRole('button', { name: 'Family' }).click();

  // Act
  await page.getByRole('button', { name: 'Save' }).click();
  await page.getByRole('dialog', { name: 'Edit account' }).waitFor({ state: 'hidden' });

  // Assert
  expect(writes).toEqual([{ method: 'POST', table: 'account_tags', body: [{ account_id: 'cash', tag_id: 't-1' }] }]);
});

test('removing a tag deletes that account_tags row', async ({ page }) => {
  // Arrange
  const { writes } = await openAccounts(page);
  await page.getByRole('button', { name: /^Edit Everyday/ }).click();
  await page.getByRole('button', { name: 'Family' }).click();

  // Act
  await page.getByRole('button', { name: 'Save' }).click();
  await page.getByRole('dialog', { name: 'Edit account' }).waitFor({ state: 'hidden' });

  // Assert
  expect(writes.map((w) => `${w.method} ${w.table}`)).toEqual(['DELETE account_tags']);
});

test('a name over 60 characters shows an error and sends nothing', async ({ page }) => {
  // Arrange
  const { writes } = await openAccounts(page);
  await page.getByRole('button', { name: /^Edit Everyday/ }).click();
  await nameInput(page).fill('x'.repeat(61));

  // Act
  await page.getByRole('button', { name: 'Save' }).click();
  await page.getByText(/Enter a name up to 60 characters/).waitFor();

  // Assert
  expect(writes).toEqual([]);
});

test('cancel closes the dialog and sends nothing', async ({ page }) => {
  // Arrange
  const { writes } = await openAccounts(page);
  await page.getByRole('button', { name: /^Edit Everyday/ }).click();
  await nameInput(page).fill('Holiday card');

  // Act
  await page.getByRole('button', { name: 'Cancel' }).click();
  await page.getByRole('dialog', { name: 'Edit account' }).waitFor({ state: 'hidden' });

  // Assert
  expect(writes).toEqual([]);
});
