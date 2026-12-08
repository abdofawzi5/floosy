import { db } from './supabase';
import { unwrap } from './referenceData';
import type { Transaction } from '../types/domain';

const PAGE = 1000;
const COLS = 'id,occurred_at,month,kind,currency,amount,amount_egp,spend_amount,category_id,merchant_id,account_id,source,rate_pending,tag_ids,description,is_spend';

export type ReportRow = Pick<Transaction, 'id' | 'occurred_at' | 'month' | 'kind' | 'currency' | 'amount' | 'amount_egp' | 'spend_amount' | 'category_id' | 'merchant_id' | 'account_id' | 'source' | 'rate_pending' | 'tag_ids' | 'description' | 'is_spend'>;

const base = () => db.from('v_transactions').select(COLS);

// Pages a v_transactions query until a short page (PostgREST caps a response at 1000 rows).
async function fetchPaged(filter: (q: ReturnType<typeof base>) => ReturnType<typeof base>): Promise<ReportRow[]> {
  const out: ReportRow[] = [];
  for (let at = 0; ; at += PAGE) {
    const page = unwrap(await filter(base()).order('id').range(at, at + PAGE - 1)) ?? [];
    out.push(...page);
    if (page.length < PAGE) return out;
  }
}

// All spending rows of the months the range touches.
export const fetchReportRows = (fromMonth: string, toMonth: string): Promise<ReportRow[]> =>
  fetchPaged((q) => q.gte('month', fromMonth).lte('month', toMonth).neq('spend_amount', 0));

// Every row of one month, spending or not: the one-day list narrows it to the Cairo day.
export const fetchReportDayRows = (month: string): Promise<ReportRow[]> => fetchPaged((q) => q.eq('month', month));

export interface AccountLabel { id: string; label: string | null }
export async function fetchReportAccounts(): Promise<AccountLabel[]> {
  const rows = unwrap(await db.from('v_accounts').select('id,label')) ?? [];
  return rows.flatMap((r) => (r.id ? [{ id: r.id, label: r.label }] : []));
}
