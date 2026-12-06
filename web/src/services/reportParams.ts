import { rangePresets } from './dates';
import { rangeIssue } from './dateRangeIssue';

// The Report's own state as it lives in the #report?… hash: a valid day range and three id lists.
export interface ReportState { from: string; to: string; cat: string[]; tag: string[]; merchant: string[] }
export type KnownIds = Record<'cat' | 'tag' | 'merchant', ReadonlySet<string>>;

const NO_NAMES = { month: '', last: '', three: '', year: '' };
export const defaultRange = (today: string) => (rangePresets(today, NO_NAMES)[0]?.range() ?? { from: today, to: today });

const list = (s: string | undefined, ok: ReadonlySet<string>): string[] => (s ?? '').split(',').filter((x) => ok.has(x));

/** Bad or missing dates fall back to This month; unknown ids are dropped. */
export function parseReportParams(params: Readonly<Record<string, string>>, today: string, known: KnownIds): ReportState {
  const valid = rangeIssue(params.from ?? '', params.to ?? '') === '';
  const { from, to } = valid ? { from: params.from ?? '', to: params.to ?? '' } : defaultRange(today);
  return { from, to, cat: list(params.cat, known.cat), tag: list(params.tag, known.tag), merchant: list(params.merchant, known.merchant) };
}

export const anyFilter = (s: ReportState): boolean => s.cat.length + s.tag.length + s.merchant.length > 0;

export function reportHash(s: ReportState): string {
  const q = new URLSearchParams({ from: s.from, to: s.to });
  for (const [k, v] of [['cat', s.cat], ['tag', s.tag], ['merchant', s.merchant]] as const) if (v.length) q.set(k, v.join(','));
  return `#report?${q.toString().replace(/%2C/g, ',')}`;
}

// Transactions has only a month and one id per filter: drill to the month of `from`, plus a filter when exactly one is picked.
export function txLink(s: ReportState, extra: Record<string, string> = {}): string {
  const one = (k: string, v: string[]): Record<string, string> => (v.length === 1 && v[0] ? { [k]: v[0] } : {});
  return `#transactions?${new URLSearchParams({ month: s.from.slice(0, 7), ...one('category', s.cat), ...one('tag', s.tag), ...one('merchant', s.merchant), ...extra })}`;
}
