// Pure: what the pace chart and the 6-month chart show. Amounts leave here in the shown currency.
import { cumulative, monthValues, paceLine, type MonthValue } from './chartTrendCalc';
import { dayTotals, daysIn } from './overviewCalc';
import { reportHash } from './reportParams';
import { monthRate } from './referenceHelpers';
import type { SpendRow } from './overviewChartsData';
import type { MonthlyTotals, Rate } from '../types/domain';

export interface PaceDay { day: number; /** Total so far, for the table. */ run: number; /** That day's total (bar value). */ that: number; /** After today: no bar. */ future: boolean }
export interface PaceView { dim: number; day: number; total: number; end: number | null; empty: boolean; days: PaceDay[] }

/** Spending per day. `k` converts EGP to the shown currency. Current month: `end` is the month-end forecast
 * (`forecast`, EGP, the same figure the hero shows; without it, the plain pace line), for the subtitle and table only: no forecast bars. */
export function paceView(rows: readonly SpendRow[], month: string, today: string, k: number, forecast: number | null = null): PaceView {
  const dim = daysIn(month), isCur = month === today.slice(0, 7);
  const perDay = dayTotals([...rows], month);
  const cum = cumulative(perDay, dim, isCur ? Number(today.slice(8)) : null);
  const day = cum.length - 1, total = (cum[day] ?? 0) * k;
  const line = isCur ? paceLine(cum, dim) : null;
  const end = line ? (forecast ?? line.end) * k : null;
  const days: PaceDay[] = [];
  for (let i = 1; i <= dim; i++) days.push({ day: i, run: (cum[Math.min(i, day)] ?? 0) * k, that: i <= day ? (perDay[i - 1]?.spent_egp ?? 0) * k : 0, future: i > day });
  return { dim, day, total, end, empty: !(total > 0), days };
}

/** Where a bar or row on the Overview opens. The Report takes a day range; Transactions takes a month. */
export const paceDayHash = (month: string, day: number): string => {
  const d = `${month}-${String(day).padStart(2, '0')}`;
  return reportHash({ from: d, to: d, cat: [], tag: [], merchant: [] });
};
export const monthTxHash = (month: string): string => `#transactions?month=${month}`;

export interface MonthsView { values: MonthValue[]; empty: boolean; estimated: boolean; noRate: string[] }

/** The last 6 months up to `month`. USD: each month at its own rate; no rate -> left out and listed. */
export function monthsView(totals: readonly MonthlyTotals[], month: string, usd: boolean, rates: readonly Rate[]): MonthsView {
  const months6 = totals.filter((r) => r.month != null && r.month <= month).slice(-6)
    .map((r) => ({ month: r.month ?? '', spent_egp: Number(r.spent_egp ?? 0), rate: usd ? monthRate(rates, r.month ?? '')?.egp_per_usd ?? 0 : 0 }));
  const values = monthValues(months6, usd, (m) => !!monthRate(rates, m)?.estimated);
  return { values, empty: values.every((x) => !x.v), estimated: values.some((x) => x.est), noRate: values.filter((x) => x.v === null).map((x) => x.month) };
}
