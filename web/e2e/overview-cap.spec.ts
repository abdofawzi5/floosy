import { test, expect } from '@playwright/test';
import { openSignedIn } from './support/app';
import { overviewTotals, settingsRow } from './fixtures/tables';

test.use({ colorScheme: 'light' });

// Four insight flags on: only the first two in the old order (checkin, letter) may show.
const open = (page: import('@playwright/test').Page) => openSignedIn(page, {
  tables: { v_monthly_totals: overviewTotals, settings: [settingsRow({ checkin: true, letter: true, fees: true, worth_it: true })] },
  hash: '#overview?month=2026-02',
});

test('with four insight flags on, the check-in prompt shows first', async ({ page }) => {
  // Arrange / Act
  await open(page);

  // Assert
  await expect(page.getByRole('heading', { name: 'Weekly check-in', level: 2 })).toBeVisible();
});

test('with four insight flags on, the monthly letter shows second', async ({ page }) => {
  // Arrange / Act
  await open(page);

  // Assert
  await expect(page.getByText('Write my monthly letter for February 2026')).toBeVisible();
});

test('with four insight flags on, exactly two insight cards show: check-in and letter', async ({ page }) => {
  // Arrange / Act
  await open(page);

  // Assert
  await expect(page.locator('[data-slot="insights"] > section h2')).toHaveText(['Weekly check-in', 'Monthly letter']);
});

test('with four insight flags on, the bank fees card is capped out', async ({ page }) => {
  // Arrange
  await open(page);
  await page.getByText('Write my monthly letter for February 2026').waitFor();

  // Act / Assert
  await expect(page.getByRole('heading', { name: 'Bank fees' })).toHaveCount(0);
});

test('with four insight flags on, the not-worth-it card is capped out', async ({ page }) => {
  // Arrange
  await open(page);
  await page.getByText('Write my monthly letter for February 2026').waitFor();

  // Act / Assert
  await expect(page.getByText('Nothing marked not worth it in February 2026.')).toHaveCount(0);
});

test('the empty-state Add button opens the add transaction dialog', async ({ page }) => {
  // Arrange
  await openSignedIn(page, { tables: { v_monthly_totals: [{ month: '2026-02', tx_count: 0, spent_egp: 0 }] }, hash: '#overview?month=2026-02' });

  // Act
  await page.getByRole('button', { name: 'Add transaction' }).first().click();

  // Assert
  await expect(page.getByRole('dialog', { name: 'Add transaction' })).toBeVisible();
});
