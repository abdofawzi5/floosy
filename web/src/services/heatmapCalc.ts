// Pure maths for the spending heatmap card. EGP in.
export interface Heat { levels: number[]; cuts: number[]; now: number; longest: number }

const quantile = (sorted: number[], q: number): number => sorted[Math.min(Math.ceil(q * sorted.length) - 1, sorted.length - 1)] ?? 0;

// Monday-first column (0..6) of the 1st of 'YYYY-MM'.
export const startOffset = (month: string): number => {
  const [y = 0, m = 1] = month.split('-').map(Number);
  return (new Date(Date.UTC(y, m - 1, 1)).getUTCDay() + 6) % 7;
};

// spent: EGP per day, day 1 first; lastDay: last day counted (today for the current month, else the month length).
// cuts = quartiles of the non-zero days (rounded up); level 0 = no spend, else 1 + number of cuts the day is over.
// Streak now = zero days ending at lastDay (0 if that day has spending, so today counts while it is still zero).
export function heat(spent: unknown[], lastDay: number): Heat {
  const days = spent.slice(0, lastDay).map(v => Number(v) || 0);
  const nz = days.filter(v => v > 0).sort((a, b) => a - b);
  const cuts = nz.length ? [0.25, 0.5, 0.75].map(q => Math.ceil(quantile(nz, q))) : [];
  const levels = days.map(v => (v > 0 ? 1 + cuts.filter(c => v > c).length : 0));
  let now = 0, longest = 0, run = 0;
  for (const v of days) { run = v > 0 ? 0 : run + 1; longest = Math.max(longest, run); }
  for (let i = days.length - 1; i >= 0 && days[i] === 0; i--) now++;
  return { levels, cuts, now, longest };
}
