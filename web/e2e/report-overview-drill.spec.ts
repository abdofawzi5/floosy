import { test, expect, type Locator, type Page } from '@playwright/test';
import { openSignedIn } from './support/app';
import { drillTables, overviewDrillHash, reportDrillHash } from './fixtures/drill';

test.use({ colorScheme: 'light' });

const open = (page: Page, hash: string, tables = drillTables) => openSignedIn(page, { tables, hash });
const card = (page: Page, name: string) => page.getByRole('region', { name, exact: true }).first();
const bar = (page: Page, cardName: string, nth: number) => card(page, cardName).locator('svg path').nth(nth);

test.describe('Overview: This month so far', () => {
  test('clicking the second spending bar opens the Report for that day', async ({ page }) => {
    // Arrange
    await open(page, overviewDrillHash);
    await card(page, 'This month so far').locator('svg path').first().waitFor();

    // Act
    await bar(page, 'This month so far', 1).click();

    // Assert
    await expect(page).toHaveURL(/#report\?from=2026-02-04&to=2026-02-04/);
  });

  test('pressing Enter on a keyboard-selected bar opens the Report for that day', async ({ page }) => {
    // Arrange
    await open(page, overviewDrillHash);
    const chart = card(page, 'This month so far').getByRole('listbox');
    await chart.focus();

    // Act
    await chart.press('ArrowRight'); // day 1 -> day 2 (first day with spend)
    await chart.press('Enter');

    // Assert
    await expect(page).toHaveURL(/#report\?from=2026-02-02&to=2026-02-02/);
  });

  test('a day without spending does not navigate on click', async ({ page }) => {
    // Arrange
    await open(page, overviewDrillHash);
    const chart = card(page, 'This month so far').getByRole('listbox');
    await chart.focus(); // selects day 1, which has no spend

    // Act
    await chart.press('Enter');

    // Assert
    await expect(page).toHaveURL(/#overview/);
  });

  test('the table view row opens the Report for that day', async ({ page }) => {
    // Arrange
    await open(page, overviewDrillHash);
    await card(page, 'This month so far').getByRole('button', { name: 'View as table' }).click();

    // Act
    await page.getByRole('button', { name: /See transactions on .*6/ }).click();

    // Assert
    await expect(page).toHaveURL(/#report\?from=2026-02-06&to=2026-02-06/);
  });

  test('the Forecast row is not a button', async ({ page }) => {
    // Arrange / Act
    await open(page, overviewDrillHash);
    await card(page, 'This month so far').getByRole('button', { name: 'View as table' }).click();

    // Assert
    await expect(page.getByRole('button', { name: /Forecast/ })).toHaveCount(0);
  });

  test('the Report for the clicked day lists that day\'s transactions', async ({ page }) => {
    // Arrange
    await open(page, overviewDrillHash);
    await card(page, 'This month so far').locator('svg path').first().waitFor();

    // Act
    await bar(page, 'This month so far', 1).click();

    // Assert
    await expect(page.getByRole('button', { name: /^Sample Shop 2,/ })).toBeVisible();
  });
});

test.describe('Overview: whole-row click on the table view', () => {
  // A real mouse click on the right part of the row (clear of the button text): the row button is stretched
  // over the row, so Locator.click would refuse ("intercepts"). Scroll first: mouse.click needs the point in view.
  const clickRowEnd = async (page: Page, row: Locator) => {
    await row.scrollIntoViewIfNeeded();
    const box = await row.boundingBox();
    await page.mouse.click((box?.x ?? 0) + (box?.width ?? 0) - 24, (box?.y ?? 0) + (box?.height ?? 0) / 2);
  };
  const dayRow = (page: Page) => card(page, 'This month so far').getByRole('row', { name: /See transactions on 6 Feb/ });
  const dayItem = (page: Page) => card(page, 'This month so far').getByRole('listitem').filter({ has: page.getByRole('button', { name: 'See transactions on 6 Feb' }) });

  test('clicking the right end of a row opens the Report for that day', async ({ page }) => {
    // Arrange
    await open(page, overviewDrillHash);
    await card(page, 'This month so far').getByRole('button', { name: 'View as table' }).click();

    // Act
    await clickRowEnd(page, dayRow(page));

    // Assert
    await expect(page).toHaveURL(/#report\?from=2026-02-06&to=2026-02-06/);
  });

  test('clicking the right end of a row in the compact layout opens the Report for that day', async ({ page }) => {
    // Arrange
    await page.setViewportSize({ width: 600, height: 900 });
    await open(page, overviewDrillHash);
    await card(page, 'This month so far').getByRole('button', { name: 'View as table' }).click();

    // Act
    await clickRowEnd(page, dayItem(page));

    // Assert
    await expect(page).toHaveURL(/#report\?from=2026-02-06&to=2026-02-06/);
  });
});

test.describe('Overview: Last 6 months', () => {
  test('clicking a month bar opens that month in Transactions', async ({ page }) => {
    // Arrange
    await open(page, overviewDrillHash);
    await card(page, 'Last 6 months').locator('svg path').first().waitFor();

    // Act
    await bar(page, 'Last 6 months', 0).click();

    // Assert
    await expect(page).toHaveURL(/#transactions\?month=2026-01/);
  });

  test('the table view row opens that month in Transactions', async ({ page }) => {
    // Arrange
    await open(page, overviewDrillHash);
    await card(page, 'Last 6 months').getByRole('button', { name: 'View as table' }).click();

    // Act
    await page.getByRole('button', { name: 'See January 2026 transactions' }).click();

    // Assert
    await expect(page).toHaveURL(/#transactions\?month=2026-01/);
  });
});

test.describe('Overview: Load more', () => {
  test('Where it went starts with 5 of 7 rows', async ({ page }) => {
    // Arrange / Act
    await open(page, overviewDrillHash);

    // Assert
    await expect(card(page, 'Where it went').getByRole('listitem')).toHaveCount(5);
  });

  test('Where it went has no Other row', async ({ page }) => {
    // Arrange / Act
    await open(page, overviewDrillHash);
    await card(page, 'Where it went').getByRole('listitem').first().waitFor();

    // Assert
    await expect(card(page, 'Where it went').getByText('Other', { exact: true })).toHaveCount(0);
  });

  test('Where it went Load more shows the remaining rows', async ({ page }) => {
    // Arrange
    await open(page, overviewDrillHash);

    // Act
    await card(page, 'Where it went').getByRole('button', { name: 'Load more (2 left)' }).click();

    // Assert
    await expect(card(page, 'Where it went').getByRole('listitem')).toHaveCount(7);
  });

  test('Where it went hides Load more once all rows show', async ({ page }) => {
    // Arrange
    await open(page, overviewDrillHash);

    // Act
    await card(page, 'Where it went').getByRole('button', { name: 'Load more (2 left)' }).click();

    // Assert
    await expect(card(page, 'Where it went').getByRole('button', { name: /Load more/ })).toHaveCount(0);
  });

  test('Where it went reports how many rows show before Load more', async ({ page }) => {
    // Arrange / Act
    await open(page, overviewDrillHash);

    // Assert
    await expect(card(page, 'Where it went').getByRole('status')).toHaveText('Showing 5 of 7');
  });

  test('Where it went hides the status line once all rows show', async ({ page }) => {
    // Arrange
    await open(page, overviewDrillHash);

    // Act
    await card(page, 'Where it went').getByRole('button', { name: 'Load more (2 left)' }).click();

    // Assert
    await expect(card(page, 'Where it went').getByRole('status')).toHaveCount(0);
  });

  test('Load more moves focus to the first new row', async ({ page }) => {
    // Arrange
    await open(page, overviewDrillHash);

    // Act
    await card(page, 'Where it went').getByRole('button', { name: 'Load more (2 left)' }).click();

    // Assert
    await expect(card(page, 'Where it went').getByRole('button', { name: /^Sample cat 6:/ })).toBeFocused();
  });

  test('Spending by tag starts with 5 of 7 rows', async ({ page }) => {
    // Arrange / Act
    await open(page, overviewDrillHash);

    // Assert
    await expect(card(page, 'Spending by tag').getByRole('listitem')).toHaveCount(5);
  });

  test('Spending by tag Load more shows the remaining rows', async ({ page }) => {
    // Arrange
    await open(page, overviewDrillHash);

    // Act
    await card(page, 'Spending by tag').getByRole('button', { name: 'Load more (2 left)' }).click();

    // Assert
    await expect(card(page, 'Spending by tag').getByRole('listitem')).toHaveCount(7);
  });
});

test.describe('Report charts', () => {
  test('the category chart shows 5 categories plus Other', async ({ page }) => {
    // Arrange / Act
    await open(page, reportDrillHash);

    // Assert
    await expect(card(page, 'Spending by category').getByRole('option')).toHaveCount(6);
  });

  test('clicking a category bar opens that category in Transactions', async ({ page }) => {
    // Arrange
    await open(page, reportDrillHash);
    await card(page, 'Spending by category').locator('svg path').first().waitFor();

    // Act
    await bar(page, 'Spending by category', 1).click();

    // Assert
    await expect(page).toHaveURL(/#transactions\?.*category=cat-2/);
  });

  test('clicking a tag bar opens that tag in Transactions', async ({ page }) => {
    // Arrange
    await open(page, reportDrillHash);
    await card(page, 'Spending by tag').locator('svg path').first().waitFor();

    // Act
    await bar(page, 'Spending by tag', 2).click();

    // Assert
    await expect(page).toHaveURL(/#transactions\?.*tag=tag-3/);
  });

  test('the Other bar does not navigate', async ({ page }) => {
    // Arrange
    await open(page, reportDrillHash);
    await card(page, 'Spending by category').locator('svg path').first().waitFor();

    // Act
    await bar(page, 'Spending by category', 5).click();

    // Assert
    await expect(page).toHaveURL(/#report/);
  });

  test('the category table view lists a category with its share', async ({ page }) => {
    // Arrange
    await open(page, reportDrillHash);

    // Act
    await card(page, 'Spending by category').getByRole('button', { name: 'View as table' }).click();

    // Assert
    await expect(card(page, 'Spending by category').getByText(/^Sample cat 1 \(\d+%\)$/)).toBeVisible();
  });

  test('a category table row opens that category in Transactions', async ({ page }) => {
    // Arrange
    await open(page, reportDrillHash);
    await card(page, 'Spending by category').getByRole('button', { name: 'View as table' }).click();

    // Act
    await card(page, 'Spending by category').getByRole('button', { name: /^Sample cat 3\./ }).click();

    // Assert
    await expect(page).toHaveURL(/#transactions\?.*category=cat-3/);
  });

  test('the tag table view lists a tag', async ({ page }) => {
    // Arrange
    await open(page, reportDrillHash);

    // Act
    await card(page, 'Spending by tag').getByRole('button', { name: 'View as table' }).click();

    // Assert
    await expect(card(page, 'Spending by tag').getByText(/^Sample tag 1 \(\d+%\)$/)).toBeVisible();
  });
});

test.describe('Report single day', () => {
  const dayHash = '#report?from=2026-02-04&to=2026-02-04';

  test('shows the day card with that day only', async ({ page }) => {
    // Arrange / Act
    await open(page, dayHash);

    // Assert
    await expect(page.getByRole('heading', { name: /^Transactions on / })).toBeVisible();
  });

  test('lists the day\'s transaction count', async ({ page }) => {
    // Arrange / Act
    await open(page, dayHash);

    // Assert
    await expect(page.locator('p', { hasText: /^3 transactions$/ })).toBeVisible();
  });

  test('lists a declined row with its chip', async ({ page }) => {
    // Arrange / Act
    await open(page, dayHash);

    // Assert
    await expect(page.getByRole('button', { name: /^Sample Declined,.*Declined$/ })).toBeVisible();
  });

  test('lists a salary row of the day', async ({ page }) => {
    // Arrange / Act
    await open(page, dayHash);

    // Assert
    await expect(page.getByRole('button', { name: /^Sample Salary,/ })).toBeVisible();
  });

  test('the salary row shows its real amount', async ({ page }) => {
    // Arrange / Act
    await open(page, dayHash);

    // Assert
    await expect(page.getByRole('button', { name: /^Sample Salary, EGP \+900\.00,/ })).toBeVisible();
  });

  test('does not list another day\'s transaction', async ({ page }) => {
    // Arrange
    await open(page, dayHash);
    await page.getByRole('heading', { name: /^Transactions on / }).waitFor();

    // Act / Assert
    await expect(page.getByRole('button', { name: /^Sample Shop 3,/ })).toHaveCount(0);
  });

  test('hides the trend chart', async ({ page }) => {
    // Arrange
    await open(page, dayHash);
    await page.getByRole('heading', { name: /^Transactions on / }).waitFor();

    // Act / Assert
    await expect(page.getByRole('heading', { name: 'Spending per day' })).toHaveCount(0);
  });

  test('the card action opens the month in Transactions', async ({ page }) => {
    // Arrange
    await open(page, dayHash);

    // Act
    await page.getByRole('link', { name: 'See the month in Transactions' }).click();

    // Assert
    await expect(page).toHaveURL(/#transactions\?month=2026-02/);
  });

  test('a longer range keeps the Biggest transactions card', async ({ page }) => {
    // Arrange / Act
    await open(page, reportDrillHash);

    // Assert
    await expect(page.getByRole('heading', { name: 'Biggest transactions' })).toBeVisible();
  });
});
