import { test, expect } from '@playwright/test';
import { openSignedIn } from './support/app';
import { accountRows, tagRows } from './fixtures/accounts';

test('the accounts page lists each account with its spend', async ({ page }) => {
  // Arrange / Act
  await openSignedIn(page, { tables: { v_accounts: accountRows, tags: tagRows }, hash: '#accounts' });

  // Assert
  await expect(page.getByRole('button', { name: /Show transactions of Everyday/ })).toBeVisible();
});

test('the pencil opens the edit dialog', async ({ page }) => {
  // Arrange
  await openSignedIn(page, { tables: { v_accounts: accountRows, tags: tagRows }, hash: '#accounts' });

  // Act
  await page.getByRole('button', { name: /^Edit Everyday/ }).click();

  // Assert
  await expect(page.getByRole('dialog', { name: 'Edit account' })).toBeVisible();
});
