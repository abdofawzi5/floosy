// Pure maths for the spending heatmap card. EGP in; no DOM.
const quantile = (sorted, q) => sorted[Math.min(Math.ceil(q * sorted.length) - 1, sorted.length - 1)];

// Monday-first column (0..6) of the 1st of 'YYYY-MM'.
export const startOffset = month => { const [y, m] = month.split('-').map(Number); return (new Date(Date.UTC(y, m - 1, 1)).getUTCDay() + 6) % 7; };

// spent: [EGP per day, day 1 first]; lastDay: last day counted (today for the current month, else the month length).
// cuts = quartiles of the non-zero days (rounded up); level 0 = no spend, else 1 + number of cuts the day is over.
// Streak now = zero days ending at lastDay (0 if that day has spending, so today counts while it is still zero).
export function heat(spent, lastDay) {
  const days = spent.slice(0, lastDay).map(v => Number(v) || 0);
  const nz = days.filter(v => v > 0).sort((a, b) => a - b);
  const cuts = nz.length ? [0.25, 0.5, 0.75].map(q => Math.ceil(quantile(nz, q))) : [];
  const levels = days.map(v => (v > 0 ? 1 + cuts.filter(c => v > c).length : 0));
  let now = 0, longest = 0, run = 0;
  for (const v of days) { run = v > 0 ? 0 : run + 1; longest = Math.max(longest, run); }
  for (let i = days.length - 1; i >= 0 && days[i] === 0; i--) now++;
  return { levels, cuts, now, longest };
}

// self-check: node -e "import('./heatmap-calc.js').then(m => m.selfCheck())"
export function selfCheck() {
  const ok = (c, m) => { if (!c) throw new Error(`heatmap-calc: ${m}`); };
  ok(startOffset('2026-11') === 6 && startOffset('2026-06') === 0, 'monday first');
  const e = heat([], 0);
  ok(e.now === 0 && e.longest === 0 && !e.levels.length && !e.cuts.length, 'empty data');
  const z = heat(Array(30).fill(0), 10);
  ok(z.now === 10 && z.longest === 10 && z.levels.every(l => l === 0), 'all zero, stops at lastDay');
  const s = heat([50, 0, 0, 0, 100, 0, 0, 200, 0, 300], 10);
  ok(s.now === 0 && s.longest === 3, 'spend today resets now');
  ok(s.levels[0] === 1 && s.levels[9] === 4 && s.levels[1] === 0, 'levels');
  const t = heat([50, 0, 0, 0, 100, 0, 0], 7);
  ok(t.now === 2 && t.longest === 3, 'today zero counts');
  const m = heat([0, 0, 0, 5, 0, 0, 0, 0], 8); // month boundary: closed month counts to its last day, no carry-over
  ok(m.now === 4 && m.longest === 4, 'closed month end');
}
