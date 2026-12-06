import { test, expect } from '@playwright/test';
import { openSignedIn } from './support/app';
import { reviewRows, settingsRow } from './fixtures/tables';

test.use({ colorScheme: 'light' });

const ROUTES: [string, string][] = [
  ['Overview', 'overview'], ['Transactions', 'transactions'], ['Review', 'review'], ['Subscriptions', 'subscriptions'],
  ['Merchants', 'merchants'], ['Accounts', 'accounts'], ['Report', 'report'], ['Settings', 'settings'],
];

test('a signed-in visit lands on Overview', async ({ page }) => {
  // Arrange / Act
  await openSignedIn(page);

  // Assert
  await expect(page.getByRole('link', { name: 'Overview' })).toHaveAttribute('aria-current', 'page');
});

for (const [label, route] of ROUTES) {
  test(`the ${label} nav link opens #${route}`, async ({ page }) => {
    // Arrange
    await openSignedIn(page);

    // Act
    await page.getByRole('link', { name: label }).click();

    // Assert
    await expect(page).toHaveURL(new RegExp(`#${route}$`));
  });
}

test('the Review nav link carries the count of open gaps', async ({ page }) => {
  // Arrange / Act
  await openSignedIn(page, { tables: { v_review: reviewRows } });

  // Assert
  await expect(page.getByRole('link', { name: 'Review, 2 to review' })).toBeVisible();
});

test.describe('on a phone', () => {
  test.use({ viewport: { width: 412, height: 915 } });

  test('the Review tab carries the count of open gaps', async ({ page }) => {
    // Arrange / Act
    await openSignedIn(page, { tables: { v_review: reviewRows } });

    // Assert
    await expect(page.locator('.MuiBottomNavigation-root').getByRole('link', { name: 'Review, 2 to review' })).toBeVisible();
  });
});

test('the Review nav link has no count when nothing is open', async ({ page }) => {
  // Arrange / Act
  await openSignedIn(page);

  // Assert
  await expect(page.getByRole('link', { name: 'Review' })).toHaveText('Review');
});

test('the dark switch sets data-theme="dark" on <html>', async ({ page }) => {
  // Arrange
  await openSignedIn(page);

  // Act
  await page.getByRole('button', { name: 'Switch to dark theme' }).click();

  // Assert
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
});

test('switching back to light sets data-theme="light"', async ({ page }) => {
  // Arrange
  await openSignedIn(page);
  await page.getByRole('button', { name: 'Switch to dark theme' }).click();

  // Act
  await page.getByRole('button', { name: 'Switch to light theme' }).click();

  // Assert
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
});

test('the AR switch sets dir="rtl" on <html>', async ({ page }) => {
  // Arrange
  await openSignedIn(page);

  // Act
  await page.getByRole('button', { name: 'العربية' }).click();

  // Assert
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
});

test('sign out returns to the login page', async ({ page }) => {
  // Arrange
  await openSignedIn(page);

  // Act
  await page.getByRole('button', { name: 'Sign out' }).click();

  // Assert
  await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible();
});

test('an unknown hash is replaced with #overview', async ({ page }) => {
  // Arrange / Act
  await openSignedIn(page, { hash: '#nowhere' });

  // Assert
  await expect(page).toHaveURL(/#overview$/);
});

test('focus moves to <main> when the route changes', async ({ page }) => {
  // Arrange
  await openSignedIn(page);

  // Act
  await page.getByRole('link', { name: 'Transactions' }).click();

  // Assert
  await expect(page.locator('main')).toBeFocused();
});

test('Check-in is in the nav when its flag is on', async ({ page }) => {
  // Arrange / Act
  await openSignedIn(page, { tables: { settings: [settingsRow({ checkin: true })] } });

  // Assert
  await expect(page.getByRole('link', { name: 'Check-in' })).toBeVisible();
});

test('Check-in is not in the nav when its flag is off', async ({ page }) => {
  // Arrange / Act
  await openSignedIn(page, { tables: { settings: [settingsRow()] } });
  await page.getByRole('link', { name: 'Settings' }).waitFor();

  // Assert
  await expect(page.getByRole('link', { name: 'Check-in' })).toHaveCount(0);
});
