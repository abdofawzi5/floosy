import { db } from './supabase';
import { unwrapList } from './referenceData';
import type { TxItem } from './transactionRow';
import { reviewRows, type ReviewRow } from './reviewCalc';

const RULE_PRIORITY = 100;
const UNREVIEWED_COLS = 'id, source, kind, occurred_at, amount, amount_egp, currency, description, merchant_id, account_id, category_id, is_spend, rate_pending, spend_amount, reviewed';

export const fetchReviewItems = async (): Promise<ReviewRow[]> => reviewRows(unwrapList(await db.from('v_review').select('*')));

/** The rule was saved but the merchants were not assigned: the caller must not insert the rule again. */
export class RulePartialError extends Error {}

export type AssignRequest = {
  ids: string[];
  categoryId: string;
  /** Insert this rule first. `saved`: it is already in the database (a retry), so skip the insert. */
  rule?: { pattern: string; saved: boolean };
};

export async function assignMerchants({ ids, categoryId, rule }: AssignRequest): Promise<void> {
  if (rule?.saved) {
    // Already saved by an earlier press: make it follow the category chosen now (a no-op when unchanged).
    const { error } = await db.from('rules').update({ category_id: categoryId }).eq('pattern', rule.pattern).eq('priority', RULE_PRIORITY);
    if (error) throw new RulePartialError(error.message);
  }
  if (rule && !rule.saved) {
    const { error } = await db.from('rules').insert({ priority: RULE_PRIORITY, pattern: rule.pattern, category_id: categoryId });
    if (error) throw new Error(error.message);
  }
  const { error } = await db.from('merchants').update({ category_id: categoryId }).in('id', ids);
  if (error) throw rule ? new RulePartialError(error.message) : new Error(error.message);
}

export type UnreviewedPage = { rows: TxItem[]; total: number };

/** Unreviewed rows, newest first, any kind and date. The screen shows them 5 at a time from what is loaded. */
export async function fetchUnreviewed(limit = 100): Promise<UnreviewedPage> {
  const res = await db.from('v_transactions').select(UNREVIEWED_COLS, { count: 'exact' }).eq('reviewed', false)
    .order('occurred_at', { ascending: false }).order('id', { ascending: false }).limit(limit);
  const rows = unwrapList(res).map((r): TxItem => ({ ...r, id: r.id ?? '', occurred_at: r.occurred_at ?? '', hidden: false }));
  return { rows, total: res.count ?? rows.length };
}
