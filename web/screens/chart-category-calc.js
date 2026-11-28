// Pure maths for the by-category bars and share donut. Amounts are EGP; the renderer converts.
import { largestRemainder } from '../format.js';

const n = v => Number(v ?? 0) || 0;

// v_monthly_summary rows -> [{ id, spent, budget, cat }] largest first. Only categories with positive spending.
export function ranked(summary, categories) {
  const byId = new Map(categories.map(c => [c.id, c]));
  return summary.map(r => ({ id: r.category_id ?? 'uncategorised', spent: n(r.spent_egp) }))
    .filter(r => r.spent > 0)
    .map(r => { const cat = byId.get(r.id) ?? null; return { ...r, cat, budget: n(cat?.monthly_budget_egp) || null }; })
    .sort((a, b) => b.spent - a.spent);
}

// kind: 'over' (diff = overshoot), 'of' (budget set, within it), 'none'.
export function budgetState(spent, budget) {
  if (!budget) return { kind: 'none', diff: 0 };
  return spent > budget ? { kind: 'over', diff: spent - budget } : { kind: 'of', diff: 0 };
}

// items: [{ id, v }] largest first. Under 3% or past 7 named -> one "Other" slice (ids kept in `other`).
// chart is false with fewer than 3 slices (list only). p sums to 100.
export function donutSlices(items) {
  const total = items.reduce((a, x) => a + x.v, 0);
  if (!(total > 0)) return { slices: [], total: 0, chart: false };
  const main = [], rest = [];
  items.forEach(x => (x.v / total < 0.03 || main.length >= 7 ? rest : main).push(x));
  if (rest.length === 1 && rest[0].v / total >= 0.03) main.push(rest.pop()); // a lone 8th slice is not worth hiding
  const slices = main.map(x => ({ id: x.id, v: x.v }));
  if (rest.length) slices.push({ id: 'other', v: rest.reduce((a, x) => a + x.v, 0), other: rest.map(x => x.id) });
  const p = largestRemainder(slices.map(s => s.v));
  slices.forEach((s, i) => { s.p = p[i]; });
  return { slices, total, chart: slices.length >= 3 };
}

// self-check: node -e "import('./chart-category-calc.js').then(m => m.selfCheck())"
export function selfCheck() {
  const ok = (c, m) => { if (!c) throw new Error(`chart-category-calc: ${m}`); };
  const cats = [{ id: 'a', monthly_budget_egp: '100' }, { id: 'b', monthly_budget_egp: null }];
  const r = ranked([{ category_id: 'b', spent_egp: '5' }, { category_id: 'a', spent_egp: '150' }, { category_id: null, spent_egp: '-3' }, { category_id: 'x', spent_egp: '20' }], cats);
  ok(r.map(x => x.id).join() === 'a,x,b' && r[0].budget === 100 && r[2].budget === null && r[1].cat === null, 'ranked');
  ok(budgetState(150, 100).kind === 'over' && budgetState(150, 100).diff === 50 && budgetState(50, 100).kind === 'of' && budgetState(5, null).kind === 'none', 'budgetState');
  const d = donutSlices([{ id: 'a', v: 50 }, { id: 'b', v: 30 }, { id: 'c', v: 18 }, { id: 'd', v: 1 }, { id: 'e', v: 1 }]);
  ok(d.chart && d.slices.length === 4 && d.slices[3].id === 'other' && d.slices[3].other.join() === 'd,e', 'other');
  ok(d.slices.reduce((a, s) => a + s.p, 0) === 100 && d.slices.reduce((a, s) => a + s.v, 0) === d.total, 'sums');
  ok(!donutSlices([{ id: 'a', v: 70 }, { id: 'b', v: 30 }]).chart && donutSlices([]).slices.length === 0, 'few/empty');
  const many = donutSlices(Array.from({ length: 9 }, (_, i) => ({ id: `c${i}`, v: 10 - i * 0.5 })));
  ok(many.slices.length === 8 && many.slices[7].id === 'other' && many.slices[7].other.length === 2, 'cap 7');
}
