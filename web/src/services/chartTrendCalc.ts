// Pure maths for the pace and 6-month charts. Amounts are in the display currency already.
import type { MonthlySummary, Rate } from '../types/domain';

const n = (v: unknown): number => Number(v ?? 0) || 0;

export type DayAmount = { day: number } & Pick<MonthlySummary, 'spent_egp'>;
export interface PaceLine { from: number; to: number; end: number }
export interface MonthSpend { month: string; spent_egp: MonthlySummary['spent_egp'] | string; rate: Rate['egp_per_usd'] }
export interface MonthValue { month: string; v: number | null; est: boolean }

// today = day number reached (null/over the end = closed month, whole month). cum[d] = spent through day d.
export function cumulative(days: DayAmount[], daysInMonth: number, today: number | null): number[] {
  const last = today == null ? daysInMonth : Math.min(Math.max(today, 0), daysInMonth), cum = [0];
  for (let d = 1; d <= last; d++) cum[d] = (cum[d - 1] ?? 0) + n(days[d - 1]?.spent_egp);
  return cum;
}

// Forecast line to the last day, ending at `end` (the steady forecast) or on the straight line when none is given; null when there is nothing to project (closed month, day 0).
export function paceLine(cum: number[], daysInMonth: number, end?: number): PaceLine | null {
  const day = cum.length - 1;
  return day > 0 && day < daysInMonth ? { from: day, to: daysInMonth, end: end ?? ((cum[day] ?? 0) / day) * daysInMonth } : null;
}

// Round the top of an axis up to 1, 2, 2.5, 5 x 10^k steps; about 4 steps.
export function niceMax(values: unknown[], steps = 4): { step: number; max: number } {
  const max = Math.max(0, ...values.map(n));
  if (!(max > 0)) return { step: 1, max: 1 };
  const raw = max / steps, p = 10 ** Math.floor(Math.log10(raw)), f = raw / p;
  const step = (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * p;
  return { step, max: Math.ceil(max / step - 1e-9) * step };
}

export const dayTicks = (daysInMonth: number): number[] => [1, 8, 15, 22, daysInMonth];

// USD with no rate -> v null. est comes from the caller.
export const monthValues = (months6: MonthSpend[], usd: boolean, isEst: (month: string) => boolean): MonthValue[] =>
  months6.map(m => ({ month: m.month, v: usd ? (n(m.rate) > 0 ? n(m.spent_egp) / n(m.rate) : null) : n(m.spent_egp), est: usd && !!isEst(m.month) }));
