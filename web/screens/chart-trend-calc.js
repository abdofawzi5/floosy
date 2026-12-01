// Pure maths for the pace and 6-month charts: no DOM. Amounts are in the display currency already.
const n = v => Number(v ?? 0) || 0;

// days: [{day, spent_egp}]. today = day number reached (null/over the end = closed month, whole month).
// Returns cum[0..last]: cum[d] = spent through day d.
export function cumulative(days, daysInMonth, today) {
  const last = today == null ? daysInMonth : Math.min(Math.max(today, 0), daysInMonth), cum = [0];
  for (let d = 1; d <= last; d++) cum[d] = cum[d - 1] + n(days[d - 1]?.spent_egp);
  return cum;
}

// Forecast line to the last day, ending at `end` (the steady forecast) or on the straight line when none is given; null when there is nothing to project (closed month, day 0).
export const paceLine = (cum, daysInMonth, end) => {
  const day = cum.length - 1;
  return day > 0 && day < daysInMonth ? { from: day, to: daysInMonth, end: end ?? (cum[day] / day) * daysInMonth } : null;
};

// Round the top of an axis up to 1, 2, 2.5, 5 x 10^k steps; about 4 steps.
export function niceMax(values, steps = 4) {
  const max = Math.max(0, ...values.map(n));
  if (!(max > 0)) return { step: 1, max: 1 };
  const raw = max / steps, p = 10 ** Math.floor(Math.log10(raw)), f = raw / p;
  const step = (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * p;
  return { step, max: Math.ceil(max / step - 1e-9) * step };
}

export const dayTicks = daysInMonth => [1, 8, 15, 22, daysInMonth];

// months6: [{month, spent_egp, rate}] -> [{month, v, est}] ; USD with no rate -> v null. est comes from the caller.
export const monthValues = (months6, usd, isEst) =>
  months6.map(m => ({ month: m.month, v: usd ? (m.rate > 0 ? n(m.spent_egp) / m.rate : null) : n(m.spent_egp), est: usd && !!isEst(m.month) }));

// self-check: node -e "import('./chart-trend-calc.js').then(m => m.selfCheck())"
export function selfCheck() {
  const ok = (c, m) => { if (!c) throw new Error(`chart-trend-calc: ${m}`); };
  const days = [{ day: 1, spent_egp: 10 }, { day: 2, spent_egp: 0 }, { day: 3, spent_egp: 5 }, { day: 4, spent_egp: 99 }];
  const c = cumulative(days, 4, 3);
  ok(c.length === 4 && c[3] === 15 && c[0] === 0, 'cumulative stops at today');
  ok(cumulative(days, 4, null)[4] === 114, 'closed month is whole');
  const p = paceLine(c, 4);
  ok(p.from === 3 && p.to === 4 && p.end === 20, 'paceLine');
  ok(paceLine(cumulative(days, 4, null), 4) === null && paceLine([0], 4) === null, 'no forecast when closed or day 0');
  ok(niceMax([0, null]).max === 1 && niceMax([8316]).max === 10000 && niceMax([7020]).max === 8000, 'niceMax');
  ok(dayTicks(30).join() === '1,8,15,22,30', 'dayTicks');
  const v = monthValues([{ month: 'a', spent_egp: 100, rate: 50 }, { month: 'b', spent_egp: 100, rate: null }], true, m => m === 'a');
  ok(v[0].v === 2 && v[0].est && v[1].v === null && !v[1].est, 'monthValues usd');
  ok(monthValues([{ month: 'a', spent_egp: '7', rate: null }], false, () => true)[0].v === 7, 'monthValues egp');
}
