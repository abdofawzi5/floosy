// Pure: turns insight-card rows into what the cards show.
import { cashCheck, splitCash, type CashCheck, type CashRow } from './cashCheckCalc';
import { cairoDay } from './format';
import { heat, startOffset } from './heatmapCalc';
import { leftToday, type LeftToday } from './leftTodayCalc';
import { daysIn, dayTotals } from './overviewCalc';
import type { CashTxRow, CategorySpendRow } from './overviewInsightsData';
import type { Category, Transaction } from '../types/domain';

/** Budget left per day for the current month. */
export function leftTodayView(categories: Category[], rows: CategorySpendRow[], today: string): LeftToday {
  const budgets = categories.map((c) => ({ id: c.id, budget: c.monthly_budget_egp }));
  const lines = rows.map((r) => ({ category_id: r.category_id, amount: r.spend_amount, today: !!r.occurred_at && cairoDay(new Date(r.occurred_at)) === today }));
  return leftToday(budgets, lines, Number(today.slice(8)), daysIn(today.slice(0, 7)));
}

export interface HeatCell { day: number; level: number; spent: number; future: boolean; today: boolean }
export interface HeatView { cells: HeatCell[]; offset: number; cuts: number[]; now: number; longest: number; last: number }

/** Daily spending levels (EGP times k) for a month. `last` is today in the current month, else the month length. */
export function heatView(rows: Pick<Transaction, 'occurred_at' | 'spend_amount'>[], month: string, today: string, k: number): HeatView {
  const dim = daysIn(month);
  const last = today.startsWith(month) ? Number(today.slice(8)) : dim;
  const spent = dayTotals(rows, month).map((d) => d.spent_egp * k);
  const { levels, cuts, now, longest } = heat(spent, last);
  const cells = spent.map((s, i) => ({ day: i + 1, level: i < last ? levels[i] ?? 0 : 0, spent: s, future: i + 1 > last, today: today.startsWith(month) && i + 1 === last }));
  return { cells, offset: startOffset(month), cuts, now, longest, last };
}

/** Cash-check result plus how many cash expenses still wait for a rate. */
export function cashView(rows: CashTxRow[], today: string): { check: CashCheck; pending: number } {
  const cash: CashRow[] = rows.flatMap((r) => (r.id && r.occurred_at && (r.kind === 'atm' || r.kind === 'cash_expense')
    ? [{ id: r.id, kind: r.kind, day: cairoDay(new Date(r.occurred_at)), egp: r.amount_egp }] : []));
  const { withdrawals, expenses, pending } = splitCash(cash);
  return { check: cashCheck(withdrawals, expenses, today), pending };
}

/** ISO time 92 days before `today`: how far back the cash rows are read. */
export const cashSince = (today: string): string => new Date(Date.parse(`${today}T00:00:00Z`) - 92 * 864e5).toISOString();
