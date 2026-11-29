// Pure maths for the cash check card. Days are 'YYYY-MM-DD' (Cairo), money in EGP. No DOM.
const cents = v => Math.round((Number(v) || 0) * 100); // integer piastres, so float dust never leaves a 0.00 gap
const back = (day, n) => new Date(Date.parse(`${day}T00:00:00Z`) - n * 864e5).toISOString().slice(0, 10);

// withdrawals / expenses: [{ id, day, egp }] (rows with an EGP value only).
// Cash expenses, oldest first, each take from the oldest withdrawal on or before their day that still has money; any rest moves on.
// Matches use the last 90 days; only withdrawals of the last 30 days are returned, oldest first.
// shortcut: an expense with no earlier withdrawal is dropped, not carried; fine while cash from before the window is not tracked.
export function cashCheck(withdrawals, expenses, today) {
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

// rows: [{ id, kind: 'atm'|'cash_expense', day, egp }]; egp is null for foreign cash still waiting for a rate.
// Rows without an EGP value stay out of the sums; pending counts the expenses so the card can say so.
export function splitCash(rows) {
  const has = r => r.egp != null;
  return { withdrawals: rows.filter(r => r.kind === 'atm' && has(r)), expenses: rows.filter(r => r.kind === 'cash_expense' && has(r)), pending: rows.filter(r => r.kind === 'cash_expense' && !has(r)).length };
}

// self-check: node -e "import('./cash-check-calc.js').then(m => m.selfCheck())"
export function selfCheck() {
  const ok = (c, m) => { if (!c) throw new Error(`cash-check-calc: ${m}`); };
  const W = [['a', '2026-10-20', 1500], ['b', '2026-11-08', 500], ['c', '2026-11-22', 2000], ['d', '2026-11-26', 1000]].map(([id, day, egp]) => ({ id, day, egp }));
  const E = [['2026-10-21', 600], ['2026-10-25', 700], ['2026-11-09', 300], ['2026-11-15', 150], ['2026-11-23', 800], ['2026-11-27', 450], ['2026-11-28', 350]].map(([day, egp]) => ({ day, egp }));
  const r = cashCheck(W, E, '2026-11-29');
  ok(r.list.map(w => w.left).join() === '0,650,1000', 'worked example');
  ok(r.left === 1650 && r.open === 2, 'totals');
  ok(cashCheck(W, [...E].reverse(), '2026-11-29').left === 1650, 'input order does not matter');
  ok(cashCheck([], E, '2026-11-29').list.length === 0, 'no ATM');
  const big = cashCheck(W, [{ day: '2026-11-28', egp: 99999 }], '2026-11-29');
  ok(big.left === 0 && big.open === 0, 'expenses above withdrawals');
  ok(cashCheck([{ id: 'x', day: '2026-11-20', egp: 100 }], [{ day: '2026-11-10', egp: 50 }], '2026-11-29').left === 100, 'expense before any withdrawal ignored');
  ok(cashCheck([{ id: 'x', day: '2026-11-20', egp: 0.1 + 0.2 }], [{ day: '2026-11-21', egp: 0.3 }], '2026-11-29').open === 0, 'float dust');
  ok(cashCheck(W, [], '2026-11-29').list.map(w => w.id).join() === 'b,c,d', 'older than 30 days hidden');
  const mixed = [{ id: 'w', kind: 'atm', day: '2026-11-20', egp: 1000 }, { id: 'f', kind: 'atm', day: '2026-11-21', egp: null },
    { id: 'e1', kind: 'cash_expense', day: '2026-11-22', egp: 200 }, { id: 'e2', kind: 'cash_expense', day: '2026-11-23', egp: null }];
  const sp = splitCash(mixed);
  ok(sp.withdrawals.length === 1 && sp.expenses.length === 1 && sp.pending === 1, 'foreign / rate-pending cash split out');
  const t = cashCheck(sp.withdrawals, sp.expenses, '2026-11-29');
  ok(t.left === 800 && t.open === 1, 'pending cash left out of totals');
}
