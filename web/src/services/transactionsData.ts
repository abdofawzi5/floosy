// Server reads for the Transactions screen: v_transactions pages, the spend total, hidden rows, accounts, latest bank SMS.
import { db } from './supabase';
import { unwrap, unwrapList } from './referenceData';
import { allMonths, type TxFilters } from './transactionFilters';
import type { TxItem } from './transactionRow';

export const PAGE = 100;
const SUM_PAGE = 1000;
const MOVING = ['atm', 'xfer_in', 'xfer_out', 'card_payment'];
const COLS = 'id, source, kind, occurred_at, amount, amount_egp, currency, description, merchant_id, account_id, category_id, is_spend, rate_pending, spend_amount, reviewed';
// Hidden rows are not in v_transactions: they are read from the table, all months, other filters off.
const HIDDEN_COLS = 'id, source, kind, occurred_at, amount, currency, description, merchant_id, account_id';

// Search text goes in as a quoted value; LIKE wildcards are escaped so it matches literally. "*" is PostgREST's own wildcard and cannot be escaped, so it is dropped.
export const likePattern = (q: string): string => `%${q.replace(/\*/g, '').replace(/[\\%_]/g, '\\$&')}%`.replace(/[\\"]/g, '\\$&');

function filtered(f: TxFilters, count: boolean) {
  let q = db.from('v_transactions').select(COLS, count ? { count: 'exact' } : {});
  if (f.merchant) q = q.eq('merchant_id', f.merchant);
  if (!allMonths(f)) q = q.eq('month', f.month);
  const s = f.q.trim().slice(0, 100);
  if (s) { const p = `"${likePattern(s)}"`; q = q.or(`merchant_id.ilike.${p},description.ilike.${p},note.ilike.${p}`); }
  if (f.cat) q = q.eq('category_id', f.cat);
  if (f.acct) q = q.eq('account_id', f.acct);
  if (f.tag === '_none') q = q.filter('tag_ids', 'eq', '{}'); else if (f.tag) q = q.contains('tag_ids', [f.tag]);
  if (f.show === 'exp') q = q.eq('is_spend', true);
  else if (f.show === 'cash') q = q.eq('kind', 'cash_expense');
  else if (f.show === 'usd') q = q.eq('currency', 'USD');
  else if (f.show === 'pend') q = q.eq('rate_pending', true);
  else if (f.show === 'mov') q = q.in('kind', MOVING);
  else if (f.show === 'edited') q = q.eq('edited', true);
  return q;
}

export type TxPage = { rows: TxItem[]; total: number; from: number };

const toItem = (r: { id: string | null; occurred_at: string | null } & Omit<TxItem, 'id' | 'occurred_at' | 'hidden'>): TxItem =>
  ({ ...r, id: r.id ?? '', occurred_at: r.occurred_at ?? '', hidden: false });

export async function fetchTransactionsPage(f: TxFilters, from: number): Promise<TxPage> {
  if (f.show === 'hidden') {
    const res = await db.from('transactions').select(HIDDEN_COLS, { count: 'exact' }).eq('hidden', true)
      .order('occurred_at', { ascending: false }).order('id', { ascending: false }).range(from, from + PAGE - 1);
    const rows = unwrapList(res).map((r): TxItem => ({ ...r, hidden: true, amount_egp: null, is_spend: null, category_id: null, rate_pending: null, spend_amount: null, reviewed: null }));
    return { rows, total: res.count ?? rows.length, from };
  }
  const res = await filtered(f, true).order('occurred_at', { ascending: false }).order('id', { ascending: false }).range(from, from + PAGE - 1);
  const rows = unwrapList(res).map(toItem);
  return { rows, total: res.count ?? rows.length, from };
}

/** Total spending of the filtered rows, summed in pages of 1000. */
export async function fetchSpendTotal(f: TxFilters): Promise<number> {
  let sum = 0;
  for (let from = 0; ; from += SUM_PAGE) {
    const data = unwrapList(await filtered(f, false).order('id').range(from, from + SUM_PAGE - 1));
    for (const r of data) sum += Number(r.spend_amount ?? 0);
    if (data.length < SUM_PAGE) return sum;
  }
}

export type AccountRef = { id: string; label: string | null };
export const fetchAccounts = async (): Promise<AccountRef[]> =>
  unwrapList(await db.from('v_accounts').select('id, label')).flatMap((a) => (a.id ? [{ id: a.id, label: a.label }] : []));

/** Date of the newest bank (non-manual) row, for the "Latest bank SMS" cue; null if none or the read fails. */
export async function fetchLatestBankSms(): Promise<string | null> {
  try {
    const rows = unwrap(await db.from('v_transactions').select('occurred_at').neq('source', 'manual').order('occurred_at', { ascending: false }).limit(1));
    return rows?.[0]?.occurred_at?.slice(0, 10) ?? null;
  } catch { return null; }
}
