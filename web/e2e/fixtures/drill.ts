import type { Tables } from './tables';
import { overviewTotals } from './tables';

// Made-up February 2026 data: 7 categories, 7 tags, one purchase each on days 2, 4 ... 14 (largest first).
const ids = [1, 2, 3, 4, 5, 6, 7];
const amount = (i: number) => 100 * (8 - i);
const day = (i: number) => `2026-02-${String(2 * i).padStart(2, '0')}`;
const base = { month: '2026-02', kind: 'charge', currency: 'EGP', account_id: null, source: 'sms', rate_pending: false, description: null, is_spend: true };

export const drillTables: Tables = {
  v_monthly_totals: overviewTotals,
  categories: ids.map((i) => ({ id: `cat-${i}`, name: `Sample cat ${i}`, name_ar: null, type: 'expense', icon: null, color: 1, color_hex: null, monthly_budget_egp: null, disabled: false })),
  tags: ids.map((i) => ({ id: `tag-${i}`, name: `Sample tag ${i}`, name_ar: null, color: 1, color_hex: null, disabled: false, created_at: '2026-01-01T00:00:00Z' })),
  merchants: ids.map((i) => ({ id: `m-${i}`, display_name: `Sample Shop ${i}`, category_id: `cat-${i}` })),
  v_monthly_summary: ids.map((i) => ({ category_id: `cat-${i}`, month: '2026-02', spent_egp: amount(i), tx_count: 1 })),
  v_spending: ids.map((i) => ({ occurred_at: `${day(i)}T10:00:00Z`, spend_amount: amount(i), currency: 'EGP' })),
  v_transactions: [
    ...ids.map((i) => ({
      ...base, id: `d-${i}`, occurred_at: `${day(i)}T10:00:00Z`, amount: amount(i), amount_egp: amount(i), spend_amount: amount(i),
      category_id: `cat-${i}`, merchant_id: `m-${i}`, tag_ids: [`tag-${i}`],
    })),
    // Non-spending rows on day 4 (a declined charge and a salary): only the single-day list shows them.
    { ...base, id: 'n-1', kind: 'declined', occurred_at: '2026-02-04T12:00:00Z', amount: 50, amount_egp: 50, spend_amount: 0, category_id: null, merchant_id: null, tag_ids: [], description: 'Sample Declined', is_spend: false },
    { ...base, id: 'n-2', kind: 'salary', occurred_at: '2026-02-04T08:00:00Z', amount: 900, amount_egp: 900, spend_amount: 0, category_id: null, merchant_id: null, tag_ids: [], description: 'Sample Salary', is_spend: false },
  ],
};

export const overviewDrillHash = '#overview?month=2026-02';
export const reportDrillHash = '#report?from=2026-02-01&to=2026-02-28';
