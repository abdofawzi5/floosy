// Pure: suggest which charges belong to which subscription link when a merchant has several links, by exact
// currency + amount (rule R1 only links single-link merchants). No DOM, no fetch.
const KINDS = new Set(['charge', 'refund', 'declined']);

// links: subscription_links rows. txs: { id, merchant_id, occurred_at, currency, amount, kind, subscription_link_id,
// subscription_link_source }. -> [{ link, txIds, count, first, last }] sorted by link name then id.
export function amountSuggestions(links, txs) {
  const perMerchant = new Map();
  for (const l of links) perMerchant.set(l.merchant_id, (perMerchant.get(l.merchant_id) || 0) + 1);
  const multi = links.filter(l => perMerchant.get(l.merchant_id) > 1 && l.amount != null && l.currency != null);
  const out = new Map();
  for (const t of txs) {
    if (!KINDS.has(t.kind) || t.subscription_link_source !== 'auto' || t.subscription_link_id != null) continue;
    const hits = multi.filter(l => l.merchant_id === t.merchant_id && l.currency === t.currency && Number(l.amount) === Number(t.amount));
    if (hits.length !== 1) continue;
    const s = out.get(hits[0].id) || { link: hits[0], txIds: [], count: 0, first: t.occurred_at, last: t.occurred_at };
    s.txIds.push(t.id); s.count++;
    if (t.occurred_at < s.first) s.first = t.occurred_at;
    if (t.occurred_at > s.last) s.last = t.occurred_at;
    out.set(hits[0].id, s);
  }
  const cmp = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
  return [...out.values()].sort((a, b) => cmp(a.link.name, b.link.name) || cmp(a.link.id, b.link.id));
}
