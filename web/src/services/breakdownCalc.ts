// Pure "spend by key" maths: a row may sit under several keys (tags), so its amount counts in each. Amounts are EGP.
import type { Category, Transaction } from '../types/domain';

type SpendRow = Pick<Transaction, 'spend_amount'>;
export interface BreakdownItem { id: string; spent: number; count: number }

// Largest first, spent > 0 only.
export function breakdown<R extends SpendRow>(rows: R[], keysOf: (row: R) => string[]): BreakdownItem[] {
  const byKey = new Map<string, BreakdownItem>();
  for (const row of rows) {
    if (row.spend_amount == null) continue; // pending foreign rows have no EGP amount yet
    const x = Number(row.spend_amount);
    if (Number.isNaN(x) || x === 0) continue;
    for (const id of new Set(keysOf(row))) {
      const k = byKey.get(id) ?? { id, spent: 0, count: 0 };
      k.spent += x;
      k.count += 1;
      byKey.set(id, k);
    }
  }
  return [...byKey.values()].filter(k => k.spent > 0).sort((a, b) => b.spent - a.spent);
}

// Mirrors v_spending (migration 004): non-zero EGP amount and an expense or installment category.
export function isSpending(row: Pick<Transaction, 'spend_amount' | 'category_id'>, categoriesById: Map<string, Pick<Category, 'type'>>): boolean {
  if (row.spend_amount == null) return false;
  const x = Number(row.spend_amount);
  if (Number.isNaN(x) || x === 0) return false;
  const type = row.category_id == null ? undefined : categoriesById.get(row.category_id)?.type;
  return type === 'expense' || type === 'installment';
}
