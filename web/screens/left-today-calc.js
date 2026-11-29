// Pure maths for the "left to spend today" card. EGP in, EGP out; no DOM.
const n = v => Number(v ?? 0) || 0;

// budgets: [{id, budget}] (categories with a monthly budget). rows: [{category_id, amount, today}] of the month.
// Remaining is measured at the start of today so the figure does not shrink while the user spends.
export function leftToday(budgets, rows, day, daysInMonth) {
  const ids = new Set(budgets.filter(b => n(b.budget) > 0).map(b => b.id));
  if (!ids.size) return { state: 'none' };
  const budget = budgets.filter(b => ids.has(b.id)).reduce((a, b) => a + n(b.budget), 0);
  const mine = rows.filter(r => ids.has(r.category_id));
  const spent = mine.reduce((a, r) => a + n(r.amount), 0);
  const today = mine.filter(r => r.today).reduce((a, r) => a + n(r.amount), 0);
  const daysLeft = Math.max(daysInMonth - day + 1, 1);
  if (budget - spent <= 0) return { state: 'over', budget, spent, today, daysLeft };
  return { state: 'ok', budget, spent, today, daysLeft, perDay: (budget - spent + today) / daysLeft };
}

// self-check: node -e "import('./left-today-calc.js').then(m => m.selfCheck())"
export function selfCheck() {
  const ok = (c, m) => { if (!c) throw new Error(`left-today-calc: ${m}`); };
  const b = [{ id: 'a', budget: 300 }, { id: 'b', budget: 100 }, { id: 'c', budget: null }];
  const rows = [{ category_id: 'a', amount: 100, today: false }, { category_id: 'b', amount: 40, today: true }, { category_id: 'c', amount: 999, today: true }];
  const r = leftToday(b, rows, 20, 30); // 400 - 140 = 260 left now; start of today 300; 11 days
  ok(r.state === 'ok' && r.daysLeft === 11 && r.today === 40 && Math.abs(r.perDay - 300 / 11) < 1e-9, 'mid month');
  const last = leftToday(b, [{ category_id: 'a', amount: 250, today: false }], 30, 30);
  ok(last.daysLeft === 1 && last.perDay === 150, 'last day');
  ok(leftToday(b, [{ category_id: 'a', amount: 450, today: true }], 10, 30).state === 'over', 'over budget');
  ok(leftToday([{ id: 'c', budget: null }, { id: 'd', budget: 0 }], rows, 10, 30).state === 'none', 'no budget');
}
