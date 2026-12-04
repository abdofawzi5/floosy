// Pure Report maths: filter spending rows by Cairo day range and selections, then every figure the page shows. EGP unless toUsd ran.
import { breakdown, isSpending } from './breakdown-calc.js';
import { days } from './tag-range-calc.js';

export const MAX_DAY_BUCKETS = 62; // design: by day up to this many days, else by month
const dayFmt = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo', year: 'numeric', month: '2-digit', day: '2-digit' });
export const cairoDayOf = ts => dayFmt.format(new Date(ts)); // 'YYYY-MM-DD'
const num = r => Number(r.spend_amount);

// Spending rows with Cairo day in [from, to]. OR within one filter, AND across; an empty or missing list = all. Tag match uses tag_ids.
export function select(rows, { from, to, cats = [], tags = [], merchants = [] }, categoriesById) {
  return rows.filter(r => {
    if (!isSpending(r, categoriesById)) return false;
    const d = cairoDayOf(r.occurred_at);
    return d >= from && d <= to
      && (!cats.length || cats.includes(r.category_id))
      && (!tags.length || (r.tag_ids ?? []).some(t => tags.includes(t)))
      && (!merchants.length || merchants.includes(r.merchant_id));
  });
}

// KPIs. count skips refunds (negative spend). perDay counts days from `from` to min(to, today); null when that is 0 or less. Nulls when empty.
export function summary(rows, { from, to, today }) {
  const total = rows.reduce((s, r) => s + num(r), 0);
  const count = rows.filter(r => num(r) > 0).length;
  const d = days(from, to < today ? to : today);
  return { total, count, days: d, perDay: rows.length && d > 0 ? total / d : null, perTxn: count ? total / count : null };
}

const addDay = (d, n) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10);

// -> { unit: 'day' | 'month', buckets: [{ key, value, count }] }; every bucket in the range present, zeros included.
export function trend(rows, from, to) {
  const unit = days(from, to) <= MAX_DAY_BUCKETS ? 'day' : 'month';
  const keyOf = d => (unit === 'day' ? d : d.slice(0, 7));
  const map = new Map();
  if (unit === 'day') for (let d = from; d <= to; d = addDay(d, 1)) map.set(d, { key: d, value: 0, count: 0 });
  else for (let d = `${from.slice(0, 7)}-01`; d.slice(0, 7) <= to.slice(0, 7); d = addDay(d, 31).slice(0, 7) + '-01') map.set(d.slice(0, 7), { key: d.slice(0, 7), value: 0, count: 0 });
  for (const r of rows) {
    const b = map.get(keyOf(cairoDayOf(r.occurred_at)));
    if (b) { b.value += num(r); if (num(r) > 0) b.count += 1; }
  }
  return { unit, buckets: [...map.values()] };
}

// Top n plus an "Other" row ({ id: 'other', isOther, spent, count }).
function ranked(rows, keysOf, n) {
  const all = breakdown(rows, keysOf);
  if (all.length <= n) return all;
  const rest = all.slice(n); // same shape as rank-list.js topWithOther (not imported: it pulls in the DOM)
  return [...all.slice(0, n), { id: 'other', isOther: true, spent: rest.reduce((s, k) => s + k.spent, 0), count: rest.reduce((s, k) => s + k.count, 0) }];
}
export const byCategory = (rows, n = 5) => ranked(rows, r => [r.category_id], n);
export const byTag = (rows, n = 5) => ranked(rows, r => r.tag_ids ?? [], n);
// Top merchants: no Other row; rows without a merchant are not listed.
export const byMerchant = (rows, n = 8) => breakdown(rows, r => (r.merchant_id ? [r.merchant_id] : [])).slice(0, n);

// Biggest purchases (refunds out), largest first.
export const biggest = (rows, n = 5) => rows.filter(r => num(r) > 0).sort((a, b) => num(b) - num(a)).slice(0, n);

// USD mode: each row converted at its own Cairo month's rate. rateOf(month 'YYYY-MM') -> egp_per_usd or falsy.
// -> { rows (spend_amount now USD), missing: [{ month, count }] for months with no rate, their rows left out }.
export function toUsd(rows, rateOf) {
  const out = [], miss = new Map();
  for (const r of rows) {
    const m = cairoDayOf(r.occurred_at).slice(0, 7), rate = Number(rateOf(m));
    if (rate > 0) out.push({ ...r, spend_amount: num(r) / rate });
    else miss.set(m, (miss.get(m) ?? 0) + 1);
  }
  return { rows: out, missing: [...miss].sort(([a], [b]) => (a < b ? -1 : 1)).map(([month, count]) => ({ month, count })) };
}
