// Made-up rows for the Subscriptions screen. Names and numbers are invented.
const sub = {
  id: 'sub-1', merchant_id: 'm-acme', currency: 'EGP', amount: 120, cycle: 'Monthly', next_renewal: '2099-01-01', charges: 5,
  first_charge: '2025-01-01', last_charge: '2025-12-01', per_cycle: 1, previous_price: null, monthly_cost: 120, status: 'Active', account_id: null, updated_at: '2026-01-01T00:00:00Z',
};
export const subscriptionTables = {
  subscriptions: [sub, { ...sub, id: 'sub-2', merchant_id: 'm-gone', amount: 60, status: 'Probably stopped', next_renewal: null }],
  subscription_links: [],
  v_merchants: [
    { id: 'm-acme', display_name: 'Acme Video', tx_count: 5, spent_egp: 600, last_seen: '2025-12-01T10:00:00Z', app_domain: null, category_id: null, category_source: null, logo_data: null },
  ],
  merchants: [{ id: 'm-acme', display_name: 'Acme Video', category_id: null, app_domain: null, logo_data: null }, { id: 'm-gone', display_name: 'Gone Music', category_id: null, app_domain: null, logo_data: null }],
};
