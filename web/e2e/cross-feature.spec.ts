import { test, expect, type Page } from '@playwright/test';
import { openCrossFeature, MONTH } from './fixtures/crossFeature';

test.use({ colorScheme: 'light' });

const hero = (page: Page) => page.locator('a.MuiTypography-h3');
const foodRow = (page: Page) => page.getByRole('button', { name: /^Food:/ });

/** Overview with data loaded, then Transactions, then the Sample Cafe row moved to Fun. */
async function moveCafeToFun(page: Page) {
  await page.getByRole('link', { name: 'Transactions', exact: true }).click();
  await page.getByRole('button', { name: /Sample Cafe/ }).click();
  await page.getByRole('combobox', { name: 'Category' }).click();
  await page.getByRole('option', { name: 'Fun' }).click();
  await page.getByRole('dialog', { name: 'Transaction' }).getByRole('button', { name: 'Save' }).click();
}

async function overviewLoaded(page: Page) {
  await openCrossFeature(page, `#overview?month=${MONTH}`);
  await foodRow(page).waitFor();
}

test.describe('editing a category', () => {
  test('updates the transactions row', async ({ page }) => {
    // Arrange
    await overviewLoaded(page);

    // Act
    await moveCafeToFun(page);

    // Assert
    await expect(page.getByRole('button', { name: /Sample Cafe/ })).toContainText('Not an expense');
  });

  test('updates the overview spent total', async ({ page }) => {
    // Arrange
    await overviewLoaded(page);
    await moveCafeToFun(page);
    await page.getByRole('button', { name: /Sample Cafe/ }).filter({ hasText: 'Not an expense' }).waitFor();

    // Act
    await page.getByRole('link', { name: 'Overview', exact: true }).click();

    // Assert
    await expect(hero(page)).not.toContainText('120');
  });

  test('updates the overview category chart', async ({ page }) => {
    // Arrange
    await overviewLoaded(page);
    await moveCafeToFun(page);
    await page.getByRole('button', { name: /Sample Cafe/ }).filter({ hasText: 'Not an expense' }).waitFor();

    // Act
    await page.getByRole('link', { name: 'Overview', exact: true }).click();

    // Assert
    await expect(foodRow(page)).toHaveCount(0);
  });

  test('sends no new request for the categories, settings or rates cards', async ({ page }) => {
    // Arrange
    await overviewLoaded(page);
    await page.getByRole('link', { name: 'Transactions', exact: true }).click();
    await page.getByRole('button', { name: /Sample Cafe/ }).waitFor();
    const untouched: string[] = [];
    page.on('request', (r) => { if (/\/rest\/v1\/(categories|settings|v_month_rates)\b/.test(r.url())) untouched.push(r.url()); });

    // Act
    await page.getByRole('button', { name: /Sample Cafe/ }).click();
    await page.getByRole('combobox', { name: 'Category' }).click();
    await page.getByRole('option', { name: 'Fun' }).click();
    await page.getByRole('dialog', { name: 'Transaction' }).getByRole('button', { name: 'Save' }).click();
    await page.getByRole('button', { name: /Sample Cafe/ }).filter({ hasText: 'Not an expense' }).waitFor();
    await page.getByRole('link', { name: 'Overview', exact: true }).click();
    await hero(page).filter({ hasNotText: '120' }).waitFor();

    // Assert
    expect(untouched).toEqual([]);
  });
});

async function fillCashExpense(page: Page) {
  const dialog = page.getByRole('dialog', { name: 'Add transaction' });
  await dialog.getByLabel('Amount (EGP)').fill('45');
  await dialog.getByLabel('Where or what').fill('Sample Taxi');
  await dialog.getByRole('combobox', { name: 'Category' }).click();
  await page.getByRole('option', { name: 'Food' }).click();
  await dialog.getByRole('button', { name: 'Save' }).click();
}

test.describe('adding a cash expense from the FAB on a phone', () => {
  test.use({ viewport: { width: 412, height: 915 } });

  test('raises the overview spent total', async ({ page }) => {
    // Arrange
    await overviewLoaded(page);

    // Act
    await page.getByRole('button', { name: 'Add transaction' }).click();
    await fillCashExpense(page);

    // Assert
    await expect(hero(page)).toContainText('165');
  });

  test('shows the new row in Transactions', async ({ page }) => {
    // Arrange
    await overviewLoaded(page);
    await page.getByRole('button', { name: 'Add transaction' }).click();
    await fillCashExpense(page);
    await hero(page).filter({ hasText: '165' }).waitFor();

    // Act
    await page.locator('.MuiBottomNavigation-root').getByRole('link', { name: 'Transactions' }).click();

    // Assert
    await expect(page.getByRole('button', { name: /Sample Taxi/ })).toBeVisible();
  });
});

test('adding a cash expense from the desktop sidebar button raises the overview spent total', async ({ page }) => {
  // Arrange
  await overviewLoaded(page);

  // Act
  await page.getByRole('complementary').getByRole('button', { name: 'Add transaction' }).click();
  await fillCashExpense(page);

  // Assert
  await expect(hero(page)).toContainText('165');
});

test('the FAB is hidden on desktop', async ({ page }) => {
  // Arrange / Act
  await overviewLoaded(page);

  // Assert
  await expect(page.locator('.MuiFab-root')).toBeHidden();
});

test.describe('signing out', () => {
  async function signOutThenBackIn(page: Page) {
    const key = await page.evaluate(() => Object.keys(localStorage).find((k) => k.endsWith('-auth-token')) ?? '');
    const session = await page.evaluate((k) => JSON.parse(localStorage.getItem(k) ?? '{}') as object, key);
    await page.getByRole('complementary').getByRole('button', { name: 'Sign out' }).click();
    await page.getByLabel('Email').waitFor();
    return { key, session };
  }

  test('returns to the login screen', async ({ page }) => {
    // Arrange
    await openCrossFeature(page, '#transactions');
    await page.getByRole('button', { name: /Sample Cafe/ }).waitFor();

    // Act
    await signOutThenBackIn(page);

    // Assert
    await expect(page.getByRole('button', { name: 'Send link' })).toBeVisible();
  });

  test('the next sign-in shows a loading state, not the previous data', async ({ page }) => {
    // Arrange
    await openCrossFeature(page, '#transactions');
    await page.getByRole('button', { name: /Sample Cafe/ }).waitFor();
    const { key, session } = await signOutThenBackIn(page);
    await page.route('**/rest/v1/v_transactions**', () => { /* held: the answer never arrives, so only a cached copy could fill the list */ });

    // Act
    await page.evaluate(({ k, s }) => new BroadcastChannel(k).postMessage({ event: 'SIGNED_IN', session: s }), { k: key, s: session });
    await page.getByRole('status', { name: 'Loading' }).first().waitFor();

    // Assert
    await expect(page.getByRole('button', { name: /Sample Cafe/ })).toHaveCount(0);
  });
});
