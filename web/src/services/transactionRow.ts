// Pure row logic for the Transactions list: what a row shows and how rows group by day.
import type { Transaction } from '../types/domain';
import { SPEND_KINDS } from './kinds';
import { dayLabel, money, type Lang } from './format';

/** One list row. v_transactions rows have hidden=false; hidden rows come from the table with the view-only fields empty. */
export type TxItem = Pick<Transaction, 'source' | 'kind' | 'amount' | 'currency' | 'description' | 'merchant_id' | 'account_id'
  | 'amount_egp' | 'is_spend' | 'category_id' | 'rate_pending' | 'spend_amount'> & Partial<Pick<Transaction, 'reviewed'>> & { id: string; occurred_at: string; hidden: boolean };

export type RowChip = 'declined' | 'rate_pending' | 'hidden' | 'not_exp' | 'manual';
export type RowAmount = { amount: number; currency: string; sign: boolean; muted: boolean; struck: boolean };

const KIND_ICON: Record<string, string> = {
  charge: 'credit-card', refund: 'arrow-down-left', declined: 'x', atm: 'banknote', xfer_out: 'arrow-up-right',
  xfer_in: 'arrow-down-left', salary: 'arrow-down-left', card_payment: 'credit-card', cash_expense: 'banknote',
};
export const kindIcon = (kind: string | null): string => KIND_ICON[kind ?? ''] ?? 'list';
export const MONEY_IN = ['refund', 'salary', 'xfer_in'];

/** v_transactions decides (is_spend); the kind list covers rows it did not classify. */
export const isSpend = (x: TxItem): boolean => x.is_spend ?? SPEND_KINDS.some((k) => k === x.kind);

export function amountOf(x: TxItem, spend: boolean): RowAmount {
  const cur = x.currency ?? 'EGP';
  if (x.kind === 'declined') return { amount: x.amount ?? 0, currency: cur, sign: false, muted: true, struck: true };
  if (x.rate_pending) return { amount: x.amount ?? 0, currency: cur, sign: false, muted: true, struck: false };
  const e = Number(x.amount_egp ?? x.amount ?? 0);
  if (MONEY_IN.includes(x.kind ?? '')) return { amount: e, currency: 'EGP', sign: true, muted: false, struck: false };
  return spend ? { amount: -e, currency: 'EGP', sign: true, muted: x.hidden, struck: false } : { amount: e, currency: 'EGP', sign: false, muted: true, struck: false };
}

/** One chip at most; tags, USD rate and "edited" live in the row dialog. */
export const chipOf = (x: TxItem, spend: boolean): RowChip | null =>
  x.kind === 'declined' ? 'declined' : x.rate_pending ? 'rate_pending' : x.hidden ? 'hidden' : !spend ? 'not_exp' : x.source === 'manual' ? 'manual' : null;

/** The one accessible name: title, amount, meta, chip text. */
export const rowLabel = (title: string, a: RowAmount, meta: string, chip: string | undefined, lang: Lang): string =>
  [title, money(a.amount, a.currency, lang, { sign: a.sign }), meta, chip].filter(Boolean).join(', ');

export type DayGroup = { day: string; spend: number; items: TxItem[] };

/** Consecutive rows with the same day label share a group; the group shows that day's spending. */
export function groupByDay(rows: readonly TxItem[], lang: Lang): DayGroup[] {
  const groups: DayGroup[] = [];
  for (const x of rows) {
    const day = dayLabel(x.occurred_at, lang);
    const last = groups[groups.length - 1];
    const g = last?.day === day ? last : groups[groups.push({ day, spend: 0, items: [] }) - 1];
    if (!g) continue;
    g.items.push(x);
    g.spend += Number(x.spend_amount ?? 0);
  }
  return groups;
}
