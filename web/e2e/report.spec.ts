import { test, expect } from '@playwright/test';
import { openSignedIn } from './support/app';
import { reportTables } from './fixtures/report';

test.use({ colorScheme: 'light' });
const hash = '#report?from=2026-11-01&to=2026-11-30';

test('the report lists a category with its spending', async ({ page }) => {
  // Arrange / Act
  await openSignedIn(page, { tables: reportTables, hash });

  // Assert
  await expect(page.getByRole('button', { name: /^Sample food:/ })).toBeVisible();
});

test('the report shows the biggest transactions card', async ({ page }) => {
  // Arrange / Act
  await openSignedIn(page, { tables: reportTables, hash });

  // Assert
  await expect(page.getByRole('heading', { name: 'Biggest transactions' })).toBeVisible();
});

test('an empty range shows the empty state', async ({ page }) => {
  // Arrange / Act
  await openSignedIn(page, { hash });

  // Assert
  await expect(page.getByRole('heading', { name: 'No spending in this range' })).toBeVisible();
});
