// Pure: match subscription_links to detected subscriptions rows on (merchant, currency, amount) - migration 021.
const key = (m, cur, amt) => `${m}|${cur}|${Number(amt).toFixed(2)}`;
const mid = r => r.merchant_id ?? r.id;

// subs: subscriptions rows. links: subscription_links rows. Returns
// rows: each sub with { link, differs, shared }; differs = price changed (link merged by the safe rule: exactly one orphan
// link and one unmatched charge for that merchant+currency, otherwise they stay apart).
// orphans: links with no charge, as pseudo rows { orphan: true, link, shared, merchant_id, currency, amount, cycle, next_renewal }.
// shared: a merchant with several links (its own logo is not used).
export function matchLinks(subs, links) {
  const byKey = new Map(links.filter(l => l.merchant_id).map(l => [key(l.merchant_id, l.currency, l.amount), l]));
  const perMerchant = {};
  for (const l of links) if (l.merchant_id) perMerchant[l.merchant_id] = (perMerchant[l.merchant_id] || 0) + 1;
  const shared = id => (perMerchant[id] || 0) > 1;
  const used = new Set();
  const rows = subs.map(s => {
    const link = byKey.get(key(mid(s), s.currency, s.amount)) ?? null;
    if (link) used.add(link);
    return { ...s, link, differs: false, shared: shared(mid(s)) };
  });
  const orphans = links.filter(l => !used.has(l));
  const group = (m, cur) => [orphans.filter(l => l.merchant_id === m && l.currency === cur), rows.filter(r => !r.link && mid(r) === m && r.currency === cur)];
  for (const l of orphans.slice()) {
    if (!l.merchant_id) continue;
    const [os, ss] = group(l.merchant_id, l.currency);
    if (os.length === 1 && ss.length === 1) { Object.assign(ss[0], { link: l, differs: true }); used.add(l); }
  }
  return { rows, orphans: orphans.filter(l => !used.has(l)).map(l => ({
    orphan: true, link: l, shared: shared(l.merchant_id), id: `link-${l.id}`, merchant_id: l.merchant_id, currency: l.currency,
    amount: l.amount, cycle: l.cycle, next_renewal: l.next_renewal })) };
}
