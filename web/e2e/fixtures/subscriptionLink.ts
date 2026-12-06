// Made-up rows for the subscription-link edit flow: one linked subscription and two categories. Names and numbers are invented.
import { subscriptionTables } from './subscriptions';

const category = (id: string, name: string) => ({ id, name, name_ar: null, type: 'expense', icon: 'tag', color: 0, color_hex: null, disabled: false, monthly_budget_egp: null });

export const linkRow = {
  id: 7, name: 'Acme Video', plan: null, amount: 120, currency: 'EGP', cycle: 'Monthly', merchant_id: 'm-acme', category_id: 'fun',
  next_renewal: null, app_domain: null, note: null, logo_data: null, logo_checked_at: null, updated_at: '2026-01-01T00:00:00Z',
};

// The last charge of the made-up subscription, linked to link 7 so the row shows the link's category.
const linkedCharge = {
  id: 'tx-1', merchant_id: 'm-acme', occurred_at: '2025-12-01T10:00:00Z', currency: 'EGP', amount: 120, kind: 'charge',
  subscription_link_id: 7, subscription_link_source: 'manual',
};

export const linkedTables = {
  ...subscriptionTables,
  subscription_links: [linkRow],
  v_transactions: [linkedCharge],
  categories: [category('fun', 'Fun'), category('bills', 'Bills')],
};
