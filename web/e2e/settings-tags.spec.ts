import { test, expect } from '@playwright/test';
import { openSignedIn } from './support/app';
import { settingsRow } from './fixtures/tables';

const tag = { id: 'trip', name: 'Sample trip', name_ar: 'رحلة تجريبية', color: 3, color_hex: null, disabled: false, created_at: '2026-01-01T00:00:00Z' };

test('the Tags tab lists a tag with its dates when Trip tags is on', async ({ page }) => {
  // Arrange
  const tables = { settings: [settingsRow({ trip_tags: true })], tags: [tag], tag_ranges: [{ id: 'r1', tag_id: 'trip', since: '2026-03-05', until: '2026-03-10' }] };

  // Act
  await openSignedIn(page, { tables, hash: '#settings?tab=tags' });

  // Assert
  await expect(page.getByRole('button', { name: 'Edit · Sample trip' })).toBeVisible();
});

test('the Tags tab shows the empty state when there are no tags', async ({ page }) => {
  // Arrange
  const tables = { settings: [settingsRow()] };

  // Act
  await openSignedIn(page, { tables, hash: '#settings?tab=tags' });

  // Assert
  await expect(page.getByText('No tags yet')).toBeVisible();
});
