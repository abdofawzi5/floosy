import { test, expect } from '@playwright/test';
import { openSignedIn } from './support/app';
import { settingsRow } from './fixtures/tables';
import { txAccounts, txCategories, txRows } from './fixtures/transactions';

const tag = { id: 'trip', name: 'Sample trip', name_ar: 'رحلة تجريبية', color: 3, color_hex: null, disabled: false, created_at: '2026-01-01T00:00:00Z' };
const tables = { v_transactions: [txRows[0]], v_accounts: txAccounts, categories: txCategories, settings: [settingsRow({ trip_tags: true })], tags: [tag], tag_ranges: [{ id: 'r1', tag_id: 'trip', since: '2020-01-01', until: '2099-01-01' }] };

test('a tag chip in the transaction dialog gives its icon the chip icon spacing', async ({ page }) => {
  // Arrange
  await openSignedIn(page, { tables, hash: '#transactions' });
  await page.getByRole('button', { name: /Sample Cafe/ }).click();

  // Act
  const icon = page.getByRole('group', { name: 'Tags' }).locator('.MuiChip-icon').first();

  // Assert
  await expect(icon).toHaveCSS('margin-inline-start', '8px');
});
