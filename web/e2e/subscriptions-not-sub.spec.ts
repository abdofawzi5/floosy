import { test, expect } from '@playwright/test';
import { openSignedIn } from './support/app';
import { watchWrites } from './support/writes';
import { subscriptionTables } from './fixtures/subscriptions';

test.use({ colorScheme: 'light' });

// Task 433: "Not a subscription" hides the row; Undo in the snackbar brings it back. The mock serves the flag
// the last merchants PATCH set, embedded in the subscriptions rows as PostgREST would.
test('mark not a subscription, the row goes, Undo brings it back', async ({ page }) => {
  // Arrange
  const [acme, ...rest] = subscriptionTables.subscriptions;
  const row = { ...acme, merchants: { not_subscription: false } };
  await openSignedIn(page, { tables: { ...subscriptionTables, subscriptions: [row, ...rest] }, hash: '#subscriptions' });
  await watchWrites(page, {
    onWrite: (w) => { if (w.table === 'merchants') row.merchants = { not_subscription: (w.body as { not_subscription: boolean }).not_subscription }; },
  });
  const acmeRow = page.getByRole('button', { name: /^Link Acme Video to an app/ });

  // Act
  await page.getByRole('button', { name: 'Not a subscription: Acme Video' }).click();
  await acmeRow.waitFor({ state: 'detached' });
  await page.getByRole('button', { name: 'Undo' }).click();

  // Assert
  await expect(acmeRow).toBeVisible();
});
