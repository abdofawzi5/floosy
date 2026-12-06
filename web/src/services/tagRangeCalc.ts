// Pure helpers for tag date ranges. Days are 'YYYY-MM-DD' calendar dates (Cairo), both ends inclusive. No DOM.
import { ms } from './dates';

export { validDay, rangeError } from './dates';
export interface TagRange { tag_id: string; since: string; until: string }
export type RangeStatus = 'upcoming' | 'past' | 'now';

const DAY = 864e5;
export const days = (since: string, until: string): number => Math.round((ms(until) - ms(since)) / DAY) + 1;
export const status = (r: Pick<TagRange, 'since' | 'until'>, today: string): RangeStatus => (today < r.since ? 'upcoming' : today > r.until ? 'past' : 'now');
// Other tags' ranges that share at least one day with [since, until].
export const overlapping = (ranges: TagRange[], tagId: string, since: string, until: string): TagRange[] =>
  ranges.filter(r => r.tag_id !== tagId && r.since <= until && r.until >= since);

// '5 – 10 Nov', '28 Dec 2026 – 3 Jan 2027', '5 Nov'. Same year as today drops the year. Latin digits in both languages.
export function fmtRange(since: string, until: string, lang: string, today: string): string {
  const loc = `${lang === 'ar' ? 'ar' : 'en-GB'}-u-nu-latn`;
  const f = (d: string, o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(loc, { timeZone: 'UTC', ...o }).format(new Date(ms(d)));
  const y = (d: string) => d.slice(0, 4);
  const thisYear = y(today);
  const full = (d: string) => f(d, { day: 'numeric', month: 'short', ...(y(d) === thisYear ? {} : { year: 'numeric' }) });
  if (since === until) return full(since);
  if (y(since) === y(until) && since.slice(5, 7) === until.slice(5, 7)) return `${f(since, { day: 'numeric' })} – ${full(until)}`;
  return `${full(since)} – ${full(until)}`;
}
