// Pure: the Subscriptions summary (217). Rows come from matchLinks: detected rows and orphan links, each maybe with .link.
// Figures use the link when there is one (amount, currency, cycle, next_renewal), else the detected row; an empty link cycle/date falls back to the row.
export const STOPPED = 'Probably stopped', FAILING = 'Failing (declined)';
export const FACTOR = { Weekly: 52 / 12, Monthly: 1, Quarterly: 1 / 3, 'Half-yearly': 1 / 6, Yearly: 1 / 12 }; // per-month share of one payment

export const plan = r => ({ amount: Number(r.link?.amount ?? r.amount), currency: r.link?.currency ?? r.currency,
  cycle: r.link?.cycle || r.cycle, next: r.link?.next_renewal || r.next_renewal });
const live = rows => rows.filter(r => r.status !== STOPPED);
const factor = c => FACTOR[c] ?? 1; // shortcut: an unknown cycle counts as monthly, so it is never silently dropped

// A link price is per plan; a detected row's cost counts every charge in a cycle (per_cycle, as analyze.py does).
const mult = r => (r.link ? 1 : Number(r.per_cycle) || 1);
// Orphan links with no cycle cannot be costed: they are left out of totals and named in the left-out line.
export const noCycle = rows => live(rows).filter(r => r.orphan && !plan(r).cycle);
// -> { EGP: { month, year }, ... } per currency, never added across currencies. Year is built from the amounts, not month x 12 of a rounded figure.
export function costs(rows) {
  const out = {};
  for (const r of live(rows)) {
    if (r.orphan && !plan(r).cycle) continue;
    const p = plan(r), o = (out[p.currency] ||= { month: 0, year: 0 });
    const m = p.amount * mult(r) * factor(p.cycle); o.month += m; o.year += m * 12;
  }
  return out;
}

export const yearlyBilled = rows => live(rows).filter(r => plan(r).cycle === 'Yearly');

const dayDiff = (a, b) => Math.round((Date.parse(`${a}T00:00:00Z`) - Date.parse(`${b}T00:00:00Z`)) / 864e5);
export const daysUntil = (next, today) => dayDiff(next, today);

// Live, not failing, renewing today .. today+days; earliest first.
export const renewing = (rows, today, days = 7) => live(rows).filter(r => r.status !== FAILING).map(r => ({ r, next: plan(r).next }))
  .filter(({ next }) => next && dayDiff(next, today) >= 0 && dayDiff(next, today) <= days)
  .sort((a, b) => a.next.localeCompare(b.next)).map(x => x.r);

export const priceUp = r => r.previous_price != null && Number(r.amount) > Number(r.previous_price);
// Orphan links (no charge yet) do not count; unlinked detected rows do.
export const needsLook = r => r.status === STOPPED || r.status === FAILING || priceUp(r) || !!r.differs || (!r.orphan && !r.link && !r.linkedTo);

export const aboutEgp = (usd, rate) => (rate > 0 ? usd * rate : null);
