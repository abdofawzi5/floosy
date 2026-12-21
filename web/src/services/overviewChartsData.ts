import { db } from './supabase';
import { unwrapList } from './referenceData';
import type { MonthlySummary, Transaction } from '../types/domain';

export type SpendRow = Pick<Transaction, 'occurred_at' | 'spend_amount'> & Partial<Pick<Transaction, 'currency'>>;
export type TagRow = Pick<Transaction, 'spend_amount' | 'category_id' | 'tag_ids' | 'kind'>;

/** The month's spending rows (feeds the pace chart and the "what counts" label). */
export const fetchSpendingRows = async (month: string): Promise<SpendRow[]> =>
  unwrapList(await db.from('v_spending').select('occurred_at,spend_amount,currency').eq('month', month).limit(5000));

/** Spending per category for one month. */
export const fetchCategorySummary = async (month: string): Promise<MonthlySummary[]> =>
  unwrapList(await db.from('v_monthly_summary').select('*').eq('month', month));

const PAGE = 1000;
/** All of a month's spending rows with tags. PostgREST caps a response at 1000 rows, so page until a short page. */
export async function fetchTagRows(month: string): Promise<TagRow[]> {
  const out: TagRow[] = [];
  for (let at = 0; ; at += PAGE) {
    const page = unwrapList(await db.from('v_transactions').select('spend_amount,category_id,tag_ids,kind').eq('month', month).neq('spend_amount', 0).order('id').range(at, at + PAGE - 1));
    out.push(...page);
    if (page.length < PAGE) return out;
  }
}
