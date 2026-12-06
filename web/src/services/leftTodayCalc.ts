// Pure maths for the "left to spend today" card. EGP in, EGP out.
const n = (v: unknown): number => Number(v ?? 0) || 0;

export interface BudgetLine { id: string; budget: number | null }
export interface SpendLine { category_id: string | null; amount: number | null; today: boolean }
export type LeftToday =
  | { state: 'none' }
  | { state: 'over'; budget: number; spent: number; today: number; daysLeft: number }
  | { state: 'ok'; budget: number; spent: number; today: number; daysLeft: number; perDay: number };

// budgets: categories with a monthly budget. rows: the month's spending.
// Remaining is measured at the start of today so the figure does not shrink while the user spends.
export function leftToday(budgets: BudgetLine[], rows: SpendLine[], day: number, daysInMonth: number): LeftToday {
  const ids = new Set(budgets.filter(b => n(b.budget) > 0).map(b => b.id));
  if (!ids.size) return { state: 'none' };
  const budget = budgets.filter(b => ids.has(b.id)).reduce((a, b) => a + n(b.budget), 0);
  const mine = rows.filter(r => r.category_id != null && ids.has(r.category_id));
  const spent = mine.reduce((a, r) => a + n(r.amount), 0);
  const today = mine.filter(r => r.today).reduce((a, r) => a + n(r.amount), 0);
  const daysLeft = Math.max(daysInMonth - day + 1, 1);
  if (budget - spent <= 0) return { state: 'over', budget, spent, today, daysLeft };
  return { state: 'ok', budget, spent, today, daysLeft, perDay: (budget - spent + today) / daysLeft };
}
