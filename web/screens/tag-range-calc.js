// Pure helpers for tag date ranges. Days are 'YYYY-MM-DD' calendar dates (Cairo), both ends inclusive. No DOM.
const DAY = 864e5;
const ms = d => Date.parse(`${d}T00:00:00Z`);
export const validDay = d => /^\d{4}-\d{2}-\d{2}$/.test(d || '') && new Date(ms(d)).toISOString().slice(0, 10) === d;

// -> '' when fine, else 'both' | 'order' | 'invalid'. Both empty is fine (no range).
export function rangeError(since, until) {
  if (!since && !until) return '';
  if (!since || !until) return 'both';
  if (!validDay(since) || !validDay(until)) return 'invalid';
  return until < since ? 'order' : '';
}
export const days = (since, until) => Math.round((ms(until) - ms(since)) / DAY) + 1;
export const status = (r, today) => (today < r.since ? 'upcoming' : today > r.until ? 'past' : 'now');
// Other tags' ranges that share at least one day with [since, until]. ranges: [{ tag_id, since, until }].
export const overlapping = (ranges, tagId, since, until) => ranges.filter(r => r.tag_id !== tagId && r.since <= until && r.until >= since);

// '5 – 10 Nov', '28 Dec 2026 – 3 Jan 2027', '5 Nov'. Same year as today drops the year. Latin digits in both languages.
export function fmtRange(since, until, lang, today) {
  const loc = `${lang === 'ar' ? 'ar' : 'en-GB'}-u-nu-latn`, f = (d, o) => new Intl.DateTimeFormat(loc, { timeZone: 'UTC', ...o }).format(new Date(ms(d)));
  const y = d => d.slice(0, 4), thisYear = y(today);
  const full = d => f(d, { day: 'numeric', month: 'short', ...(y(d) === thisYear ? {} : { year: 'numeric' }) });
  if (since === until) return full(since);
  if (y(since) === y(until) && since.slice(5, 7) === until.slice(5, 7)) return `${f(since, { day: 'numeric' })} – ${full(until)}`;
  return `${full(since)} – ${full(until)}`;
}

// self-check: node -e "import('./web/screens/tag-range-calc.js').then(m => m.selfCheck())"
export function selfCheck() {
  const eq = (a, b, m) => { if (a !== b) throw new Error(`${m}: ${a} !== ${b}`); };
  eq(rangeError('', ''), '', 'empty ok'); eq(rangeError('2026-11-05', ''), 'both', 'one date');
  eq(rangeError('2026-11-10', '2026-11-05'), 'order', 'order'); eq(rangeError('2026-11-05', '2026-11-05'), '', 'single day');
  eq(rangeError('2026-02-30', '2026-03-01'), 'invalid', 'bad date');
  eq(days('2026-11-05', '2026-11-10'), 6, 'days'); eq(days('2026-11-05', '2026-11-05'), 1, 'one day');
  const r = { since: '2026-11-05', until: '2026-11-10' };
  eq(status(r, '2026-11-04'), 'upcoming', 'upcoming'); eq(status(r, '2026-11-10'), 'now', 'last day inclusive'); eq(status(r, '2026-11-11'), 'past', 'past');
  const rs = [{ tag_id: 'a', since: '2026-11-08', until: '2026-11-09' }, { tag_id: 'b', since: '2026-11-11', until: '2026-11-12' }, { tag_id: 'me', since: '2026-11-01', until: '2026-11-30' }];
  eq(overlapping(rs, 'me', r.since, r.until).map(x => x.tag_id).join(), 'a', 'overlap skips self and non-overlap');
  eq(overlapping(rs, 'x', '2026-11-10', '2026-11-11').length, 2, 'touching ends overlap');
  eq(fmtRange('2026-11-05', '2026-11-10', 'en', '2026-11-29'), '5 – 10 Nov', 'same month');
  eq(fmtRange('2026-11-05', '2026-11-05', 'en', '2026-11-29'), '5 Nov', 'single');
  eq(fmtRange('2026-12-28', '2027-01-03', 'en', '2026-11-29'), '28 Dec – 3 Jan 2027', 'cross year');
  console.log('tag-range-calc ok');
}
