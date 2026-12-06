// Pure: what one Subscriptions row, group header, and the "What you pay" card show. Strings are made by subRowText.ts.
import type { MerchantRef } from '../types/domain';
import { aboutEgp, costs, daysUntil, FAILING, noCycle, plan, priceUp, STOPPED, yearlyBilled, needsLook } from './subSummaryCalc';
import { groupByApp, subCategory, type AppGroup, type SubRow } from './subLinksCalc';
import { merchantName } from './referenceHelpers';
import type { MerchantMeta } from './subscriptionsData';

export type RowChip =
  | { kind: 'failing' | 'stopped' | 'diff' | 'none' | 'unlinked' }
  | { kind: 'priceUp'; from: number; to: number; currency: string; pct: number | null };
export type Renew = { kind: 'paid'; date: string } | { kind: 'next'; next: string; days: number } | null;
export type Detail = { kind: 'wait' } | { kind: 'lastd'; amount: number; currency: string; date: string } | { kind: 'lastc'; amount: number; currency: string } | null;

export type RowModel = {
  id: string;
  mid: string;
  name: string;
  planName: string | null;
  cycle: string | null;
  categoryId: string | null;
  price: number;
  currency: string;
  aboutEgp: number | null;
  renew: Renew;
  detail: Detail;
  chip: RowChip | null;
  orphan: boolean;
  linked: boolean;
  linkLogo: string | null;
  merchantLogo: string | null;
};

export type RowContext = { merchants: readonly MerchantRef[]; meta: ReadonlyMap<string, MerchantMeta>; usdRate: number | null; today: string };

const midOf = (r: SubRow) => r.merchant_id ?? r.id;
export const rowName = (r: SubRow, merchants: readonly MerchantRef[]) => r.link?.name || merchantName(merchants, midOf(r));
const cur = (c: string | null | undefined) => (c && /^[A-Z]{3}$/.test(c) ? c : 'EGP');

function chipOf(r: SubRow): RowChip | null {
  const up: RowChip | null = priceUp(r) ? { kind: 'priceUp', from: Number(r.previous_price), to: Number(r.amount), currency: cur(r.currency), pct: Number(r.previous_price) > 0 ? Math.round((Number(r.amount) - Number(r.previous_price)) / Number(r.previous_price) * 100) : null } : null;
  const status: RowChip | null = r.status === FAILING ? { kind: 'failing' } : r.status === STOPPED ? { kind: 'stopped' } : up;
  if (r.status === FAILING || r.status === STOPPED) return status; // Failing > Probably stopped > Price differs > No charge > Not linked
  return r.orphan ? { kind: 'none' } : r.differs ? { kind: 'diff' } : status ?? (r.link ? null : { kind: 'unlinked' });
}

export function rowModel(r: SubRow, c: RowContext): RowModel {
  const p = plan(r), mid = midOf(r), m = c.meta.get(mid);
  const linkOnly = !r.orphan && r.id.startsWith('link-') && !r.differs; // linked charges but no detected row
  const amount = Number(r.amount), currency = cur(r.currency);
  const detail: Detail = r.orphan ? { kind: 'wait' }
    : linkOnly && r.last_charge ? { kind: 'lastd', amount, currency, date: r.last_charge }
      : r.differs ? { kind: 'lastc', amount, currency } : null;
  // A stopped plan has no real renewal, so it shows the last payment instead.
  const renew: Renew = r.status === STOPPED && r.last_charge ? { kind: 'paid', date: r.last_charge }
    : p.next ? { kind: 'next', next: p.next, days: daysUntil(p.next, c.today) } : null;
  return {
    id: r.id, mid, name: rowName(r, c.merchants), planName: r.link?.plan ?? null, cycle: p.cycle,
    categoryId: r.link ? subCategory(r.link, m) : null, price: p.amount, currency: cur(p.currency),
    aboutEgp: p.currency === 'USD' && c.usdRate ? aboutEgp(p.amount, c.usdRate) : null,
    renew, detail, chip: chipOf(r), orphan: !!r.orphan, linked: !!r.link,
    linkLogo: r.link?.logo_data ?? null, merchantLogo: r.shared ? null : m?.logo_data ?? null,
  };
}

export const filterLooks = (rows: SubRow[]) => rows.filter(needsLook);

export type Section = { group: AppGroup<SubRow> | null; rows: SubRow[] };
// Apps with 2+ links become a group; the filter only hides rows, never reduces the group's header figures.
export function sections(every: SubRow[], nameOf: (r: SubRow) => string, shown: readonly SubRow[]): Section[] {
  return groupByApp(every, nameOf)
    .map((g) => ({ group: g.domain ? g : null, rows: g.rows.filter((r) => shown.includes(r)) }))
    .filter((s) => s.rows.length);
}

export const sortedCurrencies = (c: Record<string, unknown>) => Object.keys(c).sort((a, b) => (a === 'EGP' ? -1 : b === 'EGP' ? 1 : a.localeCompare(b)));

export type GroupHeader = { months: { currency: string; amount: number }[]; total: number; shown: number; stopped: number };
export function groupHeader(g: AppGroup<SubRow>, shown: number): GroupHeader {
  const c = costs(g.rows);
  return { months: sortedCurrencies(c).map((k) => ({ currency: k, amount: c[k]?.month ?? 0 })), total: g.rows.length, shown, stopped: g.rows.filter((r) => r.status === STOPPED).length };
}

export type PayModel = {
  currencies: { currency: string; month: number; year: number }[];
  usdAbout: { month: number; year: number } | null;
  yearly: { name: string; amount: number; currency: string }[];
  left: string[];
};
export function payModel(rows: SubRow[], merchants: readonly MerchantRef[], usdRate: number | null): PayModel {
  const c = costs(rows), usd = c.USD;
  return {
    currencies: sortedCurrencies(c).map((k) => ({ currency: k, month: c[k]?.month ?? 0, year: c[k]?.year ?? 0 })),
    usdAbout: usd && usdRate ? { month: usd.month * usdRate, year: usd.year * usdRate } : null,
    yearly: yearlyBilled(rows).map((r) => ({ name: rowName(r, merchants), amount: plan(r).amount, currency: cur(plan(r).currency) })),
    left: noCycle(rows).map((r) => rowName(r, merchants)),
  };
}
