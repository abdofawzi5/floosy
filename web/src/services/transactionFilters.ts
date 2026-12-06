// Pure filter rules for the Transactions screen. The URL hash is the single source of the filters.
import type { RouteParams } from './routes';

export const SHOWS = ['all', 'exp', 'cash', 'usd', 'pend', 'mov', 'edited', 'hidden'] as const;
export type Show = (typeof SHOWS)[number];
export type TxFilters = { month: string; q: string; show: Show; cat: string; acct: string; tag: string; merchant: string };
export type FilterKey = 'show' | 'cat' | 'acct' | 'tag' | 'merchant' | 'q';

export const NO_TAG = '_none';
export const MONTHS_BACK = 24;
const FILTER_KEYS = ['show', 'cat', 'acct', 'tag', 'merchant', 'q'] as const;
/** A value from a picker or the hash; anything unknown means "all". */
export const toShow = (s: string | null | undefined): Show => SHOWS.find((x) => x === s) ?? 'all';

export const blankFilters = (month: string): TxFilters => ({ month, q: '', show: 'all', cat: '', acct: '', tag: '', merchant: '' });

/** Reads the hash params. Unknown or oversized values fall back to "no filter". */
export function filtersFromParams(p: RouteParams, current: string): TxFilters {
  return {
    month: /^\d{4}-\d{2}$/.test(p.month ?? '') ? (p.month ?? current) : current,
    show: toShow(p.show),
    cat: p.category ?? '', acct: (p.account ?? '').slice(0, 200), tag: p.tag ?? '', q: (p.q ?? '').slice(0, 100), merchant: (p.merchant ?? '').slice(0, 200),
  };
}

/** The hash for a filter set; default values are left out. */
export function hashFromFilters(f: TxFilters, current: string): string {
  const p: Record<string, string> = {
    ...(f.month !== current && { month: f.month }), ...(f.show !== 'all' && { show: f.show }), ...(f.cat && { category: f.cat }),
    ...(f.acct && { account: f.acct }), ...(f.tag && { tag: f.tag }), ...(f.merchant && { merchant: f.merchant }), ...(f.q.trim() && { q: f.q.trim() }),
  };
  const qs = new URLSearchParams(p).toString();
  return `#transactions${qs ? `?${qs}` : ''}`;
}

/** A merchant or account filter spans all months. */
export const allMonths = (f: TxFilters): boolean => Boolean(f.merchant || f.acct);
export const isFiltered = (f: TxFilters): boolean => Boolean(f.q.trim() || f.cat || f.acct || f.tag || f.merchant || f.show !== 'all');

/** Filters that show as chips. The Hidden list ignores every other filter. */
export const activeKeys = (f: TxFilters): FilterKey[] =>
  f.show === 'hidden' ? ['show'] : FILTER_KEYS.filter((k) => (k === 'show' ? f.show !== 'all' : String(f[k]).trim() !== ''));

/** Filters that change what the dialog shows (everything but the search text). */
export const dialogCount = (f: TxFilters): number => activeKeys(f).filter((k) => k !== 'q').length;

/** Months to pick from, ascending; always includes the selected one. */
export function monthList(current: string, selected: string, prev: (m: string) => string): string[] {
  const months = [current];
  while (months.length < MONTHS_BACK) months.unshift(prev(months[0] ?? current));
  return months.includes(selected) ? months : [...months, selected].sort();
}

/** Plural form of the "{n} transactions" text. Arabic "zero" reads as "other". */
export function pluralKey(n: number, lang: string): 'one' | 'two' | 'few' | 'many' | 'other' {
  const r = new Intl.PluralRules(lang).select(n);
  return r === 'zero' ? 'other' : r;
}
