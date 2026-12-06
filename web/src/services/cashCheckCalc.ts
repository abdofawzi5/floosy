// Pure maths for the cash check card. Days are 'YYYY-MM-DD' (Cairo), money in EGP.
import type { Transaction } from '../types/domain';

const cents = (v: unknown): number => Math.round((Number(v) || 0) * 100); // integer piastres, so float dust never leaves a 0.00 gap
const back = (day: string, n: number): string => new Date(Date.parse(`${day}T00:00:00Z`) - n * 864e5).toISOString().slice(0, 10);

export interface CashEvent { id: NonNullable<Transaction['id']>; day: string; egp: Transaction['amount_egp'] }
export type CashExpense = Omit<CashEvent, 'id'>;
export interface CashRow extends CashEvent { kind: 'atm' | 'cash_expense' }
export interface CashWithdrawal { id: string; day: string; total: number; left: number; logged: number }
export interface CashCheck { list: CashWithdrawal[]; left: number; open: number }

// Cash expenses, oldest first, each take from the oldest withdrawal on or before their day that still has money; any rest moves on.
// Matches use the last 90 days; only withdrawals of the last 30 days are returned, oldest first.
// shortcut: an expense with no earlier withdrawal is dropped, not carried; fine while cash from before the window is not tracked.
export function cashCheck(withdrawals: CashEvent[], expenses: CashExpense[], today: string): CashCheck {
  const from90 = back(today, 90), from30 = back(today, 30);
  const ws = withdrawals.filter(w => w.day >= from90 && w.day <= today && cents(w.egp) > 0)
    .map(w => ({ ...w, total: cents(w.egp), left: cents(w.egp) })).sort((a, b) => a.day.localeCompare(b.day));
  const es = expenses.filter(e => e.day >= from90 && e.day <= today).sort((a, b) => a.day.localeCompare(b.day));
  for (const e of es) {
    let rest = cents(e.egp);
    for (const w of ws) {
      if (rest <= 0) break;
      if (w.day > e.day || w.left <= 0) continue;
      const take = Math.min(rest, w.left); w.left -= take; rest -= take;
    }
  }
  const list = ws.filter(w => w.day >= from30).map(w => ({ id: w.id, day: w.day, total: w.total / 100, left: w.left / 100, logged: (w.total - w.left) / 100 }));
  return { list, left: list.reduce((a, w) => a + Math.round(w.left * 100), 0) / 100, open: list.filter(w => w.left > 0).length };
}

// egp is null for foreign cash still waiting for a rate.
// Rows without an EGP value stay out of the sums; pending counts the expenses so the card can say so.
export function splitCash(rows: CashRow[]): { withdrawals: CashEvent[]; expenses: CashRow[]; pending: number } {
  const has = (r: CashRow): boolean => r.egp != null;
  return { withdrawals: rows.filter(r => r.kind === 'atm' && has(r)), expenses: rows.filter(r => r.kind === 'cash_expense' && has(r)), pending: rows.filter(r => r.kind === 'cash_expense' && !has(r)).length };
}
