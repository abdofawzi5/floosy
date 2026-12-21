// Pure Report maths: filter spending rows by Cairo day range and selections, then every figure the page shows. EGP unless toUsd ran.
import type { Category, Transaction } from '../types/domain';
import { breakdown, isSpending, type BreakdownItem } from './breakdownCalc';
import { days } from './tagRangeCalc';

export const MAX_DAY_BUCKETS = 62; // design: by day up to this many days, else by month
const dayFmt = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo', year: 'numeric', month: '2-digit', day: '2-digit' });
export const cairoDayOf = (ts: string | null): string => dayFmt.format(new Date(ts ?? NaN)); // 'YYYY-MM-DD'
// Only the columns the maths reads, so a screen may load fewer.
export type CalcRow = Pick<Transaction, 'occurred_at' | 'spend_amount' | 'category_id' | 'tag_ids' | 'merchant_id' | 'kind'>;
const num = (r: CalcRow): number => Number(r.spend_amount);

export interface ReportFilter { from: string; to: string; cats?: string[]; tags?: string[]; merchants?: string[] }

// Spending rows with Cairo day in [from, to]. OR within one filter, AND across; an empty or missing list = all. Tag match uses tag_ids.
export function select<R extends CalcRow>(rows: R[], { from, to, cats = [], tags = [], merchants = [] }: ReportFilter, categoriesById: Map<string, Category>): R[] {
  return rows.filter(r => {
    if (!isSpending(r, categoriesById)) return false;
    const d = cairoDayOf(r.occurred_at);
    return d >= from && d <= to
      && (!cats.length || (r.category_id != null && cats.includes(r.category_id)))
      && (!tags.length || (r.tag_ids ?? []).some(t => tags.includes(t)))
      && (!merchants.length || (r.merchant_id != null && merchants.includes(r.merchant_id)));
  });
}

export interface ReportSummary { total: number; count: number; days: number; perDay: number | null; perTxn: number | null }
// KPIs. count skips refunds (negative spend). perDay counts days from `from` to min(to, today); null when that is 0 or less. Nulls when empty.
export function summary(rows: CalcRow[], { from, to, today }: { from: string; to: string; today: string }): ReportSummary {
  const total = rows.reduce((s, r) => s + num(r), 0);
  const count = rows.filter(r => num(r) > 0).length;
  const d = days(from, to < today ? to : today);
  return { total, count, days: d, perDay: rows.length && d > 0 ? total / d : null, perTxn: count ? total / count : null };
}

const addDay = (d: string, n: number): string => new Date(Date.parse(`${d}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10);

export interface Bucket { key: string; value: number; count: number }
// Every bucket in the range present, zeros included.
export function trend(rows: CalcRow[], from: string, to: string): { unit: 'day' | 'month'; buckets: Bucket[] } {
  const unit = days(from, to) <= MAX_DAY_BUCKETS ? 'day' : 'month';
  const keyOf = (d: string) => (unit === 'day' ? d : d.slice(0, 7));
  const map = new Map<string, Bucket>();
  if (unit === 'day') for (let d = from; d <= to; d = addDay(d, 1)) map.set(d, { key: d, value: 0, count: 0 });
  else for (let d = `${from.slice(0, 7)}-01`; d.slice(0, 7) <= to.slice(0, 7); d = addDay(d, 31).slice(0, 7) + '-01') map.set(d.slice(0, 7), { key: d.slice(0, 7), value: 0, count: 0 });
  for (const r of rows) {
    const b = map.get(keyOf(cairoDayOf(r.occurred_at)));
    if (b) { b.value += num(r); if (num(r) > 0) b.count += 1; }
  }
  return { unit, buckets: [...map.values()] };
}

export type RankedRow = BreakdownItem & { isOther?: true };
// Top n plus an "Other" row ({ id: 'other', isOther, spent, count }).
function ranked(rows: CalcRow[], keysOf: (r: CalcRow) => string[], n: number): RankedRow[] {
  const all = breakdown(rows, keysOf);
  if (all.length <= n) return all;
  const rest = all.slice(n); // same shape as rank.ts topWithOther (not imported: Other row here also sums count)
  return [...all.slice(0, n), { id: 'other', isOther: true, spent: rest.reduce((s, k) => s + k.spent, 0), count: rest.reduce((s, k) => s + k.count, 0) }];
}
export const byCategory = (rows: CalcRow[], n = 5): RankedRow[] => ranked(rows, r => (r.category_id ? [r.category_id] : []), n);
export const byTag = (rows: CalcRow[], n = 5): RankedRow[] => ranked(rows, r => r.tag_ids ?? [], n);
// Top merchants: no Other row; rows without a merchant are not listed.
export const byMerchant = (rows: CalcRow[], n = 8): BreakdownItem[] => breakdown(rows, r => (r.merchant_id ? [r.merchant_id] : [])).slice(0, n);

// Every row of the range, newest first (the single-day list).
export const newestFirst = <R extends CalcRow>(rows: R[]): R[] => [...rows].sort((a, b) => (b.occurred_at ?? '').localeCompare(a.occurred_at ?? ''));

// Biggest purchases (refunds out), largest first.
export const biggest = <R extends CalcRow>(rows: R[], n = 5): R[] => rows.filter(r => num(r) > 0).sort((a, b) => num(b) - num(a)).slice(0, n);

// USD mode: each row converted at its own Cairo month's rate. rateOf(month 'YYYY-MM') -> egp_per_usd or falsy.
// -> rows (spend_amount now USD) and missing: [{ month, count }] for months with no rate, their rows left out.
export function toUsd<R extends CalcRow>(rows: R[], rateOf: (month: string) => number | null | undefined): { rows: R[]; missing: { month: string; count: number }[] } {
  const out: R[] = [];
  const miss = new Map<string, number>();
  for (const r of rows) {
    const m = cairoDayOf(r.occurred_at).slice(0, 7);
    const rate = Number(rateOf(m));
    if (rate > 0) out.push({ ...r, spend_amount: num(r) / rate });
    else miss.set(m, (miss.get(m) ?? 0) + 1);
  }
  return { rows: out, missing: [...miss].sort(([a], [b]) => (a < b ? -1 : 1)).map(([month, count]) => ({ month, count })) };
}
