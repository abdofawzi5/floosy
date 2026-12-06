import type { Tables } from './tables';

// Made-up Report data: two November 2026 purchases in one expense category, one merchant.
const base = {
  month: '2026-11', kind: 'charge', currency: 'EGP', category_id: 'cat-food', merchant_id: 'm-shop', account_id: null, source: 'sms',
  rate_pending: false, tag_ids: [], description: null, is_spend: true,
};
export const reportTables: Tables = {
  categories: [{ id: 'cat-food', name: 'Sample food', name_ar: null, type: 'expense', color: 1, color_hex: null, disabled: false, icon: 'utensils', monthly_budget_egp: null }],
  merchants: [{ id: 'm-shop', display_name: 'Sample Shop', category_id: 'cat-food' }],
  v_transactions: [
    { ...base, id: 'r-1', occurred_at: '2026-11-05T10:00:00Z', amount: 120, amount_egp: 120, spend_amount: 120 },
    { ...base, id: 'r-2', occurred_at: '2026-11-09T10:00:00Z', amount: 80, amount_egp: 80, spend_amount: 80 },
  ],
};
