// Pure: the Subscriptions summary. Rows come from matchLinks: detected rows and orphan links, each maybe with .link.
// Figures use the link when there is one (amount, currency, cycle, next_renewal), else the detected row; an empty link cycle/date falls back to the row.
import type { Subscription } from '../types/domain';
import type { SubRow } from './subLinksCalc';

export const STOPPED = 'Probably stopped', FAILING = 'Failing (declined)';
export const FACTOR: Record<string, number> = { Weekly: 52 / 12, Monthly: 1, Quarterly: 1 / 3, 'Half-yearly': 1 / 6, Yearly: 1 / 12 }; // per-month share of one payment

export type Plan = { amount: number; next: Subscription['next_renewal'] } & Pick<Subscription, 'currency' | 'cycle'>;
export type Cost = Record<'month' | 'year', number>;

export const plan = (r: SubRow): Plan => ({
  amount: Number(r.link?.amount ?? r.amount),
  currency: r.link?.currency ?? r.currency,
  cycle: r.link?.cycle || r.cycle,
  next: r.link?.next_renewal || r.next_renewal,
});
const live = (rows: SubRow[]) => rows.filter(r => r.status !== STOPPED);
const factor = (c: string | null) => (c != null ? FACTOR[c] : undefined) ?? 1; // shortcut: an unknown cycle counts as monthly, so it is never silently dropped

// A link price is per plan; a detected row's cost counts every charge in a cycle (per_cycle).
const mult = (r: SubRow) => (r.link ? 1 : Number(r.per_cycle) || 1);
// Orphan links with no cycle cannot be costed: they are left out of totals and named in the left-out line.
export const noCycle = (rows: SubRow[]) => live(rows).filter(r => r.orphan && !plan(r).cycle);
// Per currency, never added across currencies. Year is built from the amounts, not month x 12 of a rounded figure.
export function costs(rows: SubRow[]): Record<string, Cost> {
  const out: Record<string, Cost> = {};
  for (const r of live(rows)) {
    const p = plan(r);
    if (r.orphan && !p.cycle) continue;
    const o = (out[p.currency ?? ''] ??= { month: 0, year: 0 });
    const m = p.amount * mult(r) * factor(p.cycle);
    o.month += m;
    o.year += m * 12;
  }
  return out;
}

export const yearlyBilled = (rows: SubRow[]) => live(rows).filter(r => plan(r).cycle === 'Yearly');

const dayDiff = (a: string, b: string) => Math.round((Date.parse(`${a}T00:00:00Z`) - Date.parse(`${b}T00:00:00Z`)) / 864e5);
export const daysUntil = (next: string, today: string) => dayDiff(next, today);

// Live, not failing, renewing today .. today+days; earliest first.
export const renewing = (rows: SubRow[], today: string, days = 7): SubRow[] =>
  live(rows).filter(r => r.status !== FAILING).flatMap(r => { const next = plan(r).next; return next ? [{ r, next }] : []; })
    .filter(({ next }) => dayDiff(next, today) >= 0 && dayDiff(next, today) <= days)
    .sort((a, b) => a.next.localeCompare(b.next)).map(x => x.r);

export const priceUp = (r: SubRow) => r.previous_price != null && Number(r.amount) > Number(r.previous_price);
// Orphan links (no charge yet) do not count; unlinked detected rows do.
export const needsLook = (r: SubRow) => r.status === STOPPED || r.status === FAILING || priceUp(r) || r.differs || (!r.orphan && !r.link && !r.linkedTo);

export const aboutEgp = (usd: number, rate: number): number | null => (rate > 0 ? usd * rate : null);
