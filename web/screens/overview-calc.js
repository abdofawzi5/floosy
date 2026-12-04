// Pure Overview maths: no DOM, no api.js. Amounts stay EGP until convert().
import { matchLinks } from './sub-links-calc.js';
import { plan, STOPPED } from './sub-summary-calc.js';
const n = v => Number(v ?? 0) || 0;

// v_monthly_totals row -> numbers (nulls become 0). foreign_pending stays {currency: amount}, never summed.
export const totals = (row = {}) => ({
  spent: n(row.spent_egp), card: n(row.card_egp), foreign: n(row.foreign_egp), foreignCount: n(row.foreign_count),
  cash: n(row.cash_spent_egp), refunds: n(row.refunds_egp), salary: n(row.salary_egp), withdrawn: n(row.cash_withdrawn_egp),
  xOut: n(row.transfers_out_egp), xIn: n(row.transfers_in_egp), repaid: n(row.card_repayments_egp),
  subs: n(row.subscriptions_egp), inst: n(row.installments_egp),
  pendingCount: n(row.foreign_pending_count), pending: row.foreign_pending && typeof row.foreign_pending === 'object' ? row.foreign_pending : {},
});

// Whole percent change vs the previous month; null when there is nothing to compare with.
export const delta = (cur, prev) => (n(prev) > 0 ? Math.round(((n(cur) - n(prev)) / n(prev)) * 100) : null);

const MIN_DAY = 7; // before this day the month's own day-to-day pace is too thin to trust
const addDays = (d, k) => new Date(Date.parse(`${d}T00:00:00Z`) + k * 864e5).toISOString().slice(0, 10);

// Renewals due after today and on or before monthEnd (ISO days), from live subscriptions. Same sources as the Subscriptions summary
// (a link's amount/next_renewal wins). USD uses rate (EGP per USD); with no rate it is left out and summed in pendingUsd.
// items: [{id, linkName, amount, currency, egp}] - the screen turns id into a name. Weekly repeats inside the window.
export function renewalsToCome(subs, links, today, monthEnd, rate, linkedTx = []) {
  const { rows, orphans } = matchLinks(subs, links, linkedTx), out = { egp: 0, pendingUsd: 0, items: [] };
  for (const r of [...rows, ...orphans]) {
    const p = plan(r);
    if (r.status === STOPPED || !p.next || !(p.amount > 0)) continue;
    let hits = 0;
    for (let d = p.next; d <= monthEnd; d = addDays(d, 7)) { if (d > today) hits++; if (p.cycle !== 'Weekly') break; }
    if (!hits) continue;
    const amount = p.amount * hits, usd = p.currency === 'USD';
    if (usd && !(rate > 0)) { out.pendingUsd += amount; continue; }
    const egp = usd ? amount * rate : amount;
    out.egp += egp; out.items.push({ id: r.merchant_id ?? r.id, linkName: r.link?.name ?? null, amount, currency: p.currency, egp });
  }
  return out;
}

// spent + toCome + rate x days left. fixed = subscriptions + installments so far; the rate leaves them out.
// prev = last month {spent, fixed, days} or null. Null result: no forecast (closed month, day 0).
export function steadyForecast({ spent, fixed, day, daysInMonth, prev, toCome }) {
  if (!(day > 0) || day > daysInMonth) return null;
  const early = day < MIN_DAY && prev && n(prev.days) > 0 && n(prev.spent) > 0;
  const rate = early ? Math.max(0, n(prev.spent) - n(prev.fixed)) / prev.days : Math.max(0, n(spent) - n(fixed)) / day;
  const rest = rate * (daysInMonth - day);
  return { value: Math.max(n(spent), n(spent) + n(toCome) + rest), rate, earlyPace: !!early, parts: { spent: n(spent), toCome: n(toCome), rest, daysLeft: daysInMonth - day } };
}

// The four Overview KPI cards, EGP numbers only. today = Cairo ISO day. salary null = none seen; perDay null = month not started;
// fixedChange null = no previous month (or it had no fixed spend). Average divides by the day so far, or the whole month once closed.
export function kpis({ row, prev, month, today }) {
  const t = totals(row), fixed = t.subs + t.inst, current = today.slice(0, 7) === month;
  const days = today.slice(0, 7) < month ? 0 : current ? Number(today.slice(8, 10)) : daysIn(month);
  const p = prev ? totals(prev) : null;
  return {
    salary: t.salary > 0 ? t.salary : null,
    perDay: days > 0 ? t.spent / days : null, days,
    txCount: n(row?.tx_count),
    fixed, subs: t.subs, inst: t.inst, fixedChange: p ? delta(fixed, p.subs + p.inst) : null,
  };
}

export const left = (salary, spent) => n(salary) - n(spent);
export const convert = (egp, rate) => (rate > 0 ? n(egp) / rate : null);

// monthRate = v_month_rates row (or undefined). USD mode only.
export const rateNotice = monthRate => (!monthRate || !(monthRate.egp_per_usd > 0) ? 'missing' : monthRate.estimated ? 'estimated' : 'none');

export const daysIn = month => { const [y, m] = month.split('-').map(Number); return new Date(Date.UTC(y, m, 0)).getUTCDate(); };

const cairoDayNum = ts => Number(new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo', day: 'numeric' }).format(new Date(ts)));

// v_spending rows of one month -> [{day, spent_egp}] for every day 1..N.
export function dayTotals(rows, month) {
  const days = Array.from({ length: daysIn(month) }, (_, i) => ({ day: i + 1, spent_egp: 0 }));
  for (const r of rows) { const d = days[cairoDayNum(r.occurred_at) - 1]; if (d) d.spent_egp += n(r.spend_amount); }
  return days;
}

// self-check: node -e "import('./overview-calc.js').then(m => m.selfCheck())"
export function selfCheck() {
  const ok = (c, m) => { if (!c) throw new Error(`overview-calc: ${m}`); };
  const t = totals({ spent_egp: '10.5', card_egp: null, foreign_pending: { USD: 5 } });
  ok(t.spent === 10.5 && t.card === 0 && !Number.isNaN(t.salary) && t.pending.USD === 5, 'totals');
  ok(delta(110, 100) === 10 && delta(90, 100) === -10 && delta(5, 0) === null, 'delta');
  ok(steadyForecast({ spent: 100, fixed: 0, day: 10, daysInMonth: 30, toCome: 0 }).value === 300 && steadyForecast({ spent: 1, day: 0, daysInMonth: 30 }) === null, 'steadyForecast');
  const k = kpis({ row: { spent_egp: 140, salary_egp: 0, tx_count: 3, subscriptions_egp: 11, installments_egp: 11 }, prev: { subscriptions_egp: 20 }, month: '2026-11', today: '2026-11-14' });
  ok(k.perDay === 10 && k.salary === null && k.txCount === 3 && k.fixed === 22 && k.fixedChange === 10, 'kpis');
  ok(left(100, 130) === -30 && convert(100, 50) === 2 && convert(100, null) === null, 'left/convert');
  ok(rateNotice(undefined) === 'missing' && rateNotice({ egp_per_usd: null }) === 'missing'
    && rateNotice({ egp_per_usd: 50, estimated: true }) === 'estimated' && rateNotice({ egp_per_usd: 50, estimated: false }) === 'none', 'rateNotice');
  const d = dayTotals([{ occurred_at: '2026-11-03T10:00:00Z', spend_amount: 5 }, { occurred_at: '2026-11-03T12:00:00Z', spend_amount: 2 }], '2026-11');
  ok(d.length === 30 && d[2].spent_egp === 7, 'dayTotals');
}
