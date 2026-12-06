// The charges dialog read: charge and declined rows of one link, or of one merchant (optionally one currency and price).
import { db } from './supabase';
import { unwrap } from './referenceData';
import type { TxItem } from './transactionRow';

export const CHARGES_LIMIT = 24;
const COLS = 'id, source, kind, occurred_at, amount, amount_egp, currency, description, merchant_id, account_id, category_id, is_spend, rate_pending, spend_amount';

/** A link lists its linked charges at any price. Without a link: the merchant, narrowed to `amount` only when several apps share it. */
export type ChargesScope = { linkId: number } | { merchantId: string; currency: string; amount: number | null };

/** One string per scope, for the query key. */
export const scopeKey = (s: ChargesScope): string => ('linkId' in s ? `link:${s.linkId}` : `merchant:${s.merchantId}:${s.currency}:${s.amount ?? ''}`);

export type Charges = { rows: TxItem[]; count: number };

export async function fetchCharges(scope: ChargesScope): Promise<Charges> {
  let q = db.from('v_transactions').select(COLS, { count: 'exact' }).in('kind', ['charge', 'declined']);
  if ('linkId' in scope) q = q.eq('subscription_link_id', scope.linkId);
  else {
    q = q.eq('merchant_id', scope.merchantId).eq('currency', scope.currency);
    if (scope.amount !== null) q = q.eq('amount', scope.amount);
  }
  const res = await q.order('occurred_at', { ascending: false }).order('id', { ascending: false }).limit(CHARGES_LIMIT);
  const data = unwrap(res) ?? [];
  const rows = data.flatMap((r) => (r.id && r.occurred_at ? [{ ...r, id: r.id, occurred_at: r.occurred_at, hidden: false }] : []));
  return { rows, count: res.count ?? rows.length };
}
