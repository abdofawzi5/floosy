// Pure maths for the bank-fees card. Fees are informational and already inside Spent: never add them to totals.
import type { MonthlyTotals } from '../types/domain';
import { prevMonth } from './format';

const n = (v: unknown): number => Number(v ?? 0) || 0;

export interface FeeMonth { month: string; total: number; count: number; pct: number }
export interface FeeSummary { months: FeeMonth[]; total: number; count: number; cur: FeeMonth }

// rows: any order, months may be missing. cur: 'YYYY-MM'.
// The last 6 months oldest first (pct = bar width 0..100), plus the 6-month sum and count.
export function feeMonths(rows: Pick<MonthlyTotals, 'month' | 'fees_egp' | 'fee_count'>[], cur: string): FeeSummary {
  const by = new Map(rows.map(r => [r.month, r]));
  const keys = [cur];
  while (keys.length < 6) keys.unshift(prevMonth(keys[0] ?? cur));
  const raw = keys.map(month => ({ month, total: n(by.get(month)?.fees_egp), count: n(by.get(month)?.fee_count) }));
  const max = Math.max(...raw.map(m => m.total));
  const months = raw.map(m => ({ ...m, pct: max > 0 ? (m.total / max) * 100 : 0 }));
  return { months, total: months.reduce((a, m) => a + m.total, 0), count: months.reduce((a, m) => a + m.count, 0), cur: months[5] ?? { month: cur, total: 0, count: 0, pct: 0 } };
}
