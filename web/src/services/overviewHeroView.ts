// Pure: what the hero card shows, in the shown currency (`k` multiplies EGP). Counts and day numbers are never converted.
import { delta, daysIn, left, totals, type Forecast, type Renewals } from './overviewCalc';
import type { MonthlyTotals } from '../types/domain';

export interface ForecastView {
  value: number; rate: number; earlyPace: boolean; spent: number; toCome: number; rest: number; daysLeft: number;
  /** Names of the renewals still to come. */
  names: string[];
  /** Renewals in USD with no rate yet; always shown as USD. */
  pendingUsd: number;
}

export interface HeroView {
  isCurrent: boolean; day: number; dim: number;
  spent: number; net: number;
  /** Salary and what is spent of it; null when no salary was seen. */
  meter: { value: number; max: number } | null;
  /** Whole percent against the previous month; null when there is nothing to compare. */
  change: number | null;
  forecast: ForecastView | null;
}

interface Input {
  row: Partial<MonthlyTotals>; prev: Partial<MonthlyTotals> | null; month: string; today: string; k: number;
  fc: Forecast | null; ren: Renewals | null; nameOf: (id: string) => string;
}

export function heroView({ row, prev, month, today, k, fc, ren, nameOf }: Input): HeroView {
  const x = totals(row), p = prev ? totals(prev) : null, isCurrent = today.slice(0, 7) === month;
  return {
    isCurrent, day: Number(today.slice(8)), dim: daysIn(month),
    spent: x.spent * k, net: left(x.salary, x.spent) * k,
    meter: x.salary > 0 ? { value: x.spent * k, max: x.salary * k } : null,
    change: p ? delta(x.spent, p.spent) : null,
    forecast: fc && ren && {
      value: fc.value * k, rate: fc.rate * k, earlyPace: fc.earlyPace, spent: fc.parts.spent * k, toCome: fc.parts.toCome * k, rest: fc.parts.rest * k, daysLeft: fc.parts.daysLeft,
      names: ren.items.map((i) => i.linkName ?? nameOf(i.id)), pendingUsd: ren.pendingUsd,
    },
  };
}
