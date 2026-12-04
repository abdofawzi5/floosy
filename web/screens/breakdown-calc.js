// Pure "spend by key" maths: a row may sit under several keys (tags), so its amount counts in each.
// Amounts are EGP; the renderer formats them.

// rows: v_transactions rows. keysOf(row) -> array of ids. Result: [{ id, spent, count }] largest first, spent > 0 only.
export function breakdown(rows, keysOf) {
  const byKey = new Map();
  for (const row of rows) {
    const x = Number(row.spend_amount);
    if (row.spend_amount == null || Number.isNaN(x) || x === 0) continue; // pending foreign rows have no EGP amount yet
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
// categoriesById: Map of category id -> category row.
export function isSpending(row, categoriesById) {
  const x = Number(row.spend_amount);
  if (row.spend_amount == null || Number.isNaN(x) || x === 0) return false;
  return ['expense', 'installment'].includes(categoriesById.get(row.category_id)?.type);
}

// self-check: node -e "import('./breakdown-calc.js').then(m => m.selfCheck())"
export function selfCheck() {
  const ok = (c, m) => { if (!c) throw new Error(`breakdown-calc: ${m}`); };
  const rows = [
    { spend_amount: 100, tag_ids: ['food', 'trip'], category_id: 'c1' },
    { spend_amount: 40, tag_ids: ['food'], category_id: 'c1' },
    { spend_amount: -10, tag_ids: ['food'], category_id: 'c1' },
    { spend_amount: null, tag_ids: ['food'], category_id: 'c1' },
  ];
  const b = breakdown(rows, r => r.tag_ids);
  ok(b.map(x => x.id).join() === 'food,trip' && b[0].spent === 130 && b[0].count === 3 && b[1].spent === 100, 'breakdown');
  ok(breakdown(rows, () => []).length === 0, 'empty keys');
}
