// Made-up rows for the "pick an existing app" flows. Names and numbers are invented.
import { subscriptionTables } from './subscriptions';
import { suggestTables, autoCharges } from './reviewFlow';

const link = (id: number, name: string, amount: number, merchant_id: string) => ({
  id, name, plan: null, amount, currency: 'EGP', cycle: 'Monthly', merchant_id, category_id: null,
  next_renewal: null, app_domain: `${name.toLowerCase()}.example`, note: null, logo_data: null, logo_checked_at: null, updated_at: '2026-01-01T00:00:00Z',
});

// Review D: Acme Video is detected but not linked; Beta is a saved app of another merchant.
export const pickD = { ...subscriptionTables, subscription_links: [link(2, 'Beta', 80, 'm-other')], categories: [] };
// The two automatic, unlinked charges the "Yes" step reads for Acme Video.
export const dChargeIds = [{ id: 'tx-d1' }, { id: 'tx-d2' }];

// Review H: Alpha (120) and Beta (50) share a merchant; Gamma is another saved app. The 120 charges match Alpha.
export const pickH = { ...suggestTables, subscription_links: [...suggestTables.subscription_links, link(3, 'Gamma', 30, 'm-other')] };
export { autoCharges };

// Transaction detail: a charge of a merchant with no app yet, and two saved apps of other merchants.
export const pickTx = {
  v_transactions: [{
    id: 'tx-1', source: 'sms', kind: 'charge', occurred_at: '2026-01-05T10:00:00Z', amount: 120, amount_egp: 120, currency: 'EGP', description: 'Sample Cafe',
    merchant_id: 'm-acme', account_id: null, category_id: null, is_spend: true, rate_pending: false, spend_amount: 120, subscription_link_id: null, subscription_link_source: 'auto',
  }],
  subscription_links: [link(2, 'Beta', 80, 'm-other'), link(3, 'Gamma', 30, 'm-other')],
  merchants: [{ id: 'm-acme', display_name: 'Acme Video', category_id: null, app_domain: null, logo_data: null }],
};
