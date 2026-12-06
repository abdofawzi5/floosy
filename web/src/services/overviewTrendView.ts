// Pure: what the pace chart and the 6-month chart show. Amounts leave here in the shown currency.
import { cumulative, monthValues, paceLine, type MonthValue } from './chartTrendCalc';
import { dayTotals, daysIn } from './overviewCalc';
import { monthRate } from './referenceHelpers';
import type { SpendRow } from './overviewChartsData';
import type { MonthlyTotals, Rate } from '../types/domain';

export interface PaceDay { day: number; /** Running total (a forecast point lies on the straight pace line). */ run: number; that: number; forecast: boolean }
export interface PaceView { dim: number; day: number; total: number; end: number | null; empty: boolean; days: PaceDay[] }

/** Cumulative spending by day. `k` converts EGP to the shown currency. Current month: actual to today, then a straight line to the month-end forecast
 * (`forecast`, EGP, the same figure the hero shows; without it, the plain pace line). */
export function paceView(rows: readonly SpendRow[], month: string, today: string, k: number, forecast: number | null = null): PaceView {
  const dim = daysIn(month), isCur = month === today.slice(0, 7);
  const perDay = dayTotals([...rows], month);
  const cum = cumulative(perDay, dim, isCur ? Number(today.slice(8)) : null);
  const day = cum.length - 1, total = (cum[day] ?? 0) * k;
  const line = isCur ? paceLine(cum, dim) : null;
  const end = line ? (forecast ?? line.end) * k : null;
  const days: PaceDay[] = [];
  for (let i = 1; i <= dim; i++) {
    if (i <= day) days.push({ day: i, run: (cum[i] ?? 0) * k, that: (perDay[i - 1]?.spent_egp ?? 0) * k, forecast: false });
    else if (end !== null) days.push({ day: i, run: total + (end - total) * (i - day) / (dim - day), that: 0, forecast: true });
  }
  return { dim, day, total, end, empty: !(total > 0), days };
}

export interface MonthsView { values: MonthValue[]; empty: boolean; estimated: boolean; noRate: string[] }

/** The last 6 months up to `month`. USD: each month at its own rate; no rate -> left out and listed. */
export function monthsView(totals: readonly MonthlyTotals[], month: string, usd: boolean, rates: readonly Rate[]): MonthsView {
  const months6 = totals.filter((r) => r.month != null && r.month <= month).slice(-6)
    .map((r) => ({ month: r.month ?? '', spent_egp: Number(r.spent_egp ?? 0), rate: usd ? monthRate(rates, r.month ?? '')?.egp_per_usd ?? 0 : 0 }));
  const values = monthValues(months6, usd, (m) => !!monthRate(rates, m)?.estimated);
  return { values, empty: values.every((x) => !x.v), estimated: values.some((x) => x.est), noRate: values.filter((x) => x.v === null).map((x) => x.month) };
}
