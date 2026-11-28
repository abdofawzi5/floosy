// Pure Overview maths: no DOM, no api.js. Amounts stay EGP until convert().
const n = v => Number(v ?? 0) || 0;

// v_monthly_totals row -> numbers (nulls become 0). foreign_pending stays {currency: amount}, never summed.
export const totals = (row = {}) => ({
  spent: n(row.spent_egp), card: n(row.card_egp), foreign: n(row.foreign_egp), foreignCount: n(row.foreign_count),
  cash: n(row.cash_spent_egp), refunds: n(row.refunds_egp), salary: n(row.salary_egp), withdrawn: n(row.cash_withdrawn_egp),
  xOut: n(row.transfers_out_egp), xIn: n(row.transfers_in_egp), repaid: n(row.card_repayments_egp),
  pendingCount: n(row.foreign_pending_count), pending: row.foreign_pending && typeof row.foreign_pending === 'object' ? row.foreign_pending : {},
});

// Whole percent change vs the previous month; null when there is nothing to compare with.
export const delta = (cur, prev) => (n(prev) > 0 ? Math.round(((n(cur) - n(prev)) / n(prev)) * 100) : null);

export const forecast = (spent, day, daysInMonth) => (day > 0 ? (n(spent) / day) * daysInMonth : 0);
export const left = (salary, spent) => n(salary) - n(spent);
export const convert = (egp, rate) => (rate > 0 ? n(egp) / rate : null);

// monthRate = v_month_rates row (or undefined). USD mode only.
export const rateNotice = monthRate => (!monthRate || !(monthRate.egp_per_usd > 0) ? 'missing' : monthRate.estimated ? 'estimated' : 'none');

export const daysIn = month => { const [y, m] = month.split('-').map(Number); return new Date(Date.UTC(y, m, 0)).getUTCDate(); };

const cairoDayNum = ts => Number(new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo', day: 'numeric' }).format(new Date(ts)));

// v_spending rows of one month -> [{day, spent_egp}] for every day 1..N.
export function dayTotals(rows, month) {
  const days = Array.from({ length: daysIn(month) }, (_, i) => ({ day: i + 1, spent_egp: 0 }));
  for (const r of rows) { const d = days[cairoDayNum(r.occurred_at) - 1]; if (d) d.spent_egp += n(r.spend_amount); }
  return days;
}

// self-check: node -e "import('./overview-calc.js').then(m => m.selfCheck())"
export function selfCheck() {
  const ok = (c, m) => { if (!c) throw new Error(`overview-calc: ${m}`); };
  const t = totals({ spent_egp: '10.5', card_egp: null, foreign_pending: { USD: 5 } });
  ok(t.spent === 10.5 && t.card === 0 && !Number.isNaN(t.salary) && t.pending.USD === 5, 'totals');
  ok(delta(110, 100) === 10 && delta(90, 100) === -10 && delta(5, 0) === null, 'delta');
  ok(forecast(100, 10, 30) === 300 && forecast(100, 0, 30) === 0, 'forecast');
  ok(left(100, 130) === -30 && convert(100, 50) === 2 && convert(100, null) === null, 'left/convert');
  ok(rateNotice(undefined) === 'missing' && rateNotice({ egp_per_usd: null }) === 'missing'
    && rateNotice({ egp_per_usd: 50, estimated: true }) === 'estimated' && rateNotice({ egp_per_usd: 50, estimated: false }) === 'none', 'rateNotice');
  const d = dayTotals([{ occurred_at: '2026-11-03T10:00:00Z', spend_amount: 5 }, { occurred_at: '2026-11-03T12:00:00Z', spend_amount: 2 }], '2026-11');
  ok(d.length === 30 && d[2].spent_egp === 7, 'dayTotals');
}
