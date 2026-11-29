// Pure maths for the bank-fees card. Fees are informational and already inside Spent: never add them to totals. No DOM.
const n = v => Number(v ?? 0) || 0;
const prev = m => { const [y, mo] = m.split('-').map(Number); return mo === 1 ? `${y - 1}-12` : `${y}-${String(mo - 1).padStart(2, '0')}`; };

// rows: v_monthly_totals [{month, fees_egp, fee_count}] (any order, months may be missing). cur: 'YYYY-MM'.
// Returns the last 6 months oldest first, each {month, total, count, pct (bar width 0..100)}, plus the 6-month sum and count.
export function feeMonths(rows, cur) {
  const by = new Map(rows.map(r => [r.month, r]));
  const keys = [cur]; while (keys.length < 6) keys.unshift(prev(keys[0]));
  const months = keys.map(month => ({ month, total: n(by.get(month)?.fees_egp), count: n(by.get(month)?.fee_count) }));
  const max = Math.max(...months.map(m => m.total));
  months.forEach(m => { m.pct = max > 0 ? (m.total / max) * 100 : 0; });
  return { months, total: months.reduce((a, m) => a + m.total, 0), count: months.reduce((a, m) => a + m.count, 0), cur: months[5] };
}

// self-check: node -e "import('./fees-calc.js').then(m => m.selfCheck())"
export function selfCheck() {
  const ok = (c, m) => { if (!c) throw new Error(`fees-calc: ${m}`); };
  const r = feeMonths([{ month: '2026-11', fees_egp: '45.00', fee_count: 2 }, { month: '2026-09', fees_egp: 90, fee_count: 4 }, { month: '2026-05', fees_egp: 5, fee_count: 1 }], '2026-11');
  ok(r.months.map(m => m.month).join() === '2026-06,2026-07,2026-08,2026-09,2026-10,2026-11', 'six months across no gap, year edge ok');
  ok(r.total === 135 && r.count === 6, 'May is outside the window');
  ok(r.cur.total === 45 && r.months[3].pct === 100 && r.months[5].pct === 50 && r.months[4].pct === 0, 'bars');
  ok(feeMonths([{ month: '2026-11', fees_egp: 3, fee_count: null }], '2026-11').count === 0, 'null fee_count is 0');
  const e = feeMonths([{ month: '2026-11', fees_egp: null, fee_count: 0 }], '2026-02');
  ok(e.months[0].month === '2025-09' && e.total === 0 && e.cur.pct === 0, 'empty and year wrap');
}
