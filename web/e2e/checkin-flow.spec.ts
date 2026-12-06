import { test, expect, type Page } from '@playwright/test';
import { openSignedIn } from './support/app';
import { checkinTables } from './fixtures/checkin';
import { weekWindow } from '../src/services/checkinCalc';
import { overviewTotals } from './fixtures/tables';

test.use({ colorScheme: 'light' });

// Finish returns to a bare #overview, which shows the current month, so that month needs totals too.
const thisMonth = { ...overviewTotals[1], month: new Date().toISOString().slice(0, 7) };
const withTotals = () => ({ ...checkinTables(), v_monthly_totals: [...overviewTotals, thisMonth] });

/** Finished weeks start empty and gain one when the app inserts a check-in. Other tables stay as the fixture says. */
async function trackCheckins(page: Page) {
  const weekStart = weekWindow(new Date().toISOString().slice(0, 10)).start;
  let done = false;
  await page.route('**/rest/v1/checkins**', (route) => {
    const method = route.request().method();
    const headers = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };
    if (method === 'POST') { done = true; return route.fulfill({ status: 201, headers, json: [] }); }
    if (method === 'GET') return route.fulfill({ status: 200, headers, json: done ? [{ week_start: weekStart }] : [] });
    return route.fallback();
  });
}

async function finishWeek(page: Page) {
  await page.getByRole('button', { name: 'Start check-in' }).click();
  await page.getByRole('button', { name: 'Skip' }).click();
  await page.getByRole('button', { name: 'Skip' }).click();
  await page.getByRole('button', { name: 'Finish check-in' }).click();
}

test('the Overview prompt offers the check-in before it is done', async ({ page }) => {
  // Arrange / Act
  await openSignedIn(page, { tables: withTotals(), hash: '#overview?month=2026-02' });

  // Assert
  await expect(page.getByText('Your weekly check-in is ready')).toBeVisible();
});

test('Finish updates the Overview prompt without a reload', async ({ page }) => {
  // Arrange
  await openSignedIn(page, { tables: withTotals(), hash: '#checkin' });
  await trackCheckins(page); // after openSignedIn: the last registered route wins

  // Act
  await finishWeek(page);

  // Assert
  await expect(page.getByText(/Checked in for/)).toBeVisible();
});

test('skipping every card leads to the summary with the skipped count', async ({ page }) => {
  // Arrange
  await openSignedIn(page, { tables: checkinTables(), hash: '#checkin' });
  await page.getByRole('button', { name: 'Start check-in' }).click();

  // Act
  await page.getByRole('button', { name: 'Skip' }).click();
  await page.getByRole('button', { name: 'Skip' }).click();

  // Assert
  await expect(page.getByRole('button', { name: 'Review skipped' })).toBeVisible();
});

test('a failed save shows the error notice', async ({ page }) => {
  // Arrange
  await openSignedIn(page, { tables: checkinTables(), hash: '#checkin' });
  await page.route('**/rest/v1/checkins**', (route) =>
    route.request().method() === 'POST' ? route.fulfill({ status: 500, headers: { 'access-control-allow-origin': '*' }, json: { message: 'boom' } }) : route.fallback());
  await page.getByRole('button', { name: 'Start check-in' }).click();
  await page.getByRole('button', { name: 'Skip' }).click();
  await page.getByRole('button', { name: 'Skip' }).click();

  // Act
  await page.getByRole('button', { name: 'Finish check-in' }).click();

  // Assert
  await expect(page.getByText(/Couldn.t save/)).toBeVisible();
});
