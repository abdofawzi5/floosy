// Pure rule for "Unusual spending" lines (design: docs/design/smart-data/PROPOSAL.md, pick 2). No DOM, no fetching.
// rows: v_spending { occurred_at, category_id, spend_amount } of `month` and the 3 months before.
import { prevMonth } from '../format.js';

export const UNUSUAL = { ratio: 1.5, minExtra: 1000, fromDay: 7, months: 3, maxLines: 2 };
const cairoDate = ts => new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo' }).format(new Date(ts));
const median3 = a => [...a].sort((x, y) => x - y)[1];

// day: the Cairo day of month so far. closed: a finished month, so whole months are compared.
// -> [{ category_id, cur, usual, day, closed }], biggest extra first, at most UNUSUAL.maxLines.
export function unusualLines(rows, month, day, categories, closed = false) {
  if (day < UNUSUAL.fromDay) return [];
  const skip = new Set(categories.filter(c => c.type === 'installment').map(c => c.id).concat('uncategorised'));
  const months = [month]; while (months.length <= UNUSUAL.months) months.push(prevMonth(months.at(-1)));
  const sums = {}; // category -> month -> spend up to the day
  for (const r of rows) {
    if (r.spend_amount == null || !r.category_id || skip.has(r.category_id)) continue; // pending USD rows are left out
    const d = cairoDate(r.occurred_at), m = d.slice(0, 7);
    if (!months.includes(m) || (!closed && Number(d.slice(8)) > day)) continue;
    ((sums[r.category_id] ??= {})[m] ??= 0);
    sums[r.category_id][m] += Number(r.spend_amount);
  }
  const out = [];
  for (const [category_id, by] of Object.entries(sums)) {
    const base = months.slice(1).map(m => by[m] ?? 0), cur = by[month] ?? 0, usual = median3(base);
    if (base.filter(v => v > 0).length >= 2 && cur >= UNUSUAL.ratio * usual && cur - usual >= UNUSUAL.minExtra) out.push({ category_id, cur, usual, day, closed });
  }
  return out.sort((a, b) => (b.cur - b.usual) - (a.cur - a.usual) || (a.category_id < b.category_id ? -1 : 1)).slice(0, UNUSUAL.maxLines);
}
