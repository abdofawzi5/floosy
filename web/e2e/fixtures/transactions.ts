// Made-up rows for the Transactions page. Names and numbers are invented.
const day = new Date().toISOString().slice(0, 10);

export const txRows = [
  { id: 'tx-1', source: 'sms', kind: 'charge', occurred_at: `${day}T10:00:00Z`, amount: 120, amount_egp: 120, currency: 'EGP', description: 'Sample Cafe', merchant_id: null,
    account_id: 'acc-1', category_id: 'food', is_spend: true, rate_pending: false, spend_amount: 120 },
  { id: 'tx-2', source: 'sms', kind: 'salary', occurred_at: `${day}T08:00:00Z`, amount: 5000, amount_egp: 5000, currency: 'EGP', description: 'Sample Employer', merchant_id: null,
    account_id: 'acc-1', category_id: null, is_spend: false, rate_pending: false, spend_amount: 0 },
];
export const txAccounts = [{ id: 'acc-1', label: 'Sample card' }];
export const txCategories = [{ id: 'food', name: 'Food', name_ar: 'طعام', icon: 'utensils', color: 1, color_hex: null, type: 'expense', disabled: false }];
