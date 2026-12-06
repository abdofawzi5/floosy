import { test, expect } from '@playwright/test';
import { openSignedIn } from './support/app';
import { subscriptionTables } from './fixtures/subscriptions';

test.use({ colorScheme: 'light' });

test('the Subscriptions page lists a made-up subscription', async ({ page }) => {
  // Arrange / Act
  await openSignedIn(page, { tables: subscriptionTables, hash: '#subscriptions' });

  // Assert
  await expect(page.getByRole('button', { name: /^Link Acme Video to an app/ })).toBeVisible();
});

test('the needs-a-look notice counts both unlinked subscriptions', async ({ page }) => {
  // Arrange / Act
  await openSignedIn(page, { tables: subscriptionTables, hash: '#subscriptions' });

  // Assert
  await expect(page.getByText('2 subscriptions need a look')).toBeVisible();
});

test('an empty account shows the empty state', async ({ page }) => {
  // Arrange / Act
  await openSignedIn(page, { hash: '#subscriptions' });

  // Assert
  await expect(page.getByRole('heading', { name: 'No subscriptions found' })).toBeVisible();
});

test('opening a subscription shows the link dialog with its name filled', async ({ page }) => {
  // Arrange
  await openSignedIn(page, { tables: subscriptionTables, hash: '#subscriptions' });

  // Act
  await page.getByRole('button', { name: /^Link Acme Video to an app/ }).click();

  // Assert
  await expect(page.getByRole('dialog').getByLabel('Name')).toHaveValue('Acme Video');
});

test('the Find app button is hidden while the Brandfetch client ID is empty', async ({ page }) => {
  // Arrange
  await openSignedIn(page, { tables: subscriptionTables, hash: '#subscriptions' });

  // Act
  await page.getByRole('button', { name: 'Add subscription' }).click();

  // Assert
  await expect(page.getByRole('button', { name: 'Find app' })).toHaveCount(0);
});

test('saving with a zero price shows the price error', async ({ page }) => {
  // Arrange
  await openSignedIn(page, { tables: subscriptionTables, hash: '#subscriptions' });
  await page.getByRole('button', { name: 'Add subscription' }).click();
  await page.getByRole('dialog').getByLabel('Name').fill('Made Up App');

  // Act
  await page.getByRole('dialog').getByRole('button', { name: 'Save' }).click();

  // Assert
  await expect(page.getByText('Enter a price above 0.')).toBeVisible();
});

test('the charges button opens the charges dialog', async ({ page }) => {
  // Arrange
  await openSignedIn(page, { tables: subscriptionTables, hash: '#subscriptions' });

  // Act
  await page.getByRole('button', { name: 'Show charges of Acme Video' }).click();

  // Assert
  await expect(page.getByRole('dialog', { name: 'Charges of Acme Video' })).toBeVisible();
});

test('the rename button opens the merchant dialog with the domain field', async ({ page }) => {
  // Arrange
  await openSignedIn(page, { tables: subscriptionTables, hash: '#subscriptions' });

  // Act
  await page.getByRole('button', { name: 'Rename Acme Video' }).click();

  // Assert
  await expect(page.getByRole('dialog').getByLabel('App domain')).toBeVisible();
});
