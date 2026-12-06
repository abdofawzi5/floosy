import { test, expect, type Page } from '@playwright/test';
import { openSignedIn } from './support/app';
import { watchWrites } from './support/writes';
import { linkedTables } from './fixtures/subscriptionLink';

test.use({ colorScheme: 'light' });

async function removeLink(page: Page) {
  await openSignedIn(page, { tables: linkedTables, hash: '#subscriptions' });
  const watch = await watchWrites(page);
  await page.getByRole('button', { name: /^Edit Acme Video/ }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Remove link' }).click();
  return watch;
}

test('Remove link closes the dialog', async ({ page }) => {
  // Arrange / Act
  await removeLink(page);

  // Assert
  await expect(page.getByRole('dialog')).toHaveCount(0);
});

test('Remove link shows the removed toast with Undo', async ({ page }) => {
  // Arrange / Act
  await removeLink(page);

  // Assert
  await expect(page.getByRole('button', { name: 'Undo' })).toBeVisible();
});

test('Undo inserts the link back with a POST', async ({ page }) => {
  // Arrange
  const { writes } = await removeLink(page);

  // Act
  await page.getByRole('button', { name: 'Undo' }).click();

  // Assert
  await expect.poll(() => writes.map((w) => w.method).join(',')).toBe('DELETE,POST');
});

test('saving a link with a bad website shows the error and sends nothing', async ({ page }) => {
  // Arrange
  await openSignedIn(page, { tables: linkedTables, hash: '#subscriptions' });
  const { writes } = await watchWrites(page);
  await page.getByRole('button', { name: /^Edit Acme Video/ }).click();
  const dialog = page.getByRole('dialog');

  // Act
  await dialog.getByLabel('App website (optional)').fill('acme.example/path');
  await dialog.getByRole('button', { name: 'Save' }).click();
  await dialog.getByText('Enter a website such as example.com, without https:// or a path.').waitFor();

  // Assert
  expect(writes).toHaveLength(0);
});
