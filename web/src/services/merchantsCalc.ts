// Merchants list: pure search and sort, no DOM.
import type { Merchant, SubscriptionLink } from '../types/domain';
import { DOMAIN } from './brandSearch';
import { normalize } from './textSearch';

export const SORTS = ['spend', 'count', 'name', 'seen'] as const;
export type MerchantSort = (typeof SORTS)[number];
export const DEFAULT_SORT: MerchantSort = 'spend';
export const nameOf = (m: Merchant): string => m.display_name?.trim() || m.id || '';

const byName = (a: Merchant, b: Merchant) => nameOf(a).localeCompare(nameOf(b));
const KEY: Record<MerchantSort, (a: Merchant, b: Merchant) => number> = {
  spend: (a, b) => Number(b.spent_egp) - Number(a.spent_egp),
  count: (a, b) => (b.tx_count ?? 0) - (a.tx_count ?? 0),
  seen: (a, b) => String(b.last_seen).localeCompare(String(a.last_seen)),
  name: () => 0,
};
const hasTx = (m: Merchant) => (m.tx_count ?? 0) > 0;

// Matches the name or the bank descriptor (Arabic-safe). Merchants with no transactions go last, by name, whatever the sort.
export function listMerchants(rows: Merchant[], { q = '', sort = DEFAULT_SORT }: { q?: string; sort?: MerchantSort } = {}): Merchant[] {
  const n = normalize(q.trim());
  const hit = n ? rows.filter(m => normalize(nameOf(m)).includes(n) || normalize(m.id ?? '').includes(n)) : rows;
  const cmp = KEY[sort];
  const used = hit.filter(hasTx).sort((a, b) => cmp(a, b) || byName(a, b));
  return [...used, ...hit.filter(m => !hasTx(m)).sort(byName)];
}

type LinkKey = Pick<SubscriptionLink, 'currency' | 'amount' | 'merchant_id'>;

// Links migration 024 will drop: same currency+amount among the merged merchants, plus all of them when the kept merchant already has one.
export function droppedLinks(links: LinkKey[], keep: string, merge: string[]): number {
  const key = (l: LinkKey) => `${l.currency}|${Number(l.amount)}`;
  const kept = new Set(links.filter(l => l.merchant_id === keep).map(key));
  const groups = new Map<string, number>();
  for (const l of links) if (l.merchant_id && merge.includes(l.merchant_id)) groups.set(key(l), (groups.get(key(l)) ?? 0) + 1);
  let n = 0;
  for (const [k, c] of groups) n += kept.has(k) ? c : c - 1;
  return n;
}

/** A sort name from outside (URL, combobox); anything unknown gives the default. */
export const asSort = (v: unknown): MerchantSort => SORTS.find((s) => s === v) ?? DEFAULT_SORT;

export type PluralForm = 'one' | 'two' | 'few' | 'many' | 'other';
/** Plural form for a count. Arabic "zero" reads like "other" in the strings. */
export function pluralForm(lang: 'en' | 'ar', n: number): PluralForm {
  const f = new Intl.PluralRules(lang).select(n);
  return f === 'zero' ? 'other' : f;
}

// eslint-disable-next-line no-control-regex -- control characters are exactly what is rejected
const CONTROL = /[\u0000-\u001F\u007F-\u009F]/;
export type EditPatch = { display_name: string | null; app_domain?: string | null; not_subscription?: boolean };
export type EditErrors = { name?: 'bad_name'; domain?: 'bad_dom' | 'bad_dom_len' };
/** Checks the rename form like migration 010 does. Empty name means "use the bank name"; empty domain means no logo. */
export function validateEdit(name: string, domain: string, withDomain: boolean): { patch: EditPatch } | { errors: EditErrors } {
  const display_name = name.trim() || null;
  const errors: EditErrors = {};
  if (display_name && ([...display_name].length > 80 || CONTROL.test(display_name))) errors.name = 'bad_name';
  const app_domain = domain.trim().toLowerCase() || null;
  if (withDomain && app_domain) {
    if (app_domain.length > 253) errors.domain = 'bad_dom_len';
    else if (!DOMAIN.test(app_domain)) errors.domain = 'bad_dom';
  }
  return errors.name || errors.domain ? { errors } : { patch: withDomain ? { display_name, app_domain } : { display_name } };
}
