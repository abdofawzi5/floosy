// Pure: turns the EGP KPI numbers into what the cards show (currency, rate notice, month choice).
import { convert, kpis, rateNotice, type Kpis } from './overviewCalc';
import type { MonthlyTotals, Rate } from '../types/domain';

export type CurrencyView =
  | { usd: false; currency: 'EGP'; rate: null; notice: 'none' }
  | { usd: true; currency: 'USD'; rate: number | null; notice: 'missing' | 'estimated' | 'rated'; rateMonth: string | null };

/** EGP by default; USD mode needs the month's rate (missing = cannot show). */
export function currencyView(defaultCurrency: string | undefined, rates: readonly Rate[], month: string): CurrencyView {
  if (defaultCurrency !== 'USD') return { usd: false, currency: 'EGP', rate: null, notice: 'none' };
  const mr = rates.find((r) => r.month === month);
  const state = rateNotice(mr);
  const rate = state === 'missing' ? null : Number(mr?.egp_per_usd);
  return { usd: true, currency: 'USD', rate, rateMonth: mr?.rate_month ?? null, notice: state === 'missing' ? 'missing' : state === 'estimated' ? 'estimated' : 'rated' };
}

export interface KpiView extends Kpis { currency: 'EGP' | 'USD'; isCurrent: boolean; month: string }

/** KPI numbers in the shown currency. Counts and day numbers are never converted. */
export function kpiView(row: MonthlyTotals | null, prev: MonthlyTotals | null, month: string, today: string, cur: CurrencyView): KpiView {
  const k = kpis({ row, prev, month, today });
  const c = (v: number): number => (cur.usd ? convert(v, cur.rate) ?? 0 : v);
  return {
    ...k, currency: cur.currency, isCurrent: today.slice(0, 7) === month, month,
    salary: k.salary == null ? null : c(k.salary), perDay: k.perDay == null ? null : c(k.perDay),
    fixed: c(k.fixed), subs: c(k.subs), inst: c(k.inst),
  };
}

/** The month to show: the one asked for in the URL, else the current one, else the newest with data. */
export function pickMonth(months: readonly string[], asked: string | undefined, now: string): string {
  if (asked && months.includes(asked)) return asked;
  return months.includes(now) ? now : months.at(-1) ?? now;
}
