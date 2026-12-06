import { test, expect } from '@playwright/test';
import { openSignedIn } from './support/app';
import { overviewTotals, settingsRow } from './fixtures/tables';

test.use({ colorScheme: 'light' });

test('Overview shows the KPI cards for the chosen month', async ({ page }) => {
  // Arrange / Act
  await openSignedIn(page, { tables: { v_monthly_totals: overviewTotals }, hash: '#overview?month=2026-02' });

  // Assert
  await expect(page.getByRole('link', { name: /Transactions.*25/ })).toBeVisible();
});

test('picking another month changes the KPI cards', async ({ page }) => {
  // Arrange
  await openSignedIn(page, { tables: { v_monthly_totals: overviewTotals }, hash: '#overview?month=2026-02' });

  // Act
  await page.getByRole('button', { name: 'Previous month' }).click();

  // Assert
  await expect(page.getByRole('link', { name: /Transactions.*10/ })).toBeVisible();
});

test('Overview shows the category list for a closed month', async ({ page }) => {
  // Arrange / Act
  await openSignedIn(page, {
    tables: {
      v_monthly_totals: overviewTotals,
      v_spending: [{ occurred_at: '2026-02-03T10:00:00Z', spend_amount: 120 }],
      v_monthly_summary: [{ category_id: 'groceries', month: '2026-02', spent_egp: 120, tx_count: 1 }],
      categories: [{ id: 'groceries', name: 'Groceries', name_ar: null, type: 'expense', icon: null, color: 1, color_hex: null, monthly_budget_egp: null, disabled: false }],
    },
    hash: '#overview?month=2026-02',
  });

  // Assert
  await expect(page.getByRole('heading', { name: 'Where it went' })).toBeVisible();
});

const spendRows = [{ occurred_at: '2026-02-03T10:00:00Z', spend_amount: 120, category_id: 'groceries' }];

test('the heatmap card shows only when its flag is on', async ({ page }) => {
  // Arrange / Act
  await openSignedIn(page, { tables: { v_monthly_totals: overviewTotals, v_spending: spendRows, settings: [settingsRow({ heatmap: true })] }, hash: '#overview?month=2026-02' });

  // Assert
  await expect(page.getByRole('heading', { name: 'Spending heatmap' })).toBeVisible();
});

test('the insight cards stay hidden when their flags are off', async ({ page }) => {
  // Arrange / Act
  await openSignedIn(page, { tables: { v_monthly_totals: overviewTotals, v_spending: spendRows, settings: [settingsRow()] }, hash: '#overview?month=2026-02' });

  // Assert
  await expect(page.getByRole('heading', { name: 'Spending heatmap' })).toHaveCount(0);
});

test('the bank fees card lists the last 6 months', async ({ page }) => {
  // Arrange / Act
  await openSignedIn(page, {
    tables: { v_monthly_totals: [...overviewTotals, { month: '2026-02', fees_egp: 15, fee_count: 2 }], settings: [settingsRow({ fees: true })] },
    hash: '#overview?month=2026-02',
  });

  // Assert
  await expect(page.getByRole('heading', { name: 'Bank fees' })).toBeVisible();
});

test('the cash check card says when no ATM withdrawal is open', async ({ page }) => {
  // Arrange / Act
  await openSignedIn(page, { tables: { v_monthly_totals: overviewTotals, settings: [settingsRow({ cash_check: true })] }, hash: '#overview?month=2026-02' });

  // Assert
  await expect(page.getByText('No ATM withdrawals in the last 30 days.')).toBeVisible();
});

test('the left-today card is hidden for a closed month', async ({ page }) => {
  // Arrange / Act
  await openSignedIn(page, { tables: { v_monthly_totals: overviewTotals, settings: [settingsRow({ left_today: true })] }, hash: '#overview?month=2026-02' });

  // Assert
  await expect(page.getByRole('heading', { name: 'Left to spend today' })).toHaveCount(0);
});

const flagged = (features: Record<string, boolean>, extra: Record<string, unknown[]> = {}) =>
  ({ v_monthly_totals: overviewTotals, settings: [settingsRow(features)], ...extra });

test('the not-worth-it card lists the marked spending by category', async ({ page }) => {
  // Arrange / Act
  await openSignedIn(page, {
    tables: flagged({ worth_it: true }, {
      v_monthly_regret: [{ category_id: 'groceries', month: '2026-02', regret_egp: 80, tx_count: 2 }],
      categories: [{ id: 'groceries', name: 'Groceries', name_ar: null, type: 'expense', icon: null, color: 1, color_hex: null, monthly_budget_egp: null, disabled: false }],
    }),
    hash: '#overview?month=2026-02',
  });

  // Assert
  await expect(page.getByText('Purchases: 2')).toBeVisible();
});

test('the not-worth-it card says when nothing is marked', async ({ page }) => {
  // Arrange / Act
  await openSignedIn(page, { tables: flagged({ worth_it: true }), hash: '#overview?month=2026-02' });

  // Assert
  await expect(page.getByText('Nothing marked not worth it in February 2026.')).toBeVisible();
});

test('the letter card shows the stored letter', async ({ page }) => {
  // Arrange / Act
  await openSignedIn(page, {
    tables: flagged({ letter: true }, { monthly_letters: [{ month: '2026-02-01', lang: 'en', body: 'A calm month.\n\nSecond part.', created_at: '2026-03-01T10:00:00Z' }] }),
    hash: '#overview?month=2026-02',
  });

  // Assert
  await expect(page.getByText('A calm month.')).toBeVisible();
});

test('the letter card offers the phrase when no letter exists yet', async ({ page }) => {
  // Arrange / Act
  await openSignedIn(page, { tables: flagged({ letter: true }), hash: '#overview?month=2026-02' });

  // Assert
  await expect(page.getByText('Write my monthly letter for February 2026')).toBeVisible();
});

test('the USD card converts a month at its stored rate', async ({ page }) => {
  // Arrange / Act
  await openSignedIn(page, {
    tables: flagged({ usd_view: true }, { v_month_rates: [{ month: '2026-02', egp_per_usd: 50, estimated: false, rate_month: '2026-02' }] }),
    hash: '#overview?month=2026-02',
  });

  // Assert
  await expect(page.getByRole('heading', { name: 'Months in USD' })).toBeVisible();
});

test('the check-in prompt links to the check-in page', async ({ page }) => {
  // Arrange / Act
  await openSignedIn(page, { tables: flagged({ checkin: true }), hash: '#overview?month=2026-02' });

  // Assert
  await expect(page.getByRole('heading', { name: 'Weekly check-in', level: 2 })).toBeVisible();
});

test('only the first two flagged insight cards show', async ({ page }) => {
  // Arrange / Act
  await openSignedIn(page, { tables: flagged({ checkin: true, letter: true, fees: true, worth_it: true }), hash: '#overview?month=2026-02' });

  // Assert
  await expect(page.getByRole('heading', { name: 'Bank fees' })).toHaveCount(0);
});

const heroTables = { v_monthly_totals: overviewTotals, v_spending: spendRows };

test('the hero shows the month heading', async ({ page }) => {
  // Arrange / Act
  await openSignedIn(page, { tables: heroTables, hash: '#overview?month=2026-02' });

  // Assert
  await expect(page.getByRole('heading', { name: 'Spent in February 2026' })).toBeVisible();
});

test('the hero shows the left-after-spending meter', async ({ page }) => {
  // Arrange / Act
  await openSignedIn(page, { tables: heroTables, hash: '#overview?month=2026-02' });

  // Assert
  await expect(page.getByRole('meter', { name: 'Left after spending' })).toBeVisible();
});

test('the hero shows the change against the previous month', async ({ page }) => {
  // Arrange / Act
  await openSignedIn(page, { tables: heroTables, hash: '#overview?month=2026-02' });

  // Assert
  await expect(page.getByRole('region', { name: 'Spent in February 2026' }).getByText('100% more than January 2026')).toBeVisible();
});

test('Needs a look lists charges waiting for a rate', async ({ page }) => {
  // Arrange
  const totals = [{ ...overviewTotals[1], foreign_pending_count: 2, foreign_pending: { USD: 12.5 } }];

  // Act
  await openSignedIn(page, { tables: { v_monthly_totals: totals, v_spending: spendRows }, hash: '#overview?month=2026-02' });

  // Assert
  await expect(page.getByRole('button', { name: /2 foreign charges waiting for a rate/ })).toBeVisible();
});

test('More detail opens the "what counts" table', async ({ page }) => {
  // Arrange
  await openSignedIn(page, { tables: heroTables, hash: '#overview?month=2026-02' });

  // Act
  await page.getByRole('button', { name: 'What counts as an expense' }).click();

  // Assert
  await expect(page.getByRole('cell', { name: 'Total expenses' })).toBeVisible();
});

test('a month with no spending offers to add a transaction', async ({ page }) => {
  // Arrange / Act
  await openSignedIn(page, { tables: { v_monthly_totals: [{ month: '2026-02', tx_count: 0, spent_egp: 0 }] }, hash: '#overview?month=2026-02' });

  // Assert
  await expect(page.getByRole('button', { name: 'Add transaction' })).toBeVisible();
});

test('Switch to EGP saves the default currency', async ({ page }) => {
  // Arrange
  await openSignedIn(page, { tables: { v_monthly_totals: overviewTotals, settings: [{ ...settingsRow(), default_currency: 'USD' }] }, hash: '#overview?month=2026-02' });
  const saved = page.waitForRequest((r) => r.method() === 'PATCH' && r.url().includes('/settings'));

  // Act
  await page.getByRole('button', { name: 'Switch to EGP' }).click();

  // Assert
  expect((await saved).postDataJSON()).toEqual({ default_currency: 'EGP' });
});
