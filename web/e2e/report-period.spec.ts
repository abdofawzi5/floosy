import { test, expect } from '@playwright/test';
import { openSignedIn } from './support/app';
import { reportTables } from './fixtures/report';

test.use({ colorScheme: 'light' });

test('narrowing the report period shows the new total', async ({ page }) => {
  // Arrange
  await openSignedIn(page, { tables: reportTables, hash: '#report?from=2026-11-01&to=2026-11-30' });
  const total = page.getByRole('link', { name: /^Total spent/ });
  await total.filter({ hasText: '200' }).waitFor();

  // Act
  await page.getByRole('textbox', { name: 'To' }).fill('2026-11-06');

  // Assert
  await expect(total).toContainText('120');
});

test('a period change updates the address bar range', async ({ page }) => {
  // Arrange
  await openSignedIn(page, { tables: reportTables, hash: '#report?from=2026-11-01&to=2026-11-30' });

  // Act
  await page.getByRole('textbox', { name: 'To' }).fill('2026-11-06');

  // Assert
  await expect(page).toHaveURL(/to=2026-11-06/);
});

test('a reversed range shows the range error', async ({ page }) => {
  // Arrange
  await openSignedIn(page, { tables: reportTables, hash: '#report?from=2026-11-01&to=2026-11-30' });

  // Act
  await page.getByRole('textbox', { name: 'To' }).fill('2026-10-01');

  // Assert
  await expect(page.getByText('The end date is before the start date.', { exact: false })).toBeVisible();
});
