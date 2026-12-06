import { test, expect } from '@playwright/test';
import { openSignedIn } from './support/app';
import { overviewTotals } from './fixtures/tables';

test.use({ colorScheme: 'light' });

test('Overview shows the KPI cards for the chosen month', async ({ page }) => {
  // Arrange / Act
  await openSignedIn(page, { tables: { v_monthly_totals: overviewTotals }, hash: '#overview?month=2026-02' });

  // Assert
  await expect(page.getByRole('link', { name: /Transactions.*25/ })).toBeVisible();
});

test('picking another month changes the KPI cards', async ({ page }) => {
  // Arrange
  await openSignedIn(page, { tables: { v_monthly_totals: overviewTotals }, hash: '#overview?month=2026-02' });

  // Act
  await page.getByRole('button', { name: 'Previous month' }).click();

  // Assert
  await expect(page.getByRole('link', { name: /Transactions.*10/ })).toBeVisible();
});

test('Overview shows the category list for a closed month', async ({ page }) => {
  // Arrange / Act
  await openSignedIn(page, {
    tables: {
      v_monthly_totals: overviewTotals,
      v_spending: [{ occurred_at: '2026-02-03T10:00:00Z', spend_amount: 120 }],
      v_monthly_summary: [{ category_id: 'groceries', month: '2026-02', spent_egp: 120, tx_count: 1 }],
      categories: [{ id: 'groceries', name: 'Groceries', name_ar: null, type: 'expense', icon: null, color: 1, color_hex: null, monthly_budget_egp: null, disabled: false }],
    },
    hash: '#overview?month=2026-02',
  });

  // Assert
  await expect(page.getByRole('heading', { name: 'Where it went' })).toBeVisible();
});
