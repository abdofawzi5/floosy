import { db } from './supabase';
import { unwrap } from './referenceData';
import type { Transaction } from '../types/domain';

const PAGE = 1000;
const COLS = 'id,occurred_at,month,kind,currency,amount,amount_egp,spend_amount,category_id,merchant_id,account_id,source,rate_pending,tag_ids,description,is_spend';

export type ReportRow = Pick<Transaction, 'id' | 'occurred_at' | 'month' | 'kind' | 'currency' | 'amount' | 'amount_egp' | 'spend_amount' | 'category_id' | 'merchant_id' | 'account_id' | 'source' | 'rate_pending' | 'tag_ids' | 'description' | 'is_spend'>;

// All rows of the months the range touches. PostgREST caps a response at 1000 rows, so page until a short page.
export async function fetchReportRows(fromMonth: string, toMonth: string): Promise<ReportRow[]> {
  const out: ReportRow[] = [];
  for (let at = 0; ; at += PAGE) {
    const page = unwrap(
      await db.from('v_transactions').select(COLS).gte('month', fromMonth).lte('month', toMonth).neq('spend_amount', 0).order('id').range(at, at + PAGE - 1),
    ) ?? [];
    out.push(...page);
    if (page.length < PAGE) return out;
  }
}

export interface AccountLabel { id: string; label: string | null }
export async function fetchReportAccounts(): Promise<AccountLabel[]> {
  const rows = unwrap(await db.from('v_accounts').select('id,label')) ?? [];
  return rows.flatMap((r) => (r.id ? [{ id: r.id, label: r.label }] : []));
}
