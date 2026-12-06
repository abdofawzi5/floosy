// Pure maths for the by-category bars and share donut. Amounts are EGP; the renderer converts.
import type { Category, MonthlySummary } from '../types/domain';
import { largestRemainder } from './format';

const n = (v: unknown): number => Number(v ?? 0) || 0;

export interface RankedCategory { id: string; spent: number; cat: Category | null; budget: number | null }
export interface BudgetState { kind: 'over' | 'of' | 'none'; diff: number }
export interface DonutItem { id: string; v: number }
export interface DonutSlice extends DonutItem { p: number; other?: string[] }
export interface Donut { slices: DonutSlice[]; total: number; chart: boolean }

// Largest first. Only categories with positive spending.
export function ranked(summary: (Pick<MonthlySummary, 'category_id'> & { spent_egp: MonthlySummary['spent_egp'] | string })[], categories: Category[]): RankedCategory[] {
  const byId = new Map(categories.map(c => [c.id, c]));
  return summary.map(r => ({ id: r.category_id ?? 'uncategorised', spent: n(r.spent_egp) }))
    .filter(r => r.spent > 0)
    .map(r => { const cat = byId.get(r.id) ?? null; return { ...r, cat, budget: n(cat?.monthly_budget_egp) || null }; })
    .sort((a, b) => b.spent - a.spent);
}

// 'over' (diff = overshoot), 'of' (budget set, within it), 'none'.
export function budgetState(spent: number, budget: number | null): BudgetState {
  if (!budget) return { kind: 'none', diff: 0 };
  return spent > budget ? { kind: 'over', diff: spent - budget } : { kind: 'of', diff: 0 };
}

// items largest first. Under 3% or past 7 named -> one "Other" slice (ids kept in `other`).
// chart is false with fewer than 3 slices (list only). p sums to 100.
export function donutSlices(items: DonutItem[]): Donut {
  const total = items.reduce((a, x) => a + x.v, 0);
  if (!(total > 0)) return { slices: [], total: 0, chart: false };
  const main: DonutItem[] = [], rest: DonutItem[] = [];
  items.forEach(x => (x.v / total < 0.03 || main.length >= 7 ? rest : main).push(x));
  const lone = rest.length === 1 ? rest[0] : undefined;
  if (lone && lone.v / total >= 0.03) { main.push(lone); rest.pop(); } // a lone 8th slice is not worth hiding
  const base: { id: string; v: number; other?: string[] }[] = main.map(x => ({ id: x.id, v: x.v }));
  if (rest.length) base.push({ id: 'other', v: rest.reduce((a, x) => a + x.v, 0), other: rest.map(x => x.id) });
  const p = largestRemainder(base.map(s => s.v));
  const slices = base.map((s, i) => ({ ...s, p: p[i] ?? 0 }));
  return { slices, total, chart: slices.length >= 3 };
}
