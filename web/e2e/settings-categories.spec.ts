import { test, expect } from '@playwright/test';
import { openSignedIn } from './support/app';
import { settingsRow } from './fixtures/tables';

const categories = [{ id: 'food', name: 'Food', name_ar: 'طعام', type: 'expense', icon: 'utensils', color: 1, color_hex: null, disabled: false, monthly_budget_egp: null }];

test('categories tab lists a category and opens its edit dialog', async ({ page }) => {
  // Arrange
  await openSignedIn(page, { tables: { settings: [settingsRow()], categories }, hash: '#settings?tab=categories' });

  // Act
  await page.getByRole('button', { name: 'Edit · Food' }).click();

  // Assert
  await expect(page.getByRole('dialog', { name: 'Edit category' })).toBeVisible();
});
