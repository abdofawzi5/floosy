// Pure: suggest which charges belong to which subscription link when a merchant has several links, by exact
// currency + amount (the auto rule only links single-link merchants). No DOM, no fetch.
import type { SubscriptionLink } from '../types/domain';

const KINDS = new Set(['charge', 'refund', 'declined']);

export interface SuggestTx {
  id: string;
  merchant_id: string | null;
  occurred_at: string;
  currency: string | null;
  amount: number | null;
  kind: string | null;
  subscription_link_id: number | null;
  subscription_link_source: string | null;
}
export interface AmountSuggestion { link: SubscriptionLink; txIds: string[]; count: number; first: string; last: string }

// Sorted by link name then id.
export function amountSuggestions(links: SubscriptionLink[], txs: SuggestTx[]): AmountSuggestion[] {
  const perMerchant = new Map<string | null, number>();
  for (const l of links) perMerchant.set(l.merchant_id, (perMerchant.get(l.merchant_id) ?? 0) + 1);
  const multi = links.filter(l => (perMerchant.get(l.merchant_id) ?? 0) > 1 && l.amount != null && l.currency != null);
  const out = new Map<number, AmountSuggestion>();
  for (const t of txs) {
    if (t.kind == null || !KINDS.has(t.kind) || t.subscription_link_source !== 'auto' || t.subscription_link_id != null) continue;
    const hits = multi.filter(l => l.merchant_id === t.merchant_id && l.currency === t.currency && Number(l.amount) === Number(t.amount));
    const link = hits[0];
    if (hits.length !== 1 || !link) continue;
    const s = out.get(link.id) ?? { link, txIds: [], count: 0, first: t.occurred_at, last: t.occurred_at };
    s.txIds.push(t.id);
    s.count++;
    if (t.occurred_at < s.first) s.first = t.occurred_at;
    if (t.occurred_at > s.last) s.last = t.occurred_at;
    out.set(link.id, s);
  }
  const cmp = (a: string | number, b: string | number) => (a < b ? -1 : a > b ? 1 : 0);
  return [...out.values()].sort((a, b) => cmp(a.link.name, b.link.name) || cmp(a.link.id, b.link.id));
}
