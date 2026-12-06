// Pure: the "Needs a look" rows (at most 3): merchants to categorise, charges waiting for a rate, categories above usual.
import { daysIn, totals } from './overviewCalc';
import { name } from './referenceHelpers';
import { unusualLines, type SpendingRow } from './unusualCalc';
import type { Lang } from './format';
import type { Category, MonthlyTotals } from '../types/domain';

export type NeedRow =
  | { kind: 'review'; count: number }
  | { kind: 'pending'; count: number; amounts: string }
  | { kind: 'unusual'; categoryId: string; name: string; cur: number; usual: number; day: number; closed: boolean };

export const MAX_ROWS = 3;
const num = (n: number): string => n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

interface Input {
  review: number; row: Partial<MonthlyTotals>; month: string; today: string; k: number; lang: Lang;
  /** v_spending of the month and 3 before it; null when the "unusual spending" flag is off. */
  history: SpendingRow[] | null; categories: Category[];
}

export function needsView({ review, row, month, today, k, lang, history, categories }: Input): NeedRow[] {
  const x = totals(row), out: NeedRow[] = [];
  if (review) out.push({ kind: 'review', count: review });
  if (x.pendingCount) out.push({ kind: 'pending', count: x.pendingCount, amounts: Object.entries(x.pending).map(([c, a]) => `${c} ${num(a)}`).join(', ') });
  const closed = today.slice(0, 7) !== month;
  const day = closed ? daysIn(month) : Number(today.slice(8));
  for (const u of history ? unusualLines(history, month, day, categories, closed) : []) {
    const c = categories.find((y) => y.id === u.category_id);
    out.push({ kind: 'unusual', categoryId: u.category_id, name: c ? name(c, lang) : u.category_id, cur: u.cur * k, usual: u.usual * k, day: u.day, closed: u.closed });
  }
  return out.slice(0, MAX_ROWS);
}
