// Made-up rows for the Review flow tests. Names and numbers are invented.
const link = (id: number, name: string, amount: number) => ({
  id, name, plan: null, amount, currency: 'EGP', cycle: 'Monthly', merchant_id: 'm-bill', category_id: null,
  next_renewal: null, app_domain: `${name.toLowerCase()}.example`, note: null, logo_data: null, logo_checked_at: null, updated_at: '2026-01-01T00:00:00Z',
});

const inbox = (id: string, last_seen: string) => ({ merchant_id: id, example_sms: 'Sample text', last_seen, total_egp: 10, tx_count: 1 });

// Two merchants to sort now, one last seen before the 2025 cutoff (never shown).
export const flowReviewRows = () => [inbox('m-new-1', '2026-01-05T10:00:00Z'), inbox('m-new-2', '2026-01-06T10:00:00Z'), inbox('m-old', '2024-06-01T10:00:00Z')];

export const flowCategories = [{ id: 'food', name: 'Food', name_ar: null, type: 'expense', icon: 'utensils', color: 0, color_hex: null, disabled: false }];

// One merchant with two links: the 120 charges below match only the first link (card H).
export const suggestTables = {
  v_review: [], categories: flowCategories, merchants: [], subscriptions: [],
  subscription_links: [link(1, 'Alpha', 120), link(2, 'Beta', 50)],
};

export const autoCharges = [
  { id: 'tx-a', merchant_id: 'm-bill', occurred_at: '2026-01-03T10:00:00Z', currency: 'EGP', amount: 120, kind: 'charge', subscription_link_id: null, subscription_link_source: 'auto' },
  { id: 'tx-b', merchant_id: 'm-bill', occurred_at: '2026-02-03T10:00:00Z', currency: 'EGP', amount: 120, kind: 'charge', subscription_link_id: null, subscription_link_source: 'auto' },
];
