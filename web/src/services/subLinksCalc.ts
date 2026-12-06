// Pure: attach subscription_links to detected subscription rows using the stored transaction links.
// Needs cairoDay (checkinCalc.ts, task 349).
import type { Subscription, SubscriptionLink } from '../types/domain';
import { cairoDay } from './checkinCalc';

// A transaction that may carry a subscription link (fields of v_transactions the matching reads).
export interface LinkedTx {
  kind: string | null;
  subscription_link_id: number | null;
  subscription_link_source: string | null;
  merchant_id: string | null;
  currency: string | null;
  amount: number | null;
  occurred_at: string;
}

// A detected subscription, or a pseudo row built from a link (id `link-<id>`; orphan = no charge yet).
export type SubRow = Pick<Subscription, 'id' | 'merchant_id' | 'currency' | 'amount' | 'cycle' | 'next_renewal'> &
  Partial<Subscription> & {
    link: SubscriptionLink | null;
    linkedTo?: SubscriptionLink | null;
    differs: boolean;
    shared: boolean;
    orphan?: boolean;
  };

export interface AppGroup<R> { domain?: string; name?: string; logo?: string | null; rows: R[] }

const mid = (r: { merchant_id: string | null; id: string }) => r.merchant_id ?? r.id;
const same = (a: number | null, b: number | null) => Number(a).toFixed(2) === Number(b).toFixed(2);

// A subscription's category = its link's, else its merchant's, else none.
export const subCategory = (link?: { category_id: string | null } | null, merchant?: { category_id: string | null } | null): string | null =>
  link?.category_id ?? merchant?.category_id ?? null;

// The subscriptions every screen shows: drops rows whose merchant the owner marked "not a subscription" (task 433).
// Links are a separate table and never dropped. Returns plain Subscription rows (the embedded merchant is stripped).
export function shownSubscriptions(rows: readonly (Subscription & { merchants?: { not_subscription: boolean } | null })[]): Subscription[] {
  return rows.flatMap(({ merchants, ...s }) => (merchants?.not_subscription ? [] : [s]));
}

// A sub gets link L when its last charge (merchant, Cairo day, currency, amount) is a transaction linked to L; if several
// rows map to one link, the row with the newest last_charge keeps it. The amount only identifies the sub's own last
// charge here; a charge is never linked to a link by amount. orphans: links with no detected row and no linked charge.
export function matchLinks(subs: Subscription[], links: SubscriptionLink[], allLinked: LinkedTx[] = []): { rows: SubRow[]; orphans: SubRow[] } {
  const charges = allLinked.filter(t => t.kind === 'charge'); // refunds and declined rows are never a charge
  const linkedTx = charges.filter(t => t.subscription_link_id != null);
  const notSub = charges.filter(t => t.subscription_link_id == null && t.subscription_link_source !== 'auto'); // "Not a subscription"
  const byId = new Map(links.map(l => [l.id, l]));
  const lastTx = new Map<number, LinkedTx>(); // link id -> newest linked transaction
  for (const t of linkedTx) {
    const id = t.subscription_link_id;
    if (id == null) continue;
    const p = lastTx.get(id);
    if (!p || t.occurred_at > p.occurred_at) lastTx.set(id, t);
  }
  const perMerchant = new Map<string, number>();
  for (const l of links) if (l.merchant_id) perMerchant.set(l.merchant_id, (perMerchant.get(l.merchant_id) ?? 0) + 1);
  const shared = (id: string | null) => id != null && (perMerchant.get(id) ?? 0) > 1;
  const differs = (l: SubscriptionLink) => { const t = lastTx.get(l.id); return !!t && t.currency === l.currency && !same(t.amount, l.amount); };

  const owner = new Map<number, Subscription>(); // link id -> the sub that keeps it
  const isLast = (s: Subscription) => (t: LinkedTx) =>
    t.merchant_id === mid(s) && t.currency === s.currency && same(t.amount, s.amount) && cairoDay(t.occurred_at) === s.last_charge;
  const linkOf = (s: Subscription) => {
    const id = linkedTx.find(isLast(s))?.subscription_link_id;
    return id == null ? undefined : byId.get(id);
  };
  const kept = subs.filter(s => linkedTx.some(isLast(s)) || !notSub.some(isLast(s))); // a linked charge on the same day/amount wins
  const found = new Map(kept.map(s => [s, linkOf(s)]));
  for (const [s, l] of found) {
    const cur = l && owner.get(l.id);
    if (l && (!cur || (s.last_charge ?? '') > (cur.last_charge ?? ''))) owner.set(l.id, s);
  }
  const rows: SubRow[] = kept.map(s => {
    const l = found.get(s);
    const link = l && owner.get(l.id) === s ? l : null;
    return { ...s, link, linkedTo: l ?? null, differs: link ? differs(link) : false, shared: shared(mid(s)) };
  });
  const extra: SubRow[] = links.filter(l => !owner.has(l.id)).map(l => {
    const t = lastTx.get(l.id);
    const base = { link: l, shared: shared(l.merchant_id), id: `link-${l.id}`, merchant_id: l.merchant_id, cycle: l.cycle, next_renewal: l.next_renewal };
    return t
      ? { ...base, differs: differs(l), currency: t.currency, amount: t.amount, last_charge: cairoDay(t.occurred_at) }
      : { ...base, differs: false, orphan: true, currency: l.currency, amount: l.amount };
  });
  return { rows: [...rows, ...extra.filter(r => !r.orphan)], orphans: extra.filter(r => r.orphan) };
}

// Group rows by the app website of their link (trimmed lowercase link.app_domain). No key or a lone row -> { rows: [r] }.
// Name = most common link name (case-insensitive; tie -> shortest, then alphabetical; none -> domain). Logo = first non-empty link logo.
// Output and rows inside a group are sorted by name; no row is dropped or merged.
export function groupByApp<R extends { link: SubscriptionLink | null }>(rows: R[], nameOf: (r: R) => string = r => r.link?.name || ''): AppGroup<R>[] {
  const by = new Map<string, R[]>();
  const out: AppGroup<R>[] = [];
  for (const r of rows) {
    const k = r.link?.app_domain?.trim().toLowerCase();
    if (!k) { out.push({ rows: [r] }); continue; }
    by.set(k, [...(by.get(k) ?? []), r]);
  }
  for (const [domain, rs] of by) {
    if (rs.length < 2) { out.push({ rows: rs }); continue; }
    const count = new Map<string, { n: string; c: number }>();
    for (const r of rs) {
      const n = (r.link?.name || '').trim();
      if (!n) continue;
      const e = count.get(n.toLowerCase());
      if (e) e.c++; else count.set(n.toLowerCase(), { n, c: 1 });
    }
    const name = [...count.values()].sort((a, b) => b.c - a.c || a.n.length - b.n.length || a.n.localeCompare(b.n))[0]?.n || domain;
    out.push({ domain, name, logo: rs.map(r => r.link?.logo_data).find(Boolean) || null, rows: rs.slice().sort((a, b) => nameOf(a).localeCompare(nameOf(b))) });
  }
  const label = (g: AppGroup<R>) => g.name ?? (g.rows[0] ? nameOf(g.rows[0]) : '');
  return out.sort((a, b) => label(a).localeCompare(label(b)));
}
