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
