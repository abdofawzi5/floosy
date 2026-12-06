// Merchants list: pure search and sort, no DOM.
import type { Merchant, SubscriptionLink } from '../types/domain';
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
