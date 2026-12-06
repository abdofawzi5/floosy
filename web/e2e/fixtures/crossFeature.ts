// The Transactions in-memory backend plus the Overview views derived from the same live rows, so one edit shows everywhere.
// Rows and numbers are invented.
import type { Page } from '@playwright/test';
import { openWithBackend, type Row } from './transactionsFlow';
import { txRows } from './transactions';

const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
export const MONTH = txRows[0]?.occurred_at.slice(0, 7) ?? '';

/** Month totals and per-category sums as the server views would compute them from the rows. */
const totals = (rows: Row[]) => {
  const spent = rows.reduce((a, r) => a + (r.is_spend ? Number(r.spend_amount) : 0), 0);
  return [{ month: MONTH, spent_egp: spent, salary_egp: 5000, tx_count: rows.length, subscriptions_egp: 0, installments_egp: 0 }];
};
const summary = (rows: Row[]) => {
  const byCat = new Map<string, { spent: number; n: number }>();
  for (const r of rows.filter((x) => x.is_spend && x.category_id)) {
    const c = byCat.get(String(r.category_id)) ?? { spent: 0, n: 0 };
    byCat.set(String(r.category_id), { spent: c.spent + Number(r.spend_amount), n: c.n + 1 });
  }
  return [...byCat].map(([category_id, c]) => ({ category_id, month: MONTH, spent_egp: c.spent, tx_count: c.n }));
};

/** Signed-in app at `hash` with Transactions and Overview reading the same rows. */
export function openCrossFeature(page: Page, hash: string) {
  return openWithBackend(page, hash, async (rows) => {
    const reply = (fn: (r: Row[]) => unknown) => (route: import('@playwright/test').Route) => route.fulfill({ status: 200, headers: cors, json: fn(rows) as object });
    await page.route('**/rest/v1/v_monthly_totals**', reply(totals));
    await page.route('**/rest/v1/v_monthly_summary**', reply(summary));
    await page.route('**/rest/v1/v_spending**', reply((r) => r.filter((x) => x.is_spend)));
  });
}
