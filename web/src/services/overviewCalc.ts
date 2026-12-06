// Pure Overview maths. Amounts stay EGP until convert().
import type { MonthlyTotals, Rate, Subscription, SubscriptionLink, Transaction } from '../types/domain';
import { matchLinks, type LinkedTx } from './subLinksCalc';
import { plan, STOPPED } from './subSummaryCalc';

const n = (v: unknown): number => Number(v ?? 0) || 0;

export interface Totals {
  spent: number; card: number; foreign: number; foreignCount: number; cash: number; refunds: number; salary: number; withdrawn: number;
  xOut: number; xIn: number; repaid: number; subs: number; inst: number; pendingCount: number;
  pending: Record<string, number>; // foreign_pending {currency: amount}, never summed
}

// v_monthly_totals row -> numbers (nulls become 0).
export const totals = (row: Partial<MonthlyTotals> = {}): Totals => ({
  spent: n(row.spent_egp), card: n(row.card_egp), foreign: n(row.foreign_egp), foreignCount: n(row.foreign_count),
  cash: n(row.cash_spent_egp), refunds: n(row.refunds_egp), salary: n(row.salary_egp), withdrawn: n(row.cash_withdrawn_egp),
  xOut: n(row.transfers_out_egp), xIn: n(row.transfers_in_egp), repaid: n(row.card_repayments_egp),
  subs: n(row.subscriptions_egp), inst: n(row.installments_egp),
  pendingCount: n(row.foreign_pending_count),
  pending: pendingMap(row.foreign_pending),
});

// External JSON from the view: keep only numeric entries.
function pendingMap(v: unknown): Record<string, number> {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return {};
  return Object.fromEntries(Object.entries(v).filter((e): e is [string, number] => typeof e[1] === 'number'));
}

// Whole percent change vs the previous month; null when there is nothing to compare with.
export const delta = (cur: unknown, prev: unknown): number | null => (n(prev) > 0 ? Math.round(((n(cur) - n(prev)) / n(prev)) * 100) : null);

const MIN_DAY = 7; // before this day the month's own day-to-day pace is too thin to trust
const addDays = (d: string, k: number): string => new Date(Date.parse(`${d}T00:00:00Z`) + k * 864e5).toISOString().slice(0, 10);

export interface RenewalItem { id: string; linkName: string | null; amount: number; currency: string | null; egp: number }
export interface Renewals { egp: number; pendingUsd: number; items: RenewalItem[] }

// Renewals due after today and on or before monthEnd (ISO days), from live subscriptions. Same sources as the Subscriptions summary
// (a link's amount/next_renewal wins). USD uses rate (EGP per USD); with no rate it is left out and summed in pendingUsd.
// The screen turns item.id into a name. Weekly repeats inside the window.
export function renewalsToCome(subs: Subscription[], links: SubscriptionLink[], today: string, monthEnd: string, rate: number | null, linkedTx: LinkedTx[] = []): Renewals {
  const { rows, orphans } = matchLinks(subs, links, linkedTx), out: Renewals = { egp: 0, pendingUsd: 0, items: [] };
  for (const r of [...rows, ...orphans]) {
    const p = plan(r);
    if (r.status === STOPPED || !p.next || !(p.amount > 0)) continue;
    let hits = 0;
    for (let d = p.next; d <= monthEnd; d = addDays(d, 7)) { if (d > today) hits++; if (p.cycle !== 'Weekly') break; }
    if (!hits) continue;
    const amount = p.amount * hits, usd = p.currency === 'USD';
    if (usd && !(rate != null && rate > 0)) { out.pendingUsd += amount; continue; }
    const egp = usd && rate != null ? amount * rate : amount;
    out.egp += egp; out.items.push({ id: r.merchant_id ?? r.id, linkName: r.link?.name ?? null, amount, currency: p.currency, egp });
  }
  return out;
}

export interface ForecastInput {
  spent: number; fixed: number; day: number; daysInMonth: number; toCome: number;
  prev?: { spent: number; fixed: number; days: number } | null;
}
export interface Forecast { value: number; rate: number; earlyPace: boolean; parts: { spent: number; toCome: number; rest: number; daysLeft: number } }

// spent + toCome + rate x days left. fixed = subscriptions + installments so far; the rate leaves them out.
// prev = last month or null. Null result: no forecast (closed month, day 0).
export function steadyForecast({ spent, fixed, day, daysInMonth, prev, toCome }: ForecastInput): Forecast | null {
  if (!(day > 0) || day > daysInMonth) return null;
  const early = day < MIN_DAY && !!prev && n(prev.days) > 0 && n(prev.spent) > 0;
  const rate = early && prev ? Math.max(0, n(prev.spent) - n(prev.fixed)) / prev.days : Math.max(0, n(spent) - n(fixed)) / day;
  const rest = rate * (daysInMonth - day);
  return { value: Math.max(n(spent), n(spent) + n(toCome) + rest), rate, earlyPace: early, parts: { spent: n(spent), toCome: n(toCome), rest, daysLeft: daysInMonth - day } };
}

export interface Kpis {
  salary: number | null; perDay: number | null; days: number; txCount: number;
  fixed: number; subs: number; inst: number; fixedChange: number | null;
}

// The four Overview KPI cards, EGP numbers only. today = Cairo ISO day. salary null = none seen; perDay null = month not started;
// fixedChange null = no previous month (or it had no fixed spend). Average divides by the day so far, or the whole month once closed.
export function kpis({ row, prev, month, today }: { row?: Partial<MonthlyTotals> | null; prev?: Partial<MonthlyTotals> | null; month: string; today: string }): Kpis {
  const t = totals(row ?? {}), fixed = t.subs + t.inst, current = today.slice(0, 7) === month;
  const days = today.slice(0, 7) < month ? 0 : current ? Number(today.slice(8, 10)) : daysIn(month);
  const p = prev ? totals(prev) : null;
  return {
    salary: t.salary > 0 ? t.salary : null,
    perDay: days > 0 ? t.spent / days : null, days,
    txCount: n(row?.tx_count),
    fixed, subs: t.subs, inst: t.inst, fixedChange: p ? delta(fixed, p.subs + p.inst) : null,
  };
}

export const left = (salary: unknown, spent: unknown): number => n(salary) - n(spent);
export const convert = (egp: unknown, rate: number | null | undefined): number | null => (rate != null && rate > 0 ? n(egp) / rate : null);

// monthRate = v_month_rates row (or undefined). USD mode only.
export const rateNotice = (monthRate?: Pick<Rate, 'egp_per_usd' | 'estimated'> | null): 'missing' | 'estimated' | 'none' =>
  !monthRate || !(n(monthRate.egp_per_usd) > 0) ? 'missing' : monthRate.estimated ? 'estimated' : 'none';

export const daysIn = (month: string): number => {
  const [y = 0, m = 1] = month.split('-').map(Number);
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
};

const cairoDayNum = (ts: string): number => Number(new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo', day: 'numeric' }).format(new Date(ts)));

// v_spending rows of one month -> [{day, spent_egp}] for every day 1..N.
export function dayTotals(rows: Pick<Transaction, 'occurred_at' | 'spend_amount'>[], month: string): { day: number; spent_egp: number }[] {
  const days = Array.from({ length: daysIn(month) }, (_, i) => ({ day: i + 1, spent_egp: 0 }));
  for (const r of rows) {
    if (!r.occurred_at) continue;
    const d = days[cairoDayNum(r.occurred_at) - 1];
    if (d) d.spent_egp += n(r.spend_amount);
  }
  return days;
}
