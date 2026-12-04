// Pure: attach subscription_links to detected subscriptions rows using the stored transaction links (D12, migration 028/030).
import { cairoDay } from './checkin-calc.js';
const mid = r => r.merchant_id ?? r.id;
const same = (a, b) => Number(a).toFixed(2) === Number(b).toFixed(2);

// D1: a subscription's category = its link's, else its merchant's, else none.
export const subCategory = (link, merchant) => link?.category_id ?? merchant?.category_id ?? null;

// subs: subscriptions rows. links: subscription_links rows. linkedTx: transactions that have a subscription_link_id.
// rows: each sub with { link, linkedTo, differs, shared } (linkedTo = link of its last charge even when a newer row owns it). A sub gets link L when its last charge (merchant, Cairo day, currency, amount)
//   is a transaction linked to L; if several rows map to one link, the row with the newest last_charge keeps it.
//   differs = the link's last linked charge has another amount than the link (same currency).
// orphans: links with no detected row. No linked charge -> { orphan: true } pseudo row; else a row carrying its last charge, no status.
// shared: a merchant with several links.
export function matchLinks(subs, links, allLinked = []) {
  const charges = allLinked.filter(t => t.kind === 'charge'); // refunds and declined rows are never a charge
  const linkedTx = charges.filter(t => t.subscription_link_id != null);
  const notSub = charges.filter(t => t.subscription_link_id == null && t.subscription_link_source !== 'auto'); // "Not a subscription" (D10)
  const byId = new Map(links.map(l => [l.id, l]));
  const lastTx = new Map(); // link id -> newest linked transaction
  for (const t of linkedTx) { const p = lastTx.get(t.subscription_link_id); if (!p || t.occurred_at > p.occurred_at) lastTx.set(t.subscription_link_id, t); }
  const perMerchant = {};
  for (const l of links) if (l.merchant_id) perMerchant[l.merchant_id] = (perMerchant[l.merchant_id] || 0) + 1;
  const shared = id => (perMerchant[id] || 0) > 1;
  const differs = l => { const t = lastTx.get(l.id); return !!t && t.currency === l.currency && !same(t.amount, l.amount); };

  const owner = new Map(); // link id -> the sub that keeps it
  const isLast = s => t => t.merchant_id === mid(s) && t.currency === s.currency && same(t.amount, s.amount) && cairoDay(t.occurred_at) === s.last_charge;
  const linkOf = s => { const t = linkedTx.find(isLast(s)); return t && byId.get(t.subscription_link_id); };
  subs = subs.filter(s => linkedTx.some(isLast(s)) || !notSub.some(isLast(s))); // a linked charge on the same day/amount wins
  const found = new Map(subs.map(s => [s, linkOf(s)]));
  for (const [s, l] of found) if (l && (!owner.get(l.id) || s.last_charge > owner.get(l.id).last_charge)) owner.set(l.id, s);
  const rows = subs.map(s => {
    const l = found.get(s), link = l && owner.get(l.id) === s ? l : null;
    return { ...s, link, linkedTo: l ?? null, differs: link ? differs(link) : false, shared: shared(mid(s)) };
  });
  const extra = links.filter(l => !owner.has(l.id)).map(l => {
    const t = lastTx.get(l.id), base = { link: l, shared: shared(l.merchant_id), id: `link-${l.id}`, merchant_id: l.merchant_id };
    return t
      ? { ...base, differs: differs(l), currency: t.currency, amount: t.amount, last_charge: cairoDay(t.occurred_at), cycle: l.cycle, next_renewal: l.next_renewal }
      : { ...base, orphan: true, currency: l.currency, amount: l.amount, cycle: l.cycle, next_renewal: l.next_renewal };
  });
  return { rows: [...rows, ...extra.filter(r => !r.orphan)], orphans: extra.filter(r => r.orphan) };
}

// Group rows by the app website of their link. Key = trimmed lowercase link.app_domain; no key or a lone row -> single { rows: [r] }.
// Group: { domain, name, logo, rows }. Merchant is never a key. nameOf(row): display name of a row (default: link name).
// Name = most common link name (case-insensitive; tie -> shortest, then alphabetical; none -> domain). Logo = first non-empty link logo.
// Output and rows inside a group are sorted by name; no row is dropped or merged.
export function groupByApp(rows, nameOf = r => r.link?.name || '') {
  const by = new Map(), out = [];
  for (const r of rows) {
    const k = r.link?.app_domain?.trim().toLowerCase();
    if (!k) { out.push({ rows: [r] }); continue; }
    if (!by.has(k)) by.set(k, []);
    by.get(k).push(r);
  }
  for (const [domain, rs] of by) {
    if (rs.length < 2) { out.push({ rows: rs }); continue; }
    const count = new Map();
    for (const r of rs) { const n = (r.link.name || '').trim(); if (n) { const e = count.get(n.toLowerCase()); e ? e.c++ : count.set(n.toLowerCase(), { n, c: 1 }); } }
    const name = [...count.values()].sort((a, b) => b.c - a.c || a.n.length - b.n.length || a.n.localeCompare(b.n))[0]?.n || domain;
    out.push({ domain, name, logo: rs.map(r => r.link.logo_data).find(Boolean) || null, rows: rs.slice().sort((a, b) => nameOf(a).localeCompare(nameOf(b))) });
  }
  const label = g => g.name ?? nameOf(g.rows[0]);
  return out.sort((a, b) => label(a).localeCompare(label(b)));
}
